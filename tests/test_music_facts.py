import unittest
from unittest.mock import patch
from top2000 import music_facts

class MusicFactsTest(unittest.TestCase):
    def test_exact_title_credit_and_song_context_required(self):
        correct = {"title":"Example Song (Example Band song)", "extract":"Example Song is a single by Example Band, released in 1980."}
        wrong = {"title":"Example Song (Other Band song)", "extract":"Example Song is a song by Other Band."}
        other = {"title":"Example Song", "extract":"Example Song is an album by Example Band."}
        result = music_facts.select_article([correct, wrong, other],"Example Band","Example Song","en")
        self.assertEqual(result["language"], "en")
        self.assertTrue(result["url"].startswith("https://en.wikipedia.org/wiki/"))
        self.assertIsNone(music_facts.select_article([wrong, other],"Example Band","Example Song","en"))
        self.assertIsNone(music_facts.select_article([correct, dict(correct)],"Example Band","Example Song","en"))

    def test_background_fallback_and_cache(self):
        with patch.object(music_facts,"_cache",{}), patch.object(music_facts,"_pending",set()), patch.object(music_facts.requests,"get") as get:
            get.return_value.status_code=200
            get.return_value.json.side_effect=[{"query":{"pages":[]}},{"query":{"pages":[{"title":"Test song","extract":"Test song is a song by Test artist."}]}}]
            result=music_facts.background("Test artist","Test song")
            self.assertEqual(result["language"],"en")
            self.assertEqual(music_facts.background("Test artist","Test song"), result)
            self.assertEqual(get.call_count,2)
