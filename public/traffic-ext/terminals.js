// [BLDG-B] Regional intercity and express bus terminals (out of the bundle, loaded by src/traffic/index.js in regional cities).
// Generic and estimated: no real timetables or bay data. The five terminals' places are approximate public locations; names are the
// generic kind of terminal in the city, not operator names.
// - TERMINALS join the regional stops that planRegionalCoaches (traffic-ext/regional.js) reads, so a coach loop runs through each when the
//   regional graph reaches it (the name finder misses these: the regional stop data has no stop named for them).
// - Timetable: departure slots every hw s (60 to 90 s by terminal: the big terminals send a coach out about every minute across their
//   routes), on simulation time (the game hour is a time of day preset, it does not run). Service SERVICE (05:30 to 23:30 game hour);
//   outside it regional coaches are off.
// - A coach reaching its terminal stop stands ALIGHT s (people get off), then leaves on the next slot: its stand is that wait, at most
//   ALIGHT + hw (under 2 min). Departures are only on the slots; arrivals are when the coach loop brings one in.
// - Bays for the citizens (npc/regional-crowd.js createTerminalFlow): scene.userData.tb, one per terminal stop edge, with the door point
//   on the pavement, the travel direction, the seconds to the next slot and the coach standing there (left = seconds to its departure).
export const TERMINALS = [
  { n: '동대구 고속버스터미널', lat: 35.8781, lon: 128.6293, hw: 60 },
  { n: '서부산 시외버스터미널', lat: 35.1648, lon: 128.9826, hw: 75 },
  { n: '부산 종합버스터미널', lat: 35.2836, lon: 129.0951, hw: 70 },
  { n: '광주 종합버스터미널', lat: 35.1600, lon: 126.8791, hw: 60 },
  { n: '대전 고속버스터미널', lat: 36.3505, lon: 127.4370, hw: 75 },
];
export const SERVICE = [5.5, 23.5], ALIGHT = 25, BAY_R = 1500;
export const inService = h => Number.isFinite(h) && h >= SERVICE[0] && h < SERVICE[1];
const ph = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 60; };
// next departure slot at or after t: slots at ph + k * hw
export const nextSlot = (t, hw, p = 0) => p + Math.ceil((t - p) / hw) * hw;
// the stand of a coach that reached its stop at time now: ALIGHT s, then the next slot
export const standFor = (now, hw, p = 0) => nextSlot(now + ALIGHT, hw, p) - now;
// regional stops for planRegionalCoaches, in world x, z
// r: the planner snaps these approximate places to a road edge within 120 m (regional stops: half width + 9 m)
export const terminalStops = O => TERMINALS.map(t => ({ x: (t.lon - O.lon) * O.kx, z: (O.lat - t.lat) * O.kz, name: t.n, r: 120 }));
// point and direction at distance s along an edge
export function pointAt(e, s) {
  const P = e.pts; let acc = 0;
  for (let j = 0; j + 3 < P.length; j += 2) {
    const dx = P[j + 2] - P[j], dz = P[j + 3] - P[j + 1], L = Math.hypot(dx, dz);
    if (acc + L >= s || j + 4 >= P.length) { const t = L ? Math.min(1, Math.max(0, (s - acc) / L)) : 0; return [P[j] + dx * t, P[j + 1] + dz * t, dx / (L || 1), dz / (L || 1)]; }
    acc += L;
  }
  return [P[0], P[1], 1, 0];
}

export function createTerminals() {
  const stats = { bays: 0, stands: 0, departures: 0, onSlot: 0, maxStand: 0 }, bays = new Map();
  let on = false;
  const meta = name => TERMINALS.find(t => t.n === name);
  return {
    stats, bays, on: () => on,
    stops: terminalStops,
    // after each regional plan: bays from the terminal stop edges (e.ts > 0)
    plan(edges, e0) {
      // New nearby bus lines can trigger a replan during boarding.
      const previous = new Map(bays);
      bays.clear();
      for (let i = e0; i < edges.length; i++) {
        const e = edges[i]; if (e.dead || !(e.ts > 0)) continue;
        const t = meta(e.tn), [x, z, fx, fz] = pointAt(e, e.ts), rx = -fz, rz = fx, out = (e.w || 7) / 2 + 1.8;
        const old = previous.get(e);
        if (old && old.name === e.tn && old.cx === x && old.cz === z) { bays.set(e, old); continue; }
        bays.set(e, { e, name: e.tn, hw: t?.hw || 90, p: ph(e.tn || ''), cx: x, cz: z, x: x + fx * 4.5 + rx * out, z: z + fz * 4.5 + rz * out, fx, fz, rx, rz, coach: null, tLeft: 0, left: -1 });
      }
      stats.bays = bays.size;
    },
    // A single kerb has one boarding queue. Keep a following coach behind
    // the first even if the passing logic chose another lane on approach.
    // At the departure slot the doors close, but the body still occupies
    // the bay until it actually pulls away.
    approach(ag, e) {
      const b = bays.get(e), c = b?.coach || b?.clearing, lead = c?.ag;
      if (!lead || !lead.active || lead.edge !== e || lead.spawnN !== c.n) return Infinity;
      if (lead === ag) return ag.maxSpeed; // already served, even if held at the exit
      if (!b.coach && lead.motion[0] - e.ts >= (lead.len + ag.len) * .5 + 1.5) return Infinity;
      const gap = lead.motion[0] - ag.motion[0] - (lead.len + ag.len) * .5 - 1.5;
      return gap < .1 ? 0 : gap * .8;
    },
    // coach dwell at its terminal stop (index.js, in place of busDwell's 20 to 30 s)
    dwell(ag, e, now) {
      const b = bays.get(e), d = b ? on ? standFor(now, b.hw, b.p) : ALIGHT /* the last arrivals only let people off */ : 20 + (((e.krSeed ?? e.id) * 13 + ag.slot * 7) % 11);
      ag._dw = d;
      if (b) { b.clearing = null; b.coach = { ag, t0: now, until: now + d, n: ag.spawnN }; stats.stands++; stats.maxStand = Math.max(stats.maxStand, d); }
      return d;
    },
    update(now, h, px, pz, scene) {
      on = inService(h);
      const L = [];
      for (const b of bays.values()) {
        const c = b.coach;
        if (c && (now >= c.until || !c.ag.active || c.ag.edge !== b.e || c.ag.spawnN !== c.n)) {
          if (now >= c.until - 0.5 && c.ag.active) { stats.departures++; const r = ((c.until - b.p) % b.hw + b.hw) % b.hw; if (r < 0.01 || r > b.hw - 0.01) stats.onSlot++; }
          b.clearing = c; b.coach = null;
        }
        b.tLeft = nextSlot(now, b.hw, b.p) - now; b.left = b.coach ? b.coach.until - now : -1; b.arr = b.coach ? now - b.coach.t0 : -1;
        // the standing coach's door (one door ahead of the front axle, kerb side) on the pavement edge, from where it really stands
        if (b.coach) { const m = b.coach.ag.motion, f = b.coach.ag.len * 0.4; b.dx = m[4] + m[7] * f - m[8] * 1.9; b.dz = m[6] + m[8] * f + m[7] * 1.9; } else b.dx = b.dz = NaN;
        if (on && Math.hypot(b.cx - px, b.cz - pz) < BAY_R) L.push(b);
      }
      if (scene?.userData) scene.userData.tb = L;
    },
    dispose(scene) { bays.clear(); if (scene?.userData) scene.userData.tb = []; },
  };
}
