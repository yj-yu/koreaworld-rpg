#!/usr/bin/env python3
"""Validate, stage, and publish KO-Personas-Full-51M modular Parquet release to Hugging Face.

Security & Integrity Guarantees (enforced fail-closed in BOTH --dry-run and live mode):
- Strict Hugging Face repo_id validation (anchored with \\Z, no '..', no '.git',
  no trailing '.'/'-', no whitespace/control chars, org/name format).
- Non-destructive --stage-dir protection: rejects symlink --stage-dir, rejects
  --stage-dir equal to / ancestor of / inside --dir, and refuses to overwrite or
  delete any pre-existing non-empty directory.
- Strict path-traversal and broken/escaping symlink protection across --dir,
  optional extensions, metadata JSONs, ext_prose_ko/, and SHA256SUMS.
- Enforces strict Arrow column dtypes (uint32 agent_id, uint8 sido_id, string
  prose columns, zero NULLs) across all full-population modules, showcase, and
  prose shards.
- Verifies all 5 core Parquet modules + ext_behavioral_swm.parquet +
  ext_narrative_plan.parquet (+ optional ext_energy_ev/ext_epidemiology if present)
  have identical row count N and exact positional agent_id == 0..N-1.
- Scans ALL 3 prose columns (persona, professional_persona, daily_civic_persona)
  in BOTH showcase_prose_ko.parquet and ext_prose_ko/sido_00..16.parquet for zero
  NULLs, zero empty strings (including invisible-only), zero '...' truncations,
  zero disallowed Cc control characters, zero banned punctuation
  (U+2013/U+2014/U+00B7), zero PII patterns, zero '기타' leaks, and zero blocked
  public-figure names (with Unicode Cf/M*/Cc/Hangul-filler normalization).
- Cross-checks ext_prose_ko/sido_XX.parquet rows against core_demographics.parquet
  sido_id per agent_id so cross-shard swaps are rejected.
- Verifies SHA256SUMS completeness (rejects empty, duplicate, malformed, broken
  symlink, or partial SHA256SUMS omitting any staged Parquet file).
- Validates JSON metadata (ext_swm_narrative_manifest.json total_agents == N,
  dictionaries.json, extension_manifest.json) and rejects empty/banned-punct cards.
- Dynamically syncs YAML frontmatter configs: in staged README.md to match the
  exact staged Parquet files.
- --dry-run runs 100% offline without requiring huggingface_hub or HF_TOKEN.
- Live mode lazily imports HfApi and prefers upload_large_folder() with fallback
  to upload_folder().
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
import unicodedata
from pathlib import Path
from typing import Any

SCRIPTS_DIR = Path(__file__).resolve().parent
REPO = SCRIPTS_DIR.parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from render_ko_personas_prose import (
    BANNED_PUNCT_RE,
    BLOCKED_POLITICIAN_NAMES,
    HANGUL_FILLER_CPS,
    is_blocked_public_figure_name,
    normalize_name_for_blocklist,
    to_well_formed,
)

REPO_ID_RE = re.compile(
    r"\A[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?/[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?\Z"
)
HEX64_RE = re.compile(r"\A[0-9a-fA-F]{64}\Z")

PII_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("email", re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")),
    ("rrn", re.compile(r"(?<!\d)\d{6}-\d{7}(?!\d)")),
    ("mobile_phone", re.compile(r"(?<!\d)01[016789]-\d{3,4}-\d{4}(?!\d)")),
    ("landline_phone", re.compile(r"(?<!\d)0(?:2|[3-6]\d)-\d{3,4}-\d{4}(?!\d)")),
    ("url", re.compile(r"https?://", re.IGNORECASE)),
    ("street_address", re.compile(r"\d+\s*번지")),
)

GITA_SURNAME_RE = re.compile(
    r"(?<![가-힣])기타"
    r"(?!(?:은|는|이|가|을|를|의|와|과|도|로|만|에|에서|으로|이나|이랑|처럼|보다|까지|부터|이다|이며|입니다)(?![가-힣]))"
    r"[가-힣]{2,3}"
    r"(?=(?:은|는|이|가|을|를|의|와|과|도|만|로|으로|에게|랑|이랑|이나|씨|님|입니다|이다|이며|이에요|예요|\s|$|[,.!?()\[\]]))"
)

_BLOCKED_NAMES_3PLUS: tuple[str, ...] = tuple(
    sorted((n for n in BLOCKED_POLITICIAN_NAMES if len(n) >= 3), key=len, reverse=True)
)
_BLOCKED_3PLUS_PAT = "|".join(re.escape(n) for n in _BLOCKED_NAMES_3PLUS)
_BLOCKED_3PLUS_RE = re.compile(_BLOCKED_3PLUS_PAT)
_BLOCKED_NAMES_2: frozenset[str] = frozenset(n for n in BLOCKED_POLITICIAN_NAMES if len(n) <= 2)
_BLOCKED_2CHAR_QUICK_PAT = "|".join(
    (re.escape(n[0]) + r"\s*" + re.escape(n[1])) if len(n) == 2 else re.escape(n)
    for n in sorted(_BLOCKED_NAMES_2)
)
_ARROW_UNSAFE_PROSE_PAT = (
    r"[^가-힣0-9A-Za-z .,!?%()\"'~\-/:+]|^\s*$|\.\.\.|기타|@|(?i)https?://|\d\s*번지|\d{2,6}-\d{3,7}"
)
RELEASE_VERSION_RE = re.compile(r"\Av\d+\.\d+\.\d+(?:-[A-Za-z0-9.]+)?\Z")
_HANGUL_TOKEN_RE = re.compile(r"[가-힣]+")
_FAST_SAFE_PROSE_RE = re.compile(r"\A[가-힣0-9A-Za-z .,!?%()\"'~\-/:+]+\Z")
_NON_ALNUM_HANGUL_RE = re.compile(r"[^가-힣0-9A-Za-z]+")
_DISALLOWED_CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]")

_HONORIFIC_SUFFIXES: tuple[str, ...] = ("씨", "님")
_JOSA_SUFFIXES: tuple[str, ...] = tuple(
    sorted(
        {
            # 4+ char copulas & double-josa compounds
            "이었습니다", "였습니다", "이었어요", "였어요",
            "으로부터의", "로부터의", "으로부터", "로부터",
            "으로서의", "로서의",
            # 3-char copulas, josa & double-josa compounds
            "입니다", "이었다", "으로서", "께서는", "에게는", "에게서", "한테서",
            "이에요", "에서도", "에서는", "에서만", "에게도", "에게만", "께서도",
            "한테도", "한테만", "부터는", "부터도", "까지는", "까지도", "처럼은",
            "보다는", "보다도",
            # 2-char copulas, josa & double-josa compounds
            "였다", "로서", "으로", "에게", "께서", "에서", "예요", "이다", "이며",
            "이랑", "이나", "처럼", "보다", "까지", "부터", "한테", "하고", "이야",
            "께도", "께만", "만은", "만이", "만을", "만의", "만도",
            "과는", "와는", "과도", "와도",
            # 1-char josa
            "께", "만", "은", "는", "이", "가", "을", "를", "의", "와", "과", "도", "로", "랑", "나",
        },
        key=lambda s: (-len(s), s),
    )
)

CORE_MODULES: tuple[str, ...] = (
    "core_demographics.parquet",
    "spatial_kinship_od.parquet",
    "economy_finance.parquet",
    "psyche_behavior.parquet",
    "health_policy_civic.parquet",
)

REQUIRED_EXTENSIONS: tuple[str, ...] = (
    "ext_behavioral_swm.parquet",
    "ext_narrative_plan.parquet",
)

OPTIONAL_EXTENSIONS: tuple[str, ...] = (
    "ext_energy_ev.parquet",
    "ext_epidemiology.parquet",
)

PROSE_COLUMNS: tuple[str, ...] = (
    "persona",
    "professional_persona",
    "daily_civic_persona",
)


def validate_repo_id(repo_id: str) -> str:
    if not isinstance(repo_id, str):
        raise ValueError("repo_id must be a string")
    if (
        len(repo_id) > 96
        or ".." in repo_id
        or "\x00" in repo_id
        or any(ch.isspace() or ord(ch) < 32 for ch in repo_id)
        or repo_id.lower().endswith(".git")
        or not REPO_ID_RE.match(repo_id)
    ):
        raise ValueError(f"invalid Hugging Face repo_id: {repo_id!r}")
    return repo_id


def validate_safe_relpath(relpath: str) -> Path:
    if not isinstance(relpath, str) or not relpath or "\x00" in relpath or "\\" in relpath:
        raise ValueError(f"unsafe relative path: {relpath!r}")
    if relpath.startswith("/") or relpath.startswith("~"):
        raise ValueError(f"absolute path not allowed: {relpath!r}")
    parts = relpath.split("/")
    if any(p in ("", ".", "..") for p in parts):
        raise ValueError(f"path traversal component rejected: {relpath!r}")
    return Path(*parts)


def ensure_within_dir(base_dir: Path, target: Path) -> Path:
    base_resolved = base_dir.resolve()
    resolved = target.resolve()
    try:
        resolved.relative_to(base_resolved)
    except ValueError as exc:
        raise ValueError(f"path escapes dataset directory: {target} -> {resolved}") from exc
    if not resolved.is_file():
        if target.is_symlink():
            raise ValueError(f"broken or non-file symlink rejected: {target}")
        raise FileNotFoundError(f"expected regular file: {target}")
    return resolved


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _strip_invisible_keep_boundaries(text: str) -> str:
    """Strip invisible/format/combining/Hangul-filler/non-whitespace-Cc chars while preserving spaces and punctuation."""
    if _FAST_SAFE_PROSE_RE.match(text):
        return text
    s = to_well_formed(text)
    out_chars: list[str] = []
    for ch in s:
        cp = ord(ch)
        if (
            cp == 0x034F
            or cp in HANGUL_FILLER_CPS
            or (0xFE00 <= cp <= 0xFE0F)
            or (0xE0100 <= cp <= 0xE01EF)
            or (0x200B <= cp <= 0x200D)
            or cp == 0xFEFF
        ):
            continue
        cat = unicodedata.category(ch)
        if cat == "Cf" or cat.startswith("M") or (cat == "Cc" and ch not in ("\t", "\n", "\r")):
            continue
        out_chars.append(ch)
    cleaned = unicodedata.normalize("NFC", "".join(out_chars))
    cleaned = "".join(
        ch for ch in cleaned
        if ord(ch) not in HANGUL_FILLER_CPS and not unicodedata.category(ch).startswith("M")
    )
    return unicodedata.normalize("NFC", cleaned)


def _match_blocked_2char(tok: str) -> str | None:
    if len(tok) < 2 or tok[:2] not in _BLOCKED_NAMES_2:
        return None
    if len(tok) == 2:
        return tok
    if len(tok) == 3 and tok[-1] in _HONORIFIC_SUFFIXES:
        return tok[:2]
    for suf in _JOSA_SUFFIXES:
        if tok.endswith(suf):
            rem_len = len(tok) - len(suf)
            if rem_len == 2:
                return tok[:2]
            if rem_len == 3 and tok[2] in _HONORIFIC_SUFFIXES:
                return tok[:2]
    return None


def find_blocked_public_figure_in_prose(text: str) -> str | None:
    """Detect any of the 295 blocked public-figure names in prose (including Unicode & split obfuscations)."""
    if _FAST_SAFE_PROSE_RE.match(text):
        norm_full = _NON_ALNUM_HANGUL_RE.sub("", text)
        cleaned = text
    else:
        norm_full = normalize_name_for_blocklist(text)
        cleaned = _strip_invisible_keep_boundaries(text)

    if norm_full:
        m3 = _BLOCKED_3PLUS_RE.search(norm_full)
        if m3 is not None:
            return m3.group(0)

    tokens = _HANGUL_TOKEN_RE.findall(cleaned)
    n_tok = len(tokens)
    for i, tok in enumerate(tokens):
        hit = _match_blocked_2char(tok)
        if hit is not None:
            return hit
        if len(tok) == 1 and i + 1 < n_tok:
            hit2 = _match_blocked_2char(tok + tokens[i + 1])
            if hit2 is not None:
                return hit2
    return None


def _validate_prose_text(source_name: str, col_name: str, agent_id: int, val: Any) -> None:
    if val is None or not isinstance(val, str):
        raise ValueError(f"{source_name}: NULL or non-string {col_name} at agent_id={agent_id}")
    if _DISALLOWED_CONTROL_CHAR_RE.search(val):
        raise ValueError(f"{source_name}: disallowed control character in {col_name} at agent_id={agent_id}")
    if BANNED_PUNCT_RE.search(val):
        raise ValueError(f"{source_name}: banned punctuation in {col_name} at agent_id={agent_id}")
    cleaned_gita = _strip_invisible_keep_boundaries(val)
    if not val.strip() or not cleaned_gita.strip():
        raise ValueError(f"{source_name}: empty {col_name} at agent_id={agent_id}")
    if "..." in val or "..." in cleaned_gita:
        raise ValueError(f"{source_name}: ellipsis truncation in {col_name} at agent_id={agent_id}")
    if GITA_SURNAME_RE.search(cleaned_gita):
        raise ValueError(f"{source_name}: '기타' leak in {col_name} at agent_id={agent_id}")
    for pii_label, pat in PII_PATTERNS:
        if pat.search(cleaned_gita):
            raise ValueError(f"{source_name}: PII ({pii_label}) in {col_name} at agent_id={agent_id}")
    blocked = find_blocked_public_figure_in_prose(val)
    if blocked is not None:
        raise ValueError(f"{source_name}: blocked public figure name in {col_name} at agent_id={agent_id}")


def verify_sha256sums_file(data_dir: Path) -> dict[str, str] | None:
    """Verify SHA256SUMS fail-closed. Returns None if SHA256SUMS is absent."""
    sums_path = data_dir / "SHA256SUMS"
    if not (sums_path.exists() or sums_path.is_symlink()):
        return None
    ensure_within_dir(data_dir, sums_path)
    verified: dict[str, str] = {}
    for lineno, raw_line in enumerate(sums_path.read_text(encoding="utf-8").splitlines(), start=1):
        line = raw_line.strip()
        if not line:
            continue
        parts = line.split(None, 1)
        if len(parts) != 2 or not HEX64_RE.match(parts[0]):
            raise ValueError(f"SHA256SUMS line {lineno}: malformed entry")
        expected_hex = parts[0].lower()
        rel = validate_safe_relpath(parts[1].strip())
        rel_key = rel.as_posix()
        if rel_key in verified:
            raise ValueError(f"SHA256SUMS line {lineno}: duplicate entry for {rel_key}")
        target = ensure_within_dir(data_dir, data_dir / rel)
        actual_hex = sha256_file(target)
        if actual_hex != expected_hex:
            raise ValueError(f"SHA256SUMS mismatch for {rel_key}: expected {expected_hex}, got {actual_hex}")
        verified[rel_key] = actual_hex
    if not verified:
        raise ValueError(f"SHA256SUMS is empty: {sums_path}")
    return verified


def _is_arrow_string(dtype: Any) -> bool:
    import pyarrow as pa  # type: ignore

    return pa.types.is_string(dtype) or pa.types.is_large_string(dtype)


def _validate_full_population_module(path: Path, expected_rows: int) -> int:
    import numpy as np  # type: ignore
    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    with pq.ParquetFile(path) as pf:
        nrows = int(pf.metadata.num_rows)
        if nrows != expected_rows:
            raise ValueError(f"{path.name}: row count mismatch (got {nrows}, expected {expected_rows})")
        if "agent_id" not in pf.schema_arrow.names:
            raise ValueError(f"{path.name}: missing agent_id column")
        aid_type = pf.schema_arrow.field("agent_id").type
        if not pa.types.is_uint32(aid_type):
            raise ValueError(f"{path.name}: agent_id must be uint32 (got {aid_type})")
        offset = 0
        for batch in pf.iter_batches(columns=["agent_id"], batch_size=250_000):
            col = batch.column(0)
            if col.null_count != 0:
                raise ValueError(f"{path.name}: NULL agent_id at row {offset}")
            ids = col.to_numpy(zero_copy_only=False)
            if ids.dtype != np.uint32:
                raise ValueError(f"{path.name}: agent_id numpy dtype mismatch ({ids.dtype})")
            exp = np.arange(offset, offset + len(ids), dtype=np.uint32)
            if not np.array_equal(ids, exp):
                raise ValueError(f"{path.name}: agent_id positional mismatch at row {offset}")
            offset += len(ids)
        if offset != expected_rows:
            raise ValueError(f"{path.name}: truncated batch read ({offset} != {expected_rows})")
    return nrows


def _load_core_sido_array(core_demo_path: Path, total_rows: int) -> Any:
    import numpy as np  # type: ignore
    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    out = np.empty(total_rows, dtype=np.uint8)
    with pq.ParquetFile(core_demo_path) as pf:
        if "sido_id" not in pf.schema_arrow.names:
            raise ValueError("core_demographics.parquet: missing sido_id column")
        sido_type = pf.schema_arrow.field("sido_id").type
        if not pa.types.is_uint8(sido_type):
            raise ValueError(f"core_demographics.parquet: sido_id must be uint8 (got {sido_type})")
        offset = 0
        for batch in pf.iter_batches(columns=["sido_id"], batch_size=250_000):
            col = batch.column(0)
            if col.null_count != 0:
                raise ValueError(f"core_demographics.parquet: NULL sido_id at row {offset}")
            arr = col.to_numpy(zero_copy_only=False)
            if np.any(arr > 16):
                raise ValueError(f"core_demographics.parquet: out-of-range sido_id at row {offset}")
            out[offset:offset + len(arr)] = arr
            offset += len(arr)
        if offset != total_rows:
            raise ValueError(f"core_demographics.parquet: truncated sido_id read ({offset} != {total_rows})")
    return out


def _validate_showcase(path: Path, total_rows: int) -> int:
    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    with pq.ParquetFile(path) as pf:
        nrows = int(pf.metadata.num_rows)
        if nrows < 1 or nrows > total_rows:
            raise ValueError(f"{path.name}: invalid row count {nrows} for population {total_rows}")
        schema = pf.schema_arrow
        names = set(schema.names)
        for req in ("agent_id",) + PROSE_COLUMNS:
            if req not in names:
                raise ValueError(f"{path.name}: missing required column {req}")

        if not pa.types.is_uint32(schema.field("agent_id").type):
            raise ValueError(f"{path.name}: agent_id must be uint32 (got {schema.field('agent_id').type})")
        for col in PROSE_COLUMNS:
            if not _is_arrow_string(schema.field(col).type):
                raise ValueError(f"{path.name}: {col} must be string (got {schema.field(col).type})")
        read_cols = ["agent_id", *PROSE_COLUMNS]
        if "full_name" in names:
            if not _is_arrow_string(schema.field("full_name").type):
                raise ValueError(f"{path.name}: full_name must be string (got {schema.field('full_name').type})")
            read_cols.append("full_name")

        prev_id = -1
        for batch in pf.iter_batches(columns=read_cols, batch_size=50_000):
            for c_idx, cname in enumerate(read_cols):
                if batch.column(c_idx).null_count != 0:
                    raise ValueError(f"{path.name}: NULL value in column {cname}")
            cols = batch.to_pydict()
            aids = cols["agent_id"]
            for i, aid in enumerate(aids):
                if aid is None or not isinstance(aid, int):
                    raise ValueError(f"{path.name}: invalid agent_id {aid!r}")
                ai = aid
                if ai <= prev_id or ai < 0 or ai >= total_rows:
                    raise ValueError(f"{path.name}: agent_id {ai} out of sorted unique range [0, {total_rows - 1}]")
                prev_id = ai
                if "full_name" in cols:
                    fn = cols["full_name"][i]
                    if not isinstance(fn, str):
                        raise ValueError(f"{path.name}: non-string full_name at agent_id={ai}")
                    if _DISALLOWED_CONTROL_CHAR_RE.search(fn):
                        raise ValueError(f"{path.name}: disallowed control character in full_name at agent_id={ai}")
                    cleaned_fn = _strip_invisible_keep_boundaries(fn)
                    if not fn.strip() or not cleaned_fn.strip():
                        raise ValueError(f"{path.name}: empty full_name at agent_id={ai}")
                    if normalize_name_for_blocklist(fn).startswith("기타"):
                        raise ValueError(f"{path.name}: '기타' surname leak at agent_id={ai}")
                    if is_blocked_public_figure_name(fn) or find_blocked_public_figure_in_prose(fn) is not None:
                        raise ValueError(f"{path.name}: blocked public figure name at agent_id={ai}")
                    if BANNED_PUNCT_RE.search(fn):
                        raise ValueError(f"{path.name}: banned punctuation in full_name at agent_id={ai}")
                    for pii_label, pat in PII_PATTERNS:
                        if pat.search(cleaned_fn):
                            raise ValueError(f"{path.name}: PII ({pii_label}) in full_name at agent_id={ai}")
                for col in PROSE_COLUMNS:
                    _validate_prose_text(path.name, col, ai, cols[col][i])
    return nrows


def _validate_materialized_prose_shards(
    data_dir: Path,
    total_rows: int,
    core_sido: Any,
) -> tuple[list[Path], int]:
    import numpy as np  # type: ignore
    import pyarrow as pa  # type: ignore
    import pyarrow.compute as pc  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    prose_dir = data_dir / "ext_prose_ko"
    if not (prose_dir.exists() or prose_dir.is_symlink()):
        raise FileNotFoundError(f"missing ext_prose_ko directory: {prose_dir}")
    prose_dir.resolve().relative_to(data_dir.resolve())
    if not prose_dir.is_dir():
        raise ValueError(f"ext_prose_ko is not a directory: {prose_dir}")

    expected_names = {f"sido_{i:02d}.parquet" for i in range(17)}
    actual_entries = list(prose_dir.iterdir())
    actual_names = {p.name for p in actual_entries}
    unexpected = sorted(actual_names - expected_names)
    if unexpected:
        raise ValueError(f"unexpected files in ext_prose_ko/: {unexpected}")
    missing = sorted(expected_names - actual_names)
    if missing:
        raise FileNotFoundError(f"missing prose shards in ext_prose_ko/: {missing}")

    seen = np.zeros(total_rows, dtype=np.bool_)
    seen_count = 0
    shard_paths: list[Path] = []
    req_cols = ["agent_id", "sido_id", *PROSE_COLUMNS]

    for sido in range(17):
        shard_path = prose_dir / f"sido_{sido:02d}.parquet"
        ensure_within_dir(data_dir, shard_path)
        shard_paths.append(shard_path)
        with pq.ParquetFile(shard_path) as pf:
            schema = pf.schema_arrow
            names = set(schema.names)
            for req in req_cols:
                if req not in names:
                    raise ValueError(f"{shard_path.name}: missing required column {req}")
            if not pa.types.is_uint32(schema.field("agent_id").type):
                raise ValueError(f"{shard_path.name}: agent_id must be uint32 (got {schema.field('agent_id').type})")
            if not pa.types.is_uint8(schema.field("sido_id").type):
                raise ValueError(f"{shard_path.name}: sido_id must be uint8 (got {schema.field('sido_id').type})")
            for col in PROSE_COLUMNS:
                if not _is_arrow_string(schema.field(col).type):
                    raise ValueError(f"{shard_path.name}: {col} must be string (got {schema.field(col).type})")

            for batch in pf.iter_batches(columns=req_cols, batch_size=100_000):
                for c_idx, cname in enumerate(req_cols):
                    if batch.column(c_idx).null_count != 0:
                        raise ValueError(f"{shard_path.name}: NULL value in column {cname}")

                aids = batch.column(0).to_numpy(zero_copy_only=False)
                sids = batch.column(1).to_numpy(zero_copy_only=False)
                n_b = len(aids)
                if n_b == 0:
                    continue

                bad_sido = np.flatnonzero(sids != sido)
                if len(bad_sido) > 0:
                    idx = int(bad_sido[0])
                    raise ValueError(
                        f"{shard_path.name}: mismatched sido_id={int(sids[idx])} (expected {sido}) at agent_id={int(aids[idx])}"
                    )

                bad_oob = np.flatnonzero(aids >= total_rows)
                if len(bad_oob) > 0:
                    idx = int(bad_oob[0])
                    raise ValueError(
                        f"{shard_path.name}: agent_id={int(aids[idx])} out of bounds [0, {total_rows - 1}]"
                    )

                bad_core = np.flatnonzero(core_sido[aids] != sido)
                if len(bad_core) > 0:
                    idx = int(bad_core[0])
                    ai = int(aids[idx])
                    raise ValueError(
                        f"{shard_path.name}: agent_id={ai} belongs to core sido_id={int(core_sido[ai])}, not {sido}"
                    )

                # Check cross-batch & intra-batch duplicate agent_ids
                prev_seen = np.flatnonzero(seen[aids])
                if len(prev_seen) > 0:
                    raise ValueError(
                        f"{shard_path.name}: duplicate agent_id={int(aids[int(prev_seen[0])])} across prose shards"
                    )
                if n_b > 1 and not bool(np.all(aids[1:] > aids[:-1])):
                    uniq_vals, uniq_cnt = np.unique(aids, return_counts=True)
                    dups = uniq_vals[uniq_cnt > 1]
                    if len(dups) > 0:
                        raise ValueError(
                            f"{shard_path.name}: duplicate agent_id={int(dups[0])} across prose shards"
                        )
                seen[aids] = True
                seen_count += n_b

                # Vectorized C++ Arrow scan across all 3 prose columns; exact Python check on any flagged row
                for col_offset, col in enumerate(PROSE_COLUMNS, start=2):
                    arr = batch.column(col_offset)
                    flag = pc.match_substring_regex(arr, _ARROW_UNSAFE_PROSE_PAT)
                    if _BLOCKED_3PLUS_PAT:
                        norm_arr = pc.replace_substring_regex(arr, r"[^가-힣0-9A-Za-z]+", "")
                        flag = pc.or_(flag, pc.match_substring_regex(norm_arr, _BLOCKED_3PLUS_PAT))
                    if _BLOCKED_2CHAR_QUICK_PAT:
                        flag = pc.or_(flag, pc.match_substring_regex(arr, _BLOCKED_2CHAR_QUICK_PAT))
                    suspect = np.flatnonzero(flag.to_numpy(zero_copy_only=False))
                    for idx_np in suspect:
                        idx = int(idx_np)
                        _validate_prose_text(shard_path.name, col, int(aids[idx]), arr[idx].as_py())

    if seen_count != total_rows:
        raise ValueError(f"ext_prose_ko shard union coverage mismatch: {seen_count} != {total_rows}")
    return shard_paths, seen_count


def sync_card_yaml_configs(card_text: str, staged_relpaths: list[str]) -> str:
    """Synchronize YAML frontmatter configs: list to match the exact staged Parquet files."""
    normalized = card_text.replace("\r\n", "\n").replace("\r", "\n")
    if not normalized.startswith("---\n"):
        return normalized
    end_idx = normalized.find("\n---\n", 4)
    if end_idx == -1:
        return normalized

    frontmatter = normalized[4:end_idx]
    body = normalized[end_idx + 5:]
    staged_set = set(staged_relpaths)

    config_lines: list[str] = ["configs:"]
    if "showcase_prose_ko.parquet" in staged_set:
        config_lines.extend([
            "- config_name: showcase_prose_ko",
            "  default: true",
            "  data_files: showcase_prose_ko.parquet",
        ])
    if "sample_10k.parquet" in staged_set:
        config_lines.extend([
            "- config_name: sample_10k",
            "  data_files: sample_10k.parquet",
        ])
    for mod in CORE_MODULES:
        if mod in staged_set:
            cname = mod[:-len(".parquet")]
            config_lines.extend([
                f"- config_name: {cname}",
                f"  data_files: {mod}",
            ])
    for opt in OPTIONAL_EXTENSIONS:
        if opt in staged_set:
            cname = opt[:-len(".parquet")]
            config_lines.extend([
                f"- config_name: {cname}",
                f"  data_files: {opt}",
            ])
    for ext in REQUIRED_EXTENSIONS:
        if ext in staged_set:
            cname = ext[:-len(".parquet")]
            config_lines.extend([
                f"- config_name: {cname}",
                f"  data_files: {ext}",
            ])
    if any(p.startswith("ext_prose_ko/") for p in staged_set):
        config_lines.extend([
            "- config_name: ext_prose_ko",
            "  data_files: ext_prose_ko/sido_*.parquet",
        ])

    new_configs_block = "\n".join(config_lines)
    # Replace existing configs: section inside frontmatter (from top-level 'configs:' until next top-level key or EOF)
    lines = frontmatter.splitlines()
    out_lines: list[str] = []
    in_configs = False
    replaced = False
    for line in lines:
        if not in_configs and not line[:1].isspace() and re.match(r"^configs\s*:", line):
            in_configs = True
            replaced = True
            out_lines.append(new_configs_block)
            continue
        if in_configs:
            if line and not line[0].isspace() and not line.startswith("-"):
                in_configs = False
                out_lines.append(line)
            continue
        out_lines.append(line)
    if not replaced:
        out_lines.append(new_configs_block)

    return "---\n" + "\n".join(out_lines) + "\n---\n" + body


def _validate_stage_dir_safe(stage_dir: Path, data_dir_resolved: Path) -> Path:
    """Enforce non-destructive --stage-dir checks BEFORE touching disk."""
    stage_raw = Path(stage_dir)
    if stage_raw.is_symlink():
        raise ValueError(f"--stage-dir must not be a symlink: {stage_raw}")

    stage_resolved = stage_raw.resolve()
    if stage_resolved == data_dir_resolved:
        raise ValueError("--stage-dir must not equal --dir")
    try:
        data_dir_resolved.relative_to(stage_resolved)
        raise ValueError("--stage-dir must not be an ancestor of --dir")
    except ValueError as exc:
        if "ancestor" in str(exc):
            raise
    try:
        stage_resolved.relative_to(data_dir_resolved)
        raise ValueError("--stage-dir must not be inside --dir")
    except ValueError as exc:
        if "inside" in str(exc):
            raise

    if stage_raw.exists():
        if not stage_raw.is_dir():
            raise ValueError(f"--stage-dir exists and is not a directory: {stage_raw}")
        if any(stage_raw.iterdir()):
            raise ValueError(
                f"--stage-dir already exists and is non-empty (refusing to delete existing files): {stage_raw}"
            )
    return stage_resolved


def _place_file(src: Path, dst: Path, copy_mode: str) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists() or dst.is_symlink():
        dst.unlink()
    if copy_mode == "symlink":
        os.symlink(src.resolve(), dst)
    else:
        shutil.copy2(src.resolve(), dst)


def _write_stratified_sample_parquet(showcase_path: Path, dst_path: Path, sample_rows: int) -> int:
    import numpy as np  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    tbl = pq.read_table(showcase_path)
    n = tbl.num_rows
    take_n = min(max(1, int(sample_rows)), n)
    if take_n >= n:
        sub = tbl
    else:
        idx = np.linspace(0, n - 1, num=take_n, dtype=np.int64)
        idx = np.unique(idx)
        sub = tbl.take(idx.tolist())
    pq.write_table(sub, dst_path, compression="zstd", compression_level=3)
    return int(sub.num_rows)


def validate_and_stage(
    *,
    data_dir: Path,
    repo_id: str,
    stage_dir: Path,
    card_path: Path,
    include_materialized_prose: bool = False,
    copy_mode: str = "symlink",
    release_version: str | None = None,
    sample_rows: int = 0,
) -> dict[str, Any]:
    import pyarrow.parquet as pq  # type: ignore

    validate_repo_id(repo_id)
    if copy_mode not in ("symlink", "copy"):
        raise ValueError(f"invalid copy_mode: {copy_mode}")
    if release_version is not None and not RELEASE_VERSION_RE.match(release_version):
        raise ValueError(f"invalid release_version (expected vX.Y.Z): {release_version!r}")
    if int(sample_rows) < 0:
        raise ValueError(f"sample_rows must be >= 0 (got {sample_rows})")

    data_dir_resolved = Path(data_dir).resolve()
    if not data_dir_resolved.is_dir():
        raise FileNotFoundError(f"dataset directory not found: {data_dir_resolved}")

    stage_resolved = _validate_stage_dir_safe(Path(stage_dir), data_dir_resolved)

    card_path_resolved = Path(card_path).resolve()
    if not card_path_resolved.is_file():
        raise FileNotFoundError(f"dataset card not found: {card_path_resolved}")
    card_text = card_path_resolved.read_text(encoding="utf-8")
    if not card_text.strip():
        raise ValueError(f"dataset card is empty or whitespace-only: {card_path_resolved}")
    if BANNED_PUNCT_RE.search(card_text):
        raise ValueError(f"dataset card contains banned punctuation: {card_path_resolved}")

    # 1. Verify SHA256SUMS fail-closed if present (including broken symlink check)
    verified_sums = verify_sha256sums_file(data_dir_resolved)

    # 2. Verify core 5 modules + required extensions (+ optional extensions if present/symlinked)
    core_demo = ensure_within_dir(data_dir_resolved, data_dir_resolved / "core_demographics.parquet")
    with pq.ParquetFile(core_demo) as pf:
        total_rows = int(pf.metadata.num_rows)
    if total_rows <= 0:
        raise ValueError(f"core_demographics.parquet has {total_rows} rows")

    parquet_to_stage: list[tuple[Path, str]] = []
    for fname in CORE_MODULES + REQUIRED_EXTENSIONS:
        p = ensure_within_dir(data_dir_resolved, data_dir_resolved / fname)
        _validate_full_population_module(p, total_rows)
        parquet_to_stage.append((p, fname))

    for fname in OPTIONAL_EXTENSIONS:
        cand = data_dir_resolved / fname
        if cand.exists() or cand.is_symlink():
            p = ensure_within_dir(data_dir_resolved, cand)
            _validate_full_population_module(p, total_rows)
            parquet_to_stage.append((p, fname))

    # 3. Validate showcase_prose_ko.parquet
    showcase_path = ensure_within_dir(data_dir_resolved, data_dir_resolved / "showcase_prose_ko.parquet")
    showcase_rows = _validate_showcase(showcase_path, total_rows)
    parquet_to_stage.append((showcase_path, "showcase_prose_ko.parquet"))

    # 4. Optional materialized prose shards (cross-checked against core_demographics sido_id)
    prose_rows = 0
    if include_materialized_prose:
        core_sido = _load_core_sido_array(core_demo, total_rows)
        shard_paths, prose_rows = _validate_materialized_prose_shards(data_dir_resolved, total_rows, core_sido)
        for sp in shard_paths:
            parquet_to_stage.append((sp, f"ext_prose_ko/{sp.name}"))

    # 5. Validate JSON metadata files (required manifest + optional dictionaries/extension_manifest)
    manifest_path = ensure_within_dir(data_dir_resolved, data_dir_resolved / "ext_swm_narrative_manifest.json")
    try:
        manifest_obj = json.loads(manifest_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ValueError(f"malformed JSON in ext_swm_narrative_manifest.json: {exc}") from exc
    if not isinstance(manifest_obj, dict):
        raise ValueError("ext_swm_narrative_manifest.json must be a JSON object")
    measured_run = manifest_obj.get("measured_run")
    if not isinstance(measured_run, dict):
        raise ValueError("ext_swm_narrative_manifest.json: measured_run must be a JSON object")
    m_agents = measured_run.get("total_agents")
    if type(m_agents) is not int or m_agents != total_rows:
        raise ValueError(
            f"ext_swm_narrative_manifest.json total_agents mismatch ({m_agents!r} != {total_rows})"
        )

    meta_to_stage: list[tuple[Path, str]] = [(manifest_path, "ext_swm_narrative_manifest.json")]
    for meta_name in ("dictionaries.json", "extension_manifest.json"):
        cand = data_dir_resolved / meta_name
        if cand.exists() or cand.is_symlink():
            p = ensure_within_dir(data_dir_resolved, cand)
            try:
                meta_obj = json.loads(p.read_text(encoding="utf-8"))
            except json.JSONDecodeError as exc:
                raise ValueError(f"malformed JSON in {meta_name}: {exc}") from exc
            if not isinstance(meta_obj, dict):
                raise ValueError(f"{meta_name} must be a JSON object")
            meta_to_stage.append((p, meta_name))

    # 6. Enforce SHA256SUMS completeness if SHA256SUMS existed in data_dir
    if verified_sums is not None:
        required_in_sums = [rel for _, rel in parquet_to_stage] + ["ext_swm_narrative_manifest.json"]
        missing_from_sums = [rel for rel in required_in_sums if rel not in verified_sums]
        if missing_from_sums:
            raise ValueError(f"SHA256SUMS incomplete; missing staged files: {missing_from_sums}")

    # 7. Stage clean upload tree (never rmtree pre-existing dirs)
    stage_resolved.mkdir(parents=True, exist_ok=True)

    staged_files: list[str] = []
    for src, rel in parquet_to_stage:
        _place_file(src, stage_resolved / rel, copy_mode)
        staged_files.append(rel)

    for src, rel in meta_to_stage:
        _place_file(src, stage_resolved / rel, copy_mode)
        staged_files.append(rel)

    actual_sample_rows = 0
    if int(sample_rows) > 0:
        actual_sample_rows = _write_stratified_sample_parquet(
            showcase_path, stage_resolved / "sample_10k.parquet", int(sample_rows)
        )
        staged_files.append("sample_10k.parquet")

    if release_version is not None:
        (stage_resolved / "VERSION").write_text(f"{release_version}\n", encoding="utf-8")
        staged_files.append("VERSION")

    # Write YAML-synced README.md (card) and standalone Python helper modules into staging dir
    synced_card = sync_card_yaml_configs(card_text, staged_files)
    (stage_resolved / "README.md").write_text(synced_card, encoding="utf-8")
    staged_files.append("README.md")

    for helper_name in ("render_ko_personas_prose.py", "ko_personas_dataset.py"):
        helper_src = SCRIPTS_DIR / helper_name
        if not helper_src.is_file():
            raise FileNotFoundError(f"missing helper script: {helper_src}")
        shutil.copy2(helper_src, stage_resolved / helper_name)
        staged_files.append(helper_name)

    # Emit clean SHA256SUMS inside stage_dir covering all staged files (reusing verified hashes)
    sum_lines: list[str] = []
    total_staged_bytes = 0
    for rel in sorted(set(staged_files)):
        fp = stage_resolved / rel
        digest = verified_sums[rel] if (verified_sums is not None and rel in verified_sums) else sha256_file(fp)
        total_staged_bytes += fp.stat().st_size
        sum_lines.append(f"{digest}  {rel}\n")
    sums_out = stage_resolved / "SHA256SUMS"
    sums_out.write_text("".join(sum_lines), encoding="utf-8")
    total_staged_bytes += sums_out.stat().st_size

    out: dict[str, Any] = {
        "ok": True,
        "repo_id": repo_id,
        "data_dir": str(data_dir_resolved),
        "stage_dir": str(stage_resolved),
        "total_agents": total_rows,
        "showcase_rows": showcase_rows,
        "include_materialized_prose": include_materialized_prose,
        "materialized_prose_rows": prose_rows,
        "verified_input_sha256sums": len(verified_sums) if verified_sums is not None else 0,
        "staged_file_count": len(set(staged_files)) + 1,
        "staged_total_bytes": total_staged_bytes,
        "staged_files": sorted(set(staged_files)) + ["SHA256SUMS"],
    }
    if release_version is not None:
        out["release_version"] = release_version
    if actual_sample_rows > 0:
        out["sample_rows"] = actual_sample_rows
    return out


def upload_staged_dir(
    *,
    stage_dir: Path,
    repo_id: str,
    private: bool = False,
    num_workers: int = 4,
    release_version: str | None = None,
    create_tag: bool = False,
) -> dict[str, Any]:
    from huggingface_hub import HfApi  # type: ignore

    api = HfApi()
    api.create_repo(repo_id=repo_id, repo_type="dataset", private=private, exist_ok=True)
    if hasattr(api, "upload_large_folder"):
        api.upload_large_folder(
            repo_id=repo_id,
            repo_type="dataset",
            folder_path=str(stage_dir),
            num_workers=max(1, int(num_workers)),
        )
        method = "upload_large_folder"
    else:
        api.upload_folder(
            repo_id=repo_id,
            repo_type="dataset",
            folder_path=str(stage_dir),
            commit_message=f"Upload KO-Personas-Full-51M {release_version or 'v1.0.0'} modular release",
        )
        method = "upload_folder"

    tag_created: str | None = None
    if create_tag and release_version:
        api.create_tag(
            repo_id=repo_id,
            tag=release_version,
            repo_type="dataset",
            tag_message=f"KO-Personas-Full-51M {release_version} modular release",
            exist_ok=True,
        )
        tag_created = release_version

    res: dict[str, Any] = {
        "uploaded": True,
        "method": method,
        "url": f"https://huggingface.co/datasets/{repo_id}",
    }
    if tag_created is not None:
        res["tag"] = tag_created
    return res


def run_cli(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        description="Validate, stage, and publish KO-Personas-Full-51M modular release to Hugging Face."
    )
    ap.add_argument("--dir", required=True, help="Directory containing built KO-Personas Parquet modules")
    ap.add_argument("--repo-id", required=True, help="Target Hugging Face dataset repo_id (org/name)")
    ap.add_argument("--stage-dir", default=None, help="Staging directory path (must be non-existent or empty, outside --dir)")
    ap.add_argument(
        "--card",
        default=str(REPO / "research" / "hf" / "KO_PERSONAS_51M_CARD.md"),
        help="Path to Hugging Face dataset card Markdown file",
    )
    ap.add_argument("--include-materialized-prose", action="store_true", help="Include ext_prose_ko/sido_00..16.parquet shards")
    ap.add_argument("--release-version", default=None, help="Semantic release tag written to VERSION (e.g. v1.0.0)")
    ap.add_argument("--create-tag", action="store_true", help="Create a Hugging Face git tag matching --release-version after upload")
    ap.add_argument("--sample-rows", type=int, default=0, help="Write compact stratified sample_10k.parquet slice from showcase (e.g. 10000)")
    ap.add_argument("--dry-run", action="store_true", help="Validate and stage offline without uploading to Hugging Face")
    ap.add_argument("--copy-mode", choices=["symlink", "copy"], default="symlink", help="How to place Parquet files in stage-dir")
    ap.add_argument("--num-workers", type=int, default=4, help="Parallel workers for upload_large_folder")
    ap.add_argument("--private", action="store_true", help="Create private Hugging Face dataset repository")
    args = ap.parse_args(argv)

    data_dir = Path(args.dir).resolve()
    cleanup_tmp: tempfile.TemporaryDirectory[str] | None = None
    if args.stage_dir:
        stage_dir = Path(args.stage_dir)
    else:
        prefix = "ko-personas-hf-dryrun-" if args.dry_run else "ko-personas-hf-stage-"
        cleanup_tmp = tempfile.TemporaryDirectory(prefix=prefix)
        stage_dir = Path(cleanup_tmp.name) / "stage"

    try:
        summary = validate_and_stage(
            data_dir=data_dir,
            repo_id=args.repo_id,
            stage_dir=stage_dir,
            card_path=Path(args.card),
            include_materialized_prose=args.include_materialized_prose,
            copy_mode=args.copy_mode,
            release_version=args.release_version,
            sample_rows=args.sample_rows,
        )
        summary["dry_run"] = bool(args.dry_run)
        if not args.dry_run:
            upload_res = upload_staged_dir(
                stage_dir=Path(summary["stage_dir"]),
                repo_id=args.repo_id,
                private=args.private,
                num_workers=args.num_workers,
                release_version=args.release_version,
                create_tag=args.create_tag,
            )
            summary.update(upload_res)
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        return 0
    finally:
        if cleanup_tmp is not None:
            cleanup_tmp.cleanup()


if __name__ == "__main__":
    raise SystemExit(run_cli())
