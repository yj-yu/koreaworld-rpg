// 노들섬 복합문화공간 ([JS-DIET-8] 스펙 박스/지반 테이블 이관)
import { NODEUL_SPEC, localFrame, nodeulSteps } from '../index.js';
import { gridGround } from '../shapes.js';

export function buildNodeulIsland(A) {
  const o = NODEUL_SPEC, { V, R } = localFrame(A, o.ry);
  const box = (m, x, y, z, w, h, d, c, u, v, cap) => A.box(m, ...V(x, y, z), w, h, d, o.ry, c, u, v, cap);
  const WOOD = 0xba8856, DECK = 0xb08052, STL = 0x3f4750, PAVE = 0xd4cdc0, LAMP = 0xffd892;
  const row = (k, n, x, y, z, w, h, d, c, dx, dz) => {
    for (let i = 0; i < n; i++) box(k, x + dx * i, y, z + dz * i, w, h, d, c);
  };
  box('stone', -2, -1.6, -2.5, 12.2, 1.68, 33.6, PAVE);
  // Close the soffits and long inset lights seen from the public passage.
  for (const list of [o.staticBoxes, o.eastTop, o.eastRoof, o.westBoxes, o.tailGlows, o.southGlows]) {
    for (const [m, x, y, z, w, h, d, c, u, v] of list) {
      // Recess the lamp strip flush with the first lawn step.
      box(m, x, list === o.southGlows && y < 1 ? .182 : y, z, w, h, d, c, u, v, y > 4 && m !== 'glass');
    }
  }
  for (const z of [12.68, -18.68]) row('accent', 5, 7, .48, z, .68, 6.22, .6, 0x964432, 5.4, 0);
  row('accent', 11, 11.4, 7.02, 11.12, .22, 5.5, .42, WOOD, 1.9, 0);
  row('accent', 12, 9.92, 7.02, -15.4, .42, 5.5, .22, WOOD, 0, 2.2);
  row('metal', 10, 3.75, 7.02, -18.6, .1, .94, .1, STL, 0, 3.46);
  // 두 동 사이로 난 유리의 후면을 구조체까지 잇는다. 두께와 색은 추정.
  box('metal', 4.38, .48, -3, .7, 5.52, 26.2, STL);
  box('metal', -8.22, .48, -2.5, .5, 4.7, 26, STL);
  // 노들서가. 노들섬 공식 전경과 3층 안내에 보이는 열린 옥상과
  // 잔디광장 쪽 전면 유리. 난간 높이와 창 모듈, 데크 색은 추정이다.
  // https://nodeul.org/about/  https://nodeul.org/floor-guide/
  box('glass', -27.9, 5.93, 11, 15.76, 4.45, .26, 0x506465, 3.2, 4.5);
  row('metal', 6, -35.8, 5.9, 11.16, .12, 4.6, .16, STL, 3.16, 0);
  const top = o.west.h;
  // The slab already encloses the roof. Only the upper faces of the boards are exposed.
  const surface = (x, z, w, d, y, color, mat = A.b.accent) => {
    const p = (a, b) => V(a, y(a, b), b);
    mat.pushQuad(...p(x, z + d), ...p(x + w, z + d), ...p(x + w, z), ...p(x, z), ...A.rgb(color), 2, 2);
  };
  A.polyPrism('metal', R([[-36.3,11.4], [-12.5,11.4], [-12.5,-12.4], [-36.3,-12.4]]), 10.5, top - 10.5, PAVE, false);
  surface(-36.3, 11.4, 23.8, -23.8, () => 10.5, PAVE, A.b.metal);
  for (let i = 0; i < 10; i++) {
    surface(-36.3, -12.4 + i * 2.38, 23.8, 2.38, () => top, i % 2 ? 0xd8b99c : 0xd1b295);
  }
  // 동측은 보행교 마지막 경사로 발치에 맞춰 난간을 끊는다.
  const rail = (x, z, dx, dz, n, y = top) => {
    for (const h of [.54, y < 1 ? .92 : 1.08])
      box('metal', x + dx / 2, y + h, z + dz / 2, Math.abs(dx) || .1, .06, Math.abs(dz) || .1, STL, 0, 0, true);
    for (let i = 0; i < (y < top ? n + 1 : n); i++) {
      const at = h => V(x + dx * i / n, y + h, z + dz * i / n);
      A.beam('metal', ...at(0), ...at(y < 1 ? .95 : 1.11), .054, STL);
    }
  };
  rail(-12.65,8.3,0,2.95,1);
  rail(-12.65,11.25,-23.5,0,8);
  rail(-36.15,11.25,0,-23.5,8);
  rail(-36.15,-12.25,23.5,0,8);
  rail(-12.65,-12.25,0,15.5,5);
  box('metal',-12.65,top,3.25,.08,1.1,.08,STL);
  for (const slab of nodeulSteps()) box(...slab);
  box('metal', -1.6, 5.48, 0, 11.84, .4, 6.4, STL, 0, 0, true);
  rail(-8.1, -3.05, 12.2, 0, 7, 6.06);
  rail(-5.08, 3.05, 9.18, 0, 5, 6.06);
  // The open side needs a lower rail too. The opposite handrail follows the wall.
  const posts = [[3.05,6.06], [5.2625,4.635], [7.475,3.21], [8.725,3.21], [10.8625,1.785], [13,.36]];
  for (const x of [-5.08, -7.3]) {
    const at = (i, h) => V(x, posts[i][1] + h, posts[i][0]);
    for (let i = x < -7 ? 0 : 1; i < 6; i++)
      A.beam('metal', ...at(i, -.21), ...at(i, 1.08), .05, STL);
    for (const h of x < -7 ? [1.08] : [.54, 1.08]) {
      for (const [i,j] of [[0,2],[2,3],[3,5]])
        A.beam('metal', ...at(i, h), ...at(j, h), .046, STL);
    }
  }
  for (const x of [-8, 8]) row('metal', 2, x, .36, 14, .28, 4.4, .28, STL, 0, 4.2);
  box('metal', 0, 4.72, 16.1, 17.4, .28, 5.2, STL, 0, 0, true);
  box('accent', 0, 4.56, 16.1, 16.6, .18, 4.6, WOOD, 0, 0, true);
  const ground = gridGround(o.lawn.xs, o.lawn.zs, o.lawn.gH);
  for (let x = -33; x < 30; x += 10.5) {
    for (let i = 0; i < 4; i++) surface(x, 25 + i * 7, 10.5, 7, (u, v) => ground(u, v) + .14, i % 2 ? 0x5c8e46 : 0x62964c);
  }
  for (let x = -27.75; x < 30; x += 10.5) {
    const gy = ground(x, 53.5);
    box('stone', x, gy - 1.2, 53.5, 10.48, 1.44, 1.8, PAVE);
    box('glow', x, gy + .24, 52.8, .32, .68, .32, LAMP);
  }
  for (const s of [-1, 1]) {
    const bx = -1.5 + s * 32.7;
    for (let lz = 28.5; lz < 49; lz += 6.8) {
      const gy = ground(bx, lz);
      box('stone', bx, gy - 1.2, lz, 2, 1.46, 6.8, PAVE);
      box('accent', bx + s * 1.5, gy - 1.2, lz, 1.4, 1.82, 6.7, DECK);
      box('accent', bx + s * 2.9, gy - 1.2, lz, 1.4, 2.22, 6.5, WOOD);
      box('glow', bx + s * .82, gy + .38, lz, .12, .12, 5.8, LAMP);
    }
  }
  box('accent', -2, -2.2, -24, 77, 2.42, 10, DECK);
  box('accent', -2, -2.2, -31.2, 24, 2.44, 4.6, WOOD);
  box('accent', -41.6, -2.2, -6, 7.6, 2.44, 45, WOOD);
  row('glow', 9, -38, .22, -27.6, .32, .72, .32, LAMP, 9, 0);
  row('glow', 5, -43.8, .24, -24, .32, .72, .32, LAMP, 0, 9);
  rail(-45, -28.8, 31, 0, 9, .22);
  rail(-14, -33.3, 24, 0, 7, .22);
  rail(10, -28.8, 26, 0, 8, .22);
  rail(-45.2, -28.5, 0, 45, 14, .22);
}
