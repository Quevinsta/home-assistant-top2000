"""Small, independent cache for the daily historical chart selection."""
import asyncio
from datetime import date, datetime
from time import monotonic
from zoneinfo import ZoneInfo
from aiohttp import ClientError
from .api import lees_api


def daily_rank(day):
    return 1 + (((day - date(1970, 1, 1)).days * 137 + 821) % 2000)


class DailyTrackCache:
    def __init__(self):
        self.key = None
        self.snapshot = None
        self.retry_at = 0

    async def get(self, session, url, year, phase):
        # Do not expose a daily historical rank while the chart is on air.
        if phase not in ("countdown", "finished") or type(year) is not int or not 1999 <= year <= 2100:
            return None
        day = datetime.now(ZoneInfo("Europe/Amsterdam")).date()
        key = (day, year)
        if key != self.key:
            self.key, self.snapshot, self.retry_at = key, None, 0
        if self.snapshot is not None or monotonic() < self.retry_at:
            return self.snapshot
        self.retry_at = monotonic() + 300
        rank = daily_rank(day)
        try:
            result = await lees_api(session, url, "ranking", timeout=3, params={"q": "#" + str(rank), "offset": 0})
            if result.get("year") != year:
                return None
            row = next((t for t in result["tracks"] if t["position"] == rank), None)
            if row and row["artist"].strip() and row["title"].strip():
                self.snapshot = {"date": day.isoformat(), "year": year, "position": rank,
                                 "artist": row["artist"], "title": row["title"]}
        except (ClientError, asyncio.TimeoutError, ValueError, TypeError):
            pass
        return self.snapshot
