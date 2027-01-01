"""Boxes, bars and shapes along a turned axis, for long sites and terraces.

s runs along the axis, t to its right, h up. Everything is in metres.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, solid


def beam(mat, color, a, b, w, h, sides=(0, 1, 2, 3), ends=True):
    """Square bar whose top runs from a to b. Sides are top, left, bottom, right."""
    dx, dy = b[0]-a[0], b[1]-a[1]
    d = hypot(dx, dy) or 1
    u, v = -dy/d*w/2, dx/d*w/2
    p = [[(e[0]+s*u, e[1]+s*v, e[2]-k) for s, k in ((-1, 0), (1, 0), (1, h), (-1, h))] for e in (a, b)]
    for i in sides:
        j = (i+1) % 4
        mat.face(color, [p[0][i], p[1][i], p[1][j], p[0][j]])
    if ends:
        mat.face(color, p[0])
        mat.face(color, p[1][::-1])


class Frame:
    def __init__(self, start, end):
        """Both points are (x east, y north)."""
        self.o = start
        self.length = hypot(end[0]-start[0], end[1]-start[1])
        self.u = (end[0]-start[0])/self.length, (end[1]-start[1])/self.length

    def xy(self, s, t):
        (x, y), (a, b) = self.o, self.u
        return x+a*s+b*t, y+b*s-a*t

    def at(self, s, t, h):
        return (*self.xy(s, t), h)

    def block(self, mat, color, s0, s1, t0, t1, lo, hi, bottom=True):
        solid(mat, color, [self.xy(*p) for p in ((s0, t1), (s1, t1), (s1, t0), (s0, t0))], lo, hi, bottom=bottom)

    def bar(self, mat, color, a, b, w, h, **kw):
        """Square bar between two (s, t, h) points, top on the line."""
        beam(mat, color, self.at(*a), self.at(*b), w, h, **kw)

    def quad(self, mat, color, pts):
        mat.face(color, [self.at(*p) for p in pts])

    def bay(self, a, b):
        """Wall line between two (s, t) points. It faces right of its direction."""
        return Bay(self.xy(*a), self.xy(*b))

    def prism(self, mat, color, profile, s0, s1, caps=True):
        """Extrude a (t, h) profile along s. Counterclockwise with t right and h up."""
        n = len(profile)
        for i in range(n):
            (t0, h0), (t1, h1) = profile[i-1], profile[i]
            self.quad(mat, color, [(s1, t0, h0), (s1, t1, h1), (s0, t1, h1), (s0, t0, h0)][::-1])
        if caps:
            self.quad(mat, color, [(s0, t, h) for t, h in profile])
            self.quad(mat, color, [(s1, t, h) for t, h in reversed(profile)])

    def round(self, s, t, r, n, turn=0):
        """Counterclockwise circle plan."""
        x, y = self.xy(s, t)
        return [(x+r*cos(2*pi*(i+turn)/n), y+r*sin(2*pi*(i+turn)/n)) for i in range(n)]
