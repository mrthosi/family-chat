"""The caller's own Android phones, and opening the web view settings on them.

Android keyboards offer GIFs and stickers in the Home Assistant app only after
a flag is turned on in Android's own WebView DevTools. That screen has no
launcher icon on most phones, so the companion app is asked to open it.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import slugify

from .manager import ChatError, NotFound

WEBVIEW_PACKAGE = "com.google.android.webview"
WEBVIEW_SETTINGS_ACTION = "com.android.webview.SHOW_DEV_UI"


@callback
def async_user_phones(hass: HomeAssistant, user_id: str) -> list[dict[str, Any]]:
    """Return the Android devices the user registered with the companion app."""
    owners: dict[str, set[str | None]] = {}
    phones: dict[str, dict[str, Any]] = {}
    for entry in hass.config_entries.async_entries("mobile_app"):
        name = entry.data.get("device_name")
        if not name:
            continue
        service = f"mobile_app_{slugify(name)}"
        owners.setdefault(service, set()).add(entry.data.get("user_id"))
        if (
            entry.data.get("user_id") == user_id
            and str(entry.data.get("os_name", "")).lower() == "android"
            and hass.services.has_service("notify", service)
        ):
            phones[service] = {
                "id": entry.entry_id,
                "name": name,
                "model": entry.data.get("model"),
                "service": service,
            }
    # Notify services are named after the device only: with the same name on
    # two people's devices the command could reach the other person's.
    return [phone for service, phone in phones.items() if owners[service] == {user_id}]


async def async_open_webview_settings(hass: HomeAssistant, user_id: str, phone_id: str) -> None:
    """Open WebView DevTools on one of the user's own phones."""
    phone = next((p for p in async_user_phones(hass, user_id) if p["id"] == phone_id), None)
    if phone is None:
        raise NotFound("phone")
    try:
        await hass.services.async_call(
            "notify",
            phone["service"],
            {
                "message": "command_activity",
                "data": {
                    "intent_package_name": WEBVIEW_PACKAGE,
                    "intent_action": WEBVIEW_SETTINGS_ACTION,
                    "ttl": 0,
                    "priority": "high",
                },
            },
            blocking=True,
        )
    except HomeAssistantError as err:
        raise ChatError("unreachable", "the phone could not be reached") from err
