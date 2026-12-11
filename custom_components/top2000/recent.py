"""Persistent history of observed, completed live ranking tracks."""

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


def advance(state, live):
    """Return a new snapshot; never infer unobserved tracks."""
    if not isinstance(state, dict):
        state = {"current": None, "tracks": []}
    current = state.get("current")
    tracks = state.get("tracks", [])
    track = track_from_live(live)
    if track is None:
        return state
    if not current or track["year"] > current["year"]:
        return {"current": track, "tracks": []}
    if track["year"] != current["year"] or track["position"] >= current["position"]:
        return state
    return {"current": track, "tracks": [current] + [
        t for t in tracks if t["year"] == current["year"]
        and t["position"] != current["position"]][:2]}


class RecentHistory:
    def __init__(self, store):
        self.store = store
        self.state = {"current": None, "tracks": []}

    async def load(self):
        saved = await self.store.async_load()
        if isinstance(saved, dict):
            self.state = saved

    async def update(self, live):
        updated = advance(self.state, live)
        if updated != self.state:
            await self.store.async_save(updated)
            self.state = updated
        return self.state.get("tracks", [])
