// Manual check: node scripts/audit-regional-turns.mjs [metres/second] [site index]
// Hypothetical outer-lane movements, including U-turns. No lights, queues,
// route restrictions or terrain. For actual buses see tests/regional-bus-turns.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readPacks } from './lib/regional-packs.mjs';
import { decodeRounds } from '../public/structs/roundabouts/codec.js';
import { roundIndex } from '../public/structs/roundabouts/index.js';

const { hypot, abs, min, max, sin, cos, atan2 } = Math;
const speed = Number(process.argv[2] ?? 4), hz = 30;
assert.ok(speed >= 1 && speed <= 10, 'choose 1 to 10 m/s');
const file = path => new URL('../public/' + path, import.meta.url);
const sites = decodeRounds(fs.readFileSync(file('data/regional-roundabouts.bin')));
const select = process.argv[3] == null ? sites.keys() : [Number(process.argv[3])];
const index = roundIndex(sites);
const packs = readPacks(fileURLToPath(file('korea')), JSON.parse(fs.readFileSync(file('data/korea-atlas.json'))).rTiles);

// Expose the existing placement code only in this process. Keep all
// measurements and any instrumentation out of the game bundle.
const trafficURL = new URL('../src/traffic/index.js', import.meta.url).href;
const hook = registerHooks({ load(url, context, next) {
  const result = next(url, context);
  if (url !== trafficURL) return result;
  const source = Buffer.from(result.source).toString(), tag = 'siren, prepareAutopilot: apLoad,';
  assert.equal(source.split(tag).length, 2);
  return { ...result, source: source.replace(tag, 'updateAgentPose, laneCount, pickLane, turnOf, ' + tag) };
} });
const { regionalCity } = await import('../tests/helpers/regional-city.mjs');
const { regionalJunction } = await import('../tests/helpers/regional-junction.mjs');
hook.deregister();

// Estimate the surface by the surveyed circle and overlapping road strips.
// The worker mitres the joins. A large outside reading calls for a visual
// check, not an automatic widening of the road.
function surface(site, ways) {
  const reach = site.outer + 24, strips = [];
  for (const road of ways) {
    if (road.bridge || (road.f < 128 && ((road.f & 64) || (road.f & 48) === 48))) continue;
    const r = road.w / 2;
    for (let i = 1; i < road.pts.length; i++) {
      const [ax, az] = road.pts[i-1], [bx, bz] = road.pts[i];
      const x = ax-site.x, z = az-site.z, u = bx-ax, v = bz-az, d = u*u+v*v;
      if (d < 1e-5) continue;
      const t = min(1, max(0, -(x*u + z*v)/d));
      if (hypot(x+t*u, z+t*v) <= reach+r) strips.push({ x, z, u, v, d, r });
    }
  }
  return (x, z) => {
    let best = hypot(x, z) - site.outer;
    if (best <= 0 || best > 13) return 0;
    for (const s of strips) {
      const dx = x-s.x, dz = z-s.z, t = min(1, max(0, (dx*s.u+dz*s.v)/s.d));
      best = min(best, hypot(dx-t*s.u, dz-t*s.v)-s.r);
      if (best <= 0) return 0;
    }
    return best;
  };
}

function drive(manager, vehicle, path, site, outside) {
  const { laneCount, pickLane, turnOf, updateAgentPose } = manager;
  const { kind, len, wid, slot, im, isBus } = vehicle;
  const m = new Float64Array(16), edge = path[0];
  const a = { kind, len, wid, slot, im, isBus, edge, motion: m, active: true, kr: true,
    lane: laneCount(edge)-1, lo: NaN, nf: edge, nx: path[1], n2: path[2], n2e: path[1],
    turn: turnOf(edge, path[1]), sa: 0, shy: 0, bp: 0, bq: 0, br: 0, bs: 0 };
  m[0] = max(.1, edge.L-30);
  m[1] = speed;
  updateAgentPose(a, false);
  let i = 0, frames = 0, physical = Infinity, visual = Infinity, over = 0, center = 0, step = 0, yaw = 0;
  while (i < path.length) {
    const e = path[i], x0 = m[4], z0 = m[6], u0 = m[7], v0 = m[8];
    if (i === path.length-1 && m[0] > 30) break;
    assert.ok(++frames < hz*600, 'no progress');
    m[0] += speed/hz * (a.cv?.[8] < 1 ? a.cv[8] : 1);
    if (m[0] >= e.L) {
      m[0] -= e.L;
      if (++i === path.length) break;
      a.edge = a.nf = path[i];
      a.lane = pickLane(a, a.edge, 1, e);
      const c = a.cv;
      if (c) {
        if (c[7] && c[14]) { c[6] += c[14]; c[14] = 0; }
        c[7] = 1;
      }
      a.pt = a.turn;
      a.nx = a.n2e = path[i+1] ?? null;
      a.n2 = path[i+2] ?? null;
      a.turn = turnOf(a.edge, a.nx);
    }
    updateAgentPose(a, false, 1/hz);
    const x = m[4]-site.x, z = m[6]-site.z;
    const clearance = (u, v) => hypot(max(0, abs(x*u+z*v)-len/2), max(0, abs(x*v-z*u)-wid/2)) - site.inner;
    physical = min(physical, clearance(m[7], m[8]));
    visual = min(visual, clearance(sin(m[9]), cos(m[9])));
    if (frames > 1) {
      step = max(step, hypot(m[4]-x0, m[6]-z0));
      yaw = max(yaw, abs(atan2(m[7]*v0-m[8]*u0, m[7]*u0+m[8]*v0))*180/Math.PI);
    }
    if (frames % 3) continue;
    center = max(center, outside(x,z));
    for (const [u,v] of [[m[7],m[8]], [sin(m[9]),cos(m[9])]]) {
      for (const l of [-len/2,len/2]) for (const w of [-wid/2,wid/2])
        over = max(over, outside(x+u*l-v*w, z+v*l+u*w));
    }
  }
  assert.ok(Number.isFinite(physical + visual + over + center + step + yaw));
  return { physical, visual, over, center, step, yaw };
}

const city = await regionalCity({ hour: 12 });
const rows = [];
try {
  const samples = ['blueBus', 'taxi'].map(kind => city.traffic.agents.find(a => a.kind === kind));
  for (const id of select) {
    const site = sites[id];
    assert.ok(site, 'unknown site ' + id);
    const { ways, ring, edges, profiles } = regionalJunction(site, packs, index);
    const outside = surface(site, ways), next = new Map(ring.map(e => [e.u, e]));
    for (const e of edges) {
      e.kr = 1;
      if (e.ring) {
        e.nl = site.lanes || 1;
        e.circle = profiles[e.ri].circle;
      } else if (e.ow && e.c === 1 && e.w <= 6) e.nl = 1;
    }
    const into = edges.filter(e => !e.ring && next.has(e.v));
    const out = edges.filter(e => !e.ring && next.has(e.u));
    assert.ok(into.length >= 2 && out.length >= 2, 'missing arms at ' + id);
    for (const start of into) for (const end of out) {
      const path = [start];
      do {
        assert.ok(path.length <= ring.length, 'broken ring at ' + id);
        path.push(next.get(path.at(-1).v));
      } while (path.at(-1).v !== end.u);
      path.push(end);
      for (const vehicle of samples) {
        const result = drive(city.traffic, vehicle, path, site, outside);
        rows.push({ id, x: site.x, z: site.z, from: start.id, to: end.id, kind: vehicle.kind, ...result });
      }
    }
  }
} finally {
  city.close();
}

for (const kind of ['blueBus','taxi']) {
  const sample = rows.filter(r => r.kind === kind);
  assert.ok(sample.length > 0);
  const low = r => min(r.physical, r.visual);
  console.log({ kind, speed, paths: sample.length, touches: sample.filter(r => low(r) < 0).length,
    belowMinus1cm: sample.filter(r => low(r) < -.01).length, stepOver40cm: sample.filter(r => r.step > .4).length,
    centerOver25cm: sample.filter(r => r.center > .25).length, cornersOver50cm: sample.filter(r => r.over > .5).length,
    maxStep: max(...sample.map(r => r.step)), maxYawDegrees: max(...sample.map(r => r.yaw)) });
  console.log('Smallest island clearance (m)', sample.sort((a,b) => low(a)-low(b))[0]);
  console.log('Largest estimated outer overrun (m)', sample.sort((a,b) => b.over-a.over)[0]);
}
