// Stalls of the busy streets that really have them (거리 노점), by the count of the city and the press. Streets whose stalls were cleared stay
//   without: Gangnam-daero (43 taken away by January 2017, go.seoul.co.kr 20170105016019) and the food street of Konkuk University station
//   (all gone by November 2025, news.tf.co.kr/read/life/2299781.htm).
//   Hongdae: eight in a row by exit 9 of Hongik University station, food and clothes; the whole of Mapo-gu licenses twelve
//     (segye.com 20260412509006, April 2026). They stand on the edge of the side street with the customers on the pavement, and
//     cars keep to the rest of the street (traffic-ext/alleys.js).
//   Yeongjung-ro in Yeongdeungpo: 26 licensed steel booths of 2.1 x 1.6 m on 390 m, both sides (mediahub.seoul.go.kr/archives/1253445).
//   Cup rice street in Noryangjin: 23 booths of 2.8 x 2.15 m on the south pavement of Noryangjin-ro, from the entrance of Manyang-ro towards
//     Sayuksin park (mediahub.seoul.go.kr/archives/939349; count of 2022).
//   Estimates: which stall sells what, colours, the exact spots and the hours. The booths stay at night with their shutters down, the carts
//   and tables of Hongdae are taken away.
//   Draws none of its own: stall-field.js. Out of the main bundle (sign-extras.js).
import { kerbSpot } from './street-kiosks.js';
import { design, FORMS } from './stall-models.js';
import { stallField, obstacles, hits, hourOf, onGuide } from './stall-field.js';
import { inSeason } from './winter-stalls.js';
import { kstMD } from './winter-festa.js';

const { hypot, floor, round } = Math;
/** line: the middle of the street from start to end; side: 1 right of it, -1 left; gap: metres from one stall to the next at least; spread: over the whole length instead of in one row; sells: in turn,
 *  a pair is [in winter, in summer]; form: of all of them, or by what is sold */
export const TOWNS = [
  { id: 'hongdae', n: 8, at: [37.5559, 126.9231], line: [[37.556044, 126.922830], [37.555969, 126.922907], [37.555629, 126.923296]], side: -1, cls: 4, gap: 2.75, off: -1.55, clear: 1.9, road: true, corner: 8, rise: .55, hours: [12, 23], away: true,
    sells: ['tteok', 'hats', 'chicken', 'gear', ['hotteok', 'fruit'], 'socks', 'potato', 'gear'], forms: { hats: 'parasol', gear: 'parasol', socks: 'parasol' } },
  ...[-1, 1].map(side => ({ id: 'yeongjung' + (side > 0 ? 'E' : 'W'), n: 13, at: [37.51815, 126.9059], line: [[37.516640, 126.906511], [37.517009, 126.906341], [37.517478, 126.906103], [37.518316, 126.905672], [37.518632, 126.905514], [37.519587, 126.905026]], side, cls: 2, gap: 2.6, spread: true, off: .4, clear: 1.6, corner: 8, hours: [10, 22],
    sells: side < 0 ? ['tteok', 'socks', 'sundae', ['hotteok', 'tako'], 'hats', 'tteok', 'chicken', 'gear', 'sundae', 'egg', 'socks', 'tteok', 'fruit'] : ['sundae', 'gear', 'tteok', 'potato', 'socks', ['bung', 'tako'], 'tteok', 'hats', 'chicken', 'sundae', 'gear', 'tteok', 'egg'], form: 'booth' })),
  // off 0: booths 2.15 m deep stay on the kerb side of the yellow guide strip that is drawn 2.2 m from every kerb
  { id: 'noryangjin', n: 23, at: [37.51335, 126.94675], line: [[37.513701, 126.945281], [37.513584, 126.945803], [37.513449, 126.946403], [37.513350, 126.946868], [37.513224, 126.947469], [37.513107, 126.947967], [37.512998, 126.948239], [37.512899, 126.948670], [37.512782, 126.949191]], side: 1, cls: 2, gap: 3.2, spread: true, off: 0, clear: 1.6, corner: 8, hours: [9, 21.5],
    sells: ['rice', 'rice', 'tteok', 'rice', 'rice', 'sundae', 'rice', 'tako'], form: 'wide', paint: 0 },
];
const NEAR = 420; // metres from the middle of a street within which its stalls are looked for
export const openAt = (t, h) => h >= t.hours[0] && h < t.hours[1];
/** what the i-th stall of a street sells and looks like */
export function stallOf(t, i, winter, shut) {
  const s = t.sells[i % t.sells.length], sell = Array.isArray(s) ? s[winter ? 0 : 1] : s;
  let seed = 0; for (const c of t.id) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  return design(sell, (seed + i * 7) | 0, { ...(t.form || t.forms?.[sell] ? { form: t.form || t.forms[sell] } : {}), ...(t.paint != null ? { paint: t.paint } : {}), ...(shut ? { shut: 1 } : {}) });
}

export function createTownStalls(deps, scene) {
  const G = () => globalThis.__game, home = stallField(deps, scene), spots = new Map(), work = new Map(), shown = new Map(); let dead = false, exits = null;
  fetch(new URL('data/subway-stations.json', document.baseURI)).then(r => r.json()).then(j => { exits = (j.stations || []).flatMap(s => s.exits || []); }, () => { exits = []; });
  const toXZ = (lat, lon) => { const o = G().manifest.origin; return [(lon - o.lon) * o.kx, -(lat - o.lat) * o.kz]; };
  /** walks down the street and answers with the free spots, a few tries at a time */
  function* find(t, g) {
    const P = t.line.map(p => toXZ(...p)), out = [], at = [0]; for (let i = 1; i < P.length; i++) at.push(at[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const [mx, mz] = toXZ(...t.at), doors = exits.map(e => toXZ(e[0], e[1])).filter(e => hypot(e[0] - mx, e[1] - mz) < NEAR).map(e => [...e, 5]), avoid = [...obstacles(g), ...doors];
    let s = 0;
    while (s < at.at(-1) && out.length < t.n) {
      let i = 1; while (at[i] < s) i++;
      const k = (s - at[i - 1]) / (at[i] - at[i - 1]), dx = (P[i][0] - P[i - 1][0]) / (at[i] - at[i - 1]), dz = (P[i][1] - P[i - 1][1]) / (at[i] - at[i - 1]), x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k;
      const form = stallOf(t, out.length, true).form, [l] = FORMS[form], reach = t.cls > 2 ? 5 : 11;
      const b = kerbSpot(g, [x - dz * t.side * reach, z + dx * t.side * reach], FORMS[form], { cls: t.cls, near: 0, along: [0], off: t.off, clear: t.clear, corner: t.corner, rise: t.rise, road: t.road, tag: 'stall' });
      if (b === null) return null;
      const room = q => (l + FORMS[q[6]][0]) / 2 + t.gap - 2.4;
      if (b && !hits(avoid, b) && !onGuide(scene, b, 1) && out.every(q => hypot(q[0] - b[0], q[2] - b[2]) > room(q))) { b[6] = form; out.push(b); s = Math.max(s + t.gap, t.spread ? at.at(-1) * out.length / t.n : 0); } else s += .8;
      yield;
    }
    return out;
  }
  const loaded = (g, [x, z], r) => { for (let a = floor((x - r) / 500); a <= floor((x + r) / 500); a++) for (let b = floor((z - r) / 500); b <= floor((z + r) / 500); b++) if (!g.streamer.isChunkLoaded?.(a, b)) return false; return true; };
  const tick = setInterval(() => {
    const g = G(), p = g?.st?.pos; if (dead || !p || !exits || !g.manifest?.origin || !g.streamer?.collider?.kindAt) return;
    for (const t of TOWNS) {
      const c = toXZ(...t.at), d = hypot(c[0] - p.x, c[1] - p.z);
      if (d > NEAR * 1.4) { work.delete(t.id); spots.delete(t.id); if (shown.get(t.id)) { shown.delete(t.id); home.set(t.id); } continue; }
      if (!spots.has(t.id)) {
        if (d > NEAR || !(g.streetlights?.version > 0) || !loaded(g, c, 120)) continue;
        if (g.streamer.collider.warmAt?.(c[0], c[1], 2) === false) continue;
        const it = work.get(t.id) || find(t, g), t0 = performance.now(); work.set(t.id, it); let q; do q = it.next(); while (!q.done && performance.now() - t0 < 3);
        if (!q.done) return; work.delete(t.id); if (!q.value) continue; spots.set(t.id, q.value);
      }
      const h = hourOf(g), on = openAt(t, h), winter = inSeason(kstMD(g.news?.now?.() ?? Date.now())), key = `${on}${winter}`;
      if (shown.get(t.id) === key) continue; shown.set(t.id, key);
      home.set(t.id, on || !t.away ? spots.get(t.id).map((b, i) => ({ x: b[0], y: b[1] - .02, z: b[2], yaw: b[3], o: stallOf(t, i, winter, !on), solid: b[5], road: t.road })) : []);
    }
  }, 400);
  return { spots, dispose() { dead = true; clearInterval(tick); for (const t of TOWNS) home.set(t.id); home.release(); } };
}
