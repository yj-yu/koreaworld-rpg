// 저층 옥상 살림 여섯 가지의 모양(물탱크, 옥탑방, 실외기, 위성 안테나, 난간, 텃밭). L: 2 디테일, 1 일반, 0 멀리.
// 크기, 바닥 면적, 충돌은 public/props/roof-life.js의 인스턴스 크기를 그대로 따른다. 실제 제품을 재지 않은 일반형 추정이다.
// 물탱크, 옥탑방은 흰 바탕에 인스턴스 색을 곱한다. 그래서 철물 색도 함께 물든다.
import { kit, hex } from './prop-kit.js';
const W = [1, 1, 1], w = k => [k, k, k];
const STEEL = hex('#8b9196'), DARK = hex('#33363a'), GLASS = hex('#4a5c66');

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
  if (!L) { K.lathe(0, 0, [[.49, H], [.47, .885], [.40, .945], [.17, .962]], n, [W, w(.94), w(.9)]); for (const y of [.38, .56, .74]) K.lathe(0, 0, [[.497, y - .015], [.497, y + .02]], n, w(.72)); }
  else K.lathe(0, 0, prof, n, col);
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
    K.path([[-.3, .32, .4], [-.27, .32, .37]], .022, w(.35)); K.path([[-.3, .82, .385], [-.27, .82, .35]], .022, w(.35));
  }
  return K.done();
}

/** 옥탑방(계단실): 1 × 1 × 1(인스턴스가 2.4~2.6 × 2.5~2.8 × 3~3.4 m로 늘림). 2.5 × 2.65 × 3.2 m로 그린 뒤 단위 크기로 줄인다 */
export function stair(L) {
  const K = kit(), X = 1.25, Z = 1.6, H = 2.65, T = 2.42, trim = w(.62), cap = w(.8), sash = w(.5);
  const green = hex('#5b8066'), door = hex('#6d8a86'), dark = w(.05);
  // 벽과 난간턱, 초록 방수 바닥
  K.box(-X, 0, -Z, X, T, Z, W, 'bt');
  K.box(-X - .012, 0, -Z - .012, X + .012, .14, Z + .012, w(.5), L ? 'b' : 'bt');
  for (const f of ['f', 'k']) K.wall(f, Z).box(-X - .07, T, -.14, X + .07, H, .07, cap, '-');
  for (const f of ['l', 'r']) K.wall(f, X).box(-Z + .14, T, -.14, Z - .14, H, .07, cap, 'lr');
  K.top(T + .06).quad(-X + .13, -Z + .13, X - .13, Z - .13, green);
  // 앞: 철문, 짧은 차양, 문턱, 벽등. 옆: 창과 방범살. 뒤: 환기창
  const F = K.wall('f', Z), R = K.wall('r', X), S = K.wall('l', X), B = K.wall('k', Z);
  F.door(.02, .14, .92, 2.08, door, trim, L);
  F.box(-.1, 2.14, 0, 1.04, 2.2, .09, w(.45), 'k');
  F.box(-.04, 0, 0, .98, .14, .09, w(.55), 'kb');
  F.window(-.95, 1.05, -.3, 1.75, 2, sash, GLASS, L);
  R.window(-.75, .95, .55, 1.85, 2, sash, GLASS, L);
  if (L) for (let i = 0; i < (L > 1 ? 9 : 5); i++) { const x = -.75 + 1.3 * (i + .5) / (L > 1 ? 9 : 5); K.bar(R.at(x, .9, .07), R.at(x, 1.9, .07), .022, w(.4)); }
  if (L) for (const y of [.95, 1.85]) K.bar(R.at(-.8, y, .07), R.at(.6, y, .07), .026, w(.4));
  S.window(-.4, 1.2, .4, 1.75, 2, sash, GLASS, L);
  B.louver(-.3, 1.7, .3, 2.1, 6, w(.55), dark, L);
  // 창 아래 턱
  if (L) { R.box(-.85, .84, 0, .65, .9, .09, cap); S.box(-.5, 1.09, 0, .5, 1.15, .09, cap); F.box(-1.03, .94, 0, -.22, 1, .09, cap); }
  // 빗물 홈통
  const dp = w(.45), pn = L > 1 ? 8 : 4;
  K.bar(B.at(.98, 0, .06), B.at(.98, T + .04, .06), .08, dp, { n: pn });
  if (L) { B.box(.88, T - .12, 0, 1.08, T + .02, .13, dp, 'k'); F.box(-.09, 1.88, 0, 0, 2.02, .08, w(.95)); }
  if (L > 1) {
    for (const y of [.4, 1.2, 2]) B.box(.92, y, 0, 1.04, y + .05, .11, w(.3));
    F.box(1.0, 1.25, 0, 1.16, 1.5, .08, w(.6)); F.quad(1.03, 1.36, 1.13, 1.46, GLASS, .085);
    K.path([F.at(1.08, 1.5, .03), F.at(1.08, T, .03)], .025, dp);
    for (const x of [.05, .47, .88]) K.bar(F.at(x, 2.2, .0), F.at(x, 2.32, .0), .02, w(.4));
    // 벽 줄눈
    for (const [Q, a] of [[F, X], [B, X], [R, Z], [S, Z]]) Q.quad(-a, 2.28, a, 2.3, w(.78), .004);
    K.lathe(-.5, -.7, [[.08, T + .06], [.08, T + .2], [.13, T + .2], [0, T + .23]], 10, STEEL);
    K.lathe(.95, 1.25, [[.07, T + .062], [.05, T + .09], [0, T + .1]], 8, DARK);
  }
  return K.scale(1 / (2 * X), 1 / H, 1 / (2 * Z)).done();
}

/** 상업 실외기: 0.94 × 1.38 × 0.40 m. 팬 둘, 옆 열교환기 살, 받침 */
export function condenser(L) {
  const K = kit(), body = hex('#d9d8cf'), seam = hex('#a9a89f'), dark = hex('#2a2c2f'), guard = hex('#75787a'), X = .45, Z = .18, Y0 = .08, Y1 = 1.38;
  for (const x of [-.36, .36]) K.box(x - .04, 0, -.2, x + .04, Y0, .2, DARK);
  K.box(-X, Y0, -Z, X, Y1 - .04, Z, body, 'bt'); K.box(-X - .01, Y1 - .04, -Z - .01, X + .01, Y1, Z + .01, seam, L ? '-' : 'b');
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

/** 위성 안테나: 타원 접시(0.6 m)와 꺾인 팔, 수신부, 앵커 받침. 재질이 양면이라 접시는 한 겹 */
export function dish(L) {
  const K = kit(), pale = hex('#dcdcd6'), n = [10, 16, 24][L], c = Math.SQRT1_2;
  // 기둥과 받침판
  K.box(-.15, 0, -.15, .15, .03, .15, STEEL); K.bar([0, .03, 0], [0, .8, 0], .05, STEEL, { n: L ? 8 : 4 });
  if (L) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) K.bar([x * .12, .03, z * .12], [0, .2, 0], .018, STEEL);
  if (L > 1) for (const x of [-1, 1]) for (const z of [-1, 1]) K.lathe(x * .12, z * .12, [[.016, .03], [.016, .05], [0, .05]], 6, DARK);
  // 접시: 앞 위 45도를 보는 얕은 포물면. 중심 (0, .85, .05), 세로가 조금 긴 타원
  const o = [0, .85, .06], u = [1, 0, 0], v = [0, c, -c], q = [0, c, c], rs = [[0, 0], [.17, .022], ...(L ? [[.26, .052]] : []), [.31, .075]];
  const at = (r, d, t) => [0, 1, 2].map(i => o[i] + u[i] * Math.cos(t) * r * .95 + v[i] * Math.sin(t) * r * 1.05 + q[i] * d);
  for (let i = 1; i < rs.length; i++) for (let k = 0; k < n; k++) { const a = Math.PI * 2 * k / n, b = Math.PI * 2 * (k + 1) / n, p = [at(...rs[i - 1], a), at(...rs[i], a), at(...rs[i], b)]; if (i > 1) p.push(at(...rs[i - 1], b)); K.poly(p, pale); }
  if (L) for (let k = 0; k < n; k++) { const a = Math.PI * 2 * k / n, b = Math.PI * 2 * (k + 1) / n; K.poly([at(.31, .075, a), at(.322, .066, a), at(.322, .066, b), at(.31, .075, b)], hex('#b9bab4')); }
  // 팔: 접시 아래 끝에서 앞으로, 끝에 수신부
  const low = at(.3, .03, -Math.PI / 2), foc = at(.1, .36, -Math.PI / 2);
  K.bar(low, foc, .026, STEEL); K.bar(foc, at(.02, .27, -Math.PI / 2), .055, pale, { n: L ? 8 : 4, caps: true });
  if (L) { K.box(-.05, .72, -.05, .05, .86, .04, DARK, '-'); K.path([foc, [foc[0], foc[1] - .05, foc[2] - .02], low, [.03, .66, .03], [.03, .05, .03]], .012, DARK); }
  if (L > 1) { for (const s of [-1, 1]) K.bar(at(.2, .03, s > 0 ? -.6 : Math.PI + .6), foc, .012, STEEL); K.bar([0, .74, -.03], at(.12, 0, Math.PI / 2), .025, STEEL); K.box(.02, .4, .025, .08, .5, .05, hex('#c4c6c2'), '-'); }
  return K.done();
}

/** 난간 한 칸: 길이 1(인스턴스가 최대 2 m로 늘림), 높이 1.05 m. 기둥은 x -0.5 쪽 하나. 세로살은 늘려도 간격이 고르다 */
export function rail(L) {
  const K = kit(), c = hex('#a9b0b2'), c2 = hex('#8d9496'), n = 8;
  K.box(-.5, 0, -.02, -.476, 1.05, .02, c2, L ? 'b' : 'bt');
  K.box(-.5, 1.01, -.022, .5, 1.05, .022, c, L ? '-lr' : 'blr'); K.box(-.5, .12, -.014, .5, .15, .014, c, 'lrb');
  for (let i = 0; i < n; i++) { const x = -.476 + .976 * (i + .5) / n, e = .0055; if (L) K.box(x - e, .15, -.009, x + e, 1.01, .009, c, 'bt'); else { K.wall('f', .002).quad(x - e, .15, x + e, 1.01, c); K.wall('k', .002).quad(-x - e, .15, -x + e, 1.01, c); } }
  if (L) { K.box(-.5, 0, -.05, -.45, .012, .05, c2); K.box(-.5, .93, -.014, .5, .955, .014, c, 'lr-'); }
  if (L > 1) { for (const z of [-.036, .036]) K.lathe(-.474, z, [[.008, .012], [.008, .03], [0, .032]], 6, DARK, { sx: .6 }); K.box(-.503, 1.05, -.024, -.473, 1.058, .024, c2); K.bar([-.49, .5, 0], [-.49, .03, .14], .018, c2); K.box(-.5, 0, .11, -.47, .012, .17, c2); }
  return K.done();
}

/** 옥상 텃밭: 1 × 1 m 틀(인스턴스가 길이만 2~4 m로 늘림), 높이 0.4 m. dry = 겨울: 마른 줄기, 짚, 비닐 멀칭만 남는다 */
export function bed(L, dry) {
  const K = kit(), wood = hex('#a5805a'), wood2 = hex('#8a6846'), soil = hex(dry ? '#6d5a48' : '#4b3a2b'), X = .5, Z = .5, H = .4, S = 1 / 3;
  // 널 세 장 틀: 널마다 색이 조금 다르고 모서리 기둥이 덮는다
  const boards = L ? 3 : 2;
  for (const [f, a] of [['f', X], ['k', X], ['l', Z], ['r', Z]]) for (let i = 0; i < boards; i++) { const y0 = H * i / boards, y1 = H * (i + 1) / boards; K.wall(f, X).quad(-a, y0, a, y1, i % 2 ? wood2 : wood); if (L > 1 && i) K.wall(f, X).quad(-a, y0 - .004, a, y0 + .004, hex('#5b442e'), .002); }
  const T = K.top(H); for (const s of [-1, 1]) { T.box(-X, s > 0 ? Z - .05 : -Z, -.05, X, s > 0 ? Z : -Z + .05, 0, wood, s > 0 ? 'klrt' : 'klrb'); T.box(s > 0 ? X - .05 * S * 1.4 : -X, -Z + .05, -.05, s > 0 ? X : -X + .05 * S * 1.4, Z - .05, 0, wood, s > 0 ? 'ktbr' : 'ktbl'); }
  K.top(H - .035).quad(-X + .02, -Z + .05, X - .02, Z - .05, soil);
  if (L) for (const x of [-1, 1]) for (const z of [-1, 1]) K.box(x > 0 ? X - .03 : -X - .004, 0, z > 0 ? Z - .07 : -Z - .008, x > 0 ? X + .004 : -X + .03, H + .01, z > 0 ? Z + .008 : -Z + .07, wood2);
  // 이랑 셋: 앞 두 줄은 상추, 뒷줄은 지지대를 세운 고추
  const r = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5; return s - Math.floor(s); }, y0 = H - .02;
  for (const z of [-.27, .02, .3]) { const h = .035, a = K.frame([0, H - .035, z], [1, 0, 0], [0, 1, 0]); K.poly([a.at(-.47, 0, .1), a.at(.47, 0, .1), a.at(.46, h, .03), a.at(-.46, h, .03)], soil.map(v => v * 1.15)); K.poly([a.at(-.46, h, .03), a.at(.46, h, .03), a.at(.46, h, -.03), a.at(-.46, h, -.03)], soil.map(v => v * 1.25)); K.poly([a.at(.47, 0, -.1), a.at(-.47, 0, -.1), a.at(-.46, h, -.03), a.at(.46, h, -.03)], soil.map(v => v * 1.15)); }
  const leaf = (x, y, z, t, len, wd, lift, c) => { // 휜 잎 한 장(양면): 밑동 → 가운데 폭 → 끝
    const d = [Math.cos(t) * S, 0, Math.sin(t)], s = [-Math.sin(t) * S, 0, Math.cos(t)], p = (a, b, h) => [x + d[0] * a + s[0] * b, y + h, z + d[2] * a + s[2] * b];
    const A = p(0, 0, 0), B = p(len * .6, wd, lift), D = p(len * .6, -wd, lift), E = p(len, 0, lift * .75);
    const u = c.map(v => v * .7); K.poly([A, B, E], c); K.poly([A, E, D], c); K.poly([A, E, B], u); K.poly([A, D, E], u);
  };
  const G = [hex('#6f9a3f'), hex('#86ad4a'), hex('#5d8a3a')], RL = hex('#7d4a3f'), straw = hex('#a08c5c');
  const cols = [5, 7, 7][L];
  for (const [ri, z] of [.3, .02].entries()) for (let i = 0; i < cols; i++) {
    const id = i + ri * 20, x = -.42 + .84 * (i + .5) / cols + (r(id) - .5) * .03;
    if (dry) { if (r(id + 5) < .5) continue; for (let k = 0; k < (L ? 3 : 1); k++) leaf(x, y0 + .02, z, r(id * 3 + k) * 6.28, .1, .02, .05, straw); continue; }
    const m = L > 1 ? 7 : L ? 5 : 3, c = ri && i % 3 === 1 ? RL : G[id % 3], sz = (.11 + r(id + 9) * .035) * (L ? 1 : 1.25);
    for (let k = 0; k < m; k++) leaf(x, y0 + .01, z, k * 6.283 / m + id, sz, sz * (L ? .42 : .6), .07 + r(id * 7 + k) * .04, c.map(v => v * (.85 + .3 * r(k + id))));
  }
  const pep = 4;
  for (let i = 0; i < pep; i++) {
    const x = -.4 + .8 * (i + .5) / pep, z = -.27, h = .5 + r(i + 40) * .1;
    K.box(x - .009 * S, y0, z - .009, x + .009 * S, H + .62, z + .009, hex('#7d8f7f'), L ? 'b' : 'bt');
    K.box(x + .02 * S, y0, z + .009, x + .045 * S, H + h * (dry ? .8 : 1), z + .034, dry ? straw : hex('#6b7f3c'), 'bt');
    const m = L > 1 ? 16 : L ? 11 : 4;
    for (let k = 0; k < m; k++) { if (dry && k % 3) continue; const y = H + .14 + (h - .1) * k / m; leaf(x + .04 * S, y, z + .02, k * 2.4 + i, L ? .19 : .24, L ? .055 : .085, dry ? -.05 : .03, dry ? straw : G[(k + i) % 3]); if (L && !dry && k % 4 === 1) K.bar([x + .1 * S * Math.cos(k), y - .01, z + .1 * Math.sin(k)], [x + .1 * S * Math.cos(k), y - .09, z + .1 * Math.sin(k)], .014, k % 8 === 1 ? hex('#b03a26') : hex('#4c7a33')); }
  }
  if (L) { for (const y of [.3, .55]) K.bar([-.4, H + y, -.27], [.4, H + y, -.27], .006, hex('#c9c3a8')); }
  // 작물 이름표와 모종삽
  if (L > 1) { for (const [x, z] of [[-.46, .3], [-.46, .02]]) { K.box(x - .003, y0, z - .005, x + .003, H + .09, z + .005, wood2); K.box(x - .012, H + .06, z - .035, x + .002, H + .12, z + .035, hex('#d8d4c4'), '-'); } K.box(.405, H - .02, .1, .43, H + .1, .13, hex('#9a5a2f')); }
  return K.done();
}
