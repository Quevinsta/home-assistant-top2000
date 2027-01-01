"""Prevent app update notes from drifting away from the release history."""
import json
from pathlib import Path
import unittest

import yaml

ROOT = Path(__file__).resolve().parents[1]


class AppChangelogTests(unittest.TestCase):
    def test_app_changelogs_match_release_history(self):
        for name in ("CHANGELOG.md", "CHANGELOG.en.md"):
            with self.subTest(name=name):
                self.assertEqual(
                    (ROOT / name).read_bytes(),
                    (ROOT / "top2000" / name).read_bytes(),
                    "Run python .github/scripts/sync-app-changelog.py",
                )

    def test_app_changelogs_include_current_version(self):
        config = yaml.safe_load((ROOT / "top2000/config.yaml").read_text())
        manifest = json.loads(
            (ROOT / "custom_components/top2000/manifest.json").read_text()
        )
        version = str(config["version"])
        self.assertEqual(version, manifest["version"])
        for name in ("CHANGELOG.md", "CHANGELOG.en.md"):
            with self.subTest(name=name):
                current = (ROOT / "top2000" / name).read_text().splitlines()[0]
                self.assertTrue(
                    current.startswith(f"## {version} "),
                    f"{name} must start with the current app version",
                )
