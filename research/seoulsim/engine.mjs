// SeoulSim research engine: deterministic, headless, population-scale social simulation of Seoul.
// Node only (never bundled into the game). Methods are documented in docs/research/SEOULSIM-ODD.md.
//
// Pipeline
//   1. world()        chunks (500 m cells) with estimated capacity, mapped to the 25 districts (gu)
//   2. synthesize()   agents with age, sex, role, household, home, work or school, firm team, school class
//   3. calibrate()    district attraction factors A_g so simulated weekday 14:00 presence matches
//                     the living population (Wilson 1967 balancing factors, held-out validation elsewhere)
//   4. simulate()     D days x 24 hours; activity schedules (shared with the game: scripts/lib/citizen-sim.mjs),
//                     layered contacts (household, work team, school class, community, transit),
//                     mobility traces, tie formation
//   5. metrics()      presence vs observed, mobility, time use, contact matrix, social network statistics
//
// Determinism: every random draw comes from mulberry32 streams keyed by (seed, purpose, index); the run
// is single threaded and iteration order is fixed, so identical inputs give byte-identical outputs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { decodeCapacity, daySchedule, ACT, ROLE, NO_CHUNK, mulberry32 } from '../../scripts/lib/citizen-sim.mjs';
import { SEOUL_ORIGIN, setSeoulDistrictBoundaries, detectSeoulDistrictStrict, SEOUL_DISTRICTS } from '../../src/districts.js';
import '../../scripts/lib/world-static.mjs';

export const ENGINE_VERSION = '1.0.0';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DATA = path.join(ROOT, 'research/seoulsim/data');
export const AGE_BANDS = ['0-9', '10-14', '15-19', '20-24', '25-29', '30-34', '35-39', '40-44', '45-49', '50-54', '55-59', '60-64', '65-69', '70+'];
const BAND_LO = [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70], BAND_W = [10, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 16];
export const ROLE_NAMES = ['worker', 'student', 'child', 'retiree', 'homemaker', 'self_employed', 'night_shift'];
export const LAYERS = ['household', 'work', 'school', 'community', 'transit'];
const ZONE = 4, SEG = 5, MAX_SEG = 14;

const h32 = (...xs) => { let h = 0x811c9dc5; for (const x of xs) { h = Math.imul(h ^ (x >>> 0), 0x01000193); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; } return h >>> 0; };
export const rngFor = (...k) => mulberry32(h32(...k));
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
function cdf(w) { const o = new Float64Array(w.length); let s = 0; for (let i = 0; i < w.length; i++) o[i] = s += w[i]; return o; }
// Segments [lo, hi) of OD rows and zone tables restart their cumulative sums at 0 (same convention as citizen-sim)
function pick(c, u, lo = 0, hi = c.length) {
  const end = hi, x = u * c[end - 1];
  while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] <= x) lo = m + 1; else hi = m; }
  return Math.min(lo, end - 1);
}
function poisson(r, lam) { if (lam <= 0) return 0; const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L && k < 64); return k - 1; }

// 1. World ----------------------------------------------------------------------------------------
export function loadInputs() {
  const capRaw = fs.readFileSync(path.join(ROOT, 'public/data/citizens/capacity.bin'));
  const lpRaw = fs.readFileSync(path.join(DATA, 'living-pop-gu-2025.json'));
  const tgRaw = fs.readFileSync(path.join(DATA, 'targets.json'));
  const bdRaw = fs.readFileSync(path.join(ROOT, 'public/data/seoul-district-boundaries.json'));
  return {
    cap: decodeCapacity(capRaw.buffer.slice(capRaw.byteOffset, capRaw.byteOffset + capRaw.byteLength)),
    living: JSON.parse(lpRaw), targets: JSON.parse(tgRaw), boundaries: JSON.parse(bdRaw),
    sha: { 'public/data/citizens/capacity.bin': sha256(capRaw), 'research/seoulsim/data/living-pop-gu-2025.json': sha256(lpRaw), 'research/seoulsim/data/targets.json': sha256(tgRaw), 'public/data/seoul-district-boundaries.json': sha256(bdRaw) },
  };
}

export function world(inputs) {
  const { cap, living, boundaries } = inputs;
  setSeoulDistrictBoundaries(boundaries);
  const gus = living.gus, guIndex = new Map(gus.map((c, i) => [c, i]));
  const guName = gus.map(c => SEOUL_DISTRICTS.find(d => d.code === c)?.name || c);
  const C = cap.n, gu = new Int8Array(C).fill(-1), lat = new Float64Array(C), lon = new Float64Array(C);
  const key = (x, z) => x + ',' + z, idx = new Map();
  for (let i = 0; i < C; i++) {
    idx.set(key(cap.tx[i], cap.tz[i]), i);
    lon[i] = SEOUL_ORIGIN.lon + (cap.tx[i] + 0.5) * 500 / SEOUL_ORIGIN.kx;
    lat[i] = SEOUL_ORIGIN.lat - (cap.tz[i] + 0.5) * 500 / SEOUL_ORIGIN.kz;
    const d = detectSeoulDistrictStrict(lat[i], lon[i]);
    if (d && guIndex.has(d.code)) gu[i] = guIndex.get(d.code);
  }
  // Edge chunks: Seoul chunks with a 4-neighbour outside Seoul (entry points for commuters living outside Seoul)
  const edge = new Uint8Array(C);
  for (let i = 0; i < C; i++) if (gu[i] >= 0) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx.get(key(cap.tx[i] + dx, cap.tz[i] + dz)); if (j === undefined || gu[j] < 0) { edge[i] = 1; break; } }
  // Zones (4 x 4 chunks = 2 km) for gravity destination choice, same scheme as the game's citizen-sim
  const zOf = new Uint16Array(C), zMap = new Map(), zx = [], zz = [], zw = [];
  for (let i = 0; i < C; i++) {
    const k = key(Math.floor(cap.tx[i] / ZONE), Math.floor(cap.tz[i] / ZONE));
    let z = zMap.get(k); if (z === undefined) { z = zx.length; zMap.set(k, z); zx.push(0); zz.push(0); zw.push(0); }
    zOf[i] = z; const w = cap.res[i] + cap.jobs[i] + 1;
    zx[z] += (cap.tx[i] + 0.5) * w; zz[z] += (cap.tz[i] + 0.5) * w; zw[z] += w;
  }
  const Z = zx.length;
  for (let z = 0; z < Z; z++) { zx[z] /= zw[z]; zz[z] /= zw[z]; }
  const zStart = new Uint32Array(Z + 1), zChunks = new Uint16Array(C);
  for (let i = 0; i < C; i++) zStart[zOf[i] + 1]++;
  for (let z = 0; z < Z; z++) zStart[z + 1] += zStart[z];
  const fill = zStart.slice(0, Z);
  for (let i = 0; i < C; i++) zChunks[fill[zOf[i]]++] = i;
  const zCdf = arr => { const o = new Float64Array(C); for (let z = 0; z < Z; z++) { let s = 0; for (let k = zStart[z]; k < zStart[z + 1]; k++) o[k] = s += arr[zChunks[k]]; } return o; };
  return { cap, C, gu, gus, guName, G: gus.length, lat, lon, idx, edge, zOf, zMap, zx, zz, Z, zStart, zChunks, zCdf, zRetail: zCdf(cap.retail), zLeis: zCdf(cap.leisure) };
}

// 2. Synthetic population ---------------------------------------------------------------------------
export function synthesize(W, inputs, opt = {}) {
  const { living, targets } = inputs;
  const seed = opt.seed ?? 1, N0 = opt.agents ?? 100000, G = W.G, C = W.C;
  const nightTotal = living.gus.reduce((s, g) => s + living.tot[g].wd[3], 0);
  const dayTotal = living.gus.reduce((s, g) => s + living.tot[g].wd[14], 0);
  const scale = nightTotal / N0;                                   // real persons per resident agent
  // Net inbound commuters (observed day total minus night total). With opt.outShare, that share of resident workers works
  // outside Seoul and the inbound count grows by the same number, so the net stays as observed.
  const netExt = opt.external === false ? 0 : Math.max(0, Math.round((dayTotal - nightTotal) / scale));
  const outShare = opt.external === false ? 0 : opt.outShare ?? 0;
  let nExt = netExt, N = N0 + netExt + (outShare > 0 ? N0 : 0);          // upper bound, trimmed once roles are known
  const age = new Uint8Array(N), sex = new Uint8Array(N), band = new Uint8Array(N), role = new Uint8Array(N), ext = new Uint8Array(N), outb = new Uint8Array(N);
  const home = new Uint16Array(N), work = new Uint16Array(N).fill(NO_CHUNK), seeds = new Uint32Array(N), hh = new Int32Array(N).fill(-1);
  // Home district from night-time (03:00 weekday) living population, age and sex from that district's 03:00 profile
  // opt.homeMul { guCode: factor }: housing supply counterfactual (research/seoulsim/governance.mjs). Residents move between
  // districts in proportion; the total stays fixed because agents are drawn from the normalised district weights.
  const guW = living.gus.map(g => living.tot[g].wd[3] * (opt.homeMul?.[g] ?? 1)), guCdf = cdf(guW);
  const asCdf = living.gus.map(g => cdf(living.ageSex[g].wd3));
  const resInGu = Array.from({ length: G }, () => []);
  for (let i = 0; i < C; i++) if (W.gu[i] >= 0 && W.cap.res[i] > 0) resInGu[W.gu[i]].push(i);
  const resCdfGu = resInGu.map(list => cdf(list.map(i => W.cap.res[i])));
  const r = rngFor(seed, 1);
  for (let i = 0; i < N0; i++) {
    const g = pick(guCdf, r()), cell = pick(asCdf[g], r());
    sex[i] = cell >= 14 ? 1 : 0; band[i] = cell % 14; age[i] = Math.min(99, BAND_LO[band[i]] + Math.floor(r() * BAND_W[band[i]]));
    home[i] = resInGu[g][pick(resCdfGu[g], r())]; seeds[i] = (r() * 4294967296) >>> 0;
  }
  // Roles: employment probability by age and sex (assumed shape, level calibrated to the measured Seoul rate)
  const es = targets.employmentShape, sb = b => b < 2 ? -1 : Math.min(11, b - 2);
  let num = 0, den = 0;
  for (let i = 0; i < N0; i++) { const k = sb(band[i]); if (k >= 0 && age[i] < 65) { num += (sex[i] ? es.female : es.male)[k]; den++; } }
  const empK = den ? targets.employment.rate15to64 / (num / den) : 1, ro = targets.roles;
  const rr = rngFor(seed, 2);
  for (let i = 0; i < N0; i++) {
    const a = age[i];
    if (a < 10) { role[i] = ROLE.CHILD; continue; }
    if (a < 20) { role[i] = ROLE.STUDENT; continue; }
    if (a < 25 && rr() < ro.universityShare20to24) { role[i] = ROLE.STUDENT; continue; }
    const p = Math.min(0.97, (sex[i] ? es.female : es.male)[sb(band[i])] * empK);
    if (rr() < p) { const u = rr(); role[i] = u < ro.selfEmployedShareOfWorkers ? ROLE.SHOPKEEPER : u < ro.selfEmployedShareOfWorkers + ro.nightShiftShareOfWorkers ? ROLE.NIGHT : ROLE.WORKER; }
    else role[i] = a >= 65 ? ROLE.RETIREE : ROLE.HOMEMAKER;
  }
  // Residents working outside Seoul (opt.outShare of workers; uniform over districts, estimate)
  if (outShare > 0) { const ro2 = rngFor(seed, 6); let nOut = 0; for (let i = 0; i < N0; i++) if (role[i] === ROLE.WORKER && ro2() < outShare) { outb[i] = 1; nOut++; } nExt = netExt + nOut; N = N0 + nExt; }
  // Commuters living outside Seoul: enter through edge chunks (weighted by residential capacity as a corridor proxy)
  const edges = []; for (let i = 0; i < C; i++) if (W.edge[i]) edges.push(i);
  const edgeCdf = cdf(edges.map(i => W.cap.res[i] + 1));
  for (let i = N0; i < N; i++) {
    ext[i] = 1; sex[i] = r() < 0.6 ? 0 : 1; band[i] = 4 + Math.floor(r() * 7); age[i] = BAND_LO[band[i]] + Math.floor(r() * 5);
    home[i] = edges[pick(edgeCdf, r())]; role[i] = ROLE.WORKER; seeds[i] = (r() * 4294967296) >>> 0;
  }
  // Households: greedy grouping inside each home chunk, sizes drawn from the 2025 census distribution
  const hsCdf = cdf(targets.households.counts), byChunk = new Map();
  for (let i = 0; i < N0; i++) (byChunk.get(home[i]) || byChunk.set(home[i], []).get(home[i])).push(i);
  const hhStart = [0], hhMembers = [], rh = rngFor(seed, 3);
  for (const c of [...byChunk.keys()].sort((a, b) => a - b)) {
    const list = byChunk.get(c), adults = [], kids = [];
    for (const i of list) (age[i] >= 20 ? adults : kids).push(i);
    const take = (arr, near) => { if (!arr.length) return -1; let k = Math.floor(rh() * arr.length); if (near !== undefined) { let best = k, bd = 1e9; for (let t = 0; t < 6; t++) { const q = Math.floor(rh() * arr.length), d = Math.abs(age[arr[q]] - near); if (d < bd) { bd = d; best = q; } } k = best; } const v = arr[k]; arr[k] = arr[arr.length - 1]; arr.pop(); return v; };
    const local = [];
    while (adults.length) {
      const size = targets.households.sizes[pick(hsCdf, rh())], m = [];
      const head = take(adults); m.push(head);
      if (size >= 2) { const sp = take(adults, age[head]); if (sp >= 0) m.push(sp); }
      while (m.length < size && (kids.length || adults.length)) m.push(kids.length ? take(kids) : take(adults, age[head] - 30));
      local.push(m);
    }
    // Minors left over (no adult left in this cell) join an existing household of the same cell
    while (kids.length) { const k = take(kids); if (local.length) local[Math.floor(rh() * local.length)].push(k); else local.push([k]); }
    for (const m of local) { const id = hhStart.length - 1; for (const i of m) { hh[i] = id; hhMembers.push(i); } hhStart.push(hhMembers.length); }
  }
  const cut = a => (a.length === N ? a : a.slice(0, N));
  return { seed, N, N0, nExt, nOut: nExt - netExt, scale, age: cut(age), sex: cut(sex), band: cut(band), role: cut(role), ext: cut(ext), outb: cut(outb), home: cut(home), work: cut(work), seeds: cut(seeds), hh: cut(hh), hhStart: Uint32Array.from(hhStart), hhMembers: Uint32Array.from(hhMembers), empK, A: new Float64Array(G).fill(1), team: new Int32Array(N).fill(-1), cls: new Int32Array(N).fill(-1) };
}

// Destination choice: zone-level gravity (capacity x A_gu x exp(-d / decay)), then chunk within zone.
export function assignDestinations(W, P, opt = {}) {
  const decay = opt.decay ?? 16, extDecay = decay * (opt.extDecayMul ?? 1.5), cap = W.cap, C = W.C, Z = W.Z;
  const jobsA = new Float64Array(C); for (let i = 0; i < C; i++) jobsA[i] = W.gu[i] >= 0 ? cap.jobs[i] * P.A[W.gu[i]] : 0;
  const zJobs = W.zCdf(jobsA), zStu = W.zCdf(cap.stu);
  const tot = zc => { const o = new Float64Array(Z); for (let z = 0; z < Z; z++) o[z] = W.zStart[z + 1] > W.zStart[z] ? zc[W.zStart[z + 1] - 1] : 0; return o; };
  const od = (t, dec) => { const o = new Float64Array(Z * Z); for (let a = 0; a < Z; a++) { let s = 0; for (let b = 0; b < Z; b++) o[a * Z + b] = s += t[b] * Math.exp(-Math.hypot(W.zx[a] - W.zx[b], W.zz[a] - W.zz[b]) / dec); } return o; };
  const jt = tot(zJobs), st = tot(zStu), odJob = od(jt, decay), odExt = od(jt, extDecay), odSch = od(st, 5), odKid = od(st, 2);
  const inZone = (zc, z, u) => (W.zStart[z + 1] > W.zStart[z] && zc[W.zStart[z + 1] - 1] > 0 ? W.zChunks[pick(zc, u, W.zStart[z], W.zStart[z + 1])] : NO_CHUNK);
  const row = (o, hz, u) => pick(o, u, hz * Z, hz * Z + Z) - hz * Z;
  // Residents working outside Seoul leave through an edge chunk (weight residents + 1, the same corridor proxy as inbound)
  const edges = []; for (let i = 0; i < C; i++) if (W.edge[i]) edges.push(i);
  const edgeW = edges.map(i => cap.res[i] + 1), edgeOd = new Float64Array(edges.length);
  for (let i = 0; i < P.N; i++) {
    const r = rngFor(P.seed, 4, i), ro = P.role[i], hz = W.zOf[P.home[i]];
    let w = NO_CHUNK;
    if (P.outb?.[i]) { let s = 0; const hx = cap.tx[P.home[i]], hy = cap.tz[P.home[i]]; for (let k = 0; k < edges.length; k++) edgeOd[k] = s += edgeW[k] * Math.exp(-Math.hypot(cap.tx[edges[k]] - hx, cap.tz[edges[k]] - hy) / extDecay); }
    if (ro === ROLE.WORKER || ro === ROLE.NIGHT) w = inZone(zJobs, row(P.ext[i] ? odExt : odJob, hz, r()), r());
    else if (ro === ROLE.STUDENT) w = inZone(zStu, row(odSch, hz, r()), r());
    else if (ro === ROLE.CHILD) w = inZone(zStu, row(odKid, hz, r()), r());
    else if (ro === ROLE.SHOPKEEPER) { const zz = W.zRetail; w = W.zStart[hz + 1] > W.zStart[hz] && zz[W.zStart[hz + 1] - 1] > 0 ? W.zChunks[pick(zz, r(), W.zStart[hz], W.zStart[hz + 1])] : NO_CHUNK; }
    if (P.outb?.[i] && edges.length) w = edges[pick(edgeOd, r())];
    P.work[i] = w;
  }
}

// Work teams and school classes inside each destination chunk
export function formGroups(W, P, targets) {
  const ct = targets.contacts, byWork = new Map(), bySchool = new Map();
  for (let i = 0; i < P.N; i++) {
    if (P.work[i] === NO_CHUNK) continue;
    const ro = P.role[i], m = ro === ROLE.STUDENT || ro === ROLE.CHILD ? bySchool : byWork;
    const k = P.work[i] * 4 + (ro === ROLE.CHILD ? 1 : ro === ROLE.STUDENT ? (P.age[i] < 15 ? 2 : P.age[i] < 20 ? 3 : 0) : 0);
    (m.get(k) || m.set(k, []).get(k)).push(i);
  }
  const build = (m, sizeFn, tag, arr) => {
    const start = [0], mem = [], want = []; const r = rngFor(P.seed, 5, tag);
    for (const k of [...m.keys()].sort((a, b) => a - b)) {
      const list = m.get(k);
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      let p = 0; while (p < list.length) { const w = sizeFn(r), s = Math.min(list.length - p, w); want.push(w); const id = start.length - 1; for (let q = 0; q < s; q++) { arr[list[p + q]] = id; mem.push(list[p + q]); } p += s; start.push(mem.length); }
    }
    return { start: Uint32Array.from(start), mem: Uint32Array.from(mem), want: Uint16Array.from(want) };
  };
  P.teams = build(byWork, r => ct.teamSize[0] + Math.floor(r() * (ct.teamSize[1] - ct.teamSize[0] + 1)), 1, P.team);
  P.classes = build(bySchool, () => ct.classSize, 2, P.cls);
}

// Schedule adapter: the game's closed-form daySchedule needs a P-like object with zone tables
function schedView(W, P) {
  return { cap: W.cap, zOf: W.zOf, zStart: W.zStart, zChunks: W.zChunks, zRetail: W.zRetail, zLeis: W.zLeis, home: P.home, work: P.work, role: P.role, seeds: P.seeds, farW: P.farW, farV: P.farV };
}

// A resident who works outside Seoul is out of the city while at work, and during outings in the zone of the exit chunk
// (lunch and after work near the workplace). Travel to and from the edge still counts.
const awayAtWork = (W, P, i, act, chunk) => P.outb?.[i] === 1 && (act === ACT.WORK || act === ACT.OUT && W.zOf[chunk] === W.zOf[P.work[i]]);

// Location of agent at hour midpoint from a segment buffer: [chunk, act]
function locAt(W, seg, n, h, out) {
  for (let k = 0; k < n; k++) {
    const o = k * SEG;
    if (h < seg[o + 1]) {
      const act = seg[o + 2], a = seg[o + 3], b = seg[o + 4];
      let c = a;
      if (act === ACT.TRANSIT && a !== b) {
        const f = (h - seg[o]) / Math.max(1e-6, seg[o + 1] - seg[o]), cap = W.cap;
        const x = Math.round(cap.tx[a] + (cap.tx[b] - cap.tx[a]) * f), z = Math.round(cap.tz[a] + (cap.tz[b] - cap.tz[a]) * f);
        const k2 = W.idx.get(x + ',' + z); c = k2 === undefined ? (f < 0.5 ? a : b) : k2;
      }
      out[0] = c; out[1] = act; return out;
    }
  }
  out[0] = seg[(n - 1) * SEG + 4]; out[1] = ACT.HOME; return out;
}

// 3. Calibration: A_g balancing factors so weekday 14:00 presence per district matches observed
export function presenceAt(W, P, hour, weekend, day = 0, wfh = 0) {
  const pres = new Float64Array(W.G), seg = new Float32Array(SEG * MAX_SEG), out = [0, 0], SV = schedView(W, P);
  for (let i = 0; i < P.N; i++) {
    const n = schedule(SV, P, i, day, weekend, seg, wfh);
    locAt(W, seg, n, hour + 0.5, out);
    if (P.ext[i] && out[1] === ACT.HOME || awayAtWork(W, P, i, out[1], out[0])) continue;
    const g = W.gu[out[0]]; if (g >= 0) pres[g] += P.scale;
  }
  return pres;
}

function schedule(SV, P, i, day, weekend, seg, wfh) {
  // Remote work intervention: a worker on a WFH day keeps the home-centred schedule of a weekend day
  if (wfh > 0 && !weekend && (P.role[i] === ROLE.WORKER) && (h32(P.seeds[i], day, 77) / 4294967296) < wfh) return daySchedule(SV, i, day, true, seg);
  return daySchedule(SV, i, day, weekend, seg);
}

export function calibrate(W, P, inputs, opt = {}) {
  const iters = opt.iters ?? 8, damp = opt.damp ?? 0.8, obs = inputs.living.gus.map(g => inputs.living.tot[g].wd[14]), log = [];
  for (let it = 0; it <= iters; it++) {
    assignDestinations(W, P, opt);
    const sim = presenceAt(W, P, 14, false, 0, opt.wfh ?? 0);
    const err = Math.sqrt(sim.reduce((s, v, g) => s + (v - obs[g]) ** 2, 0) / W.G) / (obs.reduce((a, b) => a + b, 0) / W.G);
    log.push({ iter: it, nrmse14: +err.toFixed(5) });
    if (it === iters) break;
    for (let g = 0; g < W.G; g++) if (sim[g] > 0) P.A[g] = Math.min(1e4, Math.max(1e-4, P.A[g] * Math.pow(obs[g] / sim[g], damp)));
  }
  return log;
}

// Open addressing pair table for community encounters: key (i, j) with i < j, tracks encounter days
class PairTable {
  constructor(bits) { this.cap = 1 << bits; this.mask = this.cap - 1; this.a = new Uint32Array(this.cap).fill(0xffffffff); this.b = new Uint32Array(this.cap); this.days = new Uint8Array(this.cap); this.last = new Int16Array(this.cap).fill(-1); this.size = 0; this.dropped = 0; }
  // returns true when this is the first meeting of the pair on `day`
  touch(i, j, day) {
    if (i > j) { const t = i; i = j; j = t; }
    let s = h32(i, j) & this.mask;
    for (let probe = 0; probe < 64; probe++, s = (s + 1) & this.mask) {
      if (this.a[s] === 0xffffffff) { if (this.size > this.cap * 0.7) { this.dropped++; return true; } this.a[s] = i; this.b[s] = j; this.days[s] = 1; this.last[s] = day; this.size++; return true; }
      if (this.a[s] === i && this.b[s] === j) { if (this.last[s] === day) return false; this.last[s] = day; if (this.days[s] < 255) this.days[s]++; return true; }
    }
    this.dropped++; return true;
  }
}

// Weekend attraction: district factors B_g on the far outing destination weights so simulated weekend 14:00 presence
// matches observed (the weekend twin of calibrate; every other weekend hour stays held out).
export function calibrateWeekend(W, P, inputs, opt = {}) {
  const iters = opt.iters ?? 8, gain = opt.gain ?? 3, obs = inputs.living.gus.map(g => inputs.living.tot[g].we[14]), B = new Float64Array(W.G).fill(1), log = [];
  const away = opt.weekendAway ?? WEEKEND_AWAY;
  P.farW = new Float64Array(W.cap.n).fill(1); P.farV = (P.farV | 0) + 1;
  for (let it = 0; it <= iters; it++) {
    const sim = presenceAt(W, P, 14, true, 5).map(v => v * (1 - away));
    const err = Math.sqrt(sim.reduce((s, v, g) => s + (v - obs[g]) ** 2, 0) / W.G) / (obs.reduce((a, b) => a + b, 0) / W.G);
    log.push({ iter: it, nrmse14: +err.toFixed(5) });
    if (it === iters) break;
    for (let g = 0; g < W.G; g++) if (sim[g] > 0) B[g] = Math.min(8, Math.max(0.125, B[g] * Math.pow(obs[g] / sim[g], gain)));
    for (let c = 0; c < W.cap.n; c++) P.farW[c] = W.gu[c] >= 0 ? B[W.gu[c]] : 1;
    P.farV++;
  }
  P.B = B;
  return log;
}

// 4. Simulation -------------------------------------------------------------------------------------
// Residents away from Seoul for a whole weekend (trips, family visits). Without it the weekend living population was 2.2 to
// 4.5% too high at every hour, 03:00 included, because the resident level comes from weekdays. 0.03 is fitted to the weekend
// cells of the 13 even index districts (estimate, no published share used); the 12 held out districts improve too
// (docs/research/frontiers/findings/2026-12-20-weekend-away.md). Simplification: only district presence leaves; the agent's
// trips, time use and contacts for that weekend are still counted.
export const WEEKEND_AWAY = 0.03;
const awayWeekend = (P, i, week, share) => share > 0 && !P.ext[i] && h32(P.seeds[i], week, 91) / 4294967296 < share;
export function simulate(W, P, inputs, opt = {}) {
  const days = opt.days ?? 7, startDow = opt.startDow ?? 0, wfh = opt.wfh ?? 0, away = opt.weekendAway ?? WEEKEND_AWAY, ct = inputs.targets.contacts, N = P.N, B = AGE_BANDS.length, G = W.G, L = LAYERS.length;
  const SV = schedView(W, P), seg = new Float32Array(SEG * MAX_SEG), out = [0, 0];
  const loc = new Uint16Array(24 * N), act = new Uint8Array(24 * N);
  // accumulators
  const presence = { wd: Array.from({ length: G }, () => new Float64Array(24)), we: Array.from({ length: G }, () => new Float64Array(24)) }, dayCount = { wd: 0, we: 0 };
  const contactMat = new Float64Array(L * B * B), contactsPer = new Float32Array(N), bandCount = new Float64Array(B);
  const actHours = new Float64Array(7 * 5), roleDays = new Float64Array(7);
  const od = new Float64Array(G * G); let trips = 0, tripKm = 0; const tripHist = new Float64Array(16), depHist = new Float64Array(24), tripsPer = new Float32Array(N);
  const rgX = new Float64Array(N), rgZ = new Float64Array(N), rgXX = new Float64Array(N), rgW = new Float64Array(N);
  const famDays = new Uint8Array(P.hhMembers.length * 6), teamPairs = pairStore(P.teams), classPairs = pairStore(P.classes);
  const pairs = new PairTable(opt.pairBits ?? Math.min(26, Math.max(16, Math.ceil(Math.log2(N * 40)))));
  for (let i = 0; i < P.N0; i++) bandCount[P.band[i]]++;
  const addContact = (layer, i, j, w = 1) => { contactMat[(layer * B + P.band[i]) * B + P.band[j]] += w; contactMat[(layer * B + P.band[j]) * B + P.band[i]] += w; contactsPer[i] += w; contactsPer[j] += w; };
  for (let d = 0; d < days; d++) {
    const dow = (startDow + d) % 7, weekend = dow >= 5, dt = weekend ? 'we' : 'wd'; dayCount[dt]++;
    for (let i = 0; i < N; i++) {
      const n = schedule(SV, P, i, d, weekend, seg, wfh);
      for (let h = 0; h < 24; h++) { locAt(W, seg, n, h + 0.5, out); loc[h * N + i] = out[0]; act[h * N + i] = out[1]; }
      // mobility: trips are TRANSIT segments
      for (let k = 0; k < n; k++) {
        const o = k * SEG; if (seg[o + 2] !== ACT.TRANSIT) continue;
        const a = seg[o + 3], b = seg[o + 4], km = Math.hypot(W.cap.tx[a] - W.cap.tx[b], W.cap.tz[a] - W.cap.tz[b]) * 0.5;
        if (P.ext[i] && (W.edge[a] && a === P.home[i] || W.edge[b] && b === P.home[i])) { /* boundary leg of an inbound commuter: OD counted, distance unknown */ }
        trips++; tripKm += km; tripsPer[i]++; tripHist[Math.min(15, Math.floor(km / 2))]++; depHist[Math.min(23, Math.floor(seg[o]))]++;
        if (!weekend && W.gu[a] >= 0 && W.gu[b] >= 0) od[W.gu[a] * G + W.gu[b]] += P.scale;
      }
      // time use (resident agents)
      if (!P.ext[i]) { roleDays[P.role[i]]++; for (let k = 0; k < n; k++) { const o = k * SEG; actHours[P.role[i] * 5 + seg[o + 2]] += seg[o + 1] - seg[o]; } }
      // radius of gyration, time weighted over hourly locations (González et al. 2008)
      for (let h = 0; h < 24; h++) { const c = loc[h * N + i], x = W.cap.tx[c] * 0.5, z = W.cap.tz[c] * 0.5; rgX[i] += x; rgZ[i] += z; rgXX[i] += x * x + z * z; rgW[i]++; }
    }
    // optional observer: hourly chunk (loc) and activity (act) of every agent for this day, read only (research/seoulsim/social.mjs)
    opt.onDay?.(d, weekend, loc, act);
    // presence per district (inbound commuters count only while inside Seoul)
    const wk = Math.floor((startDow + d) / 7);
    for (let h = 0; h < 24; h++) for (let i = 0; i < N; i++) { const a = act[h * N + i]; if (P.ext[i] && a === ACT.HOME || awayAtWork(W, P, i, a, loc[h * N + i])) continue; if (weekend && awayWeekend(P, i, wk, away)) continue; const g = W.gu[loc[h * N + i]]; if (g >= 0) presence[dt][g][h] += P.scale; }
    // household layer: co-present at home while awake (07 to 23) at least one hour
    for (let hId = 0; hId + 1 < P.hhStart.length; hId++) {
      const s = P.hhStart[hId], e = P.hhStart[hId + 1];
      for (let p = s; p < e; p++) for (let q = p + 1; q < e; q++) {
        const i = P.hhMembers[p], j = P.hhMembers[q]; let met = false;
        for (let h = 7; h < 23 && !met; h++) met = act[h * N + i] === ACT.HOME && act[h * N + j] === ACT.HOME;
        if (met) { addContact(0, i, j); const slot = famSlot(P, p, q); if (slot >= 0 && famDays[slot] < 255) famDays[slot]++; }
      }
    }
    // work teams and school classes
    const rs = rngFor(P.seed, 6, d);
    groupDay(P.teams, (i, j) => act[10 * N + i] === ACT.WORK && act[10 * N + j] === ACT.WORK || act[15 * N + i] === ACT.WORK && act[15 * N + j] === ACT.WORK, 1, teamPairs, addContact, 1);
    groupDay(P.classes, (i, j) => act[10 * N + i] === ACT.SCHOOL && act[10 * N + j] === ACT.SCHOOL && rs() < ct.classDailyContactProb, 2, classPairs, addContact, 1);
    // community (OUT, same chunk) and transit (TRANSIT, same zone) encounters, density-dependent with saturation
    const rc = rngFor(P.seed, 7, d), bucket = new Map(), zoneOut = new Map();
    for (let h = 6; h < 24; h++) {
      bucket.clear(); zoneOut.clear();
      for (let i = 0; i < N; i++) {
        const a = act[h * N + i]; if (a !== ACT.OUT && a !== ACT.TRANSIT) continue;
        const c = loc[h * N + i], k = a === ACT.OUT ? c : 0x10000 + W.zOf[c];
        let arr = bucket.get(k); if (!arr) bucket.set(k, arr = []); arr.push(i);
        if (a === ACT.OUT) { let zo = zoneOut.get(W.zOf[c]); if (!zo) zoneOut.set(W.zOf[c], zo = []); zo.push(i); }
      }
      for (const [k, arr] of bucket) {
        const n = arr.length, layer = k < 0x10000 ? 3 : 4;
        // Encounter rate follows the real crowd (n agents x persons per agent). When too few agents were sampled in
        // the cell to supply partners, partners come from agents out in the same 2 km zone (same local age mix).
        const pool = n >= 2 || layer === 4 ? arr : zoneOut.get(W.zOf[k]) || arr; if (pool.length < 2) continue;
        const lam = (layer === 3 ? ct.communityRatePerHour : ct.transitRatePerHour) * Math.min(1, (n * P.scale - 1) / ct.crowdSaturation) / 2;
        for (let t = 0; t < n; t++) {
          const m = poisson(rc, lam), i = arr[t]; // each agent initiates lam/2 so the expected per-agent rate is lam
          for (let q = 0; q < m; q++) { const j = pool[Math.floor(rc() * pool.length)]; if (j === i) continue; if (pairs.touch(i, j, d)) addContact(layer, i, j); }
        }
      }
    }
  }
  return { days, dayCount, presence, contactMat, contactsPer, bandCount, actHours, roleDays, od, trips, tripKm, tripHist, depHist, tripsPer, rg: { rgX, rgZ, rgXX, rgW }, famDays, teamPairs, classPairs, pairs, wfh };
}

function famSlot(P, p, q) { const s = P.hhStart[hhOf(P, p)]; const a = p - s, b = q - s; if (a > 3 || b > 3) return -1; return p * 6 + (a * 4 + b) % 6; }
function hhOf(P, p) { return P.hh[P.hhMembers[p]]; }
function pairStore(G) { const off = new Uint32Array(G.start.length); let t = 0; for (let g = 0; g + 1 < G.start.length; g++) { off[g] = t; const s = G.start[g + 1] - G.start[g]; t += s * (s - 1) / 2; } return { off, days: new Uint8Array(t) }; }
function groupDay(G, met, layer, store, addContact) {
  for (let g = 0; g + 1 < G.start.length; g++) {
    const s = G.start[g], e = G.start[g + 1], n = e - s; let k = store.off[g];
    // Sample correction: a group realised with n sampled agents stands for a group of `want` people, so each
    // observed pair carries (want - 1) / (n - 1) contacts. Contact rates are then independent of the agent count;
    // ties (edges) still only exist between sampled agents.
    const w = n > 1 ? (G.want[g] - 1) / (n - 1) : 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++, k++) {
      const i = G.mem[s + p], j = G.mem[s + q];
      if (met(i, j)) { addContact(layer, i, j, w); if (store.days[k] < 255) store.days[k]++; }
    }
  }
}

// 5. Metrics ------------------------------------------------------------------------------------------
const r4 = v => Math.round(v * 1e4) / 1e4;
function pearson(x, y) { const n = x.length; let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += x[i]; my += y[i]; } mx /= n; my /= n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } return sxy / Math.sqrt(sxx * syy || 1); }
function quant(arr, qs) { const a = Float64Array.from(arr).sort(); return qs.map(q => a.length ? a[Math.min(a.length - 1, Math.floor(q * a.length))] : 0); }

export function buildNetwork(P, S, opt = {}) {
  const wdays = S.dayCount.wd, theta = Math.max(1, Math.ceil(wdays * (opt.tieShare ?? 0.5)));
  const ei = [], ej = [], el = [], ew = [];
  // household ties: co-present on at least one day
  for (let hId = 0; hId + 1 < P.hhStart.length; hId++) { const s = P.hhStart[hId], e = P.hhStart[hId + 1]; for (let p = s; p < e; p++) for (let q = p + 1; q < e; q++) { ei.push(P.hhMembers[p]); ej.push(P.hhMembers[q]); el.push(0); ew.push(S.days); } }
  const fromGroups = (G, store, layer, th) => { for (let g = 0; g + 1 < G.start.length; g++) { const s = G.start[g], n = G.start[g + 1] - s; let k = store.off[g]; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++, k++) if (store.days[k] >= th) { ei.push(G.mem[s + p]); ej.push(G.mem[s + q]); el.push(layer); ew.push(store.days[k]); } } };
  fromGroups(P.teams, S.teamPairs, 1, theta);
  fromGroups(P.classes, S.classPairs, 2, theta);
  const T = S.pairs; for (let s = 0; s < T.cap; s++) if (T.a[s] !== 0xffffffff && T.days[s] >= 2) { ei.push(T.a[s]); ej.push(T.b[s]); el.push(3); ew.push(T.days[s]); }
  return { i: Uint32Array.from(ei), j: Uint32Array.from(ej), layer: Uint8Array.from(el), w: Uint16Array.from(ew), theta };
}

export function networkStats(W, P, E, opt = {}) {
  const N = P.N, M = E.i.length, deg = new Uint32Array(N);
  for (let e = 0; e < M; e++) { deg[E.i[e]]++; deg[E.j[e]]++; }
  const st = new Uint32Array(N + 1); for (let v = 0; v < N; v++) st[v + 1] = st[v] + deg[v];
  const adj = new Uint32Array(2 * M), f = st.slice(0, N);
  for (let e = 0; e < M; e++) { adj[f[E.i[e]]++] = E.j[e]; adj[f[E.j[e]]++] = E.i[e]; }
  for (let v = 0; v < N; v++) adj.subarray(st[v], st[v + 1]).sort();
  const has = (u, v) => { let lo = st[u], hi = st[u + 1]; while (lo < hi) { const m = (lo + hi) >> 1; if (adj[m] < v) lo = m + 1; else hi = m; } return lo < st[u + 1] && adj[lo] === v; };
  // clustering on a deterministic node sample
  const r = rngFor(P.seed, 9), sample = opt.clusterSample ?? 3000; let cs = 0, cn = 0;
  for (let t = 0; t < sample; t++) { const v = Math.floor(r() * N), k = deg[v]; if (k < 2) continue; let tri = 0; for (let a = st[v]; a < st[v + 1]; a++) for (let b = a + 1; b < st[v + 1]; b++) if (has(adj[a], adj[b])) tri++; cs += 2 * tri / (k * (k - 1)); cn++; }
  // components (union find)
  const par = new Int32Array(N).map((_, i) => i), find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let e = 0; e < M; e++) { const a = find(E.i[e]), b = find(E.j[e]); if (a !== b) par[a] = b; }
  const comp = new Map(); for (let v = 0; v < N; v++) { const c = find(v); comp.set(c, (comp.get(c) || 0) + 1); }
  let giant = 0; for (const s of comp.values()) giant = Math.max(giant, s);
  // assortativity by age (Newman 2003, scalar) and same-district share by layer
  const ax = [], ay = []; const sameGu = new Float64Array(4), byLayer = new Float64Array(4);
  for (let e = 0; e < M; e++) { const a = E.i[e], b = E.j[e]; ax.push(P.age[a], P.age[b]); ay.push(P.age[b], P.age[a]); byLayer[E.layer[e]]++; if (!P.ext[a] && !P.ext[b] && W.gu[P.home[a]] === W.gu[P.home[b]]) sameGu[E.layer[e]]++; }
  const degHist = new Float64Array(41); for (let v = 0; v < N; v++) degHist[Math.min(40, deg[v])]++;
  return {
    nodes: N, edges: M, tieThresholdDays: E.theta, meanDegree: r4(2 * M / N), degreeQuantiles: Object.fromEntries([0.1, 0.5, 0.9, 0.99].map((q, k) => ['p' + q * 100, quant(deg, [q])[0]])),
    degreeHistogram: Array.from(degHist), clustering: r4(cn ? cs / cn : 0), clusteringSample: cn, components: comp.size, giantComponentShare: r4(giant / N),
    ageAssortativity: r4(pearson(ax, ay)), edgesByLayer: Object.fromEntries(['household', 'work', 'school', 'community'].map((k, l) => [k, byLayer[l]])),
    sameDistrictShareByLayer: Object.fromEntries(['household', 'work', 'school', 'community'].map((k, l) => [k, byLayer[l] ? r4(sameGu[l] / byLayer[l]) : null])),
  };
}

export function metrics(W, P, S, inputs, E) {
  const lp = inputs.living, G = W.G, B = AGE_BANDS.length;
  // presence vs living population
  const rows = [], cal = { s: [], o: [] }, hold = { s: [], o: [] }, hourCpc = [];
  for (const dt of ['wd', 'we']) {
    const nd = S.dayCount[dt]; if (!nd) continue;
    for (let h = 0; h < 24; h++) {
      let mn = 0, sm = 0, so = 0;
      for (let g = 0; g < G; g++) {
        const sim = S.presence[dt][g][h] / nd, obs = lp.tot[lp.gus[g]][dt][h];
        rows.push({ gu: lp.gus[g], name: W.guName[g], day: dt, hour: h, sim: Math.round(sim), obs });
        { const c = h === 14 && (dt === 'wd' || !!P.B) ? cal : hold; c.s.push(sim); c.o.push(obs); }
        mn += Math.min(sim, obs); sm += sim; so += obs;
      }
      hourCpc.push({ day: dt, hour: h, cpc: r4(2 * mn / (sm + so)) });
    }
  }
  const fit = ({ s, o }) => { if (!s.length) return null; const mo = o.reduce((a, b) => a + b, 0) / o.length; const rmse = Math.sqrt(s.reduce((a, v, k) => a + (v - o[k]) ** 2, 0) / s.length); const pr = pearson(s, o); return { cells: s.length, pearson: r4(pr), r2: r4(pr * pr), nrmse: r4(rmse / mo) }; };
  // day/night ratio per district (14:00 / 03:00 weekday), observed vs simulated
  const ratio = { sim: [], obs: [] };
  if (S.dayCount.wd) for (let g = 0; g < G; g++) { ratio.sim.push(S.presence.wd[g][14] / Math.max(1, S.presence.wd[g][3])); ratio.obs.push(lp.tot[lp.gus[g]].wd[14] / lp.tot[lp.gus[g]].wd[3]); }
  // hourly shape (each district's 24 h curve normalised by its own mean): correlation of shapes, held out from level calibration
  const shapeR = [], shapeBy = { wd: [], we: [] };
  for (const dt of ['wd', 'we']) { if (!S.dayCount[dt]) continue; for (let g = 0; g < G; g++) { const s = Array.from(S.presence[dt][g]), o = lp.tot[lp.gus[g]][dt], v = pearson(s, o); shapeR.push(v); shapeBy[dt].push(v); } }
  // change relative to 03:00 in held out cells: tests the daily dynamics, not the resident level that is an input
  const dl = { s: [], o: [] };
  for (const dt of ['wd', 'we']) { const nd = S.dayCount[dt]; if (!nd) continue; for (let g = 0; g < G; g++) for (let h = 0; h < 24; h++) { if (h === 3 || (h === 14 && (dt === 'wd' || !!P.B))) continue; dl.s.push((S.presence[dt][g][h] - S.presence[dt][g][3]) / nd); dl.o.push(lp.tot[lp.gus[g]][dt][h] - lp.tot[lp.gus[g]][dt][3]); } }
  // contacts
  const days = S.days, mat = {};
  LAYERS.forEach((ly, l) => { mat[ly] = []; for (let a = 0; a < B; a++) { const row = []; for (let b = 0; b < B; b++) row.push(r4(S.contactMat[(l * B + a) * B + b] / Math.max(1, S.bandCount[a] * days))); mat[ly].push(row); } });
  const perDay = Array.from(S.contactsPer.subarray(0, P.N0), v => v / days);
  const layerMean = Object.fromEntries(LAYERS.map((ly, l) => { let s = 0; for (let k = 0; k < B * B; k++) s += S.contactMat[l * B * B + k]; return [ly, r4(s / (P.N0 * days))]; }));
  // time use per role
  const timeUse = {};
  ROLE_NAMES.forEach((rn, ro) => { const nd = S.roleDays[ro]; if (!nd) return; timeUse[rn] = { personDays: nd, hours: Object.fromEntries(['home', 'work', 'transit', 'out', 'school'].map((k, a) => [k, r4(S.actHours[ro * 5 + a] / nd)])) }; });
  // mobility
  const rg = []; for (let i = 0; i < P.N; i++) { if (P.ext[i]) continue; const w = S.rg.rgW[i]; const mx = S.rg.rgX[i] / w, mz = S.rg.rgZ[i] / w; rg.push(Math.sqrt(Math.max(0, S.rg.rgXX[i] / w - mx * mx - mz * mz))); }
  const odM = []; for (let a = 0; a < G; a++) odM.push(Array.from(S.od.subarray(a * G, a * G + G), v => Math.round(v / Math.max(1, S.dayCount.wd))));
  const roleCount = Object.fromEntries(ROLE_NAMES.map((rn, ro) => [rn, 0])); for (let i = 0; i < P.N0; i++) roleCount[ROLE_NAMES[P.role[i]]]++;
  const hhSizes = new Float64Array(7); for (let hId = 0; hId + 1 < P.hhStart.length; hId++) hhSizes[Math.min(6, P.hhStart[hId + 1] - P.hhStart[hId])]++;
  const hhT = inputs.targets.households.counts, hhTotT = hhT.reduce((a, b) => a + b, 0), hhTot = hhSizes.reduce((a, b) => a + b, 0);
  return {
    population: {
      residentAgents: P.N0, inboundCommuterAgents: P.nExt, personsPerAgent: r4(P.scale), roles: roleCount, employmentLevelFactor: r4(P.empK),
      householdSizeShare: { simulated: Array.from(hhSizes.subarray(1), v => r4(v / hhTot)), census2025: hhT.map(v => r4(v / hhTotT)) }, meanHouseholdSize: r4(P.N0 / hhTot),
    },
    presence: { calibration: fit(cal), holdout: fit(hold), dayNightRatioPearson: ratio.sim.length ? r4(pearson(ratio.sim, ratio.obs)) : null, hourlyShapePearsonMedian: shapeR.length ? r4(quant(shapeR, [0.5])[0]) : null, deltaPearson: dl.s.length ? r4(pearson(dl.s, dl.o)) : null, hourlyShapeMedianWeekday: shapeBy.wd.length ? r4(quant(shapeBy.wd, [0.5])[0]) : null, hourlyShapeMedianWeekend: shapeBy.we.length ? r4(quant(shapeBy.we, [0.5])[0]) : null, hourlyCpc: hourCpc },
    mobility: {
      tripsPerPersonDay: r4(S.trips / (P.N * days)), meanTripKm: r4(S.tripKm / Math.max(1, S.trips)), tripKmHistogram2km: Array.from(S.tripHist), departureHourHistogram: Array.from(S.depHist),
      radiusOfGyrationKm: Object.fromEntries([0.1, 0.5, 0.9].map(q => ['p' + q * 100, r4(quant(rg, [q])[0])])), weekdayOdPersons: odM,
    },
    timeUse,
    contacts: { meanPerPersonDay: r4(perDay.reduce((a, b) => a + b, 0) / perDay.length), quantiles: Object.fromEntries([0.1, 0.5, 0.9].map(q => ['p' + q * 100, r4(quant(perDay, [q])[0])])), meanByLayer: layerMean, matrixByLayer: mat, pairTable: { entries: S.pairs.size, capacity: S.pairs.cap, dropped: S.pairs.dropped } },
    _rows: rows,
  };
}

// One full run ------------------------------------------------------------------------------------
export function run(opt = {}, inputs = loadInputs()) {
  const t0 = Date.now(), W = world(inputs), P = synthesize(W, inputs, opt), timing = {};
  timing.synthesizeMs = Date.now() - t0;
  let calLog = [], calLogWe = [];
  if (opt.calibrate !== false) calLog = calibrate(W, P, inputs, opt); else assignDestinations(W, P, opt);
  if (opt.calibrate !== false && opt.calibrateWeekend !== false) calLogWe = calibrateWeekend(W, P, inputs, opt.weekendCal);
  timing.calibrateMs = Date.now() - t0 - timing.synthesizeMs;
  formGroups(W, P, inputs.targets);
  const t1 = Date.now(), S = simulate(W, P, inputs, opt); timing.simulateMs = Date.now() - t1;
  const E = buildNetwork(P, S, opt), net = networkStats(W, P, E, opt), M = metrics(W, P, S, inputs, E);
  timing.totalMs = Date.now() - t0;
  return { W, P, S, E, M: { ...M, network: net, calibration: { log: calLog, attraction: Object.fromEntries(W.guName.map((n, g) => [n, r4(P.A[g])])), weekendLog: calLogWe, weekendAttraction: P.B ? Object.fromEntries(W.guName.map((n, g) => [n, r4(P.B[g])])) : null } }, timing };
}
