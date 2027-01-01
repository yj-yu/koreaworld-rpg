"""Exercise the five-file contract without a full population build."""
import hashlib
import json
from pathlib import Path
import sys

import pyarrow as pa
import pyarrow.parquet as pq
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))

from ko_personas_dataset import MODULES, finish_dataset, staged_dataset  # noqa: E402


def small_release(destination, *, full=False, broken=None):
    with staged_dataset(destination) as stage:
        for name, module in MODULES.items():
            columns = {col: [0, 0, 0] for col in module["columns"]}
            columns["agent_id"] = pa.array([0, 1, 2], type=pa.uint32())
            if name == "core_demographics.parquet":
                columns["age"] = [18, 19, 30]
            if name == "spatial_kinship_od.parquet":
                if broken == "id":
                    columns["agent_id"] = [0, 2, 1]
                if broken == "column":
                    del columns["work_lat"]
            table = pa.table(columns)
            if broken == "count" and name == "psyche_behavior.parquet":
                table = table.slice(0, 2)
            pq.write_table(table, stage / name, row_group_size=2)
        return finish_dataset(
            stage, full=full, seed=7, total=3, adults=2, households=1,
            districts=["서울-종로구"], given_names=["민수"], sectors={"ids": ["A"], "short": ["농업"]},
            represented=3 if full else 30,
        )


@pytest.mark.parametrize("full", [True, False])
def test_release_uses_actual_tables_without_other_population(tmp_path, full):
    out = tmp_path / "합성 인구 #1"
    sizes, count = small_release(out, full=full)
    meta = json.loads((out / "extension_manifest.json").read_bytes())
    names = json.loads((out / "dictionaries.json").read_bytes())
    assert names["schema"] == ("ko-personas-51m/v1" if full else "ko-personas-10pct/v1")
    assert names["total_agents"] == names["adults_19plus"] + names["minors_0_18"] == 3
    assert names["estimated"] and meta["estimated"]
    assert names["people_represented"] == (3 if full else 30)
    assert "2 aged 19 or older, 1 under 19" in meta["scale"]
    assert names["given_names"] == ["민수"] and names["districts"] == ["서울-종로구"]
    assert count == meta["total_columns_across_modules"] == 67
    assert sizes == {p.name: p.stat().st_size for p in out.glob("*.parquet")}
    assert len(sizes) == 5
    checks = (out / "SHA256SUMS").read_text("utf-8")
    assert checks == "".join(
        f"{hashlib.sha256((out / name).read_bytes()).hexdigest()}  {name}\n" for name in sorted(sizes)
    )
    extra = out / "ext_local.parquet"
    extra.write_bytes(b"independent extension")
    small_release(out, full=full)
    assert extra.read_bytes() == b"independent extension"
    assert (out / "SHA256SUMS").read_text("utf-8") == checks


@pytest.mark.parametrize("fault", ["id", "column", "count"])
def test_invalid_release_preserves_the_previous_dataset(tmp_path, fault):
    out = tmp_path / "previous"
    small_release(out)
    before = {p.name: p.read_bytes() for p in out.iterdir()}
    with pytest.raises(ValueError, match="agent_id|expected 3 rows"):
        small_release(out, full=True, broken=fault)
    assert {p.name: p.read_bytes() for p in out.iterdir()} == before
    assert list(tmp_path.iterdir()) == [out]


def test_failed_replacement_restores_originals_and_removes_new_files(tmp_path, monkeypatch):
    out = tmp_path / "existing"
    out.mkdir()
    (out / "b").write_bytes(b"original")
    (out / "c").write_bytes(b"locked")
    replace = Path.replace

    def busy(path, target):
        if path == out / "c":
            raise PermissionError("reader holds file open")
        return replace(path, target)

    monkeypatch.setattr(Path, "replace", busy)
    with pytest.raises(PermissionError, match="reader holds file"):
        with staged_dataset(out) as stage:
            for name in ["a", "b", "c"]:
                (stage / name).write_bytes(b"new")
    assert {p.name: p.read_bytes() for p in out.iterdir()} == {"b": b"original", "c": b"locked"}
    assert list(tmp_path.iterdir()) == [out]


def test_quoted_dataset_and_sidecar_keep_original_agent_id(tmp_path):
    from nationsim import population, regions, talk
    from nationsim.persona_codec import NarrativeSidecarStore

    directory = tmp_path / "서울's sample #1"
    small_release(directory)
    sp = NarrativeSidecarStore.write_sidecar(directory / "ext_narrative.parquet", [
        {"agent_id": i, "source_tag": "test", "lang": "ko", "bio_text": f"메모 {i}"} for i in [0, 1, 2]
    ])
    p = population.load_ko_personas(str(directory), regions.load_korea(), n=1, seed=0)
    assert p.meta["people_represented"] == p.meta["agent_scale"] == 30
    source = p.meta["ko_personas"]
    original = int(source["agent_ids"][0])
    assert original != 0
    card = talk._ko_persona_card(source, 0)
    assert card["estimated"] is True
    assert card["agent_id"] == original
    assert card["narrative_sidecar"]["bio_text"] == f"메모 {original}"
    rows = NarrativeSidecarStore.join_core_and_sidecar(directory, sp, agent_ids=[original])
    assert len(rows) == 1 and rows[0]["agent_id"] == original
    assert NarrativeSidecarStore.join_core_and_sidecar(directory, sp, agent_ids=[]) == []
    assert len(NarrativeSidecarStore.join_core_and_sidecar(directory, sp, limit=1)) == 1
    sp.write_bytes(b"incomplete optional narrative")
    base = talk._ko_persona_card(source, 0)
    assert base["agent_id"] == original
    assert "narrative_sidecar" not in base
