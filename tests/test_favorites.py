import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("favorites", pathlib.Path(__file__).resolve().parents[1] / "custom_components/top2000/favorites.py")
f = importlib.util.module_from_spec(spec)
spec.loader.exec_module(f)

class FavoritesTest(unittest.TestCase):
    def setUp(self):
        self.lists = f.clean_lists([{"label":"A","items":[{"artist":"Beyoncé"},{"artist":"Beyonce","title":""}]},{"label":"B","items":[{"artist":"Beyonce","title":"Halo"}]}])
        self.live = {"ranking_active":True,"connected":True,"matched":True,"playing_music":True,"phase":"live","year":2026,"position":100,"list_year":2026,"artist":"Other","title":"Song","next_tracks":[{"position":99,"artist":"Beyonce","title":"Halo"},{"position":97,"artist":"Beyoncé","title":"Other"}]}
    def test_artist_and_track(self):
        self.assertEqual(len(self.lists[0]["items"]),1)
        self.assertEqual([(e["list_name"],e["distance"]) for e in f.events(self.lists,self.live)],[("A",1),("B",1),("A",3)])
    def test_live_only(self):
        for flag in ("ranking_active","connected","matched","playing_music"):
            self.assertEqual(f.events(self.lists,{**self.live,flag:False}),[])
    def test_invalid(self):
        with self.assertRaises(ValueError):
            f.clean_lists([{"label":"","items":[]}])
