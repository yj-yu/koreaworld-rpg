"""Nine city patches for the turn of 2027, written on 25 December 2026 from the published plans and the past fields.

Written by Claude Opus 5.6 working as a coding agent, one pass. What it could check on the past, it checked: with one earlier
night at each place, a copy of the other night's field misses less when it is damped (mean field error of 18 tries: 0.86 as it
is, 0.77 at 0.7 of it), because a copy also copies noise. The two nights of 2025 fell on a Wednesday, as working days, and those
of 2023 on a Sunday; 2026 has a Thursday, so 2025 is the closer model and is damped less.
"""

EVE, LAST_EVE = "20251224", "20231224"
NYE, LAST_NYE = "20251231", "20231231"
SUN, LAST_SUN = "20260101", "20240101"


def working_eve(p, day, old, late):
    """The working-day eve carries the afternoon, when offices empty early; both years agree better after ``late``."""
    return p.only(p.like(day, 0.85), 6, late - 1) + p.only(p.like(day, 0.65) + p.like(old, 0.2), late, 29)


def myeongdong(p):
    return working_eve(p, EVE, LAST_EVE, 20)


def hongdae(p):
    return working_eve(p, EVE, LAST_EVE, 21)


def itaewon(p):                                                 # grew by a third between the two years, so 2025 alone
    return p.like(EVE, 0.9)


def jamsil(p):
    return working_eve(p, EVE, LAST_EVE, 19)


def bosingak(p):
    """Bell from 23:15 to 00:25, roads closed from 18:00, trains pass Jonggak from 23:00.

    Until the evening the change is the missing office workers of 31 December, a Wednesday then and a Thursday now. In 2026 the
    holiday opens a three-day weekend, so a few more of them are gone. The crowd itself stands on the closed roads.
    """
    offices = p.only(p.like(NYE, 0.95), 6, 21)
    night = p.only(p.like(NYE, 0.75) + p.like(LAST_NYE, 0.1), 22, 29)
    roads = p.ground([[37.5700, 126.9769], [37.5703, 126.9920]], [[37.5703, 126.9830], [37.5662, 126.9827]], width=150)
    return offices + night + p.crowd(3000, roads, {22: 0.5, 23: 1, 24: 1, 25: 0.2})


def lotte_tower(p):
    """Countdown and 28,000 shells at midnight; the tower and the mall shut after 22:00, so the late crowd is outdoors."""
    lake = p.ground([[37.5118, 127.0985], [37.5095, 127.1050]], [[37.5165, 127.1030], [37.5120, 127.1005]], width=300)
    return p.like(NYE, 0.85) + p.crowd(5000, lake, {21: 0.3, 22: 0.6, 23: 1, 24: 0.8, 25: 0.3})


def sunrise(p):
    return p.like(SUN, 0.5) + p.like(LAST_SUN, 0.35)


PATCHES = {"eve-myeongdong": myeongdong, "eve-hongdae": hongdae, "eve-itaewon": itaewon, "eve-jamsil": jamsil,
           "nye-bosingak": bosingak, "nye-lotte-tower": lotte_tower,
           "sunrise-namsan": sunrise, "sunrise-achasan": sunrise, "sunrise-haneul": sunrise}
