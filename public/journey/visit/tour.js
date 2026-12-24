// A walk with a stamp at every stop: press the stamp at the post, and the map shows the way to the next one.
import { TOUR, tourState, nextStop } from './core.js';
import { TOURS } from './sites.js';

export function createTour(kit, site, id) {
  const { G, P } = kit, T = TOURS[id], stops = T.stops.map(([k, name, lat, lon]) => { const [x, z] = kit.toXZ(lat, lon); return { id: k, name, x, z, y: null }; }), got = () => Object.fromEntries(stops.map(s => [s.id, kit.has(`${id}:${s.id}`)])), at = stops[0]; let mark = null, busy = false;
  function step() {
    for (const s of stops) if (s.y == null && kit.away(s) < 170) { const q = kit.place(s.x, s.z, .6); if (q) { Object.assign(s, q); let yaw = 0, best = -1; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; let r = 1; while (r < 8 && !G.streamer.collider.hits?.({ x: q.x + Math.sin(a) * r, z: q.z + Math.cos(a) * r }, .3)) r++; if (r > best) { best = r; yaw = a; } } s.yaw = yaw; kit.props.add({ id: `stamp-${id}-${s.id}`, kind: 'stamp', redo() { if (busy) return false; kit.props.remove(this); s.y = null; }, x: q.x, y: q.y, z: q.z, yaw, text: [s.name, T.name] }); } }
    const m = G.map; if (mark && m?.dest === mark && kit.away(mark) < 12) { m.dest = null; mark = null; }
  }
  function guide() { const n = nextStop(stops, got(), P.x, P.z), m = G.map; if (!n || !m) return null; m.dest = mark = { x: n.stop.x, z: n.stop.z, label: n.stop.name }; return n; }
  function press(s) {
    if (busy) return; busy = true; const w = { x: s.x + Math.sin(s.yaw) * .06, y: s.y + 1.0, z: s.z + Math.cos(s.yaw) * .06 }, stamp = () => {
      kit.cue('switch', .5); const first = kit.done(`${id}:${s.id}`, TOUR.xp, TOUR.won), st = tourState(stops, got()); card(first && s.id); if (!first) { kit.say(`🔖 ${s.name} 도장은 이미 찍었어요 (${st.n}/${st.of})`); return; }
      if (st.done && kit.done(id + ':all', ...TOUR.all)) { kit.cue('race_fanfare', .4); kit.say(`🏯 ${T.name} 완주! +${TOUR.all[0]} XP, ${TOUR.all[1].toLocaleString()}원`); setTimeout(() => G.hands?.react?.('cheer', { seconds: 2 }), 600); return; }
      const n = guide(); kit.say(n ? `🔖 ${s.name} 도장 (${st.n}/${st.of}) +${TOUR.xp} XP. 다음은 ${n.stop.name}, ${Math.round(n.d / 10) * 10} m` : `🔖 ${s.name} 도장 (${st.n}/${st.of}) +${TOUR.xp} XP`); }; let hit = false;
    Promise.resolve(G.hands?.do?.('use_at', w, { stand: { x: s.x + Math.sin(s.yaw) * .62, z: s.z + Math.cos(s.yaw) * .62 }, facing: s.yaw + Math.PI, palm: [0, -1, 0], fingers: [-.2, 0, 1], hand: 'cup', push: 0, hold: .5, touch: () => { hit = true; stamp(); } })).then(ok => { busy = false; if (!ok && !hit) stamp(); });
  }
  // the card with its fields fills for a moment, then goes
  function card(fresh) {
    document.querySelector('.visit-card')?.remove(); const e = document.createElement('div'), g = got(); e.className = 'visit-card'; const h = document.createElement('b'); h.textContent = T.name; e.append(h); const u = document.createElement('div'); e.append(u); for (const s of stops) { const i = document.createElement('i'); i.className = (g[s.id] ? 'on' : '') + (fresh === s.id ? ' new' : ''); i.textContent = s.name; u.append(i); } e.onclick = () => e.remove(); document.body.append(e); setTimeout(() => e.remove(), 5000);
  }
  return {
    id: 'tour', icon: '🔖', name: T.name, get hint() { const s = tourState(stops, got()); return `${s.n}/${s.of}`; }, get at() { return nextStop(stops, got(), P.x, P.z)?.stop || at; }, step, stops, press, start() { const n = guide(); card(); if (n) kit.say(`🧭 ${n.stop.name} ${Math.round(n.d / 10) * 10} m. 지도에 표시했어요`); else kit.say('🔖 도장을 모두 모았어요'); }, far: true,
    near(out) { for (const s of stops) { if (s.y == null) continue; const d = kit.away(s); if (d < 3) out.push({ kind: 'visit', x: s.x, z: s.z, d, r: 3, low: kit.has(`${id}:${s.id}`) ? 1.2 : 0, icon: '🔖', label: '도장 찍기', run: () => press(s) }); } },
    info: () => ({ ...tourState(stops, got()), placed: stops.filter(s => s.y != null).map(s => s.id) }), dispose() { if (mark && G.map?.dest === mark) G.map.dest = null; },
  };
}
