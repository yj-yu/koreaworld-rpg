// The two rocks of Hyeongjeseom off Jeju -> two more groups of public/data/nature/sanbangsan.json (written by sanbangsan.mjs), so that they share
//   its mesh, draw and shader. The shapes come from public/app-ext/hyeongje-ground.js, which also shapes the terrain. Joints and scars are ESTIMATED.
import { skin, levels, strips, vn } from './skin.mjs';
import { HJ, ROCKS, rock, outside, ground, edge } from '../../public/app-ext/hyeongje-ground.js';
const { hypot, max, min, abs, round } = Math;
const SETS = [{ k: 'otseom', mine: z => z > 60, step: 1.5, fine: 5200, far: 1000, box: [-72, 84, 4, 184, 54] }, { k: 'bonseom', mine: z => z <= 60, step: 1.5, fine: 4200, far: 700, box: [-70, -152, 230, 62, 38] }];
const H = (x, z) => ground(x, z, -1);
export function hyeongje() {
  return SETS.map(g => {
    const field = (x, y, z) => { // upright joints a few metres apart on the lava, coarse lumps on the scoria
      const [d, dye] = outside(x, y, z); if (abs(d) > 8) return d; if (dye > .8) return d + (vn(x / 6, y / 5, z / 6, 3) - .5) * 3.4 + (vn(x / 2.6, y / 2.2, z / 2.6, 4) - .5) * 1.5;
      const big = y > 12 || g.k === 'otseom' ? 1 : .4, j = abs(vn(x / 4.2, y / 60, z / 4.2, 6) - .5), c = max(0, 1 - j * 8); // a joint where the noise crosses its middle
      return d + big * (1.7 * c + (vn(x / 12, y / 26, z / 12, 7) - .5) * 4 + (vn(x / 5, y / 4, z / 5, 8) - .5) * 1.2);
    };
    const S = skin(field, g.box, g.step, H, (x, z) => rock(x, z) > 0, 3.5), xs = S.V.map(v => v[0]), zs = S.V.map(v => v[2]), mid = L => round((L.reduce((a, b) => min(a, b)) + L.reduce((a, b) => max(a, b))) / 2), o = [mid(xs), 12, mid(zs)];
    // green on the top of the lava block, east of its crest, and on the gentle north side of the peak
    const green = (x, z, y, n) => max(0, min(1, (n - .55) * 3)) * (g.k === 'otseom' ? (y > 20 && x > -32 ? 1 : .25) : edge(ROCKS[1].at, x, z) < 3 && y < 15 ? .8 : 0);
    const dye = (x, y, z) => outside(x, y, z)[1], { lod } = levels(S, field, o, g.step, g.k, green, dye), fine = lod(g.fine), far = lod(g.far);
    const solid = strips((x, z) => g.mine(z) ? rock(x, z) : -1, [g.box[0], g.box[1], g.box[2], g.box[3]], g.k === 'otseom' ? 46 : 28, 2, HJ);
    console.log(g.k, 'grid faces', S.I.length / 3, 'solids', solid.length, 'top', max(...S.V.map(v => v[1])).toFixed(1));
    return { k: g.k, o: [o[0] + HJ.x, o[1], o[2] + HJ.z].map(v => +v.toFixed(1)), r: round(max(...S.V.map(v => hypot(v[0] - o[0], v[2] - o[2])))), fine, far, pines: [], solid };
  });
}
