"""Persistent history of observed live ranking tracks."""

from collections import Counter
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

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
            or live.get("year") != year or type(year) is not int
            or type(rank) is not int or not 1 <= rank <= 2000
            or any(not isinstance(live.get(k), str) or not live[k].strip()
                   for k in ("artist", "title"))):
        return None
    return {"year": year, "position": rank, "artist": live["artist"], "title": live["title"], **movement_fields(live)}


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
    # Archive only compact edition summaries, not additional raw history.
    archived = state.get("wrapped_archives")
    archives = {k: v for k, v in archived.items()
                if isinstance(k, str) and k.isdigit() and len(k) == 4
                and 1999 <= int(k) <= 2100 and isinstance(v, dict)
                and v.get("year") == int(k)} if isinstance(archived, dict) else {}
    current = state.get("current")
    if not valid(current):
        return {"current": None, "tracks": [], "timeline": [], "wrapped_archives": archives}
    tracks = valid_rows(state.get("tracks"), 3)
    timeline = (valid_rows(state["timeline"], 2000) if "timeline" in state
                else [{**t, "observed_at": None} for t in [current] + tracks])
    return {"current": current, "tracks": tracks, "timeline": timeline, "wrapped_archives": archives}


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
    archives = state["wrapped_archives"]
    if current and new_edition:
        archives[str(current["year"])] = edition_summary(state, current["year"])
    return {
        "wrapped_archives": archives,
        "current": track,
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
                 and t["position"] > current["position"]}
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



def edition_summary(state, year):
    """Summarize observed ranks only, including the final recognized track.

    A recorded observation is not proof of personal listening or full playback.
    Older observations with no timestamp count towards coverage, not daily totals.
    """
    state = migrate(state)
    rows = {}
    for track in state["timeline"]:
        if track["year"] == year:
            rows.setdefault(track["position"], track)
    days = Counter()
    artists = Counter()
    labels = {}
    timestamps = []
    for track in rows.values():
        artist = track["artist"].strip()
        key = artist.casefold()
        artists[key] += 1
        labels.setdefault(key, artist)
        try:
            stamp = datetime.fromisoformat(track.get("observed_at") or "")
            if stamp.tzinfo is None:
                continue
            local = stamp.astimezone(ZoneInfo("Europe/Amsterdam"))
            if local.year == year and local.month == 12 and 25 <= local.day <= 31:
                days[local.date().isoformat()] += 1
                timestamps.append(stamp)
        except (ValueError, TypeError, OverflowError):
            continue
    best = rows[min(rows)] if rows else None
    return {
        "year": year,
        "observed_count": len(rows),
        "total": 2000,
        "coverage": round(len(rows) / 20, 1),
        "top_artists": [{"artist": labels[key], "count": count} for key, count in
                        sorted(artists.items(), key=lambda item: (-item[1], item[0]))[:5]],
        "unique_artists": len(artists),
        "days": [{"date": f"{year}-12-{day}", "count": days[f"{year}-12-{day}"]}
                 for day in range(25, 32)],
        "timestamped_count": sum(days.values()),
        "best_track": {key: best[key] for key in ("position", "artist", "title")} if best else None,
        "first_observed": min(timestamps).isoformat() if timestamps else None,
        "last_observed": max(timestamps).isoformat() if timestamps else None,
    }


def wrapped_report(state, year, votes=None, now=None):
    """Read-only report for the requested edition; test mode is never a source."""
    state = migrate(state)
    current = state["current"] or {}
    archived = state["wrapped_archives"]
    summary = archived.get(str(year)) if current.get("year") != year else None
    result = dict(summary) if summary is not None else edition_summary(state, year)
    years = {year, *(int(y) for y in archived)}
    if current.get("year"):
        years.add(current["year"])
    local = (now or datetime.now(timezone.utc)).astimezone(ZoneInfo("Europe/Amsterdam"))
    start = datetime(year, 12, 25, tzinfo=local.tzinfo)
    end = datetime(year + 1, 1, 1, tzinfo=local.tzinfo)
    result["status"] = "countdown" if local < start else "live" if local < end else "finished"
    result["years"] = sorted(years, reverse=True)
    # Vote data is a current snapshot, not historical personal listening.
    result["votes"] = []
    if (isinstance(votes, dict) and votes.get("ready") is True
            and votes.get("year") == year and summary is None):
        observed = {t["position"] for t in state["timeline"] if t["year"] == year}
        for vote in votes.get("lists", []):
            matched = {t["position"] for t in vote.get("tracks", [])
                       if type(t.get("position")) is int and 1 <= t["position"] <= 2000}
            result["votes"].append({"label": vote.get("label", ""),
                                    "total": len(vote.get("tracks", [])),
                                    "matched": len(matched),
                                    "observed": len(matched & observed)})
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

    def completed(self, limit=50):
        current = self.state.get("current")
        if not current:
            return []
        rows = {}
        for track in self.state["timeline"] + self.state["tracks"]:
            if track["year"] == current["year"] and track["position"] > current["position"]:
                rows.setdefault(track["position"], track)
        return [dict({k: rows[rank][k] for k in ("year", "position", "artist", "title")}, **movement_fields(rows[rank]))
                for rank in sorted(rows)[:max(0, min(50, limit))]]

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
