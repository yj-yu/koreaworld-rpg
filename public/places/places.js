// Runs the places of sites.js: fetches a place when the player is near, gives it frames, E prompts and rewards, and lets go of it after.
//   A place module exports create(K) and may be async. It returns { near?(x, z, out), tick?(dt), dispose() }.
//   tick is called every drawn frame while the player is inside `r`, so a place checks its own distance before doing work.
import { SITES } from './sites.js';
import { fill } from '../lib/josa-fill.js';

const D = document, { hypot, min, max } = Math, G = () => window.__game;
const KEY = 'seoulworld-rpg.places.v1', LEAVE = 80;
const tr = s => window.__i18n?.tr?.(s) ?? s;
const X = lon => (lon - 126.978) * 88237.38, Z = lat => (37.5665 - lat) * 110950;
let saved = null;
const book = () => { if (!saved) { try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {} saved = saved && typeof saved === 'object' ? saved : {}; } return saved; };
const live = new Map(); // id -> { s, part, K } or { s, wait }
let raf = 0, last = 0, checked = 0;

/** What a place works with. Everything it adds through K goes away again by itself when the player leaves */
function kitFor(s) {
  const g = G(), solids = [], meshes = [];
  const K = {
    g, THREE: g.THREE, scene: g.scene, meshes, site: s, x: X(s.lon), z: Z(s.lat), tr, fill, closed: false,
    low: D.body.classList.contains('mb-touch') || /[?&]lowspec=1/.test(location.search),
    xz: (lat, lon) => [X(lon), Z(lat)],
    get p() { return g.st.pos; }, coll: () => g.streamer?.collider,
    hour: () => g.clockH?.() ?? g.hour ?? 12,
    /** 0 by day to 1 at night, the same value the street lamps follow */
    dark: () => max(g.env?.dark ?? 0, { night: 1, sunset: .4 }[g.env?.tod] || 0),
    /** the touch stick as [to the right, back], both -1 to 1 */
    stick: () => { const v = g.mobile?.moveVector; return v ? [v.side, -v.fwd] : [0, 0]; },
    onFoot: () => { const st = g.st; return st.mode === 'walk' && !st.seat && !st.home?.active && !g.traffic?.riding && !g.interact?.inside; },
    /** height of what one stands on. y: a height nearby, so that a bridge above is not taken */
    ground: (x, z, y) => { const h = g.heightAt(x, z), v = g.surfaceAt(x, z, (y ?? h) + 1.2, 1.2); return Number.isFinite(v) ? v : h; },
    away: q => hypot(q.x - g.st.pos.x, q.z - g.st.pos.z),
    toast: t => g.toast?.(tr(t)), say: (t, o) => g.toast?.(fill(tr(t), o || {})),
    cue: (n, gain = .4, x, z) => window.__koopSfx?.cue?.(n, gain, x, z),
    /** Adds to the city. Freed (geometry and materials not marked userData.keep) when the place closes */
    add(m) { g.scene.add(m); meshes.push(m); return m; },
    drop(m) { const i = meshes.indexOf(m); if (i >= 0) meshes.splice(i, 1); m.removeFromParent(); m.traverse?.(o => { o.geometry?.dispose?.(); for (const q of [].concat(o.material || [])) if (!q.userData?.keep) { q.map?.dispose?.(); q.dispose?.(); } }); },
    /** Solid boxes for walking: [{ x0, x1, z0, z1, top, bottom?, pts? }] in world metres */
    solid(list) { for (const b of list) b.pts ||= [b.x0, b.z0, b.x1, b.z0, b.x1, b.z1, b.x0, b.z1]; solids.push(...list); K.coll()?.addExtra(list); return list; },
    unsolid(list) { for (const b of list) { const i = solids.indexOf(b); if (i >= 0) solids.splice(i, 1); } K.coll()?.removeExtra(list); },
    /** E prompt. q is one object kept by the place: { x, z, r, icon, label (Korean source), run }. Call from near() */
    prompt(out, q) { const d = K.away(q); if (d < q.r && (!q.ok || q.ok())) out.push(Object.assign(q, { kind: 'place', low: q.low ?? -1, s: q, d: d * .5 })); },
    /** Card with up to three answers at the side. Resolves to the number picked, or -1 */
    async ask(head, text, list, skip = '다음에') {
      const V = await import('../god/visit.js'); let el;
      const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      return new Promise(done => {
        let hit = false; const end = i => { if (!hit) { hit = true; done(i); } };
        V.sideCard(`<div class="k" translate="no">${esc(tr(head))}</div><p class="t" translate="no">${esc(tr(text))}</p>`, list.map(t => ({ t: tr(t) })), end, skip).then(e => { el = e; const w = () => hit ? 0 : el?.isConnected ? setTimeout(w, 300) : end(-1); w(); }, () => end(-1));
      });
    },
    /** Pays from the wallet: false (with a word about it) if there is not enough */
    async pay(won) {
      const q = await g.ensureQuests?.().catch(() => null); if (!q?.addWon || won <= 0) return true;
      if ((q.stats?.().won ?? 0) < won) { K.toast('돈이 모자라요'); return false; }
      return q.addWon(-won) !== false;
    },
    /** Something was done here. The first time gives xp, later times a tenth, at most once in ten minutes. fx: a need it answers, as in koop:act */
    async reward(id, xp, { won = 0, fx, icon } = {}) {
      const b = book(), k = s.id + '/' + id, first = !b[k], now = Date.now(), old = b[k]?.[1] || 0;
      const n = first ? xp : now - old > 6e5 ? Math.round(xp / 10) : 0;
      b[k] = [(b[k]?.[0] || 0) + 1, n ? now : old]; try { localStorage.setItem(KEY, JSON.stringify(b)); } catch {}
      if (fx) dispatchEvent(new CustomEvent('koop:act', { detail: { fx, icon } }));
      const q = n || won ? await g.ensureQuests?.().catch(() => null) : null;
      if (n) q?.addXp?.(n, won); else if (won) q?.addWon?.(won);
      if (first) K.cue('reward');
      return { first, xp: n };
    },
    times: id => book()[s.id + '/' + id]?.[0] || 0,
    /** Steps the player onto a spot and holds a pose there until a movement key or stop(). seat: height of the seat in metres, doing: a movement of people/player-moves.js or gestures.js */
    hold(at, { seat, doing, arg, focusY, onStop } = {}) {
      const st = g.st, k = g.keys; let on = true;
      const c = () => {
        const ax = K.stick(), go = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].some(q => k.has(q)) || (Math.abs(ax[0]) > .3 || Math.abs(ax[1]) > .3);
        if (!on || st.mode !== 'walk' || hypot(st.pos.x - at.x, st.pos.z - at.z) > 6 || go) { stop(); return false; }
        st.pos.set(at.x, at.y, at.z); st.yaw = at.yaw ?? st.yaw; st.vy = 0; st.onGround = true; g.velVec.set(0, 0, 0);
        const b = g.getPerson(); if (b) { b.position.copy(st.pos); b.rotation.set(0, st.yaw, 0); if (seat) g.avatar?.sit?.(seat); }
        return true;
      };
      const stop = () => { if (!on) return; on = false; if (st.seat === c) st.seat = null; onStop?.(); };
      c.focusY = focusY; if (doing) c.doing = { do: doing, arg }; st.pos.set(at.x, at.y, at.z); st.seat = c;
      return { stop, get on() { return on; } };
    },
    end() { K.closed = true; if (solids.length) K.coll()?.removeExtra(solids.splice(0)); for (const m of meshes.slice()) K.drop(m); },
  };
  return K;
}
async function open(s) {
  const e = { s, wait: 1 }; live.set(s.id, e);
  try {
    const m = await import(new URL(`places/${s.id}.js`, D.baseURI).href);
    if (live.get(s.id) !== e) return;
    e.K = kitFor(s); const part = await m.create(e.K);
    if (live.get(s.id) !== e) { part?.dispose?.(); e.K.end(); return; }
    e.part = part || {}; e.wait = 0;
  } catch (err) { e.K?.end(); e.wait = 0; e.bad = 1; console.warn('[places]', s.id, err); }
}
function shut(e) { live.delete(e.s.id); if (!e.part) return; try { e.part.dispose?.(); } finally { e.K.end(); } }
const coordsOff = new Map();
function look(x, z) {
  for (const s of SITES) {
    let c = coordsOff.get(s.id); if (!c) coordsOff.set(s.id, c = [X(s.lon), Z(s.lat)]);
    const d = hypot(c[0] - x, c[1] - z), e = live.get(s.id);
    if (!e && d < s.r) open(s); else if (e && d > s.r + LEAVE) shut(e);
  }
}
function frame(now) {
  raf = 0; const dt = min(.1, (now - last) / 1e3); last = now;
  if (!D.hidden) for (const e of live.values()) { const f = e.part?.tick; if (f) try { f.call(e.part, dt); } catch (err) { console.warn('[places]', e.s.id, err); shut(e); live.set(e.s.id, { s: e.s, bad: 1 }); } }
  if (live.size) raf = requestAnimationFrame(frame);
}
export function start() {
  const g = G(); if (!g?.interact?.register) return false;
  g.interact.register({ near(x, z, out) {
    const now = performance.now();
    if (now - checked > 1000) { checked = now; look(x, z); if (live.size && !raf) { last = now; raf = requestAnimationFrame(frame); } }
    for (const e of live.values()) e.part?.near?.(x, z, out);
  } });
  g.places = { live, look, SITES }; // for tests
  return true;
}
