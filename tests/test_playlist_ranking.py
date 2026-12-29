"""Use explicit positions from NPO's playlist without guessing ranks."""
from datetime import timedelta
import unittest
from unittest.mock import patch, Mock
from top2000 import app as server


class PlaylistRankingTests(unittest.TestCase):
    def setUp(self):
        self.now = server.START + timedelta(hours=11, minutes=42)
        self.positions = {}
        for rank in range(1, 2001):
            artist, title = f"Artist {rank}", f"Track {rank}"
            if rank == 1842:
                artist, title = "The Kinks", "Waterloo Sunset"
            if rank == 1848:
                artist, title = "Prince & The Revolution", "I Would Die 4 U"
            self.positions[rank] = dict(position=rank, artist=artist, title=title,
                                        _artist=server.normalize_artist(artist),
                                        _title=server.normalize(title))
        for key, value in (("positions", self.positions), ("tracks", list(self.positions.values())),
                           ("list_year", server.YEAR), ("artist_spellings", {})):
            self.enterContext(patch.object(server, key, value))
        self.enterContext(patch.object(server, "phase", return_value="live"))
        self.radio = dict(connected=True, playing_music=True, artist="Unmatched artist",
                          title="Unmatched title", metadata_status="music")
        self.image = "https://i.scdn.co/image/example"

    def playlist(self, rank=1842, artist="The Kinks", title="Waterloo Sunset"):
        return server.parse_playlist({"success": True, "data": [
            {"artist": artist, "title": f"#{rank}: {title}",
             "startdatetime": (self.now-timedelta(minutes=1)).isoformat(),
             "enddatetime": (self.now+timedelta(minutes=1)).isoformat(),
             "image_url_400x400": self.image}
        ]}, server.TZ)

    def test_explicit_rank_without_any_name_match(self):
        for rank in (2000, 1848, 1842, 1000, 1):
            with self.subTest(rank=rank):
                rows = self.playlist(rank, "Different credit", "Different title")
                current, row, artwork = server.resolve_live_metadata(self.radio, rows, None, self.now)
                self.assertIs(row, self.positions[rank])
                self.assertEqual(current["title"], row["title"])
                self.assertEqual(current["artist"], row["artist"])
                self.assertEqual(current["metadata_source"], "npo_position")
                self.assertEqual(artwork, self.image)
                result = server.ranking_data(current["artist"], current["title"], official_track=row)
                self.assertEqual(result["position"], rank)
                self.assertEqual(result["match_method"], "npo_position")
                self.assertEqual(result["next_position"], rank-1 if rank > 1 else None)

    def test_stream_and_playlist_conflicts_are_not_overridden(self):
        radio = dict(self.radio, artist="Prince", title="I Would Die For You")
        current, row, _ = server.resolve_live_metadata(radio, self.playlist(), None, self.now)
        self.assertIsNone(row)
        self.assertEqual(current["title"], radio["title"])
        self.assertEqual(server.ranking_data(current["artist"], current["title"])["position"], 1848)
        bad_rows = self.playlist(1848)  # Known Kinks title, contradictory prefix
        self.assertIsNone(server.resolve_live_metadata(self.radio, bad_rows, None, self.now)[1])

    def test_no_stale_ambiguous_offline_or_nonmusic_override(self):
        rows = self.playlist()
        cases = [
            (dict(self.radio, connected=False), rows, None, self.now),
            (dict(self.radio, metadata_status="news"), rows, None, self.now),
            (dict(self.radio, metadata_status="advertisement"), rows, None, self.now),
            (dict(self.radio, metadata_status="transition"), rows, None, self.now),
            (self.radio, rows, "Timeout", self.now),
            (self.radio, rows * 2, None, self.now),
            (self.radio, rows, None, self.now+timedelta(minutes=2)),
            (self.radio, self.playlist(2001), None, self.now),
        ]
        for radio, playlist, failure, now in cases:
            with self.subTest(radio=radio, failure=failure, now=now):
                current, row, _ = server.resolve_live_metadata(radio, playlist, failure, now)
                self.assertIsNone(row)
                self.assertNotEqual(current["metadata_source"], "npo_position")
        with patch.object(server, "list_year", server.YEAR - 1):
            self.assertIsNone(server.resolve_live_metadata(self.radio, rows, None, self.now)[1])
        with patch.object(server, "phase", return_value="countdown"):
            self.assertIsNone(server.resolve_live_metadata(self.radio, rows, None, self.now)[1])
        with patch.object(server, "positions", {1842: self.positions[1842]}):
            self.assertIsNone(server.resolve_live_metadata(self.radio, rows, None, self.now)[1])

    def test_program_metadata_can_use_active_numbered_playlist(self):
        radio = dict(self.radio, playing_music=False, metadata_status="program",
                     artist=None, title=None)
        current, row, _ = server.resolve_live_metadata(radio, self.playlist(), None, self.now)
        self.assertTrue(current["playing_music"])
        self.assertEqual(row["position"], 1842)

    def test_nowplaying_endpoint_and_planning_use_same_position(self):
        clock = Mock()
        clock.now.return_value = self.now
        with patch.object(server, "datetime", clock), \
                patch.object(server, "get_radio", return_value=self.radio), \
                patch.object(server, "playlist_snapshot", return_value=(self.playlist(), None)), \
                patch.object(server, "prefetch_covers"), \
                patch.object(server, "live_cover_url", return_value=self.image), \
                patch.object(server, "local_cover_id", return_value=None), \
                patch.object(server, "program_data", return_value={}):
            payload = server.app.test_client().get("/nowplaying").get_json()
            self.assertEqual(payload["position"], 1842)
            self.assertEqual(payload["next_position"], 1841)
            self.assertEqual(payload["title"], "Waterloo Sunset")
            self.assertEqual(payload["match_method"], "npo_position")
            self.assertEqual(server.estimate_anchor(), (self.now, 1842))

    def test_outage_and_recovery(self):
        rows = self.playlist()
        frozen_now = self.now + timedelta(hours=1)
        old = dict(self.radio, artist="The Kinks", title="Waterloo Sunset",
                   last_updated=self.now.isoformat(), last_contact=frozen_now.isoformat())
        current, official, _ = server.resolve_live_metadata(old, rows, None, frozen_now)
        self.assertTrue(current["playlist_delayed"])
        self.assertTrue(current["connected"])
        self.assertFalse(current["playing_music"])
        self.assertEqual(current["metadata_status"], "unknown")
        self.assertIsNone(official)
        # Reconnection must not promote the same already expired song.
        current, _, _ = server.resolve_live_metadata(dict(old, last_updated=frozen_now.isoformat()), rows, None, frozen_now)
        self.assertFalse(current["playing_music"])
        # A fresh unique ICY match can still confirm a real song.
        fresh = dict(old, artist="Artist 1841", title="Track 1841", last_updated=frozen_now.isoformat())
        current, official, _ = server.resolve_live_metadata(fresh, rows, None, frozen_now)
        self.assertTrue(current["playlist_delayed"])
        self.assertTrue(current["playing_music"])
        self.assertEqual(current["metadata_source"], "icy")
        self.assertIsNone(official)
        self.assertEqual(server.ranking_data(current["artist"], current["title"], require_confirmed=True)["position"], 1841)
        # A generic programme marker does not establish completion.
        marker = dict(fresh, playing_music=False, metadata_status="program")
        current, _, _ = server.resolve_live_metadata(marker, rows, None, frozen_now)
        self.assertEqual(current["metadata_status"], "unknown")
        # A valid current playlist entry recovers despite a frozen ICY title.
        fresh_rows = [dict(rows[0], artist="Artist 1841", title="Track 1841", position=1841,
                           start=frozen_now-timedelta(minutes=1), end=frozen_now+timedelta(minutes=1))]
        current, official, _ = server.resolve_live_metadata(old, fresh_rows, None, frozen_now)
        self.assertFalse(current["playlist_delayed"])
        self.assertEqual(official["position"], 1841)
        self.assertEqual(current["metadata_source"], "npo_position")
        # A stale ICY title resent on reconnect must not prevent recovery either.
        current, official, _ = server.resolve_live_metadata(
            dict(old, last_updated=frozen_now.isoformat()), fresh_rows+rows, None, frozen_now)
        self.assertEqual(official["position"], 1841)

    def test_npo_monitoring_states_and_long_tracks(self):
        # Last reported song starts at 22:34 and has a simulated end at 22:38.
        start = server.START + timedelta(days=1, hours=22, minutes=34)
        end = start + timedelta(minutes=4)
        rows = [dict(self.playlist()[0], start=start, end=end)]
        marker = dict(self.radio, playing_music=False, metadata_status="program",
                      artist=None, title=None, last_updated=end.isoformat(),
                      last_contact=(end+timedelta(minutes=15)).isoformat())
        for seconds, state, delayed in ((-1,"current",False),(0,"program",False),
                                        (419,"program",False),(420,"delayed",True),
                                        (899,"delayed",True),(900,"outage",True)):
            with self.subTest(seconds=seconds):
                current, official, _ = server.resolve_live_metadata(marker, rows, None, end+timedelta(seconds=seconds))
                self.assertEqual(current["playlist_state"], state)
                self.assertEqual(current["playlist_delayed"], delayed)
                self.assertEqual(current["playlist_last_track_start"], start.isoformat())
                self.assertEqual(current["playlist_active"], seconds<0)
                self.assertTrue(current["connected"])
                if delayed:
                    self.assertEqual(current["metadata_status"], "unknown")
                    self.assertIsNone(official)
        # News and ads are ordinary programme breaks, not a reason to ignore a long outage.
        for kind in ("news", "advertisement"):
            interrupt = dict(marker, metadata_status=kind)
            current, _, _ = server.resolve_live_metadata(interrupt, rows, None, end+timedelta(minutes=6))
            self.assertEqual(current["playlist_state"], "program")
            self.assertEqual(current["metadata_status"], kind)
            current, _, _ = server.resolve_live_metadata(interrupt, rows, None, end+timedelta(minutes=15))
            self.assertEqual(current["playlist_state"], "outage")
            self.assertTrue(current["connected"])
        # A long track remains current for its full published duration.
        long_rows = [dict(rows[0], end=start+timedelta(minutes=22))]
        current, _, _ = server.resolve_live_metadata(marker, long_rows, None, start+timedelta(minutes=21))
        self.assertEqual(current["playlist_state"], "current")
        self.assertTrue(current["playlist_active"])
        # New playlist data recovers automatically even after a prolonged gap.
        recovered = end+timedelta(minutes=16)
        fresh_rows = [dict(rows[0], start=recovered, end=recovered+timedelta(minutes=4))]
        current, _, _ = server.resolve_live_metadata(marker, fresh_rows, None, recovered)
        self.assertEqual(current["playlist_state"], "current")
        # No usable rows is unknown; a known fetch error cannot be green.
        self.assertEqual(server.resolve_live_metadata(marker, [], None, recovered)[0]["playlist_state"], "unknown")
        self.assertEqual(server.resolve_live_metadata(marker, rows, "Timeout", end)[0]["playlist_state"], "delayed")
        # Health and nowplaying use exactly the same freshness logic.
        clock = Mock()
        clock.now.return_value = end+timedelta(minutes=15)
        with patch.object(server, "datetime", clock), patch.object(server, "get_radio", return_value=dict(marker, error=None)), \
                patch.object(server, "playlist_snapshot", return_value=(rows, None)), patch.object(server, "auto_settings", return_value={}):
            payload = server.app.test_client().get("/health").get_json()
        self.assertTrue(payload["playlist_delayed"])
        self.assertEqual(payload["playlist_state"], "outage")
        self.assertEqual(payload["playlist_last_track_start"], start.isoformat())

    def test_hourly_programme_break_with_unknown_icy_is_display_only(self):
        end = server.START + timedelta(days=2, hours=16, minutes=59)
        now = end + timedelta(minutes=4)
        rows = [dict(self.playlist()[0], start=end-timedelta(minutes=4), end=end)]
        marker = dict(self.radio, playing_music=False, metadata_status="unknown",
                      artist=None, title=None, last_contact=now.isoformat())
        current, official, _ = server.resolve_live_metadata(marker, rows, None, now)
        self.assertEqual(current["playlist_state"], "program")
        self.assertEqual(server.broadcast_type(current), "program")
        self.assertEqual(current["metadata_status"], "unknown")
        self.assertFalse(current["playing_music"])
        self.assertIsNone(official)
        for minutes in (7, 15):
            current, official, _ = server.resolve_live_metadata(marker, rows, None, end+timedelta(minutes=minutes))
            self.assertEqual(server.broadcast_type(current), "unknown")
            self.assertIsNone(official)
        # New official music metadata restores recognition immediately.
        recovered = [dict(rows[0], start=now, end=now+timedelta(minutes=4))]
        current, official, _ = server.resolve_live_metadata(marker, recovered, None, now)
        self.assertEqual(server.broadcast_type(current), "music")
        self.assertIsNotNone(official)

    def test_no_fuzzy_rank_during_outage(self):
        with patch.object(server, "find_track", return_value=(self.positions[1842], 96, "fuzzy")):
            result = server.ranking_data("Artist", "Song", require_confirmed=True)
            self.assertTrue(result["ranking_active"])
            self.assertFalse(result["matched"])
            self.assertIsNone(result["position"])


    def test_expired_fetch_retains_rows_for_stale_title_detection(self):
        rows = self.playlist()
        with patch.object(server, "playlist_rows", rows), patch.object(server, "playlist_updated", 1), patch.object(server, "playlist_error", None), patch.object(server.time, "time", return_value=100):
            cached, error = server.playlist_snapshot()
            self.assertEqual(cached, rows)
            self.assertEqual(error, "StaleFetch")
            current, official, _ = server.resolve_live_metadata(self.radio, cached, error, self.now)
            self.assertTrue(current["playlist_delayed"])
            self.assertIsNone(official)
