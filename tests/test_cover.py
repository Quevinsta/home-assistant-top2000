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

    def test_live_cover_stays_same_until_track_changes(self):
        first = dict(artist="Artist", title="Song", playing_music=True)
        other = dict(artist="Artist", title="Other", playing_music=True)
        with patch.object(server, "live_cover_selection", {"key": None, "url": None}), \
                patch.object(server, "cover_url", side_effect=[None, "first", "official", None, "other", "official"]):
            self.assertIsNone(server.live_cover_url(first))
            self.assertEqual(server.live_cover_url(first), "first")
            self.assertEqual(server.live_cover_url(dict(first, artist="ARTIST")), "first")
            self.assertIsNone(server.live_cover_url(other))
            self.assertEqual(server.live_cover_url(other), "other")
            self.assertIsNone(server.live_cover_url(dict(other, playing_music=False)))
            self.assertEqual(server.live_cover_url(first), "official")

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
            self.assertEqual(list(server.cover_jobs), ["a|100", "a|99", "a|98", "a|97", "a|96", "a|95"])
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

    def test_artwork_bytes_cached_and_served_locally(self):
        image = b"\xff\xd8\xfftest\xff\xd9"
        url = "https://is1-ssl.mzstatic.com/image/example.jpg"
        response = Mock(status_code=200, headers={"Content-Type": "image/jpeg"})
        response.iter_content.return_value = [image]
        manager = Mock()
        manager.__enter__ = Mock(return_value=response)
        manager.__exit__ = Mock(return_value=False)
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(server, "DATA_DIR", pathlib.Path(directory)), patch.object(server.requests, "get", return_value=manager) as get:
                server.cache_artwork(url)
                ident = server.local_cover_id(url)
                self.assertIsNotNone(ident)
                server.cache_artwork(url)
                get.assert_called_once()
                client = server.app.test_client()
                result = client.get("/artwork/" + ident)
                self.assertEqual(result.status_code, 200)
                self.assertEqual(result.data, image)
                result.close()
                self.assertEqual(client.get("/artwork/not-an-id").status_code, 404)
                self.assertEqual(client.get("/artwork/" + "a"*64).status_code, 404)

    def test_artwork_rejects_untrusted_hosts_and_oversized_downloads(self):
        for url in ("http://is1.mzstatic.com/a", "https://evil.example/a",
                    "https://is1.mzstatic.com.evil.example/a", "https://user@is1.mzstatic.com/a"):
            self.assertIsNone(server.artwork_id(url))
        url = "https://is1.mzstatic.com/example.jpg"
        response = Mock(status_code=200, headers={"Content-Type":"image/jpeg"})
        response.iter_content.return_value = [b"x" * (server.MAX_COVER_BYTES + 1)]
        manager = Mock()
        manager.__enter__ = Mock(return_value=response)
        manager.__exit__ = Mock(return_value=False)
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(server, "DATA_DIR", pathlib.Path(directory)), patch.object(server.requests, "get", return_value=manager):
                server.cache_artwork(url)
                self.assertIsNone(server.local_cover_id(url))

    def test_retry_legacy_negative_cache_and_second_query(self):
        import time
        with tempfile.TemporaryDirectory() as directory:
            path = pathlib.Path(directory)
            empty, found = Mock(), Mock()
            empty.json.return_value = {"results": []}
            found.json.return_value = {"results": [{"artistName": "Tag Team", "trackName": "Whoomp! (There It Is)", "artworkUrl100": "https://is1-ssl.mzstatic.com/example/100x100bb.jpg"}]}
            key = "tagteam|whoomp"
            server.cover_cache[key] = {"url": None, "expires": time.time() + 86400}
            with patch.object(server, "DATA_DIR", path), patch.object(server, "COVER_FILE", path/"cover_cache.json"), patch.object(server.requests, "get", side_effect=[empty, found]) as get, patch.object(server, "cache_artwork"):
                self.assertIsNone(server.cover_url("Tag team", "Whoomp"))
                server.fetch_cover(*server.next_cover_job())
                self.assertEqual(get.call_count, 2)
                self.assertEqual(server.cover_url("Tag team", "Whoomp"), "https://is1-ssl.mzstatic.com/example/300x300bb.jpg")

class ScheduleMergeTests(unittest.TestCase):
    def test_midnight_and_authoritative_overlap(self):
        from datetime import datetime, timedelta
        midnight = datetime(2026,12,14,tzinfo=server.TZ)
        def row(start,end,name):
            return dict(start=midnight+timedelta(hours=start),end=midnight+timedelta(hours=end),name=name)
        old = [row(-2,0,"Evening"),row(0,3,"Old"),row(3,6,"Next")]
        incoming = [row(0,3,"New")]
        self.assertEqual([x["name"] for x in server.merge_schedule(old,incoming,midnight)],
                         ["New","Next"])

    def test_program_api_uses_corrected_current_and_upcoming_presenters(self):
        from datetime import datetime
        payload = {"success": True, "data": [
            {"startdatetime": "2026-12-26T14:00:00+01:00",
             "stopdatetime": "2026-12-26T16:00:00+01:00",
             "title": "NPO Radio 2 Top 2000", "presenters": [{"name": "Jorien Renkema"}]},
            {"startdatetime": "2026-12-26T16:00:00+01:00",
             "stopdatetime": "2026-12-26T18:00:00+01:00",
             "title": "NPO Radio 2 Top 2000", "presenters": [{"name": "Other"}]},
        ]}
        schedule = server.parse_schedule(payload)
        with patch.object(server, "program_schedule", schedule):
            result = server.program_data(datetime(2026, 12, 26, 14, 52, tzinfo=server.TZ))
            self.assertEqual(result["dj_name"], "Paul Rabbering")
            self.assertEqual(result["next_dj"], "Ruud de Wild")
            self.assertEqual(result["program_start"], "2026-12-26T14:00:00+01:00")
            self.assertEqual(server.program_data(datetime(2026, 12, 26, 16, tzinfo=server.TZ))["dj_name"], "Ruud de Wild")
