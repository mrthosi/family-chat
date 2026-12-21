"""Integration tests: WebSocket API, permissions, notifications, media, service."""

from __future__ import annotations

from typing import Any

import aiohttp
from homeassistant.components import frontend
from homeassistant.core import Context, HomeAssistant, ServiceCall
from homeassistant.helpers import device_registry as dr
from pytest_homeassistant_custom_component.common import MockConfigEntry, MockUser, async_mock_service

from custom_components.family_chat.const import DOMAIN, WALL_CONVERSATION_ID
from custom_components.family_chat.models import get_data
from custom_components.family_chat.notify import shared_text


async def _ws(hass_ws_client, hass: HomeAssistant, token: str | None = None):
    return await (hass_ws_client(hass, token) if token else hass_ws_client(hass))


async def _cmd(client, payload: dict[str, Any]) -> dict[str, Any]:
    await client.send_json_auto_id(payload)
    return await _receive(client)


async def _receive(client) -> dict[str, Any]:
    """Return the next message, skipping presence updates."""
    while True:
        msg = await client.receive_json()
        if msg.get("type") == "event" and msg["event"].get("type") == "presence":
            continue
        return msg


async def test_bootstrap_and_wall(
    hass: HomeAssistant, setup_chat, hass_ws_client, hass_admin_user: MockUser
) -> None:
    """Both people see the family wall."""
    client = await _ws(hass_ws_client, hass)
    result = await _cmd(client, {"type": "family_chat/bootstrap"})
    assert result["success"], result
    data = result["result"]
    assert data["me"] == hass_admin_user.id
    assert data["is_admin"] is True
    assert {p["name"] for p in data["participants"]} == {"Admin", "Kid", "Home"}
    wall = [c for c in data["conversations"] if c["id"] == WALL_CONVERSATION_ID]
    assert wall and len(wall[0]["members"]) == 2


async def test_direct_chat_flow_and_notification(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
    announce_calls: list[ServiceCall],
) -> None:
    """Send, react, read and get notified through script.announce."""
    admin = await _ws(hass_ws_client, hass)
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)

    opened = await _cmd(admin, {"type": "family_chat/direct/open", "user_id": hass_read_only_user.id})
    assert opened["success"], opened
    conversation_id = opened["result"]["id"]

    # Kid subscribes to live updates.
    sub = await _cmd(kid, {"type": "family_chat/subscribe", "language": "hu"})
    assert sub["success"]
    sub_id = sub["id"]

    sent = await _cmd(
        admin, {"type": "family_chat/messages/send", "conversation_id": conversation_id, "text": "Szia!"}
    )
    assert sent["success"], sent
    message_id = sent["result"]["id"]

    event = await _receive(kid)
    assert event["id"] == sub_id
    assert event["event"]["type"] == "message"
    assert event["event"]["message"]["text"] == "Szia!"

    await hass.async_block_till_done()
    assert len(announce_calls) == 1
    payload = announce_calls[0].data
    assert payload["notification_type"] == "chat_private"
    assert payload["to"] == ["kid"]
    assert payload["message"] == "Admin: Szia!"
    assert payload["tag"] == f"family_chat_{conversation_id}"
    assert payload["url"] == f"/family-chat/{conversation_id}"
    assert payload["alert_once"] is False
    # Kid's client reported Hungarian, so the buttons are Hungarian.
    assert payload["notification_actions"][0]["title"] == "Válasz"
    assert payload["notification_actions"][0]["behavior"] == "textInput"

    await kid.send_json_auto_id(
        {
            "type": "family_chat/messages/react",
            "conversation_id": conversation_id,
            "message_id": message_id,
            "emoji": "❤️",
        }
    )
    # The live event and the command result may arrive in either order.
    replies = [await _receive(kid), await _receive(kid)]
    assert {r["type"] for r in replies} == {"event", "result"}
    assert all(r["success"] for r in replies if r["type"] == "result")
    assert [r["event"]["type"] for r in replies if r["type"] == "event"] == ["reaction"]

    unread = hass.states.get("sensor.family_chat_kid_unread_messages")
    assert unread is not None and unread.state == "1"
    has_unread = hass.states.get("binary_sensor.family_chat_kid_has_unread_messages")
    assert has_unread is not None and has_unread.state == "on"

    await kid.send_json_auto_id({"type": "family_chat/messages/read", "conversation_id": conversation_id})
    replies = [await _receive(kid), await _receive(kid)]
    read = next(r for r in replies if r["type"] == "result")
    assert read["result"]["last_read_id"] == message_id
    await hass.async_block_till_done()
    assert hass.states.get("sensor.family_chat_kid_unread_messages").state == "0"
    assert hass.states.get("binary_sensor.family_chat_kid_has_unread_messages").state == "off"


async def test_no_notification_while_viewing(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
    announce_calls: list[ServiceCall],
) -> None:
    """A person looking at the conversation gets no push."""
    admin = await _ws(hass_ws_client, hass)
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    conversation_id = (
        await _cmd(admin, {"type": "family_chat/direct/open", "user_id": hass_read_only_user.id})
    )["result"]["id"]
    await _cmd(kid, {"type": "family_chat/subscribe"})
    viewing = await _cmd(
        kid,
        {"type": "family_chat/viewing", "conversation_id": conversation_id},
    )
    assert viewing["success"]
    await _cmd(admin, {"type": "family_chat/messages/send", "conversation_id": conversation_id, "text": "x"})
    await hass.async_block_till_done()
    assert announce_calls == []


async def test_outsider_cannot_read(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """A group the kid is not in is invisible to them."""
    data = get_data(hass)
    # Add a third participant so the admin can make a group without the kid.
    third = await hass.auth.async_create_user("Third")
    hass.states.async_set("person.third", "home", {"user_id": third.id, "friendly_name": "Third"})
    await hass.async_block_till_done()
    await data.manager.async_refresh_participants()

    admin = await _ws(hass_ws_client, hass)
    group = await _cmd(admin, {"type": "family_chat/groups/create", "name": "Parents", "members": [third.id]})
    assert group["success"], group
    group_id = group["result"]["id"]

    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    for payload in (
        {"type": "family_chat/messages/list", "conversation_id": group_id},
        {"type": "family_chat/messages/send", "conversation_id": group_id, "text": "hi"},
        {"type": "family_chat/groups/delete", "conversation_id": group_id},
    ):
        result = await _cmd(kid, payload)
        assert not result["success"]
        assert result["error"]["code"] == "not_found"


async def test_only_admin_deletes_group(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """Anyone can create a group; only an administrator can delete it."""
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    group = await _cmd(
        kid, {"type": "family_chat/groups/create", "name": "Games", "members": [hass_admin_user.id]}
    )
    assert group["success"], group
    group_id = group["result"]["id"]
    denied = await _cmd(kid, {"type": "family_chat/groups/delete", "conversation_id": group_id})
    assert denied["error"]["code"] == "forbidden"
    admin = await _ws(hass_ws_client, hass)
    allowed = await _cmd(admin, {"type": "family_chat/groups/delete", "conversation_id": group_id})
    assert allowed["success"], allowed


async def test_clear_history_for_me_and_for_everyone(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_client,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """Anyone clears their own view; only an administrator clears for everyone."""
    admin = await _ws(hass_ws_client, hass)
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    cid = (await _cmd(admin, {"type": "family_chat/direct/open", "user_id": hass_read_only_user.id}))[
        "result"
    ]["id"]
    client = await hass_client()
    form = aiohttp.FormData()
    form.add_field("conversation_id", cid)
    form.add_field("file", b"\xff\xd8photo", filename="p.jpg", content_type="image/jpeg")
    uploaded = await (await client.post("/api/family_chat/upload", data=form)).json()
    send = {"type": "family_chat/messages/send", "conversation_id": cid}
    assert (await _cmd(admin, {**send, "text": "Teszt", "attachment_ids": [uploaded["id"]]}))["success"]
    messages = {"type": "family_chat/messages/list", "conversation_id": cid}
    get = {"type": "family_chat/conversations/get", "conversation_id": cid}

    # Clear for me: gone for the kid only.
    clear = {"type": "family_chat/conversations/clear", "conversation_id": cid}
    assert (await _cmd(kid, clear))["success"]
    assert (await _cmd(kid, messages))["result"] == []
    conv = (await _cmd(kid, get))["result"]
    assert conv["unread"] == 0 and conv["last_message"] is None
    search = {"type": "family_chat/search", "query": "teszt"}
    assert (await _cmd(kid, search))["result"] == []
    assert len((await _cmd(admin, messages))["result"]) == 1
    assert len((await _cmd(admin, search))["result"]) == 1

    # Clear for everyone: administrators only; files are removed.
    denied = await _cmd(kid, {**clear, "everyone": True})
    assert denied["error"]["code"] == "forbidden"
    media = get_data(hass).media
    assert media.path_for(uploaded["id"]).exists()
    assert (await _cmd(admin, {**clear, "everyone": True}))["success"]
    assert (await _cmd(admin, messages))["result"] == []
    assert (await _cmd(admin, search))["result"] == []
    assert not media.path_for(uploaded["id"]).exists()
    assert (await _cmd(admin, get))["success"]

    # The chat goes on.
    assert (await _cmd(admin, {**send, "text": "Új"}))["success"]
    assert [m["text"] for m in (await _cmd(kid, messages))["result"]] == ["Új"]


async def test_wall_cannot_be_left(hass: HomeAssistant, setup_chat, hass_ws_client) -> None:
    """The family wall is permanent."""
    admin = await _ws(hass_ws_client, hass)
    result = await _cmd(admin, {"type": "family_chat/groups/leave", "conversation_id": WALL_CONVERSATION_ID})
    assert result["error"]["code"] == "forbidden"


async def test_reply_from_notification(
    hass: HomeAssistant,
    setup_chat,
    hass_read_only_user: MockUser,
    hass_admin_user: MockUser,
) -> None:
    """The Reply button posts the typed text as the phone's owner."""
    manager = get_data(hass).manager
    conversation = await manager.async_open_direct(hass_admin_user.id, hass_read_only_user.id)
    hass.bus.async_fire(
        "mobile_app_notification_action",
        {"action": f"FAMILY_CHAT_REPLY_{conversation['id']}", "reply_text": "On my way"},
        context=Context(user_id=hass_read_only_user.id),
    )
    await hass.async_block_till_done()
    messages = await manager.async_list_messages(hass_admin_user.id, conversation["id"])
    assert [(m["sender_id"], m["text"]) for m in messages] == [(hass_read_only_user.id, "On my way")]


async def test_upload_and_media_access(
    hass: HomeAssistant,
    setup_chat,
    hass_client,
    hass_client_no_auth,
    hass_ws_client,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """Upload a photo, send it, fetch it via signed URL and via the push link."""
    admin_ws = await _ws(hass_ws_client, hass)
    conversation_id = (
        await _cmd(admin_ws, {"type": "family_chat/direct/open", "user_id": hass_read_only_user.id})
    )["result"]["id"]

    client = await hass_client()
    form = aiohttp.FormData()
    form.add_field("conversation_id", conversation_id)
    form.add_field("width", "2")
    form.add_field("height", "1")
    form.add_field("thumbnail", b"thumb", filename="t.jpg", content_type="image/jpeg")
    form.add_field("file", b"\xff\xd8photo", filename="../../evil.jpg", content_type="image/jpeg")
    response = await client.post("/api/family_chat/upload", data=form)
    assert response.status == 200, await response.text()
    uploaded = await response.json()
    assert uploaded["filename"] == "evil.jpg"

    sent = await _cmd(
        admin_ws,
        {
            "type": "family_chat/messages/send",
            "conversation_id": conversation_id,
            "attachment_ids": [uploaded["id"]],
        },
    )
    assert sent["success"], sent
    attachment = sent["result"]["attachments"][0]
    assert attachment["width"] == 2

    no_auth = await hass_client_no_auth()
    media = await no_auth.get(attachment["url"])
    assert media.status == 200
    assert await media.read() == b"\xff\xd8photo"
    assert media.headers["X-Content-Type-Options"] == "nosniff"
    thumb = await no_auth.get(attachment["thumb_url"])
    assert await thumb.read() == b"thumb"
    assert "Content-Disposition" not in media.headers
    download = await no_auth.get(attachment["download_url"])
    assert download.status == 200
    assert await download.read() == b"\xff\xd8photo"
    assert download.headers["Content-Disposition"].startswith('attachment; filename="evil.jpg"')
    assert attachment["download_url"].startswith(
        f"/api/family_chat/media/{uploaded['id']}/download/evil.jpg?"
    )

    # Unsigned access is refused.
    assert (await no_auth.get(f"/api/family_chat/media/{uploaded['id']}")).status == 401

    await hass.async_block_till_done()
    push_url = announce_calls[-1].data["image"]
    assert announce_calls[-1].data["message"] == "Admin: 📷 Photo"
    push = await no_auth.get(push_url)
    assert push.status == 200 and await push.read() == b"thumb"
    tampered = push_url[:-1] + ("0" if push_url[-1] != "0" else "1")
    assert (await no_auth.get(tampered)).status == 404

    # The download URL ends with the original name, also with accents and "#".
    form = aiohttp.FormData()
    form.add_field("conversation_id", conversation_id)
    form.add_field("file", b"\xff\xd8two", filename="Nyaralás #1.jpg", content_type="image/jpeg")
    second = await (await client.post("/api/family_chat/upload", data=form)).json()
    sent = await _cmd(
        admin_ws,
        {
            "type": "family_chat/messages/send",
            "conversation_id": conversation_id,
            "attachment_ids": [second["id"]],
        },
    )
    url = sent["result"]["attachments"][0]["download_url"]
    assert "/download/Nyaralás _1.jpg?" in url
    download = await no_auth.get(url)
    assert download.status == 200, await download.text()
    assert download.headers["Content-Disposition"] == (
        "attachment; filename=\"Nyaralas #1.jpg\"; filename*=UTF-8''Nyaral%C3%A1s%20%231.jpg"
    )


async def test_upload_rejects_non_member(hass: HomeAssistant, setup_chat, hass_client) -> None:
    """Uploading into an unknown conversation fails before storing bytes."""
    client = await hass_client()
    form = aiohttp.FormData()
    form.add_field("conversation_id", "nope")
    form.add_field("file", b"data", filename="a.txt", content_type="text/plain")
    response = await client.post("/api/family_chat/upload", data=form)
    assert response.status == 403


async def test_service_send_message(
    hass: HomeAssistant,
    setup_chat,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """Automations post as the Home sender, to the wall or to a person."""
    response = await hass.services.async_call(
        DOMAIN, "send_message", {"message": "Dinner is ready"}, blocking=True, return_response=True
    )
    assert response["messages"][0]["conversation_id"] == WALL_CONVERSATION_ID
    response = await hass.services.async_call(
        DOMAIN,
        "send_message",
        {"to": ["person.kid"], "message": "Car charged"},
        blocking=True,
        return_response=True,
    )
    manager = get_data(hass).manager
    conversation_id = response["messages"][0]["conversation_id"]
    messages = await manager.async_list_messages(hass_read_only_user.id, conversation_id)
    assert messages[0]["sender_id"] == "system"
    await hass.async_block_till_done()
    assert announce_calls[-1].data["message"] == "Home: Car charged"
    assert "notification_actions" not in announce_calls[-1].data
    # The kid cannot write into the read-only system conversation.
    try:
        await manager.async_send_message(hass_read_only_user.id, conversation_id, "hi")
    except Exception as err:
        assert getattr(err, "code", None) == "forbidden"
    else:
        raise AssertionError("expected forbidden")


async def _reply_via_notification(hass: HomeAssistant, admin_id: str, kid_id: str) -> str:
    """Send a message to the kid, then answer it from the notification."""
    manager = get_data(hass).manager
    conversation = await manager.async_open_direct(admin_id, kid_id)
    await manager.async_send_message(admin_id, conversation["id"], "Dinner?")
    await hass.async_block_till_done()
    hass.bus.async_fire(
        "mobile_app_notification_action",
        {"action": f"FAMILY_CHAT_REPLY_{conversation['id']}", "reply_text": "Yes"},
        context=Context(user_id=kid_id),
    )
    await hass.async_block_till_done()
    return conversation["id"]


async def test_notification_stays_open_after_reply_by_default(
    hass: HomeAssistant,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """Without dismiss_after_reply no clear_notification is sent, even with clear_on_read."""
    hass.config_entries.async_update_entry(setup_chat, options={"clear_on_read": True})
    await hass.async_block_till_done()
    announce_calls.clear()
    await _reply_via_notification(hass, hass_admin_user.id, hass_read_only_user.id)
    assert all(call.data["message"] != "clear_notification" for call in announce_calls)


async def test_dismiss_after_reply(
    hass: HomeAssistant,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """With dismiss_after_reply the replying person's notification is cleared."""
    hass.config_entries.async_update_entry(setup_chat, options={"dismiss_after_reply": True})
    await hass.async_block_till_done()
    announce_calls.clear()
    conversation_id = await _reply_via_notification(hass, hass_admin_user.id, hass_read_only_user.id)
    clears = [call.data for call in announce_calls if call.data["message"] == "clear_notification"]
    assert clears == [
        {
            "message": "clear_notification",
            "notification_type": "chat_private",
            "to": ["kid"],
            "speaker": False,
            "tag": f"family_chat_{conversation_id}",
        }
    ]


async def test_edit_delete_and_permissions(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """Only the sender edits or deletes; edits are time limited."""
    admin = await _ws(hass_ws_client, hass)
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    conversation_id = (
        await _cmd(admin, {"type": "family_chat/direct/open", "user_id": hass_read_only_user.id})
    )["result"]["id"]
    message_id = (
        await _cmd(
            admin, {"type": "family_chat/messages/send", "conversation_id": conversation_id, "text": "Helo"}
        )
    )["result"]["id"]

    edited = await _cmd(
        admin,
        {
            "type": "family_chat/messages/edit",
            "conversation_id": conversation_id,
            "message_id": message_id,
            "text": "Hello",
        },
    )
    assert edited["success"], edited
    assert edited["result"]["text"] == "Hello"
    assert edited["result"]["edited_at"] is not None

    for payload in (
        {"type": "family_chat/messages/edit", "text": "hacked"},
        {"type": "family_chat/messages/delete"},
    ):
        denied = await _cmd(kid, {**payload, "conversation_id": conversation_id, "message_id": message_id})
        assert denied["error"]["code"] == "forbidden"

    # Past the edit window.
    manager = get_data(hass).manager
    await hass.async_add_executor_job(
        manager.store._db.execute, "UPDATE messages SET created_at = created_at - 3600"
    )
    late = await _cmd(
        admin,
        {
            "type": "family_chat/messages/edit",
            "conversation_id": conversation_id,
            "message_id": message_id,
            "text": "Too late",
        },
    )
    assert late["error"]["code"] == "forbidden"

    deleted = await _cmd(
        admin,
        {"type": "family_chat/messages/delete", "conversation_id": conversation_id, "message_id": message_id},
    )
    assert deleted["result"]["deleted"] is True
    assert deleted["result"]["text"] == ""


async def test_forward_copies_attachments(
    hass: HomeAssistant,
    setup_chat,
    hass_client,
    hass_ws_client,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """Forwarding a photo makes an independent copy in the target conversation."""
    admin_ws = await _ws(hass_ws_client, hass)
    direct_id = (
        await _cmd(admin_ws, {"type": "family_chat/direct/open", "user_id": hass_read_only_user.id})
    )["result"]["id"]
    client = await hass_client()
    form = aiohttp.FormData()
    form.add_field("conversation_id", direct_id)
    form.add_field("file", b"\xff\xd8pic", filename="p.jpg", content_type="image/jpeg")
    uploaded = await (await client.post("/api/family_chat/upload", data=form)).json()
    sent = await _cmd(
        admin_ws,
        {
            "type": "family_chat/messages/send",
            "conversation_id": direct_id,
            "text": "look",
            "attachment_ids": [uploaded["id"]],
        },
    )
    message_id = sent["result"]["id"]

    forwarded = await _cmd(
        admin_ws,
        {
            "type": "family_chat/messages/forward",
            "conversation_id": direct_id,
            "message_id": message_id,
            "target_id": WALL_CONVERSATION_ID,
        },
    )
    assert forwarded["success"], forwarded
    result = forwarded["result"]
    assert result["conversation_id"] == WALL_CONVERSATION_ID
    assert result["text"] == "look"
    assert result["extra"]["forwarded"] is True
    copy = result["attachments"][0]
    assert copy["id"] != uploaded["id"]

    # Deleting the original keeps the forwarded copy readable.
    await _cmd(
        admin_ws,
        {"type": "family_chat/messages/delete", "conversation_id": direct_id, "message_id": message_id},
    )
    response = await client.get(copy["url"])
    assert response.status == 200
    assert await response.read() == b"\xff\xd8pic"


async def test_forward_requires_membership_of_both(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """You cannot forward into, or out of, a conversation you are not in."""
    data = get_data(hass)
    third = await hass.auth.async_create_user("Third")
    hass.states.async_set("person.third", "home", {"user_id": third.id, "friendly_name": "Third"})
    await data.manager.async_refresh_participants()
    admin = await _ws(hass_ws_client, hass)
    private_id = (await _cmd(admin, {"type": "family_chat/direct/open", "user_id": third.id}))["result"]["id"]
    message_id = (
        await _cmd(admin, {"type": "family_chat/messages/send", "conversation_id": private_id, "text": "s"})
    )["result"]["id"]
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    result = await _cmd(
        kid,
        {
            "type": "family_chat/messages/forward",
            "conversation_id": private_id,
            "message_id": message_id,
            "target_id": WALL_CONVERSATION_ID,
        },
    )
    assert result["error"]["code"] == "not_found"


async def test_hide_and_mark_unread(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """Hiding is per user and undone by a new message; unread is a flag."""
    admin = await _ws(hass_ws_client, hass)
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    hidden = await _cmd(
        admin, {"type": "family_chat/conversations/hide", "conversation_id": WALL_CONVERSATION_ID}
    )
    assert hidden["error"]["code"] == "forbidden"

    opened = await _cmd(admin, {"type": "family_chat/direct/open", "user_id": hass_read_only_user.id})
    cid = opened["result"]["id"]
    await _cmd(admin, {"type": "family_chat/messages/send", "conversation_id": cid, "text": "Hi"})

    assert (await _cmd(kid, {"type": "family_chat/conversations/hide", "conversation_id": cid}))["success"]
    convs = (await _cmd(kid, {"type": "family_chat/conversations/list"}))["result"]
    conv = next(c for c in convs if c["id"] == cid)
    assert conv["hidden"] and conv["unread"] == 0
    assert (await get_data(hass).manager.async_total_unread(hass_read_only_user.id)) == 0

    # Admin still sees it; a new message brings it back for the kid.
    get = {"type": "family_chat/conversations/get", "conversation_id": cid}
    admin_conv = (await _cmd(admin, get))["result"]
    assert not admin_conv["hidden"]
    assert all("hidden" not in m for m in admin_conv["members"])
    await _cmd(admin, {"type": "family_chat/messages/send", "conversation_id": cid, "text": "Back"})
    conv = (await _cmd(kid, {"type": "family_chat/conversations/get", "conversation_id": cid}))["result"]
    assert not conv["hidden"] and conv["unread"] == 2

    assert (await _cmd(kid, {"type": "family_chat/messages/read", "conversation_id": cid}))["success"]
    assert (await _cmd(kid, {"type": "family_chat/messages/unread", "conversation_id": cid}))["success"]
    conv = (await _cmd(kid, {"type": "family_chat/conversations/get", "conversation_id": cid}))["result"]
    assert conv["unread"] == 1 and conv["marked_unread"]
    assert (await _cmd(kid, {"type": "family_chat/messages/read", "conversation_id": cid}))["success"]
    conv = (await _cmd(kid, {"type": "family_chat/conversations/get", "conversation_id": cid}))["result"]
    assert conv["unread"] == 0


async def test_launcher_card_is_loaded(hass: HomeAssistant, setup_chat) -> None:
    """The launcher card module is added to every frontend page."""
    urls = hass.data[frontend.DATA_EXTRA_MODULE_URL].urls
    assert any("/family_chat_static/family-chat-launcher.js" in url for url in urls)


async def test_quick_messages_prefs(hass: HomeAssistant, setup_chat, hass_ws_client) -> None:
    """Quick messages are stored per user, trimmed and validated."""
    admin = await _ws(hass_ws_client, hass)
    quick = [" Leaving now ", "On my way"]
    result = await _cmd(admin, {"type": "family_chat/prefs/set", "quick_messages": quick})
    assert result["success"], result
    assert result["result"]["quick_messages"] == ["Leaving now", "On my way"]
    boot = await _cmd(admin, {"type": "family_chat/bootstrap"})
    assert boot["result"]["prefs"]["quick_messages"] == ["Leaving now", "On my way"]
    bad = await _cmd(admin, {"type": "family_chat/prefs/set", "quick_messages": ["x" * 201]})
    assert not bad["success"]
    reset = await _cmd(admin, {"type": "family_chat/prefs/set", "quick_messages": None})
    assert reset["result"]["quick_messages"] is None


async def test_keep_exif_pref(hass: HomeAssistant, setup_chat, hass_ws_client) -> None:
    """Photo metadata is removed by default; each user can choose to keep it."""
    client = await _ws(hass_ws_client, hass)
    boot = (await _cmd(client, {"type": "family_chat/bootstrap"}))["result"]
    assert boot["keep_exif_default"] is False
    assert boot["prefs"].get("keep_exif") is None

    saved = await _cmd(client, {"type": "family_chat/prefs/set", "keep_exif": True})
    assert saved["success"] and saved["result"]["keep_exif"] is True
    boot = (await _cmd(client, {"type": "family_chat/bootstrap"}))["result"]
    assert boot["prefs"]["keep_exif"] is True

    bad = await _cmd(client, {"type": "family_chat/prefs/set", "keep_exif": "yes"})
    assert not bad["success"]


async def test_location_stamped_and_shared(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """Messages carry the sender's zone and position unless they opt out."""
    hass.states.async_set(
        "person.admin",
        "School",
        {
            "user_id": hass_admin_user.id,
            "friendly_name": "Admin",
            "latitude": 47.1234567,
            "longitude": 19.7654321,
            "gps_accuracy": 12.4,
        },
    )
    await hass.async_block_till_done()
    admin = await _ws(hass_ws_client, hass)
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)

    boot = (await _cmd(kid, {"type": "family_chat/bootstrap"}))["result"]
    assert boot["share_location_default"] is True
    admin_p = next(p for p in boot["participants"] if p["user_id"] == hass_admin_user.id)
    assert admin_p["location"]["zone"] == "School"

    opened = await _cmd(admin, {"type": "family_chat/direct/open", "user_id": hass_read_only_user.id})
    cid = opened["result"]["id"]
    sent = (await _cmd(admin, {"type": "family_chat/messages/send", "conversation_id": cid, "text": "Hi"}))[
        "result"
    ]
    location = sent["extra"]["location"]
    assert location["zone"] == "School"
    assert location["lat"] == 47.123457 and location["lon"] == 19.765432
    assert location["accuracy"] == 12

    # Opting out hides the zone and stops stamping new messages.
    assert (await _cmd(admin, {"type": "family_chat/prefs/set", "share_location": False}))["success"]
    boot = (await _cmd(kid, {"type": "family_chat/bootstrap"}))["result"]
    admin_p = next(p for p in boot["participants"] if p["user_id"] == hass_admin_user.id)
    assert admin_p["location"] is None
    sent = (
        await _cmd(admin, {"type": "family_chat/messages/send", "conversation_id": cid, "text": "Again"})
    )["result"]
    assert not (sent.get("extra") or {}).get("location")


async def test_silent_and_urgent_delivery(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
    announce_calls: list[ServiceCall],
) -> None:
    """Silent messages ask for a quiet push, urgent ones break through mute."""
    admin = await _ws(hass_ws_client, hass)
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    opened = await _cmd(admin, {"type": "family_chat/direct/open", "user_id": hass_read_only_user.id})
    conversation_id = opened["result"]["id"]

    boot = await _cmd(kid, {"type": "family_chat/bootstrap"})
    assert boot["result"]["can_send_urgent"] is False
    boot = await _cmd(admin, {"type": "family_chat/bootstrap"})
    assert boot["result"]["can_send_urgent"] is True

    def send(client, text: str, delivery: str):
        return _cmd(
            client,
            {
                "type": "family_chat/messages/send",
                "conversation_id": conversation_id,
                "text": text,
                "delivery": delivery,
            },
        )

    sent = await send(admin, "pssz", "silent")
    assert sent["success"], sent
    assert sent["result"]["extra"]["delivery"] == "silent"
    await hass.async_block_till_done()
    assert announce_calls[-1].data["silent"] is True
    assert "sos" not in announce_calls[-1].data

    # The kid is not an administrator, so urgent is refused.
    refused = await send(kid, "help", "urgent")
    assert not refused["success"]
    assert refused["error"]["code"] == "forbidden"

    # Urgent reaches the kid even though the conversation is muted.
    muted = await _cmd(
        kid, {"type": "family_chat/conversations/mute", "conversation_id": conversation_id, "muted": True}
    )
    assert muted["success"], muted
    announce_calls.clear()
    normal = await send(admin, "normal", "normal")
    assert normal["success"]
    await hass.async_block_till_done()
    assert announce_calls == []

    urgent = await send(admin, "Hívj fel!", "urgent")
    assert urgent["success"], urgent
    await hass.async_block_till_done()
    assert len(announce_calls) == 1
    assert announce_calls[0].data["sos"] is True
    assert announce_calls[0].data["alert_once"] is False
    assert announce_calls[0].data["speaker"] is False

    # Only one urgent message per conversation every few minutes.
    again = await send(admin, "Hívj fel!!", "urgent")
    assert not again["success"]
    assert again["error"]["code"] == "rate_limited"

    bad = await send(admin, "x", "loud")
    assert not bad["success"]


async def test_urgent_senders_option(
    hass: HomeAssistant, setup_chat, hass_read_only_user: MockUser, hass_admin_user: MockUser
) -> None:
    """The option replaces the administrators as allowed urgent senders."""
    manager = get_data(hass).manager
    assert manager.may_send_urgent(hass_admin_user.id)
    assert not manager.may_send_urgent(hass_read_only_user.id)
    manager.urgent_senders = {hass_read_only_user.id}
    assert manager.may_send_urgent(hass_read_only_user.id)
    assert not manager.may_send_urgent(hass_admin_user.id)


async def test_service_urgent_from_automation(
    hass: HomeAssistant,
    setup_chat,
    announce_calls: list[ServiceCall],
) -> None:
    """Automations may send urgent messages without a cooldown."""
    for _ in range(2):
        await hass.services.async_call(
            DOMAIN,
            "send_message",
            {"to": ["person.kid"], "message": "Water leak!", "delivery": "urgent"},
            blocking=True,
        )
    await hass.async_block_till_done()
    assert [call.data.get("sos") for call in announce_calls[-2:]] == [True, True]


async def test_search_command(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """Search finds visible messages and refuses foreign conversations."""
    admin = await _ws(hass_ws_client, hass)
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    sent = await _cmd(
        admin,
        {
            "type": "family_chat/messages/send",
            "conversation_id": WALL_CONVERSATION_ID,
            "text": "Pizza szombaton",
        },
    )
    assert sent["success"], sent
    # A message only the admin can see (their private automation conversation).
    await hass.services.async_call(
        DOMAIN, "send_message", {"to": ["person.admin"], "message": "Pizza titok"}, blocking=True
    )
    private = await _cmd(admin, {"type": "family_chat/search", "query": "titok"})
    group_id = private["result"][0]["conversation_id"]

    found = await _cmd(kid, {"type": "family_chat/search", "query": "piz"})
    assert found["success"], found
    assert [r["conversation_id"] for r in found["result"]] == [WALL_CONVERSATION_ID]
    assert found["result"][0]["snippet"] == "\x02Pizza\x03 szombaton"

    found = await _cmd(admin, {"type": "family_chat/search", "query": "pizza"})
    assert len(found["result"]) == 2

    refused = await _cmd(kid, {"type": "family_chat/search", "query": "pizza", "conversation_id": group_id})
    assert not refused["success"]


def test_shared_text() -> None:
    """Text, link and title from the share sheet become one message."""
    assert shared_text({"text": "Look at this"}) == "Look at this"
    assert (
        shared_text({"text": "Read https://x.test/a", "url": "https://x.test/a"}) == "Read https://x.test/a"
    )
    assert shared_text({"text": "Recipe", "url": "https://x.test/b"}) == "Recipe\nhttps://x.test/b"
    assert shared_text({"subject": "Page title", "url": "https://x.test/c"}) == "Page title\nhttps://x.test/c"
    assert shared_text({}) == ""


async def test_share_from_phone(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """A share asks on the phone where to send it; a button or the panel sends it."""
    # The Android app sends its registration id, not the device registry id.
    phone = MockConfigEntry(domain="mobile_app", data={"device_name": "Kid Phone", "device_id": "kid-phone"})
    phone.add_to_hass(hass)
    dr.async_get(hass).async_get_or_create(
        config_entry_id=phone.entry_id, identifiers={("mobile_app", "kid-phone")}
    )
    notify_calls = async_mock_service(hass, "notify", "mobile_app_kid_phone")
    manager = get_data(hass).manager
    direct = await manager.async_open_direct(hass_read_only_user.id, hass_admin_user.id)
    await manager.async_send_message(hass_admin_user.id, direct["id"], "hi")

    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    sub = await _cmd(kid, {"type": "family_chat/subscribe", "language": "hu"})
    assert sub["success"]

    hass.bus.async_fire(
        "mobile_app.share",
        {
            "caller": "android-app://com.android.chrome",
            "subject": "Recept",
            "url": "https://x.test/r",
            "device_id": "kid-phone",
        },
        context=Context(user_id=hass_read_only_user.id),
    )
    await hass.async_block_till_done()
    event = await _receive(kid)
    assert event["event"]["type"] == "share"
    share = event["event"]["share"]
    assert share["text"] == "Recept\nhttps://x.test/r"

    assert len(notify_calls) == 1
    data = notify_calls[0].data
    assert data["title"] == "Megosztás a Family Chatbe"
    actions = data["data"]["actions"]
    # The most recent chat comes first, then the wall, then "other chat".
    assert actions[0]["action"] == f"FAMILY_CHAT_SHARE_{share['id']}_{direct['id']}"
    assert actions[0]["title"] == "Admin"
    assert actions[1]["title"] == "Családi fal"
    assert actions[2]["action"] == "URI"

    boot = await _cmd(kid, {"type": "family_chat/bootstrap"})
    assert [s["id"] for s in boot["result"]["shares"]] == [share["id"]]

    # Tapping the first button sends it and clears the notification.
    hass.bus.async_fire(
        "mobile_app_notification_action",
        {"action": actions[0]["action"]},
        context=Context(user_id=hass_read_only_user.id),
    )
    await hass.async_block_till_done()
    messages = await manager.async_list_messages(hass_admin_user.id, direct["id"])
    assert messages[-1]["text"] == "Recept\nhttps://x.test/r"
    assert messages[-1]["sender_id"] == hass_read_only_user.id
    assert notify_calls[-1].data["message"] == "clear_notification"
    assert manager.pending_shares(hass_read_only_user.id) == []

    # From the panel: edited text, then dismissing another share.
    hass.bus.async_fire("mobile_app.share", {"text": "egy"}, context=Context(user_id=hass_read_only_user.id))
    hass.bus.async_fire(
        "mobile_app.share", {"text": "kettő"}, context=Context(user_id=hass_read_only_user.id)
    )
    await hass.async_block_till_done()
    first, second = manager.pending_shares(hass_read_only_user.id)
    sent = await _cmd(
        kid,
        {
            "type": "family_chat/shares/send",
            "share_id": first["id"],
            "conversation_id": WALL_CONVERSATION_ID,
            "text": "egy, szerkesztve",
        },
    )
    while sent.get("type") != "result":
        sent = await _receive(kid)
    assert sent["success"], sent
    assert sent["result"]["text"] == "egy, szerkesztve"

    # Someone else cannot send it.
    admin = await _ws(hass_ws_client, hass)
    stolen = await _cmd(
        admin,
        {
            "type": "family_chat/shares/send",
            "share_id": second["id"],
            "conversation_id": WALL_CONVERSATION_ID,
        },
    )
    assert not stolen["success"]
    manager.async_dismiss_share(hass_read_only_user.id, second["id"])
    assert manager.pending_shares(hass_read_only_user.id) == []

    # Shares from people who cannot chat are ignored.
    hass.bus.async_fire("mobile_app.share", {"text": "x"}, context=Context(user_id=None))
    await hass.async_block_till_done()


async def test_family_map(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    hass_read_only_access_token: str,
) -> None:
    """The map shows people who share their position, zones, and live moves."""
    hass.states.async_set(
        "zone.home", "0", {"friendly_name": "Otthon", "latitude": 47.5, "longitude": 19.0, "radius": 100}
    )
    hass.states.async_set(
        "person.admin",
        "home",
        {"user_id": hass_admin_user.id, "friendly_name": "Admin", "latitude": 47.5001, "longitude": 19.0002},
    )
    await hass.async_block_till_done()
    kid = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    data = (await _cmd(kid, {"type": "family_chat/map"}))["result"]
    # The kid's person has no GPS position, so only the admin is on the map.
    assert [(p["user_id"], p["zone"]) for p in data["people"]] == [(hass_admin_user.id, "Otthon")]
    assert data["zones"] == [
        {"id": "zone.home", "name": "Otthon", "lat": 47.5, "lon": 19.0, "radius": 100.0, "passive": False}
    ]

    sub = await _cmd(kid, {"type": "family_chat/subscribe", "language": "hu"})
    assert sub["success"]
    hass.states.async_set(
        "person.admin",
        "not_home",
        {"user_id": hass_admin_user.id, "friendly_name": "Admin", "latitude": 47.6, "longitude": 19.1},
    )
    await hass.async_block_till_done()
    event = await _receive(kid)
    while event["event"]["type"] != "location":
        event = await _receive(kid)
    assert event["event"]["user_id"] == hass_admin_user.id
    assert event["event"]["location"]["lat"] == 47.6

    # Opting out removes the person from the map.
    admin = await _ws(hass_ws_client, hass)
    assert (await _cmd(admin, {"type": "family_chat/prefs/set", "share_location": False}))["success"]
    viewer = await _ws(hass_ws_client, hass, hass_read_only_access_token)
    data = (await _cmd(viewer, {"type": "family_chat/map"}))["result"]
    assert data["people"] == []


async def test_sidebar_option(hass: HomeAssistant, setup_chat) -> None:
    """The panel stays registered without a sidebar entry when the option is off."""
    panel = hass.data[frontend.DATA_PANELS]["family-chat"]
    assert panel.sidebar_title == "Family Chat"
    assert panel.sidebar_icon == "mdi:forum"

    hass.config_entries.async_update_entry(setup_chat, options={"show_in_sidebar": False})
    await hass.async_block_till_done()
    panel = hass.data[frontend.DATA_PANELS]["family-chat"]
    assert panel.sidebar_title is None
    assert panel.sidebar_icon is None
    assert panel.config["_panel_custom"]["name"] == "family-chat-panel"

    hass.config_entries.async_update_entry(setup_chat, options={"show_in_sidebar": True})
    await hass.async_block_till_done()
    assert hass.data[frontend.DATA_PANELS]["family-chat"].sidebar_title == "Family Chat"


def test_content_disposition_keeps_unicode_names() -> None:
    """Non-ASCII names get an ASCII fallback and a UTF-8 filename*."""
    from custom_components.family_chat.http import content_disposition

    header = content_disposition("Kép árvíztűrő.jpg")
    assert header.startswith('attachment; filename="Kep arvizturo.jpg"; ')
    assert header.endswith("filename*=UTF-8''K%C3%A9p%20%C3%A1rv%C3%ADzt%C5%B1r%C5%91.jpg")
