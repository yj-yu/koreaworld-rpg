// 독립문과 영은문 주초. https://encykorea.aks.ac.kr/Article/E0015980 및 E0037622

import { make as shapes } from './shapes.js';

export const make = lib => {
  const { DOKRIPMUN_SPEC, localFrame } = lib, { verticalDisc } = shapes(lib);

  function buildDokripmun(A) {
    const o = DOKRIPMUN_SPEC, granite = o.stoneHex, h = o.passH, cY = o.bodyTop, pi = Math.PI;
    const W = o.W, D = o.D, hw = W / 2, hd = D / 2, halfPass = o.passW / 2, ry = o.ry, sides = [-1, 1], { P, V } = localFrame(A, ry);
    const box = (x, y, z, w, h, d, c = 0xe6e0d5, b = 'stone') => A.box(b, ...V(x, y, z), w, h, d, ry, c, 0, 0, true);
    // Mirroring x changes both the view direction and the triangle winding.
    const vDisc = verticalDisc(A, V);
    const phw = o.plinthW / 2, base = 2 * o.pillarR + 0.5, lip = o.corniceH / 2;
    A.archPortalWall(0, -1, 0, W, cY + 1, D, ry, [{ x0: -halfPass, x1: halfPass, h: h + 1 }], granite, 0x393633);
    // 한국학중앙연구원 독립문 정면과 정측면 사진. 홍예석 분할과 돌출 깊이는 추정이다.
    // 가로 줄눈이 홍예석과 문장을 가르지 않게 통로와 같은 재질에 넣는다.
    const arch = A.b.dark, spring = h - halfPass, key = 0.5, shieldY = h + 0.18, shieldZ = hd + 0.2;
    // 공용 아치의 여섯 평면이 보이지 않도록 홍예석 안쪽 면은 내접원보다 1cm 안에 둔다.
    const inner = halfPass * Math.cos(pi / 12) - 0.01;
    const quad = (p, q, r, t, shade) => arch.pushQuad(...p, ...q, ...r, ...t, ...A.rgb(granite, shade));
    box(0, h - 0.4, 0, key * 2, 1.21, shieldZ * 2, 0xddd6ca, 'dark');
    for (const s of sides) {
      const face = (x, y, z) => V(s * x, y, s * z);
      const edge = o.shield.map(([x, y]) => face(x, shieldY + y, shieldZ));
      const petal = i => {
        const a = (i + 3) * pi / 10, r = o.petals[i % 4];
        return face(Math.cos(a) * r, shieldY + Math.sin(a) * r, shieldZ + 0.035 - r * 0.13);
      };
      for (let i = 0; i < edge.length; i++) arch.pushTri(...face(0, shieldY, shieldZ + 0.04), ...edge[i], ...edge[(i + 1) % edge.length], ...A.rgb(0xafa697));
      for (let i = 0; i < 20; i++) arch.pushTri(...face(0, shieldY, shieldZ + 0.07), ...petal(i), ...petal(i + 1), ...A.rgb(0xefe8da));

      for (const side of sides) {
        // 양쪽 기둥에서 이맛돌까지 잇고, 안쪽 면은 통로 한가운데에서 맞닿는다.
        const section = i => {
          const point = r => {
            const x = i === 6 ? key : r * Math.cos(i * pi / 14);
            return [side * x, spring + Math.sqrt(r * r - x * x)];
          };
          return [point(i ? inner : halfPass), point(halfPass + 0.7)];
        };
        let last = section(0);
        for (let i = 1; i <= 6; i++) {
          const next = section(i), [a, b] = side > 0 ? [last, next] : [next, last];
          const rim = [a[0], a[1], b[1], b[0]], back = rim.map(p => face(...p, hd + 0.115));
          const front = rim.map(([x, y], j) => {
            const [u, v] = rim[(j + 2) % 4];
            return face(x + (u - x) * 0.02, y + (v - y) * 0.02, hd + 0.13);
          });
          quad(...front, 0.96 + (i % 3) * 0.03);
          for (let j = 0; j < 4; j++) {
            const k = (j + 1) % 4;
            quad(back[j], back[k], front[k], front[j], 0.68);
          }
          quad(face(...a[0], 0), back[0], back[3], face(...b[0], 0), 0.61);
          quad(back[1], face(...a[1], hd), face(...b[1], hd), back[2], 0.86);
          last = next;
        }
      }
    }
    box(0, h - 0.45, 0, 0.2, 0.06, D - 1, 0xffdcaa, 'glow');

    box(0, cY, 0, W + 0.5, lip, D + 0.5, granite);
    box(0, cY + lip, 0, W + 0.9, lip, D + 0.9);
    const aY = cY + o.corniceH, aH = o.atticH, pz = hd - 0.15;
    box(0, aY, 0, W - 0.3, aH, D - 0.3, granite);
    const tY = aY + aH, top = tY + o.copingH, X = hw - 0.5, Z = hd - 0.3;
    box(0, tY, 0, W + 0.2, 0.12, D + 0.2);
    for (const s of sides) {
      box(s * (phw + halfPass) / 2, -0.8, 0, phw - halfPass, 1.15, o.plinthD, granite);
      for (let x = -hw + 0.4; x <= hw - 0.3; x += 0.7) box(x, cY - 0.32, s * (hd + 0.1), 0.32, 0.32, 0.2, granite);
      for (let y = 0.45, len = 1.5; y < cY - 0.5; y += 0.95, len = 2.5 - len) {
        box(s * (hw - len / 2 + 0.08), y, 0, len, 0.82, D + 0.16);
        box(s * (hw + 0.04), y, 0, 0.16, 0.82, D - 2 * len + 0.2, granite);
      }
      box(0, aY + 0.45, s * (pz + 0.06), 4.6, 1.6, 0.12);
      box(0, aY + 0.6, s * (pz + 0.12), 4.1, 1.3, 0.06, granite, 'accent');
      // 현판을 마주 보면 남면은 문립독, 북면은 門立獨 순이다. 두 판 모두 오른쪽부터 읽는다.
      const line = (a, b, w) => A.beam('dark', ...a, ...b, w, 0x393633);
      const glyphs = s > 0 ? [
        [[1,0,9,0,9,3,1,3,1,0], [0,5,10,5], [5,5,5,7], [1,7,1,10,9,10]],
        [[0,0,6,0,6,2,0,2,0,4,6,4], [9,0,9,5], [1,6,1,10,9,10,9,6], [1,8,9,8]],
        [[9,0,1,0,1,3,9,3], [5,3,5,6], [0,6,10,6], [1,8,9,8,9,10]],
      ] : [
        [[0,10,0,0,4,0,4,4,0,4], [0,2,4,2], [6,2,10,2], [10,4,6,4,6,0,10,0,10,10,8,10]],
        [[4,0,5,2], [1,3,9,3], [3,4,4,8], [8,4,6,10], [0,10,10,10]],
        [[0,0,2,3,2,10,0,10], [3,0,0,4], [2,5,0,8], [4,0,10,0,10,2,4,2,4,0],
         [6,0,6,2], [8,0,8,2], [5,2,3,5], [4,4,10,4,10,10,9,10],
         [4,5,8,5,8,7,4,7,4,5], [6,4,6,9], [3,9,8,9], [8,8,9,10]],
      ];
      glyphs.forEach((paths, i) => {
        for (const path of paths) {
          const point = j => V(s * (i * 1.25 + path[j] / 10 - 1.75), aY + 1.75 - path[j + 1] / 10, s * (pz + 0.16));
          for (let j = 2; j < path.length; j += 2) line(point(j - 2), point(j), 0.045);
        }
      });
      for (const side of sides) {
        box(side * (halfPass + 0.35), 0.35, s * (hd + 0.06), 0.7, h - halfPass - 0.35, 0.14);
        box(side * X, tY + 0.12, s * Z, 0.5, 0.44, 0.5, granite);
        box(side * X, top - 0.12, s * Z, 0.6, 0.12, 0.6);
        const x = side * 3.75, y = aY + 1.25, z = s * (pz + 0.09);
        box(x, y - 0.85, s * (pz + 0.04), 2.5, 1.7, 0.08, 0xf2efe8);
        for (const t of sides) {
          const a = t < 0 ? 0 : pi, c = t < 0 ? 0xb8322c : 0x1f4a8f;
          vDisc(x, y, z, 0.5, a, a + pi, 12, c, s);
          vDisc(x + t * 0.25, y, z + s * 0.02, 0.25, a + pi, a + pi * 2, 8, c, s);
          vDisc(x - t * 0.25, y, z + s * 0.04, 0.06, 0, pi * 2, 8, c, s);
          // 옛 태극기. 위쪽은 리,곤, 아래쪽은 건,감으로 근사한다.
          for (const u of sides) for (const j of [-1, 0, 1]) {
            const point = i => V(s * (x + t * (0.75 + j * 0.08 + i * 0.1)), y + u * (0.5 + j * 0.05 - i * 0.15), z);
            for (const [a, b] of (j ? t : u) > 0 ? [[-1, -0.2], [0.2, 1]] : [[-1, 1]]) line(point(a), point(b), 0.03);
          }
        }
      }
      for (const [x, z, dx, dz, n] of [[0, s * Z, X, 0, 16], [s * X, 0, 0, Z, 8]]) {
        box(x, top - 0.22, z, 2 * dx + 0.32, 0.12, 2 * dz + 0.32);
        for (let i = 1; i < n; i++) {
          const f = 2 * i / n - 1, [u, v] = P(x + dx * f, z + dz * f);
          for (const [y, r, t] of [[0.12, 0.12, 0.16], [0.24, 0.16, 0.1], [0.36, 0.1, 0.12]]) {
            A.frustum('stone', u, tY + y, v, r, r, t, t, 0.12, 6, ry, granite, 0, 0, false);
          }
        }
      }
    }
    // 영은문 주초. 2단 방형 받침과 네모난 몸돌을 기존 충돌 외곽 안에 둔다.
    for (const { lx, lz } of o.pillars) {
      box(lx, -0.5, lz, base, 0.75, base);
      box(lx, 0.25, lz, 1.8, 0.25, 1.8);
      box(lx, 0.5, lz, 1.3, o.pillarH - 0.35, 1.3, granite);
    }
  }

  return buildDokripmun;
};
