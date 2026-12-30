// Industrial Korea: shipyards, refineries and steel works at their real places, seen from kilometres away and up close.
//   Two draw calls while one is in sight and none elsewhere: the solid pieces (pool.js, at most 19,500 triangles) and what hangs in the air (air.js). No textures, no shadow pass.
//   This file only knows where the complexes are; pieces, shapes and rules come by import() and fetch when the player is within reach of one.
//   Data: public/data/industry/ (scripts/bake-industry.mjs from data/industry/sites.json, with sources and what is estimated).
import { PLACES } from './places.js';
import { STATIONS } from '../powersites/places.js';
const { hypot, round, max, min } = Math;
export const REACH = 9000;
// Power stations (public/powersites) are drawn by the same two meshes. Their rows end with the folder of their data.
const ALL = [...PLACES, ...STATIONS];
export function createIndustry(env, scene) {
  const stats = { sites: 0, pieces: 0, tris: 0, air: 0, ms: 0, failed: [] },
    open = new Map();
  let M = null,
    power = null,
    powerAt = 0,
    retryAt = 0,
    dead = false,
    run = null;
  const load = () =>
    Promise.all([
      import('./plant.js'),
      import('./shapes.js'),
      import('./pool.js'),
      import('./air.js'),
      import('./rules.js'),
      import('./motion.js'),
      import('../nature/wind-farms.js'),
      import('../lib/kr-holidays.js'),
      import('../lib/sun-times.js'),
    ]);
  // Returning to a port gets a new ticket. A late rejection from the
  // previous visit must never remove the new model or its request.
  const pending = new Map();
  async function request(id, folder) {
    const ticket = { retry: Infinity, controller: new AbortController() };
    pending.set(id, ticket);
    open.set(id, null);
    try {
      const d = await env.json(`${folder}/${id}.json`, ticket.controller.signal);
      if (pending.get(id) !== ticket) return;
      const site = { id, pieces: M.read(d.p), clock: 0, yard: /yard/.test(id) };
      if (d.station) power.attach(site, d);
      for (const piece of site.pieces) piece.site = site;
      pending.delete(id);
      open.set(id, site);
      if (run) run.dirty = true;
    } catch {
      if (pending.get(id) === ticket) ticket.retry = Date.now() + 10000;
    }
  }
  function cancel(id) {
    const ticket = pending.get(id);
    pending.delete(id);
    ticket?.controller.abort();
  }
  function wakePower() {
    if (Date.now() < powerAt) return;
    powerAt = Infinity;
    import('../powersites/index.js')
      .then(m => m.open(env))
      .then(
        p => {
          power = p;
        },
        e => {
          powerAt = Date.now() + 10000;
          if (stats.failed.length >= 4) stats.failed.shift();
          stats.failed.push(String(e));
        },
      );
  }
  const api = {
    stats,
    get mesh() {
      return run?.pool.mesh;
    },
    get air() {
      return run?.air.mesh;
    },
    open,
    tick(px, pz, ready, lamp, glow) {
      if (dead) return;
      let nearby = false, shiftSite = null, best = Infinity;
      for (let i = 0; i < ALL.length; i++) {
        const place = ALL[i], id = place[0], dx = px - place[1], dz = pz - place[2];
        if (dx * dx + dz * dz < (place[3] + REACH) ** 2) {
          nearby = true;
          if (place[4] && power && dx * dx + dz * dz < (place[3] * 0.8) ** 2 && dx * dx + dz * dz < best) {
            const candidate = open.get(id);
            if (candidate?.shiftMoment) {
              best = dx * dx + dz * dz;
              shiftSite = candidate;
            }
          }
          if (!M || open.get(id)) continue;
          if (place[4] && !power) {
            wakePower();
            continue;
          }
          const ticket = pending.get(id);
          if (!ticket || (ticket.retry !== Infinity && Date.now() >= ticket.retry)) request(id, place[4] || 'industry');
        } else if (open.size && open.has(id)) {
          run?.drop(id);
          cancel(id);
          open.delete(id);
        }
      }
      if (nearby && !M && Date.now() >= retryAt) {
        retryAt = Infinity;
        load().then(
          ([plant, shapes, pool, air, rules, motion, wind, days, sun]) => {
            if (dead) return;
            M = Object.assign({}, plant, shapes, pool, air, rules, motion, { wind: wind.windMs, sun: sun.sunTimes, holiday: () => days.lunarPhase() === 2 });
          },
          e => {
            if (dead) return;
            retryAt = Date.now() + 10000;
            if (stats.failed.length >= 4) stats.failed.shift();
            stats.failed.push(String(e));
          },
        );
      }
      if (!M) return;
      power?.shift?.visit(shiftSite);
      if (!nearby) {
        if (run) {
          run.dispose();
          run = null;
          stats.sites = stats.pieces = stats.tris = stats.air = 0;
        }
        return;
      }
      run ||= runtime(M, env, scene, stats, open, () => power);
      run.tick(px, pz, ready, lamp, glow);
    },
    dispose() {
      dead = true;
      power?.shift?.leave();
      run?.dispose();
      run = null;
      for (const id of pending.keys()) cancel(id);
      open.clear();
      stats.sites = stats.pieces = stats.tris = stats.air = 0;
    },
  };
  return api;
}
function runtime(M, env, scene, stats, open, power) {
  const { THREE } = env,
    pool = M.createPool(THREE),
    air = M.createAir(THREE, env.low ? M.FEW : M.MOST),
    shapes = new Map(),
    solid = new Map();
  scene.add(pool.mesh, air.mesh);
  let lx = 1e9,
    lz = 1e9,
    ox = 0,
    oz = 0,
    job = null,
    raf = 0,
    shown = [],
    slots = [],
    state = null,
    looks = 0,
    wait = 0,
    last = 0,
    cooling = '',
    dead = false;
  const G = () => globalThis.__game,
    now = () => Date.now();
  const shape = (p, lod) => {
      const k = `${p.kind} ${p.a} ${lod}`;
      let g = shapes.get(k);
      if (!g) {
        shapes.set(k, (g = M.sculptPiece(p.kind, p.a, lod)));
        g.used = -1;
      }
      return g;
    },
    size = (p, lod) => shape(p, lod).n / 3;
  const extra = () => G()?.streamer?.collider?.extra;
  function block(px, pz) {
    // hulls, tanks and columns near the player stop walkers and cars
    const X = extra();
    if (!X) return;
    const want = new Set();
    for (const s of open.values()) for (const p of s?.pieces || []) if (!p.off && hypot(p.x - px, p.z - pz) - max(p.w, p.l) / 2 < M.SOLID) want.add(p);
    const old = new Set();
    for (const [p, b] of solid)
      if (!want.has(p) || b.y !== p.y) {
        b.forEach(q => old.add(q));
        solid.delete(p);
      }
    if (old.size) {
      let n = 0;
      for (const e of X) if (!old.has(e)) X[n++] = e;
      X.length = n;
    }
    for (const p of want)
      if (!solid.has(p)) {
        const b = M.solids(p);
        b.y = p.y;
        solid.set(p, b);
        X.push(...b);
      }
  }
  let turn = 0;
  function survey(px, pz, ready) {
    // ground under the pieces, and light ones that the running map leaves no room for: 150 pieces a look, one after the other
    let changed = false;
    const C = G().streamer.collider,
      taken = (x, z) => C.kindAt(x, z) === 1 || C.hits({ x, z }, 0.3),
      all = [];
    for (const s of open.values()) if (s) all.push(...s.pieces);
    if (!all.length) return false;
    for (let i = 0; i < min(150, all.length); i++) {
      const p = all[(turn = (turn + 1) % all.length)],
        d = hypot(p.x - px, p.z - pz);
      if (p.known && d > 2500) continue;
      const y = M.footOf(p, env.H);
      if (!p.known || Math.abs(y - p.y) > 0.35) {
        p.y = y;
        p.known = changed = true;
      }
      if (!p.checked && !solid.has(p) && d < 420 && ready({ x: p.x, z: p.z, r: 10 })) {
        p.checked = true;
        if (M.clash(p, taken)) p.off = changed = true;
      }
    }
    return changed;
  }
  function* build(px, pz) {
    const all = [];
    for (const s of open.values())
      for (const p of s?.pieces || []) {
        if (!p.known) {
          p.y = M.footOf(p, env.H);
          p.known = true;
          if (all.length % 60 === 0) yield;
        }
        all.push(p);
      }
    let n = 0;
    for (const p of all) {
      const d = hypot(p.x - px, p.z - pz) - max(p.w, p.l) / 2;
      for (let lod = 0; lod < (d < M.FINE + 130 ? 3 : d < M.MID + 500 ? 2 : 1); lod++) {
        const g = shape(p, lod),
          fresh = g.used < 0;
        g.used = looks;
        if (fresh || !(++n % 40)) yield;
      }
    }
    const { list, tris } = M.choose(all, px, pz, (env.low ? M.LOW : M.CAP) / 3, size);
    yield;
    const parts = [],
      S = [];
    ox = round(px / 100) * 100;
    oz = round(pz / 100) * 100;
    for (const { p, lod, d } of list) {
      const m = M.movers(p),
        slot = m && d < 2600 && S.length + m <= M.SLOTS ? S.length + 1 : 0;
      if (slot) for (let i = 0; i < m; i++) S.push([p, i]);
      parts.push({ g: shape(p, lod), x: p.x, y: p.y, z: p.z, yaw: p.yaw, slot });
    }
    yield* pool.fill(parts, ox, oz);
    shown = list;
    slots = S;
    stats.tris = tris;
    stats.pieces = list.length;
    move(0);
    breathe(px, pz);
    yield;
    block(px, pz);
    if (++looks % 8 === 0) for (const [k, g] of shapes) if (g.used < looks - 8) shapes.delete(k);
  }
  function breathe() {
    // the emitters of all pieces in sight, those of the largest and nearest first
    if (!state) return;
    const L = [],
      s = now() / 1000;
    cooling = '';
    for (const { p, d } of shown) {
      const q = p.kind === 'quench' ? M.quenching(p.seed, s) : 0;
      if (q) cooling += p.seed;
      for (const e of M.airOf(p.kind, p.a, p.seed, p.site.run || state, d, q ? 1 : 0)) {
        const c = Math.cos(p.yaw),
          n = Math.sin(p.yaw);
        L.push([e[0], p.x - ox + c * e[1] + n * e[3], p.y + e[2], p.z - oz - n * e[1] + c * e[3], e[4], e[5], e[6], e[7], d]);
      }
    }
    L.sort((a, b) => (a[0] > 1 && a[0] < 4 ? 0 : 1) - (b[0] > 1 && b[0] < 4 ? 0 : 1) || a[8] - b[8]);
    air.mesh.position.set(ox, 0, oz);
    air.mesh.updateMatrixWorld();
    stats.air = air.show(L);
  }
  const at = [0, 0, 0, 0, 0, 0];
  function move(dt) {
    // the clock of a yard stands still at night, on holidays and in a gale
    const W = M.wind(G()?.weather),
      on = state ? M.cranes(state.work, W) : 0;
    for (const s of open.values()) if (s) s.clock += dt * (s.yard ? on : W < M.TIED ? (s.station ? s.run?.pace || 0 : 1) : 0);
    for (let i = 0; i < slots.length; i++) {
      const [p, k] = slots[i];
      pool.place(i + 1, M.moves(p.kind, p.a, p.seed, p.site.clock, k, at), p.x, p.z, p.yaw, ox, oz);
    }
  }
  const pump = () => {
    raf = 0;
    if (dead || !job) return;
    const t = performance.now();
    let r;
    do r = job.next();
    while (!r.done && performance.now() - t < 1);
    stats.ms = max(stats.ms, performance.now() - t);
    if (r.done) job = null;
    else raf = requestAnimationFrame(pump);
  };
  pool.mesh.onBeforeRender = () => {
    const t = performance.now(),
      dt = min(0.2, (t - last) / 1000);
    if (dt > 0.002) {
      last = t;
      move(dt);
      air.U.uAirT.value = (t / 1000) % 7200;
    }
  };
  const self = {
    pool,
    air,
    dirty: true,
    moved: false,
    drop() {
      self.dirty = true;
    },
    tick(px, pz, ready, lamp, glow) {
      if (lamp) pool.U.uIndFill.value.copy(lamp);
      const u = M.sun(35.5, 128, now()),
        night = M.dark(G()?.clockH?.() ?? 12, u.rise, u.set);
      pool.U.uIndGlow.value = air.U.uAirNight.value = max(night, glow || 0);
      const W = G()?.weather,
        a = ((+W?.liveData?.windDirDeg || 0) * Math.PI) / 180;
      air.U.uAirWind.value.set(-Math.sin(a), Math.cos(a), max(0.6, M.wind(W)));
      const st = M.stateOf(G(), now(), M.holiday()),
        sig = q => q && [q.work, round(q.plume * 10), round(q.hours * 6)].join(),
        fresh = sig(st) !== sig(state);
      state = st;
      let turned = false;
      for (const s of open.values()) {
        if (!s?.station) continue;
        const run = power().step(s, st, G(), now(), M.holiday(), u);
        if (run.key !== s.run?.key) turned = true;
        s.run = run;
      }
      stats.sites = [...open.values()].filter(Boolean).length;
      if (
        fresh ||
        turned ||
        (shown.some(({ p }) => p.kind === 'quench') &&
          shown.reduce((q, { p }) => (p.kind === 'quench' && M.quenching(p.seed, now() / 1000) ? q + p.seed : q), '') !== cooling)
      )
        breathe();
      if (job) return;
      if (survey(px, pz, ready)) self.moved = true;
      if (--wait <= 0) {
        wait = 8;
        if (self.moved) self.dirty = true;
        self.moved = false;
      } // new heights are shown every 4 s at most
      if (!self.dirty && hypot(px - lx, pz - lz) < 45) return;
      self.dirty = false;
      lx = px;
      lz = pz;
      job = build(px, pz);
      raf ||= requestAnimationFrame(pump);
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      const X = extra();
      if (X) {
        const old = new Set([...solid.values()].flat());
        let n = 0;
        for (const e of X) if (!old.has(e)) X[n++] = e;
        X.length = n;
      }
      solid.clear();
      shapes.clear();
      pool.dispose();
      air.dispose();
    },
  };
  return self;
}
