"""Integration tests of the optional games."""

from __future__ import annotations

import sys
from typing import Any

from homeassistant.core import HomeAssistant, ServiceCall
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, MockUser, async_fire_time_changed

from custom_components.family_chat.const import CONF_GAMES, CONF_GAMES_OFFERED, WALL_CONVERSATION_ID
from custom_components.family_chat.games import GAMES
from custom_components.family_chat.manager import ChatError
from custom_components.family_chat.models import get_data


async def _cmd(client, payload: dict[str, Any]) -> dict[str, Any]:
    await client.send_json_auto_id(payload)
    return await client.receive_json()


async def _direct(hass: HomeAssistant, admin: MockUser, kid: MockUser) -> str:
    conversation = await get_data(hass).manager.async_open_direct(admin.id, kid.id)
    return conversation["id"]


async def test_games_listed_in_bootstrap(hass: HomeAssistant, setup_chat, hass_ws_client) -> None:
    client = await hass_ws_client(hass)
    result = (await _cmd(client, {"type": "family_chat/bootstrap"}))["result"]
    ids = [game["id"] for game in result["games"]]
    assert ids == [
        "tictactoe",
        "connect4",
        "reversi",
        "battleship",
        "dots",
        "chess",
        "rps",
        "quiz",
        "wordguess",
        "dice",
        "whoami",
        "sketch",
        "story",
        "teamquiz",
        "spy",
        "charades",
        "makao",
        "zsir",
        "huszonegy",
        "blackjack",
        "romi",
        "tarka",
        "holdem",
    ]
    quiz = next(game for game in result["games"] if game["id"] == "quiz")
    assert quiz["lobby"] is True
    assert quiz["options"]["lang"] == ["en", "hu"]
    assert result["games"][0]["options"] == {"size": [3, 15]}


async def test_games_disabled(
    hass: HomeAssistant, setup_chat: MockConfigEntry, hass_ws_client, hass_admin_user, hass_read_only_user
) -> None:
    """With no games enabled nothing is loaded and the commands refuse."""
    hass.config_entries.async_update_entry(setup_chat, options={CONF_GAMES: []})
    await hass.async_block_till_done()
    assert get_data(hass).games is None
    client = await hass_ws_client(hass)
    result = (await _cmd(client, {"type": "family_chat/bootstrap"}))["result"]
    assert result["games"] == []
    conversation_id = await _direct(hass, hass_admin_user, hass_read_only_user)
    response = await _cmd(
        client, {"type": "family_chat/game/create", "conversation_id": conversation_id, "game": "chess"}
    )
    assert response["error"]["code"] in ("games_disabled", "unknown_command")


async def test_only_selected_games(
    hass: HomeAssistant, setup_chat: MockConfigEntry, hass_ws_client, hass_admin_user, hass_read_only_user
) -> None:
    hass.config_entries.async_update_entry(
        setup_chat, options={CONF_GAMES: ["rps"], CONF_GAMES_OFFERED: list(GAMES)}
    )
    await hass.async_block_till_done()
    assert list(get_data(hass).games.rules) == ["rps"]
    client = await hass_ws_client(hass)
    conversation_id = await _direct(hass, hass_admin_user, hass_read_only_user)
    response = await _cmd(
        client, {"type": "family_chat/game/create", "conversation_id": conversation_id, "game": "chess"}
    )
    assert response["error"]["code"] == "game_error"


async def test_full_game_flow(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
    announce_calls: list[ServiceCall],
) -> None:
    admin = await hass_ws_client(hass)
    kid = await hass_ws_client(hass, hass_read_only_access_token)
    conversation_id = await _direct(hass, hass_admin_user, hass_read_only_user)

    # Not in the family wall: games are for two-person chats.
    response = await _cmd(
        admin,
        {"type": "family_chat/game/create", "conversation_id": WALL_CONVERSATION_ID, "game": "tictactoe"},
    )
    assert response["error"]["code"] == "game_error"

    response = await _cmd(
        admin,
        {
            "type": "family_chat/game/create",
            "conversation_id": conversation_id,
            "game": "tictactoe",
            "options": {"size": 3},
        },
    )
    game = response["result"]
    assert game["status"] == "invited"
    await hass.async_block_till_done()
    assert announce_calls[-1].data["message"] == "Admin: 🎲 Tic-tac-toe: let's play!"

    # A second invitation of the same game is refused while one waits.
    response = await _cmd(
        admin, {"type": "family_chat/game/create", "conversation_id": conversation_id, "game": "tictactoe"}
    )
    assert "error" in response

    # The card is a message that cannot be edited or forwarded.
    manager = get_data(hass).manager
    messages = await manager.async_list_messages(hass_admin_user.id, conversation_id)
    card = messages[-1]
    assert card["extra"]["game"]["id"] == game["id"]
    response = await _cmd(
        admin,
        {
            "type": "family_chat/messages/edit",
            "conversation_id": conversation_id,
            "message_id": card["id"],
            "text": "x",
        },
    )
    assert response["error"]["code"] == "forbidden"

    # Only the invited player accepts.
    response = await _cmd(
        admin, {"type": "family_chat/game/respond", "game_id": game["id"], "action": "accept"}
    )
    assert response["error"]["code"] == "forbidden"
    response = await _cmd(
        kid, {"type": "family_chat/game/respond", "game_id": game["id"], "action": "accept"}
    )
    game = response["result"]
    assert game["status"] == "active"
    players = game["players"]
    clients = {hass_admin_user.id: admin, hass_read_only_user.id: kid}
    first, second = clients[players[0]], clients[players[1]]

    # Wrong turn and illegal moves are refused by the server.
    response = await _cmd(
        second, {"type": "family_chat/game/move", "game_id": game["id"], "move": {"row": 0, "col": 0}}
    )
    assert response["error"]["code"] == "game_error"
    for client, move in (
        (first, {"row": 0, "col": 0}),
        (second, {"row": 1, "col": 0}),
        (first, {"row": 0, "col": 1}),
        (second, {"row": 1, "col": 1}),
    ):
        response = await _cmd(client, {"type": "family_chat/game/move", "game_id": game["id"], "move": move})
        assert response["success"], response
    response = await _cmd(
        first, {"type": "family_chat/game/move", "game_id": game["id"], "move": {"row": 0, "col": 0}}
    )
    assert response["error"]["code"] == "game_error"
    response = await _cmd(
        first, {"type": "family_chat/game/move", "game_id": game["id"], "move": {"row": 0, "col": 2}}
    )
    game = response["result"]
    assert game["status"] == "finished"
    assert game["winner"] == players[0]
    await hass.async_block_till_done()
    assert announce_calls[-1].data["silent"] is True
    assert announce_calls[-1].data["message"].endswith("won")

    messages = await manager.async_list_messages(hass_admin_user.id, conversation_id)
    assert messages[-1]["extra"]["game"]["status"] == "finished"


async def test_hidden_information_and_resign(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
) -> None:
    service = get_data(hass).games
    conversation_id = await _direct(hass, hass_admin_user, hass_read_only_user)
    game = await service.async_create(hass_admin_user.id, conversation_id, "battleship", None)
    game = await service.async_respond(hass_read_only_user.id, game["id"], "accept")
    await service.async_move(hass_admin_user.id, game["id"], {"action": "random"})
    view = await service.async_move(hass_read_only_user.id, game["id"], {"action": "random"})
    me = view["seat"]
    assert len(view["state"]["fleets"][me]) == 5
    assert view["state"]["fleets"][1 - me] == []
    # Nothing secret on the chat card.
    messages = await get_data(hass).manager.async_list_messages(hass_admin_user.id, conversation_id)
    assert "state" not in messages[-1]["extra"]["game"]

    game = await service.async_resign(hass_admin_user.id, game["id"])
    assert game["status"] == "finished"
    assert game["winner"] == hass_read_only_user.id
    assert game["reason"] == "resigned"


async def test_draw_offer_chess_only(
    hass: HomeAssistant, setup_chat, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    service = get_data(hass).games
    conversation_id = await _direct(hass, hass_admin_user, hass_read_only_user)
    game = await service.async_create(hass_admin_user.id, conversation_id, "chess", None)
    await service.async_respond(hass_read_only_user.id, game["id"], "accept")
    game = await service.async_draw(hass_admin_user.id, game["id"], "offer")
    assert game["draw_offer"] == hass_admin_user.id
    game = await service.async_draw(hass_read_only_user.id, game["id"], "accept")
    assert game["status"] == "finished"
    assert game["winner"] is None
    assert game["reason"] == "agreed"

    rps = await service.async_create(hass_admin_user.id, conversation_id, "rps", None)
    await service.async_respond(hass_read_only_user.id, rps["id"], "accept")
    try:
        await service.async_draw(hass_admin_user.id, rps["id"], "offer")
    except Exception as err:
        assert "draw" in str(err)
    else:
        raise AssertionError("draw offer must be refused")


def test_rules_not_imported_when_disabled() -> None:
    """The rule modules are only imported by load_rules (checked in a fresh process)."""
    import subprocess

    code = (
        "import sys; import custom_components.family_chat.notify; "
        "assert not [m for m in sys.modules if m.startswith('custom_components.family_chat.games.')], "
        "[m for m in sys.modules if 'games.' in m]"
    )
    subprocess.run([sys.executable, "-c", code], check=True)


async def _group_of_three(hass: HomeAssistant, admin: MockUser, kid: MockUser) -> tuple[str, str]:
    data = get_data(hass)
    third = await hass.auth.async_create_user("Third")
    hass.states.async_set("person.third", "home", {"user_id": third.id, "friendly_name": "Third"})
    await hass.async_block_till_done()
    await data.manager.async_refresh_participants()
    group = await data.manager.async_create_group(admin.id, "Family", [kid.id, third.id])
    return group["id"], third.id


async def test_group_game_lobby(
    hass: HomeAssistant,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    service = get_data(hass).games
    group_id, third = await _group_of_three(hass, hass_admin_user, hass_read_only_user)
    admin, kid = hass_admin_user.id, hass_read_only_user.id

    # Two-player games are not offered in a group of three.
    with pytest.raises(ChatError):
        await service.async_create(admin, group_id, "chess", None)

    game = await service.async_create(admin, group_id, "quiz", {"lang": "hu", "questions": 5})
    assert game["status"] == "invited"
    assert game["players"] == [admin]
    assert game["lobby"] is True
    await hass.async_block_till_done()
    assert (
        "ki játszik" in announce_calls[-1].data["message"] or "who's in" in announce_calls[-1].data["message"]
    )

    with pytest.raises(ChatError):
        await service.async_respond(admin, game["id"], "start")  # alone
    game = await service.async_respond(kid, game["id"], "join")
    assert game["players"] == [admin, kid]
    with pytest.raises(ChatError):
        await service.async_respond(kid, game["id"], "join")
    with pytest.raises(ChatError):
        await service.async_respond(kid, game["id"], "start")
    game = await service.async_respond(admin, game["id"], "start")
    assert game["status"] == "active"
    assert game["players"][0] == admin  # the host keeps seat 0
    assert sorted(game["turn"]) == sorted([admin, kid])
    with pytest.raises(ChatError):
        await service.async_respond(third, game["id"], "join")  # too late

    # The third member watches without seeing the right answer.
    view = await service.async_get(third, game["id"])
    assert view["seat"] is None
    assert "correct" not in view["state"]["questions"][0]

    # The kid quits; the admin plays on alone.
    game = await service.async_resign(kid, game["id"])
    assert game["status"] == "active"
    for _ in range(5):
        game = await service.async_move(admin, game["id"], {"answer": 0})
    assert game["status"] == "finished"
    assert game["winner"] == admin


async def test_group_game_auto_start_and_setup(
    hass: HomeAssistant, setup_chat, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    service = get_data(hass).games
    group_id, third = await _group_of_three(hass, hass_admin_user, hass_read_only_user)
    admin, kid = hass_admin_user.id, hass_read_only_user.id

    with pytest.raises(ChatError):
        await service.async_create(admin, group_id, "whoami", None)  # needs a secret
    game = await service.async_create(admin, group_id, "whoami", None, {"secret": "The garden gnome"})
    # The secret is not on the card, nor in the others' view.
    messages = await get_data(hass).manager.async_list_messages(kid, group_id)
    assert "gnome" not in str(messages[-1])
    await service.async_respond(kid, game["id"], "join")
    await service.async_respond(kid, game["id"], "leave")
    await service.async_respond(kid, game["id"], "join")
    game = await service.async_respond(third, game["id"], "join")
    # Everyone joined: it starts without the host.
    assert game["status"] == "active"
    assert game["state"]["secret"] is None
    host_view = await service.async_get(admin, game["id"])
    assert host_view["state"]["secret"] == "The garden gnome"
    assert admin not in game["turn"]
    asker = game["turn"][0]
    game = await service.async_move(asker, game["id"], {"ask": "Is it in the garden?"})
    assert game["turn"] == [admin]
    game = await service.async_move(admin, game["id"], {"answer": "correct"})
    assert game["status"] == "finished"
    assert game["winner"] == asker


async def test_group_game_in_direct_chat(
    hass: HomeAssistant, setup_chat, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    """In a direct chat a group game starts as soon as the other one joins."""
    service = get_data(hass).games
    conversation_id = await _direct(hass, hass_admin_user, hass_read_only_user)
    game = await service.async_create(
        hass_admin_user.id, conversation_id, "wordguess", {"lang": "en"}, {"word": "Garden gnome"}
    )
    game = await service.async_respond(hass_read_only_user.id, game["id"], "join")
    assert game["status"] == "active"
    assert game["turn"] == [hass_read_only_user.id]
    assert "word" not in game["state"]
    assert game["state"]["pattern"][6] == " "


async def test_group_game_in_family_wall(
    hass: HomeAssistant, setup_chat, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    service = get_data(hass).games
    game = await service.async_create(hass_admin_user.id, WALL_CONVERSATION_ID, "dice", None)
    game = await service.async_respond(hass_read_only_user.id, game["id"], "join")
    assert game["status"] == "active"
    seat = game["turn"][0]
    game = await service.async_move(seat, game["id"], {"roll": True})
    assert all(1 <= d <= 6 for d in game["state"]["dice"])


async def test_clear_for_everyone_removes_games(
    hass: HomeAssistant, setup_chat, hass_ws_client, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    """Clearing a chat for everyone deletes its games too."""
    admin = await hass_ws_client(hass)
    conversation_id = await _direct(hass, hass_admin_user, hass_read_only_user)
    game = (
        await _cmd(
            admin, {"type": "family_chat/game/create", "conversation_id": conversation_id, "game": "rps"}
        )
    )["result"]
    response = await _cmd(
        admin,
        {"type": "family_chat/conversations/clear", "conversation_id": conversation_id, "everyone": True},
    )
    assert response["success"], response
    response = await _cmd(admin, {"type": "family_chat/game/get", "game_id": game["id"]})
    assert response["error"]["code"] == "not_found"
    count = get_data(hass).manager.store.run(
        lambda db: db.execute("SELECT COUNT(*) FROM games").fetchone()[0]
    )
    assert count == 0
    # A new invitation of the same game is allowed again.
    response = await _cmd(
        admin, {"type": "family_chat/game/create", "conversation_id": conversation_id, "game": "rps"}
    )
    assert response["success"], response


async def test_draw_game_timer_and_quiet_strokes(
    hass: HomeAssistant, setup_chat, hass_admin_user: MockUser, hass_read_only_user: MockUser, freezer
) -> None:
    """Strokes do not touch the chat card; the timer ends a drawing."""
    data = get_data(hass)
    service = data.games
    admin, kid = hass_admin_user.id, hass_read_only_user.id
    conversation_id = await _direct(hass, hass_admin_user, hass_read_only_user)
    game = await service.async_create(admin, conversation_id, "sketch", {"lang": "en", "laps": 1, "time": 60})
    game = await service.async_respond(kid, game["id"], "join")
    assert game["status"] == "active"
    assert game["id"] in service._timers
    drawer = game["turn"][0]
    guesser = kid if drawer == admin else admin
    game = await service.async_move(drawer, game["id"], {"word": "Kite"})
    assert set(game["turn"]) == {admin, kid}

    message_id = game["message_id"]
    card_before = (await hass.async_add_executor_job(data.manager.store.get_message, message_id))["extra"]
    updates: list[Any] = []
    original = data.manager.async_publish_update

    async def _count(*args: Any) -> None:
        updates.append(args)
        await original(*args)

    data.manager.async_publish_update = _count
    stroke = {"c": 0, "w": 8, "p": [100, 100, 900, 900], "n": True}
    game = await service.async_move(drawer, game["id"], {"stroke": stroke, "e": game["state"]["epoch"]})
    assert updates == []
    card_after = (await hass.async_add_executor_job(data.manager.store.get_message, message_id))["extra"]
    assert card_after == card_before
    seen = await service.async_get(guesser, game["id"])
    assert seen["state"]["strokes"][0]["p"] == stroke["p"]
    assert seen["state"]["word"] is None

    # Time is up (the hints come first, then the end of the drawing).
    for _ in range(3):
        freezer.tick(30)
        async_fire_time_changed(hass)
        await hass.async_block_till_done()
    game = await service.async_get(guesser, game["id"])
    assert game["state"]["last"]["word"] == "Kite"
    data.manager.async_publish_update = original


async def test_story_game_ends_with_notice(
    hass: HomeAssistant,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    service = get_data(hass).games
    admin, kid = hass_admin_user.id, hass_read_only_user.id
    conversation_id = await _direct(hass, hass_admin_user, hass_read_only_user)
    game = await service.async_create(
        admin,
        conversation_id,
        "story",
        {"lang": "en", "laps": 1, "secret": "off"},
        {"opening": "Once upon a time."},
    )
    game = await service.async_respond(kid, game["id"], "join")
    first = game["turn"][0]
    second = kid if first == admin else admin
    view = await service.async_get(first, game["id"])
    assert view["state"]["previous"] == "Once upon a time."
    game = await service.async_move(first, game["id"], {"text": "A dragon lived here."})
    view = await service.async_get(second, game["id"])
    assert view["state"]["previous"] == "A dragon lived here."
    game = await service.async_move(second, game["id"], {"text": "It liked tea."})
    assert game["status"] == "finished"
    assert [line["text"] for line in game["state"]["lines"]] == ["A dragon lived here.", "It liked tea."]
    await hass.async_block_till_done()
    assert "the story is ready" in announce_calls[-1].data["message"]
