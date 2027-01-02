// Runs the places of sites.js: fetches a place when the player is near, gives it frames, E prompts and rewards, and lets go of it after.
//   A place module exports create(K) and may be async. It returns { near?(x, z, out), tick?(dt), dispose() }.
//   tick is called every drawn frame while the player is inside `r`, so a place checks its own distance before doing work.
import { SITES } from './sites.js';
import { fill } from '../lib/josa-fill.js';
import { samePlayer, visitor } from '../lib/visitor.js';

const D = document, { hypot, min, max } = Math, G = () => window.__game;
const KEY = 'seoulworld-rpg.places.v1', LEAVE = 80;
const tr = s => window.__i18n?.tr?.(s) ?? s;
const X = lon => (lon - 126.978) * 88237.38, Z = lat => (37.5665 - lat) * 110950;
let saved = null;
const book = () => { if (!saved) { try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {} saved = saved && typeof saved === 'object' ? saved : {}; } return saved; };
const live = new Map(); // id -> { s, part, K } or { s, wait }
let checked = -Infinity;

function releaseMesh(m) {
  m.removeFromParent();
  m.traverse?.(o => { o.geometry?.dispose?.(); for (const q of [].concat(o.material || [])) if (!q.userData?.keep) { q.map?.dispose?.(); q.dispose?.(); } });
}

/** What a place works with. Everything it adds through K goes away again by itself when the player leaves */
function kitFor(s) {
  const g = G(), solids = [], meshes = [], visit = new AbortController(), { signal } = visit;
  let payment = null, pose = null;
  function sameAction() {
    const here = visitor({ G, signal }), { mode, seat } = g.st, ride = g.traffic?.riding;
    return () => here() && mode === g.st.mode && (seat ?? null) === (g.st.seat ?? null)
      && (ride ?? null) === (g.traffic?.riding ?? null);
  }
  // Keep the six-metre tolerance of a held pose. An answer can arrive
  // after a change of character or a walk to the next shop on the same block.
  function counter() {
    const current = sameAction(), { x, z } = g.st.pos;
    return () => current() && (g.st.pos.x - x) ** 2 + (g.st.pos.z - z) ** 2 <= 36;
  }
  const K = {
    g, THREE: g.THREE, scene: g.scene, meshes, site: s, x: X(s.lon), z: Z(s.lat), tr, fill, signal, closed: false,
    low: D.body.classList.contains('mb-touch') || /[?&]lowspec=1/.test(location.search),
    xz: (lat, lon) => [X(lon), Z(lat)],
    get p() { return g.st.pos; }, coll: () => g.streamer?.collider,
    hour: () => g.clockH?.() ?? g.hour ?? 12,
    /** 0 by day to 1 at night, the same value the street lamps follow */
    dark: () => max(g.env?.dark ?? 0, { night: 1, sunset: .4 }[g.env?.tod] || 0),
    /** the touch stick as [to the right, back], both -1 to 1 */
    stick: () => { const v = g.mobile?.moveVector; return v ? [v.side, -v.fwd] : [0, 0]; },
    onFoot: () => { const st = g.st; return st.mode === 'walk' && !st.metro && !st.seat && !st.home?.active && !g.traffic?.riding && !g.interact?.inside; },
    /** height of what one stands on. y: a height nearby, so that a bridge above is not taken */
    ground: (x, z, y) => { const h = g.heightAt(x, z), v = g.surfaceAt(x, z, (y ?? h) + 1.2, 1.2); return Number.isFinite(v) ? v : h; },
    away: q => hypot(q.x - g.st.pos.x, q.z - g.st.pos.z),
    toast: t => g.toast?.(tr(t)), say: (t, o) => g.toast?.(fill(tr(t), o || {})),
    cue: (n, gain = .4, x, z) => window.__koopSfx?.cue?.(n, gain, x, z),
    /** Adds to the city. Freed (geometry and materials not marked userData.keep) when the place closes */
    add(m) {
      if (K.closed) { if (!m.parent) releaseMesh(m); return m; }
      g.scene.add(m); meshes.push(m); return m;
    },
    drop(m) {
      const i = meshes.indexOf(m);
      if (i >= 0) meshes.splice(i, 1); else if (K.closed) return;
      releaseMesh(m);
    },
    /** Solid boxes for walking: [{ x0, x1, z0, z1, top, bottom?, pts? }] in world metres */
    solid(list) {
      if (K.closed) return list;
      for (const b of list) {
        b.pts ||= [b.x0, b.z0, b.x1, b.z0, b.x1, b.z1, b.x0, b.z1];
        // ChunkCollider uses low for both side clearance and the height of a local prop.
        if (b.low == null && Number.isFinite(b.bottom)) b.low = b.bottom;
      }
      solids.push(...list);
      K.coll()?.addExtra(list);
      return list;
    },
    unsolid(list) { if (K.closed) return; for (const b of list) { const i = solids.indexOf(b); if (i >= 0) solids.splice(i, 1); } K.coll()?.removeExtra(list); },
    /** E prompt. q is one object kept by the place: { x, z, r, icon, label (Korean source), run }. Call from near() */
    prompt(out, q) {
      const d = K.away(q);
      if (K.closed || !(d < q.r) || q.ok && !q.ok()) return;
      const candidate = { ...q, kind: 'place', placeId: s.id, low: q.low ?? -1, s: q, d: d * .5 };
      if (q.run) {
        const here = sameAction(), run = q.run;
        candidate.run = c => {
          if (!here() || K.away(candidate) >= candidate.r || q.ok && !q.ok()) return false;
          return run(c);
        };
      }
      out.push(candidate);
    },
    /** Card with up to three answers at the side. Resolves to the number picked, or -1 */
    async ask(head, text, list, skip = '다음에') {
      if (K.closed || g.st.metro) return -1;
      const current = counter(), V = await import('../god/visit.js');
      if (!current()) return -1;
      const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      return new Promise(done => {
        const card = new AbortController();
        let hit = false, timer;
        const end = i => {
          if (hit) return;
          hit = true; clearTimeout(timer); signal.removeEventListener('abort', cancel);
          card.abort(); done(current() ? i : -1);
        };
        const cancel = () => end(-1);
        signal.addEventListener('abort', cancel, { once: true });
        V.sideCard(`<div class="k" translate="no">${esc(tr(head))}</div><p class="t" translate="no">${esc(tr(text))}</p>`,
          list.map(t => ({ t: tr(t) })), end, skip, '', card.signal).then(el => {
          const watch = () => { if (!hit) { if (el?.isConnected && current()) timer = setTimeout(watch, 300); else cancel(); } };
          watch();
        }, cancel);
      });
    },
    /** Recheck the counter after loading. Record a deposit in the same turn as the debit. */
    async pay(won, { valid, paid } = {}) {
      if (K.closed || g.st.metro || !Number.isSafeInteger(won) || won < 0) return false;
      if (!won) return !valid || valid();
      if (payment?.()) return false;
      const current = counter();
      payment = current;
      try {
        const q = await g.ensureQuests?.().catch(() => null);
        if (payment !== current || !current() || valid && !valid()) return false;
        const balance = q?.stats?.()?.won;
        if (!q?.addWon || !Number.isFinite(balance)) return false;
        if (balance < won) { K.toast('돈이 모자라요'); return false; }
        if (q.addWon(-won) === false) return false;
        paid?.(q);
        return true;
      } finally {
        // A new visit can start its own order before this one returns.
        if (payment === current) payment = null;
      }
    },
    /** Something was done here. The first time gives xp, later times a tenth, at most once in ten minutes. fx: a need it answers, as in koop:act */
    async reward(id, xp, { won = 0, fx, icon } = {}) {
      const b = book(), k = s.id + '/' + id, first = !b[k], now = Date.now(), old = b[k]?.[1] || 0;
      const n = first ? xp : now - old > 6e5 ? Math.round(xp / 10) : 0;
      b[k] = [(b[k]?.[0] || 0) + 1, n ? now : old]; try { localStorage.setItem(KEY, JSON.stringify(b)); } catch {}
      const owner = n || won ? samePlayer({ G }) : null;
      if (fx) dispatchEvent(new CustomEvent('koop:act', { detail: { fx, icon } }));
      const q = owner ? await g.ensureQuests?.().catch(() => null) : null;
      if (owner && !owner()) return { first: false, xp: 0 };
      if (n) q?.addXp?.(n, won); else if (won) q?.addWon?.(won);
      if (first) K.cue('reward');
      return { first, xp: n };
    },
    times: id => book()[s.id + '/' + id]?.[0] || 0,
    // A replaced seat won't get another movement callback to retire itself.
    releaseLostPose() { if (pose && !pose.on) pose.stop(); },
    /** Steps the player onto a spot and holds a pose there until a movement key or stop(). seat: height of the seat in metres, doing: a movement of people/player-moves.js or gestures.js */
    hold(at, { seat, doing, arg, focusY, onStop } = {}) {
      if (K.closed || g.st.metro) return { on: false, stop() {} };
      pose?.stop();
      const st = g.st, k = g.keys, here = visitor({ G, signal }); let on = true;
      const holding = () => on && st.seat === c && st.mode === 'walk' && here() && hypot(st.pos.x - at.x, st.pos.z - at.z) <= 6;
      const c = () => {
        if (!holding()) { stop(); return false; }
        const ax = K.stick(), go = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].some(q => k.has(q)) || (Math.abs(ax[0]) > .3 || Math.abs(ax[1]) > .3);
        if (go) { stop(); return false; }
        st.pos.set(at.x, at.y, at.z); st.yaw = at.yaw ?? st.yaw; st.vy = 0; st.onGround = true; g.velVec.set(0, 0, 0);
        const b = g.getPerson(); if (b) { b.position.copy(st.pos); b.rotation.set(0, st.yaw, 0); if (seat) g.avatar?.sit?.(seat); }
        return true;
      };
      const stop = () => {
        if (!on) return;
        on = false;
        signal.removeEventListener('abort', stop);
        if (st.seat === c) st.seat = null;
        if (pose?.stop === stop) pose = null;
        onStop?.();
      };
      signal.addEventListener('abort', stop, { once: true });
      c.focusY = focusY; if (doing) c.doing = { do: doing, arg }; st.pos.set(at.x, at.y, at.z); st.seat = c;
      pose = { stop, get on() { return holding(); } };
      return pose;
    },
    end() { if (K.closed) return; K.closed = true; visit.abort(); if (solids.length) K.coll()?.removeExtra(solids.splice(0)); for (const m of meshes.slice()) K.drop(m); },
  };
  return K;
}
async function open(s) {
  const e = { s, wait: 1 }; live.set(s.id, e);
  try {
    const m = await import(new URL(`places/${s.id}.js`, D.baseURI).href);
    if (live.get(s.id) !== e) return;
    if (away(s)) return shut(e);
    e.K = kitFor(s); const part = await m.create(e.K);
    // 다음 방문이 먼저 열릴 수 있다. 예전 방문의 결과는 그 방문에서만 정리한다.
    if (live.get(s.id) !== e) { part?.dispose?.(); return; }
    e.part = part || {}; e.wait = 0;
    if (away(s)) return shut(e);
    const { POOLS, pools } = await import('./pools.js');
    if (POOLS[s.id]?.list.length && live.get(s.id) === e) e.pool = pools(e.K, s.id);
  } catch (err) { if (live.get(s.id) === e) { console.warn('[places]', s.id, err); shut(e, true); } }
}
function shut(e, bad = false) {
  const { id } = e.s;
  if (live.get(id) !== e) return;
  if (bad) live.set(id, { s: e.s, bad: 1 }); else live.delete(id);
  // create가 지형을 기다리는 중에도 K.closed를 알려야 재시도가 끝난다.
  try { e.part?.dispose?.(); }
  catch (err) { console.warn('[places]', id, err); }
  finally { e.K?.end(); }
}
const coordsOff = new Map();
function distance2(s, x, z) {
  let c = coordsOff.get(s.id);
  if (!c) coordsOff.set(s.id, c = [X(s.lon), Z(s.lat)]);
  return (c[0] - x) ** 2 + (c[1] - z) ** 2;
}
function away(s) {
  const { metro, pos } = G().st;
  return metro || distance2(s, pos.x, pos.z) > (s.r + LEAVE) ** 2;
}
function look(x, z) {
  if (G().st.metro) return below();
  for (const s of SITES) {
    const d = distance2(s, x, z), e = live.get(s.id);
    if (!e && d < s.r ** 2) open(s); else if (e && d > (s.r + LEAVE) ** 2) shut(e);
  }
}
// The prompt scan stops while driving or riding. Retire even unfinished visits
// from the shared game loop, before the first distant frame can tick a place.
function step(dt) {
  if (!live.size) return;
  for (const e of live.values()) {
    if (away(e.s)) { shut(e); continue; }
    if (D.hidden || !e.part) continue;
    try { e.K.releaseLostPose(); e.pool?.tick(dt); e.part.tick?.(dt); }
    catch (err) { console.warn('[places]', e.s.id, err); shut(e, true); }
  }
}
// 같은 역으로 돌아와도 지하철을 타기 전의 메뉴나 결제를 재개하지 않는다.
function below() {
  checked = -Infinity;
  for (const e of live.values()) shut(e);
}
export function start() {
  const g = G(); if (!g?.interact?.register) return false;
  if (g.places?.live === live) return true;
  g.interact.register({ near(x, z, out) {
    if (g.st.metro) return below();
    const now = performance.now();
    if (now - checked > 1000) { checked = now; look(x, z); }
    // Overlapping sites share the street's list. Roll back a partial
    // contribution, keep its scenery and try again on the next scan.
    for (const e of live.values()) {
      if (!e.part?.near) continue;
      const before = out.length;
      try { e.part.near(x, z, out); }
      catch (err) {
        out.length = before;
        if (!e.warnedNear) { e.warnedNear = true; console.warn('[places]', e.s.id, err); }
      }
    }
  } });
  g.places = { live, look, step, below, SITES };
  return true;
}
