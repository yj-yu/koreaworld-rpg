// 디테일한 버전에만 더하는 부품 (중화질 이상에서 가까이 볼 때). 일반 버전의 크기, 윤곽, 색, 도색은 건드리지 않는다.
// 둥근 면을 더 매끈하게 하는 대신 눈에 보이는 것을 더한다: 경첩, 걸쇠, 볼트, 배관, 계기, 안전띠, 와이퍼, 방전 심지.
// 모양과 자리는 같은 급에서 흔한 배치를 따른 추정이다.
import { mesh, append, tri, quad, span, lathe, tube, blob, rbox } from './smooth-mesh.mjs';

const { sin, cos, PI, hypot } = Math;
const DARK = 0x1b1f25, STEEL = 0x9aa3ab, CHROME = 0xc9ced3, IRON = 0x59626c, BELT = 0x2a2f36, WHITE = 0xf2f4f6, FACE = 0x0c0f13;
const pair = f => { f(1); f(-1); };
/** 동체 겉면의 점과 바깥 법선: s 1 왼쪽 -1 오른쪽 */
function onHull(H, s, z, v) {
  const p = H.at(s)(z, v), a = H.at(s)(z, v + .004), b = H.at(s)(z, v - .004), f = H.at(s)(z + .01, v), g = H.at(s)(z - .01, v), u = a.map((q, i) => q - b[i]), w = f.map((q, i) => q - g[i]);
  let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = hypot(...n) || 1, k = n[0] * s < 0 ? -1 : 1;
  n = n.map(q => q * k / l); return [p, n];
}
/** 둥근머리 볼트나 걸쇠: at 에서 dir 쪽으로 튀어나온다 */
export const bolt = (M, at, dir, r = .012, hex = STEEL, seg = 6) => lathe(M, [[r, -r * .3], [r, r * .45], [r * .6, r * .8], [0, r * .8]], hex, { at, dir, seg, crease: .5 });
/** 겉면에 붙은 볼트 줄: pts [[z, y]...] */
const rivets = (M, H, s, pts, r, hex) => { for (const [z, y] of pts) { const [p, n] = onHull(H, s, z, H.v(z, y)); bolt(M, p, n, r, hex); } };
/** 겉면에 붙은 문손잡이나 경첩: 두 점을 잇는 납작한 막대 */
function bar(M, H, s, a, b, r, hex, lift = .012) {
  const [p, n] = onHull(H, s, a[0], H.v(...a)), [q, m] = onHull(H, s, b[0], H.v(...b));
  tube(M, [p, p.map((v, i) => v + n[i] * lift), q.map((v, i) => v + m[i] * lift), q], r, hex, { seg: 6 });
}
/** 둥근 계기: 테, 눈금판, 바늘. 얼굴은 -z 를 본다 */
function gauge(M, x, y, z, r, hex = WHITE) {
  lathe(M, [[r, 0], [r, .012], [r * .82, .012], [r * .8, .005], [0, .005]], [IRON, IRON, FACE, FACE], { at: [x, y, z], dir: [0, 0, -1], seg: 14 });
  const a = x * 37 + y * 11, n = [0, 0, -1], q = (t, w, d) => [x + cos(a + t) * w, y + sin(a + t) * w, z - .0075 - d];
  tri(M, hex, q(0, r * .7, 0), q(2.2, r * .12, 0), q(-2.2, r * .12, 0), n, n, n);
  for (const t of span(-.6, PI + .6, 6)) { const c = cos(t), e = sin(t), w = r * .04, i = r * .62, o = r * .76; quad(M, hex, [x + c * i - e * w, y + e * i + c * w, z - .0073], [x + c * o - e * w, y + e * o + c * w, z - .0073], [x + c * o + e * w, y + e * o - c * w, z - .0073], [x + c * i + e * w, y + e * i - c * w, z - .0073], n, n, n, n); }
}
/** 어깨와 허리 안전띠: 좌석 seat(x, y, z, w) 와 같은 자리값 */
function harness(M, x, y, z, w = .44) {
  pair(k => { tube(M, [[x + k * w * .2, y + .7, z - .235], [x + k * w * .17, y + .45, z - .165], [x + k * w * .06, y + .2, z - .1]], .017, BELT, { seg: 6, flat: [1, .3], up: [1, 0, 0] }); tube(M, [[x + k * w * .5, y + .13, z - .16], [x + k * w * .24, y + .15, z - .07], [x, y + .16, z - .03]], .018, BELT, { seg: 6, flat: [1, .3], up: [0, 0, 1] }); });
  rbox(M, CHROME, [x, y + .165, z - .03], [.05, .02, .045], .006);
}
/** 날개 뒷전의 방전 심지 */
const wick = (M, [x, y, z], l = .13) => tube(M, [[x, y, z + .02], [x, y - .004, z - l]], .004, DARK, { seg: 4 });

export function planeDetail(B, P, H) {
  pair(s => {
    // 문: 경첩 두 개, 튀어나온 손잡이, 걸쇠. 엔진 덮개 고정 나사와 경첩 줄
    for (const y of [.86, 1.24]) { const [p, n] = onHull(H, s, 1.44, H.v(1.44, y)); rbox(B, STEEL, p.map((v, i) => v + n[i] * .008), [.025, .075, .05], .006); }
    bar(B, H, s, [.64, 1.22], [.49, 1.22], .011, CHROME, .024);
    rivets(B, H, s, [...span(.78, 1.5, 6).flatMap(y => [[3.33, y], [2.48, y]]), ...span(2.6, 3.24, 5).map(z => [z, .79]), ...span(2.6, 3.24, 5).map(z => [z, 1.51])], .011, STEEL);
    // 꼬리 동체 이음매를 따라 난 못 줄
    for (const z of [-1.2, -1.95, -2.7, -3.4]) { const [, y0, y1] = H.sec(z); rivets(B, H, s, span(y0 + (y1 - y0) * .12, y1 - (y1 - y0) * .1, 8).map(y => [z + .02, y]), .006, 0xc2c9d0); }
    // 발판, 견인 고리, 연료 배출구, 날개 아래 점검창
    tube(B, [[s * .5, .72, .3], [s * .66, .44, .34], [s * .66, .42, .22]], .012, DARK, { seg: 6 }); rbox(B, DARK, [s * .68, .43, .28], [.12, .015, .1], .005);
    tube(B, span(0, 1, 8).map(t => [s * 2.62 + .03 * cos(2 * PI * t), 2.03 + .035 * sin(2 * PI * t), .98]), .006, STEEL, { seg: 5, cap: false });
    for (const [x, z] of [[.95, .78], [1.6, .5]]) lathe(B, [[.02, 0], [.014, .03], [0, .032]], CHROME, { at: [s * x, 1.99, z], dir: [0, -1, 0], seg: 8 });
    // 플랩과 보조날개 경첩, 추, 방전 심지
    for (const [x, z] of [[.95, .42], [2.2, .43], [3.0, .5], [3.9, .56], [4.7, .62]]) { rbox(B, STEEL, [s * x, 2.055 + x * .021, z], [.018, .05, .16], .005); bolt(B, [s * x + .012, 2.045 + x * .021, z - .04], [1, 0, 0], .01); }
    for (const [x, z] of [[3.4, .22], [4.0, .29], [4.6, .36], [5.15, .43]]) wick(B, [s * x, 2.12 + (x - 2.55) * .03, z]);
    for (const x of [.7, 1.1, 1.4]) wick(B, [s * x, 1.335, -4.0], .1);
    // 브레이크: 원판, 물림쇠, 다리를 타는 호스
    lathe(B, [[.05, 0], [.105, 0], [.105, .012], [.05, .012]], CHROME, { at: [s * 1.165, .19, 1.02], dir: [s, 0, 0], seg: 18 }); rbox(B, IRON, [s * 1.165, .27, .97], [.05, .07, .07], .01);
    tube(B, [[s * .5, .52, .985], [s * .85, .38, .975], [s * 1.08, .245, .975], [s * 1.15, .27, .97]], .007, DARK, { seg: 5, soft: true, step: 3 });
    // 실내: 안전띠, 발판 페달, 조종간 축
    harness(B, s * .26, .84, .78, .42); harness(B, s * .24, .84, -.12, .42);
    for (const k of [-.08, .08]) { rbox(B, IRON, [s * .26 + k, .92, 2.02], [.07, .1, .02], .008, .4); tube(B, [[s * .26 + k, .78, 2.1], [s * .26 + k, .9, 2.03]], .008, DARK, { seg: 5 }); }
  });
  // 계기판: 둥근 계기 여섯, 손잡이 셋, 스위치 줄
  rbox(B, 0x23272d, [0, 1.17, 1.91], [.8, .12, .16], .015); for (const x of [-.33, -.22, .22, .33]) gauge(B, x, 1.165, 1.829, .036);
  for (const [x, hex] of [[-.05, DARK], [0, 0x2f6fa8], [.05, 0xb3262d]]) { tube(B, [[x, 1.16, 1.84], [x, 1.155, 1.78]], .005, CHROME, { seg: 5 }); blob(B, [x, 1.155, 1.77], [.016, .016, .013], hex, 8); }
  for (const x of span(-.34, .34, 9)) rbox(B, CHROME, [x, 1.216, 1.828], [.012, .02, .02], .003);
  // 앞바퀴 완충 다리의 가위 링크와 조향 막대, 배기관 테, 공기 거르개 살
  tube(B, [[0, .62, 2.86], [0, .5, 2.78], [0, .38, 2.9]], .014, STEEL, { seg: 6 }); lathe(B, [[.05, 0], [.05, .06]], IRON, { at: [0, .56, 2.89], seg: 12 }); lathe(B, [[.05, 0], [.05, .02]], IRON, { at: [0, .4, 2.925], seg: 12 });
  tube(B, span(0, 1, 12).map(t => [.26 + .037 * cos(2 * PI * t), .505 + .037 * sin(2 * PI * t), 2.4]), .006, 0x8d8478, { seg: 5, cap: false });
  for (const x of span(-.035, .035, 3)) rbox(B, IRON, [x, .93, 3.788], [.006, .1, .008], .002);
  // 등 위 통신 안테나와 방향타 경첩
  tube(B, [[-.16, 2.12, -.2], [-.16, 2.4, -.42]], .006, DARK, { seg: 5 }); lathe(B, [[.03, 0], [.02, .02], [0, .022]], WHITE, { at: [-.16, 2.115, -.2], seg: 10 });
  for (const [y, z] of [[1.75, -3.66], [2.1, -3.71], [2.42, -3.8]]) rbox(B, STEEL, [0, y, z], [.085, .025, .06], .006);
  // 프로펠러 뿌리 테와 스피너 나사
  pair(s => { lathe(P, [[.062, 0], [.062, .03], [.05, .036]], STEEL, { at: [s * .165, 0, 0], dir: [s, 0, 0], seg: 12 }); });
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 2 * PI; bolt(P, [cos(a) * .174, sin(a) * .174, -.045], [cos(a), sin(a), 0], .008, IRON); }
}

export function heliDetail(B, R, Q, H, C, L) {
  pair(s => {
    // 문: 경첩, 튀어나온 손잡이, 미닫이문 롤러
    for (const y of [.82, 1.12]) { const [p, n] = onHull(H, s, 1.735, H.v(1.735, y)); rbox(B, STEEL, p.map((v, i) => v + n[i] * .008), [.03, .08, .055], .008); }
    for (const z of L.door && s > 0 ? [.8] : [.8, -.24]) bar(B, H, s, [z, 1.017], [z - .16, 1.017], .012, CHROME, .028);
    for (const z of [-.7, -1.2, -1.7]) { const [p, n] = onHull(H, s, z, H.v(z, 1.035)); bolt(B, p, n, .018, IRON, 8); }
    // 주유구, 외부 전원 덮개, 손잡이, 옆 공기구
    { const [p, n] = onHull(H, s, -1.64, H.v(-1.64, 1.72)); if (s > 0) { lathe(B, [[.075, 0], [.075, .012], [.06, .016], [0, .016]], [STEEL, STEEL, 0xb3262d], { at: p, dir: n, seg: 18 }); } }
    bar(B, H, s, [.62, 2.0], [.62, 1.78], .01, DARK, .035);
    // 꼬리 관 이음 고리의 못 줄, 등을 따라가는 구동축 덮개 걸쇠
    for (const z of [-3.5, -4.4, -5.3, -6.2, -7.0]) { const [, y0, y1] = H.sec(z); rivets(B, H, s, span(y0 + (y1 - y0) * .1, y1 - (y1 - y0) * .1, 7).map(y => [z, y]), .007, IRON); }
    for (const z of span(-3.7, -6.0, 6)) { const y1 = H.sec(z)[2]; rbox(B, STEEL, [s * .075, y1 - .018, z], [.03, .022, .06], .005); }
    // 엔진 덮개 걸쇠와 경첩
    for (const z of [.15, -.25, -.65, -1.0]) { const [p, n] = onHull(C, s, z, C.v(z, 2.07)); rbox(B, CHROME, p.map((v, i) => v + n[i] * .006), [.018, .03, .065], .005); }
    for (const z of [.05, -.55, -1.0]) { const [p, n] = onHull(C, s, z, C.v(z, 2.44)); tube(B, [[p[0] + n[0] * .006, p[1] + n[1] * .006, z + .05], [p[0] + n[0] * .006, p[1] + n[1] * .006, z - .05]], .009, STEEL, { seg: 6 }); }
    // 흡입구 이물 방지 망
    { const l = hypot(.22, .1, 1), d = [s * .22 / l, .1 / l, 1 / l], x = [d[2], 0, -d[0]], m = hypot(x[0], x[2]), X = x.map(v => v / m), Y = [d[1] * X[2] - d[2] * X[1], d[2] * X[0] - d[0] * X[2], d[0] * X[1] - d[1] * X[0]], at = (a, b) => [s * .39, 2.28, 1.04].map((v, i) => v + d[i] * .02 + X[i] * a + Y[i] * b);
      for (const k of [-.08, 0, .08]) { const w = .142 * Math.sqrt(1 - (k / .142) ** 2); tube(B, [at(k, -w), at(k, w)], .004, STEEL, { seg: 4 }); tube(B, [at(-w, k), at(w, k)], .004, STEEL, { seg: 4 }); } }
    // 배기관 끝 테
    tube(B, span(0, 1, 16).map(t => { const a = 2 * PI * t; return [s * .52 + .11 * cos(a), 2.46 + .11 * sin(a), -2.28 + .03 * sin(a) + s * .035 * cos(a)]; }), .009, 0x8d8478, { seg: 5, cap: false });
    // 스키드: 가로대 물림쇠와 볼트, 닳음판, 발판 미끄럼 방지 줄, 지상 이동 바퀴 고리
    for (const z of [1.05, -1.05]) { lathe(B, [[.062, -.05], [.062, .05]], IRON, { at: [s * 1.12, .058, z], dir: [0, 0, 1], seg: 12 }); for (const k of [-.03, .03]) bolt(B, [s * 1.18, .075, z + k], [s, .3, 0], .012); rbox(B, IRON, [s * .46, .5, z], [.1, .05, .1], .012); }
    for (const z of [.7, -.1, -.8]) rbox(B, 0x111418, [s * 1.12, .014, z], [.055, .018, .42], .005);
    for (const z of span(-.32, 1.02, 11)) rbox(B, DARK, [s * 1.0, .316, z], [.17, .008, .025], .002);
    for (const z of [.2, -.55]) tube(B, span(0, 1, 7).map(t => [s * 1.12, .1 + .035 * sin(PI * t), z + .04 * cos(PI * t)]), .009, STEEL, { seg: 5 });
    // 와이퍼: 축, 팔, 날. 수평 안정판의 방전 심지와 붙임 볼트
    { const [p, n] = onHull(H, s, 2.44, .955); bolt(B, p, n, .022, DARK, 8); const [q, m] = onHull(H, s, 1.92, .9), [a, b] = onHull(H, s, 2.14, .87), [c, d] = onHull(H, s, 1.78, .945), up = (v, w, k) => v.map((x, i) => x + w[i] * k); tube(B, [up(p, n, .02), up(q, m, .022)], .008, DARK, { seg: 5 }); tube(B, [up(a, b, .01), up(q, m, .012), up(c, d, .01)], .007, 0x111418, { seg: 5 }); }
    for (const x of [.5, .9, 1.15]) wick(B, [s * x, 1.755, -6.34], .1);
    for (const z of [-5.98, -6.12]) bolt(B, [s * .19, 1.795, z], [0, 1, 0], .014, IRON);
    // 좌석 안전띠, 조종간 손잡이, 방향 페달
    harness(B, s * .4, .8, .98, .48); blob(B, [s * .4, 1.17, 1.45], [.02, .045, .022], 0x111418, 8); rbox(B, 0xb3262d, [s * .4, 1.2, 1.427], [.012, .012, .01], .002);
    tube(B, [[s * .4 + .27, .74, 1.05], [s * .4 + .27, .92, 1.32]], .016, DARK, { seg: 8 });
  });
  for (const x of [-.5, 0, .5]) for (const z of [-.12, -1.02]) harness(B, x, .8, z, .42);
  // 계기판 아래 둥근 계기, 가운데 콘솔 단추, 머리 위 스위치판
  for (const x of [-.4, -.15, .15, .4]) gauge(B, x, .955, 1.775, .03);
  for (const z of span(1.2, 1.72, 6)) for (const x of [-.05, 0, .05]) rbox(B, x ? 0x59626c : 0xd8a020, [x, .953, z], [.026, .012, .03], .003);
  rbox(B, 0x23272d, [0, 1.93, .85], [.34, .05, .5], .015); for (const z of span(.68, 1.02, 5)) for (const x of [-.1, -.03, .04, .11]) rbox(B, CHROME, [x, 1.9, z], [.012, .02, .014], .003);
  // 배 쪽: 전선 절단기 아래 날, 안테나, 화물 고리, 탐조등 받침
  tri(B, DARK, [0, .56, 1.6], [0, .5, 1.42], [0, .34, 1.66]); for (const z of [.1, -.9]) { lathe(B, [[.045, 0], [.03, .02], [0, .022]], WHITE, { at: [0, .49, z], dir: [0, -1, 0], seg: 12 }); tube(B, [[0, .49, z], [0, .3, z - .1]], .007, DARK, { seg: 5 }); }
  tube(B, [[-.13, .4, 2.0], [-.13, .5, 1.97], [0, .54, 1.95], [.13, .5, 1.97], [.13, .4, 2.0]], .012, IRON, { seg: 6 });
  // 주 로터: 깃 쥐는 뿌리의 볼트, 감쇠기, 회전판 가위 링크, 앞전 닳음판 이음, 끝 추
  for (let i = 0; i < 4; i++) {
    const one = mesh();
    for (const x of [.56, .68]) for (const z of [-.075, .075]) { bolt(one, [x, .048, z], [0, 1, 0], .014, CHROME); bolt(one, [x, -.018, z], [0, -1, 0], .014, CHROME); }
    tube(one, [[.24, .0, -.16], [.4, .005, -.15]], .03, IRON, { seg: 10 }); tube(one, [[.4, .005, -.15], [.6, .01, -.1]], .012, CHROME, { seg: 6 });
    tube(one, [[.44, .008, 0], [.48, .009, 0]], .082, STEEL, { flat: [1, .7], up: [0, 0, 1], seg: 14 }); for (const y of [-.4, -.04]) blob(one, [y < -.2 ? .2 : .34, y, .13], [.024, .024, .024], STEEL, 8);
    append(R, one, { axis: 'y', turn: i * PI / 2 });
  }
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; bolt(R, [cos(a) * .21, .078, sin(a) * .21], [0, 1, 0], .013, CHROME); }
  pair(s => tube(R, [[s * .1, -.14, 0], [s * .27, -.24, 0], [s * .2, -.4, 0]], .016, STEEL, { seg: 6 }));
  for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + .5; tube(B, [[cos(a) * .19, 2.79, sin(a) * .19], [cos(a) * .24, 2.58, sin(a) * .24]], .015, CHROME, { seg: 6 }); }
  // 꼬리 로터: 피치 링크와 뿌리 볼트
  for (let i = 0; i < 4; i++) { const one = mesh(); tube(one, [[.09, .06, .05], [.03, .2, .06]], .008, CHROME, { seg: 5 }); for (const y of [.2, .245]) bolt(one, [.022, y, 0], [1, 0, 0], .01, CHROME); append(Q, one, { axis: 'x', turn: i * PI / 2 }); }
  lathe(Q, [[.075, .09], [.075, .105], [0, .108]], STEEL, { dir: [1, 0, 0], seg: 12 });
}

export function linerDetail(B, gear, fans, H, Z, ENG, zn, zm) {
  const side = (s, d, y) => onHull(H, s, Z(d), H.v(Z(d), y));
  pair(s => {
    // 문 경첩과 손잡이, 문턱 닳음판
    for (const d of [5.3, 27.9, 36.1]) { for (const y of [3.95, 4.75]) { const [p, n] = side(s, d - .47, y); rbox(B, STEEL, p.map((v, i) => v + n[i] * .01), [.04, .2, .1], .012); } const [p, n] = side(s, d, 3.36); rbox(B, CHROME, p.map((v, i) => v + n[i] * .004), [.03, .035, .8], .008); }
    // 받음각 감지 날개, 온도 감지기, 정압구 판
    { const [p, n] = side(s, 3.3, 3.35); lathe(B, [[.07, 0], [.065, .008], [0, .008]], CHROME, { at: p, dir: n, seg: 16 }); tri(B, STEEL, p.map((v, i) => v + n[i] * .01), [p[0] + n[0] * .12, p[1] + n[1] * .12, p[2] - .03], [p[0] + n[0] * .1, p[1] + n[1] * .1, p[2] - .17]); }
    for (const [d, y] of [[4.4, 2.9], [7.6, 2.75]]) { const [p, n] = side(s, d, y); lathe(B, [[.1, 0], [.095, .006], [0, .006]], STEEL, { at: p, dir: n, seg: 18 }); for (const k of [-.03, .03]) bolt(B, [p[0] + n[0] * .008, p[1] + k, p[2]], n, .01, DARK); }
    // 와이퍼
    { const a = H.at(s)(Z(1.78), .955), b = H.at(s)(Z(2.18), .845), up = p => [p[0], p[1] + .016, p[2] + .012]; bolt(B, a, [0, .6, 1], .03, DARK, 8); tube(B, [up(a), up(b)], .014, DARK, { seg: 5 }); tube(B, [up(H.at(s)(Z(2.02), .8)), up(b), up(H.at(s)(Z(2.3), .9))], .012, 0x111418, { seg: 5 }); }
    // 날개: 방전 심지, 플랩 레일 끝, 뿌리 착륙등, 급유구
    for (const x of [13.4, 14.4, 15.3, 16.2]) wick(B, [s * x, 2.88 + (x - 6.4) * .0908, Z(22.72 + (x - 6.4) * .2705)], .3);
    for (const x of [4.2, 5.0, 5.7]) wick(B, [s * x, 4.85 + (x - .3) * .1018, Z(42.1 + (x - .3) * .143)], .25);
    lathe(B, [[.13, -.03], [.14, .02], [.12, .035], [0, .02]], [STEEL, CHROME, 0xfff6dc], { at: [s * 2.2, 2.42, Z(16.45)], dir: [s * .1, -.05, 1], seg: 18 });
    for (const [x, d, y, l] of [[4.4, 22.0, 2.5, 1.5], [8.6, 21.9, 2.98, 1.35], [12.3, 23.2, 3.34, 1.1]]) for (const k of [-.3, .1, .45]) { bolt(B, [s * x + .14, y - .05, Z(d + k * l)], [1, -.4, 0], .02, IRON); bolt(B, [s * x - .14, y - .05, Z(d + k * l)], [-1, -.4, 0], .02, IRON); }
    // 엔진: 덮개 걸쇠, 배수관, 흡입구 안쪽 볼트 고리, 뒤 노즐 톱니 고리
    const ex = s * ENG.x;
    for (const d of [1.0, 1.35, 1.8, 2.3]) rbox(B, STEEL, [ex, ENG.y - (d < 2 ? 1.243 : 1.19), Z(ENG.d + d)], [.09, .03, .16], .01);
    tube(B, [[ex + .12, ENG.y - 1.2, Z(ENG.d + 1.6)], [ex + .12, ENG.y - 1.36, Z(ENG.d + 1.72)]], .025, STEEL, { seg: 8 });
    for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; bolt(B, [ex + cos(a) * .99, ENG.y + sin(a) * .99, Z(ENG.d + .42)], [-cos(a), -sin(a), 0], .016, STEEL); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, x = ex + cos(a) * .98, y = ENG.y + sin(a) * .98; rbox(B, IRON, [x, y, Z(ENG.d + 2.95)], [.03, .03, .5], .008); } // 바깥 바람길 뒤 안내깃
    // 조종석: 안전띠, 화면 줄, 옆 조종간
    harness(B, s * .55, 3.95, Z(3.55), .5); rbox(B, DARK, [s * .98, 4.2, Z(3.0)], [.12, .16, .4], .03); blob(B, [s * .98, 4.33, Z(2.92)], [.025, .06, .03], 0x111418, 8);
  });
  for (const y of span(6.6, 11.2, 5)) wick(B, [0, y, Z(41.25 + (y - 6.35) * .24)], .25);
  for (const z of span(2.6, 3.2, 5)) for (const x of [-.09, -.03, .03, .09]) rbox(B, x > 0 ? 0xd8a020 : 0x59626c, [x, 4.02, Z(z)], [.035, .02, .05], .004);
  rbox(B, 0x23272d, [0, 4.0, Z(2.9)], [.36, .05, .9], .015);
  // 배 쪽 안테나와 배수구
  for (const d of [8.2, 11.6, 29.4]) { const z = Z(d), y = H.sec(z)[1]; tri(B, WHITE, [0, y + .02, z], [0, y + .02, z - .42], [0, y - .3, z - .34]); }
  // 바퀴다리: 휠 볼트, 브레이크 물림쇠와 유압관, 감김 스프링, 견인 고리
  pair(s => {
    const x = s * 3.795;
    for (const k of [-1, 1]) {
      const wx = x + k * .46; for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * 2 * PI; bolt(gear, [wx + k * .1, .585 + cos(a) * .255, zm + sin(a) * .255], [k, 0, 0], .02, CHROME); }
      lathe(gear, [[.1, 0], [.27, 0], [.27, .09], [.1, .09]], IRON, { at: [wx - k * .3, .585, zm], dir: [k, 0, 0], seg: 20 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; lathe(gear, [[.035, 0], [.035, .05], [0, .055]], STEEL, { at: [wx - k * .3, .585 + cos(a) * .19, zm + sin(a) * .19], dir: [-k, 0, 0], seg: 8 }); }
      tube(gear, [[x + k * .06, 1.5, zm + .17], [x + k * .1, 1.05, zm + .2], [x + k * .14, .8, zm + .16], [wx - k * .3, .7, zm + .14]], .012, DARK, { seg: 5, soft: true, step: 3 });
    }
    for (const y of [1.45, 1.75, 2.05, 2.35]) lathe(gear, [[.17, -.02], [.185, -.015], [.185, .015], [.17, .02]], STEEL, { at: [x, y, zm + (y - 1.25) * .088], seg: 16 });
    for (const y of [1.35, 2.3]) for (const k of [-.35, .35]) tube(gear, [[x + s * .13, y, zm + k * .3], [x + s * .29, y, zm + k]], .02, STEEL, { seg: 6 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; bolt(gear, [s * .302, .38 + cos(a) * .165, zn + sin(a) * .165], [s, 0, 0], .014, CHROME); }
    tube(gear, [[s * .1, 1.5, zn + .1], [s * .13, 1.0, zn + .1], [s * .1, .55, zn + .08]], .01, DARK, { seg: 5 }); for (const z of [.05, 1.0]) tube(gear, [[s * .1, 1.75, zn + .25 + z * .3], [s * .41, 1.75, zn + z]], .016, STEEL, { seg: 6 });
  });
  tube(gear, span(0, 1, 10).map(t => [.05 * cos(2 * PI * t), .36 + .05 * sin(2 * PI * t), zn + .12]), .012, STEEL, { seg: 5, cap: false }); lathe(gear, [[.125, 0], [.125, .06]], IRON, { at: [0, 1.0, zn], seg: 16 }); lathe(gear, [[.125, 0], [.125, .05]], IRON, { at: [0, 1.4, zn - .03], seg: 16 });
  // 앞바퀴 휠 볼트와 스피너 볼트
  for (const F of fans) for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; bolt(F, [cos(a) * .3, sin(a) * .3, .1], [cos(a), sin(a), .5], .014, CHROME); }
}

/** 1단: 점검창 볼트, 노즐 방향을 트는 구동기, 배선 묶음, 연결부 공기구멍 테 */
export function stage1Detail(M, R) {
  const on = (y, v, r = R) => [[cos(v * 2 * PI) * r, y, sin(v * 2 * PI) * r], [cos(v * 2 * PI), 0, sin(v * 2 * PI)]];
  const ring = (y, v, h, w, r, n) => { for (let i = 0; i < n; i++) { const t = i / n * 4, k = t % 1 * 2 - 1, [a, b] = t < 1 ? [k, 1] : t < 2 ? [1, -k] : t < 3 ? [-k, -1] : [-1, k], [p, d] = on(y + b * h * .42, v + a * w * .42 / r / PI / 2, r); bolt(M, p, d, .02, 0x8a929a); } };
  for (const v of [.05, .62]) ring(5.4, v, .9, .7, R, 16); for (const v of [.4, .9]) ring(22.8, v, .7, .55, R, 12); for (const v of [0, .25, .5, .75]) ring(25.45, v, .5, .5, 1.46, 8); ring(20.4, .5, .42, .42, R, 8); ring(3.2, .5, .6, .52, 1.47, 8);
  // 연결부 공기구멍
  for (let i = 0; i < 12; i++) { const [p, d] = on(26.3, (i + .5) / 12, 1.46); lathe(M, [[.07, 0], [.07, .014], [.05, .016], [.045, .004], [0, .004]], [0x9aa3ab, 0x9aa3ab, 0x15120f, 0x15120f], { at: p, dir: d, seg: 14 }); }
  // 노즐 구동기 두 개와 배관
  for (const a of [.4, 1.97]) { const c = cos(a), s = sin(a); tube(M, [[c * 1.15, 1.75, s * 1.15], [c * .98, 1.25, s * .98]], .065, 0x7d858d, { seg: 10 }); tube(M, [[c * .98, 1.25, s * .98], [c * .82, .78, s * .82]], .035, 0xc9ced3, { seg: 8 }); rbox(M, 0x59626c, [c * .82, .76, s * .82], [.12, .1, .12], .02); }
  for (const a of span(.9, 6.1, 5)) tube(M, [[cos(a) * .52, 2.1, sin(a) * .52], [cos(a) * .66, 1.8, sin(a) * .66], [cos(a) * .47, 1.45, sin(a) * .47]], .028, 0x8a929a, { seg: 6, soft: true, step: 3 });
  // 주입관 고정쇠, 옆 통신 안테나, 통 고리의 못
  for (const y of span(5.2, 12, 7)) rbox(M, 0x59626c, [cos(2.5) * 1.52, y, sin(2.5) * 1.52], [.24, .06, .24], .03);
  for (const v of [.2, .7]) { const [p, d] = on(23.9, v); rbox(M, 0xdfe3e7, p.map((q, i) => q + d[i] * .03), [.12, .3, .12], .03); }
  for (const y of [13.05, 14.95]) for (let i = 0; i < 56; i++) { const [p, d] = on(y, (i + .5) / 56, R + .028); bolt(M, p, d, .015, 0xb4bac1, 5); }
}
/** 2단: 점검창 볼트, 고리 못, 덮개 고정 볼트, 배선 */
export function stage2Detail(M) {
  const on = (y, v, r = 1) => [[cos(v * 2 * PI) * r, y, sin(v * 2 * PI) * r], [cos(v * 2 * PI), 0, sin(v * 2 * PI)]];
  for (const v of [.08, .58]) for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) { const [p, d] = on(29.2 + b * .25, v + a * .2 / 2 / PI); bolt(M, p, d, .015, 0x8a929a); }
  for (const y of [27.87, 32.95]) for (let i = 0; i < 40; i++) { const [p, d] = on(y, i / 40); bolt(M, p, d, .016, 0xc9ced3, 5); }
  for (const v of [.33, .83]) { tube(M, [on(28.0, v, 1.03)[0], on(32.8, v, 1.03)[0]], .045, 0xe2e5e8, { seg: 8 }); for (const y of span(28.4, 32.4, 6)) rbox(M, 0x9aa3ab, on(y, v, 1.04)[0], [.12, .04, .12], .02); }
  for (const v of [.37]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]]) { const [p, d] = on(33.75 + b * .21, v + a * .18 / 2 / PI, .998); bolt(M, p, d, .014, 0x8a929a); }
}
/** 낙하산: 줄이 천에 붙는 고리, 어깨끈 연결 고리와 조절쇠, 슬라이더 구멍 테, 위의 끌개 줄 */
export function chuteDetail(M, { at, AMAX, cells }) {
  pair(s => {
    for (let k = 0; k < 5; k++) for (const f of [.12, .36, .62, .86]) { const p = at(s * AMAX * (1 - 2 * k / cells), f, false, 0); tri(M, 0xc9ced3, [p[0], p[1] + .02, p[2] + .05], [p[0], p[1] + .02, p[2] - .05], [p[0], p[1] - .05, p[2]]); }
    for (const z of [.1, -.1]) { tube(M, span(0, 1, 8).map(t => [s * .2 + .017 * cos(2 * PI * t), 2.06, z + .017 * sin(2 * PI * t)]), .006, CHROME, { seg: 5, cap: false }); for (const y of [1.86, 1.6]) rbox(M, CHROME, [s * (.17 + (y - 1.44) * .055), y, .03 + z * .5], [.055, .03, .014], .004); }
    rbox(M, CHROME, [s * .155, 1.33, .13], [.06, .045, .016], .005); tube(M, [[s * .15, 1.24, .152], [s * .05, 1.2, .185], [0, 1.2, .19]], .02, BELT, { seg: 6, flat: [1, .3], up: [0, 1, 0] });
  });
  rbox(M, 0x111418, [0, 1.2, .195], [.06, .045, .02], .006);
  // 끌개: 윗면 가운데에서 뒤로 끌리는 줄과 작은 덮개 천
  const p = at(0, .55, true, 0), q = [p[0], p[1] + .3, p[2] - 1.0]; tube(M, [p, [p[0], p[1] + .12, p[2] - .5], q], .009, 0xf0a01c, { seg: 5, soft: true, step: 3 }); blob(M, q, [.13, .05, .17], 0xf0a01c, 10);
}
