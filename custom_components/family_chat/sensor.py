"""Unread message counters, one per participant."""

from __future__ import annotations

from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, SIGNAL_UNREAD_CHANGED
from .manager import ChatManager
from .models import get_data


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    """Create a counter for every participant known at startup."""
    data = get_data(hass)
    assert data is not None
    manager = data.manager
    async_add_entities(
        UnreadSensor(manager, user_id, participant.name, participant.person_entity_id)
        for user_id, participant in manager.participants.items()
    )


class UnreadSensor(SensorEntity):
    """Number of unread messages of one person."""

    _attr_has_entity_name = True
    _attr_translation_key = "unread"
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = "messages"
    _attr_icon = "mdi:message-badge"
    _attr_should_poll = False

    def __init__(self, manager: ChatManager, user_id: str, name: str, person: str) -> None:
        """Initialise the sensor."""
        self._manager = manager
        self._user_id = user_id
        self._attr_unique_id = f"{DOMAIN}_{user_id}_unread"
        self._attr_device_info = {
            "identifiers": {(DOMAIN, user_id)},
            "name": f"Family Chat {name}",
            "manufacturer": "Family Chat",
        }
        self._attr_extra_state_attributes = {"person": person, "user_id": user_id}
        self._attr_native_value = 0

    async def async_added_to_hass(self) -> None:
        """Subscribe to unread changes."""
        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_UNREAD_CHANGED, self._schedule_refresh)
        )
        await self._refresh()

    @callback
    def _schedule_refresh(self) -> None:
        self.hass.async_create_task(self._refresh())

    async def _refresh(self) -> None:
        if not self._manager.is_participant(self._user_id):
            return
        self._attr_native_value = await self._manager.async_total_unread(self._user_id)
        self.async_write_ha_state()
