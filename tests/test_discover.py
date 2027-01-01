"""Discover archive matches, cross-language daily selection and payload validation."""
import ast
import importlib.util
from pathlib import Path
import unittest
from datetime import date
from test_edition_matching import scope, row, rankings

ROOT = Path(__file__).resolve().parents[1]
tree = ast.parse((ROOT / "top2000/app.py").read_text())
func = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "archive_track_history")
exec(compile(ast.Module(body=[func], type_ignores=[]), "<archive>", "exec"), scope)

# Extract the pure selection expression independently of the HA runtime.
tree = ast.parse((ROOT / "custom_components/top2000/discover.py").read_text())
rank = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "daily_rank")
exec(compile(ast.Module(body=[rank], type_ignores=[]), "<daily>", "exec"))
spec = importlib.util.spec_from_file_location("discover_api", ROOT / "custom_components/top2000/api.py")
api = importlib.util.module_from_spec(spec)
spec.loader.exec_module(api)


class DiscoverTest(unittest.TestCase):
    def test_archive_includes_old_tracks_and_rejects_collisions(self):
        rankings([row("Example", "Another song", 55)],
                 [row("Example", "Song", 100), row("Example", "Duplicate", 24), row("Example", "Duplicate", 25)])
        result = scope["archive_track_history"]("Example", "Song")
        self.assertEqual(result["history"], [{"year": 2025, "position": 100}])
        self.assertEqual(result["years"], [2025, 2026])
        self.assertEqual(scope["archive_track_history"]("Example", "Duplicate")["ambiguous_years"], [2025])
        self.assertEqual(scope["archive_track_history"]("Example", "Song (Live)")["history"], [])
        self.assertEqual(api.valideer("track-history", result), result)
        with self.assertRaises(ValueError):
            api.valideer("track-history", {**result, "history": [{"year": 2025, "position": 0}]})

    def test_daily_stable_and_changes(self):
        self.assertEqual(daily_rank(date(1970, 1, 1)), 822)
        self.assertEqual(daily_rank(date(1970, 1, 2)), 959)
        self.assertNotEqual(daily_rank(date(2026, 12, 31)), daily_rank(date(2027, 1, 1)))
