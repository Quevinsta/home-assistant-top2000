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
