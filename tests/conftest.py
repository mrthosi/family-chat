"""Shared fixtures."""

from __future__ import annotations

from collections.abc import AsyncGenerator
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.setup import async_setup_component
import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    MockUser,
    async_mock_service,
)

from custom_components.family_chat.const import DOMAIN


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Allow loading the custom integration."""


@pytest.fixture
def announce_calls(hass: HomeAssistant) -> list[ServiceCall]:
    """Capture calls to script.announce."""
    return async_mock_service(hass, "script", "announce")


@pytest.fixture
async def setup_chat(
    hass: HomeAssistant,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
    tmp_path: Path,
) -> AsyncGenerator[MockConfigEntry, Any]:
    """Set up the integration with two people: an admin and a regular user."""
    hass.config.config_dir = str(tmp_path)
    assert await async_setup_component(hass, "http", {})
    hass.states.async_set("person.admin", "home", {"user_id": hass_admin_user.id, "friendly_name": "Admin"})
    hass.states.async_set("person.kid", "home", {"user_id": hass_read_only_user.id, "friendly_name": "Kid"})
    entry = MockConfigEntry(domain=DOMAIN, data={}, unique_id=DOMAIN)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    yield entry
    await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
