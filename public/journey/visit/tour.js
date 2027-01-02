// A walk with a stamp at every stop: press the stamp at the post, and the map shows the way to the next one.
import { TOUR, tourState, nextStop } from './core.js';
import { TOURS } from './sites.js';
import { releasePin, setPin } from '../map-pins.js';
import { visitor } from '../../lib/visitor.js';

export function createTour(kit, site, id) {
  const { G, P } = kit, T = site.route || TOURS[id], stops = T.stops.map(([k, name, lat, lon]) => { const [x, z] = kit.toXZ(lat, lon); return { id: k, name, x, z, y: null }; }), got = () => Object.fromEntries(stops.map(s => [s.id, kit.has(`${id}:${s.id}`)])), at = stops[0];
  let pin = null, target = null, busy = false, closed = false;
  function clear() { releasePin(pin); pin = target = null; }
  function step() {
    for (const s of stops) if (s.y == null && kit.away(s) < 170) { const q = kit.place(s.x, s.z, .6); if (q) { Object.assign(s, q); let yaw = 0, best = -1; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; let r = 1; while (r < 8 && !G.streamer.collider.hits?.({ x: q.x + Math.sin(a) * r, z: q.z + Math.cos(a) * r }, .3)) r++; if (r > best) { best = r; yaw = a; } } s.yaw = yaw; s.prop = kit.props.add({ id: `stamp-${id}-${s.id}`, kind: 'stamp', redo() { if (busy) return false; kit.props.remove(this); s.y = null; }, x: q.x, y: q.y, z: q.z, yaw, text: [s.name, T.name] }); } }
    if (!pin) return;
    // A distant post is placed on free ground only when its street loads.
    pin.marker.x = target.x;
    pin.marker.z = target.z;
    // The district's prop pass can still move the post when this tile
    // finishes loading. Wait until its own floor is reachable.
    if (target.y != null && kit.away(target) < 12 && Math.abs(P.y - target.y) <= 1.2 &&
        !G.streamer.collider.hits?.(target, .12, undefined, target.prop?.solids)) clear();
  }
  function guide() {
    const n = nextStop(stops, got(), P.x, P.z), m = G.map;
    if (closed || !n || !m) return null;
    target = n.stop;
    pin = setPin(m, pin, { x: target.x, z: target.z, label: target.name });
    return n;
  }
  function directions(n, say = kit.say) {
    say(`🧭 ${n.stop.name} ${Math.round(n.d / 10) * 10} m. 지도에 표시했어요`);
  }
  // The hand can take over two seconds to reach the post. Only a
  // visitor using the prompt owns this reply, never a tour tick.
  const following = () => !!document.querySelector('#npc-life-btn[aria-pressed="true"]');
  async function press(s, prompted = false) {
    if (busy || closed || !kit.afoot() || s.y == null || kit.away(s) > TOUR.r) return;
    busy = true;
    const answer = prompted && G.toast && !following();
    let hit = false;
    const current = visitor({ G: () => G }), byHand = !!G.hands?.do;
    const map = G.map, previous = map?.dest, phone = map?.phoneGoal;
    const unchanged = () => G.map === map && map?.dest === previous && map?.phoneGoal === phone;
    const stamp = () => {
      // A supplied stand lets hands finish a blocked approach. Keep the
      // normal reach limit (.52 m + .75 m) and reject a different floor.
      // A desk can be covered while walking up to it. Props defer moving
      // it until this action ends, so recheck the same footprint at touch.
      if (hit || closed || !current() || !kit.afoot() || kit.away(s) > TOUR.r ||
          s.y == null || Math.abs(P.y - s.y) > 1.2 ||
          (byHand && kit.away(s) > 1.27) || G.streamer.collider.hits?.(s, .12, undefined, s.prop?.solids)) return;
      hit = true;
      const say = answer && !following() ? msg => G.toast(msg, true) : kit.say;
      kit.cue('switch', .5);
      const key = `${id}:${s.id}`;
      const first = !kit.has(key) && kit.done(key, TOUR.xp, TOUR.won);
      const st = tourState(stops, got());
      card(first && s.id);
      if (!first) {
        // Phone directions can be active without owning the red map pin.
        const ready = !st.done && unchanged() && (!previous || previous === phone);
        const next = ready && (phone ? nextStop(stops, got(), P.x, P.z) : guide());
        if (next && phone) say(`🔖 ${s.name} (${st.n}/${st.of}), 다음 도장 ${next.stop.name}, ${Math.round(next.d / 10) * 10} m`);
        else if (next) directions(next, say);
        else say(`🔖 ${s.name} 도장은 이미 찍었어요 (${st.n}/${st.of})`);
        return;
      }
      kit.fun();
      if (st.done) clear();
      if (st.done && kit.done(id + ':all', ...TOUR.all)) {
        kit.cue('race_fanfare', .4);
        say(`🏯 ${T.name} 완주! +${TOUR.all[0]} XP, ${TOUR.all[1].toLocaleString()}원`);
        setTimeout(() => { if (!closed && current()) G.hands?.react?.('cheer', { seconds: 2 }); }, 600);
        return;
      }
      const n = unchanged() && guide();
      say(n ? `🔖 ${s.name} 도장 (${st.n}/${st.of}) +${TOUR.xp} XP. 다음은 ${n.stop.name}, ${Math.round(n.d / 10) * 10} m` : `🔖 ${s.name} 도장 (${st.n}/${st.of}) +${TOUR.xp} XP`);
    };
    try {
      // A cancelled reach never touched the post. Only clients without the
      // hand controller need to apply the stamp directly.
      if (!byHand) return stamp();
      const dx = Math.sin(s.yaw), dz = Math.cos(s.yaw);
      await G.hands.do('use_at', { x: s.x + dx * .06, y: s.y + 1, z: s.z + dz * .06 }, {
        stand: { x: s.x + dx * .62, z: s.z + dz * .62 }, facing: s.yaw + Math.PI,
        palm: [0, -1, 0], fingers: [-.2, 0, 1], hand: 'cup', push: 0, hold: .5, touch: stamp,
      });
    } catch (error) {
      console.warn('[visit] stamp', error);
    } finally {
      hit = true;
      busy = false;
    }
  }
  // the card with its fields fills for a moment, then goes
  function card(fresh) {
    document.querySelector('.visit-card')?.remove(); const e = document.createElement('div'), g = got(); e.className = 'visit-card'; const h = document.createElement('b'); h.textContent = T.name; e.append(h); const u = document.createElement('div'); e.append(u); for (const s of stops) { const i = document.createElement('i'); i.className = (g[s.id] ? 'on' : '') + (fresh === s.id ? ' new' : ''); i.textContent = s.name; u.append(i); } e.onclick = () => e.remove(); document.body.append(e); setTimeout(() => e.remove(), 5000);
  }
  return {
    id: 'tour', icon: '🔖', name: T.name, get hint() { const s = tourState(stops, got()); return `${s.n}/${s.of}`; }, get at() { return nextStop(stops, got(), P.x, P.z)?.stop || at; }, step, stops, press, start() { const n = guide(); card(); if (n) directions(n); else kit.say('🔖 도장을 모두 모았어요'); }, far: true,
    near(out) {
      for (const s of stops) {
        if (s.y == null || Math.abs(P.y - s.y) > 1.2) continue;
        const d = kit.away(s);
        if (!(d < 3)) continue;
        // The last displayed prompt can outlive a character or a trip.
        const current = visitor({ G: () => G });
        // Facing the pad within reach beats nearby conversation, including
        // when asking for directions again. Held items keep their priority.
        const x = P.x - s.x, z = P.z - s.z, yaw = G.st.yaw;
        const atPad = d <= 1.27 && x * Math.sin(s.yaw) + z * Math.cos(s.yaw) > .5 * d &&
          x * Math.sin(yaw) + z * Math.cos(yaw) < -.65 * d;
        const stamped = kit.has(`${id}:${s.id}`);
        const low = atPad ? -.5 : stamped ? 1.2 : 0;
        out.push({ kind: 'visit', x: s.x, z: s.z, d, r: 3, low,
          icon: '🔖', label: stamped ? '도장 수첩 보기' : '도장 찍기', run: () => current() && press(s, true) });
      }
    },
    info: () => ({ ...tourState(stops, got()), placed: stops.filter(s => s.y != null).map(s => s.id) }), dispose() { closed = true; clear(); },
  };
}
