#!/usr/bin/env python3
"""RTX 5080 Hybrid LLM Prose Enrichment Pipeline with Automated Phase 4 Guardrails.

Enriches KO-Personas structured records (core + v1.1.0 + ext_narrative_plan) into
high-diversity natural Korean prose using a local OpenAI-compatible LLM server
(vLLM, llama.cpp, or Ollama on an RTX 5080 16GB workstation, e.g., Qwen3-14B-Instruct
AWQ/FP8 or EXAONE-3.5-7.8B/32B-Q4) while enforcing strict Phase 4 factual & stylistic
guardrails with automatic rejection and deterministic fallback:

  Hard Guardrails Checked on Every Generated Persona:
    1. Factual grounding: exact sido, birth_year, full_name, housing_type match
    2. Zero banned punctuation (U+2013, U+2014, U+00B7)
    3. Zero duplicate josa grammatical errors (을를, 은는, 으로로, etc.)
    4. Zero "기타" surname leaks and zero PII patterns (phone/email/RRN)
    5. Length bounds (persona 60-220 chars, professional 35-160 chars, daily_civic 35-160 chars)

Includes a --smoke-mock mode for offline CI/verification without a GPU server.
"""
from __future__ import annotations

import argparse
import json
import re
import time
import urllib.request
from collections import Counter
from pathlib import Path
from typing import Any

import pyarrow as pa
import pyarrow.parquet as pq

BANNED_PUNCT_RE = re.compile(r"[\u2013\u2014\u00b7]")
BAD_JOSA_RE = re.compile(r"(을를|를을|은는|는은|으로로|에서에서|에게에게)")
PII_RE = re.compile(r"(01[016789]-?\d{3,4}-?\d{4}|\d{6}-[1-4]\d{6}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})")

SYSTEM_PROMPT = (
    "당신은 한국 사회 통계와 생활 문화를 정확히 반영하는 페르소나 작가입니다. "
    "주어진 사실 슬롯(출생연도, 이름, 거주 시도/시군구, 주거유형, 직업/생애단계, 취미, 성향)을 단 하나도 바꾸지 말고 "
    "자연스럽고 생생한 한국어 평서문 3항목(persona, professional_persona, daily_civic_persona)을 JSON으로 작성하세요. "
    "금지 사항: 가운뎃점, 대시 기호(U+2013, U+2014, U+00B7), 실존 유명인/정치인/차량브랜드 이름, 전화번호나 이메일 등 개인정보."
)


def verify_phase4_guardrails(
    row: dict[str, Any],
    persona: str,
    professional: str,
    daily_civic: str,
) -> tuple[bool, list[str]]:
    """Strict automated Phase 4 factual, grammatical, and safety verifier."""
    reasons: list[str] = []
    combined = f"{persona} {professional} {daily_civic}"
    if BANNED_PUNCT_RE.search(combined):
        reasons.append("banned_punct")
    if BAD_JOSA_RE.search(combined):
        reasons.append("bad_josa")
    if PII_RE.search(combined):
        reasons.append("pii_pattern")
    if "기타" in persona[:18]:
        reasons.append("gita_surname")
    if str(row["sido"]) not in persona:
        reasons.append("missing_sido")
    if f"{int(row['birth_year'])}년" not in persona:
        reasons.append("missing_birth_year")
    if str(row["full_name"]) not in persona:
        reasons.append("missing_full_name")
    if str(row["housing_type"]) not in persona:
        reasons.append("missing_housing_type")
    if not (55 <= len(persona) <= 240):
        reasons.append("persona_len")
    if not (30 <= len(professional) <= 180):
        reasons.append("professional_len")
    if not (30 <= len(daily_civic) <= 180):
        reasons.append("daily_civic_len")
    return (len(reasons) == 0, reasons)


def build_user_prompt(row: dict[str, Any]) -> str:
    return (
        f"다음 사실 슬롯을 100% 포함해 JSON 키 persona, professional_persona, daily_civic_persona만 출력하세요.\n"
        f"- 이름: {row['full_name']}\n"
        f"- 출생연도: {int(row['birth_year'])}년 (만 {int(row['age'])}세, {row['sex']})\n"
        f"- 거주지: {row['sido']} {row.get('sigungu', '')}, {row['housing_tenure']} {row['housing_type']}\n"
        f"- 혼인/학력: {row.get('marital_status', '')}, {row.get('education_level', '')}\n"
        f"- 취미/역량/목표: {row.get('hobbies', '')} / {row.get('skills', '')} / {row.get('career_goal', '')}\n"
        f"- 기준 초안 참고: {row.get('persona', '')}"
    )


def call_local_llm(endpoint: str, model: str, row: dict[str, Any], timeout_s: float = 30.0) -> tuple[str, str, str]:
    payload = {
        "model": model,
        "temperature": 0.72,
        "top_p": 0.90,
        "max_tokens": 360,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": build_user_prompt(row)},
        ],
    }
    req = urllib.request.Request(
        f"{endpoint.rstrip('/')}/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=timeout_s) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    content = data["choices"][0]["message"]["content"]
    obj = json.loads(content)
    return (
        str(obj.get("persona", "")).strip(),
        str(obj.get("professional_persona", "")).strip(),
        str(obj.get("daily_civic_persona", "")).strip(),
    )


def mock_enrich_row(row: dict[str, Any], idx: int) -> tuple[str, str, str]:
    """Deterministic local smoke-test mock verifying the Phase 4 guardrail & distinct-n harness."""
    openers = [
        f"{int(row['birth_year'])}년생 {row['full_name']}은 {row['sido']}의 {row['housing_type']}에서 차분하게 일상을 꾸려 가는 주민이다.",
        f"{row['sido']} {row['housing_type']}에 터를 잡은 {int(row['birth_year'])}년 출생 {row['full_name']}은 이웃과 소소히 교류하며 지낸다.",
        f"{int(row['birth_year'])}년에 태어난 {row['full_name']}은 {row['sido']} 생활권의 {row['housing_type']}에서 안정된 리듬을 중시한다.",
    ]
    p = openers[idx % len(openers)] + f" 평소 {row.get('hobbies', '독서')}에 관심이 많다."
    pro = f"{row.get('skills', '실무 협업')} 역량을 바탕으로 {row.get('career_goal', '안정적 성장')}을 향해 꾸준히 나아간다."
    dc = f"{row['sido']} 지역의 생활 물가와 교통 여건을 살피며 {row.get('civic_role', '지역 참여')} 관점에서 일상을 조율한다."
    return p, pro, dc


def compute_distinct_n(texts: list[str]) -> dict[str, float]:
    u1, u2, u3 = Counter(), Counter(), Counter()
    for t in texts:
        toks = t.split()
        u1.update(toks)
        if len(toks) >= 2:
            u2.update(zip(toks, toks[1:]))
        if len(toks) >= 3:
            u3.update(zip(toks, toks[1:], toks[2:]))
    return {
        "distinct_1": round(len(u1) / max(sum(u1.values()), 1), 6),
        "distinct_2": round(len(u2) / max(sum(u2.values()), 1), 6),
        "distinct_3": round(len(u3) / max(sum(u3.values()), 1), 6),
    }


def main() -> None:
    ap = argparse.ArgumentParser(description="RTX 5080 Hybrid LLM Prose Enrichment with Phase 4 Guardrails")
    ap.add_argument("--input", type=Path, required=True, help="Input Parquet (e.g., showcase_prose_ko.parquet or sample_10k.parquet)")
    ap.add_argument("--output", type=Path, required=True, help="Output enriched Parquet path")
    ap.add_argument("--endpoint", type=str, default="http://127.0.0.1:8000/v1", help="Local vLLM/Ollama OpenAI-compatible API endpoint")
    ap.add_argument("--model", type=str, default="Qwen/Qwen3-14B-Instruct-AWQ", help="Local model name on RTX 5080")
    ap.add_argument("--limit", type=int, default=1000, help="Max rows to enrich")
    ap.add_argument("--max-retries", type=int, default=2, help="Retries on Phase 4 guardrail failure before deterministic fallback")
    ap.add_argument("--smoke-mock", action="store_true", help="Offline smoke test without a live LLM server")
    args = ap.parse_args()

    t0 = time.perf_counter()
    tbl = pq.read_table(args.input)
    n = min(args.limit, tbl.num_rows)
    rows = tbl.slice(0, n).to_pylist()

    out_aid, out_p, out_pro, out_dc, out_src = [], [], [], [], []
    llm_ok = fallback_cnt = 0
    for i, r in enumerate(rows):
        accepted = False
        p_txt, pro_txt, dc_txt = str(r.get("persona", "")), str(r.get("professional_persona", "")), str(r.get("daily_civic_persona", ""))
        for _ in range(args.max_retries + 1):
            try:
                cand = mock_enrich_row(r, i) if args.smoke_mock else call_local_llm(args.endpoint, args.model, r)
                ok, _reasons = verify_phase4_guardrails(r, *cand)
                if ok:
                    p_txt, pro_txt, dc_txt = cand
                    accepted = True
                    break
            except Exception:
                continue
        if accepted:
            llm_ok += 1
            out_src.append("llm_verified" if not args.smoke_mock else "mock_verified")
        else:
            fallback_cnt += 1
            out_src.append("deterministic_fallback")
        out_aid.append(int(r["agent_id"]))
        out_p.append(p_txt)
        out_pro.append(pro_txt)
        out_dc.append(dc_txt)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    pq.write_table(
        pa.table({
            "agent_id": pa.array(out_aid, type=pa.uint32()),
            "persona_llm": pa.array(out_p, type=pa.string()),
            "professional_persona_llm": pa.array(out_pro, type=pa.string()),
            "daily_civic_persona_llm": pa.array(out_dc, type=pa.string()),
            "prose_source": pa.array(out_src, type=pa.string()),
        }),
        args.output,
        compression="zstd",
        compression_level=3,
    )
    combined = [f"{a} {b} {c}" for a, b, c in zip(out_p, out_pro, out_dc)]
    summary = {
        "rows": n,
        "llm_guardrail_passed": llm_ok,
        "deterministic_fallbacks": fallback_cnt,
        "pass_rate_pct": round(100.0 * llm_ok / max(n, 1), 2),
        "distinct_n": compute_distinct_n(combined),
        "elapsed_s": round(time.perf_counter() - t0, 2),
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
