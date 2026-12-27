"""Persistent history of observed live ranking tracks."""

from datetime import datetime, timezone

PAGE_SIZE = 25


def movement_fields(track):
    """Retain only a validated comparison for this observed edition."""
    previous = track.get("previous_position")
    if type(previous) is int and 1 <= previous <= 2000:
        return {"previous_position": previous, "position_change": previous - track["position"]}
    if track.get("new_since_previous") is True:
        return {"new_since_previous": True}
    return {}


def track_from_live(live):
    year, rank = live.get("list_year"), live.get("position")
    if (live.get("phase") != "live" or live.get("mode") != "live"
            or any(live.get(flag) is not True for flag in
                   ("ranking_active", "connected", "matched", "playing_music"))
            or (live.get("playlist_delayed") is True and live.get("match_method") == "fuzzy")
            or live.get("year") != year or type(year) is not int
            or type(rank) is not int or not 1 <= rank <= 2000
            or any(not isinstance(live.get(k), str) or not live[k].strip()
                   for k in ("artist", "title"))):
        return None
    return {"year": year, "position": rank, "artist": live["artist"], "title": live["title"], **movement_fields(live)}


def upcoming_from_live(live, rank):
    rows = live.get("next_tracks_extended", live.get("next_tracks", []))
    return [t for t in rows if isinstance(t, dict)
            and type(t.get("position")) is int and 1 <= t["position"] < rank
            and all(isinstance(t.get(k), str) and t[k].strip() for k in ("artist", "title"))][:50] if isinstance(rows, list) else []


def preceding_from_live(live, rank):
    """Validate official rows on the completed side of the cursor."""
    rows = live.get("preceding_rankings", [])
    if not isinstance(rows, list):
        return []
    valid = {}
    for row in rows[:50]:
        if (isinstance(row, dict) and type(row.get("position")) is int
                and rank < row["position"] <= min(2000, rank + 50)
                and all(isinstance(row.get(k), str) and row[k].strip()
                        for k in ("artist", "title"))):
            valid[row["position"]] = {k: row[k] for k in ("position", "artist", "title")} | movement_fields(row)
    return list(valid.values())


def same_live_edition(live, current):
    return bool(current and live.get("phase") == "live" and live.get("mode") == "live"
                and live.get("ranking_active") is True
                and live.get("year") == live.get("list_year") == current["year"])


def migrate(state):
    """Keep the three previously recorded tracks without inventing timestamps."""
    def valid(t):
        return (isinstance(t, dict) and type(t.get("year")) is int
                and type(t.get("position")) is int and 1 <= t["position"] <= 2000
                and all(isinstance(t.get(k), str) and t[k].strip()
                        for k in ("artist", "title")))

    def valid_rows(rows, limit):
        return [t for t in rows if valid(t)][:limit] if isinstance(rows, list) else []

    state = state if isinstance(state, dict) else {}
    current = state.get("current")
    if not valid(current):
        return {"current": None, "tracks": [], "timeline": []}
    tracks = valid_rows(state.get("tracks"), 3)
    timeline = (valid_rows(state["timeline"], 2000) if "timeline" in state
                else [{**t, "observed_at": None} for t in [current] + tracks])
    return {"current": current, "tracks": tracks, "timeline": timeline,
            "upcoming": upcoming_from_live({"next_tracks": state.get("upcoming", [])}, current["position"]),
            "intermission": state.get("intermission") is True,
            "preceding": preceding_from_live({"preceding_rankings": state.get("preceding", [])}, current["position"])}


def advance(state, live, observed_at=None):
    """Record observations and keep official preceding rows separately."""
    state = migrate(state)
    current = state.get("current")
    tracks = state.get("tracks", [])
    track = track_from_live(live)
    if track is None:
        # Only an explicitly identified non-music segment ends the observed track.
        # Unknown metadata and disconnected streams cannot prove completion.
        if (same_live_edition(live, current) and live.get("connected") is True
                and live.get("playing_music") is False
                and live.get("metadata_status") in {"program", "news", "advertisement"}
                and not (live.get("playlist_delayed") is True and live.get("metadata_status") == "program")):
            return {**state, "intermission": True}
        return state
    if current and (track["year"], track["position"]) == (current["year"], current["position"]):
        upcoming = upcoming_from_live(live, track["position"])
        return {**state, "intermission": False, "upcoming": upcoming or state.get("upcoming", []),
                "preceding": preceding_from_live(live, track["position"]) or state.get("preceding", [])}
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
        "upcoming": upcoming_from_live(live, track["position"]),
        "preceding": preceding_from_live(live, track["position"]),
        "intermission": False,
        "tracks": [] if new_edition else [current] + [
            t for t in tracks if t["year"] == current["year"]
            and t["position"] != current["position"]][:2],
        "timeline": [observed] + ([] if new_edition else state["timeline"][:1999]),
    }


def listening_summary(state, lists, year, *, favorites=False):
    """Count only actually observed, completed tracks, never inferred ranks."""
    import unicodedata
    def key(value):
        return "".join(c for c in unicodedata.normalize("NFKD", value.casefold()) if c.isalnum())
    state = migrate(state)
    current = state.get("current") or {}
    completed = {t["position"]: t for t in state["timeline"]
                 if t["year"] == year and current.get("year") == year
                 and (t["position"] > current["position"] or (state.get("intermission") and t["position"] == current["position"]))}
    result = {}
    for row in lists:
        if favorites:
            items = row.get("items", [])
            pairs = {(key(i["artist"]), key(i["title"])) for i in items}
            artists = {a for a, title in pairs if not title}
            played = sum(key(t["artist"]) in artists or
                         (key(t["artist"]), key(t["title"])) in pairs
                         for t in completed.values())
        else:
            ranks = {t.get("position") for t in row.get("tracks", [])
                     if type(t.get("position")) is int}
            played = len(ranks.intersection(completed))
        result[row["id"]] = played
    return result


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

    def ranking_snapshot(self, live):
        """Keep the verified ranking cursor separate from the current broadcast."""
        current = self.state.get("current")
        if not same_live_edition(live, current):
            return {}
        rank = current["position"]
        played = 2000 - rank + int(self.state.get("intermission", False))
        upcoming = self.state.get("upcoming", [])
        result = {"last_position": rank, "ranking_played": played,
                  "ranking_progress": round(played / 2000 * 100, 2),
                  "ranking_intermission": self.state.get("intermission", False)}
        if not track_from_live(live) or live.get("position") != rank:
            first = upcoming[0] if upcoming else {}
            result.update(next_tracks=upcoming[:5], next_tracks_extended=upcoming,
                          next_position=first.get("position"), next_artist=first.get("artist"),
                          next_title=first.get("title"))
        return result

    def completed(self, limit=50):
        current = self.state.get("current")
        if not current:
            return []
        rows = {}
        for track in self.state["timeline"] + self.state["tracks"]:
            if track["year"] == current["year"] and (track["position"] > current["position"]
                    or (self.state.get("intermission") and track["position"] == current["position"])):
                rows.setdefault(track["position"], track)
        return [dict({k: rows[rank][k] for k in ("year", "position", "artist", "title")}, **movement_fields(rows[rank]))
                for rank in sorted(rows)[:max(0, min(50, limit))]]

    def completed_display(self, limit=50):
        """Fill recent ranks from the official list without claiming observation."""
        current = self.state.get("current")
        if not current:
            return []
        rows = {t["position"]: t for t in self.completed()}
        for row in self.state.get("preceding", []):
            rows.setdefault(row["position"], {**row, "year": current["year"], "inferred": True})
        return [rows[rank] for rank in sorted(rows)[:max(0, min(50, limit))]]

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
