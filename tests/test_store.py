"""Tests for the SQLite store (no Home Assistant needed)."""

from __future__ import annotations

from pathlib import Path
import sqlite3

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


def test_search_ignores_case_and_accents(store: ChatStore) -> None:
    """Words match as prefixes, without case or accents, in text and file names."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"], now=0)
    store.create_conversation("c2", "group", "H", "a", ["a"], now=0)
    hit = store.add_message("c1", "a", "Holnap DÉLUTÁN megyünk a tóhoz", now=1)
    store.add_message("c1", "b", "Vacsora hétkor", now=2)
    store.add_message("c2", "a", "délután titok", now=3)
    store.add_attachment("d" * 32, "c1", "b", "application/pdf", 1, "Bizonyítvány.pdf")
    doc = store.add_message("c1", "b", "", attachment_ids=["d" * 32], now=4)

    assert [r["id"] for r in store.search("b", "delutan")] == [hit]
    assert [r["id"] for r in store.search("b", "toh holn")] == [hit]
    assert store.search("b", "vacso")[0]["snippet"] == "\x02Vacsora\x03 hétkor"
    assert [r["id"] for r in store.search("b", "bizonyitvany")] == [doc]
    # The other user also sees the second group; results are newest first.
    assert [r["conversation_id"] for r in store.search("a", "délután")] == ["c2", "c1"]
    assert [r["conversation_id"] for r in store.search("a", "délután", conversation_id="c1")] == ["c1"]
    assert store.search("b", "  ") == []
    assert store.search("b", 'AND OR " NEAR(') == []


def test_search_follows_edits_deletes_and_membership(store: ChatStore) -> None:
    """The index follows edits and deletes; history before joining stays hidden."""
    store.create_conversation("c1", "group", "G", "a", ["a"], now=0)
    first = store.add_message("c1", "a", "régi titok", now=1)
    store.add_member("c1", "b", now=5)
    second = store.add_message("c1", "a", "új titok", now=6)
    assert [r["id"] for r in store.search("b", "titok")] == [second]
    assert [r["id"] for r in store.search("a", "titok")] == [second, first]

    store.edit_message(second, "megváltozott")
    assert [r["id"] for r in store.search("a", "titok")] == [first]
    assert [r["id"] for r in store.search("a", "megvaltozott")] == [second]

    store.delete_message(first)
    assert store.search("a", "titok") == []

    store.remove_member("c1", "b")
    assert store.search("b", "megvaltozott") == []


def test_search_index_built_for_existing_messages(tmp_path: Path) -> None:
    """Upgrading from version 2 indexes the messages already stored."""
    path = str(tmp_path / "chat.db")
    conn = sqlite3.connect(path)
    for version, script in enumerate(MIGRATIONS[:2], start=1):
        conn.executescript(f"BEGIN;\n{script}\nPRAGMA user_version = {version};\nCOMMIT;")
    conn.execute("INSERT INTO conversations (id, kind, created_at, updated_at) VALUES ('c1', 'group', 0, 0)")
    conn.execute("INSERT INTO members (conversation_id, user_id, joined_at) VALUES ('c1', 'a', 0)")
    message_id = conn.execute(
        "INSERT INTO messages (conversation_id, sender_id, created_at, text) "
        "VALUES ('c1', 'a', 1, 'Régi üzenet')"
    ).lastrowid
    conn.commit()
    conn.close()

    store = ChatStore(path)
    store.open()
    assert [r["id"] for r in store.search("a", "uzenet")] == [message_id]
    store.close()


def test_clear_history_for_one_member(store: ChatStore) -> None:
    """Clearing for me hides older messages, unread and search hits only for me."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"], now=0)
    old = store.add_message("c1", "a", "régi próba", now=1)
    store.set_marked_unread("c1", "b", True)
    assert store.unread_counts("b") == {"c1": 1}

    store.clear_history_for("c1", "b", now=2)
    member = store.get_conversation("c1").member("b")
    assert member.visible_from == 2
    assert store.list_messages("c1", member.visible_from) == []
    assert store.unread_counts("b") == {}
    assert store.search("b", "proba") == []
    # The other member keeps everything.
    assert [r["id"] for r in store.search("a", "proba")] == [old]
    assert [m["id"] for m in store.list_messages("c1", 0)] == [old]

    new = store.add_message("c1", "a", "új próba", now=3)
    assert [m["id"] for m in store.list_messages("c1", member.visible_from)] == [new]
    assert store.unread_counts("b") == {"c1": 1}
    assert [r["id"] for r in store.search("b", "proba")] == [new]


def test_clear_conversation_for_everyone(store: ChatStore) -> None:
    """Clearing for everyone deletes messages, reactions, files and the index."""
    store.create_conversation("c1", "group", "G", "a", ["a", "b"], now=0)
    store.create_conversation("c2", "group", "H", "a", ["a", "b"], now=0)
    store.add_attachment("f1", "c1", "a", "image/jpeg", 3, "kép.jpg")
    store.add_attachment("pending", "c1", "b", "image/jpeg", 3, "draft.jpg")
    sent = store.add_message("c1", "a", "teszt", attachment_ids=["f1"], now=1)
    store.set_reaction(sent, "b", "👍")
    keep = store.add_message("c2", "a", "teszt", now=1)

    assert store.clear_conversation("c1") == ["f1"]
    assert store.list_messages("c1", 0) == []
    assert store.get_attachment("f1") is None
    assert store.get_attachment("pending") is not None
    assert [r["id"] for r in store.search("a", "teszt")] == [keep]
    assert store.run(lambda db: db.execute("SELECT COUNT(*) FROM reactions").fetchone()[0]) == 0
    assert store.get_conversation("c1") is not None
    assert store.unread_counts("b") == {"c2": 1}
