"""Shared lists: Home Assistant to-do lists as list chats."""

from __future__ import annotations

from collections.abc import AsyncGenerator
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.setup import async_setup_component
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, MockUser

from custom_components.family_chat.const import CONF_LIST_NOTIFY, CONF_TODO_LISTS, DOMAIN
from custom_components.family_chat.lists import clean_item, normalize, split_items
from custom_components.family_chat.models import get_data

LIST = "todo.shopping_list"


async def _cmd(client, payload: dict[str, Any]) -> dict[str, Any]:
    await client.send_json_auto_id(payload)
    while True:
        msg = await client.receive_json()
        if msg.get("type") == "event":
            continue
        return msg


async def _items(hass: HomeAssistant) -> dict[str, str]:
    """summary -> status of every item on the shopping list."""
    items = await get_data(hass).lists.async_items(LIST)
    return {item["summary"]: item["status"] for item in items}


@pytest.fixture
async def setup_lists(
    hass: HomeAssistant,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
    tmp_path: Path,
) -> AsyncGenerator[MockConfigEntry, Any]:
    """Family Chat with the shopping list shared and notifications on."""
    hass.config.config_dir = str(tmp_path)
    assert await async_setup_component(hass, "http", {})
    shopping = MockConfigEntry(domain="shopping_list", data={}, unique_id="shopping_list")
    shopping.add_to_hass(hass)
    assert await hass.config_entries.async_setup(shopping.entry_id)
    hass.states.async_set("person.admin", "home", {"user_id": hass_admin_user.id, "friendly_name": "Admin"})
    hass.states.async_set("person.kid", "home", {"user_id": hass_read_only_user.id, "friendly_name": "Kid"})
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={},
        unique_id=DOMAIN,
        options={CONF_TODO_LISTS: [LIST], CONF_LIST_NOTIFY: True},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    yield entry
    await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()


def test_text_helpers() -> None:
    """Items are compared without case, accents and extra spaces, and split when typed together."""
    assert normalize("  Tejföl  ZSÍROS ") == normalize("tejfol zsiros")
    assert normalize("Őszibarack") == "oszibarack"
    assert clean_item("- kenyér") == "kenyér"
    assert clean_item("2. tojás") == "tojás"
    assert clean_item("[ ] alma") == "alma"
    assert split_items("tej, kenyér\n• tojás; ;") == ["tej", "kenyér", "tojás"]


async def test_bootstrap_lists_and_off_by_default(hass: HomeAssistant, setup_lists, hass_ws_client) -> None:
    """The panel learns the lists and what they support."""
    client = await hass_ws_client(hass)
    boot = await _cmd(client, {"type": "family_chat/bootstrap"})
    assert boot["result"]["lists"] == [
        {
            "entity_id": LIST,
            "name": "Shopping List",
            "available": True,
            "can_add": True,
            "can_update": True,
            "can_delete": True,
        }
    ]


async def test_lists_off_without_choice(hass: HomeAssistant, setup_chat, hass_ws_client) -> None:
    """No list chosen: nothing is loaded and the panel gets no lists."""
    assert get_data(hass).lists is None
    client = await hass_ws_client(hass)
    boot = await _cmd(client, {"type": "family_chat/bootstrap"})
    assert boot["result"]["lists"] == []


async def test_add_without_duplicates(
    hass: HomeAssistant,
    setup_lists,
    hass_ws_client,
    announce_calls: list[ServiceCall],
) -> None:
    """Existing items are not added again; completed ones come back to the list."""
    client = await hass_ws_client(hass)
    result = await _cmd(
        client, {"type": "family_chat/lists/add", "entity_id": LIST, "items": ["Tej, kenyér", "tej"]}
    )
    assert result["success"], result
    assert [(r["item"], r["result"]) for r in result["result"]["results"]] == [
        ("Tej", "added"),
        ("kenyér", "added"),
    ]
    assert await _items(hass) == {"Tej": "needs_action", "kenyér": "needs_action"}
    await hass.async_block_till_done()
    # The other person gets a silent notification that opens the list.
    assert len(announce_calls) == 1
    data = announce_calls[0].data
    assert data["to"] == ["kid"]
    assert data["silent"] is True
    assert data["url"] == f"/family-chat/{LIST}"
    assert "Tej, kenyér" in data["message"]

    items = await get_data(hass).lists.async_items(LIST)
    milk = next(i for i in items if i["summary"] == "Tej")
    done = await _cmd(
        client, {"type": "family_chat/lists/update", "entity_id": LIST, "uid": milk["uid"], "done": True}
    )
    assert done["success"], done
    assert (await _items(hass))["Tej"] == "completed"

    again = await _cmd(
        client, {"type": "family_chat/lists/add", "entity_id": LIST, "items": ["  TEJ ", "Kenyer", "alma"]}
    )
    assert [(r["item"], r["result"]) for r in again["result"]["results"]] == [
        ("Tej", "restored"),
        ("kenyér", "exists"),
        ("alma", "added"),
    ]
    assert await _items(hass) == {"Tej": "needs_action", "kenyér": "needs_action", "alma": "needs_action"}

    # Only duplicates: nothing changes and nobody is notified.
    calls = len(announce_calls)
    exists = await _cmd(client, {"type": "family_chat/lists/add", "entity_id": LIST, "items": ["ALMA"]})
    assert exists["result"]["results"][0]["result"] == "exists"
    await hass.async_block_till_done()
    assert len(announce_calls) == calls


async def test_add_without_splitting(hass: HomeAssistant, setup_lists, hass_ws_client) -> None:
    """Poll results are moved over as they are, with their commas."""
    client = await hass_ws_client(hass)
    result = await _cmd(
        client,
        {
            "type": "family_chat/lists/add",
            "entity_id": LIST,
            "items": ["Rántott hús, rizs", "Pizza"],
            "split": False,
        },
    )
    assert [r["item"] for r in result["result"]["results"]] == ["Rántott hús, rizs", "Pizza"]


async def test_rename_remove_and_clear(hass: HomeAssistant, setup_lists, hass_ws_client) -> None:
    """Rename refuses an existing name; remove and clear completed delete."""
    client = await hass_ws_client(hass)
    await _cmd(
        client, {"type": "family_chat/lists/add", "entity_id": LIST, "items": ["tej", "kenyér", "alma"]}
    )
    items = {i["summary"]: i["uid"] for i in await get_data(hass).lists.async_items(LIST)}

    clash = await _cmd(
        client,
        {"type": "family_chat/lists/update", "entity_id": LIST, "uid": items["tej"], "rename": "Kenyér"},
    )
    assert clash["error"]["code"] == "exists"
    renamed = await _cmd(
        client,
        {
            "type": "family_chat/lists/update",
            "entity_id": LIST,
            "uid": items["tej"],
            "rename": " zsíros tej ",
        },
    )
    assert renamed["result"] == {"item": "zsíros tej"}

    removed = await _cmd(
        client, {"type": "family_chat/lists/remove", "entity_id": LIST, "uids": [items["alma"]]}
    )
    assert removed["success"], removed
    await _cmd(
        client, {"type": "family_chat/lists/update", "entity_id": LIST, "uid": items["kenyér"], "done": True}
    )
    cleared = await _cmd(client, {"type": "family_chat/lists/clear_completed", "entity_id": LIST})
    assert cleared["success"], cleared
    assert await _items(hass) == {"zsíros tej": "needs_action"}


async def test_only_chosen_lists(hass: HomeAssistant, setup_lists, hass_ws_client) -> None:
    """Lists that were not chosen cannot be changed through the chat."""
    client = await hass_ws_client(hass)
    result = await _cmd(client, {"type": "family_chat/lists/add", "entity_id": "todo.other", "items": ["x"]})
    assert result["error"]["code"] == "not_found"
    empty = await _cmd(client, {"type": "family_chat/lists/add", "entity_id": LIST, "items": [" , - "]})
    assert empty["error"]["code"] == "invalid"


async def test_seen_items_for_the_unread_badge(
    hass: HomeAssistant, setup_lists, hass_ws_client, hass_admin_user: MockUser
) -> None:
    """Seen items are kept per person; your own additions count as seen."""
    client = await hass_ws_client(hass)
    boot = await _cmd(client, {"type": "family_chat/bootstrap"})
    assert boot["result"]["list_seen"] == {}

    lists = get_data(hass).lists
    # Never opened: own additions do not create a record.
    await lists.async_add(hass_admin_user.id, LIST, ["tej"])
    assert lists.seen_for(hass_admin_user.id) == {}

    milk = (await lists.async_items(LIST))[0]["uid"]
    seen = await _cmd(client, {"type": "family_chat/lists/seen", "entity_id": LIST, "uids": [milk]})
    assert seen["success"], seen
    await lists.async_add(hass_admin_user.id, LIST, ["kenyér"])
    uids = {i["summary"]: i["uid"] for i in await lists.async_items(LIST)}
    assert lists.seen_for(hass_admin_user.id) == {LIST: [milk, uids["kenyér"]]}

    boot = await _cmd(client, {"type": "family_chat/bootstrap"})
    assert boot["result"]["list_seen"] == {LIST: [milk, uids["kenyér"]]}
