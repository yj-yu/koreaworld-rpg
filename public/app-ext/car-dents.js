// 번들 밖 모듈(public/app-ext/fleet.js가 부름)
// 부딪힌 자리의 차체가 찌그러진다. 맞은 방향, 자리, 세기를 자국 하나로 적어 두고, 보이는 형상의 정점을 그만큼 옮긴다.
// 원래 형상은 그대로 두고 찌그러진 사본만 그리므로 그리기 횟수가 늘지 않고, 고치면 바로 원래 모습이 된다.
// 깊이: 고정 벽 충돌에서 남는 눌림은 빠르기에 비례한다. 소형차 급(축거 2.6~2.8 m) CRASH 계수로 v0 = 3.16 m/s 까지는 남지 않고
//   그 뒤로 1 m/s 마다 1/22 m (arXiv physics/0511127 표 2). 닿은 폭이 좁으면 받치는 폭도 좁아 깊어진다(강성이 폭에 비례, 같은 글).
//   옆면의 깊이 한도, 큰 차의 값, 주름의 크기와 간격은 추정이다. 실제로는 부품이 떨어지지만 여기서는 휘기만 한다.
// 유리: 옆과 뒤 유리는 창틀이 눌리면 한 장이 통째로 잘게 갈라지고, 앞유리는 앞을 세게 받으면 금이 간다. 한국 차는 대부분 틴팅 필름이 붙어 있어 대부분 하얗게 붙어 있고 일부만 떨어진다(glass-bits.js). 깨지는 세기는 추정이다.
import { findWheels } from './fleet-wheels.js';
import { scarred } from './scooter-scars.js';
import { spill } from './glass-bits.js';

const { min, max, abs, sqrt, hypot, sin, floor, round } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = t => (t = clamp(t, 0, 1)) * t * (3 - 2 * t);
export const V0 = 3.16, B1 = 22, MOST = 6; // 자국은 여섯 개까지, 넘으면 얕은 것부터 잊는다

/** 남는 눌림(m). v 부딪힌 빠르기(m/s), part 닿은 폭이 차 폭에서 차지하는 몫, heavy 버스와 큰 트럭, side 옆면 */
export const crushDepth = (v, part = 1, heavy = false, side = false) =>
  min(side ? .13 : heavy ? .34 : .5, max(0, v - V0) / B1 / sqrt(clamp(part, .16, 1)));

/** 바퀴 앞뒤로 눌릴 수 있는 깊이 [앞, 뒤]. 실제로도 짧은 차는 바퀴와 엔진이 버텨 덜 눌린다 */
export function overhang(model, spec) {
  const w = findWheels(model)?.wheels; if (!w) return [.5, .5];
  const f = max(...w.map(k => k.z + k.r)), r = max(...w.map(k => k.r - k.z)), at = v => clamp(spec.length / 2 - v + .02, .1, .5);
  return [at(f), at(r)];
}

/**
 * 자국 하나를 list 에 더한다. x, z 는 차 안의 자리(왼쪽 +, 앞 +), ox, oz 는 차에서 바깥을 보는 방향, half 는 닿은 폭의 절반.
 * 같은 자리를 또 박으면 새로 생기는 대신 깊어진다(든 힘이 더해지므로 제곱의 합). 달라진 것이 없으면 false.
 */
export function addDent(list, spec, v, { x, z, ox, oz, half }, room = [.5, .5]) {
  const heavy = spec.length > 6 || spec.kind === 'bus', side = abs(ox) > abs(oz), wide = side ? spec.length : spec.width;
  const w = min(half ?? wide / 2, wide / 2), cap = side ? .13 : min(room[+(oz < 0)], heavy ? .34 : .5), d = min(cap, crushDepth(v, 2 * w / wide, heavy, side));
  if (d < .012) return false;
  const old = list.find(k => k.ox * ox + k.oz * oz > .9 && abs((k.x - x) * oz - (k.z - z) * ox) < max(.35, min(k.w, w) * .6));
  if (old) {
    const deep = min(cap, hypot(old.d, d)); if (deep - old.d < .008) return false;
    old.d = deep; old.w = max(old.w, w); old.v = max(old.v, v); return true;
  }
  list.push({ x, z, ox, oz, w, d, v, seed: (list.length * 2.399 + x * 3.1 + z * 1.7) % 6.283, s: null, sill: heavy && side, stiff: /장갑/.test(spec.name) }); // 장갑차의 방탄 유리는 틀이 뒤틀려도 산산이 갈라지지 않는다
  if (list.length > MOST) list.splice(list.indexOf(list.reduce((a, b) => (b.d < a.d ? b : a))), 1);
  return true;
}

/** 자국이 난 면이 차 가운데에서 얼마나 떨어져 있는가. 앞이 둥글고 모서리가 깎인 차도 실제로 닿은 데서부터 눌린다 */
export function seat(list, position, spec) {
  for (const k of list) {
    if (k.s != null || k.tip) continue;
    let s = -9; const t0 = k.x * k.oz - k.z * k.ox;
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i); if (y < .3 || y > 1.05) continue;
      const x = position.getX(i), z = position.getZ(i);
      if (abs(x * k.oz - z * k.ox - t0) < k.w + .08) s = max(s, x * k.ox + z * k.oz);
    }
    k.s = s > 0 ? s : abs(k.ox) * spec.width / 2 + abs(k.oz) * spec.length / 2;
  }
}

const SKIN = .05; // 겉면에 겹쳐 붙은 판(유리, 띠, 등)은 두께째 함께 밀린다. 사이가 좁아지면 뒤판이 비쳐 나온다
const reach = k => max(.42, k.d * 2.3) + SKIN; // 눌림이 번지는 깊이
const out = [0, 0, 0, 0]; // 옮긴 자리와, 얼마나 심하게 눌렸는가 0..1
const fold = v => 1 - 2 * abs(((v % 2) + 2) % 2 - 1); // 종이를 접은 듯 각진 물결 -1..1
/** 자국 list 가 점 (x, y, z)를 옮긴 자리 */
export function press(list, x, y, z, high = false) {
  out[3] = 0;
  for (const k of list) {
    const u = k.s - x * k.ox - z * k.oz, L = reach(k);
    if (u >= L || u < -.6) continue;
    const t = (x - k.x) * k.oz - (z - k.z) * k.ox, fade = .3 + k.d * .9, across = 1 - ease((abs(t) - k.w) / fade);
    if (across <= 0) continue;
    const top = k.sill ? 1 - ease((y - .95) / .35) : high ? 1 - .5 * ease((y - 1.5) / 1.4) : 1 - .85 * ease((y - .8) / .55), q = 1 - max(0, u - SKIN) / (L - SKIN), a = across * top;
    // 버스와 큰 트럭의 옆면은 창 아래만 눌린다(sill). 긴 창틀과 그 뒤의 벽은 겹친 판이라 함께 눌리면 벽이 비쳐 나온다
    // 판이 접히며 생기는 주름: 가로 방향 접힘 둘과 비스듬한 접힘 하나
    const f = fold(t * 2.9 + y * .8 + k.seed) * .5 + fold(y * 3.7 + t * 1.3 + k.seed * 2) * .35 + fold(u * 5.6 - t * 1.9 + k.seed) * .45;
    const push = k.d * q * q * a + min(high ? .009 : .04, k.d * .2) * f * sqrt(q) * a;
    out[3] = max(out[3], a * q * min(1, k.d / .14));
    x -= k.ox * push; z -= k.oz * push;
    // 눌린 만큼 갈 곳이 없는 판은 위로 솟는다(보닛, 트렁크 뚜껑)
    if (abs(k.oz) > .7) y += min(.13, k.d * .34) * a * sin(Math.PI * clamp(u / L, 0, 1)) * ease((y - .55) / .3) * (1 + .35 * f);
  }
  out[0] = x; out[1] = y; out[2] = z;
  return out;
}

const touches = (list, x, z, slack) => list.some(k => {
  const u = k.s - x * k.ox - z * k.oz;
  return u < reach(k) + slack && abs((x - k.x) * k.oz - (z - k.z) * k.ox) < k.w + .3 + k.d * .9 + slack;
});

// 트럭과 버스의 옆 유리는 눌리는 자리보다 높아 창틀이 직접 눌리지 않는다. 아래 판이 받은 충격으로 틀이 뒤틀려 깨진다. 유리가 높을수록 세게 받아야 한다(추정)
const twisted = (list, x, y, z) => list.some(k => abs(k.ox) > .7 && !k.stiff && k.v >= 5 + 8 * max(0, y - 1.1) && touches([k], x, z, 0));
const SCREEN = 13, CELL = [0, .075, .12]; // 앞유리에 금이 가는 빠르기(m/s), 갈라진 조각의 가장 긴 변(m)
const noise = (a, b, c) => { const v = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - floor(v); };
// 유리 표시가 없는 소형 트럭의 차체와, 표시 자리(aCoat)가 아예 없는 그 문과 앞유리는 색으로 안다(빨강이 초록의 절반인 어두운 청록, src/fleet/exterior.js)
const glassOf = ({ attributes: { position: p, aCoat: K, color: C } }, ay) => i => { const k = K ? K.getX(i) : 0; if (k) return k === 2; const g = C.getY(i), q = C.getX(i); return g > .004 && g < .17 && abs(g - C.getZ(i)) < .0006 && q > g * .4 && q < g * .64 && p.getY(i) + ay > .9; };
/** 깨질 유리의 정점 표시. 1 옆과 뒤(강화 유리), 2 앞유리. 한 장이 통째로 깨진다. 깨질 것이 없으면 null */
export function brokenPanes(geo, list, [ax, ay, az] = [0, 0, 0]) {
  const { position: p, normal: N, color: C } = geo.attributes; if (!N || !C) return null;
  const isGlass = glassOf(geo, ay);
  const front = list.some(k => k.oz > .9 && k.v >= SCREEN), n = p.count; let any = false;
  const seed = new Uint8Array(n); // 깨지기 시작하는 정점
  for (let i = 0; i < n; i++) {
    if (!isGlass(i)) continue;
    const x = p.getX(i) + ax, y = p.getY(i) + ay, z = p.getZ(i) + az;
    if (front && N.getZ(i) > .3 && abs(N.getX(i)) < .5 && z > 0) any = seed[i] = 3; // 닿지 않아도 충격으로
    else if (touches(list, x, z, 0)) { press(list, x, y, z); const q = N.getZ(i) > .3 && abs(N.getX(i)) < .5 && z > 0 ? 2 : 1; if (out[3] > (q > 1 ? .6 : .3) || q < 2 && y > 1.2 && abs(N.getX(i)) > .7 && twisted(list, x, y, z)) any = seed[i] = q; }
  }
  if (!any) return null;
  const root = new Int32Array(n), at = new Map(), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (let i = 0; i < n; i++) {
    root[i] = i; if (!isGlass(i)) continue;
    const key = `${round(p.getX(i) * 1e3)},${round(p.getY(i) * 1e3)},${round(p.getZ(i) * 1e3)}`;
    if (at.has(key)) root[i] = at.get(key); else at.set(key, i);
  }
  const ix = geo.index?.array, m = ix ? ix.length : n;
  for (let t = 0; t < m; t += 3) {
    const a = ix ? ix[t] : t, b = ix ? ix[t + 1] : t + 1, c = ix ? ix[t + 2] : t + 2;
    if (isGlass(a) && isGlass(b) && isGlass(c)) { root[find(b)] = find(a); root[find(c)] = find(a); }
  }
  const pane = new Map(); for (let i = 0; i < n; i++) if (seed[i]) pane.set(find(i), max(seed[i], pane.get(find(i)) || 0));
  // 앞을 보는 유리라도 차의 왼쪽과 오른쪽에 걸치지 않으면 앞유리가 아니라 문 앞쪽의 작은 유리다: 닿았을 때만 옆유리처럼 깨진다
  const spans = new Map(); for (let i = 0; i < n; i++) if (isGlass(i) && pane.has(find(i))) { const x = p.getX(i) + ax, r = find(i); spans.set(r, (spans.get(r) || 0) | (x < -.1 ? 1 : x > .1 ? 2 : 0)); }
  for (const [r, k] of pane) if (k > 1) { if (spans.get(r) === 3) pane.set(r, 2); else if (k === 2) pane.set(r, 1); else pane.delete(r); }
  if (!pane.size) return null;
  seed.panes = [0, 0]; for (const k of pane.values()) seed.panes[k - 1]++; // 깨진 장 수: 옆과 뒤, 앞
  const mids = new Map(); // 조각이 떨어질 자리: 깨진 장마다 가운데와 넓이
  for (let i = 0; i < n; i++) {
    const r = isGlass(i) ? find(i) : -1, k = r < 0 ? 0 : pane.get(r) || 0; seed[i] = k; if (!k) continue;
    const m = mids.get(r) || mids.set(r, [k, 9, -9, 9, -9, 9, -9]).get(r), q = [p.getX(i) + ax, p.getY(i) + ay, p.getZ(i) + az];
    for (let e = 0; e < 3; e++) { m[1 + e * 2] = min(m[1 + e * 2], q[e]); m[2 + e * 2] = max(m[2 + e * 2], q[e]); }
  }
  seed.bits = [...mids.values()].map(([sort, a, b, c, d, e, f]) => ({ sort, x: (a + b) / 2, y: c + .1, z: (e + f) / 2, half: min(.7, max(b - a, f - e) / 2) }));
  return seed;
}

/** 새로 깨진 유리가 있으면 그 차의 자리 car(glass-bits.js 의 spill)에서 소리를 내고 조각을 떨군다. geos 는 이 차의 찌그러진 형상들, quiet 면 세기만 한다(이미 깨진 차를 탈 때). 센 수는 자국 목록 list 에 남는다 */
export function ringGlass(list, geos, car, quiet = false) {
  spill(list, geos, car, quiet); const { x, z } = car || {};
  const was = list.glass || [0, 0], now = [0, 0];
  for (const g of geos) { const k = g?.userData.cracked; if (k) { now[0] += k[0]; now[1] += k[1]; } }
  list.glass = now; if (quiet) return;
  const cue = (name, gain) => globalThis.__koopSfx?.cue?.(name, gain, x, z, { own: true, rate: .95 + Math.random() * .1 }); // own: 표본이 없으면 충돌음만 난다
  if (now[0] > was[0]) cue('glass_side', min(.7, .4 + .1 * (now[0] - was[0])));
  if (now[1] && !was[1]) cue('glass_screen', .55);
}

/**
 * 찌그러진 사본을 만든다. at 은 차 안에서 이 부품이 놓인 자리, keep(i) 는 건드리지 않는 정점(바퀴).
 * 넓은 판은 꼭짓점이 모서리에만 있어 휘지 않으므로, 자국 둘레의 긴 변만 반으로 나눈다. 나눌지는 변의 두 끝만 보고 정하므로 이웃 판과 틈이 생기지 않는다.
 * 닿지 않은 부품이면 null.
 */
export function dented(THREE, geo, list, at = [0, 0, 0], keep = null, { high = false, scuff = true, fine = high ? .16 : list.some(k => abs(k.ox) > .7) ? .16 : .12 } = {}) {
  const src = geo.attributes, P = src.position.array, n0 = src.position.count, [ax, , az] = at;
  if (!n0) return null;
  if (list[0].tip) return n0 > 400 ? scarred(THREE, geo, list, keep) : null; // 넘어진 이륜차
  // 자국 가까이의 정점. 한 변은 적어도 한 끝이 가까울 때만 나누므로 나머지 정점은 볼 필요가 없다
  let near = new Uint8Array(n0 * 2), hit = 0;
  for (let i = 0; i < n0; i++) hit += near[i] = !keep?.(i) && touches(list, P[i * 3] + ax, P[i * 3 + 2] + az, .25) ? 1 : 0;
  const panes = brokenPanes(geo, list, at);
  if (!hit && !panes) return null;
  let glass = new Uint8Array(n0 * 2); if (panes) glass.set(panes);
  const names = Object.keys(src).filter(k => !src[k].isInstancedBufferAttribute), size = names.map(k => src[k].itemSize), pi = names.indexOf('position'), whole = names.map(k => !(src[k].array instanceof Float32Array));
  let room = n0 * 2, data = names.map((k, i) => { const o = new src[k].array.constructor(room * size[i]); o.set(src[k].array); return o; }), X = data[pi], n = n0;
  let index = geo.index ? geo.index.array : Uint32Array.from({ length: n0 }, (_, i) => i);
  const wider = () => { room *= 2; data = data.map(o => { const w = new o.constructor(o.length * 2); w.set(o); return w; }); X = data[pi]; const w = new Uint8Array(room); w.set(near); near = w; const q = new Uint8Array(room); q.set(glass); glass = q; };
  const fine2 = fine * fine;
  let from = Uint32Array.from({ length: index.length / 3 }, (_, i) => i); // 나눈 삼각형이 원래 몇 번째 것이었는지(문짝을 떼어 내는 carjack.js 가 쓴다)
  for (let pass = 0; pass < (panes ? 7 : 3); pass++) {
    const mids = new Map(), next = [], old = []; let cut = 0;
    const mid = (a, b) => {
      const pane = glass[a] && glass[b] ? glass[a] : 0;
      if (!pane && (pass > 2 || !near[a] && !near[b])) return -1;
      const dx = X[a * 3] - X[b * 3], dy = X[a * 3 + 1] - X[b * 3 + 1], dz = X[a * 3 + 2] - X[b * 3 + 2];
      if (dx * dx + dy * dy + dz * dz <= (pane ? CELL[pane] ** 2 : fine2)) return -1;
      const key = a < b ? a * 1048576 + b : b * 1048576 + a; let m = mids.get(key);
      if (m !== undefined) return m;
      m = -1;
      if (pane || touches(list, (X[a * 3] + X[b * 3]) / 2 + ax, (X[a * 3 + 2] + X[b * 3 + 2]) / 2 + az, sqrt(dx * dx + dz * dz) / 2)) {
        if (n === room) wider();
        m = n++; near[m] = 1; glass[m] = pane ? glass[a] : 0;
        const lo = a < b ? a : b, hi = a < b ? b : a, s1 = pane ? .3 + .4 * noise(X[lo * 3] + X[hi * 3], X[lo * 3 + 1] + X[hi * 3 + 1], X[lo * 3 + 2] + X[hi * 3 + 2]) : .5; // 유리 조각은 크기가 고르지 않다
        for (let k = 0; k < data.length; k++) for (let o = data[k], j = 0, s = size[k]; j < s; j++) { const v = o[lo * s + j] * s1 + o[hi * s + j] * (1 - s1); o[m * s + j] = whole[k] ? round(v) : v; }
      }
      mids.set(key, m); return m;
    };
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2], d = mid(a, b), e = mid(b, c), f = mid(c, a), k = (d >= 0) + (e >= 0) + (f >= 0);
      for (let j = 0; j <= k; j++) old.push(from[i / 3]);
      if (!k) { next.push(a, b, c); continue; }
      cut++;
      if (k === 3) next.push(a, d, f, d, b, e, f, e, c, d, e, f);
      else if (k === 1) d >= 0 ? next.push(a, d, c, d, b, c) : e >= 0 ? next.push(a, b, e, a, e, c) : next.push(a, b, f, f, b, c);
      else if (d < 0) next.push(a, b, e, a, e, f, f, e, c);
      else if (e < 0) next.push(a, d, f, d, b, f, f, b, c);
      else next.push(d, b, e, a, d, e, a, e, c);
    }
    index = next; from = old; if (!cut) break;
  }
  if (panes) { // 갈라진 조각마다 정점을 따로 두어 밝기와 기울기가 조각에서 끊긴다
    const ci = names.indexOf('color'), ni = names.indexOf('normal'), ki = names.indexOf('aCoat'); index = Array.from(index);
    // 앞유리의 금은 한 점 둘레에 몰리고 멀수록 드물다
    const hub = [0, 0, 0]; let hubs = 0; for (let i = 0; i < n; i++) if (glass[i] === 2) { hubs++; for (let e = 0; e < 3; e++) hub[e] += X[i * 3 + e]; }
    if (hubs) for (let e = 0; e < 3; e++) hub[e] /= hubs; hub[0] += .35 * sin(list[0].seed);
    const copy = (i, tone) => { // 정점 i 의 사본. 유리가 아니라 흐린 면으로 그린다
      if (n === room) wider();
      const m = n++; near[m] = 1;
      for (let k = 0; k < data.length; k++) for (let w = data[k], j = 0, s = size[k]; j < s; j++) w[m * s + j] = w[i * s + j];
      const w = data[ci], j = m * size[ci]; w[j] = tone * .93; w[j + 1] = tone; w[j + 2] = tone * .98; if (ki >= 0) data[ki][m * 4] = 0;
      return m;
    };
    const lines = new Set(), end = index.length;
    for (let i = 0; i < end; i += 3) {
      const kind = glass[index[i]]; if (!kind || !glass[index[i + 1]] || !glass[index[i + 2]]) continue;
      if (kind === 1) {
        const o = index[i] * 3, x = X[o], y = X[o + 1], z = X[o + 2], tone = .13 + .17 * noise(y, x, i), N = data[ni], unit = whole[ni] ? 2 ** (N.BYTES_PER_ELEMENT * 8 - 1) - 1 : 1;
        const t = [noise(z, x, y + i) - .5, noise(y, z, x + i) - .5]; t.push(t[0] - t[1]);
        for (let e = 0; e < 3; e++) {
          const m = index[i + e] = copy(index[i + e], tone), v = t.map((q, k) => data[ni][m * 3 + k] + q * .5 * unit), l = hypot(...v) / unit || 1;
          for (let k = 0; k < 3; k++) data[ni][m * 3 + k] = v[k] / l;
        }
        continue;
      }
      // 앞유리는 접합 유리라 성한 채로 붙어 있고 조각의 변을 따라 가는 금만 보인다
      for (let e = 0; e < 3; e++) {
        const a = index[i + e], b = index[i + (e + 1) % 3], id = min(a, b) * 1048576 + max(a, b); if (lines.has(id)) continue; lines.add(id);
        const A = [0, 1, 2].map(k => X[a * 3 + k]), B = [0, 1, 2].map(k => X[b * 3 + k]), q = A.reduce((v, p, k) => v + ((p + B[k]) / 2 - hub[k]) ** 2, 0);
        if (noise(A[0] + B[0], A[1] + B[1], A[2] + B[2]) > .08 + .9 * Math.exp(-q * 7)) continue;
        const N = [0, 1, 2].map(k => data[ni][a * 3 + k]), nl = hypot(...N) || 1, d = B.map((v, k) => v - A[k]), c = [N[1] * d[2] - N[2] * d[1], N[2] * d[0] - N[0] * d[2], N[0] * d[1] - N[1] * d[0]], cl = hypot(...c) || 1;
        const tone = .3 + .3 * noise(A[0], B[1], q), four = [[a, 1], [b, 1], [b, -1], [a, -1]].map(([v, side]) => { const m = copy(v, tone); for (let k = 0; k < 3; k++) X[m * 3 + k] += c[k] / cl * .0022 * side + N[k] / nl * .003; return m; });
        index.push(four[0], four[2], four[1], four[0], four[3], four[2]);
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.userData.cracked = panes && panes.panes; g.userData.bits = panes ? panes.bits : [];
  names.forEach((k, i) => g.setAttribute(k, new THREE.BufferAttribute(data[i].slice(0, n * size[i]), size[i], src[k].normalized)));
  for (const k in src) if (src[k].isInstancedBufferAttribute) g.setAttribute(k, src[k]); // 차마다 하나인 값(등, 바퀴가 돈 각)은 같은 것을 이어 쓴다
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
  g.userData.from = from; g.userData.tris = (geo.index || src.position).count / 3;
  bend(g, list, at, near, high, scuff);
  g.boundingSphere = (geo.boundingSphere || (geo.computeBoundingSphere(), geo.boundingSphere)).clone(); g.boundingSphere.radius += .15;
  return g;
}

// 정점을 옮기고, 옮긴 정도의 기울기로 면의 방향을 다시 잡는다(빛이 주름을 따라 꺾인다)
function bend(g, list, [ax, ay, az], near, high, scuff) {
  const p = g.attributes.position.array, N = g.attributes.normal?.array, C = g.attributes.color?.array, K = g.attributes.aCoat?.array, e = .012, pane = C && !K ? glassOf(g, ay) : null, lamps = {};
  for (let i = 0; i < p.length; i += 3) {
    if (!near[i / 3]) continue;
    const x = p[i] + ax, y = p[i + 1] + ay, z = p[i + 2] + az;
    if (!touches(list, x, z, 0)) continue;
    press(list, x, y, z, high); const X = out[0], Y = out[1], Z = out[2], worn = out[3];
    if (K && C && worn > .3) { // aCoat 첫 칸: 1 도장, 3과 4 등, 9와 10 등 덮개(src/fleet/exterior.js)
      const j = i / 3 * 4, kind = K[j];
      if (worn > .55 && (kind === 3 || kind === 4 || kind > 8)) {
        const q = lamps[(z > 0 ? 3 : 4) * (x > 0 ? 1 : -1)] ||= [0, 0, 0, 0]; q[0] += x; q[1] += y; q[2] += z; q[3]++;
        K[j] = K[j + 1] = K[j + 2] = K[j + 3] = 0; C[i] = C[i + 1] = .03; C[i + 2] = .034; // 깨진 등은 켜지지 않는다
      }
      else if (scuff && kind === 1) { // 벗겨진 도장: 밑칠과 긁힌 때
        const m = .45 * ease((worn * (.7 + .5 * sin(x * 23 + y * 41) * sin(y * 37 - z * 19 + x * 11)) - .72) / .4);
        C[i] += (.085 - C[i]) * m; C[i + 1] += (.085 - C[i + 1]) * m; C[i + 2] += (.09 - C[i + 2]) * m;
      }
    }
    p[i] = X - ax; p[i + 1] = Y - ay; p[i + 2] = Z - az;
    if (!N || X === x && Y === y && Z === z) continue;
    // 면 위의 두 방향이 어디로 가는지 보고 그 둘에 수직인 쪽을 새 방향으로 한다
    const nx = N[i], ny = N[i + 1], nz = N[i + 2]; let ux, uy, uz;
    if (abs(ny) < .8) { const l = hypot(nx, nz) || 1; ux = nz / l; uy = 0; uz = -nx / l; } else { const l = hypot(ny, nz) || 1; ux = 0; uy = nz / l; uz = -ny / l; }
    const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    press(list, x + ux * e, y + uy * e, z + uz * e, high); const a = out[0] - X, b = out[1] - Y, c = out[2] - Z;
    press(list, x + vx * e, y + vy * e, z + vz * e, high); const d = out[0] - X, f = out[1] - Y, h = out[2] - Z;
    const rx = b * h - c * f, ry = c * d - a * h, rz = a * f - b * d, l = hypot(rx, ry, rz);
    if (l > 1e-9) { N[i] = rx / l; N[i + 1] = ry / l; N[i + 2] = rz / l; }
    if (pane?.(i / 3)) { const q = min(.012, hypot(X - x, Y - y, Z - z)); p[i] += N[i] * q; p[i + 1] += N[i + 1] * q; p[i + 2] += N[i + 2] * q; } // 트럭 문의 유리는 바로 뒤에 판이 있어, 주름진 판이 뚫고 나오지 않게 띄운다
    if (g.attributes.uv) { p[i] += N[i] * .006; p[i + 1] += N[i + 1] * .006; p[i + 2] += N[i + 2] * .006; } // 문에 붙은 글자는 주름에 묻히지 않게 조금 띄운다
  }
  for (const k in lamps) { const q = lamps[k]; g.userData.bits.push({ sort: abs(k), x: q[0] / q[3], y: q[1] / q[3], z: q[2] / q[3], half: .15 }); }
}

/** 굴러가는 바퀴의 정점. 바퀴는 셰이더나 wheelRig 가 돌리므로 휘지 않는다 */
export function wheelVertices(model) {
  const w = model && findWheels(model); if (!w) return null;
  const spans = w.wheels.map(k => [k.i / 3, k.end / 3]);
  return i => { for (const [a, b] of spans) if (i >= a && i < b) return true; return false; };
}
/** 거리 차의 형상에서는 파랑이 음수인 정점이 바퀴다(traffic-ext/sign-wheel.js) */
export const paintedWheels = geo => { const c = geo.attributes.color; return c ? i => c.getZ(i) < 0 : null; };
