// A square of land round a place on a fine grid: how far every point is from the next road, building, railway or taken ground, and what covers it.
import { cellOf, inPoly, nearRail, segD } from '../korea-cells.mjs';
import { lcAt } from '../korea-landcover.mjs';
import { landAt } from '../../bake-salt-pans.mjs';

const STEP = 4; // metres
const FAR = 24; // metres up to which distances are told apart

export function createRaster(x, z, half) {
  const x0 = Math.floor((x - half) / STEP) * STEP;
  const z0 = Math.floor((z - half) / STEP) * STEP;
  const n = Math.ceil(2 * half / STEP) + 1;
  const away = new Float32Array(n * n).fill(FAR);
  const covers = new Map();

  /** Lowers the distances round a box; d(px, pz) is the distance to the thing itself */
  function lower(ax, az, bx, bz, d) {
    const from = (v, o) => Math.max(0, Math.floor((v - FAR - o) / STEP));
    const to = (v, o) => Math.min(n - 1, Math.ceil((v + FAR - o) / STEP));
    for (let j = from(az, z0); j <= to(bz, z0); j++) {
      for (let i = from(ax, x0); i <= to(bx, x0); i++) {
        const q = d(x0 + i * STEP, z0 + j * STEP);
        if (q < away[j * n + i]) away[j * n + i] = q;
      }
    }
  }

  const roads = [];
  const buildings = [];
  const edge = 160; // a road goes on beyond the chunk that lists it
  for (let tx = Math.floor((x - half - edge) / 500); tx <= Math.floor((x + half + edge) / 500); tx++) {
    for (let tz = Math.floor((z - half - edge) / 500); tz <= Math.floor((z + half + edge) / 500); tz++) {
      const cell = cellOf(tx, tz);
      for (const [wide, P, c, bridge] of cell.r) {
        for (let i = 0; i + 3 < P.length; i += 2) {
          const s = { ax: P[i], az: P[i + 1], bx: P[i + 2], bz: P[i + 3], half: wide, c, bridge };
          roads.push(s);
          lower(Math.min(s.ax, s.bx) - wide, Math.min(s.az, s.bz) - wide, Math.max(s.ax, s.bx) + wide, Math.max(s.az, s.bz) + wide,
            (px, pz) => segD(px, pz, s.ax, s.az, s.bx, s.bz) - wide);
        }
      }
      cell.b.forEach((P, k) => {
        const xs = P.filter((_, i) => !(i & 1));
        const zs = P.filter((_, i) => i & 1);
        const b = { P, kind: cell.bm[k]?.[0], h: cell.bm[k]?.[1], x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
        buildings.push(b);
        lower(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (px, pz) => {
          if (inPoly(px, pz, P)) return 0;
          let d = Infinity;
          for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(px, pz, P[j], P[j + 1], P[i], P[i + 1]));
          return d;
        });
      });
    }
  }

  const raster = {
    roads, buildings,
    /** Metres to the next thing in the way, at most FAR; 0 outside the square */
    away(px, pz) {
      const i = Math.round((px - x0) / STEP);
      const j = Math.round((pz - z0) / STEP);
      return i < 0 || j < 0 || i >= n || j >= n ? 0 : away[j * n + i];
    },
    /** Whether a circle is clear. The grid is off by up to 2.9 m at a point, which is taken as the margin */
    clear: (px, pz, r) => raster.away(px, pz) > r + STEP * .71 && !nearRail([[px, pz]], r + 6),
    /** Land cover as the ground of the game is drawn, on its 10 m grid */
    cover(px, pz) {
      const i = Math.round(px / 10);
      const j = Math.round(pz / 10);
      const k = i * 1e6 + j;
      if (!covers.has(k)) covers.set(k, landAt(i * 10, j * 10)?.sea ? 13 : lcAt(i * 10, j * 10));
      return covers.get(k);
    },
    /** From now on this circle is taken */
    take(px, pz, r) { lower(px - r, pz - r, px + r, pz + r, (a, b) => Math.hypot(a - px, b - pz) - r); },
  };
  return raster;
}

/** Points on a disc: its middle, a ring half way and one at the edge */
export function* disc(x, z, r) {
  yield [x, z];
  for (const [k, n] of [[.5, 6], [1, 12]]) for (let i = 0; i < n; i++) yield [x + r * k * Math.cos(i / n * 2 * Math.PI), z + r * k * Math.sin(i / n * 2 * Math.PI)];
}
export function share(x, z, r, test) {
  let n = 0;
  let ok = 0;
  for (const [px, pz] of disc(x, z, r)) {
    n++;
    if (test(px, pz)) ok++;
  }
  return ok / n;
}
