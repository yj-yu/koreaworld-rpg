// The simulated shooting with three screens at the reserve training centre: who comes out where and when, what stops a shot, points. No page, no THREE.
// From published reports: pictures on three sides, places in the city (한남대교, 서초역, 코엑스), opponents to be told from civilians, a rifle that kicks,
// a vest that shakes when one is hit, taking cover and changing the magazine. How long, how many and the pass mark are made for the game (추정).
// Everybody here is a drawing on a screen. Nobody is hurt: who is hit sits down and fades.
export const MAG = 10, MAGS = 3, FOES = 14, CIVILIANS = 5, PASS = 60, EYE = 1.5, LOW = .72, CHANGE = 1.7, UP = .45, STAY = 5.2, FIRST = 2.1, AGAIN = 1.7, TALL = 1.74, GIRTH = .27;
const { hypot, min, max, floor, round, abs, atan2 } = Math;
export const dice = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Who comes out when. place: { spots: [{ hide, show }], walks: [[x0, z0, x1, z1]] }. Two never share a spot */
export function plan(place, seed) {
  const r = dice(seed), out = [], free = place.spots.map(() => 0), ways = place.walks.map(() => 0); let t = 2.5;
  const pick = (list, at, stay) => { const open = list.map((_, i) => i).filter(i => list[i] <= at); if (!open.length) return -1; const i = open[floor(r() * open.length)]; list[i] = at + stay; return i; };
  for (let i = 0; i < FOES;) { const spot = pick(free, t, UP * 2 + STAY + 2); if (spot < 0) { t += 1; continue; } out.push({ foe: true, at: t, spot }); t += i % 3 === 1 ? 1.1 : 4.2 + r() * 1.6; i++; }
  for (let i = 0; i < CIVILIANS; i++) { const at = 5 + (t - 9) * (i + .2 + r() * .5) / CIVILIANS, way = pick(ways, at, 9); if (way >= 0) out.push({ foe: false, at, way, back: r() < .5 }); }
  return out.sort((a, b) => a.at - b.at);
}
/** First thing on the way of a ray, 1e9 when nothing. blocks: [x0, z0, x1, z1, top, bottom = 0] */
export function wallAt(blocks, o, d) {
  let best = 1e9;
  for (const [x0, z0, x1, z1, top, low = 0] of blocks) {
    let a = 0, b = best;
    for (const [p, v, lo, hi] of [[o.x, d.x, x0, x1], [o.y, d.y, low, top], [o.z, d.z, z0, z1]]) {
      if (abs(v) < 1e-9) { if (p < lo || p > hi) b = -1; continue; }
      const q = (lo - p) / v, w = (hi - p) / v; a = max(a, min(q, w)); b = min(b, max(q, w));
    }
    if (a < b && a > 0) best = a;
  }
  return best;
}
/** How far along a ray it passes somebody who stands at x, z, or null */
export function bodyAt(o, d, x, z, tall = TALL, girth = GIRTH) {
  const h = d.x * d.x + d.z * d.z; if (h < 1e-9) return null; const t = ((x - o.x) * d.x + (z - o.z) * d.z) / h; if (t <= 0) return null;
  const y = o.y + d.y * t; return hypot(o.x + d.x * t - x, o.z + d.z * t - z) < girth && y > 0 && y < tall ? t : null;
}
const lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
export function createDrill(place, seed) {
  const list = plan(place, seed), r = dice(seed + 9), people = []; let next = 0;
  const S = { t: 0, people, down: 0, gone: 0, wrong: 0, hits: 0, shots: 0, good: 0, mag: MAG, mags: MAGS - 1, change: 0, over: false, cover: false, said: [], list };
  /** said: what happened in this step, 'loaded' or ['hit' | 'shot', who, zone] */
  S.step = (dt, cover) => {
    S.said.length = 0; if (S.over) return; S.t += dt; S.cover = cover;
    if (S.change > 0 && (S.change -= dt) <= 0) { S.change = 0; S.mag = MAG; S.said.push('loaded'); }
    while (next < list.length && list[next].at <= S.t) { const q = list[next++]; people.push({ ...q, id: next, age: 0, x: 0, z: 0, yaw: 0, up: 0, state: 'on', out: 0, fire: FIRST + r() * .8, flash: 0, walk: 0 }); }
    for (let i = people.length - 1; i >= 0; i--) {
      const p = people[i]; p.age += dt; p.flash = max(0, p.flash - dt);
      if (p.state === 'down') { if ((p.out += dt) > 1.6) people.splice(i, 1); continue; }
      if (p.foe) {
        const { hide, show } = place.spots[p.spot], k = p.age < UP ? ease(p.age / UP) : p.age < UP + STAY ? 1 : 1 - ease(min(1, (p.age - UP - STAY) / UP));
        p.x = lerp(hide[0], show[0], k); p.z = lerp(hide[1], show[1], k); p.yaw = atan2(-p.x, -p.z); p.walk = k < 1 ? p.age * 9 : 0; p.up = k;
        if (k === 1 && p.age > UP + p.fire) { p.fire += AGAIN; p.flash = .07; const hit = !cover && r() < .55; if (hit) S.hits++; S.said.push(hit ? ['hit', p, floor(r() * 3)] : ['shot', p]); }
        if (p.age > 2 * UP + STAY) { S.gone++; people.splice(i, 1); }
      } else {
        const w = place.walks[p.way], [a, b, c, e] = p.back ? [w[2], w[3], w[0], w[1]] : w, k = p.age * 2.1 / hypot(c - a, e - b);
        p.x = lerp(a, c, k); p.z = lerp(b, e, k); p.yaw = atan2(c - a, e - b); p.walk = p.age * 7; if (k >= 1) people.splice(i, 1);
      }
    }
    if (next >= list.length && !people.length) S.over = true;
  };
  /** o, d in metres of the room. null when no round left, else 'miss', 'foe' or 'civilian' */
  S.shoot = (o, d) => {
    if (S.over || S.cover || S.change || !S.mag) return null; S.mag--; S.shots++; let best = null, far = wallAt(place.blocks, o, d);
    for (const p of people) if (p.state === 'on') { const t = bodyAt(o, d, p.x, p.z, p.foe ? 1.05 + (TALL - 1.05) * p.up : TALL); if (t != null && t < far) { far = t; best = p; } }
    if (!best) return 'miss'; best.state = 'down'; best.out = 0; if (best.foe) { S.good++; S.down++; return 'foe'; } S.wrong++; return 'civilian';
  };
  S.reload = () => { if (S.over || S.change || !S.mags || S.mag === MAG) return false; S.mags--; S.change = CHANGE; S.mag = 0; return true; };
  S.empty = () => !S.mag && !S.mags && !S.change;
  return S;
}
/** 70 for the opponents stopped, 20 for not being hit, 10 for rounds that count; 15 off for each civilian */
export function judge(s) {
  const score = max(0, min(100, round(70 * s.down / FOES + (s.shots ? max(0, 20 - 5 * s.hits) + 10 * s.good / s.shots : 0) - 15 * s.wrong)));
  return { score, pass: score >= PASS, down: s.down, foes: FOES, hits: s.hits, wrong: s.wrong, shots: s.shots };
}
