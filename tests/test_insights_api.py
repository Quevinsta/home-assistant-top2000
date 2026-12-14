import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("top2000_api", Path(__file__).resolve().parents[1] / "custom_components" / "top2000" / "api.py")
api = importlib.util.module_from_spec(spec)
spec.loader.exec_module(api)

class InsightValidationTest(unittest.TestCase):
    def test_archive_editions(self):
        years = list(range(2025, 1998, -1))
        data = {"years": years, "stats": {"year": 1999, "top_artists": [], "decades": [], "rises": [], "falls": []}}
        self.assertEqual(api.valideer("insights", data), data)
        with self.assertRaises(ValueError):
            api.valideer("insights", {"years": [1998], "stats": None})

    def test_artist_validation(self):
        data = {"artist": "Example", "years": [{"year": 1999, "count": 1}], "total": 1, "unique_tracks": 1,
                "best": {"year": 1999, "position": 1, "title": "Song"},
                "tracks": [{"title": "Song", "count": 1, "best_position": 1, "best_year": 1999}]}
        self.assertEqual(api.valideer("artist-insights", data), data)
        with self.assertRaises(ValueError):
            api.valideer("artist-insights", {**data, "unique_tracks": 2})

    def test_day_planning_validation(self):
        data = {"year": 2026, "days": [f"2026-12-{25+i}" for i in range(7)], "day": 0, "status": "ready", "total": 1, "offset": 0, "page_size": 50,
                "tracks": [{"artist": "Example", "title": "Song", "position": 2000, "estimated_time": "2026-12-25T00:00:00+01:00"}]}
        self.assertEqual(api.valideer("day-planning", data), data)
        with self.assertRaises(ValueError):
            api.valideer("day-planning", {**data, "day": 7})
        with self.assertRaises(ValueError):
            api.valideer("day-planning", {**data, "tracks": [{**data["tracks"][0], "estimated_time": "2026-12-26T00:00:00+01:00"}]})

    def test_official_airtime(self):
        track = {"artist": "Example", "title": "Song", "position": 330, "airtime_source": "official",
                 "broadcast_start": "2026-12-30T16:00:00+01:00", "broadcast_end": "2026-12-30T17:00:00+01:00", "estimated_time": None}
        self.assertEqual(api.airtime(track).hour, 16)
        for override in ({"broadcast_end": "2026-12-30T18:00:00+01:00"}, {"broadcast_start": None},
                         {"estimated_time": "2026-12-30T16:15:00+01:00"}):
            with self.assertRaises(ValueError):
                api.airtime({**track, **override})
        data = {"year": 2026, "days": [f"2026-12-{25+i}" for i in range(7)], "day": 5, "status": "ready", "total": 1, "offset": 0, "page_size": 50, "tracks": [track]}
        self.assertEqual(api.valideer("day-planning", data), data)
