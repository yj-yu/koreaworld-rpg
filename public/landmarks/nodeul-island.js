// 노들섬 복합문화공간 ([JS-DIET-8] 스펙 박스/지반 테이블 이관)

export const make = lib => {
  const { NODEUL_SPEC, localFrame, nodeulSteps } = lib;

  function buildNodeulIsland(A) {
    const o = NODEUL_SPEC, { V, R } = localFrame(A, o.ry);
    const box = (m, x, y, z, w, h, d, c, u, v, cap) => A.box(m, ...V(x, y, z), w, h, d, o.ry, c, u, v, cap);
    const WOOD = 0xba8856, STL = 0x3f4750, PAVE = 0xd4cdc0, LAMP = 0xffd892;
    // 2019년 준공 외장의 시멘트 패널, 노출콘크리트와 라이브하우스의 U글라스.
    // https://vmspace.com/project/project_view.html?base_seq=OTA4
    const PANEL = 0xd6d2c9, EDGE = 0xbfbeb6, FROST = 0xb6c7bd;
    const row = (k, n, x, y, z, w, h, d, c, dx, dz) => {
      for (let i = 0; i < n; i++) box(k, x + dx * i, y, z + dz * i, w, h, d, c);
    };
    // Close the soffits and long inset lights seen from the public passage.
    for (const list of [o.staticBoxes, o.eastTop, o.eastRoof, o.westBoxes, o.tailGlows, o.southGlows]) {
      for (const [m, x, y, z, w, h, d, c, u, v] of list) {
        // 기단 끝을 충돌 외곽과 맞춰 통로 쪽 반 미터를 덮지 않는다.
        if (m === 'stone') {
          const wing = list === o.staticBoxes ? o.east : o.west;
          box(m, x, y, z, wing.x1 - wing.x0, h, wing.z1 - wing.z0, c);
          continue;
        }
        // 서가 서쪽 1층 유리를 벽체 안쪽에서 기존 충돌선까지 꺼낸다.
        const west = list === o.westBoxes && m === 'glass' && x < -37;
        const tint = m !== 'accent' ? c : h < 1 ? EDGE : list === o.eastTop ? FROST : PANEL;
        box(m, west ? o.west.x0 + w / 2 : x, list === o.southGlows && y < 1 ? .182 : y,
          z, w, h, d, tint, u, v, y > 4 && m !== 'glass');
      }
    }
    for (const z of [12.68, -18.68]) row('accent', 5, 7, .48, z, .68, 6.22, .6, EDGE, 5.4, 0);
    row('accent', 11, 11.4, 7.02, 11.12, .22, 5.5, .42, 0xc0cfc7, 1.9, 0);
    row('accent', 12, 9.92, 7.02, -15.4, .42, 5.5, .22, 0xc0cfc7, 0, 2.2);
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
    row('glow', 9, -38, .22, -27.6, .32, .72, .32, LAMP, 9, 0);
    row('glow', 5, -43.8, .24, -24, .32, .72, .32, LAMP, 0, 9);
    rail(-45, -28.8, 31, 0, 9, .22);
    rail(-14, -33.3, 24, 0, 7, .22);
    rail(10, -28.8, 26, 0, 8, .22);
    // 1층 Gate 4 방향 보행로 끝 4m를 열어 두고 등주 앞에서 마친다.
    rail(-45.2, -28.5, 0, 41, 13, .22);
  }

  return buildNodeulIsland;
};
