"""Themes made by users: saving, sharing, permissions and live updates."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockUser

from custom_components.family_chat.const import MAX_THEMES_PER_USER

STYLE: dict[str, Any] = {
    "accent": "#ff2d78",
    "header": "#3b1f3d",
    "out": "#ff2d78",
    "out2": "#af52de",
    "in": "#ffffff",
    "background": "#ffe3ec",
    "pattern": "dots",
    "radius": 16,
}


async def _cmd(client, payload: dict[str, Any]) -> dict[str, Any]:
    """Send a command and return its result, skipping live events."""
    await client.send_json_auto_id(payload)
    while (msg := await client.receive_json())["type"] == "event":
        pass
    return msg


async def _themes_event(client) -> list[dict[str, Any]]:
    while True:
        msg = await client.receive_json()
        if msg["type"] == "event" and msg["event"]["type"] == "themes":
            return msg["event"]["themes"]


async def _themes(client) -> list[dict[str, Any]]:
    return (await _cmd(client, {"type": "family_chat/bootstrap"}))["result"]["themes"]


def _save(**changes: Any) -> dict[str, Any]:
    return {"type": "family_chat/themes/save", "name": "Rózsa", "shared": False, "style": STYLE, **changes}


async def test_share_use_and_delete_theme(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """A theme is private until shared; the others can use but not change it."""
    admin = await hass_ws_client(hass)
    kid = await hass_ws_client(hass, hass_read_only_access_token)

    saved = await _cmd(admin, _save(name=" Rózsa "))
    assert saved["success"], saved
    theme = saved["result"]
    assert theme["name"] == "Rózsa"
    assert theme["owner_id"] == hass_admin_user.id
    assert theme["style"] == STYLE
    pref = {"type": "family_chat/prefs/set", "theme": f"custom:{theme['id']}"}
    assert (await _cmd(admin, pref))["success"]
    assert await _themes(admin) == [theme]

    # Not shared: the other person does not see it and cannot pick it.
    assert await _themes(kid) == []
    assert (await _cmd(kid, pref))["error"]["code"] == "not_found"

    # Sharing reaches the other person's open chat at once.
    assert (await _cmd(kid, {"type": "family_chat/subscribe"}))["success"]
    shared = await _cmd(admin, _save(theme_id=theme["id"], shared=True))
    assert shared["success"], shared
    assert await _themes_event(kid) == [shared["result"]]
    assert (await _cmd(kid, pref))["success"]

    # Only the owner may change or delete it.
    denied = await _cmd(kid, _save(theme_id=theme["id"], name="Mine"))
    assert denied["error"]["code"] == "not_found"
    delete = {"type": "family_chat/themes/delete", "theme_id": theme["id"]}
    assert (await _cmd(kid, delete))["error"]["code"] == "not_found"

    assert (await _cmd(admin, delete))["success"]
    assert await _themes_event(kid) == []
    assert await _themes(admin) == []


async def test_theme_validation(hass: HomeAssistant, setup_chat, hass_ws_client) -> None:
    """Only plain colors and known values are stored; the number is limited."""
    client = await hass_ws_client(hass)
    for bad in (
        {"accent": "red"},
        {"background": "#ffffff;background:url(x)"},
        {"header": "#ffffff\n"},
        {"pattern": "stripes"},
        {"radius": 99},
        {"extra": 1},
    ):
        result = await _cmd(client, _save(style={**STYLE, **bad}))
        assert result["error"]["code"] == "invalid_format", bad
    assert not (await _cmd(client, _save(name="  ")))["success"]
    assert (await _cmd(client, _save(style={**STYLE, "out2": None})))["success"]
    assert not (await _cmd(client, {"type": "family_chat/prefs/set", "theme": "custom:x"}))["success"]
    assert (await _cmd(client, {"type": "family_chat/prefs/set", "theme": "green"}))["success"]

    for _ in range(MAX_THEMES_PER_USER - 1):
        assert (await _cmd(client, _save()))["success"]
    assert (await _cmd(client, _save()))["error"]["code"] == "too_many_themes"
