"""SQLite persistence for Family Chat.

This module has no Home Assistant imports. All methods are blocking and must
be called from an executor thread (the manager takes care of that). A single
connection is shared and guarded by a lock.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from dataclasses import dataclass
import json
import sqlite3
import threading
import time
from typing import Any

# Each entry upgrades the schema by one version. Never edit an entry that has
# been released: append a new one instead.
MIGRATIONS: list[str] = [
    # Version 1: initial schema.
    """
    CREATE TABLE conversations (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        name TEXT,
        direct_key TEXT UNIQUE,
        created_by TEXT,
        created_at REAL NOT NULL,
        updated_at REAL NOT NULL,
        deleted_at REAL
    );
    CREATE TABLE members (
        conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        joined_at REAL NOT NULL,
        left_at REAL,
        muted INTEGER NOT NULL DEFAULT 0,
        last_read_id INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (conversation_id, user_id)
    );
    CREATE INDEX members_user ON members(user_id);
    CREATE TABLE messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        sender_id TEXT NOT NULL,
        created_at REAL NOT NULL,
        text TEXT NOT NULL DEFAULT '',
        reply_to INTEGER,
        edited_at REAL,
        deleted_at REAL,
        extra TEXT
    );
    CREATE INDEX messages_conversation ON messages(conversation_id, id);
    CREATE INDEX messages_created ON messages(created_at);
    CREATE TABLE attachments (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
        uploader_id TEXT NOT NULL,
        created_at REAL NOT NULL,
        mime TEXT NOT NULL,
        size INTEGER NOT NULL,
        filename TEXT NOT NULL,
        width INTEGER,
        height INTEGER,
        duration REAL,
        has_thumb INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX attachments_message ON attachments(message_id);
    CREATE TABLE reactions (
        message_id INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        emoji TEXT NOT NULL,
        created_at REAL NOT NULL,
        PRIMARY KEY (message_id, user_id)
    );
    CREATE TABLE user_prefs (
        user_id TEXT PRIMARY KEY,
        data TEXT NOT NULL DEFAULT '{}'
    );
    """,
    # Version 2: per-member hide (until the next message) and manual unread flag.
    """
    ALTER TABLE members ADD COLUMN hidden_at REAL;
    ALTER TABLE members ADD COLUMN marked_unread INTEGER NOT NULL DEFAULT 0;
    """,
    # Version 3: full-text search over message text and attachment file names.
    # Case and accents are ignored ("delutan" finds "délután"). Triggers keep
    # the index in step with sends, edits, deletes, uploads and retention.
    """
    CREATE VIRTUAL TABLE message_search USING fts5(
        text, files, tokenize = 'unicode61 remove_diacritics 2'
    );
    INSERT INTO message_search (rowid, text, files)
        SELECT m.id, m.text,
               COALESCE((SELECT group_concat(a.filename, ' ') FROM attachments a
                         WHERE a.message_id = m.id), '')
        FROM messages m WHERE m.deleted_at IS NULL;
    CREATE TRIGGER message_search_insert AFTER INSERT ON messages BEGIN
        INSERT INTO message_search (rowid, text, files) VALUES (new.id, new.text, '');
    END;
    CREATE TRIGGER message_search_update AFTER UPDATE OF text, deleted_at ON messages BEGIN
        DELETE FROM message_search WHERE rowid = old.id;
        INSERT INTO message_search (rowid, text, files)
            SELECT new.id, new.text,
                   COALESCE((SELECT group_concat(a.filename, ' ') FROM attachments a
                             WHERE a.message_id = new.id), '')
            WHERE new.deleted_at IS NULL;
    END;
    CREATE TRIGGER message_search_delete AFTER DELETE ON messages BEGIN
        DELETE FROM message_search WHERE rowid = old.id;
    END;
    CREATE TRIGGER message_search_files AFTER UPDATE OF message_id ON attachments
    WHEN new.message_id IS NOT NULL BEGIN
        UPDATE message_search
        SET files = (SELECT group_concat(a.filename, ' ') FROM attachments a
                     WHERE a.message_id = new.message_id)
        WHERE rowid = new.message_id;
    END;
    """,
    # Version 4: per-member "clear history for me". Messages created before
    # cleared_at are hidden from that member only.
    """
    ALTER TABLE members ADD COLUMN cleared_at REAL;
    """,
    # Version 5: themes made by users; shared ones are offered to everyone.
    """
    CREATE TABLE themes (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        name TEXT NOT NULL,
        shared INTEGER NOT NULL DEFAULT 0,
        style TEXT NOT NULL,
        created_at REAL NOT NULL
    );
    """,
]

# Messages a member may see start at the later of joining and clearing.
VISIBLE_FROM_SQL = "MAX({m}.joined_at, COALESCE({m}.cleared_at, 0))"

# Markers around matched words in search snippets (never part of chat text).
SNIPPET_START = "\x02"
SNIPPET_END = "\x03"


def fts_query(text: str) -> str | None:
    """Turn what the user typed into an FTS5 query: every word, as a prefix."""
    words = [w.replace('"', "") for w in text.split()]
    words = [w for w in words if w.strip()]
    if not words:
        return None
    return " AND ".join(f'"{w}"*' for w in words[:10])


@dataclass(slots=True)
class Member:
    """A member of a conversation."""

    user_id: str
    joined_at: float
    left_at: float | None
    muted: bool
    last_read_id: int
    hidden: bool = False
    marked_unread: bool = False
    cleared_at: float | None = None

    @property
    def visible_from(self) -> float:
        """Return the time from which the member sees messages."""
        return max(self.joined_at, self.cleared_at or 0.0)

    @property
    def active(self) -> bool:
        """Return True if the member has not left."""
        return self.left_at is None

    def as_dict(self) -> dict[str, Any]:
        """Return a JSON-serialisable representation."""
        return {
            "user_id": self.user_id,
            "joined_at": self.joined_at,
            "left_at": self.left_at,
            "muted": self.muted,
            "last_read_id": self.last_read_id,
        }


@dataclass(slots=True)
class Conversation:
    """A conversation (direct, group, wall or system)."""

    id: str
    kind: str
    name: str | None
    created_by: str | None
    created_at: float
    updated_at: float
    members: dict[str, Member]

    def member(self, user_id: str) -> Member | None:
        """Return the member record for a user, if any."""
        return self.members.get(user_id)

    def active_member_ids(self) -> list[str]:
        """Return user ids of members who have not left."""
        return [m.user_id for m in self.members.values() if m.active]


class ChatStore:
    """Blocking SQLite store."""

    def __init__(self, path: str) -> None:
        """Initialise the store; call open() before use."""
        self._path = path
        self._lock = threading.RLock()
        self._conn: sqlite3.Connection | None = None

    # -- lifecycle ---------------------------------------------------------

    def open(self) -> None:
        """Open the database and apply pending migrations."""
        conn = sqlite3.connect(self._path, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        conn.execute("PRAGMA journal_mode = WAL")
        conn.execute("PRAGMA synchronous = NORMAL")
        self._conn = conn
        self._migrate()

    def close(self) -> None:
        """Close the database."""
        with self._lock:
            if self._conn is not None:
                self._conn.close()
                self._conn = None

    @property
    def schema_version(self) -> int:
        """Return the current schema version."""
        return int(self._db.execute("PRAGMA user_version").fetchone()[0])

    @property
    def _db(self) -> sqlite3.Connection:
        if self._conn is None:
            raise RuntimeError("Store is not open")
        return self._conn

    def _migrate(self) -> None:
        with self._lock:
            current = self.schema_version
            for version, script in enumerate(MIGRATIONS, start=1):
                if version <= current:
                    continue
                # executescript commits implicitly; wrap in an explicit
                # transaction so a failing migration leaves no partial state.
                self._db.executescript(f"BEGIN;\n{script}\nPRAGMA user_version = {version};\nCOMMIT;")

    # -- conversations -----------------------------------------------------

    def _load_members(self, conversation_ids: Iterable[str]) -> dict[str, dict[str, Member]]:
        ids = list(conversation_ids)
        result: dict[str, dict[str, Member]] = {cid: {} for cid in ids}
        if not ids:
            return result
        placeholders = ",".join("?" * len(ids))
        rows = self._db.execute(
            f"SELECT * FROM members WHERE conversation_id IN ({placeholders})", ids
        ).fetchall()
        for row in rows:
            result[row["conversation_id"]][row["user_id"]] = Member(
                user_id=row["user_id"],
                joined_at=row["joined_at"],
                left_at=row["left_at"],
                muted=bool(row["muted"]),
                last_read_id=row["last_read_id"],
                hidden=row["hidden_at"] is not None,
                marked_unread=bool(row["marked_unread"]),
                cleared_at=row["cleared_at"],
            )
        return result

    @staticmethod
    def _conversation_from_row(row: sqlite3.Row, members: dict[str, Member]) -> Conversation:
        return Conversation(
            id=row["id"],
            kind=row["kind"],
            name=row["name"],
            created_by=row["created_by"],
            created_at=row["created_at"],
            updated_at=row["updated_at"],
            members=members,
        )

    def get_conversation(self, conversation_id: str) -> Conversation | None:
        """Return a conversation that has not been deleted."""
        with self._lock:
            row = self._db.execute(
                "SELECT * FROM conversations WHERE id = ? AND deleted_at IS NULL",
                (conversation_id,),
            ).fetchone()
            if row is None:
                return None
            members = self._load_members([conversation_id])[conversation_id]
            return self._conversation_from_row(row, members)

    def find_direct(self, direct_key: str) -> Conversation | None:
        """Return the direct conversation with the given key."""
        with self._lock:
            row = self._db.execute(
                "SELECT id FROM conversations WHERE direct_key = ? AND deleted_at IS NULL",
                (direct_key,),
            ).fetchone()
        return self.get_conversation(row["id"]) if row else None

    def conversations_for_user(self, user_id: str) -> list[Conversation]:
        """Return conversations the user is (or was) a member of."""
        with self._lock:
            rows = self._db.execute(
                """
                SELECT c.* FROM conversations c
                JOIN members m ON m.conversation_id = c.id
                WHERE m.user_id = ? AND m.left_at IS NULL AND c.deleted_at IS NULL
                ORDER BY c.updated_at DESC
                """,
                (user_id,),
            ).fetchall()
            members = self._load_members(row["id"] for row in rows)
            return [self._conversation_from_row(r, members[r["id"]]) for r in rows]

    def create_conversation(
        self,
        conversation_id: str,
        kind: str,
        name: str | None,
        created_by: str | None,
        member_ids: Iterable[str],
        direct_key: str | None = None,
        now: float | None = None,
    ) -> Conversation:
        """Create a conversation with its members."""
        now = now if now is not None else time.time()
        with self._lock, self._db:
            self._db.execute(
                """
                INSERT INTO conversations
                    (id, kind, name, direct_key, created_by, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (conversation_id, kind, name, direct_key, created_by, now, now),
            )
            self._db.executemany(
                "INSERT INTO members (conversation_id, user_id, joined_at) VALUES (?, ?, ?)",
                [(conversation_id, uid, now) for uid in dict.fromkeys(member_ids)],
            )
        conversation = self.get_conversation(conversation_id)
        assert conversation is not None
        return conversation

    def rename_conversation(self, conversation_id: str, name: str) -> None:
        """Rename a conversation."""
        with self._lock, self._db:
            self._db.execute(
                "UPDATE conversations SET name = ?, updated_at = ? WHERE id = ?",
                (name, time.time(), conversation_id),
            )

    def add_member(self, conversation_id: str, user_id: str, now: float | None = None) -> None:
        """Add a member, or re-add one who left.

        A re-added member starts a fresh history window from now on.
        """
        now = now if now is not None else time.time()
        with self._lock, self._db:
            self._db.execute(
                """
                INSERT INTO members (conversation_id, user_id, joined_at)
                VALUES (?, ?, ?)
                ON CONFLICT (conversation_id, user_id) DO UPDATE SET
                    joined_at = excluded.joined_at, left_at = NULL
                WHERE members.left_at IS NOT NULL
                """,
                (conversation_id, user_id, now),
            )

    def remove_member(self, conversation_id: str, user_id: str) -> None:
        """Mark a member as having left."""
        with self._lock, self._db:
            self._db.execute(
                "UPDATE members SET left_at = ? WHERE conversation_id = ? AND user_id = ?",
                (time.time(), conversation_id, user_id),
            )

    def set_muted(self, conversation_id: str, user_id: str, muted: bool) -> None:
        """Mute or unmute a conversation for a member."""
        with self._lock, self._db:
            self._db.execute(
                "UPDATE members SET muted = ? WHERE conversation_id = ? AND user_id = ?",
                (int(muted), conversation_id, user_id),
            )

    def set_hidden(self, conversation_id: str, user_id: str, hidden: bool) -> None:
        """Hide a conversation from a member's list until the next message."""
        with self._lock, self._db:
            self._db.execute(
                "UPDATE members SET hidden_at = ? WHERE conversation_id = ? AND user_id = ?",
                (time.time() if hidden else None, conversation_id, user_id),
            )

    def set_marked_unread(self, conversation_id: str, user_id: str, unread: bool) -> None:
        """Set or clear a member's manual unread flag."""
        with self._lock, self._db:
            self._db.execute(
                "UPDATE members SET marked_unread = ? WHERE conversation_id = ? AND user_id = ?",
                (int(unread), conversation_id, user_id),
            )

    def clear_history_for(self, conversation_id: str, user_id: str, now: float | None = None) -> None:
        """Hide every message so far from one member; others keep them."""
        now = now if now is not None else time.time()
        with self._lock, self._db:
            self._db.execute(
                """
                UPDATE members SET cleared_at = ?, marked_unread = 0
                WHERE conversation_id = ? AND user_id = ?
                """,
                (now, conversation_id, user_id),
            )

    def clear_conversation(self, conversation_id: str) -> list[str]:
        """Delete every message of a conversation for everyone.

        Reactions, the search index and games go with the messages (foreign
        keys and triggers). Uploads not sent yet are kept. Returns the ids of
        attachments whose files should be removed.
        """
        with self._lock, self._db:
            attachment_ids = [
                r["id"]
                for r in self._db.execute(
                    "SELECT id FROM attachments WHERE conversation_id = ? AND message_id IS NOT NULL",
                    (conversation_id,),
                )
            ]
            self._db.execute(
                "DELETE FROM attachments WHERE conversation_id = ? AND message_id IS NOT NULL",
                (conversation_id,),
            )
            self._db.execute("DELETE FROM messages WHERE conversation_id = ?", (conversation_id,))
            self._db.execute(
                "UPDATE members SET marked_unread = 0 WHERE conversation_id = ?", (conversation_id,)
            )
        return attachment_ids

    def delete_conversation(self, conversation_id: str) -> list[str]:
        """Delete a conversation; return ids of its attachments for file cleanup."""
        with self._lock, self._db:
            attachment_ids = [
                r["id"]
                for r in self._db.execute(
                    "SELECT id FROM attachments WHERE conversation_id = ?",
                    (conversation_id,),
                )
            ]
            self._db.execute("DELETE FROM attachments WHERE conversation_id = ?", (conversation_id,))
            self._db.execute("DELETE FROM conversations WHERE id = ?", (conversation_id,))
        return attachment_ids

    # -- messages ----------------------------------------------------------

    def add_message(
        self,
        conversation_id: str,
        sender_id: str,
        text: str,
        reply_to: int | None = None,
        attachment_ids: Iterable[str] = (),
        extra: dict[str, Any] | None = None,
        now: float | None = None,
    ) -> int:
        """Insert a message, attach uploads to it and return its id."""
        now = now if now is not None else time.time()
        with self._lock, self._db:
            cursor = self._db.execute(
                """
                INSERT INTO messages (conversation_id, sender_id, created_at, text, reply_to, extra)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    conversation_id,
                    sender_id,
                    now,
                    text,
                    reply_to,
                    json.dumps(extra) if extra else None,
                ),
            )
            message_id = int(cursor.lastrowid or 0)
            ids = list(attachment_ids)
            if ids:
                self._db.executemany(
                    "UPDATE attachments SET message_id = ? WHERE id = ? AND message_id IS NULL",
                    [(message_id, aid) for aid in ids],
                )
            self._db.execute(
                "UPDATE conversations SET updated_at = ? WHERE id = ?",
                (now, conversation_id),
            )
            # A new message brings a hidden conversation back for everyone.
            self._db.execute(
                "UPDATE members SET hidden_at = NULL WHERE conversation_id = ? AND hidden_at IS NOT NULL",
                (conversation_id,),
            )
            # The sender has implicitly read everything up to their own message.
            self._db.execute(
                """
                UPDATE members SET last_read_id = ?
                WHERE conversation_id = ? AND user_id = ? AND last_read_id < ?
                """,
                (message_id, conversation_id, sender_id, message_id),
            )
            self._db.execute(
                "UPDATE members SET marked_unread = 0 WHERE conversation_id = ? AND user_id = ?",
                (conversation_id, sender_id),
            )
        return message_id

    def get_message(self, message_id: int) -> dict[str, Any] | None:
        """Return a single message with reactions and attachments."""
        with self._lock:
            row = self._db.execute("SELECT * FROM messages WHERE id = ?", (message_id,)).fetchone()
            if row is None:
                return None
            return self._hydrate([row])[0]

    def list_messages(
        self,
        conversation_id: str,
        since: float,
        before_id: int | None = None,
        after_id: int | None = None,
        limit: int = 40,
    ) -> list[dict[str, Any]]:
        """Return messages, newest page first but ordered oldest to newest.

        ``since`` hides history from before a member joined.
        """
        query = "SELECT * FROM messages WHERE conversation_id = ? AND created_at >= ?"
        params: list[Any] = [conversation_id, since]
        if before_id is not None:
            query += " AND id < ?"
            params.append(before_id)
        if after_id is not None:
            query += " AND id > ?"
            params.append(after_id)
            query += " ORDER BY id ASC LIMIT ?"
        else:
            query += " ORDER BY id DESC LIMIT ?"
        params.append(limit)
        with self._lock:
            rows = self._db.execute(query, params).fetchall()
            if after_id is None:
                rows = list(reversed(rows))
            return self._hydrate(rows)

    def last_message(self, conversation_id: str, since: float) -> dict[str, Any] | None:
        """Return the newest message visible from ``since``."""
        page = self.list_messages(conversation_id, since, limit=1)
        return page[0] if page else None

    def _hydrate(self, rows: list[sqlite3.Row]) -> list[dict[str, Any]]:
        if not rows:
            return []
        ids = [r["id"] for r in rows]
        placeholders = ",".join("?" * len(ids))
        reactions: dict[int, dict[str, str]] = {i: {} for i in ids}
        for r in self._db.execute(
            f"SELECT message_id, user_id, emoji FROM reactions WHERE message_id IN ({placeholders})",
            ids,
        ):
            reactions[r["message_id"]][r["user_id"]] = r["emoji"]
        attachments: dict[int, list[dict[str, Any]]] = {i: [] for i in ids}
        for a in self._db.execute(
            f"SELECT * FROM attachments WHERE message_id IN ({placeholders}) ORDER BY created_at",
            ids,
        ):
            attachments[a["message_id"]].append(self._attachment_dict(a))
        result = []
        for r in rows:
            deleted = r["deleted_at"] is not None
            result.append(
                {
                    "id": r["id"],
                    "conversation_id": r["conversation_id"],
                    "sender_id": r["sender_id"],
                    "created_at": r["created_at"],
                    "text": "" if deleted else r["text"],
                    "reply_to": r["reply_to"],
                    "edited_at": r["edited_at"],
                    "deleted": deleted,
                    "extra": json.loads(r["extra"]) if r["extra"] and not deleted else None,
                    "reactions": reactions[r["id"]],
                    "attachments": [] if deleted else attachments[r["id"]],
                }
            )
        return result

    def set_extra(self, message_id: int, extra: dict[str, Any]) -> None:
        """Replace a message's extra data (used by cards that change, like games)."""
        with self._lock, self._db:
            self._db.execute(
                "UPDATE messages SET extra = ? WHERE id = ? AND deleted_at IS NULL",
                (json.dumps(extra), message_id),
            )

    def run(self, func: Callable[[sqlite3.Connection], Any]) -> Any:
        """Run ``func`` with the connection inside a transaction.

        For optional features that keep their own tables (games).
        """
        with self._lock, self._db:
            return func(self._db)

    def edit_message(self, message_id: int, text: str, now: float | None = None) -> None:
        """Replace a message's text and mark it as edited."""
        now = now if now is not None else time.time()
        with self._lock, self._db:
            self._db.execute(
                "UPDATE messages SET text = ?, edited_at = ? WHERE id = ? AND deleted_at IS NULL",
                (text, now, message_id),
            )

    def delete_message(self, message_id: int, now: float | None = None) -> list[str]:
        """Delete a message for everyone; return its attachment ids for file cleanup."""
        now = now if now is not None else time.time()
        with self._lock, self._db:
            attachment_ids = [
                r["id"]
                for r in self._db.execute("SELECT id FROM attachments WHERE message_id = ?", (message_id,))
            ]
            self._db.execute("DELETE FROM attachments WHERE message_id = ?", (message_id,))
            self._db.execute("DELETE FROM reactions WHERE message_id = ?", (message_id,))
            self._db.execute(
                "UPDATE messages SET text = '', extra = NULL, deleted_at = ? WHERE id = ?",
                (now, message_id),
            )
        return attachment_ids

    def copy_attachment(
        self, source_id: str, new_id: str, conversation_id: str, uploader_id: str
    ) -> dict[str, Any] | None:
        """Register a copy of an attachment for another conversation (not yet sent)."""
        source = self.get_attachment(source_id)
        if source is None:
            return None
        self.add_attachment(
            new_id,
            conversation_id,
            uploader_id,
            source["mime"],
            source["size"],
            source["filename"],
            source["width"],
            source["height"],
            source["duration"],
            source["has_thumb"],
        )
        return source

    def set_reaction(self, message_id: int, user_id: str, emoji: str | None) -> None:
        """Set or clear a user's reaction to a message."""
        with self._lock, self._db:
            if emoji:
                self._db.execute(
                    """
                    INSERT INTO reactions (message_id, user_id, emoji, created_at)
                    VALUES (?, ?, ?, ?)
                    ON CONFLICT (message_id, user_id) DO UPDATE SET
                        emoji = excluded.emoji, created_at = excluded.created_at
                    """,
                    (message_id, user_id, emoji, time.time()),
                )
            else:
                self._db.execute(
                    "DELETE FROM reactions WHERE message_id = ? AND user_id = ?",
                    (message_id, user_id),
                )

    def mark_read(self, conversation_id: str, user_id: str, message_id: int) -> int:
        """Advance the read pointer; return the resulting value."""
        with self._lock, self._db:
            self._db.execute(
                """
                UPDATE members SET last_read_id = ?
                WHERE conversation_id = ? AND user_id = ? AND last_read_id < ?
                """,
                (message_id, conversation_id, user_id, message_id),
            )
            self._db.execute(
                "UPDATE members SET marked_unread = 0 WHERE conversation_id = ? AND user_id = ?",
                (conversation_id, user_id),
            )
            row = self._db.execute(
                "SELECT last_read_id FROM members WHERE conversation_id = ? AND user_id = ?",
                (conversation_id, user_id),
            ).fetchone()
        return int(row["last_read_id"]) if row else 0

    def latest_message_id(self, conversation_id: str) -> int:
        """Return the id of the newest message in a conversation, or 0."""
        with self._lock:
            row = self._db.execute(
                "SELECT MAX(id) AS m FROM messages WHERE conversation_id = ?",
                (conversation_id,),
            ).fetchone()
        return int(row["m"] or 0)

    def has_nudge_ack(self, conversation_id: str, nudge_id: int) -> bool:
        """Return True if a nudge was already answered with "here I am"."""
        with self._lock:
            row = self._db.execute(
                "SELECT 1 FROM messages WHERE conversation_id = ? AND id > ? AND deleted_at IS NULL"
                " AND json_extract(extra, '$.nudge_ack.of') = ? LIMIT 1",
                (conversation_id, nudge_id, nudge_id),
            ).fetchone()
        return row is not None

    def latest_greeting(self, conversation_id: str, since: float) -> dict[str, Any] | None:
        """Return the newest greeting card created at or after ``since``."""
        with self._lock:
            row = self._db.execute(
                "SELECT * FROM messages WHERE conversation_id = ? AND created_at >= ? AND deleted_at IS NULL"
                " AND json_extract(extra, '$.greeting.id') IS NOT NULL ORDER BY id DESC LIMIT 1",
                (conversation_id, since),
            ).fetchone()
            return self._hydrate([row])[0] if row is not None else None

    def open_polls(self) -> list[dict[str, Any]]:
        """Return the messages with a poll that is not closed, oldest first."""
        query = (
            "SELECT m.* FROM messages m JOIN conversations c ON c.id = m.conversation_id"
            " WHERE c.deleted_at IS NULL AND m.deleted_at IS NULL"
            # The cheap text match spares parsing the JSON of every other message.
            " AND m.extra LIKE '%\"poll\"%' AND json_extract(m.extra, '$.poll') IS NOT NULL"
            " AND json_extract(m.extra, '$.poll.closed_at') IS NULL"
        )
        with self._lock:
            return self._hydrate(self._db.execute(f"{query} ORDER BY m.id").fetchall())

    def unread_counts(self, user_id: str) -> dict[str, int]:
        """Return unread message counts per conversation for a user.

        Hidden conversations count as read; a manual unread flag counts as at
        least one.
        """
        with self._lock:
            rows = self._db.execute(
                f"""
                SELECT m.conversation_id AS cid,
                    MAX(COUNT(msg.id), m.marked_unread) AS n
                FROM members m
                JOIN conversations c ON c.id = m.conversation_id AND c.deleted_at IS NULL
                LEFT JOIN messages msg ON msg.conversation_id = m.conversation_id
                    AND msg.id > m.last_read_id
                    AND msg.created_at >= {VISIBLE_FROM_SQL.format(m="m")}
                    AND msg.sender_id != m.user_id
                    AND msg.deleted_at IS NULL
                WHERE m.user_id = ? AND m.left_at IS NULL AND m.hidden_at IS NULL
                GROUP BY m.conversation_id
                """,
                (user_id,),
            ).fetchall()
        return {r["cid"]: int(r["n"]) for r in rows if r["n"]}

    # -- attachments -------------------------------------------------------

    def add_attachment(
        self,
        attachment_id: str,
        conversation_id: str,
        uploader_id: str,
        mime: str,
        size: int,
        filename: str,
        width: int | None = None,
        height: int | None = None,
        duration: float | None = None,
        has_thumb: bool = False,
    ) -> None:
        """Register an uploaded file that is not yet part of a message."""
        with self._lock, self._db:
            self._db.execute(
                """
                INSERT INTO attachments
                    (id, conversation_id, uploader_id, created_at, mime, size, filename,
                     width, height, duration, has_thumb)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    attachment_id,
                    conversation_id,
                    uploader_id,
                    time.time(),
                    mime,
                    size,
                    filename,
                    width,
                    height,
                    duration,
                    int(has_thumb),
                ),
            )

    def get_attachment(self, attachment_id: str) -> dict[str, Any] | None:
        """Return attachment metadata including ownership fields."""
        with self._lock:
            row = self._db.execute("SELECT * FROM attachments WHERE id = ?", (attachment_id,)).fetchone()
        if row is None:
            return None
        data = self._attachment_dict(row)
        data["conversation_id"] = row["conversation_id"]
        data["message_id"] = row["message_id"]
        data["uploader_id"] = row["uploader_id"]
        data["created_at"] = row["created_at"]
        return data

    @staticmethod
    def _attachment_dict(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "mime": row["mime"],
            "size": row["size"],
            "filename": row["filename"],
            "width": row["width"],
            "height": row["height"],
            "duration": row["duration"],
            "has_thumb": bool(row["has_thumb"]),
        }

    def purge(self, older_than: float, orphan_before: float) -> list[str]:
        """Delete old messages and abandoned uploads.

        Returns the ids of attachments whose files should be removed.
        """
        with self._lock, self._db:
            doomed = [
                r["id"]
                for r in self._db.execute(
                    """
                    SELECT a.id FROM attachments a
                    LEFT JOIN messages m ON m.id = a.message_id
                    WHERE (a.message_id IS NULL AND a.created_at < ?)
                       OR (m.created_at < ?)
                    """,
                    (orphan_before, older_than),
                )
            ]
            if doomed:
                placeholders = ",".join("?" * len(doomed))
                self._db.execute(f"DELETE FROM attachments WHERE id IN ({placeholders})", doomed)
            self._db.execute("DELETE FROM messages WHERE created_at < ?", (older_than,))
        return doomed

    # -- search ------------------------------------------------------------

    def search(
        self,
        user_id: str,
        query: str,
        conversation_id: str | None = None,
        before_id: int | None = None,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        """Return matching messages the user may see, newest first."""
        match = fts_query(query)
        if match is None:
            return []
        sql = f"""
            SELECT m.id, m.conversation_id, m.sender_id, m.created_at,
                   snippet(message_search, -1, '{SNIPPET_START}', '{SNIPPET_END}', '…', 12) AS snippet
            FROM message_search
            JOIN messages m ON m.id = message_search.rowid
            JOIN members mb ON mb.conversation_id = m.conversation_id AND mb.user_id = ?
            JOIN conversations c ON c.id = m.conversation_id
            WHERE message_search MATCH ?
              AND m.deleted_at IS NULL
              AND c.deleted_at IS NULL
              AND mb.left_at IS NULL
              AND m.created_at >= {VISIBLE_FROM_SQL.format(m="mb")}
        """
        params: list[Any] = [user_id, match]
        if conversation_id is not None:
            sql += " AND m.conversation_id = ?"
            params.append(conversation_id)
        if before_id is not None:
            sql += " AND m.id < ?"
            params.append(before_id)
        sql += " ORDER BY m.id DESC LIMIT ?"
        params.append(limit)
        with self._lock:
            try:
                rows = self._db.execute(sql, params).fetchall()
            except sqlite3.OperationalError:
                # A query FTS5 cannot parse finds nothing rather than failing.
                return []
        return [dict(r) for r in rows]

    # -- preferences -------------------------------------------------------

    def get_prefs(self, user_id: str) -> dict[str, Any]:
        """Return stored preferences for a user."""
        with self._lock:
            row = self._db.execute("SELECT data FROM user_prefs WHERE user_id = ?", (user_id,)).fetchone()
        return json.loads(row["data"]) if row else {}

    def all_prefs(self) -> dict[str, dict[str, Any]]:
        """Return preferences of all users."""
        with self._lock:
            rows = self._db.execute("SELECT user_id, data FROM user_prefs").fetchall()
        return {r["user_id"]: json.loads(r["data"]) for r in rows}

    def update_prefs(self, user_id: str, changes: dict[str, Any]) -> dict[str, Any]:
        """Merge changes into a user's preferences and return the result."""
        with self._lock, self._db:
            prefs = self.get_prefs(user_id)
            prefs.update(changes)
            self._db.execute(
                """
                INSERT INTO user_prefs (user_id, data) VALUES (?, ?)
                ON CONFLICT (user_id) DO UPDATE SET data = excluded.data
                """,
                (user_id, json.dumps(prefs)),
            )
        return prefs

    # -- themes ------------------------------------------------------------

    @staticmethod
    def _theme_dict(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "owner_id": row["owner_id"],
            "name": row["name"],
            "shared": bool(row["shared"]),
            "style": json.loads(row["style"]),
        }

    def list_themes(self) -> list[dict[str, Any]]:
        """Return every user's themes, oldest first."""
        with self._lock:
            rows = self._db.execute("SELECT * FROM themes ORDER BY created_at, id").fetchall()
        return [self._theme_dict(r) for r in rows]

    def get_theme(self, theme_id: str) -> dict[str, Any] | None:
        """Return a theme, if it exists."""
        with self._lock:
            row = self._db.execute("SELECT * FROM themes WHERE id = ?", (theme_id,)).fetchone()
        return self._theme_dict(row) if row else None

    def save_theme(self, theme: dict[str, Any], now: float | None = None) -> None:
        """Create a theme or replace its name, style and sharing."""
        with self._lock, self._db:
            self._db.execute(
                """
                INSERT INTO themes (id, owner_id, name, shared, style, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT (id) DO UPDATE
                SET name = excluded.name, shared = excluded.shared, style = excluded.style
                """,
                (
                    theme["id"],
                    theme["owner_id"],
                    theme["name"],
                    int(theme["shared"]),
                    json.dumps(theme["style"]),
                    now or time.time(),
                ),
            )

    def delete_theme(self, theme_id: str) -> None:
        """Delete a theme."""
        with self._lock, self._db:
            self._db.execute("DELETE FROM themes WHERE id = ?", (theme_id,))
