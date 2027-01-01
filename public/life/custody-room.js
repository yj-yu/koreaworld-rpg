// 경찰서 유치장 (번들 밖 모듈, traffic-ext/custody.js가 부른다): 순찰차에서 내린 플레이어가 머물다 풀려나는 방.
// 뒤쪽에 창살 친 방 셋, 가운데 방이 플레이어 방이고, 앞쪽에 감시대와 소지품 보관함, 나가는 문이 있다.
// 방 셋을 한 감시대에서 보는 배치, 온돌 바닥, 개어 둔 이불, 낮은 칸막이 변기는 국내 유치장의 일반적인 모습을 따른 추정이다.
// 특정 경찰서의 평면이 아니고, 표장이나 실제 문구를 옮기지 않았다. 기다리는 시간은 실제(길면 48시간)보다 훨씬 짧다: 게임적 단순화.
//
//   const room = custodyRoom(THREE);   -> life/stay-room.js openStay({ room }) 의 room. room.swing(0 ~ 1): 플레이어 방의 문
//   SPOT: 방 안의 자리들 [x, z, yaw]
import { builder } from '../traffic-ext/ambulance-kit.js';
const { PI } = Math;
export const W = 9.6, D = 8, H = 2.8;
const BAR = -.9, DOOR = [.35, 1.25];                        // 창살 줄의 z, 플레이어 방 문의 x 범위
const DESK = [-3.1, 1.3, -.5, 2.0], LOCK = [-3.4, 3.62, -.4, 4], EXIT = 3.1;
export const SPOT = { cell: [-.2, -2.3, 0], bars: [.0, -1.35, 0], outside: [.8, .1, 0], opener: [-.05, -.42, PI], officer: [-1.8, 2.5, PI], desk: [-1.8, .85, 0], exit: [EXIT, 3.35, 0], escort: [1.6, .55, PI] };

function text(THREE, rows, w, h, bg, ink) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.textBaseline = 'middle';
  for (const [s, px, y, left] of rows) { x.font = `600 ${px}px "Pretendard Variable",Pretendard,sans-serif`; x.textAlign = left == null ? 'center' : 'left'; x.fillText(s, left ?? w / 2, y); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function custodyRoom(THREE) {
  const group = new THREE.Group(), own = [], b = builder(THREE), lamp = builder(THREE), wall = 0xe6e5de, low = 0x9fb0b4, wood = 0xb98f5e, x0 = -W / 2, z0 = -D / 2;
  // 바깥벽: 아래는 물청소하는 짙은 색 띠
  const shell = (x, z, w, d) => { b.box(low, x, .6, z, w, 1.2, d); b.box(wall, x, (H + 1.2) / 2, z, w, H - 1.2, d); };
  shell(0, z0 - .05, W + .2, .1); shell(x0 - .05, 0, .1, D); shell(-x0 + .05, 0, .1, D);
  shell((x0 + EXIT - .5) / 2, -z0 + .05, EXIT - .5 - x0, .1); shell((EXIT + .5 - x0) / 2, -z0 + .05, -x0 - EXIT - .5, .1); b.box(wall, EXIT, (H + 2.1) / 2, -z0 + .05, 1, H - 2.1, .1);
  b.box(0x8d9497, 0, -.05, (BAR - z0) / 2, W, .1, -z0 - BAR); b.box(0xf0efe9, 0, H + .05, 0, W, .1, D);
  for (let i = 1; i < 12; i++) b.box(0x82898c, x0 + i * .8, .001, (BAR - z0) / 2, .006, .003, -z0 - BAR); for (let i = 0; i < 6; i++) b.box(0x82898c, 0, .001, BAR + .4 + i * .8, W, .003, .006);
  // 방 셋: 마루 바닥, 칸막이 벽, 이불, 변기 칸, 세면대, 물병
  const cw = W / 3;
  for (let k = 0; k < 3; k++) {
    const cx = x0 + cw * (k + .5), m = k === 1 ? 1 : k ? 1 : -1;
    b.box(wood, cx, -.049, (z0 + BAR) / 2, cw, .1, BAR - z0); for (let i = 1; i < 16; i++) b.box(0xa57d4e, x0 + cw * k + i * .2, .0015, (z0 + BAR) / 2, .004, .003, BAR - z0);
    if (k) { b.box(low, x0 + cw * k, .6, (z0 + BAR) / 2, .12, 1.2, BAR - z0); b.box(wall, x0 + cw * k, (H + 1.2) / 2, (z0 + BAR) / 2, .12, H - 1.2, BAR - z0); }
    const tx = cx + m * (cw / 2 - .55), fold = cx - m * (cw / 2 - .55);
    for (const [i, c] of [0x5f7386, 0x71869a, 0x5f7386, 0xe3ded0].entries()) b.box(c, fold, .05 + i * .095, z0 + .42, .82 - (i > 2 ? .3 : 0), .09, .56 - (i > 2 ? .22 : 0));
    b.box(0xc9cec9, tx - m * .5, .5, z0 + .55, .06, 1, 1.1); b.box(0xc9cec9, tx - m * .32, .5, z0 + 1.1, .42, 1, .06);        // 낮은 칸막이
    b.box(0xf4f4f0, tx, .2, z0 + .42, .36, .4, .5); b.box(0xe2e2dc, tx, .41, z0 + .46, .38, .03, .44); b.box(0xf4f4f0, tx, .55, z0 + .12, .38, .34, .17);
    b.box(0xf4f4f0, tx - m * .95, .78, z0 + .17, .42, .13, .32); b.tube(0x9aa3a6, [tx - m * .95, .84, z0 + .04], [tx - m * .95, .95, z0 + .16], .014);
    b.tube(0x9cc9dd, [fold + m * .62, 0, z0 + .3], [fold + m * .62, .2, z0 + .3], .034, 0, 10); b.tube(0xf2f2ee, [fold + m * .62, .2, z0 + .3], [fold + m * .62, .225, z0 + .3], .014);
    b.box(0x2a2f33, cx + .9, H - .09, z0 + .25, .13, .1, .13);                                                                 // 감시 카메라
    lamp.box(0xffffff, cx, H - .012, (z0 + BAR) / 2, 1.1, .024, .3);
  }
  for (const x of [-2.6, .4, 3.1]) lamp.box(0xffffff, x, H - .012, 1.6, 1.2, .024, .3);
  // 창살: 플레이어 방 문 자리만 비운다
  const bars = (q, from, to, hy = 2.2) => { const n = Math.round((to - from) / .115); for (let i = 0; i <= n; i++) { const x = from + (to - from) * i / n; q.tube(0xd4d8d6, [x, .04, 0], [x, hy, 0], .011, 0, 6); } for (const y of [.06, .8, 1.5, hy]) q.box(0xc3c9c8, (from + to) / 2, y, 0, to - from, .05, .035); };
  const front = builder(THREE); bars(front, x0, DOOR[0]); bars(front, DOOR[1], -x0);
  for (const [a, c] of [[-cw / 2 - 1.6, -cw / 2 - .7], [cw / 2 + .55, cw / 2 + 1.45]]) { for (const x of [a, c]) front.box(0xb4bbba, x, 1.1, .012, .05, 2.2, .05); front.box(0x4a5256, c - .08, 1.05, .045, .1, .2, .05); }
  front.box(wall, 0, (H + 2.2) / 2, 0, W, H - 2.2, .1); for (const x of DOOR) front.box(0xb4bbba, x, 1.1, 0, .06, 2.2, .06); for (const x of [-cw / 2, cw / 2]) front.box(wall, x, 1.1, 0, .14, 2.2, .1);
  const leaf = builder(THREE), wide = DOOR[1] - DOOR[0] - .07; bars(leaf, 0, wide, 2.14); leaf.box(0xb4bbba, wide - .02, 1.08, 0, .05, 2.12, .05); leaf.box(0x4a5256, wide - .06, 1.05, .035, .1, .22, .06); leaf.box(0xc3c9c8, wide / 2, 1.0, .03, .34, .03, .03);
  // 감시대: 책상, 모니터 둘, 키보드, 전화, 서류, 의자
  { const [a, c, e, f] = DESK, mx = (a + e) / 2, mz = (c + f) / 2; b.box(0xcfc9bb, mx, .52, c + .03, e - a, 1.04, .05); b.box(0xb89a70, mx, 1.06, c + .12, e - a + .06, .04, .32); b.box(0xd9d5c9, mx, .74, mz, e - a, .04, f - c); for (const x of [a + .02, e - .02]) b.box(0xcfc9bb, x, .5, mz, .05, 1, f - c);
    for (const x of [mx - .85, mx + .75]) { b.box(0x1d2125, x, 1.0, mz - .02, .54, .33, .03); b.box(0x1d2125, x, .8, mz - .04, .05, .12, .05); lamp.box(0x5f8fb0, x, 1.0, mz - .002, .5, .285, .004); for (let i = 0; i < 6; i++) lamp.box(i % 2 ? 0x31526a : 0x7fa9c4, x - .165 + (i % 3) * .165, .93 + (i / 3 | 0) * .14, mz + .001, .155, .13, .003); b.box(0x2a2f33, x, .765, mz + .2, .42, .018, .14); }
    b.box(0x33393d, mx - .1, .785, mz + .05, .17, .05, .2); b.box(0xf6f5ef, mx + .1, .763, mz + .15, .21, .006, .3); b.box(0x2d4a6d, a + .25, .8, mz + .1, .3, .08, .22);
    b.box(0x2c3a4c, mx + .75, .47, f + .5, .48, .07, .46); b.box(0x2c3a4c, mx + .75, .84, f + .72, .46, .52, .06); b.tube(0x30363a, [mx + .75, .05, f + .5], [mx + .75, .44, f + .5], .03); b.box(0x30363a, mx + .75, .04, f + .5, .5, .04, .07); b.box(0x30363a, mx + .75, .04, f + .5, .07, .04, .5); }
  // 소지품 보관함: 번호 없는 작은 문 네 줄
  { const [a, c, e, f] = LOCK, n = 7, w = (e - a) / n; b.box(0x8b979c, (a + e) / 2, .95, (c + f) / 2 + .01, e - a, 1.9, f - c - .02); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { b.box(0xb9c3c6, a + w * (i + .5), .28 + j * .45, c - .005, w - .03, .42, .02); b.box(0x3b4347, a + w * (i + .85), .28 + j * .45, c - .02, .02, .07, .015); } }
  // 나가는 문, 긴 의자, 정수기, 시계
  b.box(0x5d6b73, EXIT, 1.05, -z0 + .03, .98, 2.1, .05); b.box(0x9fb9c6, EXIT, 1.55, -z0 + .002, .5, .55, .01); b.tube(0xc9cfcd, [EXIT - .38, 1, -z0 - .04], [EXIT - .38, 1.25, -z0 - .04], .014);
  b.box(0x3f556b, -x0 - .3, .43, 1.3, .44, .07, 1.9); for (const z of [.5, 2.1]) b.box(0x30363a, -x0 - .3, .2, z, .4, .4, .05);
  b.box(0xf1f2ee, 1.1, .55, -z0 - .18, .32, 1.1, .32); b.box(0x2c3337, 1.1, .82, -z0 - .345, .2, .18, .01); b.tube(0xf6f6f2, [1.75, 2.3, -z0 + .0], [1.75, 2.3, -z0 - .04], .16, 0, 20); b.box(0x22272b, 1.75, 2.34, -z0 - .045, .012, .1, .006); b.box(0x22272b, 1.79, 2.3, -z0 - .045, .08, .012, .006);

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }), steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .35 }), glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); own.push(mat, steel, glow);
  const mesh = (q, m, name) => { const g = q.done(), o = new THREE.Mesh(g, m); o.name = name; own.push(g); group.add(o); return o; };
  mesh(b, mat, 'custody-room'); mesh(lamp, glow, 'custody-light'); mesh(front, steel, 'custody-bars').position.z = BAR;
  const door = mesh(leaf, steel, 'custody-door'); door.position.set(DOOR[0] + .035, 0, BAR);
  // 글자: 문 위의 이름과 권리 안내 판 (3D 표지는 한국어로 둔다)
  const sign = (rows, w, h, bg, ink, x, y, z, sw, ry) => { const t = text(THREE, rows, w, h, bg, ink), m = new THREE.MeshBasicMaterial({ map: t }), g = new THREE.PlaneGeometry(sw, sw * h / w), o = new THREE.Mesh(g, m); own.push(t, m, g); o.position.set(x, y, z); o.rotation.y = ry; group.add(o); };
  sign([['유치장', 74, 66]], 512, 128, '#24405e', '#ffffff', 0, 2.52, BAR + .056, 1.1, 0);
  sign([['유치인 권리 안내', 40, 52], ['변호인을 만날 수 있습니다', 27, 128, 40], ['가족에게 알릴 수 있습니다', 27, 184, 40], ['진술을 거부할 수 있습니다', 27, 240, 40], ['아프면 바로 말해 주세요', 27, 296, 40]], 448, 352, '#f7f6f0', '#1d2a38', -x0 - .008, 1.62, 1.3, .95, -PI / 2);
  for (const o of group.children) o.receiveShadow = true;

  const shut = [DOOR[0], BAR - .05, DOOR[1], BAR + .05], solid = [
    [x0, BAR - .05, DOOR[0], BAR + .05], [DOOR[1], BAR - .05, -x0, BAR + .05], [-cw / 2 - .06, z0, -cw / 2 + .06, BAR], [cw / 2 - .06, z0, cw / 2 + .06, BAR], shut,
    [-1.55, z0, -.62, z0 + .72], [.5, z0, 1.6, z0 + 1.13], [0, z0, .35, z0 + .34], DESK, LOCK, [-x0 - .54, .3, -x0, 2.3], [.92, -z0 - .36, 1.28, -z0]];
  const cage = solid.slice(0, 4);
  const room = { group, W, D, H, solid, door: [EXIT, -z0], bars: () => solid.includes(shut) ? [...cage, shut] : cage,
    /** 플레이어 방 문: 0 닫힘 ~ 1 열림(바깥으로). 닫혀 있을 때만 막힌다 */
    swing(k) { door.rotation.y = -1.75 * k * k * (3 - 2 * k); const i = solid.indexOf(shut); if (k > .3 && i >= 0) solid.splice(i, 1); else if (k <= .3 && i < 0) solid.push(shut); },
    dispose() {
      for (const o of own) {
        o.dispose();
        // Drop the backing stores of these two room-only signs as well as their GPU textures.
        if (o.isCanvasTexture) o.image.width = o.image.height = 1;
      }
      own.length = 0;
    } };
  return room;
}
export const LIGHTS = [{ x: 0, y: 2.2, z: -2.6, power: 2.5, reach: 7 }, { x: -.8, y: 2.3, z: 1.6, power: 3.5, reach: 9 }];
