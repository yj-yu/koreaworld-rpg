"""Checks on the questions put to a language model and on the grading of its answers. No model and no download needed."""
import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "asking"))
import grade  # noqa: E402
import words  # noqa: E402


class Questions(unittest.TestCase):
    def test_plan_never_tells_the_answer(self):
        for r in words.EVENTS:
            self.assertNotIn(words.thousand(r["size"]) + " at", words.plan(r))

    def test_past_holds_only_earlier_events_of_the_family(self):
        for r in words.EVENTS:
            told = words.past(r)
            before = [x for x in words.EVENTS if x["event"]["day"] < r["event"]["day"] and words.family(x) == words.family(r)]
            self.assertEqual(0 if told is None else told.count(" (within "), len(before))
            if told:
                d = words.date(r["event"]["day"])
                self.assertNotIn(f"{d.day} {d:%b %Y}", told)

    def test_every_event_has_a_kind(self):
        self.assertEqual({r["event"]["kind"] for r in words.EVENTS} - set(words.KIND), set())


class Grading(unittest.TestCase):
    def test_quantile(self):
        v = np.zeros(1000)
        v[[10, 20, 30]] = 0.2, 0.5, 0.3
        self.assertEqual([grade.quantile(v, q) for q in (0.1, 0.5, 0.9)], [10, 20, 30])

    def test_factor_is_the_same_both_ways(self):
        self.assertAlmostEqual(grade.factor(20000, 10000), 2)
        self.assertAlmostEqual(grade.factor(5000, 10000), 2)

    def test_events_from_the_training_years_are_left_out(self):
        row = {"plan": {"size": [1000, 2000, 3000], "hour": 20, "ring": 0}}
        rows = grade.sizes({"words": [row] * len(words.EVENTS)})
        self.assertEqual(len(rows), sum(r["event"]["day"] > "20250131" for r in words.EVENTS))

    def test_change_counts_visits(self):
        yes = {"none": {0: [0.5] * 13, 1: [1.0] * 13}, "concert": {0: [0.5] * 13, 1: [0.0] * 13}}
        c = grade.change(yes, lambda who: [1 / len(who)] * len(who))["concert"]
        self.assertAlmostEqual(c["center"], -100 * (1 - 0.25 / 0.75))
        self.assertAlmostEqual(c["outside"], c["each"][-1])

    def test_kept_answers_are_complete(self):
        import json
        a = json.loads((grade.HERE / "answers.json").read_text(encoding="utf-8"))
        self.assertEqual(len(a["words"]), len(words.EVENTS))
        for n in words.NEWS:
            self.assertEqual((len(a["plans"][n]), len(a["turned"][n]), len(a["places"][n])), (25 if n == "busan" else 125, 125, 13))
            self.assertTrue(all(len(v) == 13 and 0 <= min(v) and max(v) <= 1 for v in a["plans"][n].values()))


if __name__ == "__main__":
    unittest.main()
