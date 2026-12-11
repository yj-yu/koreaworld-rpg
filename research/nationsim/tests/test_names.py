"""names.py gives exactly the displayName npc-sim.js shows for replica 0 of a server agent (node runs npc-sim)."""
import json
import os
import shutil
import subprocess
from pathlib import Path

import pytest

from nationsim import names

ROOT = Path(__file__).resolve().parents[3]

NODE = r"""
globalThis.location = { search: '?nationsim=1' }; globalThis.localStorage = { getItem: () => null };
globalThis.fetch = async () => { throw new Error('offline'); };
const fs = await import('node:fs'), path = await import('node:path'), url = await import('node:url');
const root = process.argv[1], q = JSON.parse(fs.readFileSync(0, 'utf8'));
const { create } = await import(url.pathToFileURL(path.join(root, 'public/npc/npc-sim.js')).href);
const b = fs.readFileSync(path.join(root, 'public/data/citizens/capacity.bin')), cap = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const dongs = JSON.parse(fs.readFileSync(path.join(root, 'public/data/seoul-dongs.json'))), units = JSON.parse(fs.readFileSync(path.join(root, 'public/data/gov/korea-gov.json'))).units;
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
let g = null;
const feed = { segmentsNear: () => [], clock: () => ({ day: 3, hour: 12.5, weekend: false }), busy: () => false, agent: () => g };
const S = create(cap, { dongs, toLL, nationsim: true, feed: () => feed, units, econ: false });
const out = [];
for (const [id, k] of q) {
  g = { id, activity: 'leisure', archetype: (id % 6) * 8 + (id % 8), x: -1500, z: 800, hx: -1400, hz: 900, wx: 300, wz: -200, age: id % 14 };
  out.push(S.nsAgent(id, k).npc.displayName);
}
console.log(JSON.stringify(out));
"""


def test_names_match_npc_sim():
    node = shutil.which("node")
    if node is None:
        pytest.skip("node missing")
    assert names.tables() is not None, "SUR, G1, G2 read from npc-sim.js"
    ids = [(i, 0) for i in list(range(0, 300)) + [12345, 99999, 1_000_000, 4_999_999, 9_999_999, 33_554_431]]
    ids += [(i, k) for i in (7, 4242) for k in (1, 3, 63)]
    r = subprocess.run([node, "--input-type=module", "-e", NODE, str(ROOT)], input=json.dumps(ids), capture_output=True,
                       text=True, timeout=120, env={**os.environ, "NODE_NO_WARNINGS": "1"})
    assert r.returncode == 0, r.stderr
    want = json.loads(r.stdout.strip().splitlines()[-1])
    got = [names.display_name(i, k) for i, k in ids]
    assert got == want
    assert len(set(got)) > 150, "names vary"
