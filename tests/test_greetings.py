"""The New Year greeting on the family wall."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant_custom_component.common import MockUser, async_fire_time_changed

from custom_components.family_chat.const import (
    CONF_GREETINGS,
    EVENT_MESSAGE_RECEIVED,
    WALL_CONVERSATION_ID,
)
from custom_components.family_chat.manager import Forbidden
from custom_components.family_chat.models import get_data


@pytest.fixture(autouse=True)
async def new_years_eve(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Start every test on New Year's Eve in Budapest, before the chat is set up."""
    await hass.config.async_set_time_zone("Europe/Budapest")
    freezer.move_to(_local(2026, 12, 31, 23, 50))
    # freezegun leaves executor threads, where the store runs, on the real time.
    clock = SimpleNamespace(time=lambda: freezer().replace(tzinfo=UTC).timestamp())
    monkeypatch.setattr("custom_components.family_chat.store.time", clock)


def _local(*args: int) -> datetime:
    return datetime(*args, tzinfo=dt_util.get_time_zone("Europe/Budapest"))


async def _go_to(hass: HomeAssistant, freezer: FrozenDateTimeFactory, when: datetime) -> None:
    freezer.move_to(when)
    async_fire_time_changed(hass, when)
    await hass.async_block_till_done(wait_background_tasks=True)


async def _greetings(hass: HomeAssistant, user_id: str) -> list[dict[str, Any]]:
    messages = await get_data(hass).manager.async_list_messages(user_id, WALL_CONVERSATION_ID)
    return [m for m in messages if (m["extra"] or {}).get("greeting")]


async def _bootstrap(client) -> dict[str, Any]:
    await client.send_json_auto_id({"type": "family_chat/bootstrap"})
    result = await client.receive_json()
    assert result["success"], result
    return result["result"]


async def test_posted_once_at_local_midnight(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """Midnight is that of the house; the notification is silent and in the reader's language."""
    manager = get_data(hass).manager
    await manager.async_update_prefs(hass_read_only_user.id, {"language": "hu"})
    events: list[Any] = []
    hass.bus.async_listen(EVENT_MESSAGE_RECEIVED, events.append)

    await _go_to(hass, freezer, _local(2026, 12, 31, 23, 59, 58))
    assert await _greetings(hass, hass_admin_user.id) == []

    await _go_to(hass, freezer, _local(2027, 1, 1, 0, 0, 1))
    [message] = await _greetings(hass, hass_admin_user.id)
    assert message["sender_id"] == "system"
    assert message["extra"]["greeting"]["year"] == 2027
    # No text, so automations that read wall posts aloud have nothing to say.
    assert [e.data["text"] for e in events] == [""]

    calls = {c.data["to"][0]: c.data for c in announce_calls}
    assert set(calls) == {"admin", "kid"}
    assert all(c["silent"] is True for c in calls.values())
    assert "Happy New Year, family! 🎆" in calls["admin"]["message"]
    assert "Boldog új évet, család! 🎆" in calls["kid"]["message"]

    # A restart in the first hour does not repeat it, nor does the next day.
    assert await hass.config_entries.async_reload(setup_chat.entry_id)
    await _go_to(hass, freezer, _local(2027, 1, 2, 0, 0, 1))
    assert len(await _greetings(hass, hass_admin_user.id)) == 1

    await _go_to(hass, freezer, _local(2028, 1, 1, 0, 0, 1))
    assert [m["extra"]["greeting"]["year"] for m in await _greetings(hass, hass_admin_user.id)] == [
        2027,
        2028,
    ]


@pytest.mark.parametrize(("minute", "hour", "expected"), [(20, 0, 1), (0, 8, 0)])
async def test_start_after_midnight(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    setup_chat,
    hass_admin_user: MockUser,
    hour: int,
    minute: int,
    expected: int,
) -> None:
    """Home Assistant that was down at midnight catches up, but not hours later."""
    await hass.config_entries.async_unload(setup_chat.entry_id)
    await _go_to(hass, freezer, _local(2027, 1, 1, hour, minute))
    assert await hass.config_entries.async_setup(setup_chat.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert len(await _greetings(hass, hass_admin_user.id)) == expected


async def test_option_off(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    setup_chat,
    hass_admin_user: MockUser,
) -> None:
    """With the option off nothing is posted."""
    hass.config_entries.async_update_entry(setup_chat, options={CONF_GREETINGS: False})
    await hass.async_block_till_done()
    await _go_to(hass, freezer, _local(2027, 1, 1, 0, 0, 1))
    assert await _greetings(hass, hass_admin_user.id) == []


async def test_animation_is_offered_until_seen(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
) -> None:
    """The first opening of the chat gets the greeting, for a week, per person."""
    client = await hass_ws_client(hass)
    assert (await _bootstrap(client))["greeting"] is None

    await _go_to(hass, freezer, _local(2027, 1, 1, 0, 0, 1))
    greeting = (await _bootstrap(client))["greeting"]
    assert greeting["extra"]["greeting"]["texts"]["hu"]["title"]

    await client.send_json_auto_id({"type": "family_chat/prefs/set", "greeting_seen": greeting["id"]})
    assert (await client.receive_json())["success"]
    assert (await _bootstrap(client))["greeting"] is None

    manager = get_data(hass).manager
    assert (await manager.async_unseen_greeting(hass_read_only_user.id))["id"] == greeting["id"]
    freezer.tick(timedelta(days=8))
    assert await manager.async_unseen_greeting(hass_read_only_user.id) is None


async def test_preview_posts_nothing(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """The hidden command shows the coming greeting to the caller only."""
    client = await hass_ws_client(hass)
    for when, year in (
        (_local(2026, 12, 31, 23, 55), 2027),
        (_local(2027, 1, 1, 9), 2027),
        (_local(2027, 1, 2, 9), 2028),
    ):
        freezer.move_to(when)
        await client.send_json_auto_id({"type": "family_chat/greetings/preview"})
        result = (await client.receive_json())["result"]
        assert (result["id"], result["year"]) == ("new_year", year)
    assert await _greetings(hass, hass_admin_user.id) == []
    assert announce_calls == []


async def test_card_cannot_be_forwarded(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
) -> None:
    """The card has no text to forward."""
    await _go_to(hass, freezer, _local(2027, 1, 1, 0, 0, 1))
    [message] = await _greetings(hass, hass_admin_user.id)
    manager = get_data(hass).manager
    direct = await manager.async_open_direct(hass_admin_user.id, hass_read_only_user.id)
    with pytest.raises(Forbidden):
        await manager.async_forward_message(
            hass_admin_user.id, WALL_CONVERSATION_ID, message["id"], direct["id"]
        )
