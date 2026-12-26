"""Words: a language model reads the plan of an event, alone or with what the city did at earlier events, and answers in numbers.

size: extra people in the fullest hour.   hour: which hour that is.   ring: the streets around the place before that hour.
places: 13 neighborhoods on a plain Saturday, on the day of the concert and on the day of the lantern parade.
"""
import datetime as dt
import json
from pathlib import Path

EVENTS = json.loads((Path(__file__).parent / "data" / "facts.json").read_text(encoding="utf-8"))["events"]
KIND = {"league match": "football, K League 1", "national match": "football, national teams", "friendly match": "football, friendly match",
        "cup final": "football, cup final", "fireworks": "fireworks festival, free", "countdown": "New Year countdown, free",
        "christmas": "Christmas Eve, lights and shops", "halloween": "Halloween night, no organizer", "street concert": "free street concert"}
PLACES = {"Bukchon": "Bukchon Hanok Village", "Jongno, Insadong": "Jongno and Insadong", "Myeongdong": "Myeongdong",
          "Euljiro, DDP": "Euljiro and Dongdaemun Design Plaza", "City Hall": "the area of City Hall", "Hongdae": "Hongdae", "Sinchon": "Sinchon",
          "Gangnam": "the area of Gangnam Station", "Seongsu": "Seongsu-dong", "Yeouido": "Yeouido", "Itaewon": "Itaewon", "Jamsil": "Jamsil",
          "Konkuk": "the area of Konkuk University Station"}                       # the first five are in the center
CENTER = 5
NEWS = {
    "none": "Saturday, 21 March 2026. There is no large event in Seoul on this day and no road is closed.\n",
    "concert": "Saturday, 21 March 2026. Announced for this day: BTS play a free concert on Gwanghwamun Square at 20:00, and police expect up to "
               "260,000 people. Sejong-daero, the road in front of the square, is closed to cars all day. Trains pass Gwanghwamun station without "
               "stopping from 14:00 to 22:00, and City Hall and Gyeongbokgung stations from 15:00 to 22:00. Gyeongbokgung Palace and the National "
               "Palace Museum are closed for the day.\n",
    "lantern": "Saturday, 16 May 2026. Announced for this day: from 19:00 to 21:30 the lantern parade of the Yeondeunghoe festival goes from "
               "Dongguk University by Heunginjimun Gate and along Jongno to Jogyesa Temple, and about 20,000 people walk in it. Jongno is closed "
               "to cars from 13:00 to 03:00 the next day. Buses take other roads and the stops on Jongno are closed.\n",
    # made up as a control: a notice of the same kind that has nothing to do with Seoul
    "busan": "Saturday, 21 March 2026. Announced for this day: a free concert takes place at Gwangalli Beach in Busan at 20:00, and police there "
             "expect up to 260,000 people. The road along the beach is closed to cars all day, and trains pass Gwangan station without stopping "
             "from 14:00 to 22:00. There is no large event in Seoul on this day and no road is closed.\n"}
SEOUL = "The city estimates from mobile phone signals how many people are present in every part of the city in every hour.\n\n"


def thousand(x):
    return f"{round(x, -2 if abs(x) < 20000 else -3):,.0f}"


def date(day):
    return dt.datetime.strptime(day, "%Y%m%d")


def family(r):
    return "match" if "match" in r["event"]["kind"] or r["event"]["kind"] == "cup final" else "night"


def plan(r):
    e, v = r["event"], r["venue"]
    d = date(e["day"])
    s = (f"You forecast how many people an event brings to a place in Seoul. {SEOUL}"
         f"Event: {e['name']['en']} ({KIND[e['kind']]})\nDate: {d:%A}, {d.day} {d:%B %Y}, from {e['start']}, for about {e['hours']:g} hours\n"
         f"Place: {v['name']['en']}" + (f", {v['capacity']:,} seats" if "capacity" in v else "") + "\n")
    if "announced" in e:
        s += f"Crowd announced beforehand: {e['announced']['count']:,} ({e['announced']['by']})\n"
    return s + f"On an ordinary {d:%A}, about {thousand(r['usual'])} people are within {v['core']} m of the place at {e['start']}.\n"


def past(r):
    """What the city did at earlier events of the same family. None for the first one."""
    old = [x for x in EVENTS if x["event"]["day"] < r["event"]["day"] and family(x) == family(r)]
    if not old:
        return None
    s = "\nEarlier events, measured by the city: how many more people than on an ordinary day were there in the fullest hour.\n"
    for x in old:
        e, v = x["event"], x["venue"]
        d = date(e["day"])
        s += f"{d.day} {d:%b %Y}, {e['name']['en']}, {v['name']['en']}: {thousand(x['size'])} at {(x['slot'] + 6) % 24}:00 (within {v['core']} m)\n"
    return s


def asks(r):
    core, day = r["venue"]["core"], f"{date(r['event']['day']):%A}"
    far = "3 km" if r["ring"] == 3000 else f"{r['ring'] / 1000:.1f} km"
    return {"size": f"\nHow many more people than on an ordinary {day} will be within {core} m of the place in the fullest hour? Answer with the number "
                    "of people, rounded to thousands and written with a comma, and nothing else.",
            "hour": "\nIn which hour will the number of extra people be largest? Answer with the hour on the 24-hour clock, a whole number from 0 to "
                    "23 and nothing else.",
            "ring": f"\nNow think of the streets around the place, from {core} m to {far} away, in the hours before the fullest hour. For every 100 "
                    f"people who are there on an ordinary {day}, how many will be there on this day? 100 means as many as usual. Answer with a whole "
                    "number and nothing else."}


def told(sheet, r):
    """The plan of one event as a trunk: ("plan", node), and ("past", node) where there is a past."""
    sheet.pack(plan(r))
    before = past(r)
    return [("plan", 0)] + ([("past", sheet.say(before))] if before else [])


def fill(sheet):
    from sheet import COMMA, END
    ends = {"size": (COMMA,), "hour": None, "ring": (END,)}
    for i, r in enumerate(EVENTS):
        for b, after in told(sheet, r):
            for q, text in asks(r).items():
                sheet.number(("words", i, b, q), text, after, upto=100 if q == "hour" else 999, ends=ends[q])
    for n, text in NEWS.items():
        sheet.pack(f"You forecast how many people will be in the neighborhoods of Seoul. {SEOUL}{text}")
        for j, p in enumerate(PLACES.values()):
            sheet.number(("places", n, j), f"\nThink of {p} between 12:00 and 19:00. For every 100 people who are there on an ordinary Saturday, how many "
                         "will be there on this day? 100 means as many as usual. Answer with a whole number and nothing else.", 0, upto=999)


def million(sheet):
    """ "1,000,000" begins like "1,000". After "1,000": does the number stop, or does it go on to a million?"""
    from sheet import COMMA, DIGIT, END, T
    for i, r in enumerate(EVENTS):
        for b, after in told(sheet, r):
            p = sheet.packs[-1]
            n = p.say(T(asks(r)["size"]) + sheet.turn, after)
            for d in range(1, 10):
                m = p.say([DIGIT[d], COMMA] + [DIGIT[0]] * 3, n)
                sheet.asked.append((("million", i, b, d), "choice", {"on": [COMMA], "stop": [END]}, [sheet._row(m)]))
