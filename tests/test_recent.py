import importlib.util
import pathlib
import unittest
from unittest.mock import AsyncMock

spec = importlib.util.spec_from_file_location("recent", pathlib.Path(__file__).resolve().parents[1] / "custom_components/top2000/recent.py")
recent = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recent)

def live(rank=100, year=2026, **changes):
    return dict({"phase":"live","mode":"live","ranking_active":True,"connected":True,
                 "matched":True,"playing_music":True,"year":year,"list_year":year,
                 "position":rank,"artist":"Artist","title":str(rank)}, **changes)

class RecentTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.store = AsyncMock()
        self.store.async_load.return_value = None
        self.history = recent.RecentHistory(self.store)
        await self.history.load()

    async def test_completed_only_and_limit(self):
        self.assertEqual(await self.history.update(live()), [])
        for rank in (99,98,97,96):
            result = await self.history.update(live(rank))
        self.assertEqual([t["position"] for t in result], [97,98,99])

    async def test_completed_movement_is_edition_specific_and_survives_restart(self):
        await self.history.update(live(100, previous_position=125, position_change=999))
        await self.history.update(live(99, previous_position=80))
        await self.history.update(live(98, new_since_previous=True))
        await self.history.update(live(97, previous_position=True))
        await self.history.update(live(96))
        rows = self.history.completed()
        self.assertNotIn("position_change", rows[0])
        self.assertTrue(rows[1]["new_since_previous"])
        self.assertEqual(rows[2]["position_change"], -19)
        self.assertEqual(rows[3]["position_change"], 25)
        self.store.async_load.return_value = self.history.state
        await self.history.load()
        self.assertEqual(self.history.completed(), rows)
        await self.history.update(live(2000, 2027))
        self.assertEqual(self.history.completed(), [])

    async def test_duplicate_and_rewind(self):
        await self.history.update(live())
        await self.history.update(live(99))
        for rank in (99,100,101):
            self.assertEqual([t["position"] for t in await self.history.update(live(rank))], [100])
        self.assertEqual(self.store.async_save.await_count, 2)

    async def test_invalid_and_test_mode(self):
        await self.history.update(live())
        for changes in ({"mode":"test"},{"phase":"before"},{"connected":False},
                        {"matched":False},{"playing_music":False},{"ranking_active":False},
                        {"list_year":2025},{"position":0},{"title":""}):
            self.assertEqual(await self.history.update(live(99, **changes)), [])
        self.assertEqual(self.store.async_save.await_count, 1)

    async def test_restart(self):
        await self.history.update(live())
        await self.history.update(live(99))
        self.store.async_load.return_value = self.history.state
        restarted = recent.RecentHistory(self.store)
        await restarted.load()
        self.assertEqual([t["position"] for t in await restarted.update(live(98))], [99,100])

    async def test_new_edition(self):
        await self.history.update(live())
        await self.history.update(live(99))
        self.assertEqual(await self.history.update(live(2000,2027)), [])
        self.assertEqual(await self.history.update(live(98,2026)), [])
        self.assertEqual([t["year"] for t in await self.history.update(live(1999,2027))], [2027])

    async def test_failed_save_retries(self):
        await self.history.update(live())
        self.store.async_save.side_effect = OSError()
        with self.assertRaises(OSError):
            await self.history.update(live(99))
        self.assertEqual(self.history.state["current"]["position"],100)
        self.store.async_save.side_effect = None
        self.assertEqual([t["position"] for t in await self.history.update(live(99))], [100])

    async def test_legacy_storage(self):
        self.store.async_load.return_value = [{"year":2026,"position":100}]
        await self.history.load()
        self.assertEqual(await self.history.update(live(99)), [])

    async def test_timeline_gaps_and_timestamp(self):
        await self.history.update(live(2000, cover_url="https://example.invalid/cover.jpg"))
        await self.history.update(live(1997))
        await self.history.update(live(1998))
        await self.history.update(live(1996, mode="test"))
        await self.history.update(live(1))
        page = self.history.page()
        self.assertEqual(page["count"], 3)
        self.assertEqual([t["position"] for t in page["tracks"]], [1,1997,2000])
        self.assertTrue(page["tracks"][0]["observed_at"].endswith("+00:00"))
        self.assertEqual(page["tracks"][-1]["cover_url"], "https://example.invalid/cover.jpg")

    async def test_paging_restart_and_new_edition(self):
        for rank in range(2000, 1970, -1):
            await self.history.update(live(rank))
        page = self.history.page(25)
        self.assertEqual(len(page["tracks"]), 5)
        self.assertEqual(page["offset"], 25)
        self.assertEqual(self.history.page(2000), page)
        self.store.async_load.return_value = self.history.state
        restored = recent.RecentHistory(self.store)
        await restored.load()
        self.assertEqual(restored.page(25), page)
        await restored.update(live(2000, 2027))
        self.assertEqual(restored.page()["count"], 1)
        self.assertEqual(restored.page()["year"], 2027)

    async def test_migration(self):
        self.store.async_load.return_value = {
            "current": recent.track_from_live(live(99)),
            "tracks": [recent.track_from_live(live(100))],
        }
        await self.history.load()
        self.assertEqual([t["observed_at"] for t in self.history.page()["tracks"]], [None,None])
        await self.history.update(live(98,cover_url="javascript:alert(1)"))
        self.assertEqual(self.history.page()["count"], 3)
        self.assertNotIn("cover_url", self.history.page()["tracks"][0])

    async def test_malformed_storage(self):
        self.store.async_load.return_value = {
            "current": recent.track_from_live(live(99)),
            "tracks": [None, {"position": 100}],
            "timeline": "invalid",
        }
        await self.history.load()
        self.assertEqual(self.history.page()["count"], 0)
        self.assertEqual([t["position"] for t in await self.history.update(live(98))], [99])
        self.assertEqual(self.history.page()["count"], 1)

    async def test_extended_completed_preserves_legacy_and_excludes_current(self):
        for rank in range(2000, 1940, -1):
            await self.history.update(live(rank))
        self.assertEqual(len(self.history.state["tracks"]), 3)
        self.assertEqual([x["position"] for x in self.history.completed()], list(range(1942, 1992)))
        self.store.async_load.return_value = self.history.state
        await self.history.load()
        self.assertEqual(len(self.history.completed()), 50)
        await self.history.update(live(2000, 2027))
        self.assertEqual(self.history.completed(), [])


class ListeningSummaryTests(unittest.TestCase):
    def test_only_completed_observed_tracks(self):
        state = recent.advance(None, live(100))
        state = recent.advance(state, live(98))
        votes = [{"id":"v","tracks":[{"position":100},{"position":99},{"position":98}]}]
        self.assertEqual(recent.listening_summary(state,votes,2026), {"v":1})
        self.assertEqual(recent.listening_summary(state,votes,2025), {"v":0})
        favorites = [{"id":"f","items":[{"artist":"Artist","title":""},{"artist":"Artist","title":"100"}]}]
        self.assertEqual(recent.listening_summary(state,favorites,2026,favorites=True), {"f":1})

class WrappedTests(unittest.TestCase):
    def test_only_observed_ranks_and_local_midnight(self):
        from datetime import datetime, timezone
        state = recent.advance(None, live(2000, artist="ABBA"), "2026-12-24T23:01:00+00:00")
        state = recent.advance(state, live(1999, artist="Abba", mode="test"))
        state = recent.advance(state, live(1997, artist="Abba"), "2026-12-25T23:01:00+00:00")
        state = recent.advance(state, live(1998, artist="Missed"))
        state = recent.advance(state, live(1997, artist="Duplicate"))
        result = recent.wrapped_report(state, 2026, now=datetime(2026,12,26,tzinfo=timezone.utc))
        self.assertEqual(result["observed_count"], 2)
        self.assertEqual(result["coverage"], .1)
        self.assertEqual(result["best_track"]["position"], 1997)
        self.assertEqual(result["top_artists"], [{"artist":"Abba","count":2}])
        self.assertEqual([d["count"] for d in result["days"]], [1,1,0,0,0,0,0])
        self.assertEqual(result["status"], "live")

    def test_final_track_and_archive_after_rollover(self):
        from datetime import datetime, timezone
        state = recent.advance(None, live(3), "2026-12-31T22:50:00+00:00")
        state = recent.advance(state, live(1), "2026-12-31T22:55:00+00:00")
        after = datetime(2027,1,1,tzinfo=timezone.utc)
        result = recent.wrapped_report(state, 2026, now=after)
        self.assertEqual(result["status"], "finished")
        self.assertEqual(result["observed_count"], 2)
        self.assertEqual(result["best_track"]["position"], 1)
        state = recent.advance(state, live(2000,2027), "2027-12-24T23:01:00+00:00")
        archived = recent.wrapped_report(recent.migrate(state), 2026, now=after)
        self.assertEqual(archived["observed_count"], 2)
        self.assertEqual(archived["years"], [2027,2026])
        self.assertEqual(recent.wrapped_report(state,2027)["observed_count"],1)

    def test_empty_and_migrated_timestamp(self):
        from datetime import datetime, timezone
        now = datetime(2026,12,18,tzinfo=timezone.utc)
        empty = recent.wrapped_report(None, 2026, now=now)
        self.assertEqual(empty["status"], "countdown")
        self.assertEqual(empty["observed_count"], 0)
        self.assertIsNone(empty["best_track"])
        old = {"current":recent.track_from_live(live(100)), "tracks":[recent.track_from_live(live(101))]}
        result = recent.wrapped_report(old,2026)
        self.assertEqual(result["observed_count"],2)
        self.assertEqual(result["timestamped_count"],0)
        self.assertIsNone(result["first_observed"])

    def test_vote_snapshot_not_inferred_from_rank(self):
        state = recent.advance(None, live(100))
        state = recent.advance(state, live(98))
        votes = {"ready":True,"year":2026,"lists":[{"label":"Example","tracks":[
            {"position":100},{"position":99},{"position":98},{"position":None}]}]}
        result = recent.wrapped_report(state,2026,votes)
        self.assertEqual(result["votes"],[{"label":"Example","total":4,"matched":3,"observed":2}])
        self.assertEqual(recent.wrapped_report(state,2025,votes)["votes"],[])
        next_state = recent.advance(state, live(2000,2027))
        self.assertEqual(recent.wrapped_report(next_state,2026,votes)["votes"],[])
