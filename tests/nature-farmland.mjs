// Farms of the mainland: the right crops in the right counties, rows that keep to their block, seasons, sections and cost
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as plan from '../public/nature/farmland-plan.js';
import { SECTIONS, POINTS, strip, cross, outline } from '../public/nature/farmland-shapes.js';
import { MOST, TREES, cleared, today } from '../public/nature/farmland.js';
import { toXZ, usual } from '../scripts/bake-farm-regions.mjs';

execFileSync(process.execPath, ['scripts/bake-farm-regions.mjs', '--check']);
const data = JSON.parse(readFileSync('public/data/nature/farmland.json', 'utf8'));
const regions = JSON.parse(readFileSync('data/farm/regions.json', 'utf8'));
const { CELL, FARMS, regionAt, farmOf, layBlock, treesNear, probes } = plan;
const WINTER = 355;
const SUMMER = 200;

// ---- counties ----

const place = (lat, lon) => regionAt(data, ...toXZ(lat, lon));
for (const [name, lat, lon] of [['성주군', 35.92, 128.28], ['청송군', 36.44, 129.06], ['금산군', 36.11, 127.49], ['무안군', 34.99, 126.48], ['철원군', 38.2, 127.25]]) {
  assert.equal(place(lat, lon)?.name, name);
}
assert.equal(place(37.97, 126.55), null, 'Kaesong lies north of the line');
assert.equal(place(39.02, 125.75), null, 'Pyongyang');
assert.equal(place(36.0, 131.5), null, 'open sea');
assert(!data.names.includes('제주시') && !data.names.includes('서귀포시'), 'Jeju has its own fields');
for (const name of Object.keys(regions.counties)) assert(data.names.includes(name), `${name} is a county`);
for (const [name, own] of Object.entries(regions.counties)) {
  const sum = ['g', 'v', 'o', 'n', 'm', 'b'].reduce((s, k) => s + (own[k] || 0), 0);
  assert(sum > 0 || own.straw, name);
  assert(sum < .75, `${name} keeps some rice`);
}
// published hectares give a small, plausible share where nothing special grows
for (const sido of Object.keys(regions.croplandHa)) {
  const u = usual(sido, regions);
  assert(u.g > .003 && u.g < .08, `${sido} ${u.g}`);
  assert(u.n >= 0 && u.n < .03);
}

/** Share of each farm over many blocks */
function count(region, slope) {
  const n = {};
  const side = 110;
  for (let i = 0; i < side; i++) {
    for (let j = 0; j < side; j++) {
      const farm = farmOf(i + 900, j + 700, region, slope);
      assert(FARMS.includes(farm));
      n[farm] = (n[farm] || 0) + 1 / side ** 2;
    }
  }
  return n;
}
const seongju = count(place(35.92, 128.28), .01);
const cheongsong = count(place(36.44, 129.06), .09);
const geumsan = count(place(36.11, 127.49), .05);
const gimje = count(place(35.8, 126.88), .005);
const hongseong = count(place(36.6, 126.66), .01);
assert(seongju.tunnels > .35 && seongju.tunnels < .65, `Seongju ${seongju.tunnels}`);
assert(cheongsong.orchard > .6, `Cheongsong ${cheongsong.orchard}`);
assert(geumsan.ginseng > .2, `Geumsan ${geumsan.ginseng}`);
assert(gimje.rice > .7, `Gimje ${gimje.rice}`);
assert(hongseong.cattle > gimje.cattle, 'more sheds in Hongseong');
assert(!count(place(35.8, 126.88), .09).rice, 'no paddies on a slope');
assert.deepEqual(Object.keys(count(place(35.92, 128.28), .3)), ['plain'], 'nothing on a mountain side');
assert.equal(farmOf(1, 1, null, 0), 'plain');
assert.equal(farmOf(5, 9, place(35.92, 128.28), .01), farmOf(5, 9, place(35.92, 128.28), .01), 'the same every time');

// ---- blocks ----

const region = { fruit: 0, straw: .6, lit: 0 };
for (const farm of FARMS) {
  for (const angle of [0, .4, 1.2, 2.6]) {
    for (const day of [WINTER, SUMMER]) {
      const i = -7;
      const j = 12;
      const P = layBlock(i, j, farm, region, angle, day);
      for (const p of P) {
        assert([p.x, p.z, p.yaw, p.l, p.w, p.h].every(Number.isFinite));
        assert(p.l > 0 && p.w > 0 && p.h > 0 && p.near < p.far);
        assert(p.kind >= 0 && p.kind < SECTIONS.length);
        // both ends stay inside the block, so the farms of two blocks cannot meet
        for (const e of [-.5, .5]) {
          const x = p.x + e * p.l * Math.cos(p.yaw) - (i + .5) * CELL;
          const z = p.z - e * p.l * Math.sin(p.yaw) - (j + .5) * CELL;
          assert(Math.abs(x) < CELL / 2 && Math.abs(z) < CELL / 2, `${farm} ${p.kind} leaves its block: ${x.toFixed(1)}, ${z.toFixed(1)}`);
        }
        assert(probes(p).length >= 2);
      }
      if (farm === 'plain') assert.equal(P.length, 0);
      else if (!['film', 'racks'].includes(farm) || day === WINTER) assert(P.length > 2, `${farm} on day ${day}`);
    }
  }
}

// straw is off the paddies under barley and ryegrass: some blocks in Gimje, hardly any in Cheorwon, none before the harvest
const bare = (county, lat, day) => {
  let n = 0;
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) n += cleared(i, j, county, lat, day);
  return n / 1600;
};
assert(bare('김제시', 35.8, WINTER) > .25 && bare('김제시', 35.8, WINTER) < .45);
assert.equal(bare('김제시', 35.8, WINTER), bare('김제시', 35.8, 60), 'the same blocks until spring');
assert.equal(bare('김제시', 35.8, 270), 0);
assert.equal(bare('철원군', 38.2, WINTER), 0);

/** Do two pieces of the same rank run into each other? Checked across the rows */
const ranks = (farm, kind) => {
  const P = layBlock(3, 4, farm, region, 0, WINTER).filter(p => p.kind === kind && p.near === 0);
  const z = [...new Set(P.map(p => p.z))].sort((a, b) => a - b);
  const gaps = z.slice(1).map((v, k) => v - z[k]);
  return { width: P[0].w, gap: Math.min(...gaps) };
};
for (const [farm, kind] of [['tunnels', plan.TUNNEL], ['ginseng', plan.SHADE], ['film', plan.FILM]]) {
  const { width, gap } = ranks(farm, kind);
  assert(gap > width, `${farm}: rows ${gap} m apart, ${width} m wide`);
}
// near and far picture of a tunnel farm take turns: none shows both, none leaves a hole
{
  const P = layBlock(3, 4, 'tunnels', region, .3, WINTER);
  const near = P.find(p => p.kind === plan.TUNNEL);
  const far = P.find(p => p.kind === plan.TUNNELS);
  assert.equal(near.far, far.near);
  assert(far.count * near.w < far.w);
}

// ---- trees ----

{
  const cx = 3.5 * CELL;
  const cz = 4.5 * CELL;
  for (const fruit of [0, 1, 2, 3]) {
    const T = treesNear(3, 4, fruit, .3, cx + 20, cz - 10, 62);
    assert(T.length > 150, `fruit ${fruit}: ${T.length} trees`);
    for (const t of T) assert(Math.abs(t.x - cx) < CELL / 2 && Math.abs(t.z - cz) < CELL / 2);
    const key = t => t.x.toFixed(2) + ',' + t.z.toFixed(2);
    const later = new Set(treesNear(3, 4, fruit, .3, cx + 26, cz - 10, 62).map(key));
    const close = T.filter(t => Math.hypot(t.x - cx - 20, t.z - cz + 10) < 40);
    assert(close.every(t => later.has(key(t))), 'a tree stays where it stands while the player walks');
  }
  assert.equal(treesNear(3, 4, 4, .3, cx, cz, 62).length, 0, 'grapes stand under film');
  assert.equal(treesNear(3, 4, 0, .3, cx + 900, cz, 62).length, 0);
}

// ---- seasons ----

assert(plan.baled(WINTER) && !plan.baled(SUMMER));
assert(plan.filmed(WINTER) && !plan.filmed(230));
assert.equal(plan.leaves(WINTER), 0);
assert.equal(plan.leaves(SUMMER), 1);
assert(plan.blossom(106) === 1 && plan.blossom(150) === 0);
assert(plan.ripe(280, 0) && !plan.ripe(WINTER, 0) && plan.ripe(330, 3), 'apples in autumn, persimmons last');
for (let d = 0; d < 366; d++) for (const f of [plan.leaves, plan.blossom]) assert(f(d) >= 0 && f(d) <= 1);
assert.equal(today(Date.UTC(2026, 0, 1, 0)), 0);
assert.equal(today(Date.UTC(2025, 11, 31, 16)), 0, 'New Year comes nine hours earlier in Korea');

// ---- shapes ----

const S = strip();
const C = cross();
assert(S.I.every(i => i < S.P.length / 3) && C.I.every(i => i < C.P.length / 3));
assert.equal(C.U.length / 2, C.P.length / 3);
const drawn = S.I.length / 3 * MOST + C.I.length / 3 * TREES;
assert(drawn <= 20000, `${drawn} triangles at most`);
for (const section of SECTIONS) {
  assert.equal(section.length, POINTS);
  assert(section.every(([a, y]) => Math.abs(a) <= .5 && y <= 1.0001));
}
// skin and end walls look outward: normal of each face against the direction away from the middle of the section
for (const kind of [plan.TUNNEL, plan.BALE, plan.FILM, plan.SPAN]) {
  const O = outline(kind, 6, 3);
  const at = i => {
    const [x, k] = [S.P[i * 3], S.P[i * 3 + 1]];
    return [x * 20, O[k][1], O[k][0]];
  };
  for (let f = 0; f < S.I.length; f += 3) {
    const [a, b, c] = [0, 1, 2].map(e => at(S.I[f + e]));
    const u = b.map((v, e) => v - a[e]);
    const w = c.map((v, e) => v - a[e]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...n) < 1e-6) continue;
    const wall = S.P[S.I[f] * 3 + 2];
    const out = wall ? n[0] * wall : n[1] * ((a[1] + b[1] + c[1]) / 3 - 1.2) + n[2] * (a[2] + b[2] + c[2]) / 3;
    assert(out > -1e-6, `kind ${kind}, face ${f / 3} looks inward`);
  }
}
console.log(`[OK] ${data.names.length} counties, ${drawn} triangles at most`);
