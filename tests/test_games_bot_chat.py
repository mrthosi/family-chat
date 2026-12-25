"""Integration tests of the computer chat: games against the computer and alone."""

from __future__ import annotations

import random
from typing import Any

from homeassistant.core import HomeAssistant
import pytest
from pytest_homeassistant_custom_component.common import MockUser

from custom_components.family_chat.games import service as game_service
from custom_components.family_chat.manager import ChatError
from custom_components.family_chat.models import get_data


@pytest.fixture(autouse=True)
def _no_bot_delay(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(game_service, "BOT_DELAY_SECONDS", 0)


async def _cmd(client, payload: dict[str, Any]) -> dict[str, Any]:
    await client.send_json_auto_id(payload)
    return await client.receive_json()


async def _bot_chat(hass: HomeAssistant, user: MockUser) -> str:
    return (await get_data(hass).games.async_bot_chat(user.id))["id"]


async def _play_out(hass: HomeAssistant, user: MockUser, game: dict[str, Any], pick) -> dict[str, Any]:
    """Make the user's moves with ``pick(view)`` until the game ends."""
    games = get_data(hass).games
    for _ in range(500):
        await hass.async_block_till_done()
        game = await games.async_get(user.id, game["id"])
        if game["status"] != "active":
            return game
        assert game["turn"], "nobody has to move"
        if user.id in game["turn"]:
            game = await games.async_move(user.id, game["id"], pick(game["state"]))
    raise AssertionError("the game did not end")


async def test_bot_chat_and_catalog(hass: HomeAssistant, setup_chat, hass_ws_client, hass_admin_user) -> None:
    client = await hass_ws_client(hass)
    boot = (await _cmd(client, {"type": "family_chat/bootstrap"}))["result"]
    bots = {game["id"]: game["bot"] for game in boot["games"]}
    assert bots["tictactoe"] == ["easy", "medium", "hard"]
    assert bots["chess"] == ["easy", "medium", "hard"]
    assert bots["quiz"] == ["none", "easy", "medium", "hard"]
    assert bots["wordguess"] == ["none"]
    assert bots["whoami"] is None
    first = (await _cmd(client, {"type": "family_chat/game/bot_chat"}))["result"]
    again = (await _cmd(client, {"type": "family_chat/game/bot_chat"}))["result"]
    assert first["id"] == again["id"]
    assert first["kind"] == "bot"
    assert [m["user_id"] for m in first["members"]] == [hass_admin_user.id]
    with pytest.raises(ChatError):
        await get_data(hass).manager.async_send_message(hass_admin_user.id, first["id"], "hello")


async def test_bot_chat_is_private(
    hass: HomeAssistant, setup_chat, hass_admin_user, hass_read_only_user
) -> None:
    mine = await _bot_chat(hass, hass_admin_user)
    theirs = await _bot_chat(hass, hass_read_only_user)
    assert mine != theirs
    with pytest.raises(ChatError):
        await get_data(hass).manager.async_list_messages(hass_read_only_user.id, mine)


async def test_tictactoe_against_hard_bot(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)
    game = await games.async_create(hass_admin_user.id, chat, "tictactoe", {"size": 3, "level": "hard"})
    assert game["status"] == "active"
    assert sorted(game["players"]) == sorted([hass_admin_user.id, "bot"])
    assert game["options"]["level"] == "hard"

    def first_free(state: dict[str, Any]) -> dict[str, int]:
        for r, row in enumerate(state["board"]):
            for c, cell in enumerate(row):
                if cell is None:
                    return {"row": r, "col": c}
        raise AssertionError

    game = await _play_out(hass, hass_admin_user, game, first_free)
    assert game["status"] == "finished"
    assert game["winner"] in (None, "bot")


async def test_battleship_against_bot(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)
    game = await games.async_create(hass_admin_user.id, chat, "battleship", {"level": "easy"})

    def play(state: dict[str, Any]) -> dict[str, Any]:
        seat = game["seat"]
        if not state["ready"][seat]:
            return {"action": "random"}
        shot = {(r, c) for r, c, _ in state["shots"][seat]}
        r, c = next((r, c) for r in range(10) for c in range(10) if (r, c) not in shot)
        return {"action": "fire", "row": r, "col": c}

    game = await _play_out(hass, hass_admin_user, game, play)
    assert game["status"] == "finished"
    assert game["reason"] == "sunk"


async def test_solo_quiz_and_wordguess(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)
    quiz = await games.async_create(
        hass_admin_user.id, chat, "quiz", {"lang": "hu", "questions": 5, "level": "none"}
    )
    assert quiz["players"] == [hass_admin_user.id]
    assert quiz["status"] == "active"
    quiz = await _play_out(hass, hass_admin_user, quiz, lambda state: {"answer": 0})
    assert quiz["status"] == "finished"
    assert len(quiz["state"]["history"]) == 5

    words = await games.async_create(hass_admin_user.id, chat, "wordguess", {"lang": "en", "words": 1})
    assert words["players"] == [hass_admin_user.id]
    assert words["options"]["level"] == "none"
    letters = iter("EAIOUTNSRLHDCMPBGYFWKVXZJQ")
    words = await _play_out(hass, hass_admin_user, words, lambda state: {"letter": next(letters)})
    assert words["status"] == "finished"


async def test_quiz_and_dice_with_bot(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)
    quiz = await games.async_create(
        hass_admin_user.id, chat, "quiz", {"lang": "en", "questions": 5, "level": "hard"}
    )
    assert quiz["players"] == [hass_admin_user.id, "bot"]
    quiz = await _play_out(hass, hass_admin_user, quiz, lambda state: {"answer": 0})
    assert quiz["status"] == "finished"
    assert all(entry["answers"][1] is not None for entry in quiz["state"]["history"])

    dice = await games.async_create(hass_admin_user.id, chat, "dice", {"level": "medium"})

    def dice_move(state: dict[str, Any]) -> dict[str, Any]:
        if state["rolls"] == 0:
            return {"roll": True, "held": [False] * 5}
        box = next(b for b in game_service_boxes() if b not in state["sheets"][0])
        return {"box": box}

    dice = await _play_out(hass, hass_admin_user, dice, dice_move)
    assert dice["status"] == "finished"
    assert len(dice["state"]["sheets"][1]) == 13


def game_service_boxes() -> tuple[str, ...]:
    from custom_components.family_chat.games.dice import BOXES

    return BOXES


async def test_resign_and_draw_against_bot(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)
    game = await games.async_create(hass_admin_user.id, chat, "connect4", {"level": "easy"})
    game = await games.async_resign(hass_admin_user.id, game["id"])
    assert game["status"] == "finished"
    assert game["winner"] == "bot"

    chess = await games.async_create(hass_admin_user.id, chat, "chess", {"level": "easy"})
    await hass.async_block_till_done()
    # Level material: the computer is not ahead, so it agrees.
    chess = await games.async_draw(hass_admin_user.id, chess["id"], "offer")
    assert chess["status"] == "finished"
    assert chess["reason"] == "agreed"

    dice = await games.async_create(hass_admin_user.id, chat, "dice", {"level": "none"})
    dice = await games.async_resign(hass_admin_user.id, dice["id"])
    assert dice["status"] == "finished"


async def test_bot_chat_refuses_bad_games(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)
    with pytest.raises(ChatError):
        await games.async_create(hass_admin_user.id, chat, "whoami", {"lang": "en"})
    with pytest.raises(ChatError):
        await games.async_create(hass_admin_user.id, chat, "chess", {"level": "none"})
    with pytest.raises(ChatError):
        await games.async_create(hass_admin_user.id, chat, "wordguess", {"level": "hard"})


async def test_broken_bot_gives_up(hass: HomeAssistant, setup_chat, hass_admin_user, monkeypatch) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)

    def broken(*args: Any) -> dict[str, Any]:
        return {"col": 99}

    monkeypatch.setattr(games.bots["connect4"], "choose", broken)
    game = await games.async_create(hass_admin_user.id, chat, "connect4", {"level": "easy"})
    if hass_admin_user.id in game["turn"]:
        await games.async_move(hass_admin_user.id, game["id"], {"col": 0})
    await hass.async_block_till_done()
    game = await games.async_get(hass_admin_user.id, game["id"])
    assert game["status"] == "finished"
    assert game["winner"] == hass_admin_user.id


@pytest.mark.parametrize("game_type", ["makao", "zsir", "tarka"])
async def test_card_games_against_bot(
    hass: HomeAssistant, setup_chat, hass_admin_user, game_type: str
) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)
    game = await games.async_create(hass_admin_user.id, chat, game_type, {"level": "hard"})
    assert game["status"] == "active"
    assert "hands" not in game["state"]

    def play(state: dict[str, Any]) -> dict[str, Any]:
        if state["playable"]:
            return {"card": state["playable"][0], "suit": "h", "colour": "r", "call": True}
        return {"draw": True}

    game = await _play_out(hass, hass_admin_user, game, play)
    assert game["status"] == "finished"
    assert game["reason"] in ("cards_out", "stuck", "score", "last_trick")


async def test_twenty_one_alone_against_the_bank(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)
    game = await games.async_create(hass_admin_user.id, chat, "huszonegy", {"laps": 5})
    assert game["players"] == [hass_admin_user.id]
    assert "talon" not in game["state"]

    def play(state: dict[str, Any]) -> dict[str, Any]:
        if not state["hand"]:
            return {"bet": 5}
        return {"stand": True} if state["can_stand"] else {"draw": True}

    game = await _play_out(hass, hass_admin_user, game, play)
    assert game["status"] == "finished"
    assert game["reason"] == "score"


async def test_black_jack_alone_against_the_bank(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    games = get_data(hass).games
    chat = await _bot_chat(hass, hass_admin_user)
    game = await games.async_create(hass_admin_user.id, chat, "blackjack", {"laps": 5})
    assert game["players"] == [hass_admin_user.id]
    assert "talon" not in game["state"]
    assert "bank" not in game["state"]

    def play(state: dict[str, Any]) -> dict[str, Any]:
        if state["current"] is None:
            return {"bet": 5}
        return {"stand": True} if state["hands"][state["current"]]["points"] >= 17 else {"draw": True}

    game = await _play_out(hass, hass_admin_user, game, play)
    assert game["status"] == "finished"
    assert game["reason"] == "score"


async def test_romi_against_the_computer(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    data = get_data(hass)
    games = data.games
    chat = await _bot_chat(hass, hass_admin_user)
    game = await games.async_create(hass_admin_user.id, chat, "romi", {"level": "medium"})
    assert game["status"] == "active"
    assert not {"hands", "pile"} & game["state"].keys()

    # The person plays as the computer would.
    def play(state: dict[str, Any]) -> dict[str, Any]:
        return games.bots["romi"].choose(state, 0, "hard", random.Random(1))

    game = await _play_out(hass, hass_admin_user, game, play)
    assert game["status"] == "finished"
    assert game["reason"] == "penalty"


async def test_holdem_against_the_computer(hass: HomeAssistant, setup_chat, hass_admin_user) -> None:
    data = get_data(hass)
    games = data.games
    chat = await _bot_chat(hass, hass_admin_user)
    game = await games.async_create(hass_admin_user.id, chat, "holdem", {"level": "easy"})
    assert game["status"] == "active"
    assert not {"hands", "deck"} & game["state"].keys()

    # All in every time, so that it does not take long.
    def play(state: dict[str, Any]) -> dict[str, Any]:
        return {"raise": state["raise_to"]} if state["can_raise"] else {"call": True}

    game = await _play_out(hass, hass_admin_user, game, play)
    assert game["status"] == "finished"
    assert game["reason"] in ("chips", "score")
