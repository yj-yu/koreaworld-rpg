#!/usr/bin/env python3
"""Unit and integration tests for Round 14 Wave 3 KO-Personas 51M SWM + Narrative + HF pipeline.

Runs cleanly under stock python3 (all pure-Python tests pass with zero ImportError)
and runs ALL tests (0 skipped) under an environment with pyarrow + duckdb + numpy
(e.g. /tmp/ko-personas-venv/bin/python).
"""
from __future__ import annotations

import importlib.util
import json
import os
import re
import shutil
import sys
import tempfile
import unicodedata
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
SCRIPTS_DIR = REPO / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import publish_ko_personas_hf as publisher
import render_ko_personas_prose as renderer

HAS_PARQUET = (
    importlib.util.find_spec("pyarrow") is not None
    and importlib.util.find_spec("duckdb") is not None
    and importlib.util.find_spec("numpy") is not None
)

BANNED_PUNCT = ("\u2013", "\u2014", "\u00b7")
PII_PATTERNS = (
    re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"),
    re.compile(r"(?<!\d)\d{6}-\d{7}(?!\d)"),
    re.compile(r"(?<!\d)01[016789]-\d{3,4}-\d{4}(?!\d)"),
    re.compile(r"(?<!\d)0(?:2|[3-6]\d)-\d{3,4}-\d{4}(?!\d)"),
    re.compile(r"https?://"),
    re.compile(r"\d+\s*번지"),
)
STUTTER_STEM_RE = re.compile(r"([가-힣]{2,})(?:와|과|을|를|이|가|은|는|으로|로)?\s+\1")
DUPLICATE_STEM_PATTERNS = (
    "놀이와 놀이를",
    "다지기를 다진다",
    "다지기를 다져요",
    "준비를 준비한다",
    "준비를 준비해요",
)


def _assert_no_batchim_before_yo(tc: unittest.TestCase, text: str) -> None:
    for seg in text.split("."):
        s = seg.strip()
        if s.endswith("요") and len(s) >= 2:
            prev_ch = s[-2]
            cp = ord(prev_ch)
            if 0xAC00 <= cp <= 0xD7A3:
                tc.assertEqual(
                    (cp - 0xAC00) % 28,
                    0,
                    f"broken polite conjugation (batchim before 요): {text}",
                )


class TestPurePythonProseAndBlocklist(unittest.TestCase):
    def test_josa_hangul_digits_and_nfd(self) -> None:
        self.assertEqual(renderer.josa("김민수", "은/는"), "김민수는")
        self.assertEqual(renderer.josa("김정훈", "은/는"), "김정훈은")
        self.assertEqual(renderer.josa("독서", "을/를"), "독서를")
        self.assertEqual(renderer.josa("등산", "을/를"), "등산을")
        self.assertEqual(renderer.josa("서울", "으로/로"), "서울로")  # ㄹ batchim -> 로
        self.assertEqual(renderer.josa("부산", "으로/로"), "부산으로")
        self.assertEqual(renderer.josa("대구", "으로/로"), "대구로")
        self.assertEqual(renderer.josa("개발자", "으로서/로서"), "개발자로서")
        self.assertEqual(renderer.josa("교사", "으로서/로서"), "교사로서")
        self.assertEqual(renderer.josa("팀장", "으로서/로서"), "팀장으로서")
        self.assertEqual(renderer.josa("모델", "으로서/로서"), "모델로서")
        # DIGIT_BATCHIM: 1, 7, 8 -> ㄹ batchim (jong=8) -> 로/로서
        self.assertEqual(renderer.josa_only("1", "으로/로"), "로")
        self.assertEqual(renderer.josa_only("7", "으로/로"), "로")
        self.assertEqual(renderer.josa_only("8", "으로/로"), "로")
        self.assertEqual(renderer.josa_only("3", "으로/로"), "으로")
        self.assertEqual(renderer.josa_only("2", "은/는"), "는")
        self.assertEqual(renderer.josa_only("0", "은/는"), "은")
        # Trailing punctuation stripped
        self.assertEqual(renderer.josa_only("서울!", "으로/로"), "로")
        self.assertEqual(renderer.josa_only("부산)", "은/는"), "은")
        # NFD-decomposed Hangul jongseong
        nfd_name = unicodedata.normalize("NFD", "김정훈")
        self.assertEqual(renderer.josa_only(nfd_name, "은/는"), "은")
        nfd_seoul = unicodedata.normalize("NFD", "서울")
        self.assertEqual(renderer.josa_only(nfd_seoul, "으로/로"), "로")

    def test_blocklist_exact_295_parity_with_wave1_js(self) -> None:
        js_path = REPO / "research" / "seoulsim" / "society" / "persona-modules" / "pgm-korea.mjs"
        js_text = js_path.read_text(encoding="utf-8")
        m = re.search(r"export const BLOCKED_POLITICIAN_NAMES = new Set\(\[(.*?)\]\);", js_text, re.S)
        self.assertIsNotNone(m, "BLOCKED_POLITICIAN_NAMES block not found in pgm-korea.mjs")
        js_names = frozenset(re.findall(r"'([^']+)'", m.group(1)))
        self.assertEqual(len(js_names), 295)
        self.assertEqual(len(renderer.BLOCKED_POLITICIAN_NAMES), 295)
        self.assertEqual(renderer.BLOCKED_POLITICIAN_NAMES, js_names)

    def test_blocklist_unicode_adversarial_normalization(self) -> None:
        self.assertTrue(renderer.is_blocked_public_figure_name("윤석열"))
        self.assertTrue(renderer.is_blocked_public_figure_name("윤\u200b석\u200d열"))
        self.assertTrue(renderer.is_blocked_public_figure_name("이\u034f재\ufe0f명"))
        self.assertTrue(renderer.is_blocked_public_figure_name("\ufeff김 정 훈!"))
        self.assertTrue(renderer.is_blocked_public_figure_name("박\u0301정\u0308훈"))
        # Hangul fillers (U+3164, U+FFA0, U+115F, U+1160) & combining marks Mc/Me (U+0903, U+20DD)
        self.assertTrue(renderer.is_blocked_public_figure_name("윤\u3164석\u3164열"))
        self.assertTrue(renderer.is_blocked_public_figure_name("이\uffa0재\u115f명\u1160"))
        self.assertTrue(renderer.is_blocked_public_figure_name("윤\u0903석\u20dd열"))
        # Lone surrogate safe
        self.assertTrue(renderer.is_blocked_public_figure_name("이\ud800은주"))
        self.assertFalse(renderer.is_blocked_public_figure_name("탁서준"))
        self.assertFalse(renderer.is_blocked_public_figure_name(""))

    def test_resolve_korean_name_no_gita_rerolls_and_coprime_steps(self) -> None:
        # Coprime step table must all satisfy gcd(step, 15) == 1
        import math

        for st in renderer.COPRIME_STEPS_15:
            self.assertEqual(math.gcd(st, 15), 1)
            self.assertEqual(len({(0 + i * st) % 15 for i in range(15)}), 15)

        for aid in range(100):
            name = renderer.resolve_korean_name(aid, 40, aid % 150, 1985, aid % 2)
            self.assertNotIn("기타", name)
            self.assertFalse(renderer.is_blocked_public_figure_name(name))

        blocked_inputs = [
            (0, 60, 1980, 0),  # 김정훈
            (2, 60, 1981, 0),  # 박정훈
            (7, 71, 1979, 0),  # 윤상현
            (1, 83, 1982, 1),  # 이은주
            (0, 73, 1983, 0),  # 김영진
        ]
        for idx, (sid, gid, by, sex) in enumerate(blocked_inputs):
            name = renderer.resolve_korean_name(idx + 500, sid, gid, by, sex)
            self.assertFalse(renderer.is_blocked_public_figure_name(name), f"blocked name leaked: {name}")
            self.assertNotIn("기타", name)
            expected_bucket = renderer.GIVEN_NAMES_BUCKETS[renderer.bucket_index_for(by, sex)][1]
            self.assertTrue(any(name.endswith(g) for g in expected_bucket), f"cohort mismatch for {name}")

    def test_polite_conjugation_templates_and_life_stage_guards(self) -> None:
        # Direct _end checks for previously broken verbs
        self.assertEqual(renderer._end("숨을 돌린다.", True), "숨을 돌려요.")
        self.assertEqual(renderer._end("흥미를 키워간다.", True), "흥미를 키워가요.")
        self.assertEqual(renderer._end("목표를 이어간다.", True), "목표를 이어가요.")
        self.assertEqual(renderer._end("앞으로 나아간다.", True), "앞으로 나아가요.")

        # Test all life stages (including adult_break stage 11, solo+tenure=3, 세종/제주, minor hh_size=1,
        # minor with bogus career_goal_id=24, adult with omitted career_goal_id & bogus life_stage_id=0/10)
        cases = [
            {"agent_id": 1, "age": 4, "birth_year": 2021, "lfp_status": 0, "hh_size": 3, "dsr_ratio": 0.40, "hobby_mask_clean": (1 << 2) | (1 << 22), "skill_mask": (1 << 29) | (1 << 31)},
            {"agent_id": 2, "age": 11, "birth_year": 2014, "lfp_status": 0, "hh_size": 1, "dsr_ratio": 0.35, "career_goal_id": 24},
            {"agent_id": 3, "age": 14, "birth_year": 2011, "lfp_status": 0, "hh_size": 3, "dsr_ratio": 0.30},
            {"agent_id": 4, "age": 17, "birth_year": 2008, "lfp_status": 0, "hh_size": 3, "dsr_ratio": 0.25, "career_goal_id": 3},
            {"agent_id": 5, "age": 21, "birth_year": 2004, "lfp_status": 0, "hh_size": 1, "edu_id": 5, "career_goal_id": 5},
            {"agent_id": 6, "age": 33, "birth_year": 1992, "lfp_status": 1, "ksco7_id": 2, "ksic_id": 6, "annual_wage_krw_k": 62000, "wfh_eligible": 0, "commute_km": 35.0, "commute_mode": 4, "dsr_ratio": 0.22},
            {"agent_id": 7, "age": 28, "birth_year": 1997, "lfp_status": 2, "hh_size": 1, "housing_tenure": 3},
            {"agent_id": 8, "age": 44, "birth_year": 1981, "lfp_status": 3, "marital_id": 2, "hh_size": 1, "housing_tenure": 3, "sido_id": 7, "sigungu_name": "세종-세종시"},
            {"agent_id": 9, "age": 44, "birth_year": 1981, "lfp_status": 3, "marital_id": 1, "hh_size": 4, "sido_id": 16, "sigungu_name": "제주-제주시"},
            {"agent_id": 10, "age": 72, "birth_year": 1953, "lfp_status": 3, "marital_id": 2, "hh_size": 1, "housing_tenure": 3},
            # Adult with omitted career_goal_id (has_swm=False) and bogus minor life_stage_id=0
            {"agent_id": 11, "age": 40, "birth_year": 1985, "lfp_status": 1, "ksco7_id": 2, "ksic_id": 6, "annual_wage_krw_k": 70000, "life_stage_id": 0},
            # Adult age 42 with bogus life_stage_id=10 (retired_senior) and goal=16
            {"agent_id": 12, "age": 42, "birth_year": 1983, "lfp_status": 3, "marital_id": 0, "hh_size": 1, "life_stage_id": 10, "career_goal_id": 16},
        ]
        minor_forbidden = ("DSR", "상환", "부채", "골프", "주식투자", "부동산관심", "육아커뮤니티", "자녀 교육")
        for vs in range(4):
            for c in cases:
                row = {
                    "sido_id": c.get("sido_id", c["agent_id"] % 17),
                    "sex": c["agent_id"] % 2,
                    "surname_id": 40 if c["agent_id"] % 3 == 0 else c["agent_id"] % 40,
                    "given_name_id": 60,
                    "housing_tenure": c.get("housing_tenure", 1),
                    "housing_type_id": 0,
                    "hobby_mask_clean": c.get("hobby_mask_clean", (1 << 12) | (1 << 17)),
                    "skill_mask": c.get("skill_mask", (1 << 2) | (1 << 4)),
                    "voice_style_id": vs,
                    **c,
                }
                out = renderer.render_persona_prose(row)
                self.assertLessEqual(len(out["persona"]), 125)
                self.assertLessEqual(len(out["professional_persona"]), 95)
                self.assertLessEqual(len(out["daily_civic_persona"]), 95)
                for key in ("persona", "professional_persona", "daily_civic_persona"):
                    txt = out[key]
                    self.assertTrue(txt.endswith("다.") or txt.endswith("요."), f"bad ending: {txt}")
                    _assert_no_batchim_before_yo(self, txt)
                    self.assertNotIn("...", txt)
                    self.assertNotIn("기타", txt)
                    self.assertNotIn("/", txt, f"raw slash in prose: {txt}")
                    self.assertNotIn("세종 세종시", txt)
                    self.assertNotIn("제주 제주시", txt)
                    self.assertNotIn("1인 가족", txt)
                    self.assertNotIn("1인 가정", txt)
                    self.assertFalse("가족 거주" in txt and ("혼자 사는" in txt or "혼자 지내는" in txt), f"solo+family contradiction: {txt}")
                    for dup in DUPLICATE_STEM_PATTERNS:
                        self.assertNotIn(dup, txt, f"duplicate stem '{dup}' in: {txt}")
                    for ch in BANNED_PUNCT:
                        self.assertNotIn(ch, txt)
                    for pat in PII_PATTERNS:
                        self.assertIsNone(pat.search(txt), f"PII pattern in {txt}")
                    if c["age"] < 19:
                        for bad in minor_forbidden:
                            self.assertNotIn(bad, txt, f"minor text leaked '{bad}': {txt}")
                    if c["age"] <= 6:
                        for bad_pre in ("헬스", "러닝", "요가", "낚시", "동아리 협업 활동"):
                            self.assertNotIn(bad_pre, txt, f"preschool leaked '{bad_pre}': {txt}")
                    if c["age"] < 60:
                        for bad_ret in ("은퇴 주민", "은퇴 뒤", "은퇴 일과", "건강한 노후", "연금 생활"):
                            self.assertNotIn(bad_ret, txt, f"age {c['age']} got retired prose '{bad_ret}': {txt}")
                    if c["age"] >= 19:
                        self.assertNotIn("건강하게 자라며 친구와 어울리기", txt, f"adult got preschool goal: {txt}")
                        self.assertNotIn("초등학교에 다니며", txt)

    def test_publisher_pure_python_validators_and_yaml_sync(self) -> None:
        self.assertEqual(publisher.validate_repo_id("yj2218/ko-personas-51m"), "yj2218/ko-personas-51m")
        self.assertEqual(publisher.validate_repo_id("a/b"), "a/b")
        bad_repo_ids = (
            "no-slash",
            "a/../b",
            "org/name with space",
            "/leading/slash",
            "org/bad..name",
            "",
            "org/repo\n",
            "org/repo.",
            "org-/repo-",
            "org/repo.git",
            "org/repo.GIT",
            "a" * 50 + "/" + "b" * 50,
        )
        for bad in bad_repo_ids:
            with self.assertRaises(ValueError, msg=f"should reject repo_id={bad!r}"):
                publisher.validate_repo_id(bad)

        for bad_rel in ("../secret", "/etc/passwd", "a\\b", "a/./b", ""):
            with self.assertRaises(ValueError):
                publisher.validate_safe_relpath(bad_rel)

        # Prose blocklist scanner checks (including all 8 Iteration 2 bypasses + 2-char safe controls)
        blocked_prose_cases = (
            "윤석열은 서울 종로구에 사는 60대다.",
            "윤\u200b석\u200d열은 서울에 산다.",
            "윤\u3164석\u3164열은 서울에 산다.",
            "윤 석 열은 서울에 산다.",
            "윤석 열은 서울 종로구에 산다.",
            "신 사 임 당은 강릉 출신이다.",
            "윤석열씨는 서울 종로구에 산다.",
            "이재명님은 성남에 산다.",
            "서울에 사는 손흥민입니다.",
            "윤석열(60대)은 서울에 산다.",
            "윤석열,서울 종로구에 거주한다.",
            "김연아만 빙상장에 남았다.",
            "이재명은 경기 성남시에 산다.",
            "김구는 독립운동가이다.",
            "김 구는 독립운동가이다.",
            "조국님은 서울에 산다.",
            "조국님과 서울에 산다.",
            "김구님과 독립을 논했다.",
            "김 구님과 서울에 산다.",
            "고건님께 인사했다.",
            "고 건님께 인사했다.",
            "조국씨께 인사했다.",
            "조 국씨께 인사했다.",
            "박진님에게 전달했다.",
            "조국님께서 참석했다.",
            "김구씨입니다.",
            "박진(50대)은 서울에 산다.",
            "고건,서울에 산다.",
            "조\u200b국\u3164은 서울에 산다.",
            # Iteration 5: past-tense copulas, '에서', and double-josa compounds (single & 1+1 split)
            "김구였다.",
            "조국님이었다.",
            "박진씨였다.",
            "김 구씨였다.",
            "조국님에서",
            "김구님에게도",
            "조국님께서도",
            "박진님과는",
            "고건님만은",
            "김구씨와도",
            "김구이었어요.",
            "박진씨였습니다.",
            "조국님에서도",
            "김 구님에게도",
        )
        for bad_prose in blocked_prose_cases:
            self.assertIsNotNone(
                publisher.find_blocked_public_figure_in_prose(bad_prose),
                f"missed blocked public figure: {bad_prose}",
            )

        for ok_prose in (
            "1985년생 탁서준은 서울 강남구 아파트에서 산다.",
            "1960년생 허영숙은 서울에 산다.",
            "1965년생 허영희는 부산에 산다.",
            "1958년생 박정자는 대구에 산다.",
            "1980년생 박진수는 인천에 산다.",
            "1975년생 조국현은 대전에 산다.",
            "1988년생 박정은은 서울에 산다.",
            "1984년생 고건우는 광주에 산다.",
            "1979년생 김구현은 울산에 산다.",
            "1960년생 허영숙이었다.",
            "1980년생 박진수님에게도 소식을 전했다.",
            "1984년생 고건우님과는 오랫동안 일했다.",
            "1979년생 김구현님께서도 참석했다.",
            "1958년생 박정자였다.",
        ):
            self.assertIsNone(
                publisher.find_blocked_public_figure_in_prose(ok_prose),
                f"false positive on legitimate prose: {ok_prose}",
            )

        # Attached-Hangul, invisible-char & Cc control-char obfuscated PII checks
        for pii_prose in (
            "연락처는 010-1234-5678입니다.",
            "전화010-1234-5678로 연락 주세요.",
            "주민번호는 900101-1234567이다.",
            "사무실 02-1234-5678로 문의한다.",
            "연락처는 010-\u200b1234-5678입니다.",
            "이메일 user@\u200bexample.com으로 연락하세요.",
            "주민번호 900101-\u200b1234567이다.",
            "010-\x001234-5678입니다.",
            "user@\x01example.com",
            "주민번호 900101-\x011234567이다.",
            "서울에 사는 민수\x0b입니다.",
            "서울에 사는 민수\x85입니다.",
        ):
            with self.assertRaises(ValueError, msg=f"should reject PII/Cc prose: {pii_prose!r}"):
                publisher._validate_prose_text("test", "daily_civic_persona", 1, pii_prose)

        # Defense-in-depth: _strip_invisible_keep_boundaries must strip disallowed Cc chars
        self.assertEqual(publisher._strip_invisible_keep_boundaries("010-\x001234-5678"), "010-1234-5678")
        self.assertEqual(publisher._strip_invisible_keep_boundaries("user@\x01example.com"), "user@example.com")
        self.assertEqual(publisher._strip_invisible_keep_boundaries("기\x01타민수"), "기타민수")
        self.assertEqual(publisher._strip_invisible_keep_boundaries("a\x0bb\x0cc\x85d"), "abcd")

        # Invisible-only strings & invisible-split ellipsis rejected
        for empty_or_ellip in (
            "\u200b\u3164",
            "\u3164",
            "서울에 사는 민수는 .\u200b.\u200b. 회사원이다.",
        ):
            with self.assertRaises(ValueError, msg=f"should reject empty/ellipsis prose: {empty_or_ellip!r}"):
                publisher._validate_prose_text("test", "persona", 1, empty_or_ellip)

        # '기타' false positive ('통기타') vs zero-width / Cc control-char bypass
        for ok_guitar in (
            "주말에는 동네 공원에서 통기타를 치며 음악을 즐긴다.",
            "주말에는 기타를 치며 음악을 즐긴다.",
            "기타에서 맑은 소리가 난다.",
        ):
            publisher._validate_prose_text("test", "daily_civic_persona", 1, ok_guitar)
        for bad_gita in (
            "기타민수는 서울에 산다.",
            "기\u200b타민수는 서울에 산다.",
            "기\u3164타\u200d지훈은 부산에 산다.",
            "기\x01타민수는 서울에 산다.",
        ):
            with self.assertRaises(ValueError, msg=f"should reject gita prose: {bad_gita!r}"):
                publisher._validate_prose_text("test", "persona", 1, bad_gita)

        # Card YAML configs sync check (including CRLF + inline configs: [])
        card_text = (REPO / "research" / "hf" / "KO_PERSONAS_51M_CARD.md").read_text(encoding="utf-8")
        compact_staged = [
            "core_demographics.parquet", "spatial_kinship_od.parquet",
            "economy_finance.parquet", "psyche_behavior.parquet",
            "health_policy_civic.parquet", "ext_behavioral_swm.parquet",
            "ext_narrative_plan.parquet", "showcase_prose_ko.parquet",
        ]
        synced_cmp = publisher.sync_card_yaml_configs(card_text, compact_staged)
        self.assertNotIn("config_name: ext_prose_ko", synced_cmp)
        self.assertNotIn("config_name: ext_energy_ev", synced_cmp)
        self.assertIn("config_name: showcase_prose_ko", synced_cmp)

        full_opt_staged = compact_staged + [
            "ext_energy_ev.parquet", "ext_epidemiology.parquet", "ext_prose_ko/sido_00.parquet"
        ]
        synced_full = publisher.sync_card_yaml_configs(card_text, full_opt_staged)
        self.assertIn("config_name: ext_prose_ko", synced_full)
        self.assertIn("config_name: ext_energy_ev", synced_full)
        self.assertIn("config_name: ext_epidemiology", synced_full)

        crlf_inline_card = "---\r\nlicense: cc-by-4.0\r\nconfigs: []\r\ntags:\r\n- synthetic\r\n---\r\n# Title\r\n"
        synced_crlf = publisher.sync_card_yaml_configs(crlf_inline_card, compact_staged)
        self.assertNotIn("\r", synced_crlf)
        self.assertEqual(synced_crlf.count("\nconfigs:\n"), 1)
        self.assertNotIn("configs: []", synced_crlf)
        self.assertIn("tags:\n- synthetic", synced_crlf)

    def test_sector_job_dedup_whitespace_name_and_nonfinite_float_guards(self) -> None:
        # Exhaustive (ksic, ksco, seed, work_frame, voice_style) grid must have 0 stuttered stems
        for ksic in list(range(len(renderer.KSIC_KR))) + [255]:
            for ksco in range(1, 10):
                for seed in range(4):
                    for wf in range(4):
                        for vs in (0, 3):
                            out = renderer.render_persona_prose({
                                "agent_id": seed,
                                "sido_id": 0,
                                "age": 35,
                                "birth_year": 1990,
                                "lfp_status": 1,
                                "ksco7_id": ksco,
                                "ksic_id": ksic,
                                "annual_wage_krw_k": 55000,
                                "commute_km": 15.0,
                                "commute_mode": 2,
                                "work_frame_id": wf,
                                "voice_style_id": vs,
                                "narrative_seed": seed,
                            })
                            for col in ("persona", "professional_persona", "daily_civic_persona"):
                                self.assertIsNone(
                                    STUTTER_STEM_RE.search(out[col]),
                                    f"stuttered stem in {col}: {out[col]}",
                                )

        # edu_short vs job_noun deduplication: zero '초등 초등 교사' / '중등 중등 교사' across all voice styles & seeds
        for edu_id in (0, 1, 2):
            for vs in range(4):
                for seed in range(24):
                    out = renderer.render_persona_prose({
                        "agent_id": seed,
                        "sido_id": 0,
                        "age": 40,
                        "birth_year": 1985,
                        "edu_id": edu_id,
                        "marital_id": 1,
                        "lfp_status": 1,
                        "ksco7_id": 2,
                        "ksic_id": 12,
                        "annual_wage_krw_k": 52000,
                        "voice_style_id": vs,
                        "narrative_seed": seed,
                    })
                    self.assertNotIn("초등 초등 교사", out["persona"])
                    self.assertNotIn("중등 중등 교사", out["persona"])
                    self.assertNotIn("초등 기혼 초등 교사", out["persona"])
                    self.assertNotIn("중등 기혼 중등 교사", out["persona"])
                    self.assertIsNone(STUTTER_STEM_RE.search(out["persona"]), out["persona"])

        # Whitespace-only & obfuscated full_name must fall back cleanly
        for bad_fn in ("   ", "\t\n ", "\u200b\u200c", "기\u200b타민수", "윤\u3164석\u3164열"):
            out = renderer.render_persona_prose({"agent_id": 6, "age": 35, "full_name": bad_fn})
            self.assertTrue(len(out["full_name"]) >= 2)
            self.assertIn(out["full_name"], out["persona"])
            self.assertNotIn("기타", out["full_name"])

        # NaN / Inf float inputs must never crash render_persona_prose
        for bad_float in (float("nan"), float("inf"), float("-inf")):
            out = renderer.render_persona_prose({
                "agent_id": 1,
                "age": 35,
                "lfp_status": 1,
                "annual_wage_krw_k": 50000,
                "dsr_ratio": bad_float,
                "commute_km": bad_float,
                "commute_mode": 2,
                "b5_O": bad_float,
                "b5_C": bad_float,
                "b5_E": bad_float,
                "b5_A": bad_float,
                "b5_N": bad_float,
                "loneliness_prob": bad_float,
                "social_trust": bad_float,
                "loss_aversion_lambda": bad_float,
                "digital_ai_2025": bad_float,
                "shortform_2025": bad_float,
            })
            for col in ("persona", "professional_persona", "daily_civic_persona"):
                self.assertTrue(out[col].endswith("다.") or out[col].endswith("요."))
                self.assertNotIn("nan", out[col].lower())
                self.assertNotIn("inf", out[col].lower())

    def test_card_license_agpl_units_and_zero_banned_punctuation(self) -> None:
        card_path = REPO / "research" / "hf" / "KO_PERSONAS_51M_CARD.md"
        card_text = card_path.read_text(encoding="utf-8")
        self.assertIn("GNU AGPL-3.0-or-later", card_text)
        self.assertNotIn("MIT licensed", card_text)
        self.assertNotIn("MIT 라이선스", card_text)
        self.assertIn("GiB", card_text)
        self.assertIn("GB", card_text)
        self.assertIn("ext_energy_ev.parquet", card_text)
        self.assertIn("ext_epidemiology.parquet", card_text)

        targets = [
            REPO / "scripts" / "render_ko_personas_prose.py",
            REPO / "scripts" / "build_ko_personas_swm_narrative.py",
            REPO / "scripts" / "publish_ko_personas_hf.py",
            card_path,
            REPO / "research" / "nationsim" / "tests" / "test_ko_personas_swm_narrative.py",
        ]
        for path in targets:
            if not path.exists():
                continue
            text = path.read_text(encoding="utf-8")
            for ch in BANNED_PUNCT:
                self.assertNotIn(ch, text, f"banned punctuation U+{ord(ch):04X} found in {path.name}")


@unittest.skipUnless(HAS_PARQUET, "pyarrow, duckdb, and numpy not installed")
class TestParquetPipelineAndHFPublisher(unittest.TestCase):
    def test_smoke_build_invariants_projections_and_optional_extensions(self) -> None:
        import duckdb
        import numpy as np
        import pyarrow.parquet as pq
        import build_ko_personas_extensions as ext_builder
        import build_ko_personas_swm_narrative as builder

        smoke_n = 2000
        showcase_n = 400
        card_path = REPO / "research" / "hf" / "KO_PERSONAS_51M_CARD.md"
        self.assertTrue(card_path.is_file())

        with tempfile.TemporaryDirectory(prefix="ko-personas-w3-test-") as td:
            data_dir = Path(td) / "dataset"

            core_info = builder.generate_smoke_core_dataset(data_dir, smoke_n, seed=20261403)
            pre_hashes = dict(core_info["core_hashes"])
            self.assertEqual(len(pre_hashes), 5)

            # Build unmodified optional domain extensions too
            ext_builder.build_for_dir(data_dir, seed=20261214)

            manifest = builder.build_extensions_for_dir(
                data_dir,
                seed=20261403,
                showcase_n=showcase_n,
                materialize_prose=True,
                update_checksums=True,
            )

            # 1. Core 5 immutability
            for fname, before_sha in pre_hashes.items():
                self.assertEqual(before_sha, builder.sha256_file(data_dir / fname))

            # 2. Exact unrounded GiB & GB projections + optional extension detection
            self.assertEqual(manifest["measured_run"]["total_agents"], smoke_n)
            self.assertEqual(manifest["measured_run"]["showcase_rows"], showcase_n)
            proj = manifest["projections_51m"]
            self.assertEqual(proj["target_rows"], 51_217_221)
            self.assertEqual(proj["optional_extensions_detected"], ["ext_energy_ev.parquet", "ext_epidemiology.parquet"])
            self.assertFalse(proj["optional_extensions_included_in_base_totals"])
            cmp_p = proj["compact_modular_mode"]
            full_p = proj["full_materialized_prose_mode"]
            opt_p = proj["optional_domain_extensions"]
            # Decimal GB must exceed binary GiB by ~7.374%
            self.assertGreater(cmp_p["total_gb"], cmp_p["total_gib"] * 1.07)
            self.assertGreater(full_p["total_gb"], full_p["total_gib"] * 1.07)
            self.assertGreater(opt_p["subtotal_gib"], 1.5)
            self.assertGreater(opt_p["with_optional_extensions_full_total_gib"], full_p["total_gib"])

            # Verify zero rounding drift against raw byte math
            tot_m = manifest["measured_run"]["totals"]
            exact_compact_bytes = (
                (tot_m["core_bytes"] + tot_m["ext_behavioral_swm_bytes"] + tot_m["ext_narrative_plan_bytes"])
                / smoke_n * 51_217_221
                + (tot_m["showcase_bytes"] / showcase_n) * 100_000
            )
            self.assertEqual(cmp_p["total_gib"], round(exact_compact_bytes / (1024 ** 3), 3))
            self.assertEqual(cmp_p["total_gb"], round(exact_compact_bytes / (10 ** 9), 3))

            # 3. 100% agent_id alignment
            expected_ids = np.arange(smoke_n, dtype=np.uint32)
            for mod in (
                "core_demographics.parquet", "spatial_kinship_od.parquet",
                "economy_finance.parquet", "psyche_behavior.parquet",
                "health_policy_civic.parquet", "ext_behavioral_swm.parquet",
                "ext_narrative_plan.parquet", "ext_energy_ev.parquet",
                "ext_epidemiology.parquet",
            ):
                ids = pq.read_table(data_dir / mod, columns=["agent_id"]).column(0).to_numpy()
                self.assertTrue(np.array_equal(ids, expected_ids), f"agent_id mismatch in {mod}")

            # 4. Full PGM invariants via DuckDB join
            con = duckdb.connect()
            try:
                cols = con.execute(
                    f"""
                    SELECT c.agent_id, c.age, c.marital_id, c.lfp_status,
                           s.household_id, s.hh_size, e.annual_wage_krw_k, e.income_decile,
                           e.housing_tenure, e.debt_to_income, p.hobby_mask,
                           b.loss_aversion_lambda, b.status_quo_bias, b.decoy_sensitivity,
                           b.present_bias_beta, b.social_desirability_bias,
                           b.housing_type_id, b.dsr_ratio, b.hobby_mask_clean,
                           b.career_goal_id, b.skill_mask, b.civic_role_id,
                           b.digital_ai_2024, b.digital_ai_2025, b.shortform_2024, b.shortform_2025,
                           b.hist_code_0, b.hist_code_1, b.hist_code_2, b.hist_code_3, b.hist_code_4, b.hist_code_5,
                           n.life_stage_id, n.hobby_primary_id, n.hobby_secondary_id
                    FROM read_parquet('{data_dir.as_posix()}/core_demographics.parquet') c
                    JOIN read_parquet('{data_dir.as_posix()}/spatial_kinship_od.parquet') s USING(agent_id)
                    JOIN read_parquet('{data_dir.as_posix()}/economy_finance.parquet') e USING(agent_id)
                    JOIN read_parquet('{data_dir.as_posix()}/psyche_behavior.parquet') p USING(agent_id)
                    JOIN read_parquet('{data_dir.as_posix()}/ext_behavioral_swm.parquet') b USING(agent_id)
                    JOIN read_parquet('{data_dir.as_posix()}/ext_narrative_plan.parquet') n USING(agent_id)
                    ORDER BY c.agent_id
                    """
                ).fetchnumpy()
            finally:
                con.close()

            age = cols["age"]
            lfp = cols["lfp_status"]
            hh_id = cols["household_id"]
            hh_size = cols["hh_size"]
            wage = cols["annual_wage_krw_k"]
            decile = cols["income_decile"]
            tenure = cols["housing_tenure"]
            marital = cols["marital_id"]
            dsr = cols["dsr_ratio"]
            ht = cols["housing_type_id"]
            hm_clean = cols["hobby_mask_clean"]
            sk_mask = cols["skill_mask"]
            stage = cols["life_stage_id"]
            cgoal = cols["career_goal_id"]

            # Household-consistent housing_type_id (0 mixed households!)
            order = np.argsort(hh_id, kind="mergesort")
            hh_s, ht_s = hh_id[order], ht[order]
            same_hh = np.flatnonzero(hh_s[1:] == hh_s[:-1])
            self.assertGreater(len(same_hh), 0)
            self.assertEqual(int(np.sum(ht_s[same_hh + 1] != ht_s[same_hh])), 0)

            # Zero age < 60 retired_senior
            self.assertFalse(np.any((age < 60) & (stage == 10)))
            self.assertTrue(np.all((stage >= 0) & (stage < len(renderer.LIFE_STAGES))))

            # Preschool hobbies & skills strictly safe
            pre_mask = age <= 6
            self.assertTrue(np.any(pre_mask))
            self.assertTrue(np.all((hm_clean[pre_mask] & (~builder.PRESCHOOL_ALLOW_MASK)) == 0))
            self.assertTrue(np.all((sk_mask[pre_mask] & np.uint32(1 << 31)) == 0))

            # Scrubbed DSR & hobbies & skills & goals & hist_code bounds
            self.assertTrue(np.all((dsr >= 0.0) & (dsr <= 0.65)))
            self.assertTrue(np.all(dsr[age < 19] == 0.0))
            self.assertTrue(np.all(dsr[(lfp != 1) | (wage == 0)] == 0.0))
            self.assertTrue(np.all((hm_clean[age < 19] & np.uint32((1 << 3) | (1 << 24) | (1 << 25) | (1 << 31))) == 0))
            self.assertFalse(np.any((ht == 4) & ((hh_size > 1) | (tenure == 0) | (tenure == 3))))
            self.assertTrue(np.all((builder._popcount32(hm_clean) >= 2) & (builder._popcount32(hm_clean) <= 3)))
            self.assertTrue(np.all(builder._popcount32(sk_mask) == 2))
            self.assertTrue(np.all((cgoal >= 0) & (cgoal < len(renderer.CAREER_GOAL_CATALOG))))
            self.assertTrue(np.all(cgoal[age < 19] <= 3))
            self.assertTrue(np.all(cgoal[age >= 19] >= 4))
            self.assertTrue(np.all(cols["civic_role_id"] <= 5))
            for k in range(5):
                self.assertTrue(np.all(cols[f"hist_code_{k}"] <= 4))
            self.assertTrue(np.all(cols["hist_code_5"] <= 5))
            self.assertTrue(np.all((cols["digital_ai_2024"] >= 0.0) & (cols["digital_ai_2025"] <= 1.0)))
            self.assertTrue(np.all(cols["digital_ai_2024"] <= cols["digital_ai_2025"] + 1e-6))
            self.assertTrue(np.all(cols["shortform_2024"] <= cols["shortform_2025"] + 1e-6))

            # 5. Materialized prose quality & uniqueness across all 17 shards
            all_ids: list[int] = []
            all_personas: list[str] = []
            for sido in range(17):
                tbl = pq.read_table(data_dir / "ext_prose_ko" / f"sido_{sido:02d}.parquet")
                self.assertTrue(np.all(tbl.column("sido_id").to_numpy() == sido))
                all_ids.extend(tbl.column("agent_id").to_pylist())
                for p_txt, pr_txt, dc_txt in zip(
                    tbl.column("persona").to_pylist(),
                    tbl.column("professional_persona").to_pylist(),
                    tbl.column("daily_civic_persona").to_pylist(),
                ):
                    all_personas.append(p_txt)
                    for txt in (p_txt, pr_txt, dc_txt):
                        self.assertTrue(txt.endswith("다.") or txt.endswith("요."))
                        _assert_no_batchim_before_yo(self, txt)
                        self.assertNotIn("/", txt)
                        self.assertNotIn("세종 세종시", txt)
                        self.assertNotIn("제주 제주시", txt)
                        self.assertFalse("가족 거주" in txt and ("혼자 사는" in txt or "혼자 지내는" in txt))
                        self.assertIsNone(STUTTER_STEM_RE.search(txt), f"stuttered stem in shard: {txt}")
                        for dup in DUPLICATE_STEM_PATTERNS:
                            self.assertNotIn(dup, txt)
            self.assertEqual(sorted(all_ids), list(range(smoke_n)))
            self.assertGreaterEqual(len(set(all_personas)) / len(all_personas), 0.995)

            # 6. Publisher staging + YAML configs sync for Compact (with optional ext) vs Full
            stage_cmp = Path(td) / "stage_compact"
            res_cmp = publisher.validate_and_stage(
                data_dir=data_dir,
                repo_id="yj2218/ko-personas-51m",
                stage_dir=stage_cmp,
                card_path=card_path,
                include_materialized_prose=False,
                copy_mode="symlink",
            )
            self.assertTrue(res_cmp["ok"])
            cmp_readme = (stage_cmp / "README.md").read_text(encoding="utf-8")
            self.assertNotIn("config_name: ext_prose_ko", cmp_readme)
            self.assertIn("config_name: ext_energy_ev", cmp_readme)
            self.assertIn("config_name: ext_epidemiology", cmp_readme)

            stage_full = Path(td) / "stage_full"
            res_full = publisher.validate_and_stage(
                data_dir=data_dir,
                repo_id="yj2218/ko-personas-51m",
                stage_dir=stage_full,
                card_path=card_path,
                include_materialized_prose=True,
                copy_mode="copy",
            )
            self.assertTrue(res_full["ok"])
            full_readme = (stage_full / "README.md").read_text(encoding="utf-8")
            self.assertIn("config_name: ext_prose_ko", full_readme)
            self.assertIsNotNone(publisher.verify_sha256sums_file(stage_full))

            cli_rc = publisher.run_cli([
                "--dir", str(data_dir),
                "--repo-id", "yj2218/ko-personas-51m",
                "--card", str(card_path),
                "--include-materialized-prose",
                "--dry-run",
            ])
            self.assertEqual(cli_rc, 0)

    def test_shuffled_sido_10pct_layout_and_capped_showcase_apportionment(self) -> None:
        import numpy as np
        import pyarrow as pa
        import pyarrow.parquet as pq
        import build_ko_personas_swm_narrative as builder

        card_path = REPO / "research" / "hf" / "KO_PERSONAS_51M_CARD.md"
        with tempfile.TemporaryDirectory(prefix="ko-personas-10pct-test-") as td:
            # 1. Exact capped showcase counts (zero shortfall!)
            for n_rows, req_show in ((50, 100_000), (100, 100), (200, 190)):
                sub = Path(td) / f"cap_{n_rows}"
                builder.generate_smoke_core_dataset(sub, n_rows, seed=777)
                m = builder.build_extensions_for_dir(sub, seed=777, showcase_n=req_show)
                self.assertEqual(m["measured_run"]["showcase_rows"], min(req_show, n_rows))
                self.assertEqual(pq.read_table(sub / "showcase_prose_ko.parquet").num_rows, min(req_show, n_rows))

            # 2. Shuffled-sido 10pct-style layout (exact build_ko_personas_10pct.py pattern)
            d10 = Path(td) / "shuffled_10pct"
            n_10 = 500
            builder.generate_smoke_core_dataset(d10, n_10, seed=20261403)
            rng = np.random.default_rng(42)
            perm = rng.permutation(n_10)
            new_aid = pa.array(np.arange(n_10, dtype=np.uint32), type=pa.uint32())
            for cf in builder.CORE_FILES:
                tbl = pq.read_table(d10 / cf).take(pa.array(perm))
                tbl = tbl.set_column(0, "agent_id", new_aid)
                pq.write_table(tbl, d10 / cf, compression="zstd", compression_level=3)
            (d10 / "SHA256SUMS").unlink()

            # Confirm sido_id is actually non-contiguous
            sids = pq.read_table(d10 / "core_demographics.parquet", columns=["sido_id"]).column(0).to_numpy()
            self.assertGreater(int(np.sum(np.diff(sids.astype(np.int32)) < 0)), 50)

            manifest = builder.build_extensions_for_dir(
                d10, seed=20261403, showcase_n=120, materialize_prose=True, update_checksums=True
            )
            self.assertEqual(manifest["measured_run"]["total_agents"], n_10)
            self.assertEqual(manifest["measured_run"]["showcase_rows"], 120)

            # Verify positional agent_id 0..N-1 in SWM/Plan, sorted unique in showcase, valid shards
            exp_ids = np.arange(n_10, dtype=np.uint32)
            for mod in ("ext_behavioral_swm.parquet", "ext_narrative_plan.parquet"):
                self.assertTrue(np.array_equal(pq.read_table(d10 / mod, columns=["agent_id"]).column(0).to_numpy(), exp_ids))
            sc_ids = pq.read_table(d10 / "showcase_prose_ko.parquet", columns=["agent_id"]).column(0).to_numpy()
            self.assertTrue(np.all(np.diff(sc_ids.astype(np.int64)) > 0))

            # Publisher dry-run with materialized prose must PASS cleanly on shuffled 10pct!
            res = publisher.validate_and_stage(
                data_dir=d10,
                repo_id="yj2218/ko-personas-10pct",
                stage_dir=Path(td) / "stage_10pct",
                card_path=card_path,
                include_materialized_prose=True,
            )
            self.assertTrue(res["ok"])

    def test_builder_rejects_malformed_cores_smoke_without_dir_and_bad_sums(self) -> None:
        import numpy as np
        import pyarrow as pa
        import pyarrow.parquet as pq
        import build_ko_personas_swm_narrative as builder

        # --smoke-n without --dir must fail closed
        with self.assertRaises(ValueError):
            builder.run_cli(["--smoke-n", "50"])

        with tempfile.TemporaryDirectory(prefix="ko-personas-badcore-") as td:
            base = Path(td) / "base"
            builder.generate_smoke_core_dataset(base, 60, seed=123)

            # 1. Reversed agent_id in core_demographics
            d_rev = Path(td) / "rev_core"
            shutil.copytree(base, d_rev)
            t = pq.read_table(d_rev / "core_demographics.parquet")
            t = t.set_column(0, "agent_id", pa.array(np.arange(59, -1, -1, dtype=np.uint32), type=pa.uint32()))
            pq.write_table(t, d_rev / "core_demographics.parquet")
            with self.assertRaises(ValueError):
                builder.build_extensions_for_dir(d_rev)

            # 2. Reversed agent_id in economy_finance
            d_revec = Path(td) / "rev_econ"
            shutil.copytree(base, d_revec)
            t = pq.read_table(d_revec / "economy_finance.parquet")
            t = t.set_column(0, "agent_id", pa.array(np.arange(59, -1, -1, dtype=np.uint32), type=pa.uint32()))
            pq.write_table(t, d_revec / "economy_finance.parquet")
            with self.assertRaises(ValueError):
                builder.build_extensions_for_dir(d_revec)

            # 3. Truncated economy_finance tail
            d_trunc = Path(td) / "trunc_econ"
            shutil.copytree(base, d_trunc)
            t = pq.read_table(d_trunc / "economy_finance.parquet").slice(0, 50)
            pq.write_table(t, d_trunc / "economy_finance.parquet")
            with self.assertRaises(ValueError):
                builder.build_extensions_for_dir(d_trunc)

            # 4. Out-of-range sido_id == 17
            d_sido = Path(td) / "bad_sido"
            shutil.copytree(base, d_sido)
            t = pq.read_table(d_sido / "core_demographics.parquet")
            sids = t.column("sido_id").to_numpy().copy()
            sids[-1] = 17
            t = t.set_column(1, "sido_id", pa.array(sids, type=pa.uint8()))
            pq.write_table(t, d_sido / "core_demographics.parquet")
            with self.assertRaises(ValueError):
                builder.build_extensions_for_dir(d_sido)

            # 5. Stale SHA256SUMS entries pruned after deleting ext_prose_ko and rebuilding without materialize
            d_prune = Path(td) / "prune_sums"
            shutil.copytree(base, d_prune)
            builder.build_extensions_for_dir(d_prune, showcase_n=20, materialize_prose=True, update_checksums=True)
            shutil.rmtree(d_prune / "ext_prose_ko")
            builder.build_extensions_for_dir(d_prune, showcase_n=20, materialize_prose=False, update_checksums=True)
            sums_txt = (d_prune / "SHA256SUMS").read_text(encoding="utf-8")
            self.assertNotIn("ext_prose_ko/", sums_txt)
            self.assertIsNotNone(publisher.verify_sha256sums_file(d_prune))

            # 6. Malicious / non-hex SHA256SUMS rejected by _update_sha256sums
            for bad_line in ("a" * 64 + "  ../evil\n", "z" * 64 + "  core_demographics.parquet\n", "a" * 64 + "  /etc/passwd\n"):
                d_badsum = Path(td) / f"badsum_{abs(hash(bad_line))}"
                shutil.copytree(base, d_badsum)
                (d_badsum / "SHA256SUMS").write_text(bad_line, encoding="utf-8")
                with self.assertRaises(ValueError):
                    builder._update_sha256sums(d_badsum, {})

            # 7. Non-integer age column (float32 and string) rejected fail-closed
            for tag, age_arr in (
                ("float_age", pa.array([30.5] * 60, type=pa.float32())),
                ("str_age", pa.array(["30"] * 60, type=pa.string())),
            ):
                d_age = Path(td) / tag
                shutil.copytree(base, d_age)
                t = pq.read_table(d_age / "core_demographics.parquet")
                t = t.set_column(t.schema.get_field_index("age"), "age", age_arr)
                pq.write_table(t, d_age / "core_demographics.parquet")
                with self.assertRaises(ValueError, msg=f"should reject {tag}"):
                    builder.build_extensions_for_dir(d_age)

            # 8. _update_sha256sums rejects symlink SHA256SUMS (victim untouched), stale duplicates, and escaping symlink entries
            d_sym = Path(td) / "sums_symlink_victim"
            shutil.copytree(base, d_sym)
            (d_sym / "SHA256SUMS").unlink()
            victim = d_sym / "victim.txt"
            victim.write_text("DO_NOT_OVERWRITE", encoding="utf-8")
            os.symlink(victim, d_sym / "SHA256SUMS")
            with self.assertRaises(ValueError):
                builder._update_sha256sums(d_sym, {"core_demographics.parquet": "a" * 64})
            self.assertEqual(victim.read_text(encoding="utf-8"), "DO_NOT_OVERWRITE")

            d_staledup = Path(td) / "sums_stale_dup"
            shutil.copytree(base, d_staledup)
            (d_staledup / "SHA256SUMS").write_text(
                f"{'a' * 64}  missing_file.parquet\n{'b' * 64}  missing_file.parquet\n",
                encoding="utf-8",
            )
            with self.assertRaises(ValueError):
                builder._update_sha256sums(d_staledup, {})

            d_escsym = Path(td) / "sums_esc_entry"
            shutil.copytree(base, d_escsym)
            os.symlink("/etc/passwd", d_escsym / "evil_link")
            (d_escsym / "SHA256SUMS").write_text(f"{'a' * 64}  evil_link\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                builder._update_sha256sums(d_escsym, {})

    def test_renderer_cli_edge_cases_quote_path_and_duckdb_pyarrow_parity(self) -> None:
        import pyarrow.parquet as pq
        import build_ko_personas_swm_narrative as builder

        with tempfile.TemporaryDirectory(prefix="ko-personas-render-") as td:
            # Directory path with single quote!
            q_dir = Path(td) / "o'reilly_data"
            builder.generate_smoke_core_dataset(q_dir, 120, seed=99)
            builder.build_extensions_for_dir(q_dir, seed=99, showcase_n=30)

            # Negative limit / batch-size 0 raise ValueError
            with self.assertRaises(ValueError):
                list(renderer.iter_rendered_batches(q_dir, limit=-1))
            with self.assertRaises(ValueError):
                list(renderer.iter_rendered_batches(q_dir, batch_size=0))
            with self.assertRaises(ValueError):
                renderer.run_cli(["--dir", str(q_dir), "--limit", "-5"])
            with self.assertRaises(ValueError):
                renderer.run_cli(["--dir", str(q_dir), "--batch-size", "0"])

            # limit=0 returns 0 rows in BOTH DuckDB and PyArrow fallback
            self.assertEqual(list(renderer.iter_rendered_batches(q_dir, limit=0)), [])
            out_zero = Path(td) / "zero.jsonl"
            self.assertEqual(renderer.run_cli(["--dir", str(q_dir), "--limit", "0", "--out", str(out_zero)]), 0)
            self.assertEqual(out_zero.read_text(encoding="utf-8"), "")

            # DuckDB vs PyArrow fallback exact byte-for-byte parity (with single-quote path AND bs=7)
            duck_rows = [r for b in renderer.iter_rendered_batches(q_dir, limit=25, batch_size=7) for r in b]
            self.assertEqual(len(duck_rows), 25)

            orig_duck = sys.modules.get("duckdb")
            sys.modules["duckdb"] = None  # type: ignore[assignment]
            try:
                self.assertEqual(list(renderer.iter_rendered_batches(q_dir, limit=0, batch_size=7)), [])
                pa_rows = [r for b in renderer.iter_rendered_batches(q_dir, limit=25, batch_size=7) for r in b]
            finally:
                if orig_duck is not None:
                    sys.modules["duckdb"] = orig_duck
                else:
                    sys.modules.pop("duckdb", None)
            self.assertEqual(duck_rows, pa_rows)

            # Also verify rendering WITHOUT ext_behavioral_swm.parquet (has_swm=False) never gives adult preschool goal 0
            no_swm_dir = Path(td) / "no_swm"
            shutil.copytree(q_dir, no_swm_dir)
            (no_swm_dir / "ext_behavioral_swm.parquet").unlink()
            rows_no_swm = [r for b in renderer.iter_rendered_batches(no_swm_dir, age_min=25, limit=20) for r in b]
            self.assertGreater(len(rows_no_swm), 0)
            for r in rows_no_swm:
                self.assertNotIn("건강하게 자라며 친구와 어울리기", r["professional_persona"])

            # Verify parquet output CLI with single-quote path
            out_pq = Path(td) / "out.parquet"
            self.assertEqual(
                renderer.run_cli(["--dir", str(q_dir), "--sido", "0", "--limit", "10", "--format", "parquet", "--out", str(out_pq)]),
                0,
            )
            self.assertLessEqual(pq.read_table(out_pq).num_rows, 10)

    def test_publisher_adversarial_security_regressions(self) -> None:
        import numpy as np
        import pyarrow as pa
        import pyarrow.parquet as pq
        import build_ko_personas_swm_narrative as builder

        card_path = REPO / "research" / "hf" / "KO_PERSONAS_51M_CARD.md"
        with tempfile.TemporaryDirectory(prefix="ko-personas-sec-") as td:
            data_dir = Path(td) / "clean_dataset"
            builder.generate_smoke_core_dataset(data_dir, 80, seed=20261403)
            builder.build_extensions_for_dir(data_dir, seed=20261403, showcase_n=30, materialize_prose=True, update_checksums=True)

            # 1. Destructive --stage-dir inside --dir rejected (and source shards untouched!)
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=data_dir,
                    repo_id="yj2218/ko-personas-51m",
                    stage_dir=data_dir / "ext_prose_ko",
                    card_path=card_path,
                )
            self.assertEqual(len(list((data_dir / "ext_prose_ko").glob("sido_*.parquet"))), 17)

            # 2. Pre-existing non-empty --stage-dir rejected (sentinel untouched!)
            nonempty_stage = Path(td) / "nonempty_stage"
            nonempty_stage.mkdir()
            sentinel = nonempty_stage / "DO_NOT_DELETE.txt"
            sentinel.write_text("precious", encoding="utf-8")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=data_dir,
                    repo_id="yj2218/ko-personas-51m",
                    stage_dir=nonempty_stage,
                    card_path=card_path,
                )
            self.assertTrue(sentinel.is_file())

            # 3. Symlink --stage-dir rejected (target untouched!)
            real_target = Path(td) / "real_target"
            real_target.mkdir()
            (real_target / "KEEP.txt").write_text("ok", encoding="utf-8")
            sym_stage = Path(td) / "sym_stage"
            os.symlink(real_target, sym_stage)
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=data_dir,
                    repo_id="yj2218/ko-personas-51m",
                    stage_dir=sym_stage,
                    card_path=card_path,
                )
            self.assertTrue((real_target / "KEEP.txt").is_file())

            # Helper to clone dataset without SHA256SUMS for targeted fault injection
            def _clone(name: str) -> Path:
                dst = Path(td) / name
                shutil.copytree(data_dir, dst)
                (dst / "SHA256SUMS").unlink()
                return dst

            # 4. Prose injections in showcase (blocked name, obfuscated blocked name, PII, 기타)
            for tag, bad_text in (
                ("sc_blocked", "윤석열은 서울 종로구에 거주하는 60대다."),
                ("sc_obf", "윤\u200b석\u200d열은 서울 종로구에 거주하는 60대다."),
                ("sc_filler", "윤\u3164석\u3164열은 서울 종로구에 거주하는 60대다."),
                ("sc_pii", "연락처 010-1234-5678 주민번호 900101-1234567 입니다."),
                ("sc_gita", "기타민수는 서울에 산다."),
            ):
                d = _clone(tag)
                sc = pq.read_table(d / "showcase_prose_ko.parquet")
                p_vals = sc.column("persona").to_pylist()
                p_vals[0] = bad_text
                sc = sc.set_column(sc.schema.get_field_index("persona"), "persona", pa.array(p_vals, type=pa.string()))
                pq.write_table(sc, d / "showcase_prose_ko.parquet")
                with self.assertRaises(ValueError, msg=f"should reject {tag}"):
                    publisher.validate_and_stage(data_dir=d, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / f"st_{tag}", card_path=card_path)

            # 5. Prose injections in ext_prose_ko/sido_00.parquet
            for tag, bad_text in (
                ("sh_blocked", "이재명은 경기 성남시에 거주하는 60대다."),
                ("sh_pii", "이메일 user@example.com 전화 010-9876-5432 입니다."),
                ("sh_gita", "기타지훈은 서울에 산다."),
            ):
                d = _clone(tag)
                sh0 = pq.read_table(d / "ext_prose_ko" / "sido_00.parquet")
                p_vals = sh0.column("persona").to_pylist()
                p_vals[0] = bad_text
                sh0 = sh0.set_column(sh0.schema.get_field_index("persona"), "persona", pa.array(p_vals, type=pa.string()))
                pq.write_table(sh0, d / "ext_prose_ko" / "sido_00.parquet")
                with self.assertRaises(ValueError, msg=f"should reject {tag}"):
                    publisher.validate_and_stage(
                        data_dir=d, repo_id="yj2218/ko-personas-51m",
                        stage_dir=Path(td) / f"st_{tag}", card_path=card_path,
                        include_materialized_prose=True,
                    )

            # 6. Strict Arrow dtype checks (int64/float64 agent_id, float64 sido_id, int64 persona)
            d_i64 = _clone("dtype_i64")
            t = pq.read_table(d_i64 / "ext_behavioral_swm.parquet")
            t = t.set_column(0, "agent_id", pa.array(np.arange(80, dtype=np.int64), type=pa.int64()))
            pq.write_table(t, d_i64 / "ext_behavioral_swm.parquet")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_i64, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_i64", card_path=card_path)

            d_scf = _clone("dtype_sc_float")
            sc = pq.read_table(d_scf / "showcase_prose_ko.parquet")
            sc = sc.set_column(0, "agent_id", pa.array([float(x) + 0.7 for x in sc.column("agent_id").to_pylist()], type=pa.float64()))
            pq.write_table(sc, d_scf / "showcase_prose_ko.parquet")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_scf, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_scf", card_path=card_path)

            d_shf = _clone("dtype_sh_float")
            sh0 = pq.read_table(d_shf / "ext_prose_ko" / "sido_00.parquet")
            sh0 = sh0.set_column(1, "sido_id", pa.array([0.8] * sh0.num_rows, type=pa.float64()))
            pq.write_table(sh0, d_shf / "ext_prose_ko" / "sido_00.parquet")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=d_shf, repo_id="yj2218/ko-personas-51m",
                    stage_dir=Path(td) / "st_shf", card_path=card_path,
                    include_materialized_prose=True,
                )

            # 7. Broken symlinks (SHA256SUMS and optional ext_energy_ev.parquet)
            d_bsum = _clone("broken_sum")
            os.symlink("/nonexistent_escape_target_xyz", d_bsum / "SHA256SUMS")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_bsum, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_bsum", card_path=card_path)

            d_bev = _clone("broken_ev")
            os.symlink("/nonexistent_ev_target_xyz", d_bev / "ext_energy_ev.parquet")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_bev, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_bev", card_path=card_path)

            # 8. Empty, duplicate, and partial SHA256SUMS
            d_esum = _clone("empty_sum")
            (d_esum / "SHA256SUMS").write_text("", encoding="utf-8")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_esum, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_esum", card_path=card_path)

            d_dsum = Path(td) / "dup_sum"
            shutil.copytree(data_dir, d_dsum)
            first_line = (d_dsum / "SHA256SUMS").read_text(encoding="utf-8").splitlines()[0]
            with (d_dsum / "SHA256SUMS").open("a", encoding="utf-8") as fh:
                fh.write(first_line + "\n")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_dsum, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_dsum", card_path=card_path)

            d_psum = _clone("partial_sum")
            dict_sha = publisher.sha256_file(d_psum / "dictionaries.json")
            (d_psum / "SHA256SUMS").write_text(f"{dict_sha}  dictionaries.json\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_psum, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_psum", card_path=card_path)

            # 9. Cross-shard agent_id swap between sido_00 and sido_01 rejected against core_demographics
            d_swap = _clone("shard_swap")
            sh0 = pq.read_table(d_swap / "ext_prose_ko" / "sido_00.parquet")
            sh1 = pq.read_table(d_swap / "ext_prose_ko" / "sido_01.parquet")
            a0 = sh0.column("agent_id").to_pylist()
            a1 = sh1.column("agent_id").to_pylist()
            a0[0], a1[0] = a1[0], a0[0]
            sh0 = sh0.set_column(0, "agent_id", pa.array(a0, type=pa.uint32()))
            sh1 = sh1.set_column(0, "agent_id", pa.array(a1, type=pa.uint32()))
            pq.write_table(sh0, d_swap / "ext_prose_ko" / "sido_00.parquet")
            pq.write_table(sh1, d_swap / "ext_prose_ko" / "sido_01.parquet")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=d_swap, repo_id="yj2218/ko-personas-51m",
                    stage_dir=Path(td) / "st_swap", card_path=card_path,
                    include_materialized_prose=True,
                )

            # 10. Malformed dictionaries.json, stale manifest total_agents, whitespace-only card
            d_badj = _clone("bad_json")
            (d_badj / "dictionaries.json").write_text("{BROKEN JSON!!!", encoding="utf-8")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_badj, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_badj", card_path=card_path)

            d_stale = _clone("stale_manifest")
            m_obj = json.loads((d_stale / "ext_swm_narrative_manifest.json").read_text(encoding="utf-8"))
            m_obj["measured_run"]["total_agents"] = 999999
            (d_stale / "ext_swm_narrative_manifest.json").write_text(json.dumps(m_obj), encoding="utf-8")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_stale, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_stale", card_path=card_path)

            ws_card = Path(td) / "ws_card.md"
            ws_card.write_text("   \n\t\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=data_dir, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_wscard", card_path=ws_card)

            # 11. Iteration 2 regressions: attached-Hangul PII, full_name PII / ZW-gita, legit '통기타' PASS,
            # non-dict measured_run / boolean total_agents / primitive dictionaries.json, and live-mode tmp cleanup
            for tag, col_name, bad_val in (
                ("pii_josa_phone", "daily_civic_persona", "연락처는 010-1234-5678입니다."),
                ("pii_josa_rrn", "professional_persona", "주민번호는 900101-1234567이다."),
                ("pii_zw_phone", "daily_civic_persona", "연락처는 010-\u200b1234-5678입니다."),
                ("pii_zw_email", "daily_civic_persona", "이메일 user@\u200bexample.com으로 연락하세요."),
                ("pii_zw_rrn", "professional_persona", "주민번호 900101-\u200b1234567이다."),
                ("pii_full_name", "full_name", "user@example.com"),
                ("pii_zw_full_name", "full_name", "010-\u200b1234-5678"),
                ("zw_gita_fn", "full_name", "기\u200b타민수"),
                ("zw_gita_prose", "persona", "기\u200b타민수는 서울에 산다."),
                ("split_2_1", "persona", "윤석 열은 서울 종로구에 산다."),
                ("split_4char", "persona", "신 사 임 당은 강릉 출신이다."),
                ("hon_2char_single", "persona", "1960년생 김구님과 서울에 산다."),
                ("hon_2char_split", "persona", "1960년생 고 건님께 인사했다."),
                # Iteration 5 regressions: past copula, '에서', double-josa, Cc control chars,
                # invisible-only empty / split ellipsis, and blocked full_name with honorific/josa
                ("copula_2char_1", "persona", "서울에서 만난 사람은 김구였다."),
                ("copula_2char_2", "persona", "강연을 맡은 분은 조국님이었다."),
                ("copula_2char_3", "persona", "멘토는 박진씨였다."),
                ("copula_2char_split", "persona", "멘토는 김 구씨였다."),
                ("josa_eseo_2char", "persona", "조국님에서 연락이 왔다."),
                ("djosa_2char_1", "persona", "김구님에게도 소식을 전했다."),
                ("djosa_2char_2", "persona", "조국님께서도 참석했다."),
                ("djosa_2char_3", "persona", "박진님과는 오랫동안 일했다."),
                ("cc_pii_phone", "daily_civic_persona", "010-\x001234-5678입니다."),
                ("cc_pii_email", "daily_civic_persona", "user@\x01example.com"),
                ("cc_gita_prose", "persona", "서울에 사는 기\x01타민수는 직장인이다."),
                ("cc_pii_full_name", "full_name", "010-\x011234-5678"),
                ("inv_empty_prose", "persona", "\u200b\u3164"),
                ("inv_empty_fn", "full_name", "\u3164"),
                ("inv_split_ellip", "persona", "서울에 사는 민수는 .\u200b.\u200b. 회사원이다."),
                ("fn_blocked_hon_1", "full_name", "이재명씨"),
                ("fn_blocked_hon_2", "full_name", "윤석열님"),
                ("fn_blocked_hon_3", "full_name", "김구님"),
                ("fn_blocked_hon_4", "full_name", "김구씨"),
                ("fn_blocked_hon_5", "full_name", "조국님과"),
            ):
                d = _clone(tag)
                sc = pq.read_table(d / "showcase_prose_ko.parquet")
                vals = sc.column(col_name).to_pylist()
                vals[0] = bad_val
                sc = sc.set_column(sc.schema.get_field_index(col_name), col_name, pa.array(vals, type=pa.string()))
                pq.write_table(sc, d / "showcase_prose_ko.parquet")
                with self.assertRaises(ValueError, msg=f"should reject {tag}"):
                    publisher.validate_and_stage(
                        data_dir=d, repo_id="yj2218/ko-personas-51m",
                        stage_dir=Path(td) / f"st_{tag}", card_path=card_path,
                    )

            # Legitimate '통기타' in prose must PASS!
            d_guitar = _clone("legit_guitar")
            sc = pq.read_table(d_guitar / "showcase_prose_ko.parquet")
            vals = sc.column("daily_civic_persona").to_pylist()
            vals[0] = "주말에는 동네 공원에서 통기타를 치며 음악을 즐긴다."
            sc = sc.set_column(sc.schema.get_field_index("daily_civic_persona"), "daily_civic_persona", pa.array(vals, type=pa.string()))
            pq.write_table(sc, d_guitar / "showcase_prose_ko.parquet")
            res_guitar = publisher.validate_and_stage(
                data_dir=d_guitar, repo_id="yj2218/ko-personas-51m",
                stage_dir=Path(td) / "st_guitar", card_path=card_path,
            )
            self.assertTrue(res_guitar["ok"])

            # Non-dict measured_run (must raise ValueError, not AttributeError) & primitive dictionaries.json
            d_mnull = _clone("manifest_mnull")
            (d_mnull / "ext_swm_narrative_manifest.json").write_text('{"measured_run": null}', encoding="utf-8")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_mnull, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_mnull", card_path=card_path)

            d_dprim = _clone("dict_primitive")
            (d_dprim / "dictionaries.json").write_text("123", encoding="utf-8")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(data_dir=d_dprim, repo_id="yj2218/ko-personas-51m", stage_dir=Path(td) / "st_dprim", card_path=card_path)

            # Live-mode run_cli without --stage-dir must not leak /tmp/ko-personas-hf-stage-* on validation failure
            tmp_root = Path(tempfile.gettempdir())
            before_dirs = set(tmp_root.glob("ko-personas-hf-stage-*"))
            with self.assertRaises(ValueError):
                publisher.run_cli([
                    "--dir", str(d_mnull),
                    "--repo-id", "yj2218/ko-personas-51m",
                    "--card", str(card_path),
                ])
            after_dirs = set(tmp_root.glob("ko-personas-hf-stage-*"))
            self.assertEqual(after_dirs - before_dirs, set())


if __name__ == "__main__":
    unittest.main(verbosity=2)
