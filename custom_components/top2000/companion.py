"""Personal planning from the official ranking; no listening-time tracking."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from .favorites import key
from .recent import listening_summary, track_from_live, migrate

TZ = ZoneInfo("Europe/Amsterdam")
UPCOMING_LIMIT = 11  # First personal track plus up to ten additional tracks.
FAVORITE_DISTANCE = 5


def vote_ranks(votes, year, vote_id=None):
    if not votes or not votes.get("ready") or votes.get("year") != year:
        return set()
    return {t["position"] for v in votes.get("lists", []) if vote_id is None or v["id"] == vote_id
            for t in v["tracks"] if type(t.get("position")) is int
            and 1 <= t["position"] <= 2000 and not t.get("ambiguous")}


def favorite_matcher(favorites):
    pairs = {(key(i["artist"]), key(i["title"])) for f in favorites for i in f["items"]}
    artists = {a for a, title in pairs if not title}
    def matches(track):
        artist, title = key(track["artist"]), key(track["title"])
        return artist in artists or (artist, title) in pairs
    return matches


def personal_status(votes, favorites, live):
    """Report only verified live metadata, independent of Companion visibility."""
    current = track_from_live(live)
    if not current or live.get("metadata_status") in {"transition", "unknown", "program", "news", "advertisement"}:
        return None
    rank, year = current["position"], current["year"]
    ranks = vote_ranks(votes, year)
    matches = favorite_matcher(favorites)
    next_favorite = None
    for track in live.get("next_tracks_extended") or live.get("next_tracks") or []:
        if not isinstance(track, dict) or type(track.get("position")) is not int:
            continue
        distance = rank - track["position"]
        if not 1 <= distance <= FAVORITE_DISTANCE or not 1 <= track["position"] <= 2000:
            continue
        if not all(isinstance(track.get(k), str) and track[k].strip() for k in ("artist", "title")):
            continue
        if matches(track) and (next_favorite is None or distance < next_favorite["distance"]):
            next_favorite = {k: track[k] for k in ("position", "artist", "title")} | {"distance": distance}
    return {**{k: current[k] for k in ("year", "position", "artist", "title")},
            "voted": rank in ranks, "favorite": matches(current), "next_favorite": next_favorite}


def planned_personal_tracks(schedule, history, live, rank_set, matches, kind="personal"):
    """One shared filter for Companion and the complete personal day planning."""
    year, phase = schedule["year"], schedule["phase"]
    now = datetime.fromisoformat(schedule["as_of"]).astimezone(TZ)
    history = migrate(history)
    current = track_from_live(live)
    if live.get("metadata_status") in {"transition", "unknown", "program", "news", "advertisement"}:
        current = None
    last = history["current"]
    ranks = [t["position"] for t in (current, last) if t and t["year"] == year]
    upper = min(ranks) if ranks and phase == "live" else None
    schedule_only = phase == "live" and not (current and current["year"] == year)
    upcoming, unavailable = [], False
    if schedule["ready"] and phase != "finished":
        for track in sorted(schedule["tracks"], key=lambda t: -t["position"]):
            rank = track["position"]
            if upper is not None and rank >= upper:
                continue
            voted, favorite = rank in rank_set, matches(track)
            if not (voted or favorite) or (kind == "votes" and not voted) or (kind == "favorites" and not favorite):
                continue
            end = track.get("broadcast_end")
            if schedule_only:
                if end and datetime.fromisoformat(end) <= now:
                    continue
                if not end and upper is None:
                    unavailable = True
                    continue
            upcoming.append({**track, "voted": voted, "favorite": favorite})
    return upcoming, schedule_only, unavailable


def planned_date(track):
    start = track.get("broadcast_start") or track.get("estimated_time")
    return datetime.fromisoformat(start).astimezone(TZ).date() if start else None


def personal_day(schedule, votes, favorites, history, live, kind="personal", day=None, offset=0):
    """Filter before pagination, across all accessible voting/favorite lists."""
    year, phase = schedule["year"], schedule["phase"]
    start = datetime(year, 12, 25, tzinfo=TZ).date()
    days = [(start + timedelta(days=i)).isoformat() for i in range(7)]
    if day is None:
        now = datetime.fromisoformat(schedule["as_of"]).astimezone(TZ).date()
        day = max(0, min(6, (now-start).days))
    tracks, schedule_only, unavailable = planned_personal_tracks(
        schedule, history, live, vote_ranks(votes, year), favorite_matcher(favorites), kind)
    untimed = any(planned_date(t) is None for t in tracks)
    rows = [t for t in tracks if planned_date(t) is not None and planned_date(t).isoformat() == days[day]]
    status = "waiting" if not schedule["ready"] else "finished" if phase == "finished" else "ready"
    offset = min((offset//50)*50, max(0, ((len(rows)-1)//50)*50))
    return {"year": year, "days": days, "day": day, "status": status, "total": len(rows),
            "offset": offset, "page_size": 50, "tracks": rows[offset:offset+50],
            "personal_filter": kind, "planning_unavailable": unavailable or untimed,
            "schedule_only": schedule_only, "votes_ready": bool(votes and votes.get("ready") and votes.get("year")==year)}



def completed_vote_count(history, live, year, phase, ranks):
    """Count passed ranks, not personal listening or elapsed airtime.

    Use the same confirmed cursor as ranking progress, including a confirmed
    non-music intermission. A lower verified rank also covers missed metadata.
    """
    if phase not in {"live", "finished"}:
        return 0
    state = migrate(history)
    last = state["current"]
    cutoffs = []
    if last and last["year"] == year:
        cutoffs.append(last["position"] - int(state["intermission"]))
    current = track_from_live(live)
    if (current and current["year"] == year
            and live.get("metadata_status") not in {"transition", "unknown", "program", "news", "advertisement"}):
        cutoffs.append(current["position"])
    return sum(rank > min(cutoffs) for rank in ranks) if cutoffs else 0


def companion_summary(schedule, votes, favorites, history, live, vote_id=None, favorite_id=None):
    """Keep actual observations separate from planning and deduplicate by rank."""
    year, phase = schedule["year"], schedule["phase"]
    now = datetime.fromisoformat(schedule["as_of"]).astimezone(TZ)
    day = datetime(year, 12, 25, tzinfo=TZ).date() if phase == "countdown" else now.date()
    votes_known = votes is not None and votes.get("ready") is True and votes.get("year") == year
    vote_lists = votes.get("lists", []) if votes is not None and votes.get("year") == year else []
    selected_vote = next((v for v in vote_lists if v["id"] == vote_id), None)
    if selected_vote is None and vote_lists:
        selected_vote = vote_lists[0]
    selected_favorites = [f for f in favorites if f["id"] == favorite_id]
    if not selected_favorites:
        favorite_id = None
        selected_favorites = favorites
    rank_set = vote_ranks(votes, year, selected_vote["id"]) if selected_vote else set()
    observed = listening_summary(history, [{"id": selected_vote["id"], "tracks": [{"position": rank} for rank in rank_set]}], year) if selected_vote and votes_known else {}
    progress = {"total": len(selected_vote["tracks"]), "matched": len(rank_set),
                "observed": observed.get(selected_vote["id"], 0),
                "played": completed_vote_count(history, live, year, phase, rank_set)
                } if selected_vote and votes_known else None
    upcoming, schedule_only, planning_unavailable = planned_personal_tracks(
        schedule, history, live, rank_set, favorite_matcher(selected_favorites))
    today = sum(planned_date(t) == day for t in upcoming)
    untimed = any(planned_date(t) is None for t in upcoming)
    return {"year": year, "phase": phase, "ready": schedule["ready"], "day": day.isoformat(),
            "as_of": schedule["as_of"], "schedule_only": schedule_only, "planning_unavailable": planning_unavailable,
            "vote_available": votes is not None, "votes_ready": votes_known,
            "vote_lists": [{"id": v["id"], "label": v["label"]} for v in vote_lists],
            "favorite_lists": [{"id": f["id"], "label": f["label"]} for f in favorites],
            "selected_vote": selected_vote["id"] if selected_vote else None,
            "selected_favorite": favorite_id, "progress": progress,
            "day_count": today if schedule["ready"] and not untimed and not planning_unavailable else None,
            "vote_upcoming_count": sum(t["voted"] for t in upcoming) if votes_known and schedule["ready"] and not planning_unavailable else None,
            "upcoming_count": len(upcoming), "upcoming": upcoming[:UPCOMING_LIMIT]}
