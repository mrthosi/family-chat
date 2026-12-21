"""Media file storage and signed links for Family Chat.

Files live outside the public ``www`` folder, so they are only reachable
through the authenticated views in ``http.py``.
"""

from __future__ import annotations

from collections.abc import Iterable
import hashlib
import hmac
import mimetypes
import os
from pathlib import Path
import re
import secrets
import shutil
import struct
import time
import unicodedata
from urllib.parse import unquote

ATTACHMENT_ID_RE = re.compile(r"^[0-9a-f]{32}$")

# Types the browser may render inline. Everything else is served as a
# download so an uploaded HTML or SVG file can never run script in the HA
# origin.
INLINE_MIME_TYPES = frozenset(
    {
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "video/mp4",
        "video/quicktime",
        "video/webm",
        "audio/mpeg",
        "audio/mp4",
        "audio/ogg",
        "audio/webm",
        "audio/aac",
    }
)
THUMBNAIL_MIME_TYPES = frozenset({"image/jpeg", "image/png", "image/webp"})
MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024
MAX_FILENAME_LENGTH = 120


def sniff_image(data: bytes) -> tuple[str, int | None, int | None] | None:
    """Return (MIME type, width, height) of a JPEG, PNG, WebP or GIF image.

    Only the file header is inspected, so no imaging library is needed.
    Returns None if the bytes are not one of these image types.
    """
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        if len(data) >= 24:
            width, height = struct.unpack(">II", data[16:24])
            return "image/png", width, height
        return "image/png", None, None
    if data[:6] in (b"GIF87a", b"GIF89a"):
        if len(data) >= 10:
            width, height = struct.unpack("<HH", data[6:10])
            return "image/gif", width, height
        return "image/gif", None, None
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ("image/webp", *_webp_size(data))
    if data.startswith(b"\xff\xd8"):
        return ("image/jpeg", *_jpeg_size(data))
    return None


def _webp_size(data: bytes) -> tuple[int | None, int | None]:
    chunk = data[12:16]
    try:
        if chunk == b"VP8X":
            width = int.from_bytes(data[24:27], "little") + 1
            height = int.from_bytes(data[27:30], "little") + 1
            return width, height
        if chunk == b"VP8 ":
            width, height = struct.unpack("<HH", data[26:30])
            return width & 0x3FFF, height & 0x3FFF
        if chunk == b"VP8L":
            bits = int.from_bytes(data[21:25], "little")
            return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    except (struct.error, IndexError):
        pass
    return None, None


def _jpeg_size(data: bytes) -> tuple[int | None, int | None]:
    """Read the size from the first start-of-frame marker."""
    index = 2
    length = len(data)
    while index + 9 < length:
        if data[index] != 0xFF:
            index += 1
            continue
        marker = data[index + 1]
        if marker == 0xFF:
            index += 1
            continue
        if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
            index += 2
            continue
        segment = int.from_bytes(data[index + 2 : index + 4], "big")
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            height, width = struct.unpack(">HH", data[index + 5 : index + 9])
            return (width or None), (height or None)
        index += 2 + segment
    return None, None


def new_attachment_id() -> str:
    """Return a random attachment id."""
    return secrets.token_hex(16)


def is_valid_attachment_id(attachment_id: str) -> bool:
    """Return True if the id has the expected shape (prevents path tricks)."""
    return bool(ATTACHMENT_ID_RE.match(attachment_id))


def clean_filename(name: str | None) -> str:
    """Return a safe display filename."""
    name = os.path.basename(unquote(name or "").replace("\\", "/"))
    name = unicodedata.normalize("NFC", name)
    name = "".join(ch for ch in name if ch.isprintable() and ch not in '<>:"/\\|?*')
    name = name.strip(" .")
    if len(name) > MAX_FILENAME_LENGTH:
        stem, ext = os.path.splitext(name)
        name = stem[: MAX_FILENAME_LENGTH - len(ext)] + ext
    return name or "file"


def url_filename(name: str) -> str:
    """Return a file name that is safe as a URL path segment.

    Signed paths are returned decoded, so characters with a meaning in a URL
    are replaced; accents and spaces stay (the browser encodes them).
    """
    return re.sub(r"[#%?;&+=\\/]", "_", name) or "file"


def ascii_filename(name: str) -> str:
    """Return an ASCII version of a file name: accents dropped, others replaced."""
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r'["\\]', "", plain).strip() or "file"


def normalise_mime(content_type: str | None, filename: str) -> str:
    """Return a lower-case MIME type, guessed from the name if missing."""
    mime = (content_type or "").split(";")[0].strip().lower()
    if not mime or mime == "application/octet-stream":
        guessed, _ = mimetypes.guess_type(filename)
        mime = guessed or "application/octet-stream"
    return mime


class MediaStore:
    """Blocking helpers for media files; call from an executor."""

    def __init__(self, base_dir: Path) -> None:
        """Initialise with the directory that holds the files."""
        self.base_dir = base_dir

    def ensure(self) -> None:
        """Create the media directory with private permissions."""
        self.base_dir.mkdir(parents=True, exist_ok=True)
        os.chmod(self.base_dir, 0o700)

    def path_for(self, attachment_id: str, thumb: bool = False) -> Path:
        """Return the on-disk path of an attachment."""
        if not is_valid_attachment_id(attachment_id):
            raise ValueError("invalid attachment id")
        name = f"{attachment_id}.thumb" if thumb else attachment_id
        return self.base_dir / attachment_id[:2] / name

    def temp_path(self, attachment_id: str) -> Path:
        """Return a temporary path used while an upload is in progress."""
        return self.base_dir / f".{attachment_id}.part"

    def commit(self, attachment_id: str, temp: Path, thumb: bool = False) -> None:
        """Move a finished upload into place."""
        target = self.path_for(attachment_id, thumb)
        target.parent.mkdir(parents=True, exist_ok=True)
        os.replace(temp, target)

    def write(self, attachment_id: str, data: bytes) -> None:
        """Store file content created on the server (e.g. a camera snapshot)."""
        temp = self.temp_path(attachment_id)
        temp.write_bytes(data)
        self.commit(attachment_id, temp)

    def copy(self, source_id: str, target_id: str) -> None:
        """Duplicate an attachment's files (hard link when possible)."""
        for thumb in (False, True):
            source = self.path_for(source_id, thumb)
            if not source.exists():
                continue
            target = self.path_for(target_id, thumb)
            target.parent.mkdir(parents=True, exist_ok=True)
            try:
                os.link(source, target)
            except OSError:
                shutil.copyfile(source, target)

    def delete(self, attachment_ids: Iterable[str]) -> None:
        """Remove files of the given attachments, ignoring missing ones."""
        for attachment_id in attachment_ids:
            for thumb in (False, True):
                try:
                    self.path_for(attachment_id, thumb).unlink(missing_ok=True)
                except ValueError:
                    continue

    def cleanup_partials(self) -> None:
        """Remove leftovers of interrupted uploads."""
        if not self.base_dir.exists():
            return
        for path in self.base_dir.glob(".*.part"):
            path.unlink(missing_ok=True)


class LinkSigner:
    """Creates and checks expiring HMAC signatures for unauthenticated links."""

    def __init__(self, secret: bytes) -> None:
        """Initialise with a secret key."""
        self._secret = secret

    @staticmethod
    def load_or_create_secret(path: Path) -> bytes:
        """Read the signing key, creating it on first use (blocking)."""
        if path.exists():
            return path.read_bytes()
        key = secrets.token_bytes(32)
        path.write_bytes(key)
        os.chmod(path, 0o600)
        return key

    def sign(self, attachment_id: str, expires: int) -> str:
        """Return the signature for an attachment link."""
        message = f"{attachment_id}:{expires}".encode()
        return hmac.new(self._secret, message, hashlib.sha256).hexdigest()[:40]

    def verify(self, attachment_id: str, expires: int, signature: str) -> bool:
        """Return True if the signature is valid and not expired."""
        if expires < time.time():
            return False
        return hmac.compare_digest(self.sign(attachment_id, expires), signature)
