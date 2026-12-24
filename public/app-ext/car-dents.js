// 번들 밖 모듈(public/app-ext/fleet.js가 부름)
// 부딪힌 자리의 차체가 찌그러진다. 맞은 방향, 자리, 세기를 자국 하나로 적어 두고, 보이는 형상의 정점을 그만큼 옮긴다.
// 원래 형상은 그대로 두고 찌그러진 사본만 그리므로 그리기 횟수가 늘지 않고, 고치면 바로 원래 모습이 된다.
// 깊이: 고정 벽 충돌에서 남는 눌림은 빠르기에 비례한다. 소형차 급(축거 2.6~2.8 m) CRASH 계수로 v0 = 3.16 m/s 까지는 남지 않고
//   그 뒤로 1 m/s 마다 1/22 m (arXiv physics/0511127 표 2). 닿은 폭이 좁으면 받치는 폭도 좁아 깊어진다(강성이 폭에 비례, 같은 글).
//   옆면의 깊이 한도, 큰 차의 값, 주름의 크기와 간격은 추정이다. 실제로는 부품이 떨어지고 유리가 깨지지만 여기서는 휘기만 한다.
import { findWheels } from './fleet-wheels.js';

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
    old.d = deep; old.w = max(old.w, w); return true;
  }
  list.push({ x, z, ox, oz, w, d, seed: (list.length * 2.399 + x * 3.1 + z * 1.7) % 6.283, s: null });
  if (list.length > MOST) list.splice(list.indexOf(list.reduce((a, b) => (b.d < a.d ? b : a))), 1);
  return true;
}

/** 자국이 난 면이 차 가운데에서 얼마나 떨어져 있는가. 앞이 둥글고 모서리가 깎인 차도 실제로 닿은 데서부터 눌린다 */
export function seat(list, position, spec) {
  for (const k of list) {
    if (k.s != null) continue;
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
    const top = high ? 1 - .5 * ease((y - 1.5) / 1.4) : 1 - .85 * ease((y - .8) / .55), q = 1 - max(0, u - SKIN) / (L - SKIN), a = across * top;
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

/**
 * 찌그러진 사본을 만든다. at 은 차 안에서 이 부품이 놓인 자리, keep(i) 는 건드리지 않는 정점(바퀴).
 * 넓은 판은 꼭짓점이 모서리에만 있어 휘지 않으므로, 자국 둘레의 긴 변만 반으로 나눈다. 나눌지는 변의 두 끝만 보고 정하므로 이웃 판과 틈이 생기지 않는다.
 * 닿지 않은 부품이면 null.
 */
export function dented(THREE, geo, list, at = [0, 0, 0], keep = null, { high = false, scuff = true, fine = high ? .16 : .12 } = {}) {
  const src = geo.attributes, P = src.position.array, n0 = src.position.count, [ax, , az] = at;
  if (!n0) return null;
  // 자국 가까이의 정점. 한 변은 적어도 한 끝이 가까울 때만 나누므로 나머지 정점은 볼 필요가 없다
  let near = new Uint8Array(n0 * 2), hit = 0;
  for (let i = 0; i < n0; i++) hit += near[i] = !keep?.(i) && touches(list, P[i * 3] + ax, P[i * 3 + 2] + az, .25) ? 1 : 0;
  if (!hit) return null;
  const names = Object.keys(src).filter(k => !src[k].isInstancedBufferAttribute), size = names.map(k => src[k].itemSize), pi = names.indexOf('position'), whole = names.map(k => !(src[k].array instanceof Float32Array));
  let room = n0 * 2, data = names.map((k, i) => { const o = new src[k].array.constructor(room * size[i]); o.set(src[k].array); return o; }), X = data[pi], n = n0;
  let index = geo.index ? geo.index.array : Uint32Array.from({ length: n0 }, (_, i) => i);
  const wider = () => { room *= 2; data = data.map(o => { const w = new o.constructor(o.length * 2); w.set(o); return w; }); X = data[pi]; const w = new Uint8Array(room); w.set(near); near = w; };
  const fine2 = fine * fine;
  let from = Uint32Array.from({ length: index.length / 3 }, (_, i) => i); // 나눈 삼각형이 원래 몇 번째 것이었는지(문짝을 떼어 내는 carjack.js 가 쓴다)
  for (let pass = 0; pass < 3; pass++) {
    const mids = new Map(), next = [], old = []; let cut = 0;
    const mid = (a, b) => {
      if (!near[a] && !near[b]) return -1;
      const dx = X[a * 3] - X[b * 3], dy = X[a * 3 + 1] - X[b * 3 + 1], dz = X[a * 3 + 2] - X[b * 3 + 2];
      if (dx * dx + dy * dy + dz * dz <= fine2) return -1;
      const key = a < b ? a * 1048576 + b : b * 1048576 + a; let m = mids.get(key);
      if (m !== undefined) return m;
      m = -1;
      if (touches(list, (X[a * 3] + X[b * 3]) / 2 + ax, (X[a * 3 + 2] + X[b * 3 + 2]) / 2 + az, sqrt(dx * dx + dz * dz) / 2)) {
        if (n === room) wider();
        m = n++; near[m] = 1;
        for (let k = 0; k < data.length; k++) for (let o = data[k], j = 0, s = size[k]; j < s; j++) { const v = (o[a * s + j] + o[b * s + j]) / 2; o[m * s + j] = whole[k] ? round(v) : v; }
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
  const g = new THREE.BufferGeometry();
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
  const p = g.attributes.position.array, N = g.attributes.normal?.array, C = g.attributes.color?.array, K = g.attributes.aCoat?.array, e = .012;
  for (let i = 0; i < p.length; i += 3) {
    if (!near[i / 3]) continue;
    const x = p[i] + ax, y = p[i + 1] + ay, z = p[i + 2] + az;
    if (!touches(list, x, z, 0)) continue;
    press(list, x, y, z, high); const X = out[0], Y = out[1], Z = out[2], worn = out[3];
    if (K && C && worn > .3) { // aCoat 첫 칸: 1 도장, 3과 4 등, 9와 10 등 덮개(src/fleet/exterior.js)
      const j = i / 3 * 4, kind = K[j];
      if (worn > .55 && (kind === 3 || kind === 4 || kind > 8)) { K[j] = K[j + 1] = K[j + 2] = K[j + 3] = 0; C[i] = C[i + 1] = .03; C[i + 2] = .034; } // 깨진 등은 켜지지 않는다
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
    if (g.attributes.uv) { p[i] += N[i] * .006; p[i + 1] += N[i + 1] * .006; p[i + 2] += N[i + 2] * .006; } // 문에 붙은 글자는 주름에 묻히지 않게 조금 띄운다
  }
}

/** 굴러가는 바퀴의 정점. 바퀴는 셰이더나 wheelRig 가 돌리므로 휘지 않는다 */
export function wheelVertices(model) {
  const w = model && findWheels(model); if (!w) return null;
  const spans = w.wheels.map(k => [k.i / 3, k.end / 3]);
  return i => { for (const [a, b] of spans) if (i >= a && i < b) return true; return false; };
}
/** 거리 차의 형상에서는 파랑이 음수인 정점이 바퀴다(traffic-ext/sign-wheel.js) */
export const paintedWheels = geo => { const c = geo.attributes.color; return c ? i => c.getZ(i) < 0 : null; };
