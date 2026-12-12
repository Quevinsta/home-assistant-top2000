import importlib.util
import pathlib
import tempfile
import unittest
from unittest.mock import patch, Mock

spec = importlib.util.spec_from_file_location("cover_test", pathlib.Path(__file__).resolve().parents[1] / "top2000/app.py")
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)


class CoverTests(unittest.TestCase):
    def setUp(self):
        server.cover_cache.clear()
        server.cover_pending.clear()
        server.cover_jobs.clear()

    def test_priority_dedup_and_promotion(self):
        server.cover_url("A", "One", priority=1)
        server.cover_url("B", "Two", priority=2)
        server.cover_url("B", "Two")
        server.cover_url("B", "Two")
        self.assertEqual(len(server.cover_jobs), 2)
        self.assertEqual(server.next_cover_job(), ("b|two", "B", "Two"))
        server.cover_url("B", "Two")
        self.assertEqual(len(server.cover_jobs), 1)

    def test_prefetch_only_live_official(self):
        positions = {i: dict(position=i, artist="A", title=str(i)) for i in range(1, 2001)}
        with patch.object(server, "positions", positions), patch.object(server, "list_year", server.YEAR), patch.object(server, "find_track", return_value=(positions[100], 100, "exact")), patch.object(server, "phase", return_value="live"):
            server.prefetch_covers("A", "100")
            self.assertEqual(list(server.cover_jobs), ["a|100", "a|99", "a|98", "a|97"])
            server.cover_jobs.clear()
            with patch.object(server, "phase", return_value="countdown"):
                server.prefetch_covers("A", "100")
                self.assertEqual(list(server.cover_jobs), ["a|100"])

    def test_persistent_hit_negative_and_stale(self):
        with tempfile.TemporaryDirectory() as directory:
            path = pathlib.Path(directory)
            response = Mock()
            response.json.return_value = {"results":[{"artistName":"A","trackName":"One","artworkUrl100":"https://example.invalid/100x100bb.jpg"}]}
            with patch.object(server, "DATA_DIR", path), patch.object(server, "COVER_FILE", path/"cover_cache.json"), patch.object(server.requests, "get", return_value=response):
                server.cover_url("A", "One")
                server.fetch_cover(*server.next_cover_job())
                self.assertEqual(server.cover_url("A", "One"), "https://example.invalid/300x300bb.jpg")
                response.json.return_value = {"results":[]}
                server.cover_url("B", "Two")
                server.fetch_cover(*server.next_cover_job())
                server.cover_cache.clear()
                server.load_cover_cache()
                self.assertIsNone(server.cover_url("B", "Two"))
                self.assertFalse(server.cover_jobs)
                server.cover_cache["a|one"]["expires"] = 0
                self.assertTrue(server.cover_url("A", "One"))
                with patch.object(server.requests, "get", side_effect=OSError):
                    server.fetch_cover(*server.next_cover_job())
                self.assertTrue(server.cover_url("A", "One"))
