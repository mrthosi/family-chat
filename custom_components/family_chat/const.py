"""Constants for the Family Chat integration."""

from __future__ import annotations

from typing import Final

DOMAIN: Final = "family_chat"
NAME: Final = "Family Chat"

# Storage locations, relative to the Home Assistant config directory.
DATA_DIR: Final = "family_chat"
DB_FILENAME: Final = "chat.db"
MEDIA_DIR: Final = "media"

# Frontend
PANEL_URL_PATH: Final = "family-chat"
PANEL_ELEMENT: Final = "family-chat-panel"
PANEL_ICON: Final = "mdi:forum"
STATIC_URL: Final = "/family_chat_static"
PANEL_FILENAME: Final = "family-chat-panel.js"
LAUNCHER_FILENAME: Final = "family-chat-launcher.js"

# HTTP endpoints
URL_UPLOAD: Final = "/api/family_chat/upload"
URL_MEDIA: Final = "/api/family_chat/media/{attachment_id}"
URL_MEDIA_THUMB: Final = "/api/family_chat/media/{attachment_id}/thumb"
# The file name is the last path segment so every downloader (also the Android
# app, which may ignore Content-Disposition) saves it under its own name.
URL_MEDIA_DOWNLOAD: Final = "/api/family_chat/media/{attachment_id}/download/{filename}"
URL_PUSH_IMAGE: Final = "/api/family_chat/push/{attachment_id}/{expires}/{signature}"

# Conversation kinds
KIND_DIRECT: Final = "direct"
KIND_GROUP: Final = "group"
KIND_WALL: Final = "wall"
KIND_SYSTEM: Final = "system"
# A user's private chat with the computer, where games are played alone.
KIND_BOT: Final = "bot"

WALL_CONVERSATION_ID: Final = "wall"

# Virtual sender used for messages sent by automations.
SYSTEM_SENDER_ID: Final = "system"
# Virtual user id of the computer player (games only).
BOT_USER_ID: Final = "bot"
BOT_NAME: Final = "Computer"

# Options
CONF_EXCLUDED_USERS: Final = "excluded_users"
CONF_NOTIFY_SCRIPT: Final = "notify_script"
CONF_RETENTION_DAYS: Final = "retention_days"
CONF_MAX_UPLOAD_MB: Final = "max_upload_mb"
CONF_SYSTEM_NAME: Final = "system_name"
CONF_CLEAR_ON_READ: Final = "clear_on_read"
CONF_DISMISS_AFTER_REPLY: Final = "dismiss_after_reply"
CONF_SHARE_LOCATION: Final = "share_location"
CONF_KEEP_EXIF: Final = "keep_exif"
CONF_URGENT_SENDERS: Final = "urgent_senders"
# Enabled games (ids); an empty list turns games off completely.
CONF_GAMES: Final = "games"
# The games the options form offered when it was saved (to switch on new ones).
CONF_GAMES_OFFERED: Final = "games_offered"
# Home Assistant to-do lists (todo.* entities) shown as shared list chats;
# an empty list turns the feature off.
CONF_TODO_LISTS: Final = "todo_lists"
# Send a silent notification to the others when someone adds to a list.
CONF_LIST_NOTIFY: Final = "list_notify"
CONF_SHOW_IN_SIDEBAR: Final = "show_in_sidebar"
DEFAULT_SHOW_IN_SIDEBAR: Final = True
# Post a greeting with fireworks on the family wall when a new year begins.
CONF_GREETINGS: Final = "greetings"
DEFAULT_GREETINGS: Final = True

DEFAULT_NOTIFY_SCRIPT: Final = "script.announce"
DEFAULT_RETENTION_DAYS: Final = 365
DEFAULT_MAX_UPLOAD_MB: Final = 100
DEFAULT_SYSTEM_NAME: Final = "Home"
DEFAULT_CLEAR_ON_READ: Final = False
DEFAULT_DISMISS_AFTER_REPLY: Final = False
DEFAULT_SHARE_LOCATION: Final = True
# Photo metadata (EXIF: camera, time, GPS) is removed unless kept on purpose.
DEFAULT_KEEP_EXIF: Final = False
DEFAULT_LIST_NOTIFY: Final = False

# How a message is announced to its recipients.
DELIVERY_NORMAL: Final = "normal"
DELIVERY_SILENT: Final = "silent"  # no sound or vibration
DELIVERY_URGENT: Final = "urgent"  # breaks through mute and do-not-disturb
DELIVERIES: Final = (DELIVERY_NORMAL, DELIVERY_SILENT, DELIVERY_URGENT)
# One urgent message per sender and conversation in this many seconds.
URGENT_COOLDOWN_SECONDS: Final = 300

# Nudges: a vibration that asks one person for attention, without text.
# One nudge per sender and recipient in this many seconds (automations: no limit).
NUDGE_COOLDOWN_SECONDS: Final = 60
# Notification type passed to the notification script; it becomes the Android
# notification channel, whose vibration is fixed when the channel is created.
NUDGE_NOTIFICATION_TYPE: Final = "nudge"
# Android vibrationPattern: pause, buzz, pause, buzz... in milliseconds.
NUDGE_VIBRATION: Final = "0, 500, 200, 500, 200, 500"

# Shared lists: longest item text, most items added at once.
MAX_LIST_ITEM_LENGTH: Final = 255
MAX_LIST_ITEMS_PER_ADD: Final = 50

# Polls. "food" and "rate" grade every option (they differ in wording only),
# "single" and "multi" pick one or several options.
POLL_MODES_RATED: Final = ("food", "rate")
POLL_MODES: Final = (*POLL_MODES_RATED, "single", "multi")
POLL_RATINGS: Final = ("good", "ok", "no")
# The vote stored for a picked option of a "single" or "multi" poll.
POLL_PICK: Final = "yes"
MAX_POLL_TITLE_LENGTH: Final = 200
MAX_POLL_OPTION_LENGTH: Final = 100
MAX_POLL_OPTIONS: Final = 30
# A poll with a deadline reminds by itself once: a quarter of its length before
# the end, within these limits (seconds). Shorter polls than twice the minimum do not.
POLL_AUTO_REMIND_MIN_SECONDS: Final = 15 * 60
POLL_AUTO_REMIND_MAX_SECONDS: Final = 3 * 3600
MAX_POLL_DURATION_SECONDS: Final = 90 * 24 * 3600
# Most options named in the notification about the result.
MAX_POLL_RESULT_OPTIONS: Final = 5
# One manual reminder per poll in this many seconds.
POLL_REMIND_COOLDOWN_SECONDS: Final = 600

# People who open the chat this long after a greeting still get its animation.
GREETING_TTL_SECONDS: Final = 7 * 24 * 3600

# Limits
MAX_TEXT_LENGTH: Final = 8000
MAX_SEARCH_LENGTH: Final = 200
MAX_SEARCH_RESULTS: Final = 200
MAX_GROUP_NAME_LENGTH: Final = 64
MAX_ATTACHMENTS_PER_MESSAGE: Final = 10
MAX_PAGE_SIZE: Final = 100
DEFAULT_PAGE_SIZE: Final = 40
MAX_REACTION_LENGTH: Final = 16
# Own messages can be edited for this long after sending.
MAX_QUICK_MESSAGES: Final = 30
MAX_QUICK_MESSAGE_LENGTH: Final = 200
EDIT_WINDOW_SECONDS: Final = 15 * 60

# Themes: the built-in ones, and those people make themselves. A user's theme
# preference holds a built-in name or "custom:<theme id>".
BUILTIN_THEMES: Final = ("classic", "green", "midnight")
CUSTOM_THEME_PREFIX: Final = "custom:"
THEME_PATTERNS: Final = ("none", "dots", "glow")
MAX_THEME_RADIUS: Final = 24
MAX_THEMES_PER_USER: Final = 20
MAX_THEME_NAME_LENGTH: Final = 40

# Notification behaviour
NOTIFICATION_ACTION_REPLY: Final = "FAMILY_CHAT_REPLY_"
NOTIFICATION_ACTION_READ: Final = "FAMILY_CHAT_READ_"
NOTIFICATION_ACTION_SHARE: Final = "FAMILY_CHAT_SHARE_"
# "Here I am" on a nudge: FAMILY_CHAT_NUDGE_OK_<conversation id>_<message id>
NOTIFICATION_ACTION_NUDGE_ACK: Final = "FAMILY_CHAT_NUDGE_OK_"
# Fired by the companion apps when something is shared to Home Assistant.
EVENT_MOBILE_APP_SHARE: Final = "mobile_app.share"
# Shared content waits this long for the user to pick a conversation.
SHARE_TTL_SECONDS: Final = 3600
MAX_PENDING_SHARES: Final = 10
NOTIFICATION_TAG_PREFIX: Final = "family_chat_"
# Repeated notifications for the same conversation within this window are
# delivered silently (alert_once) to avoid buzzing the phone for every message
# of a burst.
NOTIFICATION_BURST_SECONDS: Final = 60
PUSH_IMAGE_TTL_SECONDS: Final = 7 * 24 * 3600
MEDIA_URL_TTL_SECONDS: Final = 24 * 3600

# Events fired on the Home Assistant bus
EVENT_MESSAGE_RECEIVED: Final = "family_chat_message_received"
EVENT_REACTION: Final = "family_chat_reaction"
EVENT_READ: Final = "family_chat_read"

# Dispatcher signal: unread counters changed
SIGNAL_UNREAD_CHANGED: Final = "family_chat_unread_changed"

SERVICE_SEND_MESSAGE: Final = "send_message"
SERVICE_NUDGE: Final = "nudge"
