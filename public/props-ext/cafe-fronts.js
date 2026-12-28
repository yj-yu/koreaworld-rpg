// Low brick houses and small villas whose ground floor was opened up as a cafe, bar or small shop (Yeonnam, Mangwon, Seongsu, Hannam, Bomun).
//   Up to here they carried the same wide sign board over the glass as every other shop. On these walls the building's own brick now
//   comes down to the head of the window and beside it, or a coat of white render or bare concrete does. The name is a row of small
//   plain letters on the wall, a small plate standing out from it, or both. The window gets a thin dark or wooden frame.
//   Only walls of the wall class brick, up to three storeys, inside AREAS, and none with a real sign on its ground floor: a real shop
//   keeps its front as it was. The word on it is the trade word of shop-words.js, never a made-up name.
//   Estimates (추정): which buildings were converted (SHARE), the areas, finishes, frames, sizes and places of the letters and plates.
//   Drawing: facade-relief.js draws the wall pieces as instances in its own mesh with the wall's material, shop-frames.js the plate as
//   boxes, floor-signs.js the letters. +0 draw calls, +0 textures. Beyond the reach of those modules the painted board remains.
import { FACE, sample, wallClass } from './facade-relief.js';
import { HEIGHT, isLobby, shopFronts } from './shop-frames.js';

// middle and radius in metres of the game's world: Yeonnam-dong, Mangwon-dong, Seongsu-dong, Hannam-dong, then the cafe street on Seongbukcheon
// Both banks of Seongbukcheon from Bomun station down to Anam Bridge: cafes in the ground floors of brick villas (photographs of 2025 and 2026), so only the rows along the water
export const STREAM = [[3690, -2310, 75], [3775, -2187, 75], [3808, -2065, 75], [3837, -1945, 75], [3875, -1828, 75], [3922, -1710, 75], [3972, -1597, 75], [4026, -1483, 75]];
export const AREAS = [[-4632, 443, 480], [-6617, 1164, 450], [6882, 2440, 550], [2029, 3494, 380], ...STREAM];
export const SHARE = .65, TALL = 11.6;
const FRONT = .05, PIER = .2, HEAD = 2.985;
const RENDER = [.60, .585, .55], CONCRETE = [.315, .31, .295];

/** Key of one bay in the map that cafeFronts leaves on the shop geometry (userData.cafe): f = row of shopFronts(), i = bay from the left. */
export const bayKey = (f, i) => f[14] * 64 + i;
// How the name is shown: 0 letters on the wall, 1 plate, 2 both. dark: dark letters, for pale walls.
export function cafeLook(seed, bay) {
  const h = sample(seed, -61, 3), q = sample(seed, bay, 109);
  const finish = h < .62 ? 0 : h < .82 ? 1 : 2;
  return { finish, name: q < .4 ? 0 : q < .65 ? 1 : 2, dark: finish === 1, wood: sample(seed, -61, 5) < .4, pale: sample(seed, bay, 113) < .35 };
}
// Middle of the plate along the bay (on the pier beside the door), its height, width and distance from the wall.
export const PLATE = { y: 3.04, h: .5, w: .54, gap: .14, at: (width, bay) => ((bay % 2) + 2) % 2 === 1 ? .1 : width - .1 };

// Converted bays of one tile. F: wall faces (facade-relief.js), geometry: the tile's shop walls, rects: real signs, seven numbers each.
//   Returns the wall pieces [x, z, ax, az, y0, y1, r, g, b, nx, nz] the map of the bays and their middles x, z.
export function* cafeFronts(F, geometry, rects, tx, tz) {
  const pieces = [], bays = new Map(), spots = [], { position, normal, uv } = geometry?.attributes || {};
  const near = AREAS.filter(([x, z, r]) => Math.abs((tx + .5) * 500 - x) < r + 300 && Math.abs((tz + .5) * 500 - z) < r + 300);
  if (!near.length || !position?.array?.length || !normal?.array?.length || !uv?.array?.length) return { pieces, bays, spots };
  const above = new Map(), at = (x, z) => Math.round(x) * 8209 + Math.round(z);
  for (let o = 0; o < F.length; o += FACE) {
    const k = at((F[o] + F[o + 2]) / 2, (F[o + 1] + F[o + 3]) / 2), a = above.get(k);
    if (a) a.push(o); else above.set(k, [o]);
  }
  yield;
  for (const f of shopFronts(position.array, normal.array, uv.array, (tx + .5) * 500, (tz + .5) * 500, 400)) {
    const [x, z, rx, rz, nx, nz, y, height, width, first, dir, n, seed] = f, mx = x + rx * width * n / 2, mz = z + rz * width * n / 2, top = y + height;
    if (height < HEIGHT - .3 || !near.some(a => Math.hypot(mx - a[0], mz - a[1]) < a[2]) || sample(seed, -61, 1) >= SHARE) continue;
    let o = -1;
    for (let a = -1; a <= 1 && o < 0; a++) for (let b = -1; b <= 1 && o < 0; b++)
      o = above.get(at(mx + a, mz + b))?.find(p => Math.abs(F[p + 4] - top) < .05 && Math.hypot((F[p] + F[p + 2]) / 2 - mx, (F[p + 1] + F[p + 3]) / 2 - mz) < .3) ?? -1;
    if (o < 0 || Math.max(F[o + 5], F[o + 21]) - y > TALL) continue;
    const D = F[o + 10], [kind, r, g, b] = wallClass(F[o + 17], F[o + 18], F[o + 19], D >= 5000 ? D : 0, F[o + 20], F[o], F[o + 1], 0);
    if (kind !== 4) continue;
    let real = false;
    for (let i = 0; i + 6 < rects.length && !real; i += 7) {
      const dx = rects[i] - x, dz = rects[i + 1] - z, t = dx * rx + dz * rz;
      real = Math.abs(dx * nx + dz * nz) < 1.2 && rects[i + 5] * nx + rects[i + 6] * nz > .9 && rects[i + 2] < top && rects[i + 3] > y + 2 && t + rects[i + 4] > 0 && t - rects[i + 4] < width * n;
    }
    if (real) continue;
    const ky = height / HEIGHT, finish = cafeLook(seed, 0).finish, col = finish ? finish > 1 ? CONCRETE : RENDER : [r, g, b];
    const put = (a, b2, y0, y1) => pieces.push([x + rx * a, z + rz * a, rx * (b2 - a), rz * (b2 - a), y0, y1, ...col, nx, nz]);
    for (let i = 0; i < n; i++) {
      const bay = first + i * dir;
      bays.set(bayKey(f, i), isLobby(seed, bay) ? null : cafeLook(seed, bay)); // null: the entrance of the house keeps its own door
      spots.push(x + rx * width * (i + .5), z + rz * width * (i + .5));
    }
    // one band over all windows, a pier at each end and between two bays
    put(0, width * n, y + HEAD * ky, top);
    for (let i = 0; i <= n; i++) put(i ? i * width - PIER : 0, i < n ? i * width + PIER : i * width, y - .3, y + HEAD * ky);
    yield;
  }
  return { pieces, bays, spots };
}

// Middles of the converted bays of all loaded tiles, for the roller boxes of props/shop-fronts.js: such a front has none (estimate).
export const bared = { rev: 0, tiles: new Map(),
  set(tile, spots) { if (!spots?.length && !this.tiles.has(tile)) return; if (spots?.length) this.tiles.set(tile, spots); else this.tiles.delete(tile); this.rev++; },
  at(x, z) { for (const s of this.tiles.values()) for (let i = 0; i < s.length; i += 2) if (Math.abs(s[i] - x) < .7 && Math.abs(s[i + 1] - z) < .7) return true; return false; },
};

// The pieces whose middle lies in the square [cx, cx + size), as instances of facade-relief.js (24 numbers).
export function cafePieces(pieces, cx, cz, size, emit) {
  for (const [x, z, ax, az, y0, y1, r, g, b, nx, nz] of pieces) {
    const mx = x + ax / 2, mz = z + az / 2;
    if (mx < cx || mx >= cx + size || mz < cz || mz >= cz + size) continue;
    emit(nx, nz, x, z, ax, az, y0, y1, -FRONT, 1e4, .06, .5, .06, .5, r, g, b, 0, r * .6, g * .6, b * .6, 0, -1, -1, -1, 1);
  }
}
