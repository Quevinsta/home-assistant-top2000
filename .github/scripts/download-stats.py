"""Summarize public GitHub release-asset downloads, not installations."""
import datetime
import io
from zipfile import ZipFile
import json
import os
import subprocess
from pathlib import Path

repo = os.environ["GITHUB_REPOSITORY"]
filename = json.loads(Path("hacs.json").read_text(encoding="utf-8"))["filename"]
pages = json.loads(subprocess.check_output([
    "gh", "api", "--paginate", "--slurp",
    f"repos/{repo}/releases?per_page=100"
]))
rows = []
for release in (r for page in pages for r in page):
    if release["draft"]:
        continue
    assets = [a for a in release["assets"] if a["name"] == filename]
    rows.append({
        "version": release["tag_name"],
        "prerelease": release["prerelease"],
        "downloads": sum(a["download_count"] for a in assets) if assets else None,
    })
stable = sum(r["downloads"] or 0 for r in rows if not r["prerelease"])
beta = sum(r["downloads"] or 0 for r in rows if r["prerelease"])
today = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
snapshot = {"date": today, "asset": filename, "total": stable + beta,
            "stable": stable, "prerelease": beta, "releases": rows}
Path("download-stats.json").write_text(json.dumps(snapshot, indent=2) + "\n", encoding="utf-8")
with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
    summary.write(f"## GitHub asset downloads – {today}\n\n")
    summary.write(f"Total: **{stable + beta}** | Stable: **{stable}** | Prerelease: **{beta}**\n\n")
    summary.write("| Version | Channel | Downloads |\n|---|---|---:|\n")
    for row in rows:
        count = row["downloads"] if row["downloads"] is not None else "Not measured"
        channel = "Prerelease" if row["prerelease"] else "Stable"
        summary.write(f"| {row['version']} | {channel} | {count} |\n")
    for days in (1, 7, 30):
        past = (datetime.date.fromisoformat(today) - datetime.timedelta(days=days)).isoformat()
        try:
            listing = json.loads(subprocess.check_output([
                "gh", "api", f"repos/{repo}/actions/artifacts?name=download-stats-{past}&per_page=100"
            ]))
            available = [a for a in listing["artifacts"] if not a["expired"]]
            if not available:
                summary.write(f"\n{days}-day change: not yet available.\n")
                continue
            artifact = max(available, key=lambda a: a["created_at"])
            data = subprocess.check_output(["gh", "api", f"repos/{repo}/actions/artifacts/{artifact['id']}/zip"])
            with ZipFile(io.BytesIO(data)) as archive:
                old = json.loads(archive.read("download-stats.json"))
            summary.write(f"\n{days}-day change: **{snapshot['total'] - old['total']:+d}** downloads.\n")
        except (subprocess.CalledProcessError, KeyError, ValueError, OSError):
            summary.write(f"\n{days}-day change: unavailable.\n")
    summary.write("\nDownloads include updates and repeat downloads; app installations are not measured.\n")
