"""Integration tests of the optional games."""

from __future__ import annotations

import sys
from typing import Any

from homeassistant.core import HomeAssistant, ServiceCall
from pytest_homeassistant_custom_component.common import MockConfigEntry, MockUser

from custom_components.family_chat.const import CONF_GAMES, WALL_CONVERSATION_ID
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
    assert ids == ["tictactoe", "connect4", "reversi", "battleship", "dots", "chess", "rps"]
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
    hass.config_entries.async_update_entry(setup_chat, options={CONF_GAMES: ["rps"]})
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
