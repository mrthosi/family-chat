"""Tests for opening the web view settings on the caller's own phones."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    MockUser,
    async_mock_service,
)

from custom_components.family_chat.models import get_data


def _add_device(hass: HomeAssistant, name: str, user_id: str, os_name: str = "Android") -> MockConfigEntry:
    entry = MockConfigEntry(
        domain="mobile_app",
        data={"device_name": name, "user_id": user_id, "os_name": os_name, "model": f"model {name}"},
    )
    entry.add_to_hass(hass)
    return entry


async def _cmd(client: Any, msg_type: str, **data: Any) -> dict[str, Any]:
    await client.send_json_auto_id({"type": f"family_chat/{msg_type}", **data})
    return await client.receive_json()


@pytest.fixture
async def kid(hass: HomeAssistant, setup_chat, hass_ws_client, hass_read_only_access_token: str) -> Any:
    """Return a websocket client of the regular user."""
    return await hass_ws_client(hass, hass_read_only_access_token)


async def test_lists_only_own_android_phones(
    hass: HomeAssistant, kid, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    """Other people's devices, iPhones and devices without push are left out."""
    first = _add_device(hass, "Kid Phone", hass_read_only_user.id)
    second = _add_device(hass, "Kid Tablet", hass_read_only_user.id)
    _add_device(hass, "Kid iPhone", hass_read_only_user.id, "iOS")
    _add_device(hass, "No Push", hass_read_only_user.id)
    _add_device(hass, "Admin Phone", hass_admin_user.id)
    for service in ("kid_phone", "kid_tablet", "kid_iphone", "admin_phone"):
        async_mock_service(hass, "notify", f"mobile_app_{service}")

    result = await _cmd(kid, "phones/list")
    assert result["result"] == [
        {"id": first.entry_id, "name": "Kid Phone", "model": "model Kid Phone"},
        {"id": second.entry_id, "name": "Kid Tablet", "model": "model Kid Tablet"},
    ]


async def test_same_name_as_someone_elses_phone(
    hass: HomeAssistant, kid, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    """A shared device name could reach the other person's phone, so it is left out."""
    own = _add_device(hass, "Phone", hass_read_only_user.id)
    _add_device(hass, "phone", hass_admin_user.id)
    calls = async_mock_service(hass, "notify", "mobile_app_phone")

    assert (await _cmd(kid, "phones/list"))["result"] == []
    result = await _cmd(kid, "phones/webview_settings", phone_id=own.entry_id)
    assert result["error"]["code"] == "not_found"
    assert not calls


async def test_open_webview_settings(
    hass: HomeAssistant, kid, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    """The command goes to the chosen own phone and never to someone else's."""
    own = _add_device(hass, "Kid Phone", hass_read_only_user.id)
    other = _add_device(hass, "Admin Phone", hass_admin_user.id)
    own_calls = async_mock_service(hass, "notify", "mobile_app_kid_phone")
    other_calls = async_mock_service(hass, "notify", "mobile_app_admin_phone")

    assert (await _cmd(kid, "phones/webview_settings", phone_id=own.entry_id))["success"]
    assert len(own_calls) == 1
    assert own_calls[0].data["message"] == "command_activity"
    assert own_calls[0].data["data"]["intent_action"] == "com.android.webview.SHOW_DEV_UI"

    result = await _cmd(kid, "phones/webview_settings", phone_id=other.entry_id)
    assert result["error"]["code"] == "not_found"
    assert not other_calls


async def test_unreachable_phone(hass: HomeAssistant, kid, hass_read_only_user: MockUser) -> None:
    """A failed push is reported to the caller."""

    async def fail(call: ServiceCall) -> None:
        raise HomeAssistantError("not connected")

    own = _add_device(hass, "Kid Phone", hass_read_only_user.id)
    hass.services.async_register("notify", "mobile_app_kid_phone", fail)
    result = await _cmd(kid, "phones/webview_settings", phone_id=own.entry_id)
    assert result["error"]["code"] == "unreachable"


async def test_not_a_participant(hass: HomeAssistant, kid, hass_read_only_user: MockUser) -> None:
    """Users outside the chat cannot use the commands."""
    get_data(hass).manager.participants.pop(hass_read_only_user.id)
    assert (await _cmd(kid, "phones/list"))["error"]["code"] == "forbidden"
    result = await _cmd(kid, "phones/webview_settings", phone_id="x")
    assert result["error"]["code"] == "forbidden"
