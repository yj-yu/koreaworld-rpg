// Things a visitor does at the attractions along the Han River (out of the bundle; loaded by props-ext/sign-extras.js).
// Every place is a module of its own, fetched when the player first comes within its R metres. What stands still there belongs to
// public/nature (one shared mesh); a sight adds what moves, what can be used with the E key, and rooms.
// A module exports: create(ctx) -> { near(x, z, out) candidates of the E key as in interact.register, tick(dt, P) each frame while the
//   player is within R, poll(P) every 500 ms, dispose() on exit }. Keep progress in ctx.save(id). Check ctx.signal after async work.
import { visitor } from '../lib/visitor.js';
import { followNearby } from '../lib/nearby.js';
import { sculpt } from '../nature/kit.js';
import { PARKS } from '../lib/park-range.js';

// id: [lat, lon, R]
export const SIGHTS = {
  ...PARKS,
  'neungdong-zoo': [37.548384, 127.082151, 304],
  'children-fountain': [37.549519, 127.078218, 297],
  seoulham: [37.55317, 126.89743, 900],
  picnic: [37.5300, 126.9900, 180], pedalo: [37.5300, 126.9900, 320], // margins about the parks and jetties below
};
const { hypot, min } = Math;

// Regenerate with node scripts/han-picnic-banks.mjs. Each east-west column
// stores pairs of northern and southern limits in world z, rounded outwards.
export const banks = { start: -68, width: 150, unit: 50, margin: 180, bands: [
  [-16,-14], [-19,-12], [-18,-9], [-16,-8], [-14,-5], [-12,-2], [-10,2], [-8,4], [-5,5], [-3,6],
  [-1,7], [1,9], [3,11], [6,14], [8,16], [10,18], [12,18,43,48], [14,18,44,51], [22,26,46,53], [22,29,49,56],
  [26,31,51,58], [28,34,54,60], [31,37,56,62], [33,39,58,65], [36,42,61,67], [39,44,63,69], [42,47,66,72], [45,49,70,78], [67,90], [67,73,84,95],
  [68,73,91,100], [69,73,96,105], [69,74,101,107], [70,75,104,109], [71,76,105,110], [71,77,107,112], [72,75,108,113], [74,79,109,113], [75,81,110,114], [76,83,110,114],
  [78,85,110,114], [80,88,110,114], [83,91,109,113], [86,94,109,112], [89,97,108,112], [92,111], [95,110], [99,109], [102,108], [],
  [], [], [], [], [98,100], [97,101], [98,101], [98,103], [99,104], [101,106],
  [102,108], [103,109], [105,111], [106,112], [108,113], [109,114], [111,115], [111,116], [112,116,133,140], [112,116,133,142],
  [112,116,133,137], [112,116,132,137], [111,115,132,136], [111,115,132,136], [110,114,132,134], [108,112,130,133], [108,110,126,132], [123,130], [120,129], [119,127],
  [118,125], [116,123], [113,121], [108,119], [107,116], [104,113], [100,110], [97,107], [94,103], [91,99],
  [87,95], [84,92], [81,90], [76,87], [74,82], [72,77], [70,74], [70,72], [70,72], [70,73],
  [70,74], [71,75], [73,76], [75,77], [76,78], [76,79], [77,80], [79,81], [80,82], [81,83],
  [82,84], [], [], [], [], [73,77], [74,79], [75,81], [76,82], [77,83],
  [78,85,102,107], [79,86,102,107], [80,86,103,107], [81,87,103,107], [82,88,104,108], [83,88,104,109], [84,89,105,109], [85,87,105,110], [106,110], [106,110],
  [106,110], [105,110], [105,110], [104,109], [103,109], [102,107], [99,105], [97,103], [96,101], [93,100],
  [91,98], [88,95], [84,92], [80,89], [73,86], [67,79], [62,71], [57,67], [53,63], [47,60],
  [43,56], [39,53], [29,46], [24,37],
] };
const jetties = [[7915,4207],[-3500,4566],[-7209,1427],[8617,5240]];
export function inRange(s, P, pad = 0) {
  const r = s.R + pad, { x, z } = P;
  if (s.id === 'picnic') {
    const { start, width, unit, bands } = banks;
    const end = min(bands.length - 1, Math.floor((x + r) / width) - start);
    for (let i = Math.max(0, Math.floor((x - r) / width) - start); i <= end; i++) {
      const a = bands[i];
      for (let j = 0; j < a.length; j += 2) if (z >= a[j] * unit - r && z <= a[j + 1] * unit + r) return true;
    }
    return false;
  }
  if (s.id === 'pedalo') return jetties.some(([u, v]) => (u - x) ** 2 + (v - z) ** 2 < r * r);
  return (s.x - x) ** 2 + (s.z - z) ** 2 < r * r;
}

export function createSights(scene) {
  const G = () => globalThis.__game, all = [], tr = (s, o) => { const t = o ? s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m) : s; return globalThis.__i18n?.tr?.(t) ?? t; };
  let dead = false, shared = null, at = null;
  const xz = (lat, lon) => { const o = G().manifest.origin; return [(lon - o.lon) * o.kx, -(lat - o.lat) * o.kz]; };
  const store = () => globalThis.__god?.s, quests = () => G().ensureQuests();
  const ctx = {
    G, scene, xz, tr, sculpt, get THREE() { return G().THREE; }, get P() { return G().st.pos; }, get st() { return G().st; },
    say: (s, o, answer) => G().toast?.(tr(s, o), answer), cue: (name, gain = .5, x, z, o) => globalThis.__koopSfx?.cue?.(name, gain, x, z, o),
    /** lasting record of one sight, kept with the player's god save */
    save(id) { const s = store(); if (!s) return {}; return (s.sights ||= {})[id] ||= {}; }, keep() { globalThis.__god?.sv?.(); },
    /** takes won out of the shared wallet; false and a word to the player when there is not enough */
    async pay(won, said, o, valid) { const q = await quests().catch(() => null); if (!q?.addWon || this.signal?.aborted || valid && !valid()) return false; if ((q.stats?.().won ?? 0) < won || q.addWon(-won) === false) { ctx.say('{n}원이 필요해요. 지갑이 모자라요.', { n: won.toLocaleString('en-US') }); return false; } ctx.cue('pay'); if (said) ctx.say(said, o); return true; },
    async xp(n, why) { const q = await quests().catch(() => null); q?.addXp?.(n, tr(why)); },
    /** hour of the game's clock, 0 to 24, and the month 1 to 12 in Korea */
    get hour() { const g = G(), h = g.hour ?? g.clockH?.(); return Number.isFinite(h) ? h : (Date.now() / 36e5 + 9) % 24; }, get month() { return new Date(Date.now() + 324e5).getUTCMonth() + 1; },
    get low() { const g = G(); return !!g?.mobile?.lowSpecActive || g?.env?.quality === 'low'; }, get foot() { const g = G(), s = g.st; return s.mode === 'walk' && !s.metro && !s.seat && !s.home?.active && !g.traffic?.riding && !g.interact?.inside; },
    // An explicit app trip, still within its 24 m approach. The second
    // check allows for the short walk between the dry pin and the stand.
    arrival(id, x, z) {
      const trip = this.st.activityTrip;
      if (trip?.id !== id || this.signal?.aborted || !this.foot || !trip.close?.()) return null;
      const g = G(), p = this.P;
      if (g.swim?.on || g.hands?.busy || Math.hypot(p.x - x, p.z - z) > 28) return null;
      return Math.abs(p.y - g.heightAt(p.x, p.z)) <= 1.4 ? trip : null;
    },
    /** a mesh from sculpt() shapes, all sights share one material: add it to the scene, and take it out again when nobody is near */
    mesh(shape, name) { const T = G().THREE, g = new T.BufferGeometry(), d = shape.done(); g.setAttribute('position', new T.BufferAttribute(d.p, 3)); g.setAttribute('normal', new T.BufferAttribute(d.v, 4, true)); g.setAttribute('color', new T.BufferAttribute(d.c, 4, true)); g.computeBoundingSphere(); shared ||= new T.MeshLambertMaterial({ vertexColors: true }); const m = new T.Mesh(g, shared); m.name = 'sight-' + name; m.castShadow = m.receiveShadow = true; return m; },
  };
  for (const [id, [lat, lon, R]] of Object.entries(SIGHTS)) all.push({ id, lat, lon, R, x: null, z: 0, made: null, wait: null, retry: 0, on: false });
  function make(s) {
    if (s.made || s.wait || s.retry && performance.now() < s.retry) return;
    const visit = s.visit = new AbortController(), { signal } = visit;
    const scope = Object.assign(Object.create(ctx), { signal });
    s.wait = import(`./${s.id}.js`).then(async m => {
      if (signal.aborted) return;
      if (ctx.st.metro || !inRange(s, ctx.P, 40)) return stop(s);
      const v = await m.create(scope);
      if (signal.aborted) v.dispose?.();
      else if (ctx.st.metro || !inRange(s, ctx.P, 40)) { stop(s); v.dispose?.(); }
      else s.made = v;
    }).catch(e => {
      if (!signal.aborted) failed(s, e);
    }).finally(() => { if (s.visit === visit) s.wait = null; });
  }
  function stop(s) {
    const v = s.made;
    s.on = false;
    s.visit?.abort();
    s.visit = s.wait = s.made = null;
    try { v?.dispose?.(); } catch (e) { console.warn('[sights]', s.id, e); }
  }
  const active = [], shadows = new Set();
  function failed(s, e) {
    stop(s);
    s.retry = performance.now() + 5000;
    console.warn('[sights]', s.id, e);
  }
  function near(x, z, out) {
    for (const s of active) if (s.on) {
      const start = out.length;
      try {
        s.made?.near?.(x, z, out);
        if (out.length === start) continue;
        const visit = s.visit, current = visitor(ctx), seat = ctx.st.seat, foot = ctx.foot;
        for (let i = start; i < out.length; i++) {
          // Several sights reuse the same object. Snapshot each offer before the next lookup.
          const { run, x: px, z: pz, r } = out[i];
          if (run) out[i] = { ...out[i], run: c => {
            if (s.visit !== visit || !current() || ctx.st.seat !== seat) return;
            if (foot && (!ctx.foot || hypot(ctx.P.x - px, ctx.P.z - pz) > r)) return;
            return run(c);
          } };
        }
      }
      catch (e) { out.length = start; failed(s, e); }
    }
  }
  // Sights name their meshes before insertion. Track only these children while
  // a visit is live, without walking every mesh in the city twice a second.
  let watching = false;
  const added = ({ child }) => { if (child.isMesh && child.name.startsWith('sight-')) shadows.add(child); };
  const removed = ({ child }) => shadows.delete(child);
  function watch(on) {
    if (watching === on) return;
    watching = on;
    if (on) {
      scene.addEventListener('childadded', added);
      scene.addEventListener('childremoved', removed);
    } else {
      scene.removeEventListener('childadded', added);
      scene.removeEventListener('childremoved', removed);
      shadows.clear();
      shared?.dispose(); shared = null;
    }
  }
  function step(dt, P) {
    for (const s of active) {
      if (!s.on || !s.made) continue;
      try { if (s.made.animate !== false) s.made.tick?.(dt, P); }
      catch (e) { failed(s, e); }
    }
  }
  function scan(P, below = false) {
    const g = G(); if (!g?.manifest?.origin || !g.streamer) return false;
    active.length = 0;
    for (const s of all) {
      try {
        if (below) {
          // 대여품은 기존 보증금과 수령 동선 규칙을 따른다.
          if (s.on && s.made?.retain?.(P, true)) active.push(s);
          else if (s.on) stop(s);
          continue;
        }
        if (s.x == null) [s.x, s.z] = xz(s.lat, s.lon);
        if (!inRange(s, P, s.on ? 40 : 0) && !s.made?.retain?.(P)) {
          if (s.on) stop(s);
          continue;
        }
        s.on = true;
        make(s);
        s.made?.poll?.(P);
        active.push(s);
      } catch (e) { failed(s, e); }
    }
    watch(active.length > 0);
    if (below || !active.length) return active.length > 0;
    at ||= new g.THREE.Vector3();
    // a shadow of its own is one more draw: only what stands within 60 m of the player casts one
    for (const o of shadows) {
      const b = o.geometry.boundingSphere; if (!b) continue;
      const c = o.localToWorld(at.copy(b.center));
      o.castShadow = (o.userData.shade ??= o.castShadow) && hypot(c.x - P.x, c.z - P.z) - min(b.radius, 40) < 60;
    }
    return true;
  }
  const detach = followNearby(scene, { period: .5, scan, near, step });
  // Only queried by an active guide. Never load a sight or retain an E-key action.
  function destination(id) {
    if (dead || !G()?.st || !ctx.foot) return null;
    return active.find(s => s.id === id && s.on)?.made?.destination?.() ?? null;
  }
  const api = { all, ctx, destination, dispose() {
    if (dead) return;
    dead = true; detach(); active.length = 0;
    for (const s of all) stop(s);
    watch(false); if (scene.userData.sights === api) delete scene.userData.sights;
  } };
  return scene.userData.sights = api;
}
