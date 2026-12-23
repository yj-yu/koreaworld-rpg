// 노들섬 복합문화공간 ([JS-DIET-8] 스펙 박스/지반 테이블 이관)
import { NODEUL_SPEC, localFrame } from '../index.js';
import { gridGround } from '../shapes.js';

export function buildNodeulIsland(A) {
  const o = NODEUL_SPEC, { V, box, boxes, stairs } = localFrame(A, o.ry);
  const BRK2 = 0x964432, WOOD = 0xba8856, DECK = 0xb08052, STL = 0x3f4750, ZINC = 0x525c66;
  const E = o.east;
  box('stone', -2, -1.6, -2.5, 12.2, 1.68, 33.6, 0xd6cfc2);
  for (let lz = -16; lz <= 10; lz += 5.2) box('stone', -2, 0.08, lz, 10.6, 0.04, 0.42, 0xbab3a6);
  boxes(o.staticBoxes);
  for (let lx = E.x0 + 3.5; lx <= E.x1 - 2.5; lx += 5.4) {
    box('accent', lx, 0.48, E.z1 - 0.3, 0.68, 6.2, 0.55, BRK2);
    box('accent', lx, 0.48, E.z0 + 0.3, 0.68, 6.2, 0.55, BRK2);
  }
  boxes(o.eastTop);
  for (let lx = 11.4; lx <= 32.2; lx += 1.9) box('accent', lx, 7.1, 11.12, 0.22, 5.3, 0.42, 0xc89660);
  for (let lz = -15.4; lz <= 9.6; lz += 2.2) box('accent', 9.92, 7.1, lz, 0.42, 5.3, 0.22, 0xc89660);
  boxes(o.eastRoof);
  for (let lz = E.z0 + 1; lz <= E.z1 - 1; lz += 3.4) box('metal', E.x0 + 0.25, 7.02, lz, 0.1, 0.94, 0.1, STL);
  boxes(o.westBoxes);
  // 노들서가. 노들섬 공식 전경과 3층 안내에 보이는 열린 옥상과
  // 잔디광장 쪽 전면 유리. 난간 높이와 창 모듈, 데크 색은 추정이다.
  // https://nodeul.org/about/  https://nodeul.org/floor-guide/
  box('glass', -27.9, 5.93, 11, 15.8, 4.45, .26, 0x506465, 3.2, 4.5);
  for (let i=0; i<=5; i++)
    box('metal', -35.8+i*3.16, 5.9, 11.16, .12, 4.6, .16, STL);
  const top = o.west.h;
  box('metal', -24.4, 10.5, -.5, 23.8, .36, 23.8, 0xa6a69f);
  for (let i=0; i<10; i++)
    box('accent', -24.4, top-.09, -11.21+i*2.38, 23.8, .09, 2.38, i%2 ? 0xd8b99c : 0xd1b295);
  // 동측은 보행교 마지막 경사로 발치에 맞춰 난간을 끊는다.
  const rail = (x,z,dx,dz,n) => {
    for (const y of [.54,1.08]) box('metal',x+dx/2,top+y,z+dz/2,Math.abs(dx)||.08,.06,Math.abs(dz)||.08,STL);
    for (let i=0; i<n; i++) box('metal',x+dx*i/n,top,z+dz*i/n,.08,1.1,.08,STL);
  };
  rail(-12.65,8.3,0,2.95,1);
  rail(-12.65,11.25,-23.5,0,8);
  rail(-36.15,11.25,0,-23.5,8);
  rail(-36.15,-12.25,23.5,0,8);
  rail(-12.65,-12.25,0,15.5,5);
  box('metal',-12.65,top,3.25,.08,1.1,.08,STL);
  stairs(-7.5, -5, 12.2, -1, 5.58, 0.08, 0.42, 0xbc8c5c);
  box('metal', -2, 5.48, 0, 12.6, 0.42, 6.4, STL);
  box('accent', -2, 5.9, 0, 12.6, 0.16, 6.4, DECK);
  for (const sz of [-3.05, 3.05]) {
    box('metal', -2, 6.95, sz, 12.2, 0.12, 0.14, STL);
    for (let lx = -7.2; lx <= 3.2; lx += 1.3) box('accent', lx, 6.06, sz, 0.14, 0.92, 0.1, WOOD);
  }
  box('accent', -2, -1.2, 17.4, 73, 1.56, 8.8, DECK);
  for (let s = 0; s < 3; s++) box('accent', -2, -1, 22.4 + s * 1.15, 71 - s * 2, 1.32 - s * 0.1, 1.18, s % 2 ? WOOD : DECK);
  for (const px of [-8, 8]) for (const pz of [14, 18.2]) box('metal', px, 0.36, pz, 0.28, 4.4, 0.28, STL);
  box('metal', 0, 4.72, 16.1, 17.4, 0.28, 5.2, ZINC);
  box('accent', 0, 4.56, 16.1, 16.6, 0.14, 4.6, WOOD);
  const gLawn = gridGround(o.lawn.xs, o.lawn.zs, o.lawn.gH), gH = A.b.accent;
  for (let ix = 0; ix < 6; ix++) {
    const x0 = -33 + 10.5 * ix, x1 = x0 + 10.5;
    for (let iz = 0; iz < 4; iz++) {
      const z0 = 25 + 7 * iz, z1 = z0 + 7, [r, g, b] = A.rgb(iz % 2 ? 0x5c8e46 : 0x62964c, 1);
      gH.pushQuad(...V(x0, gLawn(x0, z1) + 0.14, z1), ...V(x1, gLawn(x1, z1) + 0.14, z1), ...V(x1, gLawn(x1, z0) + 0.14, z0), ...V(x0, gLawn(x0, z0) + 0.14, z0), r, g, b, 2, 2);
    }
  }
  for (let ix = 0; ix < 6; ix++) {
    const lx = -33 + 10.5 * (ix + 0.5), gy = gLawn(lx, 53.5);
    box('stone', lx, gy - 1.2, 53.5, 11.2, 1.44, 1.8, 0xd4cdc0);
    box('glow', lx, gy + 0.24, 52.8, 0.32, 0.68, 0.32, 0xffd892);
  }
  for (const s of [-1, 1]) {
    const bx = s < 0 ? -34.2 : 31.2;
    for (let k = 0; k < 4; k++) {
      const lz = 28.5 + k * 6.8, gy = gLawn(bx, lz);
      box('stone', bx, gy - 1.2, lz, 2, 1.46, 6.9, 0xcbc4b7);
      box('accent', bx + s * 1.5, gy - 1.2, lz, 1.4, 1.82, 6.7, DECK);
      box('accent', bx + s * 2.9, gy - 1.2, lz, 1.4, 2.22, 6.5, WOOD);
      box('glow', bx + s * 0.82, gy + 0.38, lz, 0.12, 0.12, 5.8, 0xffd488);
    }
  }
  box('accent', -2, -2.2, -24, 77, 2.42, 10, DECK);
  box('accent', -2, -2.2, -31.2, 24, 2.44, 4.6, WOOD);
  box('accent', -41.6, -2.2, -6, 7.6, 2.44, 45, WOOD);
  for (const [x0, x1, z] of [[-45.2, -14, -28.85], [-14, 10, -33.35], [10, 36.2, -28.85]]) {
    box('metal', (x0 + x1) * 0.5, 1.18, z, x1 - x0, 0.1, 0.12, STL);
    box('metal', (x0 + x1) * 0.5, 0.72, z, x1 - x0, 0.06, 0.08, STL);
    for (let lx = x0; lx <= x1 + 0.1; lx += 3.2) box('metal', lx, 0.22, z, 0.09, 1, 0.09, STL);
  }
  box('metal', -45.25, 1.18, -6, 0.12, 0.1, 45, STL);
  box('metal', -45.25, 0.72, -6, 0.08, 0.06, 45, STL);
  for (let lz = -28.2; lz <= 16; lz += 3.4) box('metal', -45.25, 0.22, lz, 0.09, 1, 0.09, STL);
  boxes(o.tailGlows);
  for (let lx = -38; lx <= 34; lx += 9) box('glow', lx, 0.24, -27.6, 0.32, 0.72, 0.32, 0xffe2a8);
  for (let lz = -24; lz <= 12; lz += 9) box('glow', -43.8, 0.24, lz, 0.32, 0.72, 0.32, 0xffe2a8);
  boxes(o.southGlows);
}
