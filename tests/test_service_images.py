"""Images from automations: send_message with an image file or a camera snapshot."""

from __future__ import annotations

import io
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

from homeassistant.components.camera import Image
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from PIL import Image as PILImage
import pytest
from pytest_homeassistant_custom_component.common import MockUser
import voluptuous as vol

from custom_components.family_chat.const import DOMAIN, WALL_CONVERSATION_ID
from custom_components.family_chat.media import sniff_image
from custom_components.family_chat.models import get_data


def _image(fmt: str, size: tuple[int, int] = (64, 48)) -> bytes:
    buffer = io.BytesIO()
    PILImage.new("RGB", size, (200, 30, 30)).save(buffer, format=fmt)
    return buffer.getvalue()


@pytest.mark.parametrize(
    ("fmt", "mime"),
    [("JPEG", "image/jpeg"), ("PNG", "image/png"), ("WEBP", "image/webp"), ("GIF", "image/gif")],
)
def test_sniff_image(fmt: str, mime: str) -> None:
    """Type and size come from the file header."""
    assert sniff_image(_image(fmt, (321, 123))) == (mime, 321, 123)


def test_sniff_rejects_other_files() -> None:
    """Anything that is not a supported image is refused."""
    assert sniff_image(b"<svg xmlns='http://www.w3.org/2000/svg'/>") is None
    assert sniff_image(b"") is None


async def test_send_image_file(
    hass: HomeAssistant,
    setup_chat,
    hass_admin_user: MockUser,
    announce_calls: list[ServiceCall],
    tmp_path: Path,
) -> None:
    """An allowed image file is stored as a photo and previewed in the notification."""
    folder = tmp_path / "snapshots"
    folder.mkdir()
    (folder / "door.jpg").write_bytes(_image("JPEG", (640, 480)))
    hass.config.allowlist_external_dirs = {str(folder)}

    response = await hass.services.async_call(
        DOMAIN,
        "send_message",
        {"message": "Someone is at the door", "image": str(folder / "door.jpg")},
        blocking=True,
        return_response=True,
    )
    sent = response["messages"][0]
    assert sent["conversation_id"] == WALL_CONVERSATION_ID
    manager = get_data(hass).manager
    messages = await manager.async_list_messages(hass_admin_user.id, WALL_CONVERSATION_ID)
    message = next(m for m in messages if m["id"] == sent["message_id"])
    attachment = message["attachments"][0]
    assert attachment["mime"] == "image/jpeg"
    assert (attachment["width"], attachment["height"]) == (640, 480)
    assert attachment["filename"] == "door.jpg"
    path = get_data(hass).media.path_for(attachment["id"])
    assert path.read_bytes() == (folder / "door.jpg").read_bytes()
    await hass.async_block_till_done()
    assert "/api/family_chat/push/" in announce_calls[-1].data["image"]


async def test_send_image_outside_allowlist(hass: HomeAssistant, setup_chat, tmp_path: Path) -> None:
    """Files outside allowlist_external_dirs cannot be read."""
    secret = tmp_path / "secret.png"
    secret.write_bytes(_image("PNG"))
    hass.config.allowlist_external_dirs = set()
    with pytest.raises(ServiceValidationError, match="allowlist_external_dirs"):
        await hass.services.async_call(DOMAIN, "send_message", {"image": str(secret)}, blocking=True)


async def test_send_non_image_file(hass: HomeAssistant, setup_chat, tmp_path: Path) -> None:
    """Only real images are accepted, whatever the file name says."""
    fake = tmp_path / "fake.jpg"
    fake.write_bytes(b"<html><script>alert(1)</script></html>")
    hass.config.allowlist_external_dirs = {str(tmp_path)}
    with pytest.raises(ServiceValidationError, match="not a JPEG"):
        await hass.services.async_call(DOMAIN, "send_message", {"image": str(fake)}, blocking=True)


async def test_send_requires_content(hass: HomeAssistant, setup_chat) -> None:
    """Without text, image or camera there is nothing to send."""
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(DOMAIN, "send_message", {"to": "wall"}, blocking=True)


async def test_send_camera_snapshot_to_people(
    hass: HomeAssistant,
    setup_chat,
    hass_admin_user: MockUser,
    hass_read_only_user: MockUser,
    announce_calls: list[ServiceCall],
) -> None:
    """The integration takes the snapshot itself; every recipient gets the photo."""
    snapshot = Image("image/jpeg", _image("JPEG", (1280, 720)))
    with patch("homeassistant.components.camera.async_get_image", return_value=snapshot) as get_image:
        response = await hass.services.async_call(
            DOMAIN,
            "send_message",
            {"to": ["person.admin", "person.kid"], "camera": "camera.front_door"},
            blocking=True,
            return_response=True,
        )
    get_image.assert_awaited_once()
    assert get_image.call_args.args[1] == "camera.front_door"
    manager = get_data(hass).manager
    ids = set()
    for sent, user in zip(response["messages"], (hass_admin_user, hass_read_only_user), strict=True):
        messages = await manager.async_list_messages(user.id, sent["conversation_id"])
        message = next(m for m in messages if m["id"] == sent["message_id"])
        assert message["text"] == ""
        attachment = message["attachments"][0]
        assert attachment["filename"].startswith("front_door_")
        assert (attachment["width"], attachment["height"]) == (1280, 720)
        ids.add(attachment["id"])
    assert len(ids) == 2
    await hass.async_block_till_done()
    assert announce_calls[-1].data["image"]


async def test_camera_failure(hass: HomeAssistant, setup_chat) -> None:
    """A camera that cannot give a picture fails the action and sends nothing."""
    with (
        patch(
            "homeassistant.components.camera.async_get_image",
            side_effect=HomeAssistantError("Unable to get image"),
        ),
        pytest.raises(HomeAssistantError, match=r"camera\.front_door"),
    ):
        await hass.services.async_call(
            DOMAIN, "send_message", {"message": "x", "camera": "camera.front_door"}, blocking=True
        )


async def test_entity_pictures(hass: HomeAssistant, setup_chat, hass_admin_user: MockUser) -> None:
    """Pictures of image entities and media players (album art) can be attached."""
    from homeassistant.components.media_player import DATA_COMPONENT

    player = MagicMock()
    player.async_get_media_image = AsyncMock(return_value=(_image("PNG", (300, 300)), "image/png"))
    component = MagicMock()
    component.get_entity.side_effect = lambda entity_id: (
        player if entity_id == "media_player.living_room" else None
    )
    hass.data[DATA_COMPONENT] = component
    with patch(
        "homeassistant.components.image.async_get_image",
        return_value=Image("image/webp", _image("WEBP", (200, 100))),
    ):
        response = await hass.services.async_call(
            DOMAIN,
            "send_message",
            {
                "message": "Now playing",
                "entity": ["image.weather_map", "media_player.living_room"],
            },
            blocking=True,
            return_response=True,
        )
    manager = get_data(hass).manager
    sent = response["messages"][0]
    messages = await manager.async_list_messages(hass_admin_user.id, sent["conversation_id"])
    message = next(m for m in messages if m["id"] == sent["message_id"])
    found = [(a["mime"], a["filename"], a["width"]) for a in message["attachments"]]
    assert found[0][0] == "image/webp" and found[0][1].startswith("weather_map_") and found[0][2] == 200
    assert found[1][0] == "image/png" and found[1][1].endswith(".png") and found[1][2] == 300

    # Nothing playing: the action fails and sends nothing.
    player.async_get_media_image = AsyncMock(return_value=(None, None))
    with pytest.raises(HomeAssistantError, match=r"media_player\.living_room"):
        await hass.services.async_call(
            DOMAIN, "send_message", {"entity": "media_player.living_room"}, blocking=True
        )


async def test_entity_domain_checked(hass: HomeAssistant, setup_chat) -> None:
    """Only entities that have a picture are accepted."""
    with pytest.raises(vol.Invalid):
        await hass.services.async_call(DOMAIN, "send_message", {"entity": "light.kitchen"}, blocking=True)
