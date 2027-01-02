"""Polls: grading or picking options on a chat card."""

from __future__ import annotations

import asyncio
from datetime import timedelta
import time
from types import SimpleNamespace
from typing import Any

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant_custom_component.common import MockUser, async_fire_time_changed

from custom_components.family_chat.const import MAX_POLL_OPTIONS, WALL_CONVERSATION_ID
from custom_components.family_chat.manager import ChatError, Forbidden, InvalidInput, NotFound, RateLimited
from custom_components.family_chat.models import get_data
from custom_components.family_chat.polls import winners

WALL = WALL_CONVERSATION_ID


async def _cmd(client, command: str, **payload: Any) -> dict[str, Any]:
    await client.send_json_auto_id({"type": f"family_chat/poll/{command}", **payload})
    while True:
        msg = await client.receive_json()
        if msg.get("type") != "event":
            return msg


def _poll(message: dict[str, Any]) -> dict[str, Any]:
    return message["extra"]["poll"]


async def test_grade_over_websocket(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    hass_admin_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """Create, grade, add, close and reopen through the commands the panel uses."""
    client = await hass_ws_client(hass)
    created = await _cmd(
        client,
        "create",
        conversation_id=WALL,
        title=" Jövő heti  ebédek ",
        mode="food",
        options=["- Lasagne", "Rántott hús, rizs", "", "LASAGNE"],
    )
    assert created["success"], created
    message = created["result"]
    ref = {"conversation_id": WALL, "message_id": message["id"]}
    assert message["text"] == "Jövő heti ebédek"
    # A comma stays inside an option; empty and repeated ones are dropped.
    assert [(o["id"], o["text"]) for o in _poll(message)["options"]] == [
        (1, "Lasagne"),
        (2, "Rántott hús, rizs"),
    ]
    await hass.async_block_till_done()
    assert [c.data["to"] for c in announce_calls] == [["kid"]]
    assert announce_calls[0].data["message"].endswith("🗳️ Poll: Jövő heti ebédek")

    voted = await _cmd(client, "vote", **ref, option_id=1, value="good")
    assert _poll(voted["result"])["votes"] == {hass_admin_user.id: {"1": "good"}}
    await _cmd(client, "vote", **ref, option_id=2, value="no")
    voted = await _cmd(client, "vote", **ref, option_id=1, value="ok")
    assert _poll(voted["result"])["votes"] == {hass_admin_user.id: {"1": "ok", "2": "no"}}
    voted = await _cmd(client, "vote", **ref, option_id=1, value=None)
    assert _poll(voted["result"])["votes"] == {hass_admin_user.id: {"2": "no"}}
    assert (await _cmd(client, "vote", **ref, option_id=1, value="yes"))["error"]["code"] == "invalid"
    assert (await _cmd(client, "vote", **ref, option_id=9, value="ok"))["error"]["code"] == "not_found"

    added = await _cmd(client, "add", **ref, text="Pizza")
    assert _poll(added["result"])["options"][-1] == {"id": 3, "text": "Pizza", "by": hass_admin_user.id}
    assert (await _cmd(client, "add", **ref, text="rantott hus,  rizs"))["error"]["code"] == "exists"
    removed = await _cmd(client, "remove", **ref, option_id=2)
    assert [o["id"] for o in _poll(removed["result"])["options"]] == [1, 3]
    assert _poll(removed["result"])["votes"] == {}

    closed = await _cmd(client, "close", **ref, closed=True)
    assert _poll(closed["result"])["closed_at"]
    assert (await _cmd(client, "vote", **ref, option_id=1, value="ok"))["error"]["code"] == "closed"
    assert (await _cmd(client, "add", **ref, text="Leves"))["error"]["code"] == "closed"
    reopened = await _cmd(client, "close", **ref, closed=False)
    assert _poll(reopened["result"])["closed_at"] is None
    # Votes and new options do not notify anyone, closing tells the result.
    await hass.async_block_till_done()
    assert len(announce_calls) == 2
    assert announce_calls[1].data["message"].endswith("result: nothing that suits everyone")


async def test_pick_modes_and_parallel_votes(
    hass: HomeAssistant, setup_chat, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    """One or several picks; votes given at the same moment are all kept."""
    polls = get_data(hass).polls
    admin, kid = hass_admin_user.id, hass_read_only_user.id
    single = await polls.async_create(admin, WALL, "Film?", "single", ["A", "B"])
    await polls.async_vote(admin, WALL, single["id"], 1, "yes")
    updated = await polls.async_vote(admin, WALL, single["id"], 2, "yes")
    assert _poll(updated)["votes"] == {admin: {"2": "yes"}}
    with pytest.raises(InvalidInput):
        await polls.async_create(admin, WALL, "Film?", "single", ["A", "a"])

    multi = await polls.async_create(admin, WALL, "Mikor?", "multi", ["A", "B", "C"])
    await asyncio.gather(
        *(polls.async_vote(user, WALL, multi["id"], n, "yes") for user in (admin, kid) for n in (1, 2, 3))
    )
    _, _, poll = await polls._load(admin, WALL, multi["id"])
    assert poll["votes"] == {user: {"1": "yes", "2": "yes", "3": "yes"} for user in (admin, kid)}


async def test_permissions(
    hass: HomeAssistant, setup_chat, hass_admin_user: MockUser, hass_read_only_user: MockUser
) -> None:
    """Who may remove, close, edit and forward; strangers see nothing."""
    data = get_data(hass)
    polls, manager = data.polls, data.manager
    admin, kid = hass_admin_user.id, hass_read_only_user.id
    mid = (await polls.async_create(admin, WALL, "Ebéd", "food", ["A", "B"]))["id"]
    await polls.async_add(kid, WALL, mid, "C")
    with pytest.raises(Forbidden):
        await polls.async_remove(kid, WALL, mid, 1)
    await polls.async_remove(kid, WALL, mid, 3)
    with pytest.raises(Forbidden):
        await polls.async_close(kid, WALL, mid, True)
    for n in range(MAX_POLL_OPTIONS - 2):
        await polls.async_add(kid, WALL, mid, f"Étel {n}")
    with pytest.raises(ChatError, match="too many"):
        await polls.async_add(kid, WALL, mid, "Még egy")

    with pytest.raises(Forbidden):
        await manager.async_edit_message(admin, WALL, mid, "Vacsora")
    direct = (await manager.async_open_direct(admin, kid))["id"]
    with pytest.raises(Forbidden):
        await manager.async_forward_message(admin, WALL, mid, direct)
    with pytest.raises(NotFound):
        await polls.async_vote(admin, direct, mid, 1, "good")
    with pytest.raises(Forbidden):
        await polls.async_vote("stranger", WALL, mid, 1, "good")
    with pytest.raises(Forbidden):
        await polls.async_create(admin, await manager.async_system_conversation(admin), "Ebéd", "food", ["A"])
    await manager.async_delete_message(admin, WALL, mid)
    with pytest.raises(NotFound):
        await polls.async_vote(kid, WALL, mid, 1, "good")


async def test_remind(
    hass: HomeAssistant,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """Only people with a missing vote are reminded, once per ten minutes."""
    data = get_data(hass)
    admin, kid = hass_admin_user.id, hass_read_only_user.id
    mid = (await data.polls.async_create(admin, WALL, "Ebéd", "food", ["A", "B"]))["id"]
    await data.manager.async_update_prefs(kid, {"language": "hu"})
    # Half done still counts as missing.
    await data.polls.async_vote(kid, WALL, mid, 1, "good")
    await hass.async_block_till_done()
    announce_calls.clear()
    assert await data.polls.async_remind(admin, WALL, mid) == [kid]
    await hass.async_block_till_done()
    assert len(announce_calls) == 1
    call = announce_calls[0].data
    assert call["to"] == ["kid"]
    assert call["message"].endswith("🗳️ Még hiányzik a szavazatod: Ebéd")
    assert call["url"] == f"/family-chat/{WALL}/{mid}"
    with pytest.raises(RateLimited):
        await data.polls.async_remind(admin, WALL, mid)
    await data.polls.async_vote(kid, WALL, mid, 2, "no")
    assert await data.polls.async_remind(admin, WALL, mid) == []


def test_winners() -> None:
    """A refused option never wins; picks are named with their count."""
    options = [{"id": n, "text": text} for n, text in enumerate("ABCD", 1)]
    votes = {"x": {"1": "good", "2": "ok", "3": "good"}, "y": {"1": "no", "2": "good", "3": "good"}}
    assert winners({"mode": "food", "options": options, "votes": votes}) == ["C", "B"]
    picks = {"x": {"2": "yes", "4": "yes"}, "y": {"4": "yes"}}
    assert winners({"mode": "multi", "options": options, "votes": picks}) == ["D (2)", "B (1)"]


async def test_deadline(
    hass: HomeAssistant,
    setup_chat,
    hass_ws_client,
    monkeypatch: pytest.MonkeyPatch,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """With a deadline the missing votes are asked for once, then the poll closes with its result."""
    polls = get_data(hass).polls
    admin, kid = hass_admin_user.id, hass_read_only_user.id
    start = time.time()
    with pytest.raises(ChatError, match="deadline"):
        await polls.async_create(admin, WALL, "Ebéd", "food", ["A"], start - 5)
    mid = (await polls.async_create(admin, WALL, "Ebéd", "food", ["A", "B"], start + 3600))["id"]
    await polls.async_vote(admin, WALL, mid, 1, "good")
    await polls.async_vote(admin, WALL, mid, 2, "no")
    client = await hass_ws_client(hass)

    async def open_ids() -> list[int]:
        await client.send_json_auto_id({"type": "family_chat/bootstrap"})
        return [m["id"] for m in (await client.receive_json())["result"]["polls"]]

    async def at(seconds: float) -> list[tuple[str, str]]:
        """Move the clock; return (recipient, message) of the new notifications."""
        await hass.async_block_till_done()
        announce_calls.clear()
        with monkeypatch.context() as patch:
            # Only the clock of this module, as the timers of Home Assistant use the real one.
            clock = SimpleNamespace(time=lambda: start + seconds, monotonic=time.monotonic)
            patch.setattr("custom_components.family_chat.polls.time", clock)
            async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=seconds + 2))
            await hass.async_block_till_done(wait_background_tasks=True)
        return [(c.data["to"][0], c.data["message"].split("🗳️ ")[1]) for c in announce_calls]

    assert await open_ids() == [mid]
    assert await at(1800) == []
    assert await at(2760) == [("kid", "Your vote is missing: Ebéd")]
    assert await at(2800) == []
    result = "Ebéd – result: A"
    assert sorted(await at(3601)) == [("admin", result), ("kid", result)]
    assert await open_ids() == []
    with pytest.raises(ChatError, match="closed"):
        await polls.async_vote(kid, WALL, mid, 1, "good")
    # Reopened by hand it stays open.
    await polls.async_close(admin, WALL, mid, False)
    assert await at(9000) == []
    assert await open_ids() == [mid]
