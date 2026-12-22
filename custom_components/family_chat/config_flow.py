"""Config and options flow for Family Chat."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers import selector
import voluptuous as vol

from .const import (
    CONF_CLEAR_ON_READ,
    CONF_DISMISS_AFTER_REPLY,
    CONF_EXCLUDED_USERS,
    CONF_GAMES,
    CONF_GAMES_OFFERED,
    CONF_GREETINGS,
    CONF_KEEP_EXIF,
    CONF_LIST_NOTIFY,
    CONF_MAX_UPLOAD_MB,
    CONF_NOTIFY_SCRIPT,
    CONF_RETENTION_DAYS,
    CONF_SHARE_LOCATION,
    CONF_SHOW_IN_SIDEBAR,
    CONF_SYSTEM_NAME,
    CONF_TODO_LISTS,
    CONF_URGENT_SENDERS,
    DEFAULT_CLEAR_ON_READ,
    DEFAULT_DISMISS_AFTER_REPLY,
    DEFAULT_GREETINGS,
    DEFAULT_KEEP_EXIF,
    DEFAULT_LIST_NOTIFY,
    DEFAULT_MAX_UPLOAD_MB,
    DEFAULT_NOTIFY_SCRIPT,
    DEFAULT_RETENTION_DAYS,
    DEFAULT_SHARE_LOCATION,
    DEFAULT_SHOW_IN_SIDEBAR,
    DEFAULT_SYSTEM_NAME,
    DOMAIN,
    NAME,
)
from .games import GAMES, enabled_games


class FamilyChatConfigFlow(ConfigFlow, domain=DOMAIN):
    """Single-instance setup without questions."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Create the entry."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is not None:
            return self.async_create_entry(title=NAME, data={})
        return self.async_show_form(step_id="user")

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        """Return the options flow."""
        return FamilyChatOptionsFlow()


class FamilyChatOptionsFlow(OptionsFlow):
    """Adjust participants, notifications and storage limits."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Show the options form."""
        if user_input is not None:
            return self.async_create_entry(data={**user_input, CONF_GAMES_OFFERED: list(GAMES)})

        users = await self.hass.auth.async_get_users()
        user_options = [
            selector.SelectOptionDict(value=user.id, label=user.name or user.id)
            for user in users
            if user.is_active and not user.system_generated
        ]
        options = self.config_entry.options
        schema = vol.Schema(
            {
                vol.Optional(
                    CONF_EXCLUDED_USERS, default=options.get(CONF_EXCLUDED_USERS, [])
                ): selector.SelectSelector(
                    selector.SelectSelectorConfig(options=user_options, multiple=True)
                ),
                vol.Optional(
                    CONF_NOTIFY_SCRIPT,
                    default=options.get(CONF_NOTIFY_SCRIPT, DEFAULT_NOTIFY_SCRIPT),
                ): selector.EntitySelector(selector.EntitySelectorConfig(domain="script")),
                vol.Optional(
                    CONF_CLEAR_ON_READ,
                    default=options.get(CONF_CLEAR_ON_READ, DEFAULT_CLEAR_ON_READ),
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_DISMISS_AFTER_REPLY,
                    default=options.get(CONF_DISMISS_AFTER_REPLY, DEFAULT_DISMISS_AFTER_REPLY),
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_SHARE_LOCATION,
                    default=options.get(CONF_SHARE_LOCATION, DEFAULT_SHARE_LOCATION),
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_KEEP_EXIF,
                    default=options.get(CONF_KEEP_EXIF, DEFAULT_KEEP_EXIF),
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_URGENT_SENDERS, default=options.get(CONF_URGENT_SENDERS, [])
                ): selector.SelectSelector(
                    selector.SelectSelectorConfig(options=user_options, multiple=True)
                ),
                vol.Optional(
                    CONF_GAMES,
                    default=enabled_games(options.get(CONF_GAMES), options.get(CONF_GAMES_OFFERED)),
                ): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=list(GAMES),
                        multiple=True,
                        translation_key="games",
                        mode=selector.SelectSelectorMode.LIST,
                    )
                ),
                vol.Optional(
                    CONF_TODO_LISTS, default=options.get(CONF_TODO_LISTS, [])
                ): selector.EntitySelector(selector.EntitySelectorConfig(domain="todo", multiple=True)),
                vol.Optional(
                    CONF_LIST_NOTIFY, default=options.get(CONF_LIST_NOTIFY, DEFAULT_LIST_NOTIFY)
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_GREETINGS, default=options.get(CONF_GREETINGS, DEFAULT_GREETINGS)
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_SHOW_IN_SIDEBAR,
                    default=options.get(CONF_SHOW_IN_SIDEBAR, DEFAULT_SHOW_IN_SIDEBAR),
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_SYSTEM_NAME, default=options.get(CONF_SYSTEM_NAME, DEFAULT_SYSTEM_NAME)
                ): selector.TextSelector(),
                vol.Optional(
                    CONF_RETENTION_DAYS,
                    default=options.get(CONF_RETENTION_DAYS, DEFAULT_RETENTION_DAYS),
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=0, max=3650, step=1, mode=selector.NumberSelectorMode.BOX
                    )
                ),
                vol.Optional(
                    CONF_MAX_UPLOAD_MB,
                    default=options.get(CONF_MAX_UPLOAD_MB, DEFAULT_MAX_UPLOAD_MB),
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=1, max=1024, step=1, mode=selector.NumberSelectorMode.BOX
                    )
                ),
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)
