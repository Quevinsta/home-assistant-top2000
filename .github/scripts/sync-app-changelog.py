"""Copy the canonical release history to the Home Assistant app directory."""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[2]

if __name__ == "__main__":
    for name in ("CHANGELOG.md", "CHANGELOG.en.md"):
        shutil.copyfile(ROOT / name, ROOT / "top2000" / name)
