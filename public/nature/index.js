// River, stream, park and hill details of Seoul, built near the player from small site lists. One module per kind, all drawn by the shared
//   mesh of kit.js (one draw call, one shadow draw, at most 10,000 triangles); silver-field.js adds one of its own at Haneul Park, rock-domes.js one for the granite domes on the skyline, hongje-falls.js one for the waterfall of Hongjecheon, jamsil-weir.js one for the weir under Jamsil Bridge, hwaseong-balloon.js one for the tethered balloon of Suwon, wind-farms.js one or two near wind turbines (none in Seoul), sea-lights.js one for the beams of the great lighthouses at night, solar-parks.js one near a solar park, farmland.js one or two among the fields of the mainland, sea-farms.js one off the coast, public/industry/index.js two near a shipyard, refinery or steel works outside Seoul, squid-boats.js one or two off the east coast at night, jeju.js up to four on Jeju, fetched there. sea.js draws nothing: it maps the coast for the ground shader. Out of the main bundle, loaded by props-ext/sign-extras.js.
// A module exports: id, R (metres from which a site is drawn), FINE (small parts, metres), load(env) -> data (optional, once),
//   sites(data, x, z, R, env) -> [{ k, x, z, r }] near (x, z), always the same for the same place (k: short stable text, r: radius of the site)
//   follows (optional): sites whose k starts with this text stand on something that can change or go. One that is no longer listed is taken away.
//   build(site, env, out) generator: out.far and out.near are sculpt() of kit.js (near parts are drawn within FINE), out.solid(x, z, r, top) blocks walkers.
//   out.text(str, x, z, nx, nz, half width, y foot, height, [r, g, b]) letters on a face that looks along (nx, nz), the shared Korean sign glyphs
//   Pass 'near' after the colour for lettering on a face built in out.near (shared pool only).
//   out.path(x, z, y, yaw, [[t, h], ...], half width, rail) a walkable strip along local +x (t metres on, top h above y), rail: height of side rails or 0
//   OWN (optional): the sites go into a mesh of their own (one draw call more near them), at full range on every setting
//   FROM (optional): its sites are left out within so many metres, where another module draws the same place in full
//   SHADED (optional): that mesh casts no shadow for these sites, their shade is drawn into them
//   out.crown(pool, x, y, z, height, width, yaw, lean x, lean z) a tree of the streamer's own pools ('pine', 'zelk', 'gink'; no draw call), taken away with the site.
//   Only yield between small steps: work is cut at 2 ms a frame. Nothing is built before the ground and roads round the site are loaded.
// env: { THREE, H(x, z) ground height, cover(x, z) land cover (3 = water), free(x, z, r) no building, road, water or solid prop within r,
//   road(x, z, r) nearest way within r or null, bare (no leaves now), winter, xz(lat, lon), json(file in public/data), low }
import { onSkiRun } from '../lib/ski-ground.js';
import { createSilver } from './silver-field.js';
import { createDomes, MAISAN, SANBANG, HALLA, ULSAN } from './rock-domes.js';
import { createFalls } from './hongje-falls.js';
import { createWeir } from './jamsil-weir.js';
import { createSingok } from './singok-weir.js';
import { createLakeWoods } from './lake-woods.js';
import { createParkWoods } from './park-woods.js';
import { createSea } from './sea.js';
import { createBalloon } from './hwaseong-balloon.js';
import { createWindFarms } from './wind-farms.js';
import { createSeaLights } from './sea-lights.js';
import { createFarmland } from './farmland.js';
import { createFlatWalk } from './flat-walk.js';
import { createMudPrints } from './mud-prints.js';
import { createMudLife } from './mud-life.js';
import { createLakeIce } from './lake-ice.js';
import { createNear } from './near.js';
import { yardWithin } from './drying-racks.js';
import { FALLS } from './falls-list.js';
import { createDigPits } from './dig-pits.js';import { createWinterBirds } from './winter-birds.js';
import { createSeaFarms } from './sea-farms.js';
import { createSquidBoats } from './squid-boats.js';
import { createSolarParks } from './solar-parks.js';
import { createIndustry } from '../industry/index.js';
import { appendSite, naturePool, recordText, sculpt, CAP, LOW, WORN } from './kit.js';
import { bareAt } from '../lib/tree-season.js';
import { wearProp } from '../app-ext/prop-wear.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { TOPS, WAYS, createMountains } from '../mountains/index.js';
import { plantCrowns } from '../heritage-kr/trees/crowns.js';

const LIST = [
  () => import('./han-park.js'), () => import('./han-bridge.js'), () => import('./stream-stones.js'), () => import('./stream-banks.js'), () => import('./water-birds.js'),
  () => import('./hill-trails.js'), () => import('./hill-tops.js'), () => import('./big-parks.js'), () => import('./play-parks.js'), () => import('./tree-details.js'), () => import('./river-floats.js'), () => import('./marina-boats.js'), () => import('./hwaseong-fort.js'), () => import('./jeju-sites.js'), () => import('./mudeung-columns.js'), () => import('./mountain-courses.js'), () => Promise.resolve(TOPS), () => Promise.resolve(WAYS),
  () => import('./banpo.js'), () => import('./mulbit.js'), () => import('./sixtythree.js'), () => import('./hyundai-seoul.js'), () => import('./seonyudo.js'), () => import('./ttukseom.js'), () => import('./seoulsup.js'), () => import('./seoulsup-far.js'), () => import('./seouldal.js'),
  () => import('./insecthouse.js'), () => import('./windhill.js'), () => import('./jamsu.js'),
  () => import('../heritage-kr/index.js'), () => import('../heritage-kr/trees/index.js'),
];
/** Built sites of this prefix that have been off the list for more than 5 looks (3 s): a tile that is read again is missing for a moment */
export function left(built, listed, prefix) {
  const out = []; for (const [k, b] of built) if (k.startsWith(prefix)) { b.gone = listed.has(k) ? 0 : (b.gone || 0) + 1; if (b.gone > 5) out.push(k); }
  return out;
}
/** Solids of a walkable strip, in runs of 4 steps: the collider keeps things clear of a whole solid's circle, so a long one would claim the banks */
export function strip(P, hw, rail) {
  const out = [], q = (x0, x1, a, b, low, up, o) => ({ low, top: Math.max(a[1], b[1]) + up, rise: [a[0], a[1] + up, b[0], b[1] + up], pts: [[x0, a[0] - .03], [x1, a[0] - .03], [x1, b[0] + .03], [x0, b[0] + .03]], ...o });
  for (let i = 0; i + 1 < P.length; i += 4) {
    const seg = P.slice(i, i + 5), t = (seg[0][0] + seg.at(-1)[0]) / 2, parts = [];
    for (let j = 0; j + 1 < seg.length; j++) { const a = [seg[j][0] - t, seg[j][1]], b = [seg[j + 1][0] - t, seg[j + 1][1]]; parts.push(q(-hw, hw, a, b, Math.min(a[1], b[1]) - .6, 0)); if (rail) for (const e of [-1, 1]) parts.push(q(e * hw - .04, e * hw + .04, a, b, Math.min(a[1], b[1]) - .2, rail, { in: true, see: true, guard: .5 })); }
    out.push({ t, parts });
  }
  return out;
}
// The player must stay near a ready site for three successive scans.
// Keep only observations from this scan and the preceding one. Crossing
// many villages in flight must not accumulate keys for every place passed.
export function siteReadiness() {
  let current = new Map(), prior = new Map();
  return {
    begin() {
      const reuse = prior;
      prior = current;
      current = reuse;
      current.clear();
    },
    observed(key) {
      if (current.has(key)) return false;
      const count = (prior.get(key) || 0) + 1;
      current.set(key, count);
      // Allow another attempt on later scans when start did not retain a job.
      return count >= 3;
    },
    get size() { return current.size + prior.size; }
  };
}

// Seasonal sites keep their key so linked details still identify the same
// support. A queued generator may hold the same mutable site object as the
// next scan, so compare the version captured when that generator was made.
export function needsBuild(k, s, built, jobs, ready, wait) {
  const current = built.get(k);
  if (current && !current.pending && current.version === s.version) return false;
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    if (job.k !== k) continue;
    if (job.version === s.version) return false;
    // No geometry or colliders have been published for this job yet.
    jobs.splice(i, 1);
    if (!current) return ready(s);
    current.pending = false;
    if (current.version === s.version) return false;
    break;
  }
  if (!ready(s)) return false;
  if (!current) return wait.observed(k);
  current.pending = true;
  return true;
}


// A dense village can enqueue many yards in the same scan. Only the front
// job needs the two sculptors and generator, even while it yields over frames.
export function siteJob(m, s, k) {
  return { k, s, m, version: s.version, out: null, gen: null };
}

export function beginSite(job, env) {
  if (job.out) return;
  const out = { far: sculpt(), near: sculpt(), coll: [], ways: [], words: [], crowns: [], crown(...a) { out.crowns.push(a); }, path(x, z, y, yaw, P, hw, rail = 0) { const fx = Math.cos(yaw), fz = -Math.sin(yaw); for (const { t, parts } of strip(P, hw, rail)) out.ways.push([parts, x + fx * t, y, z + fz * t, fx, fz]); }, text(...a) { recordText(out, a); }, solid(x, z, r, top) { out.coll.push({ pts: new Float32Array([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r]), x0: x - r, z0: z - r, x1: x + r, z1: z + r, top }); } };
  job.out = out;
  job.gen = job.m.build(job.s, env, out);
}

// Only publish interactions when the whole site has finished building.
// Mountain markers and shelter benches have separate, local readers.
export function publishSite(env, key, out) {
  if (out?.binSlots) {
    const bins = env.nature.bins ||= new Map();
    if (!bins.size) {
      // The mobile mesh budget can omit even a built site. Match the
      // exact shape, as a replacement can have the same site key.
      env.showBins = (built, drawn) => {
        for (const [id, slots] of bins) {
          const detail = built.get(id)?.near;
          const hidden = !detail || drawn.get(id + '+') !== detail;
          for (const slot of slots) slot.hidden = hidden;
        }
      };
      env.shown.add(env.showBins);
    }
    bins.set(key, out.binSlots);
  }
  if (out?.marker) (env.markers ||= new Map()).set(key, out.marker);
  if (out?.bench) (env.townBenches ||= new Map()).set(key, out.bench);
}

export function unpublishSite(env, key) {
  const bins = env.nature?.bins;
  const slots = bins?.get(key);
  if (slots) {
    for (const slot of slots) slot.hidden = true;
    bins.delete(key);
    if (!bins.size) {
      env.shown.delete(env.showBins);
      env.showBins = env.nature.bins = null;
    }
  }
  env.markers?.delete(key);
  env.townBenches?.delete(key);
}

// Use the same retention distance as finished sites. Preserve FIFO order
// and keep a site until its last edge is outside the band.
export function trimJobs(jobs, x, z) {
  let kept = 0;
  for (const job of jobs) {
    const dx = job.s.x - x, dz = job.s.z - z;
    const limit = job.m.R + 160 + (job.s.r || 0);
    if (dx * dx + dz * dz > limit * limit) continue;
    jobs[kept++] = job;
  }
  jobs.length = kept;
}

export function createNature({ THREE, atlas, line, hanDecks }, scene) {
  const G = () => globalThis.__game, mods = [], built = new Map(), wait = siteReadiness(), jobs = [], pool = naturePool(THREE, scene, m => wearProp(m, { foot: false, amount: .6, where: WORN }), atlas);
  let own = null; // a second mesh of the same kind, made only near sites of a module that exports OWN: large things seen from afar, which the trees round them would push out
  let dead = 0, raf = 0, lx = 1e9, lz = 1e9, ver = 0, seen = -1, glow = null;
  const stats = scene.userData.nature = { built, sites: 0, tris: 0, maxMs: 0, failed: [] };
  const low = () => { const g = G(); return !!g?.mobile?.lowSpecActive || g?.env?.quality === 'low'; };
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
  const at = { x: 0, z: 0 };
  const visit = new AbortController();
  const env = {
    signal: visit.signal, nature: stats, hanDecks,
    THREE, H: (x, z) => G().heightAt(x, z), cover: (x, z) => G().coverAt(x, z),
    xz(lat, lon) { const o = G().manifest.origin; return [(lon - o.lon) * o.kx, -(lat - o.lat) * o.kz]; },
    json: (f, signal) => fetch(new URL('data/' + f, document.baseURI), { signal }).then(r => r.json()),
    unzip: (f, signal) => fetch(new URL('data/' + f, document.baseURI), { signal }).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); }), // a deflated file, as an ArrayBuffer
    // Optional batched surveys read only road lists already in the near cache.
    get roadWaysAround() { return G()?.streamer?.roadWaysAround; },
    // nearest way whose edge lies within r: { way, d } (d: metres from its edge, below 0 on it). way: { pts [[x, z], ...], w, c, bridge }
    road(x, z, r) { let best = null, bd = r; for (const w of G().streamer.roadWaysAround(x, z, r + 20)) for (let i = 0; i + 1 < w.pts.length; i++) { const a = w.pts[i], b = w.pts[i + 1], d = segD(x, z, a[0], a[1], b[0], b[1]) - w.w / 2; if (d < bd) { bd = d; best = w; } } return best && { way: best, d: bd }; },
    free(x, z, r) { const g = G(), c = g.streamer.collider; if (g.coverAt(x, z) === 3 || c.kindAt(x, z) || onSkiRun(g.streamer.treeClear, x, z)) return false; at.x = x; at.z = z; return !c.hits(at, r + .1) && !env.road(x, z, r); },
    shown: new Set(), // of (built, drawn) => {}: called when the shared mesh has changed, before the next frame. See public/grounds/motion
    get bare() { return bareAt(); }, get winter() { const m = new Date(Date.now() + 324e5).getUTCMonth(); return m > 10 || m < 2; }, get low() { return low(); }, swap: true, // a site may come in two versions: `was` names the one it replaces
  };
  const silver = createSilver(env, scene), domes = createDomes(env, scene), maisan = createDomes(env, scene, MAISAN), sanbang = createDomes(env, scene, SANBANG), halla = createDomes(env, scene, HALLA), ulsan = createDomes(env, scene, ULSAN), falls = createFalls(env, scene), weir = createWeir(env, scene), singok = createSingok(env, scene), woods = createLakeWoods(env, scene), hillWoods = createParkWoods(env, scene), sea = createSea(env), balloon = createBalloon(env, scene), farms = createWindFarms(env, scene), lights = createSeaLights(env, scene), sun = createSolarParks(env, scene), farmland = createFarmland(env, scene), seaFarms = createSeaFarms(env, scene, sea), squid = createSquidBoats(env, scene), flatWalk = createFlatWalk(sea, createMudPrints(env, scene), createDigPits(env, scene)), mudLife = createMudLife(env, scene, sea, flatWalk.at), winterBirds = createWinterBirds(env, scene), lakeIce = createLakeIce(env, sea);
  const peaks = createMountains(env, scene);
  const plants = createIndustry(env, scene);
  const jeju = createNear(() => import('./jeju.js'), m => m.createJeju(env, scene));
  // only while their place is in sight: boats on the sea farms, people on the ice
  const boats = createNear(() => import('./work-boats.js'), m => m.createWorkBoats(env, scene, seaFarms));
  const icemen = createNear(() => import('./ice-fishing.js'), m => m.createIceFishing(env, scene, lakeIce));
  // the drying yards: solid fish, leaves and fruit round the player, and the people at work
  const hanging = createNear(() => import('./hanging.js'), m => m.createHanging(env, scene));
  const crew = createNear(() => import('./yard-crew.js'), m => m.createYardCrew(env, scene));
  // waterfalls of the mainland: rock, water, ice, climbers
  const waterfalls = createNear(() => import('./mainland-falls.js'), m => m.createMainlandFalls(env, scene));
  const cliffs = FALLS.map(f => env.xz(...f.lip));
  let country = false; // villages, farmyards, canals, hills, harbours and roadsides outside Seoul, public/countryside: more modules for the shared mesh
  let retryCountry;
  function nearby(P, light) {
    boats.tick(seaFarms.here, P.x, P.z, light, pool.U.uNatGlow.value);
    icemen.tick(lakeIce.stats.on && lakeIce.stats.most >= 13, P.x, P.z, light);
    const yard = yardWithin(scene.userData.farms?.blocks, P.x, P.z);
    hanging.tick(yard < 30, P.x, P.z, light);
    crew.tick(yard < 260, P.x, P.z, light);
    waterfalls.tick(cliffs.some(([x, z]) => Math.hypot(x - P.x, z - P.z) < 1500), P.x, P.z, light);
    stats.waterfalls = waterfalls.stats;
    stats.workBoats = boats.stats; stats.iceFishing = icemen.stats; stats.hanging = hanging.stats; stats.yardCrew = crew.stats;
  }
  for (const f of LIST) f().then(async m => {
    if (dead) return;
    const data = await m.load?.(env);
    if (!dead) mods.push({ m, data });
  }).catch(e => { if (!dead) stats.failed.push(String(e)); });
  function drop(k) { release(k); built.delete(k); }
  // solids and trees go before a site is built anew, its shape stays in sight until the new one is there
  function release(k) { const b = built.get(k), ex = G()?.streamer?.collider?.extra; unpublishSite(env, k); if (ex && b.coll.length) { const s = new Set(b.coll); let n = 0; for (let i = 0; i < ex.length; i++) if (!s.has(ex[i])) ex[n++] = ex[i]; ex.length = n; } for (const o of b.ways) solidsOf()?.remove(o); for (const free of b.trees) free(); b.coll = b.ways = b.trees = []; ver++; }
  // letters become quads of the shared mesh, in the layout of sculpt().done() plus the place in the glyph sheet
  function letters(W, ax, az) {
    const Pp = [], Uu = [], Ii = [], C = [], F = [], uv = [0, 0, 0, 0];
    for (const [t, x, z, nx, nz, hw, y, h, col = [.1, .1, .1]] of W) { line(atlas, uv, Pp, Uu, Ii, t, x, z, nx, nz, hw, y, h); while (C.length < Pp.length / 3) { C.push(col.map(v => Math.round(Math.min(1, v) ** 2.2 * 255))); F.push([nx * 127, 0, nz * 127]); } }
    const n = Ii.length, o = { n, ax, az, p: new Float32Array(n * 3), v: new Int8Array(n * 4), c: new Uint8Array(n * 4), k: new Uint8Array(n * 4), u: new Uint16Array(n * 2) };
    Ii.forEach((v, i) => { for (let j = 0; j < 3; j++) { o.p[i * 3 + j] = Pp[v * 3 + j] - (j === 0 ? ax : j === 2 ? az : 0); o.v[i * 4 + j] = F[v][j]; o.c[i * 4 + j] = C[v][j]; } o.c[i * 4 + 3] = 255; o.k[i * 4 + 2] = 255; o.u[i * 2] = Uu[v * 2] * 65535; o.u[i * 2 + 1] = Uu[v * 2 + 1] * 65535; });
    return o;
  }
  const pump = () => {
    raf = 0; const t0 = performance.now(), j = jobs[0]; if (!j || dead) return;
    // Leave queued sites visible until their own build slice. Release
    // the old solids before the first placement check to avoid self-hits.
    if (built.has(j.k) && !j.out) release(j.k);
    let r;
    try {
      beginSite(j, env);
      do r = j.gen?.next?.() || { done: true }; while (!r.done && performance.now() - t0 < 2);
    } catch (e) {
      stats.failed.push(j.k + ' ' + e);
      j.out = null;
      r = { done: true };
    }
    if (r.done) {
      jobs.shift(); const o = j.out, ax = Math.round(j.s.x), az = Math.round(j.s.z);
      const reg = o?.ways.length ? solidsOf() : null, ways = reg ? o.ways.map(([parts, ...at]) => { const b = reg.add(parts); reg.move(b, ...at); return b; }) : [];
      const near = o ? o.near.done(ax, az) : { n: 0 };
      const words = atlas && o?.words.length ? letters(o.words, ax, az) : null;
      if (atlas && near.n && o?.nearWords?.length) near.words = letters(o.nearWords, ax, az);
      if (words || near.words) atlas.flush();
      built.set(j.k, { ways, version: j.version, requires: o?.requires, given: o?.given, trees: o?.crowns.length ? plantCrowns(G().streamer, o.crowns) : [], x: j.s.x, z: j.s.z, r: j.s.r || 0, R: j.m.R, F: j.m.FINE || 70, own: j.m.OWN, shaded: j.m.SHADED, far: o ? o.far.done(ax, az) : { n: 0 }, near, coll: o ? o.coll : [], words });
      publishSite(env, j.k, o);
      if (j.m.FROM) built.get(j.k).from = j.m.FROM;
      if (o?.coll.length) G().streamer.collider.extra.push(...o.coll); ver++;
    }
    const ms = performance.now() - t0; if (ms > stats.maxMs) { stats.maxMs = ms; stats.slowest = j.k; } // the longest slice and whose it was
    if (jobs.length) raf = requestAnimationFrame(pump);
  };
  const ready = s => { const st = G().streamer, f = Math.floor, r = (s.r || 0) + 20; for (let tx = f((s.x - r) / 500); tx <= f((s.x + r) / 500); tx++) for (let tz = f((s.z - r) / 500); tz <= f((s.z + r) / 500); tz++) if (st.roadsOfChunk(tx, tz, true) === null) return false; return st.collider.warmAt?.(s.x, s.z, 3) !== false; };
  const tick = setInterval(() => {
    const g = G(), P = g?.st?.pos; if (dead || !P || !g.streamer?.collider?.kindAt || !g.streamer.roadsOfChunk || !g.manifest?.origin) return;
    sea.tick(P.x, P.z);
    if (!country && Math.hypot(P.x, P.z) > 13000) {
      country = true;
      import('../countryside/index.js').then(c =>
        c.loadCountry(env, t => { if (!dead) mods.push(t); }, e => stats.failed.push(String(e)), visit.signal, farmland),
      () => { country = false; }).then(retry => { if (!dead) retryCountry = retry; });
    } else if (retryCountry) {
      retryCountry(P.x, P.z);
    }
    if (jobs.length) trimJobs(jobs, P.x, P.z);
    wait.begin();
    for (const { m, data } of mods) { const listed = m.follows && new Set(); for (const s of m.sites(data, P.x, P.z, m.R + 40, env)) {
      const k = m.id + ':' + s.k; listed?.add(k);
      if (s.was && built.has(k) && built.has(m.id + ':' + s.was)) drop(m.id + ':' + s.was);
      if (needsBuild(k, s, built, jobs, ready, wait)) jobs.push(siteJob(m, s, k));
    }
    if (listed) for (const k of left(built, listed, m.id + ':' + m.follows)) drop(k); }
    peaks.tick(P.x, P.z);
    silver.tick(P.x, P.z, ready, g.streamer.mats?.road?.emissive); domes.tick(P.x, P.z, g.streamer.mats?.road?.emissive); maisan.tick(P.x, P.z, g.streamer.mats?.road?.emissive); sanbang.tick(P.x, P.z, g.streamer.mats?.road?.emissive); halla.tick(P.x, P.z, g.streamer.mats?.road?.emissive); ulsan.tick(P.x, P.z, g.streamer.mats?.road?.emissive); falls.tick(P.x, P.z, ready, g.streamer.mats?.road?.emissive); winterBirds.tick(P.x, P.z, g.streamer.mats?.road?.emissive, pool.U.uNatGlow.value); weir.tick(P.x, P.z, g.streamer.mats?.road?.emissive); singok.tick(P.x, P.z, g.streamer.mats?.road?.emissive); woods.tick(P.x, P.z); hillWoods.tick(P.x, P.z); stats.woods = woods.up; stats.hillWoods = hillWoods.up; balloon.tick(P.x, P.z, ready, g.streamer.mats?.road?.emissive, pool.U.uNatGlow.value); farms.tick(P.x, P.z, g.streamer.mats?.road?.emissive, pool.U.uNatGlow.value); lights.tick(P.x, P.z, pool.U.uNatGlow.value); sun.tick(P.x, P.z, ready, g.streamer.mats?.road?.emissive); farmland.tick(P.x, P.z, ready, g.streamer.mats?.road?.emissive, pool.U.uNatGlow.value); seaFarms.tick(P.x, P.z, g.streamer.mats?.road?.emissive, pool.U.uNatGlow.value); squid.tick(P.x, P.z); nearby(P, g.streamer.mats?.road?.emissive); flatWalk.tick(); mudLife.tick(P.x, P.z, flatWalk.stats.on && g.st.mode === 'walk', g.streamer.mats?.road?.emissive, pool.U.uNatGlow.value); lakeIce.tick(P.x, P.z);
    jeju.tick(P.z > 43e4, P.x, P.z, ready, g.streamer.mats?.road?.emissive);
    plants.tick(P.x, P.z, ready, g.streamer.mats?.road?.emissive, pool.U.uNatGlow.value);
    const D = b => Math.hypot(b.x - P.x, b.z - P.z) - b.r;
    for (const [k, b] of built) if (D(b) > b.R + 160) drop(k);
    if (jobs.length) raf ||= requestAnimationFrame(pump);
    pool.U.uNatFill.value.copy(g.streamer.mats?.road?.emissive || pool.U.uNatFill.value.set(0));
    glow ||= scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null; if (glow) pool.U.uNatGlow.value = glow.value; if (own) own.U.uNatGlow.value = pool.U.uNatGlow.value;
    if (ver === seen && Math.hypot(P.x - lx, P.z - lz) < 8) return;
    lx = P.x; lz = P.z; seen = ver;
    const L = low(), parts = [], big = [];
    for (const [id, b] of built) appendSite(parts, big, id, b, D(b), L);
    stats.tris = pool.show(parts.sort((a, b) => a.d - b.d), L ? LOW : CAP) / 3; stats.sites = built.size; for (const look of env.shown) look(built, pool.drawn);
    if (big.length && !own) { own = naturePool(THREE, scene, m => wearProp(m, { foot: false, amount: .6, where: WORN }), null, 'nature-large'); own.U.uNatFill.value = pool.U.uNatFill.value; }
    if (own) { own.mesh.castShadow = big.some(q => !built.get(q.id.replace(/\+$/, ''))?.shaded); stats.large = own.show(big.sort((a, b) => a.d - b.d)) / 3; if (!big.length) { own.dispose(); own = null; } }
  }, 500);
  stats.peaks = peaks;
  stats.industry = plants.stats;
  stats.sea = sea.stats; stats.farms = farms.stats; stats.beams = lights.stats; stats.solar = sun.stats; stats.farmland = farmland.stats; stats.seaFarms = seaFarms.stats; stats.squid = squid.stats; stats.flatWalk = flatWalk.stats; stats.mudLife = mudLife.stats; stats.winterBirds = winterBirds.stats; stats.lakeIce = lakeIce.stats;
  return { stats, dispose() {
    if (dead) return;
    dead = 1;
    visit.abort();
    clearInterval(tick);
    cancelAnimationFrame(raf);
    jobs.length = mods.length = 0;
    for (const k of [...built.keys()]) drop(k);
    pool.dispose(); own?.dispose(); peaks.dispose(); silver.dispose(); domes.dispose(); maisan.dispose(); sanbang.dispose(); halla.dispose(); ulsan.dispose();
    falls.dispose(); weir.dispose(); singok.dispose(); hillWoods.dispose(); woods.dispose(); winterBirds.dispose(); sea.dispose(); balloon.dispose(); farms.dispose();
    lights.dispose(); sun.dispose(); farmland.dispose(); seaFarms.dispose(); squid.dispose(); boats.dispose(); icemen.dispose(); hanging.dispose(); crew.dispose(); waterfalls.dispose(); plants.dispose(); flatWalk.dispose();
    mudLife.dispose(); lakeIce.dispose(); jeju.dispose();
  } };
}
