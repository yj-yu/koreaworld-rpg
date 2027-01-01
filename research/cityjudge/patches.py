"""City patches: a forecast written as a small program that edits the ordinary day.

A coding agent reads the plan of an event and writes one function per place. The function gets a ``Place`` and returns the people
it adds to or takes from every cell in every hour ([24 slots, cells], slots counted from 06:00). ``live.py patch`` runs the
functions of a file and locks what they return, so the program and its numbers can both be read before the day is published.
"""
from __future__ import annotations

import importlib.util
from pathlib import Path

import numpy as np

from arms import footprint
from grid import within


def slot(hour):
    """Clock hour to slot: 20 is 14, one in the morning is 19."""
    return int(hour - 6) % 24


class Place:
    """What a patch may look at: the plan's own facts and the changes measured at the same place on earlier days."""

    def __init__(self, city, target, past):
        self.city, self.target, self.past = city, target, {d: np.nan_to_num(f) for d, f in past.items()}

    def like(self, day, share=1.0):
        """The change of an earlier day, or part of it."""
        return share * self.past[day]

    def ground(self, *lines, width):
        """Share of a crowd in each cell when it stands along these lines, given as pairs of (lat, lon)."""
        return footprint(self.city, {"open": lines, "width": width})

    def crowd(self, people, where, hours):
        """``people`` at the fullest, spread as ``where``; ``hours`` maps clock hours to the share present."""
        curve = np.zeros(24, np.float32)
        for h, share in hours.items():
            curve[slot(h)] = share
        return np.outer(curve, where * people).astype(np.float32)

    def only(self, field, start, end):
        """Keep the hours from ``start`` up to and including ``end``."""
        out = np.zeros_like(field)
        out[slot(start):slot(end) + 1] = field[slot(start):slot(end) + 1]
        return out

    def near(self, metres):
        return within(self.city.xy, *self.target["at"], metres)


def load(path):
    spec = importlib.util.spec_from_file_location("patch_file", Path(path))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
