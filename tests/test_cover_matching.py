import re
import unittest
from top2000.cover_matching import select_artwork


def norm(value):
    return re.sub(r"[^a-z0-9]", "", str(value or "").lower())


def row(artist, title, name):
    return {"artistName": artist, "trackName": title,
            "artworkUrl100": "https://is1-ssl.mzstatic.com/"+name+"/100x100bb.jpg"}


class CoverMatchingTests(unittest.TestCase):
    def choose(self, artist, title, rows, **kwargs):
        return select_artwork(artist, title, rows, norm, norm, **kwargs)

    def test_whoomp_short_title(self):
        rows = [row("Karaoke Band", "Whoomp! There It Is", "wrong"),
                row("Tag Team", "Whoomp! (There It Is)", "original"),
                row("TAG TEAM", "Whoomp! There It Is (Radio Edit)", "edit")]
        self.assertIn("/original/300x300bb.jpg", self.choose("Tag team", "Whoomp", rows))
        self.assertIsNone(self.choose("Tag Team", "Whoomp", rows, exact_only=True))

    def test_ambiguous_and_substring_rejected(self):
        rows = [row("Tag Team", "Whoomp There It Is", "a"),
                row("Tag Team", "Whoomp Another Song", "b")]
        self.assertIsNone(self.choose("Tag Team", "Whoomp", rows))
        self.assertIsNone(self.choose("Tag Team", "Whoomp", [row("Tag Team", "Whoomping", "a")]))
        self.assertIsNone(self.choose("Tag Team", "Whoomp", [row("Other", "Whoomp There It Is", "a")]))
        self.assertIsNone(self.choose("Artist", "Love", [row("Artist", "Love Forever", "a")]))

    def test_exact_wins_and_release_suffix(self):
        rows = [row("Artist", "Long Song Another", "wrong"),
                row("Artist", "Long Song (Radio Edit)", "right")]
        self.assertIn("/right/", self.choose("Artist", "Long Song", rows))
        self.assertIn("/right/", self.choose("Artist", "Long Song!", rows, exact_only=True))


if __name__ == "__main__":
    unittest.main()
