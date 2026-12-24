// 길고양이와 비둘기의 모양 (DOM 없음). 디테일(2), 일반(1), 멀리(0) 세 버전이 같은 등뼈와 같은 색 자리를 쓰고 단면 수만 다르다.
// 디테일 버전에만 수염, 귀털, 발가락, 가슴 털, 깃 층이 있다. 크기는 다 자란 코리안 숏헤어와 집비둘기의 흔한 크기를 어림한 추정이다.
// 좌표: +z 가 얼굴 쪽, 땅 0, 미터.
const { PI, sin, cos, hypot, min, max, abs } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => [16, 8, 0].reduce((v, s) => v | Math.round(mix(a >> s & 255, b >> s & 255, t)) << s, 0);
/** 보는 거리(m)로 버전을 고른다. 겉면 차이가 한 픽셀에 못 미치는 거리에서 바꾸고, 경계에서 오락가락하지 않게 1 m 여유를 둔다 */
export const DETAIL_M = 5, NORMAL_M = 16;
export const levelAt = (d, low, now = -1) => !low && d < DETAIL_M + (now === 2) ? 2 : d < NORMAL_M + (now >= 1) ? 1 : 0;

function kit(T) {
  const P = [], C = [], I = [], col = new T.Color();
  const vert = (p, c) => { P.push(...p); col.setHex(c); C.push(col.r, col.g, col.b); return P.length / 3 - 1; };
  // 정점(자리 p, 반지름 [옆, 위])을 부드럽게 이은 관. shade(t, 각, 자리) 는 색. 각 0 은 옆(+x), PI/2 는 위쪽
  function tube(rows, n, steps, shade, hint = [1, 0, 0]) {
    const at = (i, k) => rows[max(0, min(rows.length - 1, i))][k], spline = (k, c, u) => {
      const i = min(rows.length - 2, u | 0), f = u - i, [a, b, d, e] = [-1, 0, 1, 2].map(j => at(i + j, k)[c]);
      return b + f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))) / 2;
    };
    const N = (rows.length - 1) * steps, pts = Array.from({ length: N + 1 }, (_, i) => { const u = i / steps; return { p: [0, 1, 2].map(c => spline(0, c, u)), r: [0, 1].map(c => max(.0008, spline(1, c, u))) }; });
    let prev;
    pts.forEach(({ p, r }, i) => {
      const a = pts[max(0, i - 1)].p, b = pts[min(N, i + 1)].p, t = b.map((v, c) => v - a[c]), l = hypot(...t) || 1; t.forEach((v, c) => { t[c] = v / l; });
      const d = hint[0] * t[0] + hint[1] * t[1] + hint[2] * t[2], s = hint.map((v, c) => v - t[c] * d), m = hypot(...s) || 1; s.forEach((v, c) => { s[c] = v / m; });
      const u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
      const ring = Array.from({ length: n }, (_, k) => { const g = k / n * 2 * PI, q = p.map((v, c) => v + s[c] * cos(g) * r[0] + u[c] * sin(g) * r[1]); return vert(q, shade(i / N, g, q)); });
      if (prev) for (let k = 0; k < n; k++) { const j = (k + 1) % n; I.push(prev[k], prev[j], ring[j], prev[k], ring[j], ring[k]); }
      if (i === 0 || i === N) { const c = vert(p, shade(i / N, PI / 2, p)); for (let k = 0; k < n; k++) { const j = (k + 1) % n; I.push(c, ...(i ? [ring[k], ring[j]] : [ring[j], ring[k]])); } }
      prev = ring;
    });
  }
  const egg = (c, r, n, shade) => {
    const f = typeof shade === 'function' ? shade : () => shade, L = max(3, n >> 1);
    let prev; const pole = z => { const p = [c[0], c[1], c[2] + r[2] * z]; return vert(p, f(p)); }, a = pole(-1);
    for (let i = 1; i < L; i++) {
      const q = -cos(i / L * PI), s = sin(i / L * PI), ring = Array.from({ length: n }, (_, k) => { const g = k / n * 2 * PI, p = [c[0] + r[0] * s * cos(g), c[1] + r[1] * s * sin(g), c[2] + r[2] * q]; return vert(p, f(p)); });
      for (let k = 0; k < n; k++) { const j = (k + 1) % n; if (prev) I.push(prev[k], prev[j], ring[j], prev[k], ring[j], ring[k]); else I.push(a, ring[j], ring[k]); }
      prev = ring;
    }
    const b = pole(1); for (let k = 0; k < n; k++) I.push(b, prev[k], prev[(k + 1) % n]);
  };
  // 양면으로 보이는 얇은 면(깃, 털)
  const card = (pts, c) => { const v = pts.map(p => vert(p, c)); for (let i = 2; i < v.length; i++) I.push(v[0], v[i - 1], v[i]); };
  const done = (flip = 1) => {
    for (let i = 0; flip < 0 && i < P.length; i += 3) P[i] = -P[i];
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  };
  // 지금부터 만드는 것을 at 둘레로 x축 회전(tilt)하고 옮긴다
  const mark = () => P.length, shift = (from, at, tilt, [dx, dy, dz]) => {
    const c = cos(tilt), s = sin(tilt);
    for (let i = from; i < P.length; i += 3) { const y = P[i + 1] - at[1], z = P[i + 2] - at[2]; P[i] += dx; P[i + 1] = at[1] + y * c - z * s + dy; P[i + 2] = at[2] + y * s + z * c + dz; }
  };
  return { tube, egg, card, done, mark, shift };
}

// 선 고양이의 등뼈, 꼬리, 머리 옮김. eat 는 앞을 낮추고 그릇에 고개를 숙인 모양
const STAND = {
  stand: { spine: [[.272, -.18, .02, .02], [.264, -.158, .042, .05], [.257, -.11, .048, .06], [.25, -.04, .049, .054], [.25, .035, .048, .058], [.262, .088, .043, .052], [.292, .128, .036, .038], [.322, .155, .031, .03]],
    tail: [[0, .278, -.175, .015], [0, .31, -.215, .0145], [.004, .365, -.245, .014], [.01, .425, -.25, .013], [.018, .478, -.232, .012], [.024, .505, -.208, .007]], head: [0, [0, -.008, .095]] },
  eat: { spine: [[.262, -.18, .02, .02], [.252, -.158, .042, .05], [.24, -.11, .048, .058], [.218, -.04, .049, .054], [.195, .03, .048, .056], [.172, .085, .043, .049], [.142, .13, .036, .037], [.118, .165, .031, .03]],
    tail: [[0, .258, -.175, .015], [.01, .215, -.22, .0145], [.025, .15, -.255, .014], [.04, .085, -.29, .013], [.052, .035, -.34, .012], [.056, .02, -.39, .007]], head: [.55, [0, -.23, .115]] },
};
/** 앉은 고양이 한 마리. coat 는 cat-core.js COATS 의 한 벌 */
export function catGeometry(T, coat, level, pose = 'sit') {
  const { tube, egg, card, done, mark, shift } = kit(T), up = STAND[pose], fine = level === 2, far = level === 0;
  const { id, body: B, mark: M } = coat, W = id === 'white' ? B : coat.paw, tabby = id === 'cheese' || id === 'mackerel', white = tabby ? W : id === 'calico' ? B : W;
  const n = [7, 12, 16][level], k = [1, 4, 6][level];
  // 무늬: 줄무늬는 등에서 옆구리로, 삼색은 얼룩, 턱시도는 가슴과 발만 희다
  const stripe = (v, on) => far ? blend(B, M, .3) : on && sin(v) > .25 ? M : B;
  const coatAt = ([x, y, z], v) => {
    if (id === 'calico') return x > .012 && y > .1 && z < .02 || y > .35 && x < -.004 ? M : x < -.02 && y < .2 && z < -.05 ? W : B;
    return tabby ? stripe(v, true) : B;
  };
  const bib = ([x, y, z], c) => (tabby || id === 'tuxedo') && z > .045 - (y - .2) ** 2 * 4 + abs(x) * .6 && y < .3 ? white : c;
  if (up) { // 선 자세: 다리는 legGeometry 가 따로 그린다
    const patch = (p, v) => id === 'calico' ? p[0] > .01 && p[2] < .03 && p[2] > -.12 ? M : p[0] < -.02 && p[2] < -.05 ? W : B : coatAt(p, v);
    tube(up.spine.map(([y, z, a, b]) => [[0, y, z], [a, b]]), n, k, (t, a, p) => (tabby || id === 'tuxedo') && sin(a) < -.35 && p[2] > -.1 ? white : patch(p, t * 46), [1, 0, 0]);
    tube(up.tail.map(([x, y, z, r]) => [[x, y, z], [r, r]]), far ? 5 : n - 4, far ? 1 : k, t => tabby ? far ? blend(B, M, .5) : t > .88 || sin(t * 52) > .1 ? M : B : id === 'calico' ? t > .5 ? W : M : B);
  } else {
  // 몸통: 엉덩이에서 목까지 한 등뼈
  tube([[[0, .045, -.158], [.03, .03]], [[0, .085, -.128], [.08, .07]], [[0, .13, -.08], [.092, .083]], [[0, .18, -.03], [.08, .074]], [[0, .225, .008], [.068, .064]], [[0, .268, .034], [.052, .05]], [[0, .305, .055], [.045, .042]], [[0, .335, .072], [.034, .032]]],
    n, k, (t, a, p) => bib(p, coatAt(p, t * 46)));
  for (const s of [-1, 1]) {
    // 웅크린 뒷다리와 발
    egg([s * .066, .078, -.052], [.042, .072, .088], n, p => coatAt(p, (p[1] + p[2]) * 150));
    tube([[[s * .078, .02, -.05], [.016, .016]], [[s * .08, .018, .01], [.019, .017]], [[s * .078, .015, .052], [.02, .015]], [[s * .077, .012, .068], [.011, .008]]], far ? 5 : n - 4, far ? 1 : 2, t => t > .45 || !tabby ? id === 'calico' ? B : W : B);
    // 앞다리: 어깨에서 곧게 내려와 발등에서 앞으로 꺾인다
    tube([[[s * .04, .215, .022], [.028, .034]], [[s * .037, .15, .056], [.021, .023]], [[s * .034, .08, .07], [.0165, .017]], [[s * .034, .035, .073], [.0165, .0165]], [[s * .034, .016, .088], [.02, .014]], [[s * .034, .012, .108], [.012, .008]]],
      far ? 5 : n - 2, far ? 1 : 3, (t, a, p) => id === 'tuxedo' || tabby ? p[1] < (tabby ? .045 : .07) ? W : coatAt(p, p[1] * 190) : id === 'calico' ? B : B, [1, 0, 0]);
    if (fine) for (let j = -1; j < 2; j++) { egg([s * .034 + j * .0115, .011, .104], [.0075, .0085, .011], 8, id === 'calico' ? B : W); egg([s * .077 + j * .011, .01, .063], [.007, .008, .011], 8, id === 'calico' ? B : W); }
  }
  // 꼬리: 몸 옆으로 돌아 앞발 쪽에 끝을 둔다
  tube([[[.01, .05, -.15], [.02, .02]], [[.06, .024, -.182], [.02, .02]], [[.115, .02, -.142], [.019, .019]], [[.135, .019, -.07], [.018, .018]], [[.122, .018, .002], [.0165, .0165]], [[.092, .017, .052], [.013, .013]], [[.078, .016, .066], [.005, .005]]],
    far ? 5 : n - 4, far ? 1 : k, t => tabby ? far ? blend(B, M, .5) : t > .88 || sin(t * 52) > .1 ? M : B : id === 'calico' ? t > .5 ? W : M : B, [0, 1, 0]);
  }
  const from = mark();
  // 머리: 납작한 공에 볼, 주둥이
  const H = [0, .345, .078], face = p => {
    if (id === 'calico') return p[1] > .335 && p[2] < .128 ? p[0] > .006 ? W : p[0] < -.006 ? M : B : B;
    if (id === 'tuxedo') return p[2] > .1 && p[1] < .335 - abs(p[0]) * .3 ? W : B;
    if (tabby) return p[2] > .108 && p[1] < .33 ? W : far ? B : p[1] > .362 && sin(p[0] * 330) > .2 ? M : p[1] < .345 && p[2] < .1 && sin(p[1] * 420) > .4 ? M : B;
    return B;
  };
  egg(H, [.058, .049, .053], far ? 9 : fine ? 22 : 16, face);
  if (!far) for (const s of [-1, 1]) egg([s * .03, .326, .092], [.026, .023, .026], n - 2, face);
  egg([0, .325, .124], [.022, .0155, .017], far ? 6 : n - 2, tabby || id === 'tuxedo' ? W : id === 'white' ? 0xf6f0ea : id === 'black' ? 0x232327 : B);
  egg([0, .3335, .139], [.0062, .0045, .005], far ? 4 : 8, id === 'black' || id === 'tuxedo' ? 0x3a2b2c : 0xc98383);
  for (const s of [-1, 1]) {
    // 귀: 안쪽이 분홍인 세모
    const a = [s * .01, .384, .078], b = [s * .055, .358, .068], c = [s * .046, .422, .062], d = [s * .036, .372, .044], ear = id === 'calico' ? s > 0 ? W : M : M;
    card([a, b, c], far ? blend(ear, 0xd9a3a0, .18) : id === 'black' ? 0x3b3234 : 0xd9a3a0); card([b, d, c], ear); card([d, a, c], ear);
    if (!far) { const e = (p, q, t) => p.map((v, i) => mix(v, q[i], t) + (i === 2 ? .0015 : 0)); card([a, e(a, b, .16), e(c, b, .12), c], ear); card([e(b, a, .14), b, c, e(c, a, .1)], ear); }
    if (fine) for (let j = 0; j < 4; j++) { const x = s * (.02 + j * .006); card([[x, .378 - j * .003, .08], [x + s * .003, .377 - j * .003, .08], [x + s * (.006 - j * .002), .4 - j * .003, .083]], 0xf0e6dc); }
    // 눈: 호박색 또는 연두 눈동자와 세로 동공
    const eye = [s * .0235, .3475, .1215], iris = id === 'black' || id === 'tuxedo' ? 0xd9b440 : id === 'white' ? 0x86b4cf : 0xb9b254;
    if (far) egg(eye, [.0095, .0095, .006], 5, 0x3a3a2c);
    else {
      egg(eye, [.0125, .0112, .0075], fine ? 14 : 10, 0x1d1a18); egg([eye[0], eye[1], eye[2] + .0022], [.0108, .0098, .0068], fine ? 14 : 10, iris);
      egg([eye[0], eye[1], eye[2] + .0056], [.0034, .0082, .0041], 8, 0x0d0c0c);
      if (fine) egg([eye[0] + .003, eye[1] + .0042, eye[2] + .0084], [.0019, .0019, .0014], 6, 0xffffff);
    }
    if (fine) {
      // 수염과 눈썹 수염
      for (let j = 0; j < 4; j++) { const y = .328 - j * .004, dy = .012 - j * .009; card([[s * .015, y, .131], [s * .015, y - .0011, .131], [s * (.082 - j * .004), y + dy, .118 - j * .003]], id === 'white' || id === 'calico' ? 0xd8d4cc : 0xf4f4f0); }
      for (let j = 0; j < 2; j++) card([[s * (.02 + j * .006), .361, .118], [s * (.0212 + j * .006), .361, .118], [s * (.03 + j * .012), .395, .115]], 0xeeeeea);
      // 볼 털
      for (let j = 0; j < 5; j++) { const y = .335 - j * .007; card([[s * .052, y + .005, .078], [s * .05, y - .005, .084], [s * (.068 - j * .002), y - .011, .07]], face([s * .05, y, .08])); }
    }
  }
  if (fine) {
    // 입가 선과 가슴 털
    for (const s of [-1, 1]) card([[0, .3285, .1408], [0, .3272, .1412], [s * .0085, .3218, .1375], [s * .0095, .3232, .1368]], 0x4a3734);
    if (!up) for (let r = 0; r < 5; r++) for (let j = -2; j <= 2; j++) { const x = j * .012 + (r & 1) * .006, y = .285 - r * .02, z = .088 - r * .003 - abs(x) * .55; card([[x - .007, y + .012, z - .004], [x + .007, y + .012, z - .004], [x, y - .012, z + .006]], bib([x, y, z + .02], coatAt([x, y, .06], r))); }
  }
  if (up) shift(from, H, ...up.head);
  return done();
}
/** 선 고양이의 다리 하나. 엉덩이 관절이 원점이고 아래로 LEG 미터 */
export const LEG = .235;
export function legGeometry(T, coat, level) {
  const { tube, done } = kit(T), { id, body: B, mark: M } = coat, sock = id === 'black' ? B : id === 'calico' ? B : coat.paw;
  tube([[[0, .045, 0], [.008, .012]], [[0, .02, 0], [.02, .036]], [[0, -.05, .004], [.018, .027]], [[0, -.12, -.008], [.0125, .0145]], [[0, -.195, 0], [.0115, .012]], [[0, -.221, .01], [.0155, .0115]], [[0, -.228, .03], [.01, .007]]], level ? 10 : 5, level ? 3 : 1,
    t => t > .7 ? sock : /cheese|mackerel/.test(id) && level && sin(t * 40) > .3 ? M : B, [1, 0, 0]);
  return done();
}

const GREY = 0xa4a9b2, DARK = 0x4c515b, NECK = 0x4f6b62, WINE = 0x6d5872, PALE = 0xb9bec6;
/** 비둘기 한 마리. fold: 날개를 접고 앉은 모양, 아니면 나는 몸통(날개는 wingGeometry) */
export function pigeonGeometry(T, level, fold) {
  const { tube, egg, card, done } = kit(T), fine = level === 2, far = level === 0, n = [6, 10, 14][level], k = [1, 3, 4][level];
  const y0 = fold ? 0 : -.02;
  // 꼬리 뿌리에서 가슴, 목, 머리까지 한 줄로 잇는다. 목은 보는 자리에 따라 초록과 자주로 물든다
  tube([[[0, .085 + y0, -.135], [.02, .009]], [[0, .092 + y0, -.085], [.036, .027]], [[0, .096 + y0, -.02], [.046, .042]], [[0, .108 + y0, .035], [.045, .046]], [[0, .137 + y0, .068], [.034, .034]], [[0, .168 + y0, .08], [.021, .022]], [[0, .193 + y0, .087], [.02, .0205]], [[0, .202 + y0, .1], [.016, .0145]], [[0, .2 + y0, .112], [.008, .0075]]],
    n, k, (t, a, p) => { const y = p[1] - y0; return y > .177 ? DARK : y > .145 ? sin(a * 2 + 1) > 0 || far ? NECK : WINE : y > .125 && p[2] > .03 ? far ? NECK : sin(a * 3) > 0 ? WINE : NECK : GREY; });
  // 꽁지: 끝에 검은 띠
  const tail = fine ? 7 : far ? 1 : 3;
  for (let j = 0; j < tail; j++) {
    const u = tail > 1 ? j / (tail - 1) * 2 - 1 : 0, w = far ? .026 : .042 / tail + .006, q = fold ? 1 : 1.7, x0 = u * .014, x1 = u * .026 * q, y = .088 + y0 - abs(u) * .003, e = z => [mix(x0, x1, z), y - z * .022, -.115 - z * .085];
    const row = (z, s) => { const p = e(z); return [p[0] + s * w * (.5 + z * .3), p[1], p[2]]; };
    card([row(0, -1), row(0, 1), row(.72, 1), row(.72, -1)], GREY); card([row(.72, -1), row(.72, 1), row(1, .8), row(1, -.8)], DARK);
  }
  // 부리, 납막, 눈
  tube([[[0, .1985 + y0, .108], [.0052, .0052]], [[0, .1965 + y0, .12], [.0036, .0034]], [[0, .192 + y0, .131], [.0008, .0008]]], far ? 4 : 6, far ? 1 : 2, () => 0x3d3b3e);
  if (!far) egg([0, .2025 + y0, .1135], [.0048, .003, .0048], 6, 0xe9e6e0);
  for (const s of [-1, 1]) {
    egg([s * .0158, .202 + y0, .097], [.003, .0048, .0048], far ? 4 : 8, 0xd8702b);
    if (!far) egg([s * .018, .202 + y0, .0972], [.0015, .0024, .0024], 6, 0x141212);
    if (fold) {
      // 접은 날개: 어깨에서 꼬리 쪽으로 좁아지고 검은 띠가 두 줄 있다
      const bar = t => t > .5 && t < .58 || t > .67 && t < .75;
      const W = [[[.034, .122, .058], [.006, .012]], [[.041, .117, .03], [.0095, .029]], [[.043, .11, -.02], [.0105, .032]], [[.037, .102, -.075], [.0095, .025]], [[.025, .097, -.125], [.0065, .014]], [[.012, .094, -.17], [.003, .005]]].map(([p, r]) => [[s * p[0], p[1], p[2]], r]);
      tube(W, far ? 5 : n, far ? 2 : k + 1, t => far ? t > .55 && t < .75 || t > .85 ? blend(PALE, DARK, .6) : PALE : bar(t) || t > .84 ? DARK : PALE);
      if (fine) {
        // 덮깃 층: 날개 겉면을 따라 비늘처럼 겹친다
        const on = (t, a, l) => { const u = min(4.999, t * 5), i = u | 0, f = u - i, m = (q, c) => mix(W[i][q][c], W[i + 1][q][c], f); return [m(0, 0) + s * (m(1, 0) + l) * cos(a), m(0, 1) + (m(1, 1) + l) * sin(a), m(0, 2)]; };
        for (let r = 0; r < 9; r++) for (let j = 0; j < 5; j++) {
          const t = .74 - r * .07, a = 1.05 - (j + (r & 1) * .5) * .42, w = .23, c = bar(t + .05) ? DARK : (r + j) % 2 ? 0xafb5bd : 0xc3c8cf;
          card([on(t, a + w, .0006), on(t, a - w, .0006), on(t + .06, a - w * .9, .002), on(t + .085, a, .0028), on(t + .06, a + w * .9, .002)], c);
        }
      }
      // 분홍 발: 앞 발가락 셋, 뒤 하나
      tube([[[s * .02, .066, .0], [.011, .011]], [[s * .021, .036, .006], [.0044, .0044]], [[s * .021, .006, .004], [.0036, .0036]]], far ? 4 : 6, far ? 1 : 2, t => t < .4 ? GREY : 0xc56a63);
      for (const a of far ? [0] : [-.5, 0, .5, PI]) { const l = a === PI ? .014 : .026, x = s * .021, q = [sin(a), cos(a)]; tube([[[x, .005, .004], [.0034, .0034]], [[x + q[0] * l, .003, .004 + q[1] * l], [.0018, .002]]], 4, 1, () => 0xc56a63, [q[1], 0, -q[0]]); if (fine) card([[x + q[0] * l - q[1] * .0015, .004, .004 + q[1] * l], [x + q[0] * l + q[1] * .0015, .004, .004 + q[1] * l], [x + q[0] * (l + .006), .0005, .004 + q[1] * (l + .006)]], 0x2f2b2b); }
    }
  }
  return done();
}
/** 편 날개 한쪽. 어깨가 원점이고 side 1 은 +x 쪽, -1 은 그 거울상이다 */
export function wingGeometry(T, level, side = 1) {
  const { tube, card, done } = kit(T), far = level === 0, fingers = [3, 7, 10][level];
  tube([[[0, 0, .03], [.012, .008]], [[.09, .008, .045], [.01, .007]], [[.17, .006, .03], [.007, .005]], [[.24, .002, .0], [.003, .002]]], far ? 4 : 6, far ? 1 : 3, () => PALE, [0, 0, 1]);
  const lead = u => [u * .24, .006 * sin(u * PI), .03 + .018 * sin(u * PI) - u * u * .03], edge = u => [u * .25, -.002, -.075 + .012 * sin(u * 9) - (u > .55 ? (u - .55) * .02 : 0)];
  for (let j = 0; j < fingers; j++) {
    const a = j / fingers, b = (j + 1) / fingers, A = lead(a), Bq = lead(b), E = edge(a), F = edge(b), on = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
    // 안쪽은 밝고, 검은 띠, 끝은 어둡다
    card([A, Bq, on(Bq, F, .5), on(A, E, .5)], PALE); card([on(A, E, .5), on(Bq, F, .5), on(Bq, F, .66), on(A, E, .66)], DARK);
    card([on(A, E, .66), on(Bq, F, .66), on(on(Bq, F, .94), E, .06), on(E, F, .45), on(E, A, .06)], a > .6 ? DARK : GREY);
  }
  return done(side);
}
// 무리 안의 털빛: 흔한 회색에 짙은 색, 붉은 갈색, 흰 새가 섞인다 (비율은 추정)
export const PLUMAGE = [0xffffff, 0xf2f4f8, 0x7d8088, 0xffffff, 0xd8dbe2, 0x8d7a72, 0xffffff, 0xb9bcc4, 0xf6f8ff, 0x9a9da6];

export const coatMat = T => new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .9, side: T.DoubleSide });
// 그릴 때마다 카메라 거리로 버전을 고른다. 줌을 하면 화면에 커 보이는 만큼 가까운 것으로 친다. 고른 모양은 다음 프레임부터 보인다
function leveled(mesh, at, build, low) {
  const made = [];
  let now = 1;
  mesh.geometry = made[now] = build(now);
  mesh.onBeforeRender = (r, s, camera) => {
    const e = camera.matrixWorld.elements, zoom = camera.projectionMatrix.elements[5] / 1.732 || 1, next = levelAt(at(e[12], e[13], e[14]) / zoom, low?.(), now);
    if (next !== now) mesh.geometry = made[now = next] ||= build(next);
  };
  return () => { for (const g of made) g?.dispose(); };
}

/** 길고양이 한 마리를 놓는다. 그리기 한 번. 돌려준 함수를 부르면 치운다 */
export function placeCat(T, scene, c, y, low) {
  const mesh = new T.Mesh(undefined, coatMat(T)), free = leveled(mesh, (x, h, z) => hypot(x - c.x, h - y - .2, z - c.z), l => catGeometry(T, c.coat, l), low);
  mesh.name = 'journey-cat'; mesh.position.set(c.x, y, c.z); mesh.rotation.y = c.yaw; mesh.castShadow = true;
  scene.add(mesh);
  return () => { scene.remove(mesh); free(); mesh.material.dispose(); };
}

/** 비둘기 무리. 앉아 있으면 그리기 한 번, 나는 동안은 양쪽 날개까지 세 번. pose(i) 는 { x, y, z, yaw, flap(없으면 앉음) } */
export function placeFlock(T, scene, n, low) {
  const mat = coatMat(T), at = [0, 0, 0], dm = new T.Object3D(), tint = new T.Color(), near = (x, y, z) => max(0, hypot(x - at[0], y - at[1], z - at[2]) - 2.5);
  let air = false;
  const make = (name, build) => {
    const m = new T.InstancedMesh(undefined, mat, n), free = leveled(m, near, build, low);
    m.name = name; m.frustumCulled = false; m.castShadow = true;
    for (let i = 0; i < n; i++) m.setColorAt(i, tint.setHex(PLUMAGE[i % PLUMAGE.length]));
    scene.add(m); return { m, free };
  };
  const sit = make('journey-pigeons', l => pigeonGeometry(T, l, true)), fly = [];
  function draw(pose) {
    const P = Array.from({ length: n }, (_, i) => pose(i));
    for (const k of [0, 1, 2]) at[k] = P.reduce((s, b) => s + [b.x, b.y, b.z][k], 0) / n;
    air = P.some(b => b.flap != null);
    if (air && !fly.length) fly.push(make('journey-pigeon-bodies', l => pigeonGeometry(T, l, false)), ...[1, -1].map(s => make('journey-pigeon-wings', l => wingGeometry(T, l, s))));
    sit.m.visible = !air; for (const f of fly) f.m.visible = air;
    P.forEach((b, i) => {
      dm.position.set(b.x, b.y, b.z); dm.rotation.set(0, b.yaw, 0); dm.scale.setScalar(.95 + i * 7 % 10 * .011); dm.updateMatrix();
      sit.m.setMatrixAt(i, dm.matrix);
      if (!air) return;
      fly[0].m.setMatrixAt(i, dm.matrix);
      for (const s of [1, -1]) {
        const cs = cos(b.yaw), sn = sin(b.yaw), ox = s * .035, oz = .02;
        dm.position.set(b.x + ox * cs + oz * sn, b.y + .095, b.z - ox * sn + oz * cs); dm.rotation.set(0, b.yaw, s * (b.flap || 0)); dm.updateMatrix();
        fly[s > 0 ? 1 : 2].m.setMatrixAt(i, dm.matrix);
      }
    });
    for (const f of [sit, ...fly]) f.m.instanceMatrix.needsUpdate = true;
  }
  return { draw, drop() { for (const f of [sit, ...fly]) { scene.remove(f.m); f.free(); f.m.dispose(); } mat.dispose(); } };
}
