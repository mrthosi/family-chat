"""Runtime data shared by the Family Chat modules."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Any

from homeassistant.core import HomeAssistant

from .const import DOMAIN

if TYPE_CHECKING:
    from .manager import ChatManager
    from .media import LinkSigner, MediaStore
    from .notify import Notifier
    from .polls import PollService


@dataclass(slots=True)
class FamilyChatData:
    """Objects created at setup and used by views, commands and services."""

    manager: ChatManager
    media: MediaStore
    signer: LinkSigner
    notifier: Notifier
    polls: PollService
    max_upload_bytes: int
    options: dict[str, Any] = field(default_factory=dict)
    # games.service.GameService when games are enabled, otherwise None.
    games: Any = None
    # lists.ListService when shared lists are chosen, otherwise None.
    lists: Any = None


def get_data(hass: HomeAssistant) -> FamilyChatData | None:
    """Return the runtime data, or None if the integration is not loaded."""
    return hass.data.get(DOMAIN)
