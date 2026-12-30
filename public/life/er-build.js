// 응급실 실내의 모양 (번들 밖 모듈, er-room.js만 쓴다)
// 서울의 여러 응급의료센터에 흔한 구성을 따른 예시다(추정). 특정 병원의 실내가 아니고 실제 로고나 이름표를 본뜨지 않았다.
//   남쪽(+z) 구급차 출입구와 대기실, 가운데 의료진 자리, 양쪽 벽을 따라 침대 여덟, 북쪽에 소생실과 영상검사실 문.
//   병상 사이 간격은 침대 가장자리에서 1.5 m 넘게 둔다(응급의료기관 감염 예방 기준의 거리). 커튼으로 나눈다.
// 좌표: 가운데가 원점, 바닥 y = 0, +z가 출입구. 그리기 다섯 번: 몸체, 등과 화면, 바닥, 천장, 글자판.
const { sin, cos, abs, min, max, PI, sign } = Math;
export const W = 13.2, D = 16, H = 2.8, BED_Y = .68, SCREEN_Z = 3.5;
/** 침대: x, z 가운데, head 머리 쪽 벽(-1 서쪽, 1 동쪽) */
export const BEDS = [-1, 1].flatMap(s => [1.55, -1.05, -3.65, -6.25].map(z => ({ x: s * 5.35, z, head: s })));
export const DOOR = [0, D / 2 - .7], DESK = { x: 3.95, z: 5.05 }, TRIAGE = { x: -4.1, z: 5.2 }, HUB = { x: 0, z: -2.6, w: 2.7, d: 3.9 };
export const SEATS = [-1.95, -1.35, -.75].map(x => [x, 4.1, 0]).concat([-1.95, -1.35, -.75].map(x => [x, 5.4, 0]));
/** 지나갈 수 없는 자리 [x0, z0, x1, z1] */
export const SOLID = [
  ...BEDS.map(b => [b.x - 1.08, b.z - .5, b.x + 1.08, b.z + .5]), ...BEDS.map(b => b.head > 0 ? [5.95, b.z + .62, W / 2, b.z + 1.1] : [-W / 2, b.z + .62, -5.95, b.z + 1.1]),
  [HUB.x - HUB.w / 2, HUB.z - HUB.d / 2, HUB.x + HUB.w / 2, HUB.z + HUB.d / 2],
  [DESK.x - 1.55, DESK.z - .36, DESK.x + 1.55, DESK.z + .36], [TRIAGE.x - .85, TRIAGE.z - .4, TRIAGE.x + .85, TRIAGE.z + .4],
  [-W / 2, SCREEN_Z - .08, -2.35, SCREEN_Z + .08], [2.35, SCREEN_Z - .08, W / 2, SCREEN_Z + .08],
  [-2.3, 3.75, -.42, 4.35], [-2.3, 5.05, -.42, 5.65], [-W / 2, 7.1, -5.6, D / 2], [5.85, 6.6, W / 2, D / 2],
];

export function kit(THREE) {
  const P = [], N = [], C = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color(), e = new THREE.Euler();
  const add = (g, hex, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const q = g.index ? g.toNonIndexed() : g; m.makeRotationFromEuler(e.set(rx, ry, rz)).setPosition(x, y, z); nm.getNormalMatrix(m); col.set(hex);
    const p = q.attributes.position, n = q.attributes.normal;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b); }
    g.dispose(); if (q !== g) q.dispose();
  };
  return {
    add,
    box: (hex, x, y, z, w, h, d, o = {}) => add(new THREE.BoxGeometry(w, h, d), hex, x, y, z, o.rx, o.ry, o.rz),
    // 모서리를 둥글린 상자: 모서리 안쪽 상자에서 r만큼 부풀린다
    soft(hex, x, y, z, w, h, d, r = .03, o = {}) {
      r = min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001); const n = 3, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, q = g.attributes.normal, a = [w / 2 - r, h / 2 - r, d / 2 - r], cut = 1 / 6;
      for (let i = 0; i < p.count; i++) {
        const c = [p.getX(i), p.getY(i), p.getZ(i)], k = c.map(t => abs(t) > .4 ? sign(t) : 0), l = Math.hypot(...k) || 1;
        const s = c.map((t, j) => (abs(t) > .4 ? sign(t) * a[j] : t / cut * a[j])); p.setXYZ(i, ...s.map((t, j) => t + k[j] / l * r)); q.setXYZ(i, ...k.map(t => t / l));
      }
      if (o.lift) for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + o.lift(p.getX(i), p.getZ(i), p.getY(i)));
      add(g, hex, x, y, z, o.rx, o.ry, o.rz);
    },
    tube(hex, a, b, r, seg = 8, r2 = r) { const d = [0, 1, 2].map(k => b[k] - a[k]), l = Math.hypot(...d); add(new THREE.CylinderGeometry(r2, r, l, seg), hex, ...[0, 1, 2].map(k => (a[k] + b[k]) / 2), Math.atan2(d[2], d[1]), 0, -Math.asin(max(-1, min(1, d[0] / l)))); },
    // 주름진 커튼: (x0, z0)에서 (x1, z1)까지
    curtain(hex, x0, z0, x1, z1, y0, y1, folds) {
      const n = folds * 6, l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, p = [], at = i => { const t = i / n * l, w = sin(i / 6 * PI * 2) * .035 + sin(i * .37) * .012; return [x0 + ux * t - uz * w, z0 + uz * t + ux * w]; };
      for (let i = 0; i < n; i++) { const [a, b] = at(i), [c, d] = at(i + 1); for (const f of [1, -1]) { const t = [[a, y0, b], [c, y0, d], [c, y1, d], [a, y0, b], [c, y1, d], [a, y1, b]]; p.push(...(f > 0 ? t : [t[0], t[2], t[1], t[3], t[5], t[4]])); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.computeVertexNormals(); add(g, hex, 0, 0, 0);
    },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; },
  };
}

const WALL = '#f6f6f1', TEAL = '#4f8f8b', STEEL = '#b4bcc0', DARK = '#2a3136', WHITE = '#f4f5f2', OAK = '#c9ad87', CLOTH = '#bfdcd6';

function bed(b, q, full) {
  const { x, z, head: s } = q, X = t => x + s * t; // t: 침대 길이 방향, +가 머리 쪽
  b.soft(STEEL, x, .40, z, 1.96, .09, .80, .03); b.box(DARK, x, .30, z, 1.2, .12, .46);
  for (const a of [-.78, .78]) for (const c of [-.32, .32]) { b.tube(STEEL, [X(a), .10, z + c], [X(a), .36, z + c], .022); b.add(new globalKit.CylinderGeometry(.07, .07, .035, 14), DARK, X(a), .07, z + c, PI / 2); }
  b.soft('#dfe6e6', x, .53, z, 1.94, .15, .82, .05); b.soft(WHITE, x, .595, z, 1.96, .06, .84, .025);
  b.soft('#fbfbf8', X(.70), .665, z, .36, .10, .58, .045);
  // 이불: 비었으면 접어 두고, 누운 사람이 있으면 몸을 따라 불룩하다
  if (full) b.soft('#8fb9b4', X(-.34), .74, z, 1.22, .17, .88, .06, { lift: (u, w, y) => y > 0 ? .06 * cos(min(1, abs(w) / .3) * PI / 2) - .05 * max(0, abs(w) - .28) : 0 });
  else { b.soft('#8fb9b4', X(-.78), .665, z, .34, .08, .74, .035); b.soft('#9dc4bf', X(-.76), .725, z, .30, .05, .70, .022); }
  b.soft('#d9dfdf', X(.99), .72, z, .05, .52, .82, .02); b.soft('#d9dfdf', X(-1.0), .62, z, .05, .36, .82, .02); b.soft(TEAL, X(1.0), .84, z, .056, .14, .52, .02);
  for (const c of [-.44, .44]) { const o = c > 0 && full ? 0 : 1; for (const h of [.80, .90]) b.tube('#cfd6d8', [X(.02), h - (o ? .22 : 0), z + c], [X(.72), h - (o ? .22 : 0), z + c], .014, 7); for (const a of [.02, .37, .72]) b.tube('#cfd6d8', [X(a), .44, z + c], [X(a), .90 - (o ? .22 : 0), z + c], .011, 6); }
}
let globalKit = null;

/** full: 누운 사람이 있는 침대 번호들. mine: 플레이어의 침대(이불을 걷고 커튼을 열어 둔다). name: 병원 이름, rank: '권역응급의료센터' 같은 등급. shot(k): 시험용 */
export function buildEr(THREE, { full = [], mine = -1, name = '', rank = '응급의료센터', layer = null, D: doc = document } = {}) {
  globalKit = THREE; const b = kit(THREE), g = kit(THREE), group = new THREE.Group(), hw = W / 2, hd = D / 2, own = [];
  // ---- 벽: 위는 밝은 색, 아래 1.1 m는 청록 띠, 침대 카트가 닿는 높이에 완충 손잡이 ----
  const wall = (x0, z0, x1, z1, y0 = 0, y1 = H, t = .12) => {
    const l = Math.hypot(x1 - x0, z1 - z0), along = abs(x1 - x0) > abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, put = (c, y, h, e = 0) => b.box(c, cx, y, cz, along ? l : t + e, h, along ? t + e : l);
    if (y0 > 1.1) return put(WALL, (y0 + y1) / 2, y1 - y0); put(WALL, (1.1 + y1) / 2, y1 - 1.1); put('#cfdfdc', .55, 1.1, .004); put(TEAL, 1.11, .035, .012); put('#6f7b7f', .06, .12, .02);
    put('#d9c7a6', .86, .11, .07);
  };
  wall(-hw - .06, -hd, -hw - .06, hd); wall(hw + .06, -hd, hw + .06, hd);
  wall(-hw, -hd - .06, -4.05, -hd - .06); wall(-2.05, -hd - .06, 2.05, -hd - .06); wall(4.05, -hd - .06, hw, -hd - .06); wall(-4.05, -hd - .06, -2.05, -hd - .06, 2.2); wall(2.05, -hd - .06, 4.05, -hd - .06, 2.2);
  wall(-hw, hd + .06, -1.7, hd + .06); wall(1.7, hd + .06, hw, hd + .06); wall(-1.7, hd + .06, 1.7, hd + .06, 2.35);
  // 대기실과 진료 구역 사이: 허리 위는 유리
  for (const s of [-1, 1]) {
    const x0 = s * 2.35, x1 = s * hw, cx = (x0 + x1) / 2, l = abs(x1 - x0);
    b.box('#cfdfdc', cx, .5, SCREEN_Z, l, 1.0, .12); b.box(TEAL, cx, 1.02, SCREEN_Z, l, .05, .16); b.box(WALL, cx, (2.35 + H) / 2, SCREEN_Z, l, H - 2.35, .12);
    for (let i = 0; i <= 3; i++) b.box('#8d979b', x0 + (x1 - x0) * i / 3, 1.7, SCREEN_Z, .05, 1.34, .08); b.box('#8d979b', s * 2.35, 1.4, SCREEN_Z, .1, H, .16);
  }
  b.box(WALL, 0, (2.35 + H) / 2, SCREEN_Z, 4.7, H - 2.35, .12);
  // ---- 문: 북쪽 두 짝 문 둘, 남쪽 자동문 ----
  for (const x of [-3.05, 3.05]) for (const s of [-1, 1]) { b.box('#b9ced0', x + s * .50, 1.08, -hd - .02, .97, 2.16, .06); b.box('#dfe9ea', x + s * .50, 1.5, -hd + .012, .24, .62, .01); b.box(STEEL, x + s * .50, .62, -hd + .014, .93, .24, .01); b.tube(STEEL, [x + s * .12, .95, -hd + .05], [x + s * .12, 1.35, -hd + .05], .014); }
  for (const x of [-3.05, 3.05]) { b.box('#8d979b', x, 2.18, -hd, 2.1, .06, .12); for (const s of [-1, 1]) b.box('#8d979b', x + s * 1.02, 1.09, -hd, .06, 2.18, .12); }
  for (const x of [-1.66, -.02, .02, 1.66]) b.box('#8d979b', x, 1.17, hd + .02, .06, 2.34, .07); b.box('#8d979b', 0, 2.32, hd + .02, 3.4, .10, .10); b.box('#8d979b', 0, .05, hd + .02, 3.3, .10, .06); b.box(DARK, 0, 2.44, hd - .03, .30, .08, .08);
  g.box('#c9dbe6', -.84, 1.2, hd + .05, 1.58, 2.2, .01); g.box('#c9dbe6', .84, 1.2, hd + .05, 1.58, 2.2, .01); // 바깥빛이 드는 유리
  for (const s of [-1, 1]) b.box('#4f8f8b', s * .84, 1.35, hd + .03, 1.58, .07, .01);
  // ---- 침대마다: 침대, 벽 의료가스 판과 등, 감시 장치, 수액대, 커튼 ----
  BEDS.forEach((q, i) => {
    const s = q.head, x = s * hw, on = full.includes(i) || i === mine; bed(b, q, full.includes(i));
    b.soft('#e6eaea', x - s * .05, 1.42, q.z, .10, .26, 1.7, .02); g.box('#fff6e2', x - s * .06, 1.575, q.z, .07, .02, 1.5);
    [['#3f9a5b', -.55], ['#e9e9e4', -.40], ['#d8b43a', -.25]].forEach(([c, u]) => { b.tube('#c8cfd1', [x - s * .10, 1.40, q.z + u], [x - s * .135, 1.40, q.z + u], .032, 12); b.tube(c, [x - s * .135, 1.40, q.z + u], [x - s * .15, 1.40, q.z + u], .024, 12); });
    for (const u of [.10, .22, .34]) b.box(WHITE, x - s * .105, 1.38, q.z + u, .012, .075, .085);
    b.tube('#cfe0e6', [x - s * .17, 1.36, q.z - .55], [x - s * .17, 1.20, q.z - .55], .028, 10); // 산소 유량계
    // 감시 장치: 벽 팔에 달린 화면. 초록 심전도, 하늘색 산소, 흰 숫자
    b.tube(STEEL, [x - s * .06, 1.72, q.z + .62], [x - s * .34, 1.72, q.z + .62], .02); b.soft('#dfe3e2', x - s * .40, 1.76, q.z + .62, .09, .30, .40, .018); b.box('#0b1216', x - s * .447, 1.77, q.z + .62, .004, .24, .34);
    const sx = x - s * .450; if (on) {
      const trace = (hex, y, f) => { let a = null; for (let k = 0; k <= 26; k++) { const u = -.155 + k * .0085, p = [y + f(k), q.z + .62 + u]; if (a) { const l = Math.hypot(p[0] - a[0], p[1] - a[1]); g.box(hex, sx, (p[0] + a[0]) / 2, (p[1] + a[1]) / 2, .002, .004, l + .003, { rx: -Math.atan2(p[0] - a[0], p[1] - a[1]) }); } a = p; } };
      trace('#46e07a', 1.835, k => [0, 0, .004, 0, 0, -.006, .042, -.014, 0, .003, .009, .004, 0][k % 13]); trace('#4fc6ea', 1.765, k => .012 * abs(sin(k * .36))); trace('#e9d95a', 1.70, k => .008 * sin(k * .3));
      for (const [y, c] of [[1.835, '#46e07a'], [1.768, '#4fc6ea'], [1.70, '#f2f2f2']]) for (const u of [.095, .13]) for (const p of [[0, .024, .018, .004], [0, 0, .018, .004], [.009, .012, .004, .024], [-.009, .012, .004, .024]]) g.box(c, sx, y - .012 + p[1], q.z + .62 + u + p[0], .002, p[3], p[2]);
    }
    const ix = x - s * .42, iz = q.z - .72; // 수액대
    for (let k = 0; k < 5; k++) { const a = k * PI * .4; b.tube(STEEL, [ix, .10, iz], [ix + cos(a) * .24, .05, iz + sin(a) * .24], .013, 6); }
    b.tube(STEEL, [ix, .08, iz], [ix, 1.98, iz], .012); b.tube(STEEL, [ix, 1.97, iz - .13], [ix, 1.97, iz + .13], .007, 6);
    if (on) { b.soft('#e4edf0', ix, 1.80, iz + .12, .035, .22, .12, .015); b.tube('#dfe8ea', [ix, 1.69, iz + .12], [x - s * 1.0, .86, q.z - .30], .004, 5); b.soft('#d6dcdd', ix, 1.18, iz + .02, .12, .20, .11, .02); g.box('#7fd0e8', ix - s * .061, 1.22, iz + .02, .002, .05, .07); }
    b.soft('#dfe5e4', x - s * .30, .40, q.z + .86, .46, .74, .42, .02); for (const y of [.22, .42, .62]) b.box('#9aa7aa', x - s * .535, y, q.z + .86, .012, .02, .20); b.box('#c9ad87', x - s * .30, .78, q.z + .86, .48, .02, .44);
    b.tube('#e06a4a', [x - s * .28, .79, q.z + .94], [x - s * .28, .90, q.z + .94], .035, 12); b.soft(WHITE, x - s * .32, .83, q.z + .78, .16, .08, .12, .015);
    // 커튼과 ㄱ자 레일: 옆은 치고 발 쪽은 걷어 둔다
    const cz = q.z + 1.30, xf = s * 3.75; b.tube('#dfe3e3', [x, 2.42, cz], [xf, 2.42, cz], .014); b.tube('#dfe3e3', [xf, 2.42, cz], [xf, 2.42, cz - 2.6], .014);
    for (const u of [.2, .5, .8]) b.tube('#dfe3e3', [x + (xf - x) * u, 2.42, cz], [x + (xf - x) * u, H, cz], .006, 5);
    if (i % 4) i === mine || i === mine + 1 ? b.curtain(CLOTH, x - s * .1, cz, x - s * .7, cz, .32, 2.40, 8) : b.curtain(CLOTH, x - s * .1, cz, xf + s * .75, cz, .32, 2.40, 11); if (i !== mine && i !== mine + 1) b.curtain(CLOTH, xf, cz - .05, xf, cz - .50, .32, 2.40, 6);
  });
  // ---- 의료진 자리: 네모난 카운터, 안쪽 책상과 화면 ----
  { const { x, z, w, d } = HUB, top = '#f1efe9';
    for (const [cx, cz, cw, cd] of [[x, z + d / 2 - .22, w, .44], [x, z - d / 2 + .22, w, .44], [x - w / 2 + .2, z, .40, d - .8], [x + w / 2 - .2, z, .40, d - .8]]) { b.box('#dfe8e6', cx, .50, cz, cw - .06, 1.0, cd - .06); b.box(TEAL, cx, .12, cz, cw - .05, .10, cd - .05); b.soft(top, cx, 1.03, cz, cw + .04, .06, cd + .04, .02); }
    for (const s of [-1, 1]) { b.box(OAK, x, .74, z + s * 1.22, w - .9, .04, .62); for (const u of [-.55, .35]) { b.soft(DARK, x + u, 1.02, z + s * 1.32, .52, .32, .035, .012); b.box(DARK, x + u, .82, z + s * 1.34, .05, .16, .05); b.box(DARK, x + u, .77, z + s * 1.32, .20, .015, .16); g.box('#a9d6ea', x + u, 1.025, z + s * 1.30, .48, .27, .003); g.box('#f7fbfc', x + u - .10, 1.05, z + s * 1.297, .24, .18, .003); g.box('#3b7f9b', x + u + .13, 1.06, z + s * 1.297, .14, .16, .003); b.box('#33393d', x + u, .768, z + s * 1.10, .40, .016, .13); } }
    for (const [u, c] of [[-1.0, '#d9534a'], [-.86, '#3f7fb0'], [-.72, '#e0b13c'], [-.58, '#4c9a6a']]) b.box(c, x + u, 1.19, z + d / 2 - .20, .055, .27, .22);
    b.tube('#eef2f2', [x + .95, 1.06, z + d / 2 - .2], [x + .95, 1.22, z + d / 2 - .2], .035, 12); b.box('#eef2f2', x + .95, 1.245, z + d / 2 - .2, .02, .05, .09); // 손 소독제
    b.box('#cfd6d6', x, 2.45, z + 1.5, 2.3, .55, .06); b.box('#cfd6d6', x, 2.45, z - 1.5, 2.3, .55, .06); }
  // ---- 접수 수납 창구, 환자분류소 ----
  { const { x, z } = DESK; b.box('#e7ecea', x, .52, z, 3.0, 1.04, .56); b.box(TEAL, x, .92, z - .285, 3.0, .06, .012); b.box(TEAL, x, .12, z - .285, 3.0, .10, .012); b.soft(OAK, x, 1.06, z, 3.1, .05, .70, .015);
    for (const u of [-.75, .75]) { b.soft(DARK, x + u, 1.32, z + .12, .46, .30, .03, .01); b.box(DARK, x + u, 1.14, z + .14, .05, .14, .05); g.box('#a9d6ea', x + u, 1.325, z + .137, .42, .25, .003); b.box('#33393d', x + u, 1.09, z + .28, .36, .015, .12); b.soft('#3a4247', x + u - .42, 1.13, z - .18, .09, .09, .15, .02); g.box('#8fd3b4', x + u - .42, 1.18, z - .20, .06, .004, .05); }
    for (const u of [-1.5, 0, 1.5]) b.box('#8d979b', x + u, 1.42, z - .12, .03, .68, .03); b.box('#8d979b', x, 1.77, z - .12, 3.03, .03, .03); }
  { const { x, z } = TRIAGE; b.soft(OAK, x, .74, z, 1.6, .04, .74, .015); for (const u of [-.72, .72]) b.box('#dfe5e4', x + u, .36, z, .05, .72, .66); b.soft(DARK, x - .35, 1.02, z, .035, .32, .50, .012); b.box(DARK, x - .33, .84, z, .05, .16, .05); g.box('#a9d6ea', x - .33, 1.025, z, .003, .27, .46);
    b.soft('#eef1f0', x + .30, .84, z + .1, .24, .17, .20, .03); g.box('#7fe0a0', x + .30, .87, z + .202, .15, .06, .002); // 혈압계
    b.tube('#33393d', [x + 1.25, .06, z], [x + 1.25, .44, z], .03); b.add(new THREE.CylinderGeometry(.20, .20, .07, 18), '#4f8f8b', x + 1.25, .47, z); b.add(new THREE.CylinderGeometry(.24, .24, .03, 18), '#33393d', x + 1.25, .045, z); }
  // ---- 기다리는 의자, 휠체어, 정수기, 심장충격기, 소화기, 화분 ----
  for (const dz of [0, 1.3]) { const x0 = -1.35, z0 = 4.02 + dz; b.tube(STEEL, [x0 - .92, .36, z0], [x0 + .92, .36, z0], .025); for (const u of [-.75, .75]) { b.tube(STEEL, [x0 + u, .02, z0 - .16], [x0 + u, .36, z0], .018); b.tube(STEEL, [x0 + u, .02, z0 + .22], [x0 + u, .36, z0], .018); } for (const u of [-.6, 0, .6]) { b.soft('#5f8fa0', x0 + u, .43, z0 + .06, .52, .06, .46, .025); b.soft('#5f8fa0', x0 + u, .70, z0 - .18, .52, .44, .05, .022, { rx: -.14 }); } }
  { const x = -5.95, z = 6.35; for (const s of [-1, 1]) { b.add(new THREE.TorusGeometry(.29, .018, 6, 24), DARK, x + s * .27, .30, z, 0, PI / 2); b.add(new THREE.TorusGeometry(.25, .008, 5, 20), STEEL, x + s * .30, .30, z, 0, PI / 2); for (let k = 0; k < 6; k++) { const a = k * PI / 6; b.tube(STEEL, [x + s * .27, .30 + cos(a) * .28, z + sin(a) * .28], [x + s * .27, .30 - cos(a) * .28, z - sin(a) * .28], .003, 4); } b.tube(DARK, [x + s * .22, .08, z - .42], [x + s * .22, .08, z - .38], .07, 10); b.tube(STEEL, [x + s * .23, .50, z - .25], [x + s * .23, .92, z + .26], .012); b.soft(DARK, x + s * .25, .70, z, .06, .04, .32, .015); }
    b.soft('#2f5b8c', x, .50, z, .42, .05, .42, .02); b.soft('#2f5b8c', x, .74, z + .24, .42, .44, .04, .018, { rx: .1 }); }
  b.soft('#eef1f0', -6.1, .62, 7.55, .36, 1.24, .38, .03); b.box(DARK, -6.1, .98, 7.355, .24, .20, .012); b.tube('#3f7fb0', [-6.16, .98, 7.35], [-6.16, .93, 7.33], .014); b.tube('#c9493a', [-6.04, .98, 7.35], [-6.04, .93, 7.33], .014);
  b.soft('#f0e9e2', hw - .10, 1.35, 6.0, .20, .46, .40, .02); b.box('#d2332a', hw - .205, 1.40, 6.0, .012, .22, .24); g.box('#ffffff', hw - .213, 1.42, 6.0, .004, .10, .03); g.box('#ffffff', hw - .213, 1.42, 6.0, .004, .03, .10);
  b.tube('#c22b22', [hw - .16, .10, 5.55], [hw - .16, .50, 5.55], .075, 14); b.tube(DARK, [hw - .16, .50, 5.55], [hw - .16, .60, 5.55], .03, 8);
  b.tube('#d9d4c9', [6.15, 0, 7.3], [6.15, .42, 7.3], .19, 16, .24); for (let k = 0; k < 16; k++) { const a = k * 2.4, r = .12 + (k % 4) * .06, y = .75 + (k % 5) * .17; b.tube('#5b6b42', [6.15, .4, 7.3], [6.15 + cos(a) * r * .8, y, 7.3 + sin(a) * r * .8], .006, 4); b.soft(k % 2 ? '#4d7d45' : '#5f9152', 6.15 + cos(a) * r, y + .04, 7.3 + sin(a) * r, .13, .02, .24, .01, { ry: PI / 2 - a, rx: .5 }); }
  // 처치 카트 둘
  for (const [x, z] of [[-2.35, -6.9], [2.35, -.9]]) { b.soft('#c9493a', x, .56, z, .56, .78, .46, .02); for (const y of [.30, .48, .66, .84]) { b.box('#a93a2e', x, y - .09, z + .232, .52, .008, .006); b.box(WHITE, x, y, z + .24, .16, .02, .014); } b.soft('#e6eaea', x, .97, z, .60, .04, .50, .015); b.soft('#eef1f0', x - .12, 1.09, z, .26, .20, .24, .02); g.box('#7fe0a0', x - .12, 1.11, z + .122, .18, .10, .002); for (const u of [-.22, .22]) for (const w of [-.17, .17]) b.add(new THREE.CylinderGeometry(.05, .05, .03, 12), DARK, x + u, .06, z + w, 0, 0, PI / 2); }
  // ---- 재질과 메시 ----
  const put = (geo, mat, nm) => { const m = new THREE.Mesh(geo, mat); m.name = nm; if (layer != null) m.layers.set(layer); group.add(m); own.push(geo, mat); return m; };
  const body = put(b.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .02 }), 'er-body'); body.receiveShadow = body.castShadow = true;
  put(g.done(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 'er-glow');
  const canvas = (w, h, draw) => { const c = doc.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; own.push(t); return t; };
  const flat = (w, d) => { const p = new THREE.PlaneGeometry(w, d); p.rotateX(-PI / 2); return p; };
  // 바닥: 비닐 장판에 침대와 가구 밑 그늘, 등 아래 밝은 자리, 소생실로 가는 빨간 선
  const S = 64, floor = canvas(W * S | 0, D * S | 0, (x, w, h) => {
    const X = u => (u + hw) * w / W, Z = u => (u + hd) * h / D; x.fillStyle = '#d3d6d1'; x.fillRect(0, 0, w, h);
    let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < .5 ? '#ffffff2e' : '#5f6b6b24'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
    x.strokeStyle = '#8b959544'; x.lineWidth = 1; for (let u = -hw + 2; u < hw; u += 2) { x.beginPath(); x.moveTo(X(u), 0); x.lineTo(X(u), h); x.stroke(); }
    x.strokeStyle = '#c4473c'; x.lineWidth = .10 * S; x.beginPath(); x.moveTo(X(.55), Z(hd)); x.lineTo(X(.55), Z(.7)); x.lineTo(X(-2.0), Z(.7)); x.lineTo(X(-2.0), Z(-6.1)); x.lineTo(X(-3.05), Z(-hd)); x.stroke();
    x.strokeStyle = '#3f7fb0'; x.beginPath(); x.moveTo(X(.78), Z(hd)); x.lineTo(X(.78), Z(.9)); x.lineTo(X(1.85), Z(.9)); x.lineTo(X(1.85), Z(-6.1)); x.lineTo(X(3.05), Z(-hd)); x.stroke();
    x.filter = 'blur(9px)'; x.fillStyle = '#1b262a70'; for (const [a, c, d, e] of SOLID) x.fillRect(X(a), Z(c), (d - a) * S, (e - c) * S); x.strokeStyle = '#1b262a60'; x.lineWidth = 16; x.strokeRect(0, 0, w, h); x.filter = 'none';
  });
  const fm = put(flat(W, D), new THREE.MeshStandardMaterial({ map: floor, roughness: .34 }), 'er-floor'); fm.receiveShadow = true;
  // 천장: 600 각 텍스와 매입등
  const lamps = []; for (const x of [-4.2, -1.5, 1.5, 4.2]) for (const z of [6.3, 2.1, -.9, -3.9, -6.6]) lamps.push([x, z]);
  const ceil = canvas(W * 48 | 0, D * 48 | 0, (x, w, h) => { const s = w / W; x.fillStyle = '#d9dbd6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a9afad'; x.lineWidth = 1.4; for (let u = 0; u < W; u += .6) { x.beginPath(); x.moveTo(u * s, 0); x.lineTo(u * s, h); x.stroke(); } for (let u = 0; u < D; u += .6) { x.beginPath(); x.moveTo(0, u * s); x.lineTo(w, u * s); x.stroke(); }
    for (const [a, c] of lamps) { const px = (a + hw) * s, pz = (c + hd) * s; const q = x.createRadialGradient(px, pz, 4, px, pz, 70); q.addColorStop(0, '#ffffffc0'); q.addColorStop(1, '#ffffff00'); x.fillStyle = q; x.fillRect(px - 70, pz - 70, 140, 140); x.fillStyle = '#ffffff'; x.fillRect(px - .6 * s, pz - .15 * s, 1.2 * s, .30 * s); x.strokeStyle = '#9ba3a3'; x.strokeRect(px - .6 * s, pz - .15 * s, 1.2 * s, .30 * s); } });
  { const p = new THREE.PlaneGeometry(W, D); p.rotateX(PI / 2); { const u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); } const m = put(p, new THREE.MeshBasicMaterial({ map: ceil, toneMapped: false }), 'er-ceiling'); m.position.y = H; }
  // 글자판: 한 장에 모두 그리고 판마다 그 자리를 비춘다
  const F = 'Pretendard Variable, Pretendard, sans-serif', signs = [];
  const text = canvas(1024, 768, (x, w, h) => {
    x.fillStyle = '#12313a'; x.fillRect(0, 0, w, h); x.textBaseline = 'middle';
    const fit = (s, px, wide) => { do x.font = `700 ${px}px ${F}`; while (x.measureText(s).width > wide && (px -= 2) > 12); };
    const row = (i, col, bg, s, en, fg = '#fff') => { const px = col * 512, py = i * 128; x.fillStyle = bg; x.fillRect(px, py, 512, 128); x.fillStyle = fg; x.textAlign = 'center'; fit(s, 58, 470); x.fillText(s, px + 256, py + 50); x.font = `600 24px ${F}`; x.fillText(en, px + 256, py + 100); };
    x.fillStyle = '#c22b22'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#fff'; x.textAlign = 'center'; const t = [name, rank].filter(Boolean).join(' '); fit(t, 64, 960); x.fillText(t, 512, 66);
    row(1, 0, '#c22b22', '소생실', 'Resuscitation'); row(1, 1, '#2f6f9b', '영상검사실', 'Imaging'); row(2, 0, '#2f6b68', '접수 수납', 'Registration, Cashier'); row(2, 1, '#a8602a', '환자분류소', 'Triage'); row(3, 0, '#2f6b68', '의료진 구역', 'Staff'); row(3, 1, '#2d3b43', '나가는 곳', 'Exit');
    x.fillStyle = '#f7f7f3'; x.fillRect(0, 512, 1024, 256); x.fillStyle = '#25343b'; x.textAlign = 'left'; x.font = `700 38px ${F}`; x.fillText('응급실은 중증도 순서로 진료합니다', 30, 548);
    ['1 소생', '2 긴급', '3 응급', '4 준응급', '5 비응급'].forEach((s, i) => { x.fillStyle = ['#2f63b5', '#c5352b', '#e0b13c', '#4c9a5a', '#f0f0ec'][i]; x.fillRect(30 + i * 194, 586, 180, 74); x.strokeStyle = '#7d8a8f'; x.strokeRect(30 + i * 194, 586, 180, 74); x.fillStyle = i === 2 || i === 4 ? '#25343b' : '#fff'; x.textAlign = 'center'; x.font = `700 34px ${F}`; x.fillText(s, 120 + i * 194, 624); });
    x.textAlign = 'left'; x.fillStyle = '#46555c'; x.font = `500 27px ${F}`; x.fillText('한국형 응급환자 분류도구(KTAS). 위급한 환자가 먼저 진료를 받습니다.', 30, 712);
  });
  const P = [], U = [], sign = (cx, cy, cz, w, h, ry, [u0, v0, u1, v1]) => { const s = sin(ry), c = cos(ry), at = (a, q) => [cx + c * a * w / 2, cy + q * h / 2, cz - s * a * w / 2]; for (const [a, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(...at(a, q)); U.push(a < 0 ? u0 : u1, 1 - (q < 0 ? v1 : v0)); } signs.push([cx, cz]); };
  const R = (i, col) => [col / 2, i / 6, (col + 1) / 2, (i + 1) / 6];
  sign(0, 2.575, SCREEN_Z + .065, 3.6, .45, 0, [0, 0, 1, 1 / 6]); sign(-3.05, 2.45, -hd + .012, 1.5, .375, 0, R(1, 0)); sign(3.05, 2.45, -hd + .012, 1.5, .375, 0, R(1, 1));
  sign(DESK.x, 2.02, DESK.z - .15, 1.5, .375, PI, R(2, 0)); sign(-4.4, 2.575, SCREEN_Z + .065, 1.4, .35, 0, R(2, 1)); sign(0, 2.45, HUB.z + 1.535, 1.9, .475, 0, R(3, 0)); sign(0, 2.45, HUB.z - 1.535, 1.9, .475, PI, R(3, 0)); sign(0, 2.575, hd - .005, 1.2, .30, PI, R(3, 1)); sign(0, 2.575, SCREEN_Z - .065, 1.2, .30, PI, R(3, 1));
  sign(-hw + .008, 1.75, 5.3, 1.8, .45, PI / 2, [0, 4 / 6, 1, 1]);
  { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.computeVertexNormals(); put(q, new THREE.MeshBasicMaterial({ map: text, toneMapped: false }), 'er-signs'); }
  return { group, W, D, H, lamps, solid: SOLID, door: DOOR, triangles: () => group.children.reduce((a, m) => a + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, 0), dispose() { group.removeFromParent(); for (const o of own) o.dispose(); } };
}
