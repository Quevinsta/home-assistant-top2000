import ast
from pathlib import Path
import unittest
from top2000.reveal import comparison_key

# Test the pure aggregation independently of Flask and network dependencies.
tree = ast.parse((Path(__file__).resolve().parents[1] / "top2000/app.py").read_text())
node = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "artist_insights")
scope = {"normalize_artist": lambda s: s.lower(), "comparison_key": comparison_key}
exec(compile(ast.Module(body=[node], type_ignores=[]), "<artist_insights>", "exec"), scope)
aggregate = scope["artist_insights"]

class ArtistStatsTest(unittest.TestCase):
    def test_loaded_editions_and_unique_tracks(self):
        def track(title, position, artist="example"):
            return {"_artist": artist, "_title": title.lower(), "title": title, "position": position}
        result = aggregate("Example", {1999: [track("Song", 5)], 2000: [track("Other", 2, "other")], 2025: [track("Song", 1), track("Second", 10)]})
        self.assertEqual(result["unique_tracks"], 2)
        self.assertEqual(result["total"], 3)
        self.assertEqual(result["best"], {"position": 1, "year": 2025, "title": "Song"})
        self.assertEqual(result["years"], [{"year": 1999, "count": 1}, {"year": 2000, "count": 0}, {"year": 2025, "count": 2}])
        self.assertEqual(result["tracks"][0]["count"], 2)
        self.assertIsNone(aggregate("Missing", {})["best"])
