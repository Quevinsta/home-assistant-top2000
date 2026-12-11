import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "top2000"))
from live_checks import phase_at, radio_snapshot, simulation_steps


class LiveChecksTest(unittest.TestCase):
    def setUp(self):
        self.start = datetime(2026, 12, 24, 23, tzinfo=timezone.utc)
        self.end = self.start + timedelta(days=7)

    def test_phase_boundaries(self):
        self.assertEqual(phase_at(self.start - timedelta(seconds=1), self.start, self.end), "countdown")
        self.assertEqual(phase_at(self.start, self.start, self.end), "live")
        self.assertEqual(phase_at(self.end, self.start, self.end), "finished")

    def test_stale_contact_and_recovery(self):
        state = dict(connected=True, playing_music=True, artist="Test", title="Song",
                     last_contact=self.start.isoformat())
        self.assertTrue(radio_snapshot(state, self.start + timedelta(seconds=60))["connected"])
        stale = radio_snapshot(state, self.start + timedelta(seconds=61))
        self.assertFalse(stale["connected"])
        self.assertFalse(stale["playing_music"])
        self.assertIsNone(stale["artist"])
        self.assertTrue(state["connected"])
        self.assertTrue(radio_snapshot(state, self.start)["playing_music"])
        for invalid in (None, "invalid", "2026-12-25T00:00:00"):
            self.assertFalse(radio_snapshot({**state, "last_contact": invalid}, self.start)["connected"])

    def test_simulation_isolated_and_recovers(self):
        ranks = {rank: {"artist": "Test", "title": str(rank)} for rank in (2000, 1999, 1998, 1)}
        def lookup(artist, title):
            return {"position": int(title), "next_position": int(title)-1 or None}
        steps = simulation_steps(self.start, self.end, ranks, lookup)
        self.assertEqual([s["position"] for s in steps], [None, 2000, 1999, None, None, 1998, 1, None])
        self.assertTrue(all(s["mode"] == "simulation" and s["ok"] for s in steps))
        self.assertFalse(steps[3]["connected"])
        self.assertFalse(steps[4]["connected"])
        self.assertTrue(steps[5]["connected"])
        self.assertEqual(steps[-1]["phase"], "finished")

    def test_wrong_match_is_detected(self):
        ranks = {2000: {"artist": "Test", "title": "Song"}}
        steps = simulation_steps(self.start, self.end, ranks, lambda *_: {"position": 1999})
        self.assertFalse(steps[1]["ok"])


if __name__ == "__main__":
    unittest.main()
