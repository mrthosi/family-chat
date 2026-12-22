"""Holiday greetings: a card on the family wall that comes with fireworks.

The card is posted by the virtual "Home" sender when the day of a greeting
begins. It carries its text in every language, so each client shows its own;
the client plays the animation when the card arrives, or the first time the
chat is opened afterwards.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util

from .manager import ChatManager


@dataclass(frozen=True, slots=True)
class Greeting:
    """A greeting for one day of the year."""

    id: str
    month: int
    day: int
    # language -> {"title", "body"}; English is the fallback.
    texts: dict[str, dict[str, str]]


GREETINGS: tuple[Greeting, ...] = (
    Greeting(
        id="new_year",
        month=1,
        day=1,
        texts={
            "en": {
                "title": "Happy New Year, family!",
                "body": (
                    "May the new year bring us lots of laughter, good health, plenty of time together"
                    " and at least one quiz win! ❤️"
                ),
            },
            "hu": {
                "title": "Boldog új évet, család!",
                "body": (
                    "Legyen az új évben sok közös nevetés, jó egészség, rengeteg együtt töltött idő"
                    " és legalább egy megnyert kvíz! ❤️"
                ),
            },
        },
    ),
)


def greeting_data(greeting: Greeting, year: int) -> dict[str, Any]:
    """Return what the client needs to show a greeting."""
    return {"id": greeting.id, "year": year, "texts": greeting.texts}


def next_greeting(now: datetime) -> dict[str, Any]:
    """Return the greeting that comes next (today's included), for a preview."""

    def _date(greeting: Greeting) -> tuple[int, int, int]:
        passed = (greeting.month, greeting.day) < (now.month, now.day)
        return now.year + passed, greeting.month, greeting.day

    greeting = min(GREETINGS, key=_date)
    return greeting_data(greeting, _date(greeting)[0])


class GreetingService:
    """Posts the greeting of the day right after midnight."""

    def __init__(self, hass: HomeAssistant, manager: ChatManager) -> None:
        """Initialise the service."""
        self.hass = hass
        self.manager = manager
        self._unsubs: list[Callable[[], None]] = []
        # Greetings handled in this run, as (id, year).
        self._handled: set[tuple[str, int]] = set()

    @callback
    def async_start(self) -> None:
        """Wait for midnight, and catch up if Home Assistant was starting then."""

        async def _started(_hass: HomeAssistant) -> None:
            await self.async_post_due(dt_util.now())

        self._unsubs = [
            async_track_time_change(self.hass, self.async_post_due, hour=0, minute=0, second=0),
            async_at_started(self.hass, _started),
        ]

    @callback
    def async_stop(self) -> None:
        """Stop waiting."""
        for unsub in self._unsubs:
            unsub()
        self._unsubs = []

    async def async_post_due(self, now: datetime) -> None:
        """Post today's greeting once; only in the first hour of the day."""
        if now.hour != 0:
            return
        for greeting in GREETINGS:
            key = (greeting.id, now.year)
            if (now.month, now.day) != (greeting.month, greeting.day) or key in self._handled:
                continue
            # Marked before the first await: midnight and startup may coincide.
            self._handled.add(key)
            data = greeting_data(greeting, now.year)
            await self.manager.async_post_greeting(data, dt_util.start_of_local_day(now).timestamp())
