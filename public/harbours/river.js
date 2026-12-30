// Boarding at the Han river piers, out of the bundle; made and updated by ./runtime.js. The pontoons, link bridges and boats belong to
// public/hanriver/han-water.js: here they get floors and rails people can walk on, a sign with the state of the boat, and at the
// sightseeing boat's pier a ticket gate, steps and a gangplank up to the boat's side door.
// Step height, gate, fare and place of the sign are ESTIMATES, not a survey. At a river bus pier the fare is paid here; platforms, bars, planks and rooms: ../hanriver/bus-platforms.js, bus-aboard.js.
// Pier axes: +x along the pier (u), +z = the river side (t * side), y metres above the pontoon's deck. Draw calls: 2, for the nearest pier only.
import { boatGeo, kit, block, tube, poly, rail, PAINT, DECK, STEEL, RUBBER } from '../traffic-ext/boat-geometry.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { link, links, departures } from '../hanriver/boat-routes.js';
import { houseSolids } from '../hanriver/pier-houses.js';
import { platformSolids } from '../hanriver/bus-platforms.js';
const { hypot, abs, max, min, sin, cos, ceil, sign } = Math;

// River bus, won, every day of the week: Hankook Ilbo and Money Today, 29 September 2026. The 6,000 won for weekends is a plan for April 2027.
export const BUS_FARE = { adult: 3000, youth: 1800, child: 1100 };
/** The fare of the citizen the player is, by age (free under 6: an estimate, as on other buses) */
export const busFare = age => (!(+age >= 0) || age == null ? BUS_FARE.adult : age < 6 ? 0 : age <= 12 ? BUS_FARE.child : age <= 18 ? BUS_FARE.youth : BUS_FARE.adult);
export const FARE = 19000; // won, an adult's daytime cruise, estimated
const SEE = 170, WAY = 1.5, UP = 1.05, GAP = 1.3, CLOSE = 9, FACE = [640, 176], TALL = [640, 232]; // the board of a river bus pier has a line more, the fares
const EN = { 마곡: 'Magok', 망원: 'Mangwon', 여의도: 'Yeouido', 압구정: 'Apgujeong', 옥수: 'Oksu', 서울숲: 'Seoul Forest', 뚝섬: 'Ttukseom', 잠실: 'Jamsil' };

export { link, links };
const rect = (x0, x1, z0, z1, low, top, o) => ({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ...o }), thin = { in: true, see: true };
/** The bank is a slope, so the bridge can end in the air: a way on to the nearest ground at about its height, { k: length, y: end }, or null */
export function onward(l, ground) {
  let best = null; for (let k = 0; k <= 30; k += 1) { const y = ground(l.x + l.fx * (l.L + k), l.z + l.fz * (l.L + k)); if (!k && y > l.y1 - 0.3) return null; const c = abs(y - l.y1) + k * 0.04; if (y > 0.5 && (!best || c < best.c)) best = { k: max(2, k), y: y + 0.05, c }; if (y > l.y1) break; }
  return best;
}
/** Solids of a link bridge, ahead = from the pontoon to the land: its floor, ramps and stairs, and the rails along them */
export function bridgeSolids(l) {
  const P = [], n = l.q.length - 1; for (let k = 0; k < n; k++) { const [a, y] = l.q[k], [c, e] = l.q[k + 1]; P.push(rect(-1.3, 1.3, a - (k ? 0 : 0.3), c + (k === n - 1 ? 0.3 : 0), min(y, e) - 0.6, max(y, e), { rise: [a, y, c, e] })); for (const x of [-1.3, 1.3]) P.push(rect(x - 0.05, x + 0.05, a, c, min(y, e) - 0.6, max(y, e) + 1.1, { ...thin, rise: [a, y + 1.1, c, e + 1.1] })); }
  if (l.on) P.push(rect(-1.3, 1.3, l.L, l.L + l.on.k + 0.4, min(l.y1, l.on.y) - 0.6, max(l.y1, l.on.y), { rise: [l.L, l.y1, l.L + l.on.k, l.on.y] })); return P;
}
/** Solids of a pier: main (axes: ahead = +u, side = -t), and for a gate: stairs, plank, stop.
 *  side = +1 or -1, the river side in t; l = its link bridges, where the rail is open; g = gate { s, t, w } or null */
export function pierSolids({ a, b, side, l, g, cuts = [] }) {
  const main = [rect(-b, b, -a, a, -1.4, 0)], fence = (x0, z0, x1, z1) => { const w = 0.05; main.push(rect(min(x0, x1) - w, max(x0, x1) + w, min(z0, z1) - w, max(z0, z1) + w, 0, 1.1, { ...thin, guard: 0.6 })); };
  // rails round the pontoon, open at the bridge and at the gate. An edge is [fixed side, or fixed ahead]
  const gaps = []; for (const v of l) gaps.push(abs(abs(v.et) - b) < 0.01 ? ['s', -v.et, v.es, 1.5] : ['a', v.es, -v.et, 1.5]); if (g) gaps.push(['s', -g.t, g.s, g.w / 2]); for (const c of cuts) gaps.push(['s', -c.t, c.s, c.w / 2]);
  const run = (kind, at, half) => { const cuts = gaps.filter(q => q[0] === kind && abs(q[1] - at) < 0.05).map(q => [q[2] - q[3], q[2] + q[3]]).sort((p, q) => p[0] - q[0]); let c = -half; for (const [lo, hi] of [...cuts, [half, half]]) { if (lo > c + 0.2) kind === 's' ? fence(at, c, at, lo) : fence(c, at, lo, at); c = max(c, hi); } };
  for (const e of [-1, 1]) { run('s', e * b, a); run('a', e * a, b); }
  if (!g) return { main };
  // a landing in front of the gate, level with the boat's sill, and stairs along the edge up to it
  const d = -sign(g.s) || 1, x0 = b - 0.12 - WAY, x1 = b - 0.12, X = v => -side * v, h = g.w / 2, foot = g.s + d * (h + 2.6), S = (u0, u1, v0, v1, ...o) => rect(min(X(u0), X(u1)), max(X(u0), X(u1)), min(v0, v1), max(v0, v1), ...o);
  main.push(S(x0, x1, g.s - h, g.s + h, -0.2, UP), S(x0, x1, g.s + d * h, foot, -0.2, UP, { rise: [g.s + d * h, UP, foot, 0] }));
  main.push(S(x0 - 0.04, x0 + 0.04, g.s - h, g.s + h, 0, UP + 1.05, thin), S(x0, x1, g.s - d * h - 0.04, g.s - d * h + 0.04, 0, UP + 1.05, thin), S(x0 - 0.04, x0 + 0.04, g.s + d * h, foot, 0, 0, { ...thin, top: UP + 1, rise: [g.s + d * h, UP + 1, foot, 1] }));
  for (const e of [-1, 1]) main.push(S(x1 - 0.04, x1 + 0.04, g.s + e * 0.8, g.s + e * h, 0, UP + 1.05, thin));
  const plank = [S(x1 - 0.1, b + GAP + 0.35, g.s - 0.78, g.s + 0.78, UP - 0.12, UP), ...[-0.8, 0.8].map(e => S(x1, b + GAP, g.s + e - 0.04, g.s + e + 0.04, UP - 0.1, UP + 1, thin))];
  return { main, plank, closed: [S(x1 - 0.05, x1 + 0.05, g.s - 0.8, g.s + 0.8, UP, UP + 1.05, thin)], stop: [S(x0, x1, foot + d * 0.1, foot + d * 0.22, 0, 1.5, thin)], foot, d, x0, x1 };
}
/** Geometry in pier axes: signs, stairs, gate, plank. plank and arm = vertex ranges that turn about their hinges */
function build(q, list, side, b, at) {
  const G = kit(0), W0 = [0.84, 0.86, 0.87], NAVY = [0.03, 0.09, 0.2], ST = [0.45, 0.48, 0.5], YEL = [0.82, 0.5, 0.03], n = () => G.p.length / 3, boards = [], g = q.foot != null, half = 1.52 * (g ? FACE : TALL)[1] / 640, mid = 2.3 + half;
  const post = (x, z, ux, uz, y0, w) => { for (const e of [-1, 1]) tube(G, [[x + ux * e * w, y0, z + uz * e * w], [x + ux * e * w, y0 + 2.34 + 2 * half, z + uz * e * w]], 0.05, ST); };
  const l = list[0]; for (const l of list) { // over the way in from the shore, read from the bridge
    const x = l.es, z = l.et * side, along = abs(abs(l.et) - b) < 0.01, ox = along ? 0 : sign(l.es), oz = along ? sign(l.et) * side : 0, c = [x - ox * 0.25, mid, z - oz * 0.25]; post(c[0], c[2], along ? 1 : 0, along ? 0 : 1, 0, 1.55);
    block(G, c[0], 2.28, c[2], along ? 3.1 : 0.1, 2 * half + 0.044, along ? 0.1 : 3.1, NAVY); boards.push({ c: [c[0] + ox * 0.06, mid, c[2] + oz * 0.06], u: [oz * 1.52, -ox * 1.52], h: half });
  }
  if (l?.on) { // deck, beams and rails on from the end of the bridge to the bank
    const { k, y } = l.on, p = (d, w, h) => { const [x, z] = at(l.L + d, w); return [x, h, z]; }, y0 = l.y1;
    poly(G, [p(0, -1.3, y0), p(0, 1.3, y0), p(k, 1.3, y), p(k, -1.3, y)], ST, DECK, [0, 1, 0]);
    for (const w of [-1.3, 1.3]) { tube(G, [p(0, w, y0 - 0.15), p(k, w, y - 0.15)], 0.12, [0.05, 0.06, 0.07]); tube(G, [p(0, w, y0 + 1.1), p(k, w, y + 1.1)], 0.04, W0); const m = ceil(k / 2); for (let j = 1; j <= m; j++) { const h = y0 + (y - y0) * j / m; tube(G, [p(k * j / m, w, h), p(k * j / m, w, h + 1.1)], 0.03, W0); } }
    if (k > 3) for (const w of [-1, 1]) tube(G, [p(k * 0.45, w, (y0 + y) / 2 - 0.1), p(k * 0.45, w, (y0 + y) / 2 - 4)], 0.14, [0.05, 0.06, 0.07]);
  }
  if (!g) return { G, boards };
  const { foot, d, x0, x1, s, h } = q, m = (x0 + x1) / 2, w = x1 - x0;
  block(G, s, UP - 0.1, m, 2 * h, 0.1, w, ST, DECK); for (const a of [-1, 1]) for (const z of [x0 + 0.08, x1 - 0.08]) block(G, s + a * (h - 0.08), 0, z, 0.1, UP - 0.1, 0.1, ST, STEEL);
  const N = 6; for (let k = 0; k < N; k++) { const f = (k + 0.5) / N; block(G, foot + (s + d * h - foot) * f, UP * (k + 1) / (N + 1) - 0.05, m, 2.6 / N + 0.02, 0.05, w - 0.08, ST, DECK); block(G, foot + (s + d * h - foot) * k / N, UP * (k + 1) / (N + 1) - 0.045, m, 0.04, 0.05, w - 0.08, YEL); }
  for (const z of [x0, x1]) { tube(G, [[foot, 0.02, z], [s + d * h, UP - 0.08, z]], 0.06, ST, STEEL); tube(G, [[foot, 0, z], [foot, 1, z], [s + d * h, UP + 1.05, z], [s + d * h, UP, z]], 0.03, W0); }
  rail(G, [[s + d * h, UP, x0], [s - d * h, UP, x0], [s - d * h, UP, x1]], 1.05, W0, { step: 1.1, bars: 3 }); for (const e of [-1, 1]) rail(G, [[s + e * 0.8, UP, x1], [s + e * h, UP, x1]], 1.05, W0, { step: 1, bars: 3 });
  // gate at the foot of the stairs, with the sign over it
  const gx = foot + d * 0.16; for (const z of [x0, x1]) { block(G, gx, 0, z, 0.3, 1.1, 0.14, NAVY); tube(G, [[gx, 1.1, z], [gx, 3.1, z]], 0.045, ST); }
  block(G, gx, 2.5, m, 0.1, 0.62, w + 0.14, NAVY); boards.push({ c: [gx + d * 0.06, 2.81, m], u: [0, -d * (w / 2 + 0.05)], h: (w / 2 + 0.05) * 0.275 });
  const a0 = n(); block(G, gx, 0.92, m, 0.06, 0.1, w - 0.1, [0.8, 0.06, 0.05]); const arm = [a0, n()], p0 = n(), z1 = b + GAP + 0.3;
  block(G, s, UP - 0.1, (x1 + z1) / 2, 1.5, 0.1, z1 - x1, [0.5, 0.52, 0.53], DECK); for (const e of [-1, 1]) { for (const y of [0.5, 0.98]) tube(G, [[s + e * 0.78, UP + y, x1], [s + e * 0.78, UP + y, b + GAP]], 0.025, W0); for (const z of [x1 + 0.05, b + GAP]) tube(G, [[s + e * 0.78, UP, z], [s + e * 0.78, UP + 0.98, z]], 0.025, W0); }
  for (let z = x1 + 0.3; z < z1; z += 0.35) block(G, s, UP, z, 1.4, 0.02, 0.05, YEL); block(G, s, UP - 0.16, z1 - 0.05, 1.5, 0.08, 0.1, [0.04, 0.04, 0.045], RUBBER);
  return { G, boards, arm, plank: [p0, n()], armHinge: [0.97, x1], hinge: [UP, x1] };
}

const short = n => /한강버스 (.+)선착장/.exec(n)?.[1] || n, hm = t => String(t / 3600 | 0).padStart(2, '0') + ':' + String((t / 60 | 0) % 60).padStart(2, '0');
/** What the board of a river bus pier says: minutes to the next boat each way, or when the first one goes */
export function busLine(i, H) {
  const bus = H.boats?.routes?.bus, t = H.boats?.time?.(); if (!bus || !(t >= 0)) return '';
  const D = departures(bus, i, t), go = D.filter(d => d.t !== null && d.t - t < 5400).sort((a, b) => a.t - b.t), first = hm(min(...D.map(d => d.first)));
  return go.length ? go.map(d => `${short(H.piers[d.to].name)}행 ${max(1, ceil((d.t - t) / 60))}분 뒤`).join('  ') : D.some(d => d.t !== null) ? `첫 배 ${first}` : `오늘 운항 끝, 첫 배 ${first}`;
}

const fmt = n => n.toLocaleString('en-US'), money = Object.values(BUS_FARE).map(n => fmt(n) + '원');
/** Where to ask for the fares: on the pontoon, a step in from the first bridge [side, up, ahead] */
export const fareSpot = (l, a, b) => { const along = abs(abs(l.et) - b) < 0.01; return [-(along ? l.et - sign(l.et) * 1.3 : l.et), 0, along ? l.es : l.es - sign(l.es) * 1.3]; };

export function createRiver({ THREE, scene, mat, say, tr, pay }) {
  const G = () => globalThis.__game; let data = null, asked = false, cur = null, wait = 0, ticket = false, busy = false;
  const drop = () => { if (!cur) return; const r = solidsOf(); for (const b of cur.bodies) r?.remove(b); for (const m of [cur.mesh, cur.sign]) { scene.remove(m); m.geometry.dispose(); } cur.tex.dispose(); cur.sign.material.dispose(); cur = null; };
  const boatOf = c => { const B = G().hanWater?.boats; if (!B?.state) return null; let best = null; for (let i = 0; i < B.count; i++) { const s = B.state(i); if (s.pier === c.i) best = s; } return best; };
  const mins = s => max(1, ceil(s / 60)), open = c => { const s = boatOf(c); return !!s && s.left > CLOSE; };
  const label = c => (ticket ? tr(open(c) ? '승선권 있음, 지금 타세요' : '승선권 있음, 유람선을 기다리세요') : tr('유람선 승선권 사기 {n}원', { n: FARE.toLocaleString('en-US') }));
  async function buy(c) {
    if (busy) return; if (ticket) { say(open(c) ? '승선권이 있어요. 문을 지나 계단으로 올라가 타세요.' : '승선권이 있어요. 유람선이 들어오면 문이 열려요.'); return; }
    busy = true; try { if (await pay(FARE, '유람선 승선권')) { ticket = true; say('유람선 승선권을 샀어요. 문을 지나 계단으로 올라가 타세요.'); } } finally { busy = false; }
  }
  // river bus: the fare is paid at the foot of the ramp, the bar there opens (../hanriver/bus-aboard.js)
  const fares = () => tr('한강버스 요금: 어른 {a}원, 청소년 {y}원, 어린이 {c}원.', { a: fmt(BUS_FARE.adult), y: fmt(BUS_FARE.youth), c: fmt(BUS_FARE.child) });
  const times = i => { const v = busLine(i, G().hanWater).split('  ').filter(Boolean).map(v => tr(v)).join(', '); return v && v + '.'; }, fareNow = () => busFare(G()?.npc?.life?.n?.age);
  async function tap(i) {
    const B = G().hanWater?.boarding; if (!B || busy) return; if (B.paid) { say('요금을 이미 냈어요. 차단봉을 지나 배를 타세요.'); return; }
    const n = fareNow(); busy = true; try { if (!n || await pay(n, '한강버스 요금')) { B.paid = true; say([tr('한강버스 요금 {n}원을 냈어요. 배가 닿아 발판이 내려오면 타세요.', { n: fmt(n) }), times(i)].filter(Boolean).join(' ')); } } finally { busy = false; }
  }
  function lay(i, p, q) {
    const reg = solidsOf(); if (!reg || p.shore && !G().streamer?.hasTerrainAt?.(p.shore[0], p.shore[1])) return; const a = q.hl, b = q.hw, L = links(p, a, b, q.top), l = L[0], rel = L.map(l => { const on = l.mapped ? null : onward(l, G().heightAt); return { ...l, y0: l.y0 - q.top, y1: l.y1 - q.top, q: l.q.map(([d, y]) => [d, y - q.top]), on: on && { ...on, y: on.y - q.top } }; }), S = pierSolids({ a, b, side: q.side, l: rel, g: q.gate, cuts: q.gate ? [] : q.gaps }), [ux, uz] = p.u;
    const B = build(q.gate ? { ...S, s: q.gate.s, h: q.gate.w / 2 } : {}, rel, q.side, b, (d, w) => { const x = l.x + l.fx * d - l.fz * w - q.x, z = l.z + l.fz * d + l.fx * w - q.z; return [x * p.u[0] + z * p.u[1], (z * p.u[0] - x * p.u[1]) * q.side]; });
    // mirrored for a river side of -1: turn the winding over with it
    if (q.side < 0) { const { p: P, n: N, i: I } = B.G; for (let k = 2; k < P.length; k += 3) { P[k] = -P[k]; if (N) N[k] = -N[k]; } for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]]; }
    const mesh = new THREE.Mesh(boatGeo(THREE, B.G), mat); mesh.name = 'river-pier-boarding'; mesh.castShadow = mesh.receiveShadow = true;
    const cv = document.createElement('canvas'); [cv.width, cv.height] = q.gate ? FACE : TALL; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace ?? 'srgb'; tex.anisotropy = 4;
    const P = [], uv = [], ix = []; for (const { c, u, h } of B.boards) { const o = P.length / 3; for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const k = e * q.side; P.push(c[0] + u[0] * k, c[1] + h * f, (c[2] + u[1] * k) * q.side); uv.push((e + 1) / 2, (f + 1) / 2); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const sg = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sg.name = 'river-pier-sign';
    for (const m of [mesh, sg]) { m.position.set(q.x, q.top, q.z); m.rotation.y = q.yaw; scene.add(m); m.updateMatrixWorld(); }
    const put = parts => { const o = reg.add(parts); reg.move(o, q.x, q.top, q.z, ux, uz); return o; }, main = put(S.main), bodies = [main]; if (q.house) { const o = reg.add([...houseSolids(q.house), ...platformSolids(q.platforms || [])]); reg.move(o, q.x, q.top, q.z, ux * q.side, uz * q.side); bodies.push(o); }
    for (const l of rel) { const o = reg.add(bridgeSolids(l)); reg.move(o, l.x, q.top, l.z, l.fx, l.fz); bodies.push(o); }
    const c = { i, q, p, S, B, mesh, sign: sg, cv, tex, bodies, face: '', lift: -1, arm: -1, out: 1, up: 0 };
    if (q.gate) {
      c.plank = put(S.plank); c.closed = put(S.closed); c.stop = put(S.stop); bodies.push(c.plank, c.closed, c.stop); c.pos = mesh.geometry.attributes.position; c.rest = c.pos.array.slice(); c.pos.setUsage?.(THREE.DynamicDrawUsage);
      main.spots = [{ at: [-q.side * (S.x0 + S.x1) / 2, 0, S.foot + S.d * 1.1], r: 1.9, icon: '🎫', get label() { return label(c); }, run: () => buy(c) }];
    }
    if (q.kind === 'bus' && l) main.spots = [{ at: fareSpot(l, a, b), r: 2.4, icon: '⛴️', get label() { return tr('한강버스 요금과 시간 보기'); }, run: () => say([fares(), times(i)].filter(Boolean).join(' ')) },
      ...(q.platforms || []).map(o => ({ at: [-(o.z0 + o.z1) / 2 * q.side, 0, (o.foot + o.d * 1.1) * q.side], r: 1.9, icon: '🎫', get label() { return tr(G().hanWater?.boarding?.paid ? '요금 냄, 차단봉을 지나 타세요' : '한강버스 타기 {n}원', { n: fmt(fareNow()) }); }, run: () => tap(i) }))];
    cur = c;
  }
  function pose(c, lift, arm) { // plank up (1) about its landing end, arm up (1) about its river end; both turn in the plane y, z
    if (c.lift === lift && c.arm === arm) return; const a = c.pos.array, r = c.rest, e = c.q.side, turn = ([i0, i1], [hy, hz], ang) => { const s = sin(ang), k = cos(ang); for (let i = i0 * 3; i < i1 * 3; i += 3) { const y = r[i + 1] - hy, z = r[i + 2] * e - hz; a[i + 1] = hy + y * k + z * s; a[i + 2] = (hz + z * k - y * s) * e; } };
    if (c.lift !== lift) turn(c.B.plank, c.B.hinge, lift * 1.2); if (c.arm !== arm) turn(c.B.arm, c.B.armHinge, -arm * 1.45); c.lift = lift; c.arm = arm; c.pos.needsUpdate = true;
  }
  function draw(c) {
    const s = boatOf(c), cruise = c.q.kind === 'cruise', place = /한강버스 (.+)선착장/.exec(c.q.name)?.[1], title = cruise ? '한강 유람선 타는 곳' : c.q.name;
    const [line, col] = cruise ? (s ? (s.left > CLOSE ? [`타는 중, ${mins(s.left)}분 뒤 출항`, '#65f3c1'] : ['곧 출항', '#ffcf5c']) : ['배가 오는 중', '#ffcf5c']) : [busLine(c.i, G().hanWater), s && s.left < 360 ? '#65f3c1' : '#ffcf5c']; if (c.face === line) return; c.face = line;
    const x = c.cv.getContext('2d'), [w, h] = [c.cv.width, c.cv.height], t = (v, y, z, f) => { x.font = `bold ${z}px sans-serif`; x.fillStyle = f; x.fillText(v, w / 2, y, w - 24); };
    x.fillStyle = '#0b2344'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; t(title, 44, 46, '#fff'); t(cruise ? 'Han River Cruise' : `Hangang Bus ${EN[place] || ''} Pier`, 88, 22, '#b9d2ee'); x.fillStyle = '#081a30'; x.fillRect(0, 108, w, h - 108); t(line, 143, 40, col); if (!cruise) { x.fillStyle = '#e8eef5'; x.fillRect(0, 178, w, h - 178); t(`요금  어른 ${money[0]}  청소년 ${money[1]}  어린이 ${money[2]}`, 206, 30, '#0b2344'); } c.tex.needsUpdate = true;
  }
  const api = {
    get current() { return cur; }, get ticket() { return ticket; }, buy: () => cur && buy(cur),
    update(dt, P) {
      const H = G()?.hanWater; if (!H?.piers?.length || H.piers[0].top == null) return;
      wait -= dt; if (wait <= 0) {
        wait = 0.8; let best = -1, bd = SEE; H.piers.forEach((p, i) => { const d = hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = i; } });
        if (best < 0) drop(); else if (!data) { if (!asked) { asked = true; fetch(new URL('../data/hangang-water.json', import.meta.url).href).then(r => r.json()).then(d => { data = d.piers; }).catch(e => { asked = false; console.warn('[harbours] river', e); }); } }
        else if (cur?.i !== best) { drop(); lay(best, data[best], H.piers[best]); }
        if (cur) draw(cur);
      }
      const c = cur; if (!c?.plank) return; const S = c.S, on = open(c), S0 = G().st, dx = P.x - c.q.x, dz = P.z - c.q.z, [ux, uz] = c.p.u, s = dx * ux + dz * uz, t = (dz * ux - dx * uz) * c.q.side, up = P.y - c.q.top;
      // the gate opens to a ticket, and to anyone who comes from the boat
      const inner = t > S.x0 - 0.3 && (s - S.foot) * S.d < 0.2, close = abs(s - S.foot) < 3.5 && abs(t - (S.x0 + S.x1) / 2) < 2.2, pass = on && ticket || inner && t < c.q.hw + 1;
      c.out += max(-dt / 2, min(dt / 2, (on ? 0 : 1) - c.out)); c.up += max(-dt / 0.6, min(dt / 0.6, (pass && close ? 1 : 0) - c.up)); pose(c, c.out, c.up);
      const down = c.out < 0.05; if (c.plank.on && !down && S0?.mode === 'walk' && t > S.x1 - 0.1 && t < c.q.hw + GAP && abs(s - c.q.gate.s) < 0.9 && up > 0.5) { const v = (S.x0 + S.x1) / 2 * c.q.side; S0.pos.x = c.q.x + ux * c.q.gate.s - uz * v; S0.pos.z = c.q.z + uz * c.q.gate.s + ux * v; }
      c.plank.on = down; c.closed.on = !down; c.stop.on = !pass;
      if (ticket && t > c.q.hw + GAP + 1 && t < c.q.hw + 16 && up > 0.5) ticket = false; // used: on board
    },
    dispose: drop,
  };
  return api;
}
