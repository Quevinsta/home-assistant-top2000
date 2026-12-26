"""Edition-specific official Top 2000 presenter schedules."""

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Europe/Amsterdam")

# NPO's published 2026 presenter schedule, repeated each day of the edition.
# The separate broadcasts API can contain conflicting presenter names.
# Source: https://www.nporadio2.nl/top2000/veelgestelde-vragen
PRESENTERS_2026 = (
    "Tim Op het Broek",
    "Tannaz Hajeby",
    "Klaas van Kruistum",
    "Jorien Renkema",
    "Daniel Lippens & Roelof de Vries",
    "Bart Arens",
    "Annemieke Schollaardt",
    "Paul Rabbering",
    "Ruud de Wild",
    "Jeroen van Inkel",
    "Emmely de Wilt",
    "Morad El Ouakili",
)


def official_presenter(start, end, title, api_presenter):
    """Correct conflicting guide data for verified 2026 Top 2000 slots only."""
    start, end = start.astimezone(TZ), end.astimezone(TZ)
    edition_start = datetime(2026, 12, 25, tzinfo=TZ)
    edition_end = datetime(2027, 1, 1, tzinfo=TZ)
    if (
        edition_start <= start < end <= edition_end
        and " ".join(title.casefold().split()) == "npo radio 2 top 2000"
        and start.hour % 2 == 0
        and start.minute == start.second == start.microsecond == 0
        and end - start == timedelta(hours=2)
    ):
        return PRESENTERS_2026[start.hour // 2]
    return api_presenter
