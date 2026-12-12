"""Persistent history of observed live ranking tracks."""

from datetime import datetime, timezone

PAGE_SIZE = 25


def track_from_live(live):
    year, rank = live.get("list_year"), live.get("position")
    if (live.get("phase") != "live" or live.get("mode") != "live"
            or any(live.get(flag) is not True for flag in
                   ("ranking_active", "connected", "matched", "playing_music"))
            or live.get("year") != year or type(year) is not int
            or type(rank) is not int or not 1 <= rank <= 2000
            or any(not isinstance(live.get(k), str) or not live[k].strip()
                   for k in ("artist", "title"))):
        return None
    return {"year": year, "position": rank, "artist": live["artist"], "title": live["title"]}


def migrate(state):
    """Keep the three previously recorded tracks without inventing timestamps."""
    if not isinstance(state, dict):
        return {"current": None, "tracks": [], "timeline": []}
    if "timeline" in state:
        return state
    current = state.get("current")
    old = [current] + state.get("tracks", []) if current else []
    return {**state, "timeline": [{**t, "observed_at": None} for t in old]}


def advance(state, live, observed_at=None):
    """Return a new snapshot; never infer unobserved tracks."""
    state = migrate(state)
    current = state.get("current")
    tracks = state.get("tracks", [])
    track = track_from_live(live)
    if track is None:
        return state
    new_edition = not current or track["year"] > current["year"]
    if not new_edition and (track["year"] != current["year"]
                            or track["position"] >= current["position"]):
        return state
    observed = {**track, "observed_at": observed_at or datetime.now(timezone.utc).isoformat()}
    cover = live.get("cover_url")
    if isinstance(cover, str) and cover.startswith("https://") and len(cover) <= 2048:
        observed["cover_url"] = cover
    return {
        "current": track,
        "tracks": [] if new_edition else [current] + [
            t for t in tracks if t["year"] == current["year"]
            and t["position"] != current["position"]][:2],
        "timeline": [observed] + ([] if new_edition else state["timeline"][:1999]),
    }


class RecentHistory:
    def __init__(self, store):
        self.store = store
        self.state = migrate(None)

    async def load(self):
        self.state = migrate(await self.store.async_load())

    async def update(self, live):
        updated = advance(self.state, live)
        if updated != self.state:
            await self.store.async_save(updated)
            self.state = updated
        return self.state.get("tracks", [])

    def page(self, offset=0):
        timeline = self.state["timeline"]
        current = self.state.get("current") or {}
        offset = max(0, min(offset, ((len(timeline) - 1) // PAGE_SIZE) * PAGE_SIZE)) if timeline else 0
        return {
            "year": current.get("year"),
            "count": len(timeline),
            "offset": offset,
            "page_size": PAGE_SIZE,
            "tracks": timeline[offset:offset + PAGE_SIZE],
        }
