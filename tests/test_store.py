"""Tests for the SQLite store (no Home Assistant needed)."""

from __future__ import annotations

from pathlib import Path

import pytest

from custom_components.family_chat.store import MIGRATIONS, ChatStore


@pytest.fixture
def store(tmp_path: Path) -> ChatStore:
    """Return an open store."""
    chat_store = ChatStore(str(tmp_path / "chat.db"))
    chat_store.open()
    yield chat_store
    chat_store.close()


def test_migrations_are_applied_once(tmp_path: Path) -> None:
    """Reopening the database keeps the schema version."""
    path = str(tmp_path / "chat.db")
    first = ChatStore(path)
    first.open()
    assert first.schema_version == len(MIGRATIONS)
    first.close()
    second = ChatStore(path)
    second.open()
    assert second.schema_version == len(MIGRATIONS)
    second.close()


def test_unread_counts_and_read_pointer(store: ChatStore) -> None:
    """Unread counts ignore own messages and follow the read pointer."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"], now=100)
    store.add_message("c1", "b", "mine", now=100.5)
    first = store.add_message("c1", "a", "hello", now=101)
    store.add_message("c1", "a", "again", now=102)
    assert store.unread_counts("b") == {"c1": 2}
    # Sending a message marks everything before it as read for the sender.
    assert store.unread_counts("a") == {}
    assert store.mark_read("c1", "b", first) == first
    assert store.unread_counts("b") == {"c1": 1}
    # The pointer never moves backwards.
    assert store.mark_read("c1", "b", 0) == first


def test_history_starts_when_member_joins(store: ChatStore) -> None:
    """A member added later does not see older messages."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"], now=100)
    store.add_message("c1", "a", "before", now=101)
    store.add_member("c1", "c", now=200)
    store.add_message("c1", "a", "after", now=201)
    conversation = store.get_conversation("c1")
    assert conversation is not None
    joined = conversation.members["c"].joined_at
    texts = [m["text"] for m in store.list_messages("c1", joined)]
    assert texts == ["after"]
    assert store.unread_counts("c") == {"c1": 1}


def test_pagination_order(store: ChatStore) -> None:
    """Pages are returned oldest to newest."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"], now=0)
    ids = [store.add_message("c1", "a", str(i), now=i + 1) for i in range(10)]
    page = store.list_messages("c1", 0, limit=3)
    assert [m["id"] for m in page] == ids[-3:]
    older = store.list_messages("c1", 0, before_id=page[0]["id"], limit=3)
    assert [m["id"] for m in older] == ids[-6:-3]
    newer = store.list_messages("c1", 0, after_id=ids[2], limit=2)
    assert [m["id"] for m in newer] == ids[3:5]


def test_reactions_and_attachments(store: ChatStore) -> None:
    """Reactions are one per user; attachments join their message."""
    store.create_conversation("c1", "direct", None, "a", ["a", "b"], direct_key="k")
    store.add_attachment("a" * 32, "c1", "a", "image/jpeg", 10, "x.jpg", 4, 3)
    message_id = store.add_message("c1", "a", "", attachment_ids=["a" * 32])
    store.set_reaction(message_id, "b", "👍")
    store.set_reaction(message_id, "b", "❤️")
    message = store.get_message(message_id)
    assert message is not None
    assert message["reactions"] == {"b": "❤️"}
    assert message["attachments"][0]["width"] == 4
    store.set_reaction(message_id, "b", None)
    assert store.get_message(message_id)["reactions"] == {}
    assert store.find_direct("k") is not None


def test_purge(store: ChatStore) -> None:
    """Old messages and abandoned uploads are removed."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"], now=0)
    store.add_attachment("b" * 32, "c1", "a", "image/jpeg", 1, "old.jpg")
    store.add_message("c1", "a", "old", attachment_ids=["b" * 32], now=10)
    keep = store.add_message("c1", "a", "new", now=1000)
    store.add_attachment("c" * 32, "c1", "a", "image/jpeg", 1, "orphan.jpg")
    removed = store.purge(older_than=500, orphan_before=10**12)
    assert sorted(removed) == ["b" * 32, "c" * 32]
    assert [m["id"] for m in store.list_messages("c1", 0)] == [keep]


def test_left_member_loses_access_list(store: ChatStore) -> None:
    """Conversations a user left are not listed."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"])
    store.remove_member("c1", "b")
    assert store.conversations_for_user("b") == []
    store.add_member("c1", "b")
    assert [c.id for c in store.conversations_for_user("b")] == ["c1"]


def test_hide_until_next_message(store: ChatStore) -> None:
    """A hidden conversation counts as read and reappears on a new message."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"], now=100)
    store.add_message("c1", "a", "hello", now=101)
    store.set_hidden("c1", "b", True)
    conversation = store.get_conversation("c1")
    assert conversation is not None
    assert conversation.members["b"].hidden
    assert not conversation.members["a"].hidden
    assert store.unread_counts("b") == {}
    store.add_message("c1", "a", "again", now=102)
    conversation = store.get_conversation("c1")
    assert conversation is not None
    assert not conversation.members["b"].hidden
    assert store.unread_counts("b") == {"c1": 2}


def test_marked_unread(store: ChatStore) -> None:
    """The manual unread flag counts as one until the member reads."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"], now=100)
    first = store.add_message("c1", "a", "hello", now=101)
    store.mark_read("c1", "b", first)
    assert store.unread_counts("b") == {}
    store.set_marked_unread("c1", "b", True)
    assert store.unread_counts("b") == {"c1": 1}
    store.add_message("c1", "a", "more", now=102)
    store.add_message("c1", "a", "more", now=103)
    assert store.unread_counts("b") == {"c1": 2}
    store.mark_read("c1", "b", first)
    assert store.unread_counts("b") == {"c1": 2}
    conversation = store.get_conversation("c1")
    assert conversation is not None
    assert not conversation.members["b"].marked_unread
    assert conversation.members["b"].last_read_id == first
