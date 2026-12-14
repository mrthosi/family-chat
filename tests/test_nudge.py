"""Nudges: a vibration that asks one person for attention."""

from __future__ import annotations

from typing import Any

from homeassistant.core import Context, HomeAssistant, ServiceCall
import pytest
from pytest_homeassistant_custom_component.common import MockUser

from custom_components.family_chat.const import DOMAIN, NUDGE_VIBRATION, WALL_CONVERSATION_ID
from custom_components.family_chat.manager import Forbidden, NotFound
from custom_components.family_chat.models import get_data


async def _cmd(client, payload: dict[str, Any]) -> dict[str, Any]:
    await client.send_json_auto_id(payload)
    while True:
        msg = await client.receive_json()
        if msg.get("type") == "event":
            continue
        return msg


async def test_nudge_notifies_only_the_target(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """A nudge has its own type, vibration, tag and Here I am button, and passes mute."""
    manager = get_data(hass).manager
    conversation = await manager.async_open_direct(hass_admin_user.id, hass_read_only_user.id)
    cid = conversation["id"]
    await manager.async_set_muted(hass_read_only_user.id, cid, True)

    client = await hass_ws_client(hass)
    result = await _cmd(
        client, {"type": "family_chat/nudge", "conversation_id": cid, "user_id": hass_read_only_user.id}
    )
    assert result["success"], result
    message = result["result"]
    assert message["text"] == ""
    assert message["extra"]["nudge"] == {"to": hass_read_only_user.id}
    await hass.async_block_till_done()

    assert len(announce_calls) == 1
    data = announce_calls[0].data
    assert data["to"] == ["kid"]
    assert data["notification_type"] == "nudge"
    assert data["vibration"] == NUDGE_VIBRATION
    assert data["tag"] == f"family_chat_nudge_{message['id']}"
    assert data["alert_once"] is False
    assert "sos" not in data and "silent" not in data
    assert data["message"].startswith("Admin: 👋")
    assert data["notification_actions"][0]["action"] == f"FAMILY_CHAT_NUDGE_OK_{cid}_{message['id']}"

    # Once a minute per sender and recipient.
    again = await _cmd(
        client, {"type": "family_chat/nudge", "conversation_id": cid, "user_id": hass_read_only_user.id}
    )
    assert not again["success"]
    assert again["error"]["code"] == "rate_limited"

    # Not yourself, and not someone outside the conversation.
    self_nudge = await _cmd(
        client, {"type": "family_chat/nudge", "conversation_id": cid, "user_id": hass_admin_user.id}
    )
    assert self_nudge["error"]["code"] == "invalid"


async def test_nudge_in_group_and_ack(
    hass: HomeAssistant,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """In a group only the target is notified; Here I am answers once, to the nudger."""
    manager = get_data(hass).manager
    nudge = await manager.async_nudge(hass_admin_user.id, WALL_CONVERSATION_ID, hass_read_only_user.id)
    await hass.async_block_till_done()
    assert [c.data["to"] for c in announce_calls] == [["kid"]]
    announce_calls.clear()

    hass.bus.async_fire(
        "mobile_app_notification_action",
        {"action": f"FAMILY_CHAT_NUDGE_OK_{WALL_CONVERSATION_ID}_{nudge['id']}"},
        context=Context(user_id=hass_read_only_user.id),
    )
    await hass.async_block_till_done()
    messages = await manager.async_list_messages(hass_admin_user.id, WALL_CONVERSATION_ID)
    ack = messages[-1]
    assert ack["sender_id"] == hass_read_only_user.id
    assert ack["extra"]["nudge_ack"] == {"of": nudge["id"], "to": hass_admin_user.id}
    assert len(announce_calls) == 1
    assert announce_calls[0].data["to"] == ["admin"]
    assert announce_calls[0].data["silent"] is True
    assert announce_calls[0].data["message"].endswith("👍 Here I am")

    # A second tap (or the panel button) does not answer again.
    assert await manager.async_nudge_ack(hass_read_only_user.id, WALL_CONVERSATION_ID, nudge["id"]) is None
    manager._acked_nudges.clear()  # also survives a restart: checked in the database
    assert await manager.async_nudge_ack(hass_read_only_user.id, WALL_CONVERSATION_ID, nudge["id"]) is None

    # Only the nudged person can answer.
    with pytest.raises(NotFound):
        await manager.async_nudge_ack(hass_admin_user.id, WALL_CONVERSATION_ID, nudge["id"])


async def test_nudge_service(
    hass: HomeAssistant,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """Automations nudge from Home without a limit; a person nudges in the direct chat."""
    for _ in range(2):
        response = await hass.services.async_call(
            DOMAIN, "nudge", {"to": "person.kid"}, blocking=True, return_response=True
        )
        assert len(response["messages"]) == 1
    await hass.async_block_till_done()
    assert [c.data["notification_type"] for c in announce_calls] == ["nudge", "nudge"]
    # Home's nudges have no Here I am button: nobody to answer to.
    assert "notification_actions" not in announce_calls[0].data

    await hass.services.async_call(
        DOMAIN, "nudge", {"to": "Kid"}, blocking=True, context=Context(user_id=hass_admin_user.id)
    )
    manager = get_data(hass).manager
    direct = await manager.async_open_direct(hass_admin_user.id, hass_read_only_user.id)
    messages = await manager.async_list_messages(hass_admin_user.id, direct["id"])
    assert messages[-1]["extra"]["nudge"] == {"to": hass_read_only_user.id}


async def test_nudge_cannot_be_edited_or_forwarded(
    hass: HomeAssistant, setup_chat, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    """A nudge is an event, not text."""
    manager = get_data(hass).manager
    nudge = await manager.async_nudge(hass_admin_user.id, WALL_CONVERSATION_ID, hass_read_only_user.id)
    with pytest.raises(Forbidden):
        await manager.async_edit_message(hass_admin_user.id, WALL_CONVERSATION_ID, nudge["id"], "hi")
    with pytest.raises(Forbidden):
        await manager.async_forward_message(
            hass_admin_user.id, WALL_CONVERSATION_ID, nudge["id"], WALL_CONVERSATION_ID
        )
