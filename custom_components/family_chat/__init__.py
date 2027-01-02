"""Family Chat: a private messenger for the household, built into Home Assistant."""

from __future__ import annotations

from datetime import timedelta
import importlib
import json
import logging
import os
from pathlib import Path
from typing import Any

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util
import voluptuous as vol

from .const import (
    CONF_CLEAR_ON_READ,
    CONF_DISMISS_AFTER_REPLY,
    CONF_EXCLUDED_USERS,
    CONF_GAMES,
    CONF_GAMES_OFFERED,
    CONF_GREETINGS,
    CONF_KEEP_EXIF,
    CONF_LIST_NOTIFY,
    CONF_MAX_UPLOAD_MB,
    CONF_NOTIFY_SCRIPT,
    CONF_RETENTION_DAYS,
    CONF_SHARE_LOCATION,
    CONF_SHOW_IN_SIDEBAR,
    CONF_SYSTEM_NAME,
    CONF_TODO_LISTS,
    CONF_URGENT_SENDERS,
    DATA_DIR,
    DB_FILENAME,
    DEFAULT_CLEAR_ON_READ,
    DEFAULT_DISMISS_AFTER_REPLY,
    DEFAULT_GREETINGS,
    DEFAULT_KEEP_EXIF,
    DEFAULT_LIST_NOTIFY,
    DEFAULT_MAX_UPLOAD_MB,
    DEFAULT_NOTIFY_SCRIPT,
    DEFAULT_RETENTION_DAYS,
    DEFAULT_SHARE_LOCATION,
    DEFAULT_SHOW_IN_SIDEBAR,
    DEFAULT_SYSTEM_NAME,
    DELIVERIES,
    DELIVERY_NORMAL,
    DOMAIN,
    LAUNCHER_FILENAME,
    MEDIA_DIR,
    NAME,
    PANEL_ELEMENT,
    PANEL_FILENAME,
    PANEL_ICON,
    PANEL_URL_PATH,
    SERVICE_NUDGE,
    SERVICE_SEND_MESSAGE,
    STATIC_URL,
    SYSTEM_SENDER_ID,
    WALL_CONVERSATION_ID,
)
from .games import enabled_games
from .greetings import GreetingService
from .http import async_register_views
from .manager import ChatError, ChatManager
from .media import LinkSigner, MediaStore, clean_filename, sniff_image
from .models import FamilyChatData
from .notify import Notifier
from .polls import PollService, async_register_poll_commands
from .store import ChatStore
from .websocket_api import async_register_commands

_LOGGER = logging.getLogger(__name__)

PLATFORMS: list[Platform] = [Platform.BINARY_SENSOR, Platform.SENSOR]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

MAX_SERVICE_IMAGES = 4
# Entities whose current picture can be attached with the ``entity`` field.
PICTURE_DOMAINS = ("image", "media_player", "camera")

# A message needs text, an image or a camera; checked in the handler.
SEND_MESSAGE_SCHEMA = vol.Schema(
    {
        vol.Exclusive("to", "target"): vol.All(cv.ensure_list, [cv.string]),
        vol.Exclusive("conversation_id", "target"): cv.string,
        vol.Optional("message"): vol.Any(None, cv.string),
        vol.Optional("image"): vol.All(cv.ensure_list, [cv.string]),
        vol.Optional("camera"): cv.entity_ids,
        vol.Optional("entity"): vol.All(cv.entity_ids, [cv.entity_domain(PICTURE_DOMAINS)]),
        vol.Optional("delivery", default=DELIVERY_NORMAL): vol.In(DELIVERIES),
    }
)

NUDGE_SCHEMA = vol.Schema({vol.Required("to"): vol.All(cv.ensure_list, [cv.string])})

# Views and commands can only be registered once per Home Assistant run.
_GLOBALS_REGISTERED = "family_chat_globals_registered"


def _options(entry: ConfigEntry) -> dict[str, Any]:
    return {
        CONF_EXCLUDED_USERS: entry.options.get(CONF_EXCLUDED_USERS, []),
        CONF_NOTIFY_SCRIPT: entry.options.get(CONF_NOTIFY_SCRIPT, DEFAULT_NOTIFY_SCRIPT),
        CONF_RETENTION_DAYS: entry.options.get(CONF_RETENTION_DAYS, DEFAULT_RETENTION_DAYS),
        CONF_MAX_UPLOAD_MB: entry.options.get(CONF_MAX_UPLOAD_MB, DEFAULT_MAX_UPLOAD_MB),
        CONF_SYSTEM_NAME: entry.options.get(CONF_SYSTEM_NAME, DEFAULT_SYSTEM_NAME),
        CONF_CLEAR_ON_READ: entry.options.get(CONF_CLEAR_ON_READ, DEFAULT_CLEAR_ON_READ),
        CONF_DISMISS_AFTER_REPLY: entry.options.get(CONF_DISMISS_AFTER_REPLY, DEFAULT_DISMISS_AFTER_REPLY),
        CONF_SHARE_LOCATION: entry.options.get(CONF_SHARE_LOCATION, DEFAULT_SHARE_LOCATION),
        CONF_KEEP_EXIF: entry.options.get(CONF_KEEP_EXIF, DEFAULT_KEEP_EXIF),
        CONF_URGENT_SENDERS: entry.options.get(CONF_URGENT_SENDERS, []),
        CONF_GAMES: enabled_games(entry.options.get(CONF_GAMES), entry.options.get(CONF_GAMES_OFFERED)),
        CONF_TODO_LISTS: entry.options.get(CONF_TODO_LISTS, []),
        CONF_LIST_NOTIFY: entry.options.get(CONF_LIST_NOTIFY, DEFAULT_LIST_NOTIFY),
        CONF_GREETINGS: entry.options.get(CONF_GREETINGS, DEFAULT_GREETINGS),
        CONF_SHOW_IN_SIDEBAR: entry.options.get(CONF_SHOW_IN_SIDEBAR, DEFAULT_SHOW_IN_SIDEBAR),
    }


def _frontend_version() -> str:
    manifest = json.loads((Path(__file__).parent / "manifest.json").read_text())
    return str(manifest.get("version", "0"))


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Family Chat from a config entry."""
    options = _options(entry)
    data_dir = Path(hass.config.path(DATA_DIR))
    store = ChatStore(str(data_dir / DB_FILENAME))
    media = MediaStore(data_dir / MEDIA_DIR)

    def _prepare() -> bytes:
        data_dir.mkdir(parents=True, exist_ok=True)
        data_dir.chmod(0o700)
        media.ensure()
        media.cleanup_partials()
        store.open()
        return LinkSigner.load_or_create_secret(data_dir / "link.key")

    try:
        secret = await hass.async_add_executor_job(_prepare)
    except OSError as err:
        _LOGGER.error("Cannot open Family Chat storage in %s: %s", data_dir, err)
        return False

    signer = LinkSigner(secret)
    manager = ChatManager(
        hass,
        store,
        excluded_users=options[CONF_EXCLUDED_USERS],
        system_name=options[CONF_SYSTEM_NAME],
        media=media,
        share_location=options[CONF_SHARE_LOCATION],
        keep_exif=options[CONF_KEEP_EXIF],
        urgent_senders=options[CONF_URGENT_SENDERS],
    )
    notifier = Notifier(
        hass,
        manager,
        signer,
        options[CONF_NOTIFY_SCRIPT],
        options[CONF_CLEAR_ON_READ],
        options[CONF_DISMISS_AFTER_REPLY],
    )
    hass.data[DOMAIN] = FamilyChatData(
        manager=manager,
        media=media,
        signer=signer,
        notifier=notifier,
        polls=PollService(manager, notifier),
        max_upload_bytes=int(options[CONF_MAX_UPLOAD_MB]) * 1024 * 1024,
        options=options,
    )

    await manager.async_start()
    notifier.async_start()
    hass.data[DOMAIN].polls.async_start()
    if options[CONF_GAMES]:
        await _async_setup_games(hass, hass.data[DOMAIN], options[CONF_GAMES])
    if options[CONF_TODO_LISTS]:
        await _async_setup_lists(hass, hass.data[DOMAIN], options)
    if options[CONF_GREETINGS]:
        greetings = GreetingService(hass, manager)
        greetings.async_start()
        entry.async_on_unload(greetings.async_stop)

    if not hass.data.get(_GLOBALS_REGISTERED):
        hass.data[_GLOBALS_REGISTERED] = True
        async_register_views(hass)
        async_register_commands(hass)
        async_register_poll_commands(hass)
        await hass.http.async_register_static_paths(
            [StaticPathConfig(STATIC_URL, str(Path(__file__).parent / "frontend"), False)]
        )
        # Lovelace card that opens the panel, so a dashboard holding it can be
        # a user's default screen (HA only offers dashboards there).
        version = await hass.async_add_executor_job(_frontend_version)
        frontend.add_extra_js_url(hass, f"{STATIC_URL}/{LAUNCHER_FILENAME}?v={version}")
    await _async_register_panel(hass, options[CONF_SHOW_IN_SIDEBAR])
    _register_services(hass)

    async def _purge(_now: Any = None) -> None:
        removed = await manager.async_purge(int(options[CONF_RETENTION_DAYS]))
        if removed:
            await hass.async_add_executor_job(media.delete, removed)
            _LOGGER.debug("Removed %d expired attachments", len(removed))

    entry.async_on_unload(async_track_time_interval(hass, _purge, timedelta(hours=6)))
    entry.async_create_background_task(hass, _purge(), "family_chat_purge")
    entry.async_on_unload(entry.add_update_listener(_async_reload))

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def _async_setup_lists(hass: HomeAssistant, data: FamilyChatData, options: dict[str, Any]) -> None:
    """Load shared lists. Nothing of them is imported when no list is chosen."""
    lists = await hass.async_add_import_executor_job(importlib.import_module, f"{__package__}.lists")
    data.lists = lists.ListService(
        hass, data.manager, data.notifier, options[CONF_TODO_LISTS], options[CONF_LIST_NOTIFY]
    )
    await data.lists.async_setup()
    lists.async_register_list_commands(hass)


async def _async_setup_games(hass: HomeAssistant, data: FamilyChatData, game_ids: list[str]) -> None:
    """Load the enabled games. Nothing of the games is imported when they are off."""

    def _load() -> tuple[Any, Any, dict[str, Any], dict[str, Any]]:
        service = importlib.import_module(f"{__package__}.games.service")
        commands = importlib.import_module(f"{__package__}.games.websocket")
        games = importlib.import_module(f"{__package__}.games")
        bots = importlib.import_module(f"{__package__}.games.bots")
        return service, commands, games.load_rules(game_ids), bots.load_bots(game_ids)

    service, commands, rules, bots = await hass.async_add_import_executor_job(_load)
    data.games = service.GameService(hass, data.manager, data.notifier, rules, bots)
    await data.games.async_setup()
    commands.async_register_game_commands(hass)


async def _async_register_panel(hass: HomeAssistant, show_in_sidebar: bool) -> None:
    """Register the chat panel.

    Without a sidebar title Home Assistant leaves the panel out of the sidebar,
    but it still opens at /family-chat, from the launcher card and from
    notifications. Changing the option reloads the entry, which registers the
    panel again.
    """
    if PANEL_URL_PATH in hass.data.get(frontend.DATA_PANELS, {}):
        return
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_ELEMENT,
        sidebar_title=NAME if show_in_sidebar else None,
        sidebar_icon=PANEL_ICON if show_in_sidebar else None,
        module_url=f"{STATIC_URL}/{PANEL_FILENAME}?v={await hass.async_add_executor_job(_frontend_version)}",
        embed_iframe=False,
        require_admin=False,
    )


def _register_services(hass: HomeAssistant) -> None:
    if not hass.services.has_service(DOMAIN, SERVICE_NUDGE):
        _register_nudge_service(hass)
    if hass.services.has_service(DOMAIN, SERVICE_SEND_MESSAGE):
        return

    async def send_message(call: ServiceCall) -> ServiceResponse:
        """Send a message from an automation or script.

        When called by a chat participant from the UI the message is sent as
        that person; otherwise it comes from the virtual "Home" sender.
        """
        data: FamilyChatData | None = hass.data.get(DOMAIN)
        if data is None:
            raise HomeAssistantError("Family Chat is not loaded")
        manager = data.manager
        caller = call.context.user_id
        as_user = caller if caller and manager.is_participant(caller) else None
        text = (call.data.get("message") or "").strip()
        delivery = call.data.get("delivery", DELIVERY_NORMAL)
        images = await _service_images(
            hass,
            data,
            call.data.get("image", []),
            call.data.get("camera", []) + call.data.get("entity", []),
        )
        if not text and not images:
            raise ServiceValidationError("Give a message, an image or a camera")
        targets: list[str] = []
        if conversation_id := call.data.get("conversation_id"):
            targets = [conversation_id]
        else:
            recipients = call.data.get("to") or ["wall"]
            for recipient in recipients:
                if recipient in ("wall", "family", "all"):
                    targets.append(WALL_CONVERSATION_ID)
                    continue
                user_id = _resolve_user(manager, recipient)
                if user_id is None:
                    raise ServiceValidationError(f"Unknown recipient: {recipient}")
                if as_user and as_user != user_id:
                    conversation = await manager.async_open_direct(as_user, user_id)
                    targets.append(conversation["id"])
                else:
                    targets.append(await manager.async_system_conversation(user_id))
        sent = []
        try:
            for target in dict.fromkeys(targets):
                # Attachments belong to one conversation, so each target gets its own copy.
                attachment_ids = [
                    await manager.async_add_image(target, as_user or SYSTEM_SENDER_ID, *image)
                    for image in images
                ]
                if as_user:
                    message = await manager.async_send_message(
                        as_user, target, text, attachment_ids=attachment_ids, delivery=delivery
                    )
                else:
                    message = await manager.async_send_system_message(
                        target, text, attachment_ids=attachment_ids, delivery=delivery
                    )
                sent.append({"conversation_id": target, "message_id": message["id"]})
        except ChatError as err:
            raise ServiceValidationError(str(err)) from err
        return {"messages": sent}

    hass.services.async_register(
        DOMAIN,
        SERVICE_SEND_MESSAGE,
        send_message,
        schema=SEND_MESSAGE_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )


type ServiceImage = tuple[bytes, str, str, int | None, int | None]


async def _service_images(
    hass: HomeAssistant, data: FamilyChatData, paths: list[str], entities: list[str]
) -> list[ServiceImage]:
    """Load the images of a send_message call: files first, then entity pictures.

    Returns (content, mime, filename, width, height) for each image.
    """
    if len(paths) + len(entities) > MAX_SERVICE_IMAGES:
        raise ServiceValidationError(f"At most {MAX_SERVICE_IMAGES} images per message")
    images: list[ServiceImage] = []
    for path in paths:
        content = await hass.async_add_executor_job(_read_image_file, hass, path, data.max_upload_bytes)
        name = clean_filename(os.path.basename(path))
        images.append(_checked_image(content, name, path, data.max_upload_bytes))
    stamp = dt_util.now().strftime("%Y%m%d_%H%M%S")
    for entity_id in entities:
        content = await _entity_picture(hass, entity_id)
        name = f"{entity_id.split('.', 1)[1]}_{stamp}.jpg"
        images.append(_checked_image(content, name, entity_id, data.max_upload_bytes))
    return images


async def _entity_picture(hass: HomeAssistant, entity_id: str) -> bytes:
    """Return the current picture of a camera, image or media player entity.

    The picture is taken straight from the entity, the same way its proxy URL
    (entity_picture) serves it. A camera gives a fresh snapshot, a media
    player its album art.
    """
    domain = entity_id.split(".", 1)[0]
    try:
        # Components are imported only when used.
        if domain == "camera":
            from homeassistant.components import camera

            return (await camera.async_get_image(hass, entity_id)).content
        if domain == "image":
            from homeassistant.components import image

            return (await image.async_get_image(hass, entity_id)).content
        from homeassistant.components.media_player import DATA_COMPONENT

        component = hass.data.get(DATA_COMPONENT)
        player = component.get_entity(entity_id) if component is not None else None
        if player is None:
            raise HomeAssistantError("entity not found")
        content, _ = await player.async_get_media_image()
        if not content:
            raise HomeAssistantError("nothing is playing with a picture")
        return content
    except HomeAssistantError as err:
        raise HomeAssistantError(f"Could not get a picture from {entity_id}: {err}") from err


def _read_image_file(hass: HomeAssistant, path: str, limit: int) -> bytes:
    """Read an image file that Home Assistant is allowed to access (blocking)."""
    if not hass.config.is_allowed_path(path):
        raise ServiceValidationError(
            f"Cannot read {path}: add its folder to allowlist_external_dirs in configuration.yaml"
        )
    try:
        if os.path.getsize(path) > limit:
            raise ServiceValidationError(f"{path} is larger than the upload limit")
        with open(path, "rb") as handle:
            return handle.read()
    except OSError as err:
        raise ServiceValidationError(f"Cannot read {path}: {err.strerror}") from err


def _checked_image(content: bytes, filename: str, source: str, limit: int) -> ServiceImage:
    """Check that the bytes are a supported image and return its metadata."""
    if not content:
        raise ServiceValidationError(f"{source} gave an empty image")
    if len(content) > limit:
        raise ServiceValidationError(f"{source} is larger than the upload limit")
    info = sniff_image(content)
    if info is None:
        raise ServiceValidationError(f"{source} is not a JPEG, PNG, WebP or GIF image")
    mime, width, height = info
    stem, ext = os.path.splitext(filename)
    wanted = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif"}[mime]
    if ext.lower() not in (wanted, ".jpeg" if wanted == ".jpg" else wanted):
        filename = f"{stem or 'image'}{wanted}"
    return content, mime, filename, width, height


def _register_nudge_service(hass: HomeAssistant) -> None:
    async def nudge(call: ServiceCall) -> ServiceResponse:
        """Nudge people from an automation or script.

        Called by a chat participant the nudge comes from that person in
        their direct chat (with the usual one-per-minute limit); otherwise it
        comes from the virtual "Home" sender, without a limit.
        """
        data: FamilyChatData | None = hass.data.get(DOMAIN)
        if data is None:
            raise HomeAssistantError("Family Chat is not loaded")
        manager = data.manager
        caller = call.context.user_id
        as_user = caller if caller and manager.is_participant(caller) else None
        user_ids = []
        for recipient in call.data["to"]:
            user_id = _resolve_user(manager, recipient)
            if user_id is None:
                raise ServiceValidationError(f"Unknown recipient: {recipient}")
            user_ids.append(user_id)
        sent = []
        try:
            for user_id in dict.fromkeys(user_ids):
                if as_user and as_user != user_id:
                    conversation = await manager.async_open_direct(as_user, user_id)
                    message = await manager.async_nudge(as_user, conversation["id"], user_id)
                else:
                    message = await manager.async_system_nudge(user_id)
                sent.append({"conversation_id": message["conversation_id"], "message_id": message["id"]})
        except ChatError as err:
            raise ServiceValidationError(str(err)) from err
        return {"messages": sent}

    hass.services.async_register(
        DOMAIN, SERVICE_NUDGE, nudge, schema=NUDGE_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )


def _resolve_user(manager: ChatManager, recipient: str) -> str | None:
    """Accept a person entity id, a user id or a display name."""
    recipient = recipient.strip()
    for participant in manager.participants.values():
        if (
            recipient
            in (
                participant.person_entity_id,
                participant.user_id,
            )
            or recipient.casefold() == participant.name.casefold()
        ):
            return participant.user_id
    return None


async def _async_reload(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry. Data on disk is kept."""
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if not unloaded:
        return False
    data: FamilyChatData | None = hass.data.pop(DOMAIN, None)
    if data is not None:
        if data.games is not None:
            data.games.async_stop()
        data.polls.async_stop()
        data.notifier.async_stop()
        data.manager.async_stop()
        await hass.async_add_executor_job(data.manager.store.close)
    frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
    hass.services.async_remove(DOMAIN, SERVICE_SEND_MESSAGE)
    hass.services.async_remove(DOMAIN, SERVICE_NUDGE)
    return True
