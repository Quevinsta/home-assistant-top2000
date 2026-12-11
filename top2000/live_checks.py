"""Live broadcast timing, metadata freshness and isolated simulation."""
from datetime import datetime, timedelta

MAX_CONTACT_AGE = timedelta(seconds=60)


def phase_at(now, start, end):
    if now < start:
        return "countdown"
    return "live" if now < end else "finished"


def radio_snapshot(values, now):
    """Do not expose stale music as current after a stalled connection."""
    result = dict(values)
    if not result.get("connected"):
        return result
    try:
        stamp = datetime.fromisoformat(result.get("last_contact"))
        if stamp.tzinfo is None:
            raise ValueError("naive timestamp")
        age = now - stamp
        if -timedelta(seconds=5) <= age <= MAX_CONTACT_AGE:
            return result
    except (ValueError, TypeError, OverflowError):
        pass
    result.update(connected=False, playing_music=False, artist=None, title=None,
                  error="Geen recent radiocontact")
    return result


def simulation_steps(start, end, ranks, lookup):
    """Read-only preview. No real radio state or Home Assistant events."""
    scenarios = [
        ("countdown", start - timedelta(seconds=1), None, True, False),
        ("start", start, 2000, True, False),
        ("next", start + timedelta(minutes=4), 1999, True, False),
        ("outage", start + timedelta(minutes=5), 1999, False, False),
        ("stale", start + timedelta(minutes=6), 1999, True, True),
        ("recovery", start + timedelta(minutes=8), 1998, True, False),
        ("final", end - timedelta(minutes=4), 1, True, False),
        ("finished", end, None, True, False),
    ]
    output = []
    for label, moment, rank, connected, stale in scenarios:
        track = ranks.get(rank, {})
        state = radio_snapshot({
            "connected": connected,
            "playing_music": bool(track) and connected,
            "artist": track.get("artist") if connected else None,
            "title": track.get("title") if connected else None,
            "last_contact": (moment - timedelta(seconds=61) if stale else moment).isoformat(),
        }, moment)
        phase = phase_at(moment, start, end)
        matched = lookup(state["artist"], state["title"]) if phase == "live" and state["playing_music"] else {}
        position = matched.get("position")
        expected = rank if phase == "live" and connected and not stale else None
        next_expected = rank - 1 if expected is not None and rank > 1 else None
        output.append({
            "step": label, "phase": phase, "connected": state["connected"],
            "artist": state["artist"], "title": state["title"], "position": position,
            "expected": expected,
            "next_position": matched.get("next_position"),
            "ok": position == expected and matched.get("next_position") == next_expected,
            "mode": "simulation",
        })
    return output
