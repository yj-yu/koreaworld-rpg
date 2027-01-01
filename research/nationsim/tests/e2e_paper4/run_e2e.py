#!/usr/bin/env python3
"""Pure Python 3.12 CLI runner for the Paper 4 opaque-box 4-tier E2E suite.

Usage:
    PYTHONPATH=/home/antigravity/seoulworld-rpg-ralph/research \\
      /opt/pyenv/shims/python3 research/nationsim/tests/e2e_paper4/run_e2e.py --tier all
"""

from __future__ import annotations

import argparse
import importlib
import json
import sys
import time
import unittest
from pathlib import Path
from typing import Any

# Ensure research/ is on sys.path before importing suite modules
_THIS_DIR = Path(__file__).resolve().parent
_REPO_ROOT = _THIS_DIR.parents[3]
_RESEARCH_DIR = _REPO_ROOT / "research"
if str(_RESEARCH_DIR) not in sys.path:
    sys.path.insert(0, str(_RESEARCH_DIR))

TIER_MODULES: dict[int, str] = {
    1: "nationsim.tests.e2e_paper4.test_tier1_feature_coverage",
    2: "nationsim.tests.e2e_paper4.test_tier2_boundary_corner",
    3: "nationsim.tests.e2e_paper4.test_tier3_cross_feature",
    4: "nationsim.tests.e2e_paper4.test_tier4_real_world",
}


def _extract_test_meta(test: unittest.TestCase) -> tuple[int, list[str]]:
    """Extract (tier, feature_ids) from test method metadata or module name."""
    method_name = getattr(test, "_testMethodName", "")
    fn = getattr(test, method_name, None) if method_name else None
    tier = getattr(fn, "_e2e_tier", None)
    features = getattr(fn, "_e2e_features", None)

    if tier is None:
        mod_name = test.__class__.__module__
        for t_num, t_mod in TIER_MODULES.items():
            if mod_name == t_mod or f"tier{t_num}" in mod_name:
                tier = t_num
                break
        if tier is None:
            tier = 0

    feat_list = list(features) if features else []
    return int(tier), feat_list


def _compact_reason(err_tuple: Any, fallback_text: str) -> str:
    """Produce a concise, actionable failure/error diagnostic reason."""
    if err_tuple is not None and len(err_tuple) >= 2:
        exc_type, exc_val = err_tuple[0], err_tuple[1]
        if exc_type is AssertionError:
            msg = str(exc_val).strip()
            if msg:
                return msg
        else:
            msg = str(exc_val).strip()
            return f"{exc_type.__name__}: {msg}" if msg else exc_type.__name__
    lines = [ln.strip() for ln in fallback_text.strip().splitlines() if ln.strip()]
    return lines[-1] if lines else "Unknown failure"


class E2ETestResult(unittest.TestResult):
    """Structured unittest result tracking per-test metadata and timings."""

    def __init__(self, verbose: bool = False) -> None:
        super().__init__()
        self.verbose = verbose
        self.records: list[dict[str, Any]] = []
        self._start_times: dict[str, float] = {}

    def startTest(self, test: unittest.TestCase) -> None:
        super().startTest(test)
        self._start_times[test.id()] = time.perf_counter()

    def _record(
        self,
        test: unittest.TestCase,
        status: str,
        reason: str = "",
        traceback_text: str = "",
    ) -> None:
        tid = test.id()
        elapsed = time.perf_counter() - self._start_times.get(tid, time.perf_counter())
        tier, features = _extract_test_meta(test)
        short_id = f"{test.__class__.__name__}.{getattr(test, '_testMethodName', tid)}"
        rec = {
            "test_id": short_id,
            "full_id": tid,
            "tier": tier,
            "feature_ids": features,
            "status": status,
            "duration_s": round(elapsed, 4),
            "reason": reason,
        }
        if traceback_text:
            rec["traceback"] = traceback_text
        self.records.append(rec)
        if self.verbose:
            feat_str = ",".join(features) if features else "-"
            line = f"  [{status:5s}] T{tier} [{feat_str}] {short_id} ({elapsed:.2f}s)"
            if reason and status != "PASS":
                first_line = reason.splitlines()[0]
                line += f" -- {first_line[:160]}"
            print(line, flush=True)

    def addSuccess(self, test: unittest.TestCase) -> None:
        super().addSuccess(test)
        self._record(test, "PASS")

    def addFailure(self, test: unittest.TestCase, err: Any) -> None:
        super().addFailure(test, err)
        tb = self._exc_info_to_string(err, test)
        self._record(test, "FAIL", reason=_compact_reason(err, tb), traceback_text=tb)

    def addError(self, test: unittest.TestCase, err: Any) -> None:
        super().addError(test, err)
        tb = self._exc_info_to_string(err, test)
        self._record(test, "ERROR", reason=_compact_reason(err, tb), traceback_text=tb)

    def addSkip(self, test: unittest.TestCase, reason: str) -> None:
        super().addSkip(test, reason)
        self._record(test, "SKIP", reason=str(reason))


def build_suite(tiers: list[int]) -> unittest.TestSuite:
    """Load test modules for the requested tiers in deterministic order."""
    loader = unittest.TestLoader()
    suite = unittest.TestSuite()
    for t in tiers:
        mod = importlib.import_module(TIER_MODULES[t])
        suite.addTests(loader.loadTestsFromModule(mod))
    return suite


def format_summary_table(records: list[dict[str, Any]], tiers: list[int]) -> tuple[str, dict[str, Any]]:
    """Format ASCII per-tier summary table and compute summary counts."""
    tier_stats: dict[int, dict[str, Any]] = {}
    for t in tiers:
        tier_stats[t] = {
            "total": 0,
            "passed": 0,
            "failed": 0,
            "errors": 0,
            "skipped": 0,
            "duration_s": 0.0,
        }

    for rec in records:
        t = rec["tier"]
        if t not in tier_stats:
            tier_stats[t] = {
                "total": 0,
                "passed": 0,
                "failed": 0,
                "errors": 0,
                "skipped": 0,
                "duration_s": 0.0,
            }
        st = tier_stats[t]
        st["total"] += 1
        st["duration_s"] += float(rec["duration_s"])
        status = rec["status"]
        if status == "PASS":
            st["passed"] += 1
        elif status == "FAIL":
            st["failed"] += 1
        elif status == "ERROR":
            st["errors"] += 1
        elif status == "SKIP":
            st["skipped"] += 1

    totals = {
        "total": sum(s["total"] for s in tier_stats.values()),
        "passed": sum(s["passed"] for s in tier_stats.values()),
        "failed": sum(s["failed"] for s in tier_stats.values()),
        "errors": sum(s["errors"] for s in tier_stats.values()),
        "skipped": sum(s["skipped"] for s in tier_stats.values()),
        "duration_s": round(sum(s["duration_s"] for s in tier_stats.values()), 4),
    }

    header = f"{'Tier':<8} | {'Total':>5} | {'Passed':>6} | {'Failed':>6} | {'Errors':>6} | {'Skipped':>7} | {'Time(s)':>8}"
    sep = "-" * len(header)
    lines = [sep, header, sep]
    for t in sorted(tier_stats.keys()):
        s = tier_stats[t]
        lines.append(
            f"{f'Tier {t}':<8} | {s['total']:>5} | {s['passed']:>6} | {s['failed']:>6} | "
            f"{s['errors']:>6} | {s['skipped']:>7} | {s['duration_s']:>8.2f}"
        )
    lines.append(sep)
    lines.append(
        f"{'TOTAL':<8} | {totals['total']:>5} | {totals['passed']:>6} | {totals['failed']:>6} | "
        f"{totals['errors']:>6} | {totals['skipped']:>7} | {totals['duration_s']:>8.2f}"
    )
    lines.append(sep)
    return "\n".join(lines), {"tiers": tier_stats, "totals": totals}


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Run Paper 4 opaque-box 4-tier E2E test suite (pure Python 3.12 unittest)."
    )
    parser.add_argument(
        "--tier",
        choices=("1", "2", "3", "4", "all"),
        default="all",
        help="Which tier to run (1, 2, 3, 4, or all). Default: all.",
    )
    parser.add_argument(
        "--json-report",
        type=str,
        default=None,
        help="Optional output path to write machine-readable JSON test report.",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        help="Print per-test status lines as tests run.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    tiers = [1, 2, 3, 4] if args.tier == "all" else [int(args.tier)]

    t0 = time.perf_counter()
    suite = build_suite(tiers)
    result = E2ETestResult(verbose=args.verbose)
    suite.run(result)
    wall_s = round(time.perf_counter() - t0, 4)

    table_str, summary = format_summary_table(result.records, tiers)
    print("\nPaper 4 Opaque-Box E2E Summary")
    print(table_str)

    non_passing = [r for r in result.records if r["status"] in ("FAIL", "ERROR")]
    if non_passing:
        print(f"\nDiagnostics ({len(non_passing)} non-passing test(s)):")
        for idx, rec in enumerate(non_passing, start=1):
            feats = ",".join(rec["feature_ids"]) if rec["feature_ids"] else "-"
            print(f"  {idx}. [{rec['status']}][Tier {rec['tier']}][{feats}] {rec['test_id']}")
            for rline in rec["reason"].splitlines():
                print(f"       {rline}")
            if rec["status"] == "ERROR" and rec.get("traceback"):
                for tb_line in rec["traceback"].splitlines()[-8:]:
                    print(f"       | {tb_line}")

    if args.json_report:
        report_payload = {
            "requested_tier": args.tier,
            "wall_s": wall_s,
            "summary": summary,
            "tests": [
                {k: v for k, v in rec.items() if k != "traceback"}
                for rec in result.records
            ],
        }
        out_path = Path(args.json_report)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(report_payload, indent=2), encoding="utf-8")
        print(f"\nJSON report written to: {out_path}")

    totals = summary["totals"]
    if (
        totals["total"] > 0
        and totals["failed"] == 0
        and totals["errors"] == 0
        and totals["skipped"] == 0
    ):
        return 0
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
