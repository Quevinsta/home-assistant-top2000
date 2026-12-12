import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "top2000"))
from live_checks import phase_at, radio_snapshot, simulation_steps, classify_stream_title, metadata_transition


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

    def test_metadata_separators_and_unknown(self):
        for separator in (" - ", " – ", " — "):
            self.assertEqual(classify_stream_title("ABBA"+separator+"Waterloo"), ("music", "ABBA", "Waterloo"))
        self.assertEqual(classify_stream_title("NPO Radio 2 - Soul Night")[0], "program")
        self.assertEqual(classify_stream_title("")[0], "unknown")
        self.assertEqual(classify_stream_title("Unrecognized metadata")[0], "unknown")

    def test_explicit_advertising_and_news_markers(self):
        for value in ("Reclame", "STER Reclame", "NPO Radio 2 - STER reclame", "STER - Reclame"):
            self.assertEqual(classify_stream_title(value), ("advertisement", None, None))
        for value in ("NOS Journaal", "NOS Nieuws", "NPO Radio 2: NOS Radiojournaal"):
            self.assertEqual(classify_stream_title(value), ("news", None, None))
        for value in ("ABBA - NOS Journaal", "Ster - Song", "Artist - Reclame"):
            self.assertEqual(classify_stream_title(value)[0], "music")
        self.assertEqual(classify_stream_title("NPO Radio 2")[0], "program")
        state = dict(connected=True, last_contact=self.start.isoformat(), playing_music=True, artist="A", title="Song")
        for kind in ("advertisement", "news"):
            new = {**state, **metadata_transition(state, kind, self.start)}
            snap = radio_snapshot(new, self.start)
            self.assertFalse(snap["playing_music"])
            self.assertIsNone(snap["artist"])
            self.assertEqual(snap["metadata_status"], kind)
            self.assertIsNone(snap["metadata_pending_since"])
            again = {**new, **metadata_transition(new, "music", self.start, "B", "Next")}
            self.assertTrue(again["playing_music"])
            self.assertEqual(again["artist"], "B")

    def test_metadata_transition_bounded_and_new_song_immediate(self):
        state = dict(connected=True, last_contact=self.start.isoformat(), playing_music=True, artist="A", title="One")
        state.update(metadata_transition(state, "program", self.start))
        self.assertEqual(radio_snapshot(state,self.start)["metadata_status"],"transition")
        state.update(metadata_transition(state, "unknown", self.start+timedelta(seconds=10)))
        self.assertEqual(radio_snapshot(state,self.start+timedelta(seconds=14))["artist"],"A")
        settled=radio_snapshot(state,self.start+timedelta(seconds=15))
        self.assertFalse(settled["playing_music"])
        self.assertEqual(settled["metadata_status"],"unknown")
        state.update(metadata_transition(state,"music",self.start+timedelta(seconds=11),"B","Two"))
        self.assertEqual(radio_snapshot(state,self.start+timedelta(seconds=11))["artist"],"B")
        self.assertIsNone(state["metadata_pending_since"])
        self.assertFalse(radio_snapshot(state,self.start+timedelta(seconds=61))["playing_music"])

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
