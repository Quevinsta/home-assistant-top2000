"""Exercise the stats collector without accessing GitHub."""
import json
import os
from pathlib import Path
import runpy
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / ".github/scripts/download-stats.py"


class DownloadStatisticsTests(unittest.TestCase):
    def test_counts_only_matching_release_assets_and_excludes_drafts(self):
        releases = [
            {"tag_name": "v1", "draft": False, "prerelease": False, "assets": []},
            {"tag_name": "v2", "draft": False, "prerelease": False, "assets": [
                {"name": "top2000.zip", "download_count": 12},
                {"name": "unrelated.zip", "download_count": 99}]},
            {"tag_name": "v3-beta.1", "draft": False, "prerelease": True, "assets": [
                {"name": "top2000.zip", "download_count": 3}]},
            {"tag_name": "draft", "draft": True, "prerelease": False, "assets": [
                {"name": "top2000.zip", "download_count": 100}]},
        ]

        def fake_api(args):
            if "/releases?" in args[-1]:
                return json.dumps([releases[:2], releases[2:]]).encode()
            if "/actions/artifacts?" in args[-1]:
                return b'{"artifacts": []}'
            raise AssertionError(args)

        previous = Path.cwd()
        with tempfile.TemporaryDirectory() as temp:
            try:
                os.chdir(temp)
                Path("hacs.json").write_text('{"filename":"top2000.zip"}')
                with patch.dict(os.environ, {"GITHUB_REPOSITORY": "example/top2000",
                                               "GITHUB_STEP_SUMMARY": "summary.md"}):
                    with patch("subprocess.check_output", side_effect=fake_api):
                        runpy.run_path(str(SCRIPT), run_name="__main__")
                stats = json.loads(Path("download-stats.json").read_text())
                self.assertEqual((stats["total"], stats["stable"], stats["prerelease"]), (15, 12, 3))
                self.assertIsNone(stats["releases"][0]["downloads"])
                self.assertEqual(len(stats["releases"]), 3)
                summary = Path("summary.md").read_text()
                self.assertIn("Not measured", summary)
                self.assertIn("7-day change: not yet available", summary)
            finally:
                os.chdir(previous)
