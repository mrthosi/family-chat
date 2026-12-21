"""HTTP views for uploading and serving media."""

from __future__ import annotations

from http import HTTPStatus
import logging
from pathlib import Path
from typing import Any
from urllib.parse import quote

from aiohttp import BodyPartReader, web
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant

from .const import URL_MEDIA, URL_MEDIA_DOWNLOAD, URL_MEDIA_THUMB, URL_PUSH_IMAGE, URL_UPLOAD
from .manager import ChatError
from .media import (
    INLINE_MIME_TYPES,
    MAX_THUMBNAIL_BYTES,
    THUMBNAIL_MIME_TYPES,
    ascii_filename,
    clean_filename,
    is_valid_attachment_id,
    new_attachment_id,
    normalise_mime,
)
from .models import FamilyChatData, get_data

_LOGGER = logging.getLogger(__name__)

CHUNK_SIZE = 256 * 1024

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; sandbox",
    "Referrer-Policy": "no-referrer",
}


def async_register_views(hass: HomeAssistant) -> None:
    """Register all HTTP views."""
    hass.http.register_view(UploadView())
    hass.http.register_view(MediaView())
    hass.http.register_view(MediaThumbView())
    hass.http.register_view(MediaDownloadView())
    hass.http.register_view(PushImageView())


def _error(status: HTTPStatus, code: str) -> web.Response:
    return web.json_response({"error": code}, status=status)


def _data(request: web.Request) -> FamilyChatData:
    data = get_data(request.app["hass"])
    if data is None:
        raise web.HTTPServiceUnavailable
    return data


def _optional_number(value: str | None, cast: type) -> Any:
    if not value:
        return None
    try:
        number = cast(value)
    except ValueError:
        return None
    return number if number >= 0 else None


class UploadView(HomeAssistantView):
    """Receive a file for a conversation.

    Multipart fields, in this order: ``conversation_id``, optional ``width``,
    ``height`` and ``duration``, optional ``thumbnail`` (a small JPEG made by
    the client, e.g. a video poster frame) and finally ``file``.
    """

    url = URL_UPLOAD
    name = "api:family_chat:upload"
    requires_auth = True

    async def post(self, request: web.Request) -> web.Response:
        """Handle an upload."""
        hass: HomeAssistant = request.app["hass"]
        data = _data(request)
        user = request["hass_user"]
        reader = await request.multipart()
        fields: dict[str, str] = {}
        attachment_id = new_attachment_id()
        thumb_temp: Path | None = None
        file_temp: Path | None = None
        mime = ""
        filename = ""
        size = 0

        try:
            while (part := await reader.next()) is not None:
                if not isinstance(part, BodyPartReader):
                    continue
                if part.name in ("conversation_id", "width", "height", "duration"):
                    fields[part.name] = (await part.text())[:200]
                    continue
                if part.name not in ("thumbnail", "file"):
                    await part.release()
                    continue
                # Authorise before accepting any file bytes.
                conversation_id = fields.get("conversation_id", "")
                await data.manager.async_check_upload(user.id, conversation_id)
                if part.name == "thumbnail":
                    if normalise_mime(part.headers.get("Content-Type"), "") != "image/jpeg":
                        return _error(HTTPStatus.BAD_REQUEST, "invalid_thumbnail")
                    thumb_temp = data.media.temp_path(attachment_id + "t")
                    await self._stream(hass, part, thumb_temp, MAX_THUMBNAIL_BYTES)
                else:
                    filename = clean_filename(part.filename)
                    mime = normalise_mime(part.headers.get("Content-Type"), filename)
                    file_temp = data.media.temp_path(attachment_id)
                    size = await self._stream(hass, part, file_temp, data.max_upload_bytes)
                    break
        except _TooLarge:
            await self._discard(hass, thumb_temp, file_temp)
            return _error(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, "too_large")
        except ChatError as err:
            await self._discard(hass, thumb_temp, file_temp)
            return _error(HTTPStatus.FORBIDDEN if err.code != "invalid" else HTTPStatus.BAD_REQUEST, err.code)
        except Exception:
            await self._discard(hass, thumb_temp, file_temp)
            raise

        if file_temp is None or size == 0:
            await self._discard(hass, thumb_temp, file_temp)
            return _error(HTTPStatus.BAD_REQUEST, "no_file")

        conversation_id = fields["conversation_id"]

        def _commit() -> None:
            data.media.commit(attachment_id, file_temp)
            if thumb_temp is not None:
                data.media.commit(attachment_id, thumb_temp, thumb=True)

        await hass.async_add_executor_job(_commit)
        await hass.async_add_executor_job(
            lambda: data.manager.store.add_attachment(
                attachment_id,
                conversation_id,
                user.id,
                mime,
                size,
                filename,
                _optional_number(fields.get("width"), int),
                _optional_number(fields.get("height"), int),
                _optional_number(fields.get("duration"), float),
                thumb_temp is not None,
            )
        )
        return web.json_response({"id": attachment_id, "mime": mime, "size": size, "filename": filename})

    @staticmethod
    async def _stream(hass: HomeAssistant, part: BodyPartReader, target: Path, limit: int) -> int:
        """Write a multipart body to disk without blocking the event loop."""
        handle = await hass.async_add_executor_job(target.open, "wb")
        size = 0
        try:
            while chunk := await part.read_chunk(CHUNK_SIZE):
                size += len(chunk)
                if size > limit:
                    raise _TooLarge
                await hass.async_add_executor_job(handle.write, chunk)
        finally:
            await hass.async_add_executor_job(handle.close)
        return size

    @staticmethod
    async def _discard(hass: HomeAssistant, *paths: Path | None) -> None:
        def _unlink() -> None:
            for path in paths:
                if path is not None:
                    path.unlink(missing_ok=True)

        await hass.async_add_executor_job(_unlink)


class _TooLarge(Exception):
    """Upload exceeded the size limit."""


def content_disposition(filename: str) -> str:
    """Return an ``attachment`` header that keeps non-ASCII file names."""
    fallback = ascii_filename(filename)
    return f"attachment; filename=\"{fallback}\"; filename*=UTF-8''{quote(filename, safe='')}"


async def _serve(
    data: FamilyChatData, attachment: dict[str, Any], thumb: bool, download: bool = False
) -> web.StreamResponse:
    hass = data.manager.hass
    path = data.media.path_for(attachment["id"], thumb=thumb)
    if not await hass.async_add_executor_job(path.is_file):
        raise web.HTTPNotFound
    mime = "image/jpeg" if thumb else attachment["mime"]
    headers = dict(SECURITY_HEADERS)
    headers["Cache-Control"] = "private, max-age=31536000, immutable"
    if (thumb or mime in INLINE_MIME_TYPES) and not download:
        headers["Content-Type"] = mime
    else:
        headers["Content-Type"] = mime if mime in INLINE_MIME_TYPES else "application/octet-stream"
        headers["Content-Disposition"] = content_disposition(attachment["filename"])
    # FileResponse supports range requests, which iOS needs for video.
    return web.FileResponse(path, headers=headers)


class MediaView(HomeAssistantView):
    """Serve an attachment to a member of its conversation.

    The frontend uses signed paths (``auth/sign_path``) so ``<img>`` and
    ``<video>`` tags work without an Authorization header.
    """

    url = URL_MEDIA
    name = "api:family_chat:media"
    requires_auth = True
    thumb = False
    download = False

    async def get(self, request: web.Request, attachment_id: str, filename: str = "") -> web.StreamResponse:
        """Return the file (``filename`` only names the download in the URL)."""
        if not is_valid_attachment_id(attachment_id):
            raise web.HTTPNotFound
        data = _data(request)
        try:
            attachment = await data.manager.async_attachment_for(request["hass_user"].id, attachment_id)
        except ChatError as err:
            raise web.HTTPNotFound from err
        if self.thumb and not attachment["has_thumb"]:
            raise web.HTTPNotFound
        return await _serve(data, attachment, self.thumb, self.download)


class MediaThumbView(MediaView):
    """Serve the thumbnail of an attachment."""

    url = URL_MEDIA_THUMB
    name = "api:family_chat:media_thumb"
    thumb = True


class MediaDownloadView(MediaView):
    """Serve an attachment as a download (saved, not shown in the browser)."""

    url = URL_MEDIA_DOWNLOAD
    name = "api:family_chat:media_download"
    download = True


class PushImageView(HomeAssistantView):
    """Serve a notification preview image through an expiring signed link.

    The companion app downloads notification images without the user's
    token, so these links carry their own HMAC signature instead.
    """

    url = URL_PUSH_IMAGE
    name = "api:family_chat:push_image"
    requires_auth = False

    async def get(
        self, request: web.Request, attachment_id: str, expires: str, signature: str
    ) -> web.StreamResponse:
        """Return the preview image."""
        data = _data(request)
        try:
            expires_at = int(expires)
        except ValueError:
            raise web.HTTPNotFound from None
        if not is_valid_attachment_id(attachment_id) or not data.signer.verify(
            attachment_id, expires_at, signature
        ):
            raise web.HTTPNotFound
        attachment = await request.app["hass"].async_add_executor_job(
            data.manager.store.get_attachment, attachment_id
        )
        if attachment is None or attachment["message_id"] is None:
            raise web.HTTPNotFound
        if attachment["has_thumb"]:
            return await _serve(data, attachment, thumb=True)
        if attachment["mime"] in THUMBNAIL_MIME_TYPES:
            return await _serve(data, attachment, thumb=False)
        raise web.HTTPNotFound
