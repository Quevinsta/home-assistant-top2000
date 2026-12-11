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
