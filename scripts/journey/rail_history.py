"""Reduce station chronologies to dated facts. Free text is never exported."""

from datetime import date
import re

LAST = date(2026, 11, 25)
DATE = re.compile(r"(?<!\S)((?:18|19|20)\d\d)\.(\d\d)\.(\d\d)\.?(?!\d)")
# A specific station's opening or change of name must not turn into a
# statement about an entire line, the owner or another nearby station.
START = re.compile(r"^(?:(?:고속철도)?개통과동시에)?"
                   r"(?:(?:보통역|(?:역원)?(?:무)?배치간이역)(?:으로)?)?영업개시")
HALL = re.compile(r"^(?:현위치(?:로)?|구|신축|신|현)?역사(?:신축|이전신축|개축)?준공")
NAME = re.compile(r"^(?:[가-힣]{1,8}역으로)?역명(?:칭)?(?:변경|개칭)")


def events(text, station):
    # Some records are out of time order. A line can contain unrelated dates,
    # month-only entries and citations. Only accept a full day immediately
    # followed by an explicit description of one of the three events.
    text = " ".join(text.split())
    events = set()
    for match in DATE.finditer(text):
        try:
            day = date(*map(int, match.groups()))
        except ValueError:
            continue
        if not date(1899, 1, 1) <= day <= LAST:
            continue
        action = text[match.end():match.end() + 55].replace(" ", "")
        own = station + "역"
        if START.match(action) or action.startswith(own + "영업개시"):
            tag = 0
        elif HALL.match(action):
            tag = 1
        elif NAME.match(action):
            tag = 2
        else:
            continue
        events.add((int(day.strftime("%Y%m%d")), tag))
    return sorted(events)
