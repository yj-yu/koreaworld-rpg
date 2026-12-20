"""Small, offline contracts for KO-Personas sampling and assignment."""
import json
from pathlib import Path
import sys

import numpy as np
import pyarrow as pa
import pyarrow.parquet as pq
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from nationsim import population as pop, regions  # noqa: E402


def centres(x, z):
    count = len(x)
    return regions.Regions([str(i) for i in range(count)], np.array(x), np.array(z),
                           np.ones(count), np.ones(count), np.ones(count), np.arange(count) % 2 == 0)


def dataset(directory, count=640):
    ids = np.arange(count, dtype=np.uint32)
    modules = {
        "core_demographics": (31, dict(age=ids % 85, lfp_status=ids % 4, ksco7_id=ids % 7)),
        "spatial_kinship_od": (17, dict(home_lat=37 + ids * 0.0001, home_lon=126 + ids * 0.001,
                                       work_lat=np.where(ids % 5, 37.5, np.nan), work_lon=127 + ids * 0.001)),
        "psyche_behavior": (63, dict(lifestyle_archetype=ids % 32)),
    }
    (directory / "dictionaries.json").write_text(json.dumps({"total_agents": count}), encoding="utf8")
    for name, (rows, fields) in modules.items():
        pq.write_table(pa.table(dict(agent_id=ids, **fields)), directory / f"{name}.parquet", row_group_size=rows)
    return [rows for rows, _ in modules.values()]


def test_sparse_sample_matches_full_rows_and_skips_unselected_groups(tmp_path, monkeypatch):
    groups = dataset(tmp_path)
    r = centres([0, -40_000, -90_000], [0, 500, 65_000])
    full = pop.load_ko_personas(str(tmp_path), r)
    expected = np.sort(np.random.default_rng(13).choice(full.n, size=13, replace=False))
    read = []

    class TracedFile(pq.ParquetFile):
        def iter_batches(self, *args, **kwargs):
            read.extend((self.metadata.row_group(0).num_rows, i) for i in kwargs["row_groups"])
            yield from super().iter_batches(*args, **kwargs)

    monkeypatch.setattr(pq, "ParquetFile", TracedFile)
    sample = pop.load_ko_personas(str(tmp_path), r, n=len(expected), seed=13)
    assert sorted(read) == [(n, g) for n in sorted(groups) for g in np.unique(expected // n)]
    assert sample.estimated and sample.meta["estimated_regions"] == 2
    np.testing.assert_array_equal(sample.meta["ko_personas"]["agent_ids"], expected)
    for key in full.STATIC_FIELDS:
        actual = getattr(sample, key)
        assert actual.dtype == getattr(full, key).dtype
        np.testing.assert_array_equal(actual, getattr(full, key)[expected])
    assert sample.meta["roles"] == np.bincount(sample.role, minlength=6).tolist()
    # A missing workplace in either coordinate anchors both coordinates at home.
    np.testing.assert_array_equal(full.home_x[::5], full.work_x[::5])
    np.testing.assert_array_equal(full.home_z[::5], full.work_z[::5])


@pytest.mark.parametrize("module", ["core_demographics", "spatial_kinship_od", "psyche_behavior"])
def test_misaligned_selected_id_never_joins_another_person(tmp_path, module):
    dataset(tmp_path)
    path = tmp_path / f"{module}.parquet"
    table = pq.read_table(path)
    selected = int(np.random.default_rng(17).choice(len(table), size=1, replace=False)[0])
    order = np.arange(len(table))
    order[selected], order[0] = order[0], order[selected]
    pq.write_table(table.take(order), path)
    with pytest.raises(ValueError, match=module + ".*agent_id"):
        pop.load_ko_personas(str(tmp_path), centres([0], [0]), n=1, seed=17)


@pytest.mark.parametrize("fault", ["rows", "column", "null", "location"])
def test_bad_inputs_are_reported_before_starting_the_engine(tmp_path, fault):
    dataset(tmp_path)
    path = tmp_path / "spatial_kinship_od.parquet"
    table = pq.read_table(path)
    if fault == "rows":
        table = table.slice(0, len(table) - 1)
    elif fault == "column":
        table = table.drop(["work_lon"])
    else:
        col = pa.array([None if fault == "null" else float("nan")] * len(table), type=pa.float64())
        table = table.set_column(1, "home_lat", col)
    pq.write_table(table, path)
    with pytest.raises(ValueError, match="spatial_kinship_od"):
        pop.load_ko_personas(str(tmp_path), centres([0], [0]))


@pytest.mark.parametrize("meta", [{"total_agents": 1}, {"people_represented": -1}])
def test_inconsistent_population_metadata_is_not_used_for_scaling(tmp_path, meta):
    dataset(tmp_path)
    (tmp_path / "dictionaries.json").write_text(json.dumps(meta), encoding="utf8")
    with pytest.raises(ValueError, match="dictionaries.json"):
        pop.load_ko_personas(str(tmp_path), centres([0], [0]))


def test_cell_candidates_match_exhaustive_search_at_edges_and_ties():
    rng = np.random.default_rng(723)
    rx, rz = rng.uniform(-30_000, 30_000, (2, 47))
    # Put a strict tie on a negative cell edge and duplicate one centre.
    r = centres(np.r_[-2049, -2047, -2049, rx], np.r_[0, 0, 0, rz])
    edge = np.arange(-12, 13) * 2048.0
    x = np.r_[-2048, -1e6, 1e6, edge, np.nextafter(edge, -np.inf), np.nextafter(edge, np.inf),
              rng.uniform(-40_000, 40_000, 4096)]
    z = rng.uniform(-30_000, 30_000, len(x))
    z[0] = 0
    reference = np.argmin((x[:, None] - r.x) ** 2 + (z[:, None] - r.z) ** 2, axis=1)
    assert reference[0] == 0
    for size in [len(x), 1_000_000]:
        result = pop._region_lookup(r, size)(x, z)
        assert result.dtype == np.int16
        np.testing.assert_array_equal(result, reference)
