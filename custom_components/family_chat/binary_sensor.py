"""On/off "has unread messages" sensors, one per participant."""

from __future__ import annotations

from homeassistant.components.binary_sensor import BinarySensorEntity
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
    """Create a sensor for every participant known at startup."""
    data = get_data(hass)
    assert data is not None
    manager = data.manager
    async_add_entities(
        HasUnreadSensor(manager, user_id, participant.name, participant.person_entity_id)
        for user_id, participant in manager.participants.items()
    )


class HasUnreadSensor(BinarySensorEntity):
    """On while the person has at least one unread message."""

    _attr_has_entity_name = True
    _attr_translation_key = "has_unread"
    _attr_should_poll = False

    def __init__(self, manager: ChatManager, user_id: str, name: str, person: str) -> None:
        """Initialise the sensor."""
        self._manager = manager
        self._user_id = user_id
        self._attr_unique_id = f"{DOMAIN}_{user_id}_has_unread"
        self._attr_device_info = {
            "identifiers": {(DOMAIN, user_id)},
            "name": f"Family Chat {name}",
            "manufacturer": "Family Chat",
        }
        self._attr_extra_state_attributes = {"person": person, "user_id": user_id}
        self._attr_is_on = False

    @property
    def icon(self) -> str:
        """Return a badge icon while there is something to read."""
        return "mdi:message-badge" if self.is_on else "mdi:message-outline"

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
        is_on = await self._manager.async_total_unread(self._user_id) > 0
        if is_on != self._attr_is_on or self.hass.states.get(self.entity_id) is None:
            self._attr_is_on = is_on
            self.async_write_ha_state()
