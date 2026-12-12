import unittest
from datetime import datetime
from zoneinfo import ZoneInfo
from top2000.playlist import parse_playlist, matching_track, active_track, broadcast_type, trusted_image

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
