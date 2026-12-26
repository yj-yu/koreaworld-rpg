// 저층 옥상 살림 열두 가지의 모양(물탱크, 계단실, 실외기, 위성 안테나, 난간, 텃밭, 네모 물탱크, 작은 실외기, 파라펫 두겁, 옥탑방, 강판 지붕, 장독대와 빨래 건조대)와 파라펫 위 관 난간, 이동통신 중계 안테나, 텔레비전 안테나의 모양. L: 2 디테일, 1 일반, 0 멀리.
// 크기, 바닥 면적, 충돌은 public/props/roof-life.js의 인스턴스 크기를 그대로 따른다. 실제 제품을 재지 않은 일반형 추정이다.
// 물탱크, 옥탑방은 흰 바탕에 인스턴스 색을 곱한다. 그래서 철물 색도 함께 물든다.
// 난간도 칠 색을 인스턴스 색으로 곱한다. 빗물 자국, 바랜 방수 도료, 녹, 밑단 흙때는 꼭짓점 색으로만 칠한다(텍스처, 드로콜 없음). 자국의 자리와 세기는 추정이다.
import { kit, hex } from './prop-kit.js';
const W = [1, 1, 1], w = k => [k, k, k];
const STEEL = hex('#8b9196'), DARK = hex('#33363a'), GLASS = hex('#4a5c66');
// 꼭짓점마다 다른 색. kit은 면 색을 꼭짓점마다 펼쳐 넣으므로, 펼칠 때마다 다음 색을 준다(f = 몇 번째 꼭짓점 → 색)
const each = f => { let i = 0; return { [Symbol.iterator]: () => f(i++)[Symbol.iterator]() }; };
const fade = (lo, hi) => each(i => i % 4 < 2 ? lo : hi); // 옆면: 아래 lo, 위 hi
const mul = (a, k) => a.map(v => v * k), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const noise = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 4.7) * 43758.5; return s - Math.floor(s); };
/** 격자 면: xs × ys 꼭짓점마다 색 c(x, y). 사이는 부드럽게 이어진다 */
function sheet(F, xs, ys, c, d = 0) {
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const a = xs[i - 1], b = xs[i], e = ys[j - 1], g = ys[j], v = [c(a, e), c(b, e), c(b, g), c(a, g)];
    F.quad(a, e, b, g, each(k => v[k]), d);
  }
}

/** 물탱크: 지름 1 × 높이 1(인스턴스가 1.1~1.7 m, 높이 2.05~2.35 m로 늘림). 둥근 FRP 통, 보강 띠 셋, 맨홀 뚜껑, 배관 */
export function tank(L) {
  const K = kit(), n = [10, 16, 24][L], H = .22, stand = w(.33), band = w(.8);
  // 받침: 각관 다리 넷, 테두리, 깔판
  for (const x of [-1, 1]) for (const z of [-1, 1]) K.box(x * .4 - .03, 0, z * .4 - .03, x * .4 + .03, .18, z * .4 + .03, stand, 'bt');
  K.box(-.46, .175, -.46, .46, H, .46, stand, L ? '-' : 'b');
  if (L) for (const s of [-1, 1]) { K.bar([-.4, .03, s * .4], [.4, .15, s * .4], .022, stand); K.bar([s * .4, .03, .4], [s * .4, .15, -.4], .022, stand); }
  if (L > 1) for (const x of [-1, 1]) for (const z of [-1, 1]) K.box(x * .4 - .055, 0, z * .4 - .055, x * .4 + .055, .012, z * .4 + .055, stand);
  // 통: 위로 살짝 좁아지는 몸, 띠 셋, 어깨, 뚜껑
  const prof = [[.485, H]], col = [], ribs = L ? [.36, .54, .72] : [];
  for (const y of ribs) { const r = .49 - (y - H) * .03; prof.push([r, y], [r + .014, y + .012], [r + .014, y + .032], [r, y + .044]); col.push(W, band, band, band); }
  prof.push([.468, .885], [.40, .945], [.17, .962]); col.push(W, w(.94), w(.9));
  // 물때: 어깨에서 흘러내린 자국(몇 방향만 짙다), 밑동 흙때, 어깨 위 먼지. 회전체는 칸마다 (아래 a, 아래 b, 위 b, 위 a) 순서로 꼭짓점을 낸다
  const soil = (pr, cs) => each(v => {
    const i = Math.floor(v / 4 / n), q = v % 4, k = (Math.floor(v / 4) % n + (q === 1 || q === 2)) % n, [r, y] = pr[i + (q > 1)], c = cs[i];
    const streak = y > .93 ? 0 : (noise(k * 24 / n | 0) ** 3) * .36 * Math.min(1, .35 + (y - H) / .8);
    return mul(c, (1 - streak) * (y < .3 ? .7 : y > .93 ? .82 + .14 * noise(k, 3) : 1));
  });
  if (!L) { const pr = [[.49, H], [.47, .885], [.40, .945], [.17, .962]]; K.lathe(0, 0, pr, n, soil(pr, [W, w(.94), w(.9)])); for (const y of [.38, .56, .74]) K.lathe(0, 0, [[.497, y - .015], [.497, y + .02]], n, w(.72)); }
  else K.lathe(0, 0, prof, n, soil(prof, col));
  // 어깨에서 뚜껑 쪽으로 모이는 보강 살
  if (L > 1) for (let i = 0; i < 8; i++) { const t = (i + .5) * Math.PI / 4, c = Math.cos(t), z = Math.sin(t); K.bar([c * .17, .962, z * .17], [c * .405, .945, z * .405], .018, w(.84)); }
  K.lathe(0, 0, [[.17, .955], [.17, .985], [.13, 1], [0, 1]], L ? n / 2 : 6, w(.7));
  // 배관: 급수관이 옆을 따라 올라가 어깨로 들어가고, 배수 밸브가 앞 아래에 있다
  const pipe = w(.5), pn = L > 1 ? 8 : 4;
  K.path([[.52, 0, .06], [.52, .84, .06], [.36, .93, .06]], .035, pipe, { n: pn });
  if (L) {
    K.bar([0, .27, .46], [0, .27, .535], .05, pipe, { n: pn, caps: true }); K.path([[0, .27, .52], [0, .02, .52]], .032, pipe, { n: pn });
    K.box(-.035, .285, .5, .035, .3, .54, w(.25), '-');
    for (const y of [.42, .66]) K.box(.47, y, .035, .535, y + .02, .085, w(.4));
    // 수위계: 앞 오른쪽 세로 관
    K.bar([-.3, .32, .4], [-.3, .82, .385], .018, w(.3)); 
  }
  if (L) K.ladder(K.frame([-.5, 0, 0], [0, 0, 1], [0, 1, 0]), 0, 0, .92, w(.42), L, .025, .2, { t: .02, n: 9 });
  if (L > 1) {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; K.box(Math.cos(a) * .15 - .008, .984, Math.sin(a) * .15 - .008, Math.cos(a) * .15 + .008, .994, Math.sin(a) * .15 + .008, w(.4)); }
    K.path([[-.08, .985, .0], [-.08, .998, .0], [.08, .998, .0], [.08, .985, .0]], .012, w(.35));
    // 볼탑 밸브: 급수관이 들어가는 자리의 몸통과 손잡이, 넘침관
    K.box(.33, .925, .025, .41, .975, .095, w(.38), '-'); K.box(.355, .975, .02, .385, .985, .12, hex('#8c3a2c'), '-');
    K.path([[.33, .86, -.33], [.4, .86, -.4], [.4, .24, -.4]], .03, pipe, { n: 6 });
    K.path([[-.3, .32, .4], [-.27, .32, .37]], .022, w(.35)); K.path([[-.3, .82, .385], [-.27, .82, .35]], .022, w(.35));
  }
  return K.done();
}

/** 옥탑방(계단실): 1 × 1 × 1(인스턴스가 2.4~2.6 × 2.5~2.8 × 3~3.4 m로 늘림). 2.5 × 2.65 × 3.2 m로 그린 뒤 단위 크기로 줄인다.
 *  벽 밖으로 나온 콘크리트 지붕판(앞은 문 위까지 더 나와 차양을 겸함)과 낮은 턱, 바랜 초록 방수 도료, 처마와 창턱에서 흘러내린 자국 */
export function stair(L) {
  const K = kit(), X = 1.25, Z = 1.6, H = 2.65, T = 2.38, S = 2.5, O = .13, OF = .34, trim = w(.42), cap = w(.74), sash = w(.62);
  const green = hex('#93bd9f'), bare = hex('#adada2'), door = hex('#9fb0b9'), rust = hex('#6b4a36'), dark = w(.05);
  const F = K.wall('f', Z), R = K.wall('r', X), B = K.wall('k', Z), Q = K.wall('l', X);
  // 벽: 자국 [가운데 x, 반폭, 세기, 시작 높이]마다 격자선을 세우고 그 줄만 어둡게 한다. 밑단은 흙이 튀고 처마 밑은 그늘져 검다
  const wall = (G, a, marks) => {
    const m = L ? marks.slice(0, L > 1 ? 9 : 2) : [], xs = [-a, a, ...m.flatMap(([x, r]) => [x - r * .7, x, x + r * 1.5])].filter((x, i, A) => Math.abs(x) <= a && A.indexOf(x) === i).sort((p, q) => p - q);
    const ys = L > 1 ? [0, .16, .5, 1.1, 1.8, 2.2, T] : L ? [0, .4, 1.7, T] : [0, .5, T];
    sheet(G, xs, ys, (x, y) => {
      const v = y < .01 ? .52 : y < .2 ? .68 : y < .6 ? .9 : y > T - .01 ? .72 : 1, k = m.reduce((s, [q, , t, top = 9]) => q === x && y <= top ? Math.max(s, t * (.12 + .88 * (y / Math.min(T, top)) ** (1 + 2 * noise(q)))) : s, 0);
      return mix(w(v * (L > 1 ? .93 + .07 * noise(x * 7, y * 5) : 1)), [.27, .26, .23], k);
    });
  };
  wall(F, X, [[-1.02, .08, .55], [.98, .07, .5, 2.38], [-.14, .1, .3], [-.87, .05, .45, 1.1], [-.38, .05, .4, 1.1]]);
  wall(B, Z - .35, [[.62, .13, .6], [-.72, .1, .5], [-.2, .07, .35], [-1.05, .08, .45], [.1, .06, .4, 1.8]]);
  wall(R, Z, [[-1.2, .14, .55], [.95, .1, .5], [.5, .06, .3], [-.68, .05, .5, 1.1], [.38, .05, .45, 1.1]]);
  wall(Q, Z, [[1.1, .14, .55], [-.95, .11, .5], [-1.35, .06, .35], [-.4, .05, .5, 1.1], [.45, .05, .45, 1.1]]);
  // 지붕판: 밑면은 그늘, 옆면은 물 끊기 홈 아래로 때가 맺힌다. 위에 낮은 턱, 턱 안쪽까지 방수 도료
  const x1 = X + O, zf = Z + OF, zb = Z + O, edge = [[K.wall('f', zf), -x1, x1], [K.wall('k', zb), -x1, x1], [K.wall('r', x1), -zf, zb], [K.wall('l', x1), -zb, zf]];
  K.poly([[-x1, T, -zb], [x1, T, -zb], [x1, T, zf], [-x1, T, zf]], w(.42));
  for (const [G, a, b] of edge) {
    const n = [1, 3, 8][L], xs = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
    sheet(G, xs, L > 1 ? [T, S, H - .04] : [T, H - .04], (x, y) => mul(cap, y < T + .01 ? (L ? .5 + .4 * noise(x * 3, b) : .66) : y < H - .05 ? .8 + .2 * noise(x * 5, b) : 1.04));
  }
  // 턱 윗면(얇은 띠 넷)과 안쪽 면, 바랜 방수 바닥: 가장자리와 물 고이는 데는 도료가 벗겨져 시멘트 색
  const Y = H - .04, t = .11, ix = x1 - t, i0 = -zf + t, i1 = zb - t, top = K.top(Y), rimC = mix(cap, green, .35);
  top.quad(-x1, -zf, x1, i0, rimC); top.quad(-x1, i1, x1, zb, rimC); top.quad(-x1, i0, -ix, i1, rimC); top.quad(ix, i0, x1, i1, rimC);
  const fy = Y - .1, deep = mul(green, .6), inn = fade(deep, green);
  K.wall('k', -zf + t).quad(-ix, fy, ix, Y, inn); K.wall('f', -zb + t).quad(-ix, fy, ix, Y, inn); K.wall('l', -ix).quad(-i1, fy, -i0, Y, inn); K.wall('r', -ix).quad(i0, fy, i1, Y, inn);
  const gx = [1, 3, 6][L], gz = [1, 4, 8][L], span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  sheet(K.top(fy), span(-ix, ix, gx), span(i0, i1, gz), (x, z) => {
    const u = noise(x * 2.3, z * 1.7), rim = Math.abs(x) > ix - .01 || z < i0 + .01 || z > i1 - .01;
    return mul(mix(green, bare, L ? (u > .62 ? (u - .5) * 1.7 : u * .3) : .3), (rim ? .74 : .92) + .14 * noise(z * 3, x));
  });
  // 앞: 틀을 두른 철문(작은 망입 유리, 손잡이, 아래로 갈수록 녹), 시멘트 문턱, 좁은 미닫이창
  const d0 = .04, d1 = .92, dy = .16, dh = 2.06;
  F.quad(d0 - .06, dy, d1 + .06, dh + .06, w(.16), .008); // 틀 안쪽 그늘
  F.quad(d0, dy + .02, d1, L ? .5 : dh, fade(mix(door, rust, L ? .55 : .2), L ? door : mul(door, .9)), .014);
  if (L) F.quad(d0, .5, d1, dh, fade(door, mul(door, .82)), .014);
  F.box(d0 - .12, 0, 0, d1 + .12, dy, .24, fade(w(.42), w(.66)), 'kb'); // 문턱 겸 디딤
  if (L) {
    for (const [a, b] of [[d0 - .07, d0], [d1, d1 + .07]]) F.box(a, dy, 0, b, dh + .07, .07, trim, 'kb');
    F.box(d0, dh, 0, d1, dh + .07, .07, trim, 'klr'); F.box(d0, dy, 0, d1, dy + .025, .06, hex('#8d9195'), 'kblr');
    F.quad(.6, 1.36, .78, 1.82, GLASS, .02); F.box(d1 - .15, 1.02, .014, d1 - .05, 1.09, .08, STEEL);
  }
  F.window(-.95, 1.12, -.3, 1.72, 2, sash, GLASS, L); R.window(-.6, 1.15, .3, 1.8, 2, sash, GLASS, L); Q.window(-.35, 1.2, .4, 1.75, 2, sash, GLASS, L);
  B.louver(-.2, 1.82, .3, 2.14, 5, w(.55), dark, Math.min(L, 1), .004);
  if (L) {
    // 창턱과 방범살
    R.box(-.72, 1.03, 0, .42, 1.09, .09, cap, 'k'); Q.box(-.46, 1.08, 0, .51, 1.14, .09, cap, 'k'); F.box(-1.04, 1, 0, -.21, 1.06, .09, cap, 'k');
    const n = L > 1 ? 7 : 4; for (let i = 0; i < n; i++) { const x = -.6 + .9 * (i + .5) / n; K.bar(R.at(x, 1.1, .08), R.at(x, 1.86, .08), .02, w(.5)); }
    if (L > 1) for (const y of [1.14, 1.82]) K.bar(R.at(-.68, y, .08), R.at(.38, y, .08), .024, w(.5));
  }
  // 뒤 모서리 홈통: 지붕판을 뚫고 내려와 바닥에서 꺾인다. 고정쇠
  const dp = w(.5), px = -.98;
  K.path([B.at(px, T, .08), B.at(px, .12, .08), ...(L ? [B.at(px, .06, .2)] : [])], .08, dp, { n: L > 1 ? 8 : 4 });
  if (L) F.box(-.12, 1.94, 0, -.04, 2.1, .1, w(.95)); // 벽등
  if (L > 1) {
    for (const y of [.4, 1.2, 2]) B.box(px - .06, y, 0, px + .06, y + .04, .13, w(.3));
    for (const y of [.3, 1, 1.75]) F.box(d0 - .03, y, 0, d0 + .02, y + .11, .085, STEEL); // 경첩
    F.box(d0 + .04, dy + .05, .014, d1 - .04, dy + .2, .02, mix(door, rust, .35)); // 발판 철판
    F.box(.2, dh - .1, .014, .42, dh - .04, .06, w(.3)); K.bar(F.at(.4, dh - .07, .06), F.at(.6, dh + .01, .09), .018, w(.3)); // 도어 클로저
    // 계량기함과 처마로 올라가는 전선관, 옥상 수도꼭지
    F.box(1.03, 1.3, 0, 1.19, 1.56, .08, w(.62)); F.quad(1.06, 1.42, 1.16, 1.52, GLASS, .085); K.bar(F.at(1.11, 1.56, .03), F.at(1.11, T, .03), .025, dp);
    K.path([Q.at(1.2, 0, .05), Q.at(1.2, .7, .05), Q.at(1.2, .7, .16), Q.at(1.2, .62, .16)], .03, STEEL);
    // 지붕 위: 갓 달린 배기관, 배수구
    K.lathe(-.5, -.7, [[.06, fy], [.06, fy + .26], [.12, fy + .26], [0, fy + .33]], 10, STEEL); K.lathe(.95, -1.35, [[.07, fy + .002], [.05, fy + .03], [0, fy + .04]], 8, DARK);
  }
  return K.scale(1 / (2 * X), 1 / H, 1 / (2 * Z)).done();
}

/** 상업 실외기: 0.94 × 1.38 × 0.40 m. 팬 둘, 옆 열교환기 살, 받침 */
export function condenser(L) {
  const K = kit(), body = hex('#d9d8cf'), seam = hex('#a9a89f'), dark = hex('#2a2c2f'), guard = hex('#75787a'), X = .45, Z = .18, Y0 = .08, Y1 = 1.38;
  for (const x of [-.36, .36]) K.box(x - .04, 0, -.2, x + .04, Y0, .2, DARK);
  // 밑단은 흙때와 녹물로 어둡고, 윗판은 볕에 바래고 먼지가 앉아 얼룩진다
  K.box(-X, Y0, -Z, X, Y1 - .04, Z, fade(mix(body, hex('#6f5e4c'), .5), body), 'bt'); K.box(-X - .01, Y1 - .04, -Z - .01, X + .01, Y1, Z + .01, seam, L ? 't' : 'bt');
  sheet(K.top(Y1), L ? [-X - .01, -.2, .15, X + .01] : [-X - .01, X + .01], L ? [-Z - .01, 0, Z + .01] : [-Z - .01, Z + .01], (x, z) => mul(seam, .72 + .4 * noise(x * 9, z * 11)));
  const F = K.wall('f', Z), n = [10, 16, 20][L];
  for (const y of [.42, 1.02]) {
    const c = -.06, pt = (r, t, d) => F.at(c + Math.cos(t) * r, y + Math.sin(t) * r, d), T = i => Math.PI * 2 * i / n;
    // 어두운 구멍 → 안쪽 날개 → 보호망
    F.shape(Array.from({ length: n }, (_, i) => [c + Math.cos(T(i)) * .235, y + Math.sin(T(i)) * .235]), L ? dark : hex('#3d4043'), .006);
    const ring = (r0, r1, d, col) => { for (let i = 0; i < n; i++) K.poly([pt(r1, T(i), d), pt(r1, T(i + 1), d), pt(r0, T(i + 1), d), pt(r0, T(i), d)], col); };
    if (!L) { ring(.225, .255, .012, seam); F.quad(c - .05, y - .05, c + .05, y + .05, guard, .012); continue; }
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .3; K.poly([pt(.04, a, .008), pt(.2, a - .28, .008), pt(.215, a + .1, .012), pt(.17, a + .5, .012), pt(.05, a + .7, .01)], hex('#5a5e62')); }
    ring(.235, .262, .022, seam);
    for (const r of L > 1 ? [.06, .095, .13, .165, .2] : [.1, .17]) ring(r, r + .008, .026, guard);
    for (let i = 0; i < 4; i++) K.bar(pt(.03, i * Math.PI / 2 + .78, .024), pt(.24, i * Math.PI / 2 + .78, .024), .01, guard);
    F.box(c - .035, y - .035, .01, c + .035, y + .035, .034, guard);
  }
  // 앞판 이음새와 조작부, 옆과 뒤 열교환기
  F.quad(X - .19, Y0 + .02, X - .182, Y1 - .06, seam, .003); F.quad(-X, .715, X - .19, .725, seam, .003);
  K.wall('l', X).louver(-.14, .16, .14, 1.26, [0, 9, 16][L], seam, dark, Math.min(L, 1), .002);
  K.wall('k', Z).louver(-.4, .16, .3, 1.26, [0, 9, 16][L], seam, dark, Math.min(L, 1), .002);
  // 냉매 배관
  const R = K.wall('r', X);
  if (L) { K.path([R.at(.02, .3, 0), R.at(.02, .3, .05), R.at(.02, 0, .05)], .04, hex('#c9c6bb'), { n: L > 1 ? 8 : 4 }); R.box(-.05, .24, 0, .09, .48, .025, seam); F.box(X - .13, 1.12, 0, X - .05, 1.22, .012, hex('#b8c4c8')); }
  if (L > 1) { K.path([R.at(.08, .42, 0), R.at(.08, .42, .035), R.at(.08, 0, .035)], .022, DARK, { n: 6 }); for (const x of [-.36, .36]) for (const z of [-.17, .17]) K.box(x - .02, Y0, z * 1.13 - .012, x + .02, Y0 + .02, z * 1.13 + .012, STEEL); for (const y of [.12, 1.3]) for (const x of [-.42, .3, .42]) F.box(x - .008, y, 0, x + .008, y + .016, .008, STEEL); R.box(-.1, .95, 0, .1, 1.03, .015, seam); }
  return K.done();
}

/** 위성 안테나: 타원 접시(0.6 m)와 꺾인 팔, 수신부, 콘크리트 받침. 재질이 양면이라 접시는 한 겹.
 *  접시 면은 볕에 누렇게 바래고 아래로 물때가 흐르며, 가운데 고정 볼트에서 녹물이 번진다(추정) */
export function dish(L) {
  const K = kit(), pale = hex('#c6c2b4'), n = [10, 16, 24][L], c = Math.SQRT1_2, rust = hex('#6e4a33'), pad = hex('#98968e'), up = .055;
  // 콘크리트 받침, 받침판, 밑동이 녹슨 기둥
  K.box(-.2, 0, -.2, .2, up, .2, fade(mul(pad, .6), pad)); 
  if (L) K.box(-.13, up, -.13, .13, up + .012, .13, mix(STEEL, rust, .6));
  K.bar([0, up, 0], [0, L ? .3 : .8, 0], .05, L ? fade(mix(STEEL, rust, .7), STEEL) : STEEL, { n: L ? 8 : 4 });
  if (L) { K.bar([0, .3, 0], [0, .8, 0], .05, STEEL, { n: 8 }); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) K.bar([x * .11, up + .01, z * .11], [0, .2, 0], .016, fade(mix(STEEL, rust, .5), STEEL)); }
  if (L > 1) for (const x of [-1, 1]) for (const z of [-1, 1]) K.lathe(x * .1, z * .1, [[.014, up + .012], [.014, up + .03], [0, up + .03]], 6, rust);
  // 접시: 앞 위 45도를 보는 얕은 포물면. 중심 (0, .85, .05), 세로가 조금 긴 타원
  const o = [0, .85, .06], u = [1, 0, 0], v = [0, c, -c], q = [0, c, c], rs = [[0, 0], ...(L > 1 ? [[.085, .006]] : []), [.17, .022], ...(L ? [[.26, .052]] : []), [.31, .075]];
  const at = (r, d, t) => [0, 1, 2].map(i => o[i] + u[i] * Math.cos(t) * r * .95 + v[i] * Math.sin(t) * r * 1.05 + q[i] * d);
  const face = (r, k) => { // 아래쪽일수록, 자국이 있는 칸일수록 어둡다. 가운데는 녹물
    const t = Math.PI * 2 * k / n, low = Math.max(0, -Math.sin(t)), run = noise(k % n, 9) ** 2 * low, dust = 1 - .22 * low * (r / .31) - .5 * run * (r > .1);
    return mix(mul(pale, dust), rust, r < .1 ? .3 : r < .2 ? .22 * low * (1 - Math.abs(Math.cos(t))) : 0);
  };
  for (let i = 1; i < rs.length; i++) for (let k = 0; k < n; k++) {
    const a = Math.PI * 2 * k / n, b = Math.PI * 2 * (k + 1) / n, p = [at(...rs[i - 1], a), at(...rs[i], a), at(...rs[i], b)], cs = [face(rs[i - 1][0], k), face(rs[i][0], k), face(rs[i][0], k + 1)];
    if (i > 1) { p.push(at(...rs[i - 1], b)); cs.push(face(rs[i - 1][0], k + 1)); }
    K.poly(p, each(j => cs[j]));
  }
  if (L) for (let k = 0; k < n; k++) { const a = Math.PI * 2 * k / n, b = Math.PI * 2 * (k + 1) / n; K.poly([at(.31, .075, a), at(.322, .066, a), at(.322, .066, b), at(.31, .075, b)], hex('#a9a89f')); }
  // 팔: 접시 아래 끝에서 앞으로, 끝에 수신부(목 → 나팔 뚜껑)
  const low = at(.3, .03, -Math.PI / 2), foc = at(.1, .36, -Math.PI / 2), horn = at(.02, .25, -Math.PI / 2), neck = foc.map((w, i) => w + (horn[i] - w) * .55);
  K.bar(low, foc, .026, STEEL);
  if (L < 2) K.bar(foc, at(.02, .27, -Math.PI / 2), .055, pale, { n: L ? 8 : 4, caps: true });
  else { K.bar(foc.map((w, i) => w + (foc[i] - neck[i]) * .5), neck, .042, hex('#c9c7bd'), { n: 8, caps: true }); K.bar(neck, horn, .064, hex('#e6e4da'), { n: 10, caps: true }); }
  if (L) {
    // 뒤 고정쇠, 수신부에서 팔을 따라 기둥으로 내려와 옥상 바닥으로 늘어진 동축선
    K.box(-.05, .72, -.05, .05, .86, .04, mix(DARK, STEEL, .4), '-');
    const cable = [foc, [foc[0] + .01, foc[1] - .07, foc[2] - .04], [low[0] + .01, low[1] - .05, low[2]], [.03, .66, .035], [.034, .12, .034], [.09, up + .02, .15], [.17, up + .01, .19], [.23, .012, .24]];
    K.path(L > 1 ? [...cable, [.3, .008, .34], [.26, .008, .45], [.12, .008, .47], [.07, .008, .38], [.16, .008, .31], [.36, .008, .27], [.5, .008, .3]] : cable, .012, DARK, { n: L > 1 ? 4 : 3 });
  }
  if (L > 1) {
    for (const s of [-1, 1]) K.bar(at(.2, .03, s > 0 ? -.6 : Math.PI + .6), foc, .012, STEEL);
    K.bar([0, .74, -.03], at(.12, 0, Math.PI / 2), .025, STEEL);
    for (const y of [.68, .745]) K.lathe(0, 0, [[.034, y], [.034, y + .022]], 8, mix(STEEL, rust, .35)); // 조임 띠
    for (const y of [.24, .44, .6]) K.box(-.029, y, -.029, .042, y + .01, .044, w(.12), '-'); // 묶음 끈
    for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + .78; K.bar(at(.055, .002, t), at(.055, .014, t), .016, rust, { caps: true }); }
  }
  return K.done();
}

/** 난간 한 칸: 길이 1(인스턴스가 최대 2 m로 늘림), 높이 1.05 m. 기둥은 x -0.5 쪽 하나. 세로살은 늘려도 간격이 고르다.
 *  4 cm 각관 기둥, 5 cm 둥근 손잡이, 시멘트로 덮은 앵커 자리. 칠 색은 인스턴스 색이 곱하고, 밑동과 용접 자리의 녹은 꼭짓점 색(추정) */
export function rail(L) {
  const K = kit(), c = w(.95), c2 = w(.8), rust = hex('#8a5a3c'), n = L ? 12 : 8, x0 = -.5, x1 = -.48, m = -.49;
  if (!L) {
    K.box(x0, 0, -.02, x1, 1.0, .02, fade(mix(c2, rust, .4), c2), 'bt'); K.box(-.5, 1, -.024, .5, 1.05, .024, c, 'blr'); K.box(-.5, .11, -.014, .5, .14, .014, c, 'lrb');
    for (let i = 0; i < n; i++) { const x = -.476 + .976 * (i + .5) / n, e = .0055; K.wall('f', .002).quad(x - e, .14, x + e, 1, c); K.wall('k', .002).quad(-x - e, .14, -x + e, 1, c); }
    return K.done();
  }
  // 기둥: 밑동 녹이 위로 갈수록 엷어진다
  K.box(x0, 0, -.02, x1, .2, .02, fade(mix(c2, rust, .95), mix(c2, rust, .2)), 'bt'); K.box(x0, .2, -.02, x1, 1, .02, fade(mix(c2, rust, .2), c2), 'bt');
  // 손잡이 둥근 관과 이음 슬리브, 위아래 가로대
  K.bar([-.5, 1.025, 0], [.5, 1.025, 0], .05, c, { n: L > 1 ? 10 : 5 });
  for (const y of [.11, .885]) K.box(x1, y, -.014, .5, y + .03, .014, y < .5 ? fade(mix(c, rust, .45), c) : c, L > 1 ? 'lr' : 'lrb');
  // 세로살 열둘: 몇 개만 아래 용접 자리에서 녹이 올라온다
  for (let i = 0; i < n; i++) {
    const x = -.48 + .98 * (i + .5) / n, r = noise(i, 2), col = fade(mix(c, rust, r > .7 ? .75 : .1), c);
    if (L > 1) { K.box(x - .004, .14, -.008, x + .004, .32, .008, col, 'bt'); K.box(x - .004, .32, -.008, x + .004, .885, .008, c, 'bt'); }
    else K.bar([x, .14, 0], [x, .885, 0], .013, col, { n: 3 });
  }
  // 시멘트 덮은 자리와 받침판
  K.lathe(m, 0, [[.1, 0], [.075, .022], [0, .026]], L > 1 ? 9 : 5, [w(.4), w(.5)], { sx: .5 });
  if (L > 1) {
    K.box(m - .026, .02, -.052, m + .026, .032, .052, mix(c2, rust, .75));
    for (const z of [-.038, .038]) for (const s of [-1, 1]) K.lathe(m + s * .018, z, [[.009, .032], [.009, .046], [0, .048]], 5, rust, { sx: .5 });
    K.bar([-.52, 1.025, 0], [-.455, 1.025, 0], .058, mix(c, rust, .22), { n: 10 }); // 이음 슬리브
    for (const s of [-.52, -.455]) K.bar([s - .003, 1.025, 0], [s + .003, 1.025, 0], .062, rust, { n: 10 }); // 용접 자국
    // 안쪽 버팀대와 그 받침
    K.bar([m, .55, .015], [m, .03, .2], .02, fade(mix(c2, rust, .1), mix(c2, rust, .6)), { h: .02 }); K.box(m - .02, 0, .16, m + .02, .014, .25, mix(c2, rust, .7));
  }
  return K.done();
}

/** 옥상 텃밭: 길이 1(인스턴스가 2~4 m로 늘림, 거의 4 m) × 폭 1 m, 높이 0.4 m. 널 틀 화단 옆에 스티로폼 상자, 붉은 고무 대야, 물 호스.
 *  dry = 겨울: 마른 줄기와 지푸라기, 걷다 만 비닐 멀칭, 상자 하나의 대파만 남는다. 살림 구성은 추정이다 */
export function bed(L, dry) {
  const K = kit(), wood = hex('#947a60'), wood2 = hex('#7c6a58'), soil = hex(dry ? '#5f4d3d' : '#46362a'), H = .4, S = 1 / 4, Z = .5, X0 = -.5, X1 = .1, XM = (X0 + X1) / 2, XH = (X1 - X0) / 2;
  const r = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5; return s - Math.floor(s); }, ux = t => XM + XH * t; // t = 화단 안 -1..1
  const earth = (a, b, e, g, y, nx, ny, sd) => sheet(K.top(y), Array.from({ length: nx + 1 }, (_, i) => a + (b - a) * i / nx), Array.from({ length: ny + 1 }, (_, i) => e + (g - e) * i / ny), (x, z) => mul(soil, .72 + .6 * noise(x * 31 + sd, z * 17)));
  // 널 세 장 틀: 널마다 색이 다르고, 아래 널은 물이 배어 검다. 모서리 기둥이 덮는다
  const boards = L ? 3 : 1;
  for (const f of ['f', 'k', 'l', 'r']) for (let i = 0; i < boards; i++) {
    const fr = f === 'f' || f === 'k', F = fr ? K.wall(f, Z, 0, XM) : K.wall(f, f === 'l' ? -X0 : X1), a = fr ? XH : Z, y0 = H * i / boards, y1 = H * (i + 1) / boards, col = mul(i % 2 ? wood2 : wood, .85 + .25 * r(i * 5 + (fr ? 1 : 3)));
    F.quad(-a, y0, a, y1, fade(mul(col, i ? .88 : .5), col));
    if (L > 1 && i) F.quad(-a, y0 - .004, a, y0 + .004, hex('#3d3026'), .002);
    if (L > 1 && fr && i === 2) for (const x of [-.33, .33]) F.box(a * x - .008, y0 + .02, 0, a * x + .008, y1 - .01, .006, hex('#5a4a3b'));
  }
  const T = K.top(H), e = .05 * S; for (const s of [-1, 1]) { T.box(X0, s > 0 ? Z - .05 : -Z, -.05, X1, s > 0 ? Z : -Z + .05, 0, wood, s > 0 ? 'klrt' : 'klrb'); T.box(s > 0 ? X1 - e : X0, -Z + .05, -.05, s > 0 ? X1 : X0 + e, Z - .05, 0, wood2, s > 0 ? 'ktbr' : 'ktbl'); }
  earth(X0 + .005, X1 - .005, -Z + .04, Z - .04, H - .04, [1, 5, 9][L], [1, 3, 6][L], 1);
  if (L) for (const x of [X0, X1]) for (const z of [-Z, Z]) K.box(x - (x > 0 ? .016 : .003), 0, z - (z > 0 ? .06 : .008), x + (x > 0 ? .003 : .016), H + .012, z + (z > 0 ? .008 : .06), wood2);
  // 이랑 셋: 앞 두 줄은 상추, 뒷줄은 지지대를 세운 고추. 겨울 가운뎃줄에는 검은 비닐이 남아 있다
  const y0 = H - .02, xl = X0 + .02, xr = X1 - .02;
  for (const [zi, z] of [-.27, .02, .3].entries()) {
    const h = .045, film = dry && zi === 1, c = film ? hex('#24262a') : soil, a = K.frame([0, H - .04, z], [1, 0, 0], [0, 1, 0]), n = L ? [3, 6][L - 1] : 1;
    for (let i = 0; i < n; i++) {
      const p = xl + (xr - xl) * i / n, q = xl + (xr - xl) * (i + 1) / n, g = j => h * (n > 1 ? .6 + .7 * noise(j, zi) : 1), hp = g(i), hq = g(i + 1), k = film ? 1 + .5 * noise(i, 5) : .95 + .5 * noise(i, zi + 3);
      if (film && L > 1 && i === 4) continue; // 찢겨 흙이 드러난 자리
      K.poly([a.at(p, 0, .11), a.at(q, 0, .11), a.at(q, hq, .03), a.at(p, hp, .03)], mul(c, k)); K.poly([a.at(p, hp, .03), a.at(q, hq, .03), a.at(q, hq, -.03), a.at(p, hp, -.03)], mul(c, k * 1.25)); K.poly([a.at(q, 0, -.11), a.at(p, 0, -.11), a.at(p, hp, -.03), a.at(q, hq, -.03)], mul(c, k * .9));
    }
  }
  const leaf = (x, y, z, t, len, wd, lift, c) => { // 휜 잎 한 장(양면): 밑동 → 가운데 폭 → 끝
    const d = [Math.cos(t) * S, 0, Math.sin(t)], s = [-Math.sin(t) * S, 0, Math.cos(t)], p = (a, b, h) => [x + d[0] * a + s[0] * b, y + h, z + d[2] * a + s[2] * b];
    const A = p(0, 0, 0), B = p(len * .6, wd, lift), D = p(len * .6, -wd, lift), E = p(len, 0, lift * .75);
    const u = c.map(v => v * .7); K.poly([A, B, E], c); K.poly([A, E, D], c); K.poly([A, E, B], u); K.poly([A, D, E], u);
  };
  const G = [hex('#6f9a3f'), hex('#86ad4a'), hex('#5d8a3a')], RL = hex('#7d4a3f'), straw = hex('#a3905f'), straw2 = hex('#7f6c48');
  // 위로 선 마른 줄기 또는 대파 잎 한 가닥
  const stalk = (x, y, z, dx, dz, h, wd, c) => K.bar([x, y, z], [x + dx * S, y + h, z + dz], wd * S, fade(mul(c, .75), c), { h: wd });
  const cols = [4, 5, 8][L];
  for (const [ri, z] of [.3, .02].entries()) for (let i = 0; i < cols; i++) {
    const id = i + ri * 20, x = ux(-.88 + 1.76 * (i + .5) / cols) + (r(id) - .5) * .02;
    if (dry) {
      if (r(id + 5) < .4) continue;
      for (let k = 0; k < (L ? 4 : 1); k++) leaf(x, y0 + .02, z, r(id * 3 + k) * 6.28, .1 + .06 * r(id + k), .018, .02 + .03 * r(k + id * 2), k % 2 ? straw2 : straw);
      if (L) stalk(x, y0, z, (r(id) - .5) * .06, (r(id + 2) - .5) * .06, .06 + .06 * r(id + 7), .014, straw2);
      continue;
    }
    const m = L > 1 ? 5 : L ? 3 : 2, c = ri && i % 3 === 1 ? RL : G[id % 3], sz = (.11 + r(id + 9) * .035) * (L ? 1 : 1.25);
    for (let k = 0; k < m; k++) leaf(x, y0 + .01, z, k * 6.283 / m + id, sz, sz * (L ? .42 : .6), .07 + r(id * 7 + k) * .04, c.map(v => v * (.85 + .3 * r(k + id))));
  }
  const pep = 4;
  for (let i = 0; i < pep; i++) {
    const x = ux(-.84 + 1.68 * (i + .5) / pep), z = -.27, h = .5 + r(i + 40) * .1, tip = (r(i + 60) - .5) * .12;
    K.bar([x, y0, z], [x + tip * S * .5, H + .62 + .06 * r(i + 70), z + tip * .4], .02 * S, hex('#6f7d70'), { h: .02 });
    if (dry) { // 시든 고춧대: 갈라진 가지와 말라붙은 잎 몇 장
      stalk(x + .03 * S, y0, z + .02, tip, .01, h * .55, .016, straw2);
      if (L) for (let k = 0; k < (L > 1 ? 6 : 3); k++) { const t = k * 2.4 + i, y = H + h * (.32 + .1 * k); stalk(x + .03 * S, y - .06, z + .02, Math.cos(t) * .13, Math.sin(t) * .13, .1 + .06 * r(k + i * 9), .009, k % 2 ? straw : straw2); if (k % 2) leaf(x + (.03 + Math.cos(t) * .12) * S, y + .04, z + .02 + Math.sin(t) * .12, t, .09, .018, -.07, straw2); }
      continue;
    }
    if (L) K.box(x + .02 * S, y0, z + .009, x + .045 * S, H + h, z + .034, hex('#6b7f3c'), 'bt');
    const m = L > 1 ? 11 : L ? 7 : 2;
    for (let k = 0; k < m; k++) { const y = H + .14 + (h - .1) * k / m; leaf(x + .04 * S, y, z + .02, k * 2.4 + i, L ? .19 : .24, L ? .055 : .085, .03, G[(k + i) % 3]); if (L && k % 4 === 1) K.bar([x + .1 * S * Math.cos(k), y - .01, z + .1 * Math.sin(k)], [x + .1 * S * Math.cos(k), y - .09, z + .1 * Math.sin(k)], .014, k % 8 === 1 ? hex('#b03a26') : hex('#4c7a33')); }
  }
  if (L) for (const y of [.3, .55]) K.bar([ux(-.7), H + y, -.27], [ux(.7), H + y, -.27], .006, hex('#c9c3a8'), { n: 3 });
  // 스티로폼 상자: 두꺼운 테, 안쪽에 담긴 흙. 볕에 누렇게 뜨고 밑단이 더럽다
  const foam = (x, z, wx, wz, h, sd, c = hex('#c9c6b9')) => {
    const a = wx * S / 2, b = wz / 2, t = .032, ta = t * S, F = K.top(h, x, z), col = fade(mul(mix(c, hex('#6b5a45'), .35), .72), c), rim = mul(c, 1.04);
    K.box(x - a, 0, z - b, x + a, h, z + b, col, 'bt');
    F.quad(-a, -b, a, -b + t, rim); F.quad(-a, b - t, a, b, rim); F.quad(-a, -b + t, -a + ta, b - t, rim); F.quad(a - ta, -b + t, a, b - t, rim);
    if (L > 1) { // 테 안쪽 벽과 뚜껑 턱 선
      const d = .035, inn = fade(mul(c, .5), mul(c, .8)); K.wall('k', b - t - z, 0, x).quad(-a + ta, h - d, a - ta, h, inn); K.wall('f', z - b + t, 0, x).quad(-a + ta, h - d, a - ta, h, inn);
      K.wall('l', -(x + a - ta), 0, z).quad(-b + t, h - d, b - t, h, inn); K.wall('r', x - a + ta, 0, z).quad(-b + t, h - d, b - t, h, inn);
      for (const [f, D, C, A] of [['f', z + b, x, a], ['k', b - z, x, a], ['r', x + a, z, b], ['l', a - x, z, b]]) K.wall(f, D, 0, C).quad(-A, h - .05, A, h - .043, mul(c, .5), .0015);
    }
    earth(x - a + ta, x + a - ta, -z - b + t, -z + b - t, h - (L > 1 ? .035 : -.001), [1, 2, 4][L], [1, 2, 4][L], sd);
    return h - .035;
  };
  const b1 = foam(.43, .24, .42, .62, .27, 3), b2 = foam(.21, -.27, .58, .4, .25, 8, hex('#bdb8a5')), b3 = foam(.4, -.3, .4, .5, .3, 5, hex('#d0cec4'));
  // 대파 상자(겨울에도 푸른 기가 남는다), 마른 그루터기 상자, 빈 상자
  const onion = hex(dry ? '#6d7f52' : '#5f8f45');
  for (let i = 0; i < [2, 8, 10][L]; i++) {
    const x = .43 + ((i % 2) - .5) * .19 * S + (r(i) - .5) * .02, z = .24 + (Math.floor(i / 2) - ([1, 4, 5][L] - 1) / 2) * .5 / [1, 4, 5][L];
    for (let k = 0; k < (L > 1 ? 2 : 1); k++) { const t = i * 2 + k * 2.1, h = (dry ? .16 : .26) + .1 * r(i * 3 + k); stalk(x, b1 - .01, z, Math.cos(t) * .07, Math.sin(t) * .07, h, L ? .013 : .03, k && dry && i % 3 === 0 ? straw : onion); }
  }
  for (let i = 0; i < [1, 3, 6][L]; i++) for (let k = 0; k < (L ? 3 : 2); k++) { const x = .21 + (i % 3 - 1) * .17 * S * (L ? 1 : 0), z = -.27 + (Math.floor(i / 3) - .5) * .16 * (L > 1), t = i + k * 2.1; dry ? leaf(x, b2 + .01, z, t, .11, .02, .02 + .03 * r(i + k), k ? straw : straw2) : leaf(x, b2, z, t, .13, .055, .07, G[(i + k) % 3]); }
  // 붉은 고무 대야: 말린 테, 안벽, 겨울에는 빈 흙
  const tub = hex('#7c3a2d'), tx = .235, tz = .24, n = [6, 10, 16][L], soilY = .17;
  K.lathe(tx, tz, [[.235, 0], [.295, .235], ...(L > 1 ? [[.318, .24], [.318, .262]] : [[.315, .262]]), [.285, .262]], n, L > 1 ? [mul(tub, .85), mul(tub, .6), tub, mul(tub, 1.25)] : [mul(tub, .85), tub, mul(tub, 1.25)], { sx: S });
  if (L) K.lathe(tx, tz, [[.285, .262], [.265, soilY]], n, mul(tub, .55), { sx: S });
  K.lathe(tx, tz, L ? [[.268, soilY], [.14, soilY + .025], [0, soilY + .02]] : [[.29, .255], [0, .255]], n, L ? [mul(soil, .85), mul(soil, 1.2)] : soil, { sx: S });
  if (L) for (let i = 0; i < 5; i++) { const t = i * 1.7, x = tx + Math.cos(t) * .12 * S, z = tz + Math.sin(t) * .12; if (dry) { stalk(x, soilY + .01, z, Math.cos(t) * .05, Math.sin(t) * .05, .1 + .12 * r(i + 30), .013, straw2); leaf(x, soilY + .025, z, t * 2, .12, .02, .015, straw); } else for (let k = 0; k < 4; k++) leaf(x, soilY + .02, z, k * 1.57 + i, .13, .055, .09, G[(i + k) % 3]); }
  // 물 호스: 화단 앞에 사려 둔 똬리와 상자 쪽으로 끌린 끝. 작물 이름표, 모종삽
  if (L) {
    const hose = hex('#48685a'), hx = -.3, hz = .73, m = L > 1 ? 9 : 6, turns = L > 1 ? 2 : 1, pts = [];
    for (let i = 0; i <= m * turns; i++) { const t = Math.PI * 2 * i / m, q = .13 + .012 * Math.floor(i / m) + .012 * noise(i, 6); pts.push([hx + Math.cos(t) * q * S, .012 + .017 * i / m, hz + Math.sin(t) * q]); }
    pts.push([hx + .3 * S, .012, hz - .09], [-.12, .012, .62], [0, .012, .69], [.1, .012, .6], [.142, .012, .44], [.15, .012, .1]);
    for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][2] - pts[i - 1][2]; K.bar(pts[i - 1], pts[i], .022 * Math.hypot(dx, dz) / Math.hypot(dz / S, dx), hose, { h: .02 }); } if (L > 1) K.bar([.15, .018, .1], [.151, .018, .03], .032 * S, hex('#8f7a45'), { h: .032, caps: true });
  }
  if (L > 1) { for (const [x, z] of [[X0 + .025, .3], [X0 + .025, .02]]) { K.box(x - .002, y0, z - .005, x + .002, H + .09, z + .005, wood2); K.box(x - .005, H + .06, z - .035, x + .002, H + .12, z + .035, hex('#d8d4c4'), '-'); } K.box(.063, H - .03, .14, .068, H + .1, .16, hex('#9a5a2f')); K.box(.058, H + .1, .13, .073, H + .12, .17, hex('#6d3f22')); }
  return K.done();
}

/** 네모 물탱크(조립식 FRP 패널): 1 × 1 × 1. 워커가 그린 민무늬 상자를 감싼다. 1.5 × 1 × 1.5 m로 그린 뒤 단위 크기로 줄인다.
 *  밑단 형강, 눌러 찍은 패널(한 변 셋), 모서리 앵글, 윗면 맨홀과 환기구, 사다리, 급수관 */
export function panelTank(L) {
  const K = kit(), X = .7, H = 1, B0 = .09, T = .94, steel = w(.36), seam = w(.7), n = 3, W2 = X * 2 / n;
  K.box(-X - .02, 0, -X - .02, X + .02, B0, X + .02, fade(w(.2), w(.34)), 'b');
  ['f', 'r', 'k', 'l'].forEach((f, q) => {
    const F = K.wall(f, X);
    if (!L) { F.quad(-X, B0, X, T, fade(w(.66), W)); for (let i = 1; i < n; i++) F.quad(-X + i * W2 - .02, B0, -X + i * W2 + .02, T, seam, .008); F.quad(-X, .5, X, .535, seam, .008); return; }
    for (let i = 0; i < n; i++) for (const [y0, y1] of [[B0, .515], [.515, T]]) {
      // 패널 하나: 테두리에서 가운데로 솟은 네 면. 위를 보는 면은 밝고 아래를 보는 면은 때가 껴 어둡다
      const a = -X + i * W2 + .018, b = a + W2 - .036, c = y0 + .018, d = y1 - .018, i0 = .05, g = noise(i + q * 5, y0 * 9), lo = y0 < .2 ? .68 : .9, z = .022;
      const O = [[a, c], [b, c], [b, d], [a, d]], N = [[a + i0, c + i0], [b - i0, c + i0], [b - i0, d - i0], [a + i0, d - i0]], k = .9 + .1 * g;
      [.6, .84, 1.02, .88].forEach((t, e) => { const v = (e + 1) % 4; K.poly([F.at(...O[e], .004), F.at(...O[v], .004), F.at(...N[v], z), F.at(...N[e], z)], w(t * k * (e ? 1 : lo))); });
      const drip = L > 1 && noise(i * 3 + q, 7) > .55 ? .78 : 1;
      F.quad(a + i0, c + i0, b - i0, d - i0, fade(w(k * lo), w(k * drip)), z);
    }
    F.quad(-X, B0, X, T, seam, .003);
    // 패널 이음 볼트 줄
    if (L > 1) for (let i = 1; i < n; i++) for (let j = 0; j < 7; j++) F.box(-X + i * W2 - .009, B0 + .07 + j * .12, .003, -X + i * W2 + .009, B0 + .088 + j * .12, .016, steel, 'k');
  });
  if (L) for (const x of [-1, 1]) for (const z of [-1, 1]) K.box(x * X - .025, B0, z * X - .025, x * X + .025, T, z * X + .025, steel, 'bt');
  // 윗면: 가장자리보다 가운데가 조금 높고 먼지와 물때로 얼룩진다
  const g = L ? [-X - .02, -.36, 0, .36, X + .02] : [-X - .02, X + .02];
  sheet(K.top(T + .015), g, g, (x, z) => w((Math.abs(x) > X || Math.abs(z) > X ? .6 : .86) + .14 * noise(x * 7, z * 5)));
  for (const f of 'frkl') K.wall(f, X + .02).quad(-X - .02, T - .035, X + .02, T + .015, w(.62));
  K.lathe(.3, -.28, [[.2, T + .015], [.2, .985], [.16, H], [0, H]], [6, 12, 20][L], w(.74));
  if (L) {
    K.lathe(-.36, .3, [[.035, T], [.035, .985], [.06, .985], [0, H]], L > 1 ? 10 : 6, steel); // 갓 쓴 환기구
    for (const z of [-.35, .35]) K.box(-X, T + .012, z - .012, X, T + .026, z + .012, seam, 'bk');
    K.ladder(K.frame([X + .02, 0, -.28], [0, 0, -1], [0, 1, 0]), 0, 0, .97, w(.42), L, .03, .3, { t: .022, n: 5 });
    K.path([[-.42, 0, X + .06], [-.42, .84, X + .06], [-.42, .84, X]], .045, w(.5), { n: L > 1 ? 8 : 4 });
    K.path([[.44, .17, X], [.44, .17, X + .06], [.44, 0, X + .06]], .05, w(.4), { n: L > 1 ? 8 : 4 });
  }
  if (L > 1) { K.box(.4, .195, X + .035, .48, .21, X + .085, hex('#8c3a2c'), '-'); K.path([[.22, H, -.28], [.22, H + .012, -.28], [.38, H + .012, -.28], [.38, H, -.28]], .014, steel); for (const y of [.3, .62]) K.box(-.46, y, X, -.38, y + .02, X + .09, w(.3)); }
  return K.scale(1 / 1.5, 1, 1 / 1.5).done();
}

/** 작은 실외기(주택용, 팬 하나): 0.96 × 0.72 × 0.51 m. 워커가 그린 0.9 × 0.65 × 0.45 m 상자를 감싼다 */
export function unit(L) {
  const K = kit(), body = hex('#d6d4c9'), seam = hex('#a7a59b'), dark = hex('#2a2c2f'), guard = hex('#75787a'), X = .46, Z = .235, Y0 = .06, Y1 = .7, n = [10, 14, 20][L], c = -.13, y = .385;
  // 밑받침: 앞뒤로 긴 각목 둘이 옥상 바닥에 놓이고 그 사이는 그늘
  K.box(-X, 0, -Z, X, Y0, Z, w(.03), 'bt'); for (const x of [-.32, .32]) K.box(x - .05, 0, -Z - .03, x + .05, Y0, Z + .03, hex('#6f6455'), 'b');
  K.box(-X, Y0, -Z, X, Y1 - .03, Z, fade(mix(body, hex('#6f5e4c'), .45), body), 'bt'); K.box(-X - .01, Y1 - .03, -Z - .01, X + .01, Y1, Z + .01, seam, L ? 't' : 'b');
  if (L) sheet(K.top(Y1), [-X - .01, -.15, .18, X + .01], [-Z - .01, 0, Z + .01], (x, z) => mul(seam, .74 + .4 * noise(x * 9, z * 11)));
  const F = K.wall('f', Z), pt = (r, t, d) => F.at(c + Math.cos(t) * r, y + Math.sin(t) * r, d), t = i => Math.PI * 2 * i / n;
  const ring = (r0, r1, d, col) => { for (let i = 0; i < n; i++) K.poly([pt(r1, t(i), d), pt(r1, t(i + 1), d), pt(r0, t(i + 1), d), pt(r0, t(i), d)], col); };
  F.shape(Array.from({ length: n }, (_, i) => [c + Math.cos(t(i)) * .24, y + Math.sin(t(i)) * .24]), L ? dark : hex('#3d4043'), .005);
  if (!L) { ring(.225, .255, .01, seam); return K.done(); }
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; K.poly([pt(.04, a, .007), pt(.2, a - .28, .007), pt(.215, a + .1, .011), pt(.17, a + .5, .011), pt(.05, a + .7, .009)], hex('#5a5e62')); }
  ring(.24, .265, .02, seam);
  for (const r of L > 1 ? [.06, .095, .13, .165, .2] : [.1, .17]) ring(r, r + .008, .024, guard);
  for (let i = 0; i < 4; i++) K.bar(pt(.03, i * Math.PI / 2 + .78, .022), pt(.24, i * Math.PI / 2 + .78, .022), .01, guard);
  F.box(c - .035, y - .035, .01, c + .035, y + .035, .03, guard);
  F.quad(.17, Y0 + .02, .178, Y1 - .05, seam, .003); F.quad(.26, .54, .4, .6, hex('#b8c4c8'), .004);
  K.wall('l', X).louver(-.18, .12, .18, .6, L > 1 ? 9 : 5, seam, dark, 1, .002); K.wall('k', Z).louver(-.4, .12, .3, .6, L > 1 ? 9 : 5, seam, dark, 1, .002);
  // 밸브 덮개와 감싼 냉매관: 바닥을 따라 뒤로 간다
  const R = K.wall('r', X), wrap = hex('#c9c6bb');
  R.box(-.16, .14, 0, .02, .4, .035, seam); K.path([R.at(-.07, .2, .03), R.at(-.07, .03, .07), R.at(.27, .03, .07)], .045, wrap, { n: L > 1 ? 8 : 4 });
  return K.done();
}

/** 파라펫 두겁(시멘트 갓 또는 금속 후레싱): 길이 1(인스턴스가 변 길이로 늘림), 폭 0.29 m, 높이 0.14 m. +Z = 바깥. y = 0이 두겁 밑이고 파라펫 윗면은 0.1 m.
 *  바깥으로 0.07 m 나와 밑에 그늘 줄을 남긴다. 흰 바탕에 인스턴스 색을 곱한다. 물때는 추정이고, 이웃 변과 겹치는 양끝은 색을 고르게 둔다 */
export function coping(L) {
  const K = kit(), Z = .145, H = .14, xs = [[-.5, .5], [-.5, .5], [-.5, -.33, -.12, .05, .3, .5]][L], end = x => Math.abs(x) > .49, F = K.wall('f', Z), B = K.wall('k', Z);
  const top = (x, z) => w((end(x) ? .94 : .84 + .16 * noise(x * 7, 2)) * (z > 0 ? .93 : 1)), side = (x, y) => w((y < .01 ? (end(x) ? .66 : .5 + .3 * noise(x * 5, 9)) : .92));
  sheet(F, xs, [0, H], side); sheet(B, xs.map(x => -x).reverse(), [0, H], side); sheet(K.top(H), xs, [-Z, Z], top);
  if (L) {
    // 밑면은 벽 밖으로 나온 데만. 그늘 색
    K.poly([[-.5, 0, .06], [.5, 0, .06], [.5, 0, Z], [-.5, 0, Z]], w(.26));
    K.wall('r', .5).quad(-Z, 0, Z, H, fade(w(.66), w(.92))); K.wall('l', .5).quad(-Z, 0, Z, H, fade(w(.66), w(.92)));
    // 파라펫 안쪽 밑동: 방수가 타고 올라간 띠(높이 약 0.2 m)와 바닥으로 번진 흙때, 벗겨진 자리. 옥상 바닥은 이 원점에서 0.9 m 아래다. 폭과 색은 추정
    const I = .085, y0 = -.9, hem = L > 1 ? [-.5, -.33, -.12, .05, .3, .5] : [-.5, .5];
    const up = i => .17 + .09 * noise(i, 21), out = i => I + (L > 1 ? .1 + .42 * noise(i, 33) ** 2 : .2), soil = i => .42 + .34 * noise(i, 5);
    for (let i = 1; i < hem.length; i++) {
      const a = hem[i - 1], b = hem[i], p = i - 1, lo = [.42, .41, .37], hi = [.86, .88, .82], fl = k => mul([1, .99, .93], soil(k));
      K.poly([[b, y0, -I], [a, y0, -I], [a, y0 + up(p), -I], [b, y0 + up(i), -I]], each(k => k % 4 < 2 ? lo : hi));
      K.poly([[a, y0 + .02, -I], [b, y0 + .02, -I], [b, y0 + .02, -out(i)], [a, y0 + .02, -out(p)]], each(k => [lo, lo, fl(i), fl(p)][k % 4]));
    }
  }
  return K.done();
}

/** 파라펫 위 관 난간 한 토막: 길이 1(인스턴스가 최대 4 m로 늘림), 높이 1(인스턴스가 0.34~0.56 m로). y = 0은 두겁 윗면. 기둥 둘, 손잡이 관과 가운데 관 하나.
 *  양끝엔 기둥이 없고 손잡이가 모서리에서 이웃 변과 만난다. 관 굵기(손잡이 5 cm), 받침판, 밑동 녹은 추정이다. 늘어나는 X 방향은 미리 줄여 그린다 */
export function parapetRail(L) {
  const K = kit(), X = 3.6, Y = .45, rust = hex('#8a5a3c'), c = w(.96), c2 = w(.8), n = [3, 4, 8][L], foot = mix(c2, rust, .6);
  if (!L) { // 멀리: 관마다 위와 앞뒤만
    const T = K.wall('f', 0), U = K.wall('k', 0);
    for (const [y, r, k] of [[1, .028, c], [.52, .018, c2]]) { T.quad(-.5, y - r / Y, .5, y + r / Y, k, .012); U.quad(-.5, y - r / Y, .5, y + r / Y, k, .012); }
    for (const x of [-.27, .27]) for (const F of [T, U]) F.quad(x - .02 / X, 0, x + .02 / X, 1, c2, .006);
    return K.done();
  }
  // 관은 세로로 줄어들므로 세로 지름을 그만큼 키운다
  const pipe = (y, d, k) => {
    for (let i = 0; i < n; i++) {
      const at = (x, j) => { const a = Math.PI * 2 * (j + .5) / n; return [x, y + Math.sin(a) * d / 2 / Y, Math.cos(a) * d / 2]; };
      K.poly([at(-.5, i + 1), at(-.5, i), at(.5, i), at(.5, i + 1)], mul(k, .8 + .2 * Math.sin(Math.PI * 2 * (i + 1) / n)));
    }
  };
  pipe(1, .05, c); pipe(.52, .034, c2);
  for (const x of [-.27, .27]) {
    K.lathe(x, 0, L > 1 ? [[.019, 0], [.019, .2], [.019, .97]] : [[.02, 0], [.02, .97]], L > 1 ? 6 : 4, L > 1 ? [mix(c2, rust, .35), c2] : c2, { sx: 1 / X });
    if (L > 1) {
      K.box(x - .05 / X, 0, -.05, x + .05 / X, .02, .05, foot);
      K.lathe(x, 0, [[.034, .02], [.024, .07]], 6, foot, { sx: 1 / X }); // 용접 살
    }
  }
  return K.done();
}

/** 옥탑방 몸통: 1 × 1 × 1(인스턴스가 길이 4.2~7.4 × 높이 2.4~2.6 × 깊이 3~4.4 m로 늘림). 6 × 2.5 × 3.7 m로 그린 뒤 줄인다. 지붕은 lid가 덮는다.
 *  +Z 앞벽에 철문과 큰 미닫이창, 작은 부엌창. 흰 바탕에 인스턴스 색을 곱한다. 창과 문의 자리는 추정 */
export function room(L) {
  const K = kit(), X = 3, Z = 1.85, H = 2.5, cap = w(.74), sash = w(.8), door = hex('#8d9ca3'), rust = hex('#6b4a36'), pipe = w(.55);
  const F = K.wall('f', Z), R = K.wall('r', X), B = K.wall('k', Z), Q = K.wall('l', X);
  const wall = (G, a, n, marks) => {
    const xs = Array.from({ length: n + 1 }, (_, i) => -a + 2 * a * i / n);
    sheet(G, xs, L ? L > 1 ? [0, .14, .6, 1.7, H] : [0, .2, 1.7, H] : [0, .4, H], (x, y) => {
      const v = y < .01 ? .5 : y < .2 ? .72 : y < .7 ? .92 : y > H - .01 ? .66 : 1; // 밑단 흙때, 처마 그늘
      return mix(w(v * (L ? .92 + .08 * noise(x * 7, y * 5) : 1)), [.3, .28, .25], L ? marks * noise(x * 3, 8) ** 2 * (y / H) : 0);
    });
  };
  wall(F, X, [1, 3, 8][L], .25); wall(B, X, [1, 4, 8][L], .6); wall(R, Z, [1, 2, 5][L], .5); wall(Q, Z, [1, 2, 5][L], .5);
  // 철문: 아래로 갈수록 녹, 윗유리, 문턱
  const a = -.95, b = -.1, y0 = .14, y1 = 2.1;
  F.quad(a - .05, y0, b + .05, y1 + .05, w(.2), .006); F.quad(a, y0 + .02, b, y1, fade(mix(door, rust, .35), door), .014);
  F.box(a - .15, 0, 0, b + .15, y0, .4, fade(w(.42), w(.66)), 'kb');
  if (L) {
    for (const [p, q] of [[a - .06, a], [b, b + .06]]) F.box(p, y0, 0, q, y1 + .06, .06, w(.5), 'kb');
    F.quad(a + .14, 1.2, b - .14, 1.9, GLASS, .02); F.box(b - .13, 1.02, .014, b - .05, 1.08, .07, STEEL);
  }
  F.window(.45, .85, 2.35, 1.95, 2, sash, GLASS, L); F.window(-2.35, 1.2, -1.55, 1.85, 2, sash, GLASS, L);
  Q.window(-.6, .95, .6, 1.85, 2, sash, GLASS, L); B.window(-1.9, 1.25, -1.1, 1.8, 2, sash, GLASS, L); B.window(.7, 1.25, 1.7, 1.85, 2, sash, GLASS, L);
  if (L) {
    F.box(.35, .73, 0, 2.45, .79, .09, cap, 'k'); F.box(-2.45, 1.08, 0, -1.45, 1.14, .09, cap, 'k'); Q.box(-.7, .83, 0, .7, .89, .09, cap, 'k');
    F.box(.02, 1.95, 0, .12, 2.1, .1, w(.95)); // 벽등
    // 보일러 연통, 가스 배관, 홈통
    K.bar(B.at(-.2, 1.95, 0), B.at(-.2, 1.95, .34), .1, STEEL, { n: L > 1 ? 10 : 6, caps: true });
    K.path([B.at(2.8, H, .07), B.at(2.8, .1, .07), B.at(2.8, .05, .2)], .08, pipe, { n: L > 1 ? 8 : 4 });
    K.path([R.at(1.3, 0, .05), R.at(1.3, 1.5, .05), R.at(-.2, 1.5, .05)], .035, hex('#c9b45a'), { n: 4 });
    R.box(-.42, 1.32, 0, -.12, 1.66, .16, w(.72), 'k');
  }
  if (L > 1) {
    for (let i = 0; i < 8; i++) { const x = -2.3 + .7 * (i + .5) / 8; K.bar(F.at(x, 1.16, .075), F.at(x, 1.89, .075), .014, w(.5)); } // 부엌창 방범살
    for (const y of [1.18, 1.87]) K.bar(F.at(-2.4, y, .075), F.at(-1.5, y, .075), .018, w(.5));
    for (const y of [.35, 1.05, 1.8]) F.box(a - .03, y, 0, a + .02, y + .1, .08, STEEL);
    F.box(1.36, .87, .012, 1.44, 1.93, .05, w(.62), 'ktb');
    for (const y of [.4, 1.3, 2.1]) B.box(2.74, y, 0, 2.86, y + .03, .12, w(.35));
  }
  return K.scale(1 / (2 * X), 1 / H, 1 / (2 * Z)).done();
}

/** 옥탑방 위 강판(골판, 샌드위치 패널) 외쪽 지붕: 1 × 1(인스턴스가 처마까지 늘림), 높이는 미터. +Z 앞이 높고 뒤로 물이 흐른다.
 *  흰 바탕에 인스턴스 색(바랜 흰색, 회색, 초록, 파랑)을 곱한다. 물때와 녹은 추정 */
export function lid(L) {
  const K = kit(), X = .5, Z = .5, hf = .4, hb = .14, at = z => hb + (hf - hb) * (z + Z), n = [1, 12, 16][L], rust = [.5, .4, .32];
  K.poly([[-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z]], w(.4));
  const zs = [[Z, -Z], [Z, -Z], [Z, .1, -.32, -Z]][L], dirt = (i, z) => mix(W, rust, z < -.2 ? noise(i, 4) ** 2 * .5 * (z < -.45 ? 1 : .4) : .06 * noise(i, z * 9));
  const strip = (x0, x1, d0, d1, k, i) => { for (let j = 1; j < zs.length; j++) { const p = zs[j - 1], q = zs[j]; K.poly([[x0, at(p) + d0, p], [x1, at(p) + d1, p], [x1, at(q) + d1, q], [x0, at(q) + d0, q]], each(v => mul(dirt(i, v < 2 ? p : q), k))); } };
  for (let i = 0; i < n; i++) {
    const x = -X + i / n, e = 1 / n;
    if (!L) strip(x, x + e, 0, 0, .95, i);
    else if (L < 2) { strip(x, x + e * .72, 0, 0, .97, i); strip(x + e * .72, x + e, 0, 0, .72, i); }
    else { strip(x, x + e * .64, 0, 0, .97, i); strip(x + e * .64, x + e * .74, 0, .035, .8, i); strip(x + e * .74, x + e * .9, .035, .035, 1, i); strip(x + e * .9, x + e, .035, 0, .66, i); }
  }
  // 앞뒤 마감판과 옆 사다리꼴, 앞 처마 끝의 그늘선
  K.wall('f', Z).quad(-X, 0, X, hf, fade(w(.7), w(.98))); K.wall('k', Z).quad(-X, 0, X, hb, w(.62));
  K.poly([[X, 0, Z], [X, 0, -Z], [X, hb, -Z], [X, hf, Z]], w(.84)); K.poly([[-X, 0, -Z], [-X, 0, Z], [-X, hf, Z], [-X, hb, -Z]], w(.84));
  if (L) { K.wall('f', Z).quad(-X, .15, X, .165, w(.42), .002); K.box(-X, .0, -Z - .03, X, .1, -Z, w(.6), 'f'); }
  return K.done();
}

/** 장독대와 빨래 건조대: 3.2 × 1.2 m 자리. 낮은 시멘트 단 위 옹기 여섯, 옆에 접이식 건조대와 널린 빨래. 살림 구성은 추정 */
export function yard(L) {
  const K = kit(), pot = hex('#3f2e27'), pot2 = hex('#4c3a31'), rim = hex('#2f2522'), n = [4, 7, 16][L], cem = hex('#a5a39a');
  K.box(-1.6, 0, -.5, -.1, .16, .5, fade(mul(cem, .6), cem));
  for (const [i, [x, z, s]] of [[-1.3, -.2, 1], [-.83, -.24, .86], [-.4, -.22, .92], [-1.36, .27, .62], [-.98, .26, .55], [-.55, .27, .66]].slice(0, L ? 6 : 3).entries()) {
    const c = i % 2 ? pot2 : pot, p = [[.15, 0], [.24, .2], [.25, .36], [.17, .53]].map(([r, y]) => [r * s, .16 + y * s]), t = .16 + .53 * s;
    K.lathe(x, z, L ? p : [p[0], p[2], p[3]], n, L ? [mul(c, .8), c, mul(c, 1.25)] : [c, mul(c, 1.2)]);
    K.lathe(x, z, L ? [[.21 * s, t], [.21 * s, t + .04 * s], [.05 * s, t + .1 * s], [0, t + .1 * s]] : [[.2 * s, t], [0, t + .09 * s]], n, L ? [rim, mul(c, 1.3), rim] : mul(c, 1.2));
  }
  // 건조대: X자 다리 둘, 가로살, 걸친 빨래(앞뒤 두 겹)
  const st = hex('#aeb4b8'), th = L > 1 ? .018 : .024;
  for (const x of [.25, 1.55]) { if (L) K.bar([x, .012, -.4], [x, .95, .32], th, st); K.bar([x, .012, .4], [x, .95, -.32], th, st); }
  for (const z of L ? [-.32, -.11, .11, .32] : [-.32, .32]) K.bar([.25, .95, z], [1.55, .95, z], th * .8, st);
  const cloth = [hex('#d8d6ce'), hex('#7f8fa3'), hex('#b9a79a'), hex('#4d5563'), hex('#c9ccd0'), hex('#94625c')];
  for (const [i, [z, x, wd, h]] of [[.32, .33, .5, .62], [.32, .9, .56, .5], [-.32, .4, .62, .55], [-.32, 1.1, .38, .7], [.11, .6, .7, .4]].slice(0, L ? 5 : 3).entries()) {
    const c = cloth[(i * 5 + 1) % 6], lo = mul(c, .72);
    for (const s of [1, -1]) { const G = K.frame([0, 0, z + s * .014], [s, 0, 0], [0, 1, 0]), a = s > 0 ? x : -x - wd, y = .955 - h * (s > 0 ? 1 : .8); sheet(G, L > 1 ? [a, a + wd * .3, a + wd * .65, a + wd] : [a, a + wd], [y, .965], (u, v) => mul(v < .9 ? lo : c, .88 + .12 * noise(u * 9, i))); }
  }
  return K.done();
}

/** 낮은 집 지붕을 통째로 덮은 색 강판 한 토막: 용마루가 X를 따르는 낮은 박공. 1 x 1(처마 포함), y = 1 용마루, y = 0 처마 윗면. 인스턴스 높이는 0.5 ~ 1.1 m.
 *  골은 용마루에서 처마로 내려간다. 처마 끝 녹, 이음매 그늘, 빛바램은 꼭짓점 색(추정) */
export function sheetRoof(L) {
  const K = kit(), n = [1, 11, 16][L], X = .5, Z = .5, rust = [.5, .38, .29], up = L > 1 ? .045 : 0;
  const zs = [[0, Z], [0, Z], [0, .2, .4, Z]][L], y = z => 1 - 2 * z;
  for (const s of [1, -1]) {
    const tone = (i, z) => { const f = .9 + .14 * noise(i, s), r = z > .39 ? noise(i, s * 5) ** 3 * (z > .45 ? .6 : .25) : 0; return mix(w(f), rust, L ? r : .06); };
    const strip = (x0, x1, d0, d1, k, i) => { for (let j = 1; j < zs.length; j++) {
      const p = zs[j - 1], q = zs[j], a = [x0, y(p) + d0, s * p], b = [x1, y(p) + d1, s * p], c = [x1, y(q) + d1, s * q], d = [x0, y(q) + d0, s * q], lo = mul(tone(i, q), k), hi = mul(tone(i, p), k);
      K.poly(s > 0 ? [d, c, b, a] : [c, d, a, b], each(v => v < 2 ? lo : hi));
    } };
    for (let i = 0; i < n; i++) {
      const x = -X + i / n, e = 1 / n;
      if (!L) strip(x, x + e, 0, 0, .92, i);
      else if (L < 2) { strip(x, x + e * .74, 0, 0, 1, i); strip(x + e * .74, x + e, 0, 0, .7, i); }
      else { strip(x, x + e * .68, 0, 0, .97, i); strip(x + e * .68, x + e * .76, 0, up, .82, i); strip(x + e * .76, x + e * .9, up, up, 1.03, i); strip(x + e * .9, x + e, up, 0, .68, i); }
    }
    K.wall(s > 0 ? 'f' : 'k', Z).quad(-X, -.2, X, 0, fade(w(.55), w(.8))); // 처마 물받이
    if (L) { const F = K.wall(s > 0 ? 'f' : 'k', Z); F.quad(-X, -.03, X, 0, w(1.05), .002); }
    // 처마 밑면과 박공 끝
    K.poly(s > 0 ? [[-X, -.2, 0], [X, -.2, 0], [X, -.2, Z], [-X, -.2, Z]] : [[X, -.2, 0], [-X, -.2, 0], [-X, -.2, -Z], [X, -.2, -Z]], w(.3));
    K.poly(s > 0 ? [[X, -.2, -Z], [X, 0, -Z], [X, 1, 0], [X, 0, Z], [X, -.2, Z]] : [[-X, -.2, Z], [-X, 0, Z], [-X, 1, 0], [-X, 0, -Z], [-X, -.2, -Z]], w(.72));
  }
  // 용마루 덮개
  if (L) for (const s of [1, -1]) { const a = [-X, 1.07, 0], b = [X, 1.07, 0], c = [X, .93, s * .05], d = [-X, .93, s * .05]; K.poly(s > 0 ? [d, c, b, a] : [c, d, a, b], w(s > 0 ? .86 : .8)); }
  return K.done();
}

/** 이동통신 중계 안테나: 높이 3.9 m(인스턴스가 0.85~1.3배). 콘크리트 받침 위 용융아연도금 기둥, 버팀대 둘, 위쪽에 바깥(+Z)을 보는 흰 판 안테나와 뒤의 무선 장치, 내려오는 굵은 선.
 *  치수는 흔한 제품을 눈으로 본 추정이다(판 1.45 × 0.3 × 0.13 m) */
export function mast(L) {
  const K = kit(), zinc = hex('#8d9498'), pad = hex('#8f8d85'), panel = hex('#d6d7d2'), side = hex('#aeb1ae'), unit = hex('#b9bcb8'), wire = hex('#24272a'), n = L > 1 ? 8 : L ? 6 : 4, H = 3.9;
  K.box(-.3, 0, -.3, .3, .16, .3, fade(mul(pad, .6), pad));
  K.bar([0, .16, 0], [0, H, 0], .09, L ? fade(mul(zinc, .75), zinc) : zinc, { n, caps: L > 0 });
  if (L) for (const s of [-1, 1]) K.bar([s * .26, .16, -.26], [0, 1.5, 0], .04, zinc, { n: 4 });
  // 판 안테나: 조금 숙여(4도쯤) 거리 쪽을 본다
  const F = K.wall('f', .1), y0 = 2.35, y1 = 3.8, w = .15;
  F.box(-w, y0, 0, w, y1, .13, panel, L ? 'fk' : 'k');
  if (L) { F.quad(-w + .015, y0 + .02, w - .015, y1 - .02, fade(mul(panel, .84), panel), .134); F.rim(-w, y0, w, y1, .02, .1, .13, side);
    for (const y of [2.6, 3.5]) K.box(-.06, y, -.06, .06, y + .07, .11, zinc, 'f'); }
  // 무선 장치: 기둥 뒤
  K.box(-.16, 1.62, -.24, .16, 2.12, -.05, unit, 'f');
  if (L) { const B = K.wall('k', .24); B.louver(-.13, 1.66, .13, 2.08, [0, 5, 8][L], side, mul(side, .45), 1, .002);
    for (const x of [-.09, 0, .09]) K.path([[x, 2.36, .16], [x, 2.22, .1], [x * .8, 2.13, -.1]], .024, wire, { n: 4 });
    K.path([[.05, 1.64, -.14], [.07, 1.3, -.05], [.07, .2, -.04], [.12, .17, -.3]], .04, wire, { n: 4 }); }
  return K.done();
}

/** 텔레비전 안테나: 높이 2.4 m(인스턴스가 0.85~1.25배). 가는 아연 도금 기둥 끝에 가로 봉 하나와 짧은 살 여럿(야기형), 그 아래 짧은 것 하나. 녹과 치수는 추정 */
export function aerial(L) {
  const K = kit(), zinc = hex('#858b8f'), al = hex('#a5a9aa'), rust = hex('#6e4a33'), H = 2.4;
  K.box(-.09, 0, -.09, .09, .05, .09, rust, 'b');
  K.bar([0, .05, 0], [0, H, 0], .036, fade(mix(zinc, rust, .5), zinc), { n: L > 1 ? 6 : 4 });
  const yagi = (y, len, m, a, b) => {
    K.bar([0, y, -len * .4], [0, y, len * .6], .024, al, { n: 4 });
    for (let i = 0; i < m; i++) { const t = i / (m - 1), z = len * (t - .4), r = (a + (b - a) * t) / 2; K.bar([-r, y + .015, z], [r, y + .015, z], .014, al, { n: L > 1 ? 4 : 3 }); }
  };
  yagi(H - .06, 1.5, [5, 9, 11][L], .62, .3);
  if (L) yagi(H - .75, .8, 4, .95, .7);
  return K.done();
}
