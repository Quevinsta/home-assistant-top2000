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

    async def test_live_intermission_retains_cursor_and_queue_after_restart(self):
        upcoming = [{"position": 1999, "artist": "Next", "title": "Song", "position_change": 2},
                    {"position": 1998, "artist": "Later", "title": "Song"}]
        first = live(2000, next_tracks_extended=upcoming, metadata_status="music")
        await self.history.update(first)
        self.assertEqual(self.history.ranking_snapshot(first)["ranking_played"], 0)
        self.assertEqual(self.history.completed(), [])
        for status in ("program", "news", "advertisement"):
            gap = live(None, playing_music=False, matched=False, artist=None, title=None,
                       metadata_status=status, next_tracks_extended=[])
            await self.history.update(gap)
            result = self.history.ranking_snapshot(gap)
            self.assertEqual(result["last_position"], 2000)
            self.assertEqual(result["ranking_played"], 1)
            self.assertEqual(result["next_tracks_extended"], upcoming)
            self.assertEqual(result["next_position"], 1999)
            self.assertNotIn("position", result)
            self.assertEqual([x["position"] for x in self.history.completed()], [2000])
        self.store.async_load.return_value = self.history.state
        await self.history.load()
        self.assertEqual(self.history.ranking_snapshot(gap), result)
        await self.history.update(live(1999, metadata_status="music", next_tracks_extended=upcoming[1:]))
        self.assertEqual([x["position"] for x in self.history.completed()], [2000])
        self.assertEqual(self.history.ranking_snapshot(live(1999))["ranking_played"], 1)
        self.assertEqual(self.history.ranking_snapshot(live(None, year=2027)), {})
        self.assertEqual(self.history.ranking_snapshot(live(None, phase="countdown")), {})

    async def test_unknown_does_not_invent_completion_and_same_track_resumes(self):
        await self.history.update(live(100, metadata_status="music"))
        unknown = live(None, playing_music=False, matched=False, metadata_status="unknown")
        await self.history.update(unknown)
        self.assertEqual(self.history.completed(), [])
        self.assertEqual(self.history.ranking_snapshot(unknown)["last_position"], 100)
        await self.history.update(live(None, connected=False, playing_music=False, metadata_status="program"))
        self.assertEqual(self.history.completed(), [])
        await self.history.update(live(None, playing_music=False, matched=False, metadata_status="program"))
        self.assertEqual([x["position"] for x in self.history.completed()], [100])
        await self.history.update(live(100, metadata_status="music"))
        self.assertEqual(self.history.completed(), [])
        self.assertEqual(self.history.page()["count"], 1)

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

    async def test_recent_display_fills_missed_1859_without_faking_timeline(self):
        for rank in [1860, 1858, 1857]:
            await self.history.update(live(rank))
        prior = [{"position": p, "artist": "Artist", "title": str(p)}
                 for p in (1857, 1858, 1859, 1860)]
        prior[2].update(artist="Taylor Swift", title="Blank Space (Taylor's Version)",
                        previous_position=1900)
        await self.history.update(live(1856, preceding_rankings=prior))
        rows = self.history.completed_display(3)
        self.assertEqual([r["position"] for r in rows], [1857, 1858, 1859])
        self.assertTrue(rows[2]["inferred"])
        self.assertEqual(rows[2]["position_change"], 41)
        self.assertNotIn("inferred", rows[0])
        self.assertNotIn(1859, [r["position"] for r in self.history.page()["tracks"]])
        self.assertNotIn(1859, [r["position"] for r in self.history.completed()])
        votes = [{"id":"v","tracks":[{"position":1859}]}]
        self.assertEqual(recent.listening_summary(self.history.state,votes,2026), {"v":0})
        self.store.async_load.return_value = self.history.state
        await self.history.load()
        self.assertEqual(self.history.completed_display(3), rows)
        gap = live(None, playing_music=False, matched=False, metadata_status="program")
        await self.history.update(gap)
        self.assertEqual([r["position"] for r in self.history.completed_display(4)], [1856,1857,1858,1859])
        await self.history.update(live(2000,2027))
        self.assertEqual(self.history.completed_display(), [])

    async def test_recent_display_rejects_future_test_and_invalid_rows(self):
        rows = [{"position": p, "artist": "Artist", "title": str(p)} for p in (98,99,100,101,151)]
        await self.history.update(live(100, preceding_rankings=rows))
        self.assertEqual([x["position"] for x in self.history.completed_display()], [101])
        await self.history.update(live(90, mode="test", preceding_rankings=rows))
        self.assertEqual([x["position"] for x in self.history.completed_display()], [101])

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

class MetadataOutageTests(unittest.TestCase):
    def test_delayed_program_and_fuzzy_match_do_not_advance(self):
        first = recent.advance(None, live(100))
        gap = live(None, playing_music=False, matched=False, metadata_status="program", playlist_delayed=True)
        self.assertEqual(recent.advance(first, gap), first)
        guess = live(99, playlist_delayed=True, match_method="fuzzy")
        self.assertEqual(recent.advance(first, guess), first)
        actual = recent.advance(first, live(98, playlist_delayed=True, match_method="exact"))
        self.assertEqual(actual["current"]["position"], 98)
        self.assertEqual([x["position"] for x in actual["timeline"]], [98,100])
