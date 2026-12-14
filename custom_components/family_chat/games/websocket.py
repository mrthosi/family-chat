"""WebSocket commands of the games. Registered only once games are enabled."""

from __future__ import annotations

from typing import Any

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
import voluptuous as vol

from ..manager import ChatError
from ..models import FamilyChatData
from ..websocket_api import _chat_command

_REGISTERED = "family_chat_game_commands_registered"


def _service(data: FamilyChatData) -> Any:
    if data.games is None:
        raise ChatError("games_disabled", "games are disabled")
    return data.games


@callback
def async_register_game_commands(hass: HomeAssistant) -> None:
    """Register the commands once per Home Assistant run."""
    if hass.data.get(_REGISTERED):
        return
    hass.data[_REGISTERED] = True
    for command in (
        ws_game_create,
        ws_game_get,
        ws_game_respond,
        ws_game_move,
        ws_game_resign,
        ws_game_draw,
        ws_game_bot_chat,
    ):
        websocket_api.async_register_command(hass, command)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/game/create",
        vol.Required("conversation_id"): str,
        vol.Required("game"): vol.All(str, vol.Length(max=32)),
        vol.Optional("options"): vol.Schema({str: vol.Any(int, str, bool)}),
        vol.Optional("setup"): vol.Schema({str: vol.All(str, vol.Length(max=200))}),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_game_create(hass, connection, msg, data: FamilyChatData) -> None:
    """Invite the other member(s) of a conversation to a game."""
    result = await _service(data).async_create(
        connection.user.id, msg["conversation_id"], msg["game"], msg.get("options"), msg.get("setup")
    )
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command({vol.Required("type"): "family_chat/game/get", vol.Required("game_id"): str})
@websocket_api.async_response
@_chat_command
async def ws_game_get(hass, connection, msg, data: FamilyChatData) -> None:
    """Return a game as the caller may see it."""
    connection.send_result(msg["id"], await _service(data).async_get(connection.user.id, msg["game_id"]))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/game/respond",
        vol.Required("game_id"): str,
        vol.Required("action"): vol.In(("accept", "decline", "cancel", "join", "leave", "start")),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_game_respond(hass, connection, msg, data: FamilyChatData) -> None:
    """Answer or cancel an invitation."""
    result = await _service(data).async_respond(connection.user.id, msg["game_id"], msg["action"])
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/game/move",
        vol.Required("game_id"): str,
        vol.Required("move"): vol.All(dict, vol.Length(max=8)),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_game_move(hass, connection, msg, data: FamilyChatData) -> None:
    """Make a move; the server checks that it is legal."""
    result = await _service(data).async_move(connection.user.id, msg["game_id"], msg["move"])
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {vol.Required("type"): "family_chat/game/resign", vol.Required("game_id"): str}
)
@websocket_api.async_response
@_chat_command
async def ws_game_resign(hass, connection, msg, data: FamilyChatData) -> None:
    """Give up a game."""
    connection.send_result(msg["id"], await _service(data).async_resign(connection.user.id, msg["game_id"]))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/game/draw",
        vol.Required("game_id"): str,
        vol.Required("action"): vol.In(("offer", "accept", "decline")),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_game_draw(hass, connection, msg, data: FamilyChatData) -> None:
    """Offer or answer a draw."""
    result = await _service(data).async_draw(connection.user.id, msg["game_id"], msg["action"])
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command({vol.Required("type"): "family_chat/game/bot_chat"})
@websocket_api.async_response
@_chat_command
async def ws_game_bot_chat(hass, connection, msg, data: FamilyChatData) -> None:
    """Open the caller's chat with the computer."""
    connection.send_result(msg["id"], await _service(data).async_bot_chat(connection.user.id))
