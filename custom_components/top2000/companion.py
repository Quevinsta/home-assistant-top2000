"""Personal planning from the official ranking; no listening-time tracking."""
from datetime import datetime
from zoneinfo import ZoneInfo
from .favorites import key
from .recent import listening_summary, track_from_live, migrate

TZ = ZoneInfo("Europe/Amsterdam")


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
    entries = selected_vote["tracks"] if selected_vote and votes_known else []
    rank_set = {t["position"] for t in entries if type(t.get("position")) is int and 1 <= t["position"] <= 2000 and not t.get("ambiguous")}
    favorite_pairs = {(key(i["artist"]), key(i["title"])) for f in selected_favorites for i in f["items"]}
    favorite_artists = {a for a, title in favorite_pairs if not title}
    history = migrate(history)
    current = track_from_live(live)
    last = history["current"]
    ranks = [t["position"] for t in (current, last) if t and t["year"] == year]
    upper = min(ranks) if ranks and phase == "live" else None
    observed = listening_summary(history, [{"id": selected_vote["id"], "tracks": [{"position": rank} for rank in rank_set]}], year) if selected_vote and votes_known else {}
    progress = {"total": len(selected_vote["tracks"]), "matched": len(rank_set),
                "observed": observed.get(selected_vote["id"], 0)} if selected_vote and votes_known else None
    schedule_only = phase == "live" and not (current and current["year"] == year)
    upcoming, today, untimed = [], 0, 0
    planning_unavailable = False
    if schedule["ready"] and phase != "finished":
        for track in sorted(schedule["tracks"], key=lambda t: -t["position"]):
            rank = track["position"]
            if upper is not None and rank >= upper:
                continue
            artist, title = key(track["artist"]), key(track["title"])
            voted = rank in rank_set
            favorite = artist in favorite_artists or (artist, title) in favorite_pairs
            if not (voted or favorite):
                continue
            start = track.get("broadcast_start") or track.get("estimated_time")
            end = track.get("broadcast_end")
            when = datetime.fromisoformat(start).astimezone(TZ) if start else None
            # Without a verified live rank, only use the published planning;
            # elapsed windows are not counted as actually played.
            if schedule_only:
                if end and datetime.fromisoformat(end) <= now:
                    continue
                if not end and upper is None:
                    planning_unavailable = True
                    continue
            if when and when.date() == day:
                today += 1
            if when is None:
                untimed += 1
            upcoming.append({**track, "voted": voted, "favorite": favorite})
    return {"year": year, "phase": phase, "ready": schedule["ready"], "day": day.isoformat(),
            "as_of": schedule["as_of"], "schedule_only": schedule_only, "planning_unavailable": planning_unavailable,
            "vote_available": votes is not None, "votes_ready": votes_known,
            "vote_lists": [{"id": v["id"], "label": v["label"]} for v in vote_lists],
            "favorite_lists": [{"id": f["id"], "label": f["label"]} for f in favorites],
            "selected_vote": selected_vote["id"] if selected_vote else None,
            "selected_favorite": favorite_id, "progress": progress,
            "day_count": today if schedule["ready"] and not untimed and not planning_unavailable else None,
            "upcoming_count": len(upcoming), "upcoming": upcoming[:4]}
