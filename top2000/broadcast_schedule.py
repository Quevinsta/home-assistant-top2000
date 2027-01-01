"""Official hourly schedule, separate from inferred live progress.

Source: https://cms-assets.nporadio.nl/npoRadio2/NPORADIO2TOP2000-2026.pdf?v=1797239189
Only factual rank boundaries are stored, not the PDF or its artwork.
"""
from datetime import datetime, timedelta
from io import BytesIO
import re
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Europe/Amsterdam")
OFFICIAL_PDF_URLS = {2026: "https://cms-assets.nporadio.nl/npoRadio2/NPORADIO2TOP2000-2026.pdf?v=1797239189"}
MAX_PDF_BYTES = 5 * 1024 * 1024

# First rank in each of the 168 consecutive hourly blocks, December 25–31.
OFFICIAL_HOURS = {
    2026: [
        2000, 1988, 1972, 1957, 1943, 1929, 1913, 1900, 1888, 1876, 1864, 1851, 1838, 1825, 1813, 1802, 1790, 1777, 1765, 1753, 1739, 1724, 1710, 1698,
        1684, 1671, 1656, 1642, 1627, 1615, 1605, 1594, 1582, 1572, 1560, 1548, 1536, 1525, 1515, 1502, 1489, 1476, 1464, 1451, 1439, 1427, 1415, 1402,
        1390, 1376, 1362, 1348, 1334, 1321, 1307, 1294, 1283, 1271, 1259, 1247, 1234, 1222, 1212, 1200, 1188, 1177, 1165, 1152, 1140, 1127, 1115, 1105,
        1093, 1079, 1066, 1053, 1040, 1026, 1012, 1000, 989, 977, 966, 955, 947, 934, 921, 910, 900, 889, 877, 867, 854, 841, 829, 814,
        802, 788, 774, 766, 752, 739, 725, 712, 700, 691, 680, 670, 661, 648, 636, 625, 614, 601, 588, 575, 563, 551, 539, 526,
        514, 501, 489, 479, 467, 454, 443, 433, 421, 410, 400, 390, 381, 369, 358, 349, 336, 325, 313, 302, 290, 278, 267, 254,
        242, 230, 217, 207, 194, 182, 173, 163, 153, 142, 132, 120, 110, 100, 90, 81, 71, 59, 50, 41, 32, 24, 16, 9,
    ],
}


def build_schedule(year, first_ranks):
    """Reject incomplete, reversed or duplicate hour boundaries."""
    if (len(first_ranks) != 168 or first_ranks[0] != 2000
            or any(type(rank) is not int or not 1 <= rank <= 2000 for rank in first_ranks)
            or any(a <= b for a, b in zip(first_ranks, first_ranks[1:]))):
        raise ValueError("Invalid official broadcast schedule")
    start = datetime(year, 12, 25, tzinfo=TZ)
    result = {}
    for hour, (first, following) in enumerate(zip(first_ranks, [*first_ranks[1:], 0])):
        block_start = start + timedelta(hours=hour)
        block_end = block_start + timedelta(hours=1)
        for rank in range(first, following, -1):
            result[rank] = (block_start, block_end)
    if set(result) != set(range(1, 2001)):
        raise ValueError("Incomplete official broadcast schedule")
    return result


def schedule_for(year):
    if year not in OFFICIAL_HOURS:
        return {}
    return build_schedule(year, OFFICIAL_HOURS[year])

def parse_schedule_text(year, text):
    """Extract rank boundaries only; reject any missing or reordered entries."""
    starts = []
    pending = False
    expected_rank = 2000
    edition_seen = False
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        edition = re.fullmatch(r"Editie (\d{4})", line)
        if edition:
            if int(edition[1]) != year:
                raise ValueError("Wrong schedule edition")
            edition_seen = True
            continue
        header = re.fullmatch(r"(\d+) december (\d+)\.00-(\d+)\.00 uur", line)
        if header:
            day, hour, end = map(int, header.groups())
            index = len(starts)
            if pending or index >= 168 or (day, hour, end) != (25+index//24, index%24, (index+1)%24):
                raise ValueError("Invalid hour order")
            pending = True
            continue
        rank_match = re.match(r"^(\d{1,4})\s+\S", line)
        if not rank_match or int(rank_match[1]) != expected_rank or (not starts and not pending):
            raise ValueError("Invalid rank order")
        if pending:
            starts.append(expected_rank)
            pending = False
        expected_rank -= 1
    if pending or expected_rank != 0 or not edition_seen:
        raise ValueError("Incomplete PDF schedule")
    build_schedule(year, starts)
    return starts


def download_schedule(year, url=None):
    """Read an official NPO PDF, with bounded download and page count."""
    from pypdf import PdfReader
    import requests
    url = url or OFFICIAL_PDF_URLS[year]
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or parsed.netloc != 'cms-assets.nporadio.nl' or not parsed.path.lower().endswith('.pdf'):
        raise ValueError('Untrusted PDF URL')
    raw = bytearray()
    with requests.get(url, stream=True, timeout=(5, 15), allow_redirects=False) as response:
        if response.status_code != 200:
            raise ValueError("Download not available")
        for chunk in response.iter_content(chunk_size=65536):
            raw.extend(chunk)
            if len(raw) > MAX_PDF_BYTES:
                raise ValueError("PDF exceeds size limit")
    if not raw.startswith(b"%PDF-"):
        raise ValueError("Not a PDF")
    reader = PdfReader(BytesIO(raw))
    if reader.is_encrypted or not 1 <= len(reader.pages) <= 14:
        raise ValueError("Unexpected PDF")
    return parse_schedule_text(year, "\n".join(page.extract_text() for page in reader.pages))
