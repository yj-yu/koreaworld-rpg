"""Offline contract tests. None of the sample coordinates describe real markets."""
import json
import runpy
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
mod = runpy.run_path(str(ROOT / "scripts/regional-pass/market-build.py"))
Table = mod["Table"]
render = mod["render"]
reference = mod["REFERENCE"]
pairs = "@chungnam|가군|Ga\nriver|강시장|River|숲시장|Forest"


def source(name="강시장", lon="127.00001", date="5일+10일", district="가군"):
    row = [""] * 16
    row[0] = name
    row[2] = "충청남도 " + district + " 가면"
    row[4] = date
    row[5:7] = ["36.123456", lon]
    row[8] = "농산물+수산물"
    row[-1] = reference
    return row


def example():
    return [source(), source("숲시장", "127.1", "1일+6일")]


def fragment(values):
    return '<tr class="active contentsTr">' + "".join(
        f"<td>{v}</td>" for v in values
    ) + "</tr>"


class ParserChecks(unittest.TestCase):
    def test_markup_and_entities(self):
        parser = Table()
        parser.feed("<tr><td>irrelevant header</td></tr>")
        values = source("  강&nbsp;<b>큰</b>  시장  ")
        html = fragment(values)
        for i in range(0, len(html), 7):
            parser.feed(html[i:i + 7])
        rows = parser.finish()
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0][0], "강 큰 시장")
        self.assertEqual(rows[0][1:], values[1:])

    def test_damaged_export(self):
        for html in [
            "", "<tr></tr>", fragment(source()[:-1]), fragment(source() + [""]),
            fragment(source())[:-5], '<tr class="contentsTr"><td><td></td>',
            '<tr class="contentsTr">' + fragment(source()),
        ]:
            with self.subTest(html=html), self.assertRaises(ValueError):
                table = Table()
                table.feed(html)
                table.finish()

    def test_schedule(self):
        day = mod["first_day"]
        for d in range(1, 6):
            self.assertEqual(day(f"{d}일 + {d + 5}일"), d)
        for text in ["상설", "매주", "5일+0일", "1일+7일", "2일+7일+8일", "5일"]:
            with self.subTest(text=text), self.assertRaises(ValueError):
                day(text)


class PackChecks(unittest.TestCase):
    def test_output(self):
        rows = example()
        raw = render(rows, pairs)
        self.assertEqual(render(list(reversed(rows)), pairs), raw)
        data = json.loads(raw)
        self.assertEqual(data["dataset"], "15012894")
        self.assertEqual(data["reference"], reference)
        self.assertEqual(len(data["routes"]), 1)
        route = data["routes"][0]
        self.assertEqual(route[:4], ["river", "chungnam", "가군", "Ga"])
        self.assertIn(route[4], [0, 1])
        self.assertEqual(route[5], ["강시장", "River Market", 36.12346, 127.00001, 5])
        self.assertEqual(route[6][4], 1)

    def test_address_fallback(self):
        rows = example()
        expect = render(rows, pairs)
        rows[0][3], rows[0][2] = rows[0][2], ""
        rows.append(source(district="나군"))
        self.assertEqual(render(rows, pairs), expect)

    def test_explicit_neighbour(self):
        rows = example()
        rows[1][2] = "충청남도 나군 나면"
        with self.assertRaises(ValueError):
            render(rows, pairs)
        spec = pairs.replace("|숲시장|", "|나군/숲시장|")
        self.assertEqual(render(rows, spec), render(example(), pairs))

    def test_bad_measurements_and_provenance(self):
        for col, value in [
            (2, "서울특별시 가군"), (4, "3일+6일"), (5, ""), (5, "NaN"),
            (5, "33.5"), (5, "35.50"), (6, "Infinity"), (6, "127.10001"),
            (8, "기타"), (15, "2030-01-01"),
        ]:
            rows = example()
            rows[0][col] = value
            with self.subTest(col=col, value=value), self.assertRaises(ValueError):
                render(rows, pairs)

    def test_reject_ambiguous_or_repeated_source(self):
        with self.assertRaisesRegex(ValueError, "got 2"):
            render(example() + [source()], pairs)
        with self.assertRaisesRegex(ValueError, "Already in"):
            rows = example()
            rows[0][0] = "벌교전통시장"
            render(rows, pairs.replace("강시장", rows[0][0]))
        with self.assertRaisesRegex(ValueError, "overlapping"):
            rows = example() + [source("산시장", "127.001"), source("들시장", "127.2")]
            render(rows, pairs + "\nhill|산시장|Hill|들시장|Field")

    def test_invalid_editorial_inputs(self):
        for text in [
            "", pairs + "\n" + pairs, pairs.replace("river", "01invalid"),
            pairs.replace("River", ""), pairs.replace("chungnam", "absent"),
            pairs.replace("Ga", "가군"), pairs.replace("강시장", "unknown"),
        ]:
            with self.subTest(text=text), self.assertRaises(ValueError):
                render(example(), text)


if __name__ == "__main__":
    unittest.main()
