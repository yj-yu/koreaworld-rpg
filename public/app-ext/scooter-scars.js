// 번들 밖 모듈(car-dents.js 의 dented 가 부름)
// 넘어지거나 들이받힌 이륜차의 모습. 자동차처럼 철판이 눌리는 대신, 땅에 끌린 쪽의 칠이 결대로 갈리고 핸들이 바퀴와 어긋나게 돌아가며 그쪽 거울이 접힌다.
// 앞을 받으면 앞 덮개가 밀려 금이 가고 앞등이 깨진다. 바퀴는 wheelRig 와 거리 셰이더가 돌리므로 휘지 않는다.
// 핸들이 도는 각, 갈린 넓이, 깨지는 세기는 추정이다.
const { abs, min, max, sin, cos, sign, floor, hypot, round } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = t => (t = clamp(t, 0, 1)) * t * (3 - 2 * t);
const rough = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const smooth = (a, b) => { const i = floor(a), j = floor(b), u = ease(a - i), v = ease(b - j); return (rough(i, j) * (1 - u) + rough(i + 1, j) * u) * (1 - v) + (rough(i, j + 1) * (1 - u) + rough(i + 1, j + 1) * u) * v; };
export const FALL = 6, LAMP = 8; // 넘어지는 세기와 앞등이 깨지는 세기(m/s)

/** 넘어진 일 하나를 자국 목록에 더한다. side 땅에 닿은 쪽(왼쪽 +1), v 세기, front 앞을 받았는가. 이미 같은 쪽이 더 심하면 false */
export function addFall(list, side, v, front) {
  const old = list.find(k => k.tip === side);
  if (old) { const more = v > old.v + .5 || front && !old.front; old.v = max(old.v, v); old.front ||= front; return more; }
  list.push({ tip: side, v, front: !!front, s: 0, d: 0, w: 0, ox: 0, oz: 0, x: 0, z: 0 });
  return true;
}

// 핸들 언저리의 높이와 축. 손잡이가 가장 넓은 곳에 있다
function barOf(p, keep) {
  let wide = 0, lo = 9, z = 0, n = 0, top = 0, nose = 0;
  for (let i = 0; i < p.count; i++) { if (keep?.(i)) continue; const y = p.getY(i); top = max(top, y); if (y > .8 && p.getZ(i) > 0) wide = max(wide, abs(p.getX(i))); nose = max(nose, p.getZ(i)); }
  for (let i = 0; i < p.count; i++) if (!keep?.(i) && p.getY(i) > .8 && p.getZ(i) > 0 && abs(p.getX(i)) > wide - .1) { lo = min(lo, p.getY(i)); z += p.getZ(i); n++; }
  return n && wide > .22 ? { y: lo - .03, z: z / n - .04, wide, top, nose } : null;
}

/** 넘어진 자국 list 를 입힌 사본. at 은 부품이 놓인 자리, keep(i) 는 바퀴의 정점 */
export function scarred(THREE, geo, list, keep) {
  const src = geo.attributes, n0 = src.position.count, bar = barOf(src.position, keep); if (!n0) return null;
  const names = Object.keys(src).filter(k => !src[k].isInstancedBufferAttribute), size = names.map(k => src[k].itemSize), whole = names.map(k => !(src[k].array instanceof Float32Array));
  let data = names.map(k => Array.from(src[k].array)), n = n0; const pi = names.indexOf('position'), ki = names.indexOf('aCoat'), ci = names.indexOf('color'), ni = names.indexOf('normal'), X = data[pi];
  // 면마다 땅에 닿는 정도: 눕힌 이륜차는 손잡이 끝, 발판 옆, 엔진 덮개처럼 가장 바깥에 나온 곳으로 버틴다. 높이 10 cm 마다 가장 넓은 곳을 재어 거기서 가까울수록 닿는다
  const edge = [new Float32Array(16), new Float32Array(16)];
  for (let i = 0; i < n0; i++) { if (keep?.(i)) continue; const x = X[i * 3], e = edge[+(x > 0)], b = clamp(floor(X[i * 3 + 1] * 10), 0, 15); e[b] = max(e[b], abs(x)); }
  const lean = (k, y) => { const e = edge[+(k.tip > 0)], b = y * 10 - .5, i = clamp(floor(b), 0, 14); return e[i] + (e[i + 1] - e[i]) * clamp(b - i, 0, 1); };
  const rub = (k, x, y, z) => (x * k.tip <= .08 ? 0 : ease(1 - (max(.16, lean(k, y)) - x * k.tip) / .07));
  const bump = (k, x, y, z) => (k.front && bar ? ease((z - bar.nose + .42) / .2) * ease((y - .45) / .15) * ease((1.05 - y) / .1) : 0);
  // 칠이 갈린 결이 보이도록 닿은 쪽의 큰 삼각형만 나눈다
  let index = Array.from(geo.index ? geo.index.array : { length: n0 }, (v, i) => (geo.index ? v : i)), from = index.filter((_, i) => i % 3 === 0).map((_, i) => i);
  const wheel = i => i < n0 && keep?.(i), touched = i => !wheel(i) && list.some(k => rub(k, X[i * 3], X[i * 3 + 1], X[i * 3 + 2]) > .05 || bump(k, X[i * 3], X[i * 3 + 1], X[i * 3 + 2]) > .05);
  const pale = i => data[ci][i * 3] + data[ci][i * 3 + 1] + data[ci][i * 3 + 2]; // 표시가 없는 거리 형상에서는 밝은 면만 칠로 본다
  const near = []; for (let i = 0; i < n0; i++) near[i] = touched(i);
  const fine = ki >= 0 ? .03 : .05;
  for (let pass = 0; pass < 4; pass++) {
    const mids = new Map(), next = [], old = []; let cut = 0;
    const mid = (a, b) => {
      if (!near[a] && !near[b] || wheel(a) || wheel(b) || (ki >= 0 ? data[ki][a * 4] !== 1 : pale(a) < .5)) return -1;
      if (hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]) < fine) return -1;
      const key = a < b ? a * 1048576 + b : b * 1048576 + a; let m = mids.get(key); if (m !== undefined) return m;
      m = n++; for (let k = 0; k < data.length; k++) for (let j = 0, s = size[k]; j < s; j++) { const v = (data[k][a * s + j] + data[k][b * s + j]) / 2; data[k][m * s + j] = whole[k] ? round(v) : v; }
      near[m] = touched(m); mids.set(key, m); return m;
    };
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2], d = mid(a, b), e = mid(b, c), f = mid(c, a), k = (d >= 0) + (e >= 0) + (f >= 0);
      for (let j = 0; j <= k; j++) old.push(from[i / 3]);
      if (!k) { next.push(a, b, c); continue; } cut++;
      if (k === 3) next.push(a, d, f, d, b, e, f, e, c, d, e, f);
      else if (k === 1) d >= 0 ? next.push(a, d, c, d, b, c) : e >= 0 ? next.push(a, b, e, a, e, c) : next.push(a, b, f, f, b, c);
      else if (d < 0) next.push(a, b, e, a, e, f, f, e, c);
      else if (e < 0) next.push(a, d, f, d, b, f, f, b, c);
      else next.push(d, b, e, a, d, e, a, e, c);
    }
    index = next; from = old; if (!cut) break;
  }
  const N = data[ni], C = data[ci], K = ki >= 0 ? data[ki] : null, lamp = [0, 0, 0, 0], mirror = [0, 0, 0, 0];
  const swing = (i, x0, z0, a) => { // 세로축 둘레로 돌린다
    const c = cos(a), s = sin(a), x = X[i * 3] - x0, z = X[i * 3 + 2] - z0; X[i * 3] = x0 + x * c + z * s; X[i * 3 + 2] = z0 - x * s + z * c;
    if (N) { const p = N[i * 3], q = N[i * 3 + 2]; N[i * 3] = p * c + q * s; N[i * 3 + 2] = q * c - p * s; }
  };
  const last = list[list.length - 1], twist = bar ? clamp(.07 + (last.v - FALL) * .016, .07, .24) * -last.tip : 0; // 땅에 닿은 손잡이가 뒤로 밀린다
  for (let i = 0; i < n; i++) {
    if (wheel(i)) continue;
    const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], kind = K ? K[i * 4] : 0;
    for (const k of list) {
      const r = rub(k, x, y, z), f = bump(k, x, y, z);
      if (f && (kind === 3 && k.v >= LAMP)) { lamp[0] += x; lamp[1] += y; lamp[2] += z; lamp[3]++; K[i * 4] = K[i * 4 + 1] = K[i * 4 + 2] = K[i * 4 + 3] = 0; C[i * 3] = C[i * 3 + 1] = .03; C[i * 3 + 2] = .034; }
      if (f) { X[i * 3 + 2] -= f * min(.05, (k.v - FALL) * .005 + .012) * (.6 + .8 * smooth(x * 9 + 3, y * 9)); X[i * 3] += f * .008 * sin(y * 31 + k.v); }
      // 끌린 결은 앞뒤로 길다. 칠이 벗겨지면 밑의 회색 플라스틱이, 검은 부품은 허옇게 일어난 자리가 보인다
      const worn = max(r, f * .7); if (worn < .05 || kind === 2 || kind === 3 || kind === 4) continue;
      const streak = smooth(y * 34 + x * 12, z * 4 + 2) * .7 + smooth(y * 13, z * 9) * .3, m = ease((worn * (.5 + min(.25, (k.v - FALL) * .025)) + streak - .74) / .2) * .9;
      const dark = C[i * 3] + C[i * 3 + 1] + C[i * 3 + 2] < .3, g = dark ? .16 : .07;
      for (let e = 0; e < 3; e++) C[i * 3 + e] += (g - C[i * 3 + e]) * m;
    }
    if (bar && y > bar.y && z > bar.z - .22) { // 뒤의 배달통은 핸들이 아니다
      const k = list.find(q => q.tip === sign(x));
      if (k && y > bar.y + .1 && abs(x) > .1) { // 거울: 목에서 꺾여 안으로 접힌다
        if (kind === 2) { mirror[0] += x; mirror[1] += y; mirror[2] += z; mirror[3]++; if (K) K[i * 4] = 0; for (let e = 0; e < 3; e++) C[i * 3 + e] = .05; }
        swing(i, k.tip * (bar.wide - .11), bar.z + .06, -k.tip * .75 * ease((y - bar.y - .1) / .04)); X[i * 3 + 1] -= .02 * ease((y - bar.y - .1) / .04);
      }
      swing(i, 0, bar.z, twist * ease((y - bar.y) / .03));
    }
  }
  const g = new THREE.BufferGeometry(), bits = [];
  for (const [q, sort] of [[lamp, 3], [mirror, 2]]) if (q[3]) bits.push({ sort, x: q[0] / q[3], y: q[1] / q[3], z: q[2] / q[3], half: .08 });
  g.userData.bits = bits;
  names.forEach((k, i) => g.setAttribute(k, new THREE.BufferAttribute(new src[k].array.constructor(data[i]), size[i], src[k].normalized)));
  for (const k in src) if (src[k].isInstancedBufferAttribute) g.setAttribute(k, src[k]);
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
  g.userData.from = from; g.userData.tris = (geo.index || src.position).count / 3;
  g.boundingSphere = (geo.boundingSphere || (geo.computeBoundingSphere(), geo.boundingSphere)).clone(); g.boundingSphere.radius += .1;
  return g;
}
