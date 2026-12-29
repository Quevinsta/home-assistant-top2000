import unittest
from datetime import datetime
from zoneinfo import ZoneInfo
from top2000.playlist import parse_playlist, matching_track, active_track, broadcast_type, trusted_image, split_ranked_title

TZ = ZoneInfo("Europe/Amsterdam")
IMAGE = "https://i.scdn.co/image/ab67616d0000b273c3b518e9ba87b573edab8994"
def norm(v):
    return v.casefold()

class PlaylistTests(unittest.TestCase):
    def setUp(self):
        self.rows = parse_playlist({"success": True, "data": [
            {"artist": "Tag team", "title": "Whoomp", "startdatetime": "2026-12-12T21:16:10",
             "enddatetime": "2026-12-12T21:19:52", "image_url_400x400": IMAGE},
            {"artist": "Other", "title": "Whoomp", "startdatetime": "2026-12-12T21:20:00",
             "enddatetime": "2026-12-12T21:23:00", "image_url_400x400": "https://evil.example/x"},
        ]}, TZ)
    def test_npo_rank_prefix(self):
        self.assertEqual(split_ranked_title("#1842: Waterloo Sunset"), (1842, "Waterloo Sunset"))
        self.assertEqual(split_ranked_title("#1: 1999"), (1, "1999"))
        self.assertEqual(split_ranked_title("#2000: 2 Become 1"), (2000, "2 Become 1"))
        for title in ("1999", "2 Become 1", "1842: Song", "#2001: Song", "#0: Song", "#42"):
            self.assertEqual(split_ranked_title(title), (None, title))
        data = {"success": True, "data": [{"artist": "The Kinks", "title": "#1842: Waterloo Sunset",
            "startdatetime": "2026-12-25T11:40:00", "enddatetime": "2026-12-25T11:44:00",
            "image_url_400x400": IMAGE}]}
        rows = parse_playlist(data, TZ)
        self.assertEqual(rows[0]["position"], 1842)
        self.assertEqual(matching_track(rows, "The Kinks", "Waterloo Sunset", norm, norm)["image"], IMAGE)

    def test_exact_artwork(self):
        self.assertEqual(matching_track(self.rows, "Tag Team", "Whoomp", norm, norm)["image"], IMAGE)
        self.assertIsNone(matching_track(self.rows, "Unknown", "Whoomp", norm, norm))
        self.assertIsNone(matching_track(self.rows, "Other", "Whoomp", norm, norm)["image"])
    def test_time_bounds(self):
        self.assertEqual(active_track(self.rows, datetime(2026,12,12,21,17,tzinfo=TZ))["title"], "Whoomp")
        self.assertIsNone(active_track(self.rows, datetime(2026,12,12,23,0,tzinfo=TZ)))
    def test_trust(self):
        for url in (None, "http://i.scdn.co/image/x", "https://i.scdn.co.evil.example/x", "https://x@i.scdn.co/image/x", "https://i.scdn.co:444/x"):
            self.assertFalse(trusted_image(url))
        self.assertTrue(trusted_image(IMAGE))
    def test_broadcast(self):
        for kind in ("music","news","advertisement","program","unknown"):
            self.assertEqual(broadcast_type({"connected":True,"metadata_status":kind}), kind)
        self.assertEqual(broadcast_type({"connected": False,"metadata_status":"news"}), "unknown")
        self.assertEqual(broadcast_type({"connected": True,"metadata_status":"transition"}), "unknown")

    def test_unknown_icy_in_normal_playlist_break_is_displayed_as_programme(self):
        state = dict(connected=True, playing_music=False, metadata_status="unknown",
                     playlist_state="program", playlist_delayed=False)
        self.assertEqual(broadcast_type(state), "program")
        self.assertEqual(state["metadata_status"], "unknown")
        for update in (dict(playlist_state="delayed", playlist_delayed=True),
                       dict(playlist_state="outage", playlist_delayed=True),
                       dict(playlist_state="unknown"), dict(connected=False),
                       dict(playing_music=True), dict(metadata_status="transition")):
            self.assertEqual(broadcast_type(dict(state, **update)), "unknown")
        self.assertEqual(broadcast_type(dict(state, metadata_status="news")), "news")
        self.assertEqual(broadcast_type(dict(state, metadata_status="advertisement")), "advertisement")


    def test_playlist_data_age_not_http_age(self):
        from datetime import timedelta
        from top2000.playlist import playlist_status
        now = self.rows[0]["end"]
        self.assertFalse(playlist_status(self.rows, None, now + timedelta(minutes=9))[0])
        self.assertTrue(playlist_status(self.rows, None, now + timedelta(minutes=10))[0])
        self.assertTrue(playlist_status(self.rows, "Timeout", now)[0])
        self.assertTrue(playlist_status([], None, now)[0])
        self.assertTrue(playlist_status(self.rows, None, self.rows[-1]["start"] - timedelta(minutes=1))[0])
        self.assertFalse(playlist_status(self.rows, None, now - timedelta(minutes=1))[0])
        self.assertFalse(playlist_status(self.rows, None, now + timedelta(minutes=6, seconds=59), live=True)[0])
        self.assertTrue(playlist_status(self.rows, None, now + timedelta(minutes=7), live=True)[0])


    def test_icy_freshness_ignores_heartbeats(self):
        from datetime import timedelta
        from top2000.playlist import fresh_icy_during_outage
        now = self.rows[0]["end"]
        for age, expected in ((1, True), (15, True), (16, False)):
            self.assertEqual(fresh_icy_during_outage({"last_updated": (now-timedelta(minutes=age)).isoformat(),
                "last_contact": now.isoformat()}, now), expected)
        self.assertFalse(fresh_icy_during_outage({"last_contact": now.isoformat()}, now))
