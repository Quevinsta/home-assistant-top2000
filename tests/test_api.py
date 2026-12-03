import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("top2000_api", Path(__file__).resolve().parents[1] / "custom_components/top2000/api.py")
api = importlib.util.module_from_spec(spec)
spec.loader.exec_module(api)

class ApiTests(unittest.TestCase):
    def test_geldige_antwoorden(self):
        for pad, data in {
            "health": {"database_loaded": False, "radio_connected": True},
            "nowplaying": {"connected": False, "playing_music": False},
            "countdown": {"text": "21D 00U"},
            "program": {"program_available": False},
            "test": {"artist": "Testartiest", "title": "Testnummer"},
        }.items():
            with self.subTest(pad=pad):
                self.assertEqual(api.valideer(pad, data), data)

    def test_ongeldige_antwoorden(self):
        for data in (None, [], {}, {"connected": "false", "playing_music": False}):
            with self.subTest(data=data):
                with self.assertRaises(ValueError):
                    api.valideer("nowplaying", data)

if __name__ == "__main__":
    unittest.main()
