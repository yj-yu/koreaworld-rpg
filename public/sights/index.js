// Things a visitor does at the attractions along the Han River (out of the bundle; loaded by props-ext/sign-extras.js).
// Every place is a module of its own, fetched when the player first comes within its R metres. What stands still there belongs to
// public/nature (one shared mesh); a sight adds what moves, what can be used with the E key, and rooms.
// A module exports: create(ctx) -> { near(x, z, out) candidates of the E key as in interact.register, tick(dt, P) each frame while the
//   player is within R, leave() when the player goes out of R, dispose() }. All but near are optional. create may be async.
import { sculpt } from '../nature/kit.js';

// id: [lat, lon, R]
export const SIGHTS = {
  banpo: [37.5112, 126.9955, 700], mulbit: [37.5312, 126.9284, 700], sixtythree: [37.51981, 126.94028, 260], 'hyundai-seoul': [37.5259, 126.9284, 260],
  seonyudo: [37.5434, 126.8998, 700], ttukseom: [37.5296, 127.0690, 800], seoulsup: [37.5444, 127.0374, 800], seouldal: [37.5253, 126.9225, 700], insecthouse: [37.54143, 127.03935, 260],
  windhill: [37.5426, 127.0329, 400], jamsu: [37.5148, 126.9962, 620],
  picnic: [37.5300, 126.9900, 22000], pedalo: [37.5300, 126.9900, 22000], // all the river parks
};
const { hypot, min } = Math;

export function createSights(scene) {
  const G = () => globalThis.__game, all = [], tr = (s, o) => { const t = o ? s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m) : s; return globalThis.__i18n?.tr?.(t) ?? t; };
  let dead = false, raf = 0, last = 0, asked = false, shared = null, at = null;
  const xz = (lat, lon) => { const o = G().manifest.origin; return [(lon - o.lon) * o.kx, -(lat - o.lat) * o.kz]; };
  const store = () => globalThis.__god?.s, quests = () => G().ensureQuests();
  const ctx = {
    G, scene, xz, tr, sculpt, get THREE() { return G().THREE; }, get P() { return G().st.pos; }, get st() { return G().st; },
    say: (s, o) => G().toast?.(tr(s, o)), cue: (name, gain = .5, x, z, o) => globalThis.__koopSfx?.cue?.(name, gain, x, z, o),
    /** lasting record of one sight, kept with the player's god save */
    save(id) { const s = store(); if (!s) return {}; return (s.sights ||= {})[id] ||= {}; }, keep() { globalThis.__god?.sv?.(); },
    /** takes won out of the shared wallet; false and a word to the player when there is not enough */
    async pay(won, said, o) { const q = await quests().catch(() => null); if (!q?.addWon) return false; if ((q.stats?.().won ?? 0) < won || q.addWon(-won) === false) { ctx.say('{n}원이 필요해요. 지갑이 모자라요.', { n: won.toLocaleString('en-US') }); return false; } ctx.cue('pay'); if (said) ctx.say(said, o); return true; },
    async xp(n, why) { const q = await quests().catch(() => null); q?.addXp?.(n, tr(why)); },
    /** hour of the game's clock, 0 to 24, and the month 1 to 12 in Korea */
    get hour() { const g = G(), h = g.hour ?? g.clockH?.(); return Number.isFinite(h) ? h : (Date.now() / 36e5 + 9) % 24; }, get month() { return new Date(Date.now() + 324e5).getUTCMonth() + 1; },
    get low() { const g = G(); return !!g?.mobile?.lowSpecActive || g?.env?.quality === 'low'; }, get foot() { const g = G(), s = g.st; return s.mode === 'walk' && !s.seat && !s.home?.active && !g.traffic?.riding && !g.interact?.inside; },
    /** a mesh from sculpt() shapes, all sights share one material: add it to the scene, and take it out again when nobody is near */
    mesh(shape, name) { const T = G().THREE, g = new T.BufferGeometry(), d = shape.done(); g.setAttribute('position', new T.BufferAttribute(d.p, 3)); g.setAttribute('normal', new T.BufferAttribute(d.v, 4, true)); g.setAttribute('color', new T.BufferAttribute(d.c, 4, true)); g.computeBoundingSphere(); shared ||= new T.MeshLambertMaterial({ vertexColors: true }); const m = new T.Mesh(g, shared); m.name = 'sight-' + name; m.castShadow = m.receiveShadow = true; return m; },
  };
  for (const [id, [lat, lon, R]] of Object.entries(SIGHTS)) all.push({ id, lat, lon, R, x: null, z: 0, made: null, wait: null, on: false });
  const make = s => s.wait ||= import(`./${s.id}.js`).then(m => m.create(ctx)).then(v => { if (dead) v.dispose?.(); else s.made = v; }).catch(e => { console.warn('[sights]', s.id, e); });
  const near = (x, z, out) => { for (const s of all) if (s.on && s.made?.near) s.made.near(x, z, out); };
  function step(t) { raf = 0; if (dead) return; const dt = min(.1, (t - last) / 1000 || 0), P = G().st.pos; last = t; let any = false; for (const s of all) if (s.on && s.made?.tick) { any = true; try { s.made.tick(dt, P); } catch (e) { console.warn('[sights]', s.id, e); s.made.tick = null; } } if (any) raf = requestAnimationFrame(step); }
  const look = setInterval(() => {
    const g = G(), P = g?.st?.pos; if (!P || !g.manifest?.origin || !g.streamer) return; at ||= new g.THREE.Vector3();
    for (const s of all) {
      if (s.x == null) [s.x, s.z] = xz(s.lat, s.lon);
      const d = hypot(s.x - P.x, s.z - P.z); if (d < s.R) { if (!s.on) s.on = true; make(s); } else if (s.on && d > s.R + 40) { s.on = false; s.made?.leave?.(); }
    }
    // a shadow of its own is one more draw: only what stands within 60 m of the player casts one
    for (const o of scene.children) if (o.isMesh && o.name.startsWith('sight-')) { const b = o.geometry.boundingSphere; if (!b) continue; const c = o.localToWorld(at.copy(b.center)); o.castShadow = (o.userData.shade ??= o.castShadow) && hypot(c.x - P.x, c.z - P.z) - min(b.radius, 40) < 60; }
    if (!asked && g.interact?.register && all.some(s => s.on)) { asked = true; g.interact.register({ near }); }
    if (!raf && all.some(s => s.on && s.made?.tick)) { last = performance.now(); raf = requestAnimationFrame(step); }
  }, 500);
  return scene.userData.sights = { all, ctx, dispose() { dead = true; clearInterval(look); cancelAnimationFrame(raf); for (const s of all) s.made?.dispose?.(); shared?.dispose(); } };
}
