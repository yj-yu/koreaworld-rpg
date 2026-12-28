// The beaches of the mainland on the map: every line runs between sand and open sea, inside its county's stretch of coast, with days that make sense
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { SAND, SEA, classAt, toXZ } from '../scripts/lib/beaches/cover.mjs';

const json = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
execFileSync(process.execPath, ['scripts/bake-beach-shores.mjs', '--check'], { cwd: new URL('..', import.meta.url) });
const { seasons, beaches } = json('public/data/country/beaches.json');
const given = json('data/beaches/beaches.json');

const lineOf = b => {
  const out = [];
  let [x, z] = [0, 0];
  for (let i = 0; i < b.line.length; i += 2) out.push([x += b.line[i], z += b.line[i + 1]]);
  return out;
};
const lines = beaches.map(lineOf);

assert(beaches.length >= 150 && beaches.length < given.beaches.length, `${beaches.length} beaches`);
assert.equal(new Set(beaches.map(b => b.id)).size, beaches.length);

// ---- between the sand and the sea ----

let sandy = 0;
let wet = 0;
let all = 0;
beaches.forEach((b, n) => {
  const L = lines[n];
  let own = 0;
  L.slice(1).forEach(([x, z], i) => {
    const [dx, dz] = [x - L[i][0], z - L[i][1]];
    const l = Math.hypot(dx, dz);
    assert(l > 5 && l < 30, `${b.id}: a step of ${l.toFixed(1)} m`);
    const side = (d, want) => [d, d * 1.6, d * 2.3].some(r => classAt(x + dz / l * r, z - dx / l * r) === want);
    all++;
    if (side(22, SAND)) { sandy++; own++; }
    if (side(-28, SEA)) wet++;
  });
  assert(own / (L.length - 1) > .3, `${b.id}: sand on ${own} of ${L.length - 1} steps`);
  const [x, z] = toXZ(...given.beaches.find(q => q.id === b.id).at);
  assert(Math.min(...L.map(p => Math.hypot(p[0] - x, p[1] - z))) < 140, `${b.id}: the line left its place`);
});
assert(sandy / all > .8, `sand behind ${(100 * sandy / all).toFixed(0)} % of the lines`);
assert(wet / all > .95, `sea before ${(100 * wet / all).toFixed(0)} % of the lines`);

// ---- no strand twice ----

for (let i = 0; i < lines.length; i++) {
  for (let j = i + 1; j < lines.length; j++) {
    if (Math.hypot(lines[i][0][0] - lines[j][0][0], lines[i][0][1] - lines[j][0][1]) > 9000) continue;
    const shared = lines[i].filter(p => lines[j].some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 15)).length;
    assert(shared <= 2, `${beaches[i].id} and ${beaches[j].id} share ${shared} points`);
  }
}

// ---- against the outlines of OpenStreetMap ----

const rings = json('data/osm-beaches.json').beaches;
for (const id of ['ilsan']) {
  const ring = rings[id].ring.map(([lon, lat]) => toXZ(lat, lon));
  const L = lines[beaches.findIndex(b => b.id === id)];
  const near = L.filter(p => Math.min(...ring.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))) < 90).length;
  assert(near / L.length > .55, `${id}: ${near} of ${L.length} points beside the mapped beach`);
}

// ---- days ----

for (const [k, s] of Object.entries(seasons)) {
  assert(s.open[0] >= '06-12' && s.open[0] <= '07-25' && s.open[1] >= '08-11' && s.open[1] <= '08-31', `${k}: ${s.open}`);
  assert(s.hours[0] >= 9 && s.hours[1] <= 20 && s.hours[0] < s.hours[1], k);
  if (s.late) assert(s.late[0] >= s.open[0] && s.late[1] <= s.open[1] && s.late[2] > s.hours[1], k);
  assert(given.sources[given.seasons[k].src], `${k}: no source`);
}
for (const b of beaches) if (b.season) assert(seasons[b.season], b.id);
assert(beaches.filter(b => b.tags?.includes('surf')).length === 6);
console.log(`beach shores OK: ${beaches.length} beaches, sand behind ${(100 * sandy / all).toFixed(0)} %, sea before ${(100 * wet / all).toFixed(0)} % of the lines`);

// ---- the beaches of public/beach/ ----

{
  // a site added there is handed over by the next bake: node scripts/bake-beach-shores.mjs
  const { APART, between, theirs } = await import('../scripts/lib/beaches/handover.mjs');
  const { read } = await import('../public/beaches/places.js');
  const sites = await theirs();
  assert(sites.length > 20 && sites.every(s => s.line.length));
  assert.equal(APART, 400);
  for (const b of read(json('public/data/country/beaches.json'))) for (const s of sites) assert(between(b.L, s.line) >= APART, `${b.id} lies on ${s.id} of public/beach`);
}

// ---- neighbouring endpoints versus distinct, independently mapped beaches ----
{
  const { anchoredShore, between } = await import('../scripts/lib/beaches/handover.mjs');
  const { locate, read } = await import('../public/beaches/places.js');
  const { across } = await import('../public/beaches/ground.js');
  const { middleOf, stretches } = await import('../public/beaches/plan.js');
  const mapped = json('data/osm-bathing-areas.json').sites;
  const list = read(json('public/data/country/beaches.json'));
  const env = { cover: (x, z) => ({ 100: 3, 13: 3, 12: 8 })[classAt(x, z)] ?? 2 };
  for (const id of ['deoksan', 'wangsan']) {
    const original = given.beaches.find(b => b.id === id);
    const outline = mapped.find(s => s.id === original.outline);
    const ring = outline.polygons[0][0].map(([lon, lat]) => toXZ(lat, lon));
    const beach = list.find(b => b.id === id);
    assert(beach && beach.season, id);
    assert.equal(list.filter(b => b.name === beach.name).length, 1);
    const anchor = toXZ(...original.at);
    // The marker can stand at the back of the sand (Wangsan is 63 m
    // from the water). Its projection must still be inside this run.
    assert(between([anchor], ring) < 40, id + ' marker matches the mapped beach');
    const point = locate(beach, ...anchor);
    assert(point.s > 0 && point.s < beach.long && point.off <= 120, id + ' includes its original marker');
    for (const p of beach.L) assert(between([p], ring) <= 40, id + ' stays within a cell of its OSM outline');
    const usable = Array.from({ length: stretches(beach) }, (_, i) => across(env, beach, middleOf(beach, i))).filter(Boolean);
    assert(usable.length >= .7 * stretches(beach), id + ' leaves room for beach activities');
    assert.deepEqual(anchoredShore(beach.L, anchor, ring, [{ line: [anchor] }]), [], 'a dedicated site takes precedence');
  }

  const shore = Array.from({ length: 61 }, (_, i) => [20 * i, 0]);
  const outline = [[0, 0], [1200, 0], [1200, 30], [0, 30], [0, 0]];
  const cut = anchoredShore(shore, [20, 0], outline, [{ line: [[600, 0]] }]);
  assert.deepEqual(cut, shore.slice(0, 10), 'never connect across a protected middle section');
}

// ---- places on a beach ----

{
  const { frame, locate, near, read } = await import('../public/beaches/places.js');
  const list = read(json('public/data/country/beaches.json'));
  const by = id => list.find(b => b.id === id);
  for (const b of [by('hupo'), by('kkotji'), by('gisamun'), by('geumil')]) {
    for (let s = 40; s < b.long - 40; s += 37) {
      const f = frame(b, s);
      assert(Math.abs(f.tx * f.nx + f.tz * f.nz) < 1e-9);
      for (const d of [6, -6]) {
        const back = locate(b, f.x + f.nx * d, f.z + f.nz * d);
        assert(Math.abs(back.d - d) < 1.5 && Math.abs(back.s - s) < 4, `${b.id} at ${s}: ${back.s.toFixed(1)}, ${back.d.toFixed(1)}`);
      }
    }
    assert(near(list, ...b.L[3], 10).includes(b));
  }
  // the sea lies south of Hupo and Geumil, west of Kkotji, east of Gisamun
  const inland = id => { const f = frame(by(id), by(id).long / 2); return [f.nx, f.nz]; };
  assert(inland('hupo')[1] < -.7 && inland('geumil')[1] < -.7 && inland('kkotji')[0] > .7 && inland('gisamun')[0] < -.5);
  assert.equal(near(list, 0, 0, 5000).length, 0, 'none in Seoul');
}

// ---- walks for the street crowd ----

{
  const { read } = await import('../public/beaches/places.js');
  const { walkLines } = await import('../public/beaches/walk-lines.js');
  const { promChains } = await import('../public/npc/regional-crowd.js');
  const L = walkLines(read(json('public/data/country/beaches.json')));
  assert(L.length > 150);
  const drawn = (x, z) => classAt(x, z) !== SEA;
  let sand = 0;
  let wrong = 0;
  for (const line of L.filter((_, i) => i % 12 === 0)) {
    const [x, z] = line.P[line.P.length >> 1];
    for (const c of promChains([line], Math.floor(x / 500), Math.floor(z / 500), 500, drawn, () => 1)) {
      if (c.sand) sand++;
      for (let i = 0; i < c.p.length; i += 2) if (!drawn(c.p[i], c.p[i + 1])) wrong++;
    }
  }
  assert(sand > 12 && !wrong, `${sand} walks on the sand`);
}
