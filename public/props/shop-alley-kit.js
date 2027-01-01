/**
 * shop-alley-kit.js, 가게 앞, 벽, 골목 소품의 형상 도구. 게임이 직접 짜는 소품(shop-alley-shapes.js)과 모델 파일 생성기(scripts/gen-shop-alley-props.mjs)가 함께 쓴다.
 * 미터, y 위, 앞면 +Z, 색은 선형 rgb. 면마다 삼각형을 직접 세어 쓰도록 상자, 각기둥, 회전체, 봉, 한글 획만 둔다.
 * lv: 0 멀리, 1 일반, 2 디테일. 세 버전이 같은 치수를 나눠 쓰도록 모델 함수 하나가 lv로 부품을 더한다.
 */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const shade = (c, k) => c.map(v => v * k);
/** sRGB 16진수 → 선형 */
export const hex = h => [16, 8, 0].map(s => { const v = (h >> s & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
/** 결정적 난수 */
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// 한글 자모 획: 0~1 상자, y 위. O = 고리
const J = {
  ㄱ: [[0, 1, 1, 1], [1, 1, .8, 0]], ㄴ: [[0, 1, 0, 0], [0, 0, 1, 0]], ㄷ: [[0, 1, 1, 1], [0, 1, 0, 0], [0, 0, 1, 0]],
  ㄹ: [[0, 1, 1, 1], [1, 1, 1, .5], [0, .5, 1, .5], [0, .5, 0, 0], [0, 0, 1, 0]], ㅁ: [[0, 1, 1, 1], [1, 1, 1, 0], [0, 0, 1, 0], [0, 1, 0, 0]],
  ㅂ: [[0, 1, 0, 0], [1, 1, 1, 0], [0, .5, 1, .5], [0, 0, 1, 0]], ㅅ: [[.5, 1, 0, 0], [.5, .65, 1, 0]], ㅇ: ['O'],
  ㅈ: [[0, 1, 1, 1], [.5, 1, 0, 0], [.5, .6, 1, 0]], ㅊ: [[.3, 1, .7, 1], [0, .76, 1, .76], [.5, .76, 0, 0], [.5, .45, 1, 0]],
  ㅋ: [[0, 1, 1, 1], [1, 1, .8, 0], [0, .52, .9, .52]], ㅌ: [[0, 1, 1, 1], [0, .5, 1, .5], [0, 0, 1, 0], [0, 1, 0, 0]],
  ㅍ: [[0, 1, 1, 1], [.28, 1, .28, 0], [.72, 1, .72, 0], [0, 0, 1, 0]], ㅎ: [[.3, 1, .7, 1], [0, .78, 1, .78], 'o'],
  ㄲ: [[0, 1, .42, 1], [.42, 1, .36, 0], [.56, 1, 1, 1], [1, 1, .94, 0]], ㄸ: [[0, 1, .42, 1], [0, 1, 0, 0], [0, 0, .42, 0], [.58, 1, 1, 1], [.58, 1, .58, 0], [.58, 0, 1, 0]],
  ㅏ: [[.4, 1, .4, 0], [.4, .5, 1, .5]], ㅑ: [[.4, 1, .4, 0], [.4, .65, 1, .65], [.4, .35, 1, .35]], ㅓ: [[.75, 1, .75, 0], [.1, .5, .75, .5]],
  ㅕ: [[.75, 1, .75, 0], [.1, .65, .75, .65], [.1, .35, .75, .35]], ㅣ: [[.6, 1, .6, 0]], ㅔ: [[.55, 1, .55, 0], [1, 1, 1, 0], [.1, .5, .55, .5]], ㅐ: [[.3, 1, .3, 0], [.9, 1, .9, 0], [.3, .5, .9, .5]],
  ㅗ: [[.5, .9, .5, .2], [0, .2, 1, .2]], ㅛ: [[.3, .9, .3, .2], [.7, .9, .7, .2], [0, .2, 1, .2]], ㅜ: [[0, .8, 1, .8], [.5, .8, .5, 0]],
  ㅠ: [[0, .8, 1, .8], [.3, .8, .3, 0], [.7, .8, .7, 0]], ㅡ: [[0, .5, 1, .5]],
};
// 숫자(손으로 쓴 값): 같은 0~1 상자
const DIGIT = { 0: ['O'], 1: [[.5, 1, .5, 0]], 2: [[.05, .9, .85, 1], [.95, .95, .9, .55], [.9, .55, 0, 0], [0, 0, 1, 0]], 3: [[.05, 1, .95, 1], [.95, 1, .45, .58], [.45, .58, .95, .4], [.95, .4, .8, 0], [.8, 0, 0, .05]], 4: [[.65, 1, 0, .35], [0, .35, 1, .35], [.7, .7, .7, 0]], 5: [[.95, 1, .1, 1], [.1, 1, .05, .58], [.05, .58, .95, .5], [.95, .5, .8, 0], [.8, 0, 0, .05]], 6: ['o', [.75, 1, .12, .4]] };
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const PAIR = { ㅘ: 'ㅗㅏ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' };
// 글자 → [자모, x, y, 폭, 높이]
function glyph(ch) {
  if (DIGIT[ch]) return [[ch, 0, 0, 1, 1]];
  const c = ch.charCodeAt(0) - 0xAC00, i = CHO[c / 588 | 0], v = JUNG[(c % 588) / 28 | 0], f = JONG[c % 28], y = f ? .42 : 0, h = 1 - y, out = [];
  if (PAIR[v]) out.push([i, .08, y + h * .48, .5, h * .52], [PAIR[v][0], 0, y, .68, h * .4], [PAIR[v][1], .68, y, .32, h]);
  else if ('ㅗㅛㅜㅠㅡ'.includes(v)) out.push([i, .17, y + h * .5, .66, h * .5], [v, 0, y, 1, h * .42]);
  else out.push([i, .02, y + h * .08, .5, h * .86], [v, .56, y, .42, h]);
  if (f) out.push([f, .2, 0, .66, .32]);
  return out;
}

export class Kit {
  constructor(lv) { this.lv = lv; this.v = []; this.idx = []; this.m = null; this.ex = 0; }
  /** 이 안의 부품을 옮기고(x,y,z) 돌린다(ry, 그다음 rx는 부품 쪽 먼저) */
  at(x, y, z, fn, { ry = 0, rx = 0, rz = 0, s = 1 } = {}) {
    const old = this.m, [cy, sy, cx, sx, cz, sz] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx), Math.cos(rz), Math.sin(rz)];
    // 임시 배열 없이 같은 순서로 계산한다
    const r = (p, w) => {
      let a = w ? p[0] * s : p[0], b = w ? p[1] * s : p[1], c = w ? p[2] * s : p[2], t = a * cz - b * sz;
      b = a * sz + b * cz; a = t; t = b * cx - c * sx; c = b * sx + c * cx; b = t; t = a * cy + c * sy; c = -a * sy + c * cy; a = t;
      return w ? [a + x, b + y, c + z] : [a, b, c];
    };
    this.m = old ? (p, w) => old(r(p, w), w) : r; fn(this); this.m = old;
  }
  put(p, n, c) { if (this.m) { p = this.m(p, 1); n = this.m(n, 0); } return this.v.push([p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], this.ex]) - 1; }
  /** 면 하나(볼록, 바깥에서 볼 때 반시계). ns: 꼭짓점 법선, cs: 꼭짓점 색 */
  face(pts, col, ns, cs) {
    let n = [0, 0, 0]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    n = unit(n); const o = pts.map((p, i) => this.put(p, ns ? ns[i] : n, cs ? cs[i] : col));
    for (let i = 2; i < o.length; i++) this.idx.push(o[0], o[i - 1], o[i]);
  }
  /** 상자. skip: 안 보이는 면 l r b t k(뒤) f(앞) */
  box(x0, x1, y0, y1, z0, z1, c, skip = '') {
    const F = { l: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], r: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], b: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], t: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], k: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], f: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] };
    for (const k in F) if (!skip.includes(k)) this.face(F[k], c);
  }
  /** 가운데 x, 바닥 y, 가운데 z로 놓는 상자 */
  cb(x, y, z, w, h, d, c, skip) { this.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, c, skip); }
  /** 앞을 보는 판 */
  plate(x0, x1, y0, y1, z, c) { this.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c); }
  /** 단면 [[u, v]..](반시계)을 축 방향 a0~a1로 뽑는다. (u, v)는 x축이면 (-z, y), y축이면 (x, -z), z축이면 (x, y) */
  prism(poly, ax, a0, a1, c, { caps = '01', open, smooth, cc } = {}) {
    const P = (q, a) => ax === 'z' ? [q[0], q[1], a] : ax === 'x' ? [a, q[1], -q[0]] : [q[0], a, -q[1]], n = poly.length;
    const D = q => ax === 'z' ? [q[0], q[1], 0] : ax === 'x' ? [0, q[1], -q[0]] : [q[0], 0, -q[1]];
    const en = poly.map((p, i) => { const q = poly[(i + 1) % n]; return unit([q[1] - p[1], p[0] - q[0], 0]); });
    const vn = i => D(unit([en[i][0] + en[(i + n - 1) % n][0], en[i][1] + en[(i + n - 1) % n][1], 0]));
    for (let i = 0; i < n - (open ? 1 : 0); i++) { const j = (i + 1) % n; this.face([P(poly[i], a1), P(poly[i], a0), P(poly[j], a0), P(poly[j], a1)], Array.isArray(c[0]) ? c[i] : c, smooth && [vn(i), vn(i), vn(j), vn(j)]); }
    const cap = cc || (Array.isArray(c[0]) ? c[0] : c);
    if (caps.includes('1')) this.face(poly.map(p => P(p, a1)), cap);
    if (caps.includes('0')) this.face(poly.map(p => P(p, a0)).reverse(), cap);
  }
  /** 회전체: prof [[반지름, 높이]..] 아래에서 위로. cols: 띠마다 색 가능. smooth면 옆이 매끈 */
  lathe(x, y, z, prof, n, c, { axis = 'y', caps = '1', smooth = true, phase = 0, flute } = {}) {
    const P = (r, h, i) => { const a = (i + phase) / n * Math.PI * 2, k = flute ? r * flute(i, h) : r, u = Math.cos(a) * k, w = Math.sin(a) * k; return axis === 'y' ? [x + u, y + h, z - w] : axis === 'z' ? [x + u, y + w, z + h] : [x + h, y + w, z - u]; };
    const N = (i, s) => { const a = (i + phase) / n * Math.PI * 2, q = Math.hypot(1, s), u = Math.cos(a) / q, w = Math.sin(a) / q, h = -s / q; return axis === 'y' ? [u, h, -w] : axis === 'z' ? [u, w, h] : [h, w, -u]; };
    for (let k = 0; k + 1 < prof.length; k++) {
      const [r0, h0] = prof[k], [r1, h1] = prof[k + 1], s = (r1 - r0) / (h1 - h0 || 1e-6), col = Array.isArray(c[0]) ? c[k] : c, flat = Math.abs(h1 - h0) < 1e-5;
      for (let i = 0; i < n; i++) {
        let q = [[r0, h0, i], [r0, h0, i + 1], [r1, h1, i + 1], [r1, h1, i]]; if (r0 < 1e-6) q = [q[0], q[2], q[3]]; else if (r1 < 1e-6) q = [q[0], q[1], q[2]];
        this.face(q.map(a => P(...a)), col, smooth && !flat && q.map(a => N(a[2], s)));
      }
    }
    const cap = Array.isArray(c[0]) ? c[c.length - 1] : c, [rt, ht] = prof[prof.length - 1], [rb, hb] = prof[0];
    if (caps.includes('1') && rt > 1e-6) this.face([...Array(n)].map((_, i) => P(rt, ht, i)), cap);
    if (caps.includes('0') && rb > 1e-6) this.face([...Array(n)].map((_, i) => P(rb, hb, n - i)), Array.isArray(c[0]) ? c[0] : c);
  }
  cyl(x, y, z, r, h, n, c, o) { this.lathe(x, y, z, [[r, 0], [r, h]], n, c, o); }
  /** 두 점 사이 봉(n각, 끝 막음 없음) */
  rod(a, b, r, n, c, { smooth = n > 4, caps } = {}) {
    const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u);
    const R = i => { const t = (i + .5) / n * Math.PI * 2; return u.map((v, k) => v * Math.cos(t) + w[k] * Math.sin(t)); }, S = r * (n === 4 ? 1.18 : 1);
    for (let i = 0; i < n; i++) { const p = R(i), q = R(i + 1), e = (o, k) => o.map((v, j) => v + k[j] * S); this.face([e(a, p), e(a, q), e(b, q), e(b, p)], c, smooth && [p, q, q, p]); }
    if (caps) { this.face([...Array(n)].map((_, i) => R(i).map((v, k) => b[k] + v * S)), c); this.face([...Array(n)].map((_, i) => R(n - i).map((v, k) => a[k] + v * S)), c); }
  }
  /** 꺾은 봉 */
  pipe(pts, r, n, c, o) { for (let i = 1; i < pts.length; i++) this.rod(pts[i - 1], pts[i], r, n, c, o); }
  /** 앞(+Z)을 보는 원판, 고리 */
  disc(x, y, z, r, n, c, phase = 0) { this.face([...Array(n)].map((_, i) => { const a = (i + phase) / n * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }), c); }
  /** 아래를 보는 원판(등) */
  down(x, y, z, r, n, c) { this.face([...Array(n)].map((_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }), c); }
  ring(x, y, z, r0, r1, n, c, phase = 0) { const p = (r, i) => { const a = (i + phase) / n * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }; for (let i = 0; i < n; i++) this.face([p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1)], c); }
  /** 앞을 보는 한글(획마다 삼각형 2개). x: 가운데, y: 밑, h: 글자 높이 */
  text(s, x, y, z, h, c, { w = h * .92, gap = h * .14, t = h * .1, rn = 8 } = {}) {
    const L = [...s], W = L.length * w + (L.length - 1) * gap;
    L.forEach((ch, k) => {
      if (ch === ' ') return;
      const ox = x - W / 2 + k * (w + gap);
      for (const [j, a, b, gw, gh] of glyph(ch)) for (const s of J[j] || DIGIT[j]) {
        const X = u => ox + (a + u * gw) * w, Y = v => y + (b + v * gh) * h;
        if (s === 'O' || s === 'o') {
          const top = s === 'o' ? .62 : 1, cx = X(.5), cy = Y(top / 2), rx = gw * w * (s === 'o' ? .4 : .5), ry = gh * h * top / 2;
          for (let i = 0; i < rn; i++) { const e = (i, k) => { const q = (i + .5) / rn * Math.PI * 2; return [cx + Math.cos(q) * (rx + k), cy + Math.sin(q) * (ry + k), z]; }; this.face([e(i, -t / 2), e(i, t / 2), e(i + 1, t / 2), e(i + 1, -t / 2)], c); }
          continue;
        }
        let [x0, y0, x1, y1] = [X(s[0]), Y(s[1]), X(s[2]), Y(s[3])], l = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l * t / 2, dy = (y1 - y0) / l * t / 2;
        if (Math.abs(dx * dy) < 1e-9) { x0 -= dx; y0 -= dy; x1 += dx; y1 += dy; }
        this.face([[x0 + dy, y0 - dx, z], [x1 + dy, y1 - dx, z], [x1 - dy, y1 + dx, z], [x0 - dy, y0 + dx, z]], c);
      }
    });
  }
  /** 모든 정점 색을 고친다: fn(색, 위치) → 색 */
  tone(fn) { for (const v of this.v) { const c = fn(v.slice(6, 9), v.slice(0, 3)); v[6] = c[0]; v[7] = c[1]; v[8] = c[2]; } }
  get tris() { return this.idx.length / 3; }
  /** 같은 정점을 합쳐 { P, N, C, X, I } */
  pack() {
    const { src, idx } = this.weld(), P = [], N = [], C = [], X = [], I = Array.from(idx);
    for (const i of src) { const v = this.v[i]; P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); C.push(v[6], v[7], v[8]); X.push(v[9]); }
    return { P, N, C, X, I };
  }
  /** 합칠 정점 찾기: src는 남는 정점마다 원래 번호, idx는 새 번호의 삼각형 목록. 문자열 열쇠 대신 반올림 값을 해시 표에 둔다 */
  weld() {
    const V = this.v, nv = V.length, ni = this.idx.length;
    if (V.some(v => v.length !== 10)) return this.weldText();
    const to = new Int32Array(nv).fill(-1), idx = new Uint32Array(ni);
    let cap = 16; while (cap < nv * 2) cap *= 2;
    const table = new Int32Array(cap).fill(-1), R = new Float64Array(nv * 10), src = new Int32Array(nv), mask = cap - 1;
    let n = 0;
    for (let q = 0; q < ni; q++) {
      const i = this.idx[q];
      if (to[i] < 0) {
        const v = V[i], o = n * 10;
        let h = 0;
        for (let j = 0; j < 10; j++) {
          const r = Math.round(v[j] * (j < 3 ? 1e5 : 1e3)) + 0; // -0 → 0, 문자열과 같게
          R[o + j] = r;
          h = Math.imul(h ^ (r | 0), 0x9E3779B1) ^ Math.imul((r / 4294967296) | 0, 0x85EBCA6B);
        }
        let s = (h ^ h >>> 15) & mask, hit = -1;
        for (let e; (e = table[s]) >= 0; s = (s + 1) & mask) {
          let j = 0; for (const b = e * 10; j < 10; j++) { const x = R[b + j], y = R[o + j]; if (x !== y && (x === x || y === y)) break; }
          if (j === 10) { hit = e; break; }
        }
        if (hit < 0) { table[s] = hit = n; src[n++] = i; }
        to[i] = hit;
      }
      idx[q] = to[i];
    }
    // Only the vertex selection and triangle indices leave this pass.
    R.buffer.transfer?.(0);
    table.buffer.transfer?.(0);
    to.buffer.transfer?.(0);
    return { src: src.subarray(0, n), idx };
  }
  // 길이가 다른 정점이 있을 때: 예전 문자열 열쇠
  weldText() {
    const at = new Map(), src = [], idx = new Uint32Array(this.idx.length);
    this.idx.forEach((i, q) => {
      const v = this.v[i], k = v.map((a, j) => Math.round(a * (j < 3 ? 1e5 : 1e3))).join();
      if (!at.has(k)) { at.set(k, src.length); src.push(i); }
      idx[q] = at.get(k);
    });
    return { src, idx };
  }
}
/** 울퉁불퉁한 덤불 덩어리(각진 면). n: 둘레 수, m: 높이 단 수 */
export function bush(k, x, y, z, rx, ry, rz, n, m, col, seed) {
  const r = rng(seed), J = [...Array(m + 1)].map(() => [...Array(n)].map(() => .84 + .3 * r()));
  const P = (i, j) => { const a = (i + (j & 1) * .5) / n * Math.PI * 2, t = j / m * Math.PI, q = J[j][i % n]; return [x + Math.cos(a) * Math.sin(t) * rx * q, y - Math.cos(t) * ry * (j && j < m ? q : 1), z - Math.sin(a) * Math.sin(t) * rz * q]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const c = shade(col, .62 + .5 * (j + .5) / m + .18 * r()), a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1);
    if (!j) k.face([a, e, d], c); else if (j === m - 1) k.face([a, b, d], c); else if (j & 1) { k.face([a, b, d], c); k.face([b, e, d], c); } else { k.face([a, b, e], c); k.face([a, e, d], c); }
  }
}
/** 다듬은 관목이나 왜성 침엽수 하나: 어두운 속(앞이 비치지 않게)과 바깥을 보는 잎 조각 leaves장(장마다 삼각형 하나). 윤곽은 잎이 만든다.
 *  y는 밑, h는 높이. cone: 뾰족한 침엽수. size: 잎 조각 길이. 잎 하나가 아니라 잔가지 끝 한 줌이라 실제 잎(1.5~3 cm, 회양목과 사철나무)보다 크다(추정) */
export function shrubby(k, x, y, z, rx, h, rz, leaves, size, col, seed, { cone, n = 6, m = 3, clipped = false } = {}) {
  const r = rng(seed), p1 = r() * 6, p2 = r() * 6, { PI, sin, cos, hypot, sqrt } = Math;
  const R = v => cone ? (v < .12 ? .72 + v * 2.3 : (1 - v) * 1.12 + .02) : sqrt(Math.max(0, 1 - Math.abs(v * 1.9 - .9) ** 2.6)), lump = (a, v) => 1 + .09 * sin(a * 3 + p1 + v * 5) + .07 * sin(a * 5 + p2 - v * 9);
  const at = (a, v, q) => { const w = R(v) * lump(a, v) * q; return [x + cos(a) * w * rx, y + h * v, z + sin(a) * w * rz]; };
  const core = (i, j) => at((i + (j & 1) * .5) / n * PI * 2, j / m * (cone ? .97 : .93), .86);
  // The small square beds around sculptures leave much of the shrub
  // visible between shoots. Give that crown a continuous diffuse normal.
  const crown = (points, c) => {
    if (!clipped) return k.face(points, c);
    k.face(points, c, points.map(([px,py,pz]) => unit([(px-x)/rx, (py-y)/h*2-.56, (pz-z)/rz])),
      points.map(([,py]) => shade(col, .145 + .4 * (py-y)/h)));
  };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const c = shade(col, .2 + .22 * j / m), a = core(i, j), b = core(i + 1, j), d = core(i, j + 1), e = core(i + 1, j + 1);
    if (j & 1) { crown([a, d, b], c); crown([b, d, e], c); }
    else { crown([a, e, b], c); crown([a, d, e], c); }
  }
  if (!cone) crown([...Array(n)].map((_, i) => core(n - i, m)), shade(col, .5));
  for (let i = 0; i < leaves; i++) {
    const u = (i + r()) / leaves, v = cone ? 1 - sqrt(1 - u * .998) : u ** (clipped ? .65 : .85), a = i * 2.39996 + r() * .5, q = .87 + r() * .13, o = at(a, v, q), e = .02;
    const s = (R(Math.min(1, v + e)) - R(Math.max(0, v - e))) / (2 * e) * (rx + rz) / 2 / h, N = unit([cos(a) / rx * rz, -s, sin(a)]);     // 바깥 방향
    const T = [-sin(a), 0, cos(a)], B = cross(T, N), t = r() * PI * 2, up = cone ? .75 : .55 + r() * .5, l = size * (.7 + r() * .6);
    const D = unit(T.map((g, j) => g * cos(t) + B[j] * sin(t) + N[j] * up)), S = unit(cross(D, unit(N.map(g => g + (r() - .5) * .8)))), w = l * (cone ? .3 : clipped ? .29 : .46);
    const A = o.map((g, j) => g - D[j] * l * .35 + S[j] * w), C = o.map((g, j) => g - D[j] * l * .35 - S[j] * w), E = o.map((g, j) => g + D[j] * l * .65), F = cross(sub(E, A), sub(C, A));
    const back = F[0] * N[0] + F[1] * N[1] + F[2] * N[2] < 0, c = shade(mix(col, [col[0] * 1.5, col[1] * 1.12, col[2] * .9], r() * .6), (.42 + .5 * v) * (.62 + r() * .75)), nn = N.map((g, j) => g * .8 + (r() - .5) * .7 + (j === 1 ? .15 : 0)), ns = unit(nn);
    const points = back ? [A, C, E] : [A, E, C];
    // Pale growing tips, shaded roots and a slight turn across the blade.
    if (clipped) k.face(points, c,
      points.map(p => unit(ns.map((g, j) => g + (p === E ? .24*D[j] : (p === A ? .4 : -.4)*S[j])))),
      points.map(p => p === E ? mix(c, [.27, .35, .065], .12 + .19*v) : shade(c, p === A ? .43 : .66)));
    else k.face(points, c, [ns, ns, ns]);
  }
}
/** Kit → THREE 지오메트리. scale: 축마다 나눌 값(폭 1, 층고 1 단위 소품), flip: z를 뒤집어 벽 뒤에 접음(거울 인스턴스용), extra: ex를 담을 속성 이름.
 *  A front part and a flipped one make a pair: userData.pair is where the flipped one starts, so prop-levels.js draws only the half in front of the wall. */
export function toGeometry(THREE, kits, { extra } = {}) {
  const list = [kits].flat().map(e => e.k ? e : { k: e }), W = list.map(e => e.k.weld());
  let nv = 0, ni = 0, top = 0, pair = 0;
  for (const w of W) nv += w.src.length;
  // 처음부터 크기를 세어 Float32Array에 바로 쓴다
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), X = extra ? new Float32Array(nv) : null;
  for (const w of W) ni += w.idx.length;
  // setIndex(배열)과 같은 형: 모든 정점이 한 번은 쓰이므로 가장 큰 번호는 nv - 1, 65535 이상이면 Uint32
  const I = nv - 1 >= 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let o = 0;
  list.forEach(({ k, scale: [a, b, c] = [1, 1, 1], flip }, e) => {
    const { src, idx } = W[e], f = flip ? -1 : 1;
    if (flip) pair ||= top;
    for (let q = 0; q < src.length; q++) {
      const v = k.v[src[q]], p = (o + q) * 3;
      P[p] = v[0] / a; P[p + 1] = v[1] / b; P[p + 2] = v[2] / c * f;
      const x = v[3] * a, y = v[4] * b, z = v[5] * c * f, l = Math.hypot(x, y, z) || 1;
      N[p] = x / l; N[p + 1] = y / l; N[p + 2] = z / l;
      C[p] = v[6]; C[p + 1] = v[7]; C[p + 2] = v[8]; if (X) X[o + q] = v[9];
    }
    for (let q = 0; q < idx.length; q++) I[top++] = idx[q] + o;
    o += src.length;
  });
  const g = new THREE.BufferGeometry(), A = (v, n) => new THREE.BufferAttribute(v, n);
  g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('color', A(C, 3)); if (extra) g.setAttribute(extra, A(X, 1));
  g.setIndex(new THREE.BufferAttribute(I, 1)); if (pair) g.userData.pair = pair;
  return g;
}
