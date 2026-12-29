"""Build the HACS release ZIP from tracked integration files only."""
import json
import subprocess
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

domain = sys.argv[1]
root = Path("custom_components") / domain
config = json.loads(Path("hacs.json").read_text(encoding="utf-8"))
filename = config["filename"]
assert config["zip_release"] is True and filename == f"{domain}.zip"
manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
assert manifest["domain"] == domain
files = subprocess.check_output(["git", "ls-files", "-z", "--", str(root)]).decode().split("\0")
paths = sorted(Path(p) for p in files if p)
assert paths and root / "manifest.json" in paths and root / "__init__.py" in paths
with ZipFile(filename, "w", ZIP_DEFLATED, compresslevel=9) as archive:
    for path in paths:
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Unexpected tracked file: {path}")
        archive.write(path, path.relative_to(root).as_posix())
with ZipFile(filename) as archive:
    assert archive.testzip() is None
    assert json.loads(archive.read("manifest.json")) == manifest
    assert set(archive.namelist()) == {p.relative_to(root).as_posix() for p in paths}
print(f"Verified {filename}: {len(paths)} files, version {manifest['version']}")
