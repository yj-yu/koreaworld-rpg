// Trade words for shop boards without a tenant in the data ("snacks", "hair", "flowers" in Korean).
//   Estimate: the word follows the room the shop shader shows behind the glass. It is never a made-up shop name.
//   Real shops come first: a bay already covered by a real sign gets nothing. Lobbies have no board (see the shop shader).
//   The letters join the floor signs mesh, so they cost no draw call.
import { sample } from './facade-relief.js';
import { bayKey, PLATE } from './cafe-fronts.js';
import { shopFronts, HEIGHT, boardDepth } from './shop-frames.js';

export const REACH = 150;
export const STORE = [2.73, 3.43]; // half width and height of seoul-convenience-front.glb in metres
const MIDDLE = 3.64, LETTER = .5; // metres above the foot of the shop front
// Room picture -> words. The same order of shares as "Tenant unknown" in data/shaders/streamer-shaders/shop.1.1.glsl.
export const ROOMS = [[.17, 8], [.29, 0], [.39, 9], [.45, 2], [.51, 6], [.55, 4], [.60, 7], [.65, 10], [.69, 11], [.72, 5]];
export const WORDS = {
  8: ['분식', '국밥', '칼국수', '백반', '중화요리', '해장국', '돈까스', '김치찌개', '순대국', '냉면'],
  0: ['커피', '카페', '커피 음료', '차와 커피'],
  9: ['약국', '화장품', '건강식품', '생활용품'],
  2: ['슈퍼', '마트', '식료품'],
  6: ['의류', '옷수선', '양복점', '여성의류'],
  4: ['미용실', '이용원', '헤어'],
  7: ['여행사', '보험', '휴대폰'],
  10: ['부동산', '세무회계', '인쇄', '인테리어'],
  11: ['베이커리', '제과점', '떡집'],
  5: ['꽃집', '꽃배달'],
};

// Sign category (signInfo) of a word, so that these shops open like named ones. The entrance board of a building has none.
const CAT = { 8: 0, 0: 0, 4: 4, 7: 4, 10: 4 }, CATS = new Map(Object.entries(WORDS).flatMap(([room, words]) => words.map(w => [w, CAT[room] ?? 1])));
export const tradeCat = word => CATS.get(word) ?? (/식당|다방/.test(word) ? 0 : /사진관|수선|빨래방/.test(word) ? 4 : 1); // also the words of props/town-fronts.js
export const shopRow = (x, z, nx, nz, word, bottom) => (CATS.has(word) ? [x, z, bottom, word, CATS.get(word), nx, nz] : null);

const ENTRANCE = '정문'; // "main entrance": the board over the building's own doors would stay empty otherwise

// Room of a bay without a tenant, or -1 for a lobby.
export function roomOf(seed, bay) {
  const at = sample(seed, -23, 37) + bay * .618034, h = at - Math.floor(at);
  return ROOMS.find(r => h < r[0])?.[1] ?? -1;
}

// Middle of the widest part of [a, b] that no sign covers, and its width.
export function gap(a, b, taken) {
  let best = [0, 0], from = a;
  for (const [p, q] of [...taken, [b, b]].sort((x, y) => x[0] - y[0])) {
    const to = Math.min(p, b);
    if (to - from > best[1]) best = [(from + to) / 2, to - from];
    from = Math.max(from, q);
  }
  return best;
}

// Convenience store fronts stand over the shop's own board. Their boards in the layout of the street signs' rects.
export function storeFronts(mesh, px, pz) {
  const out = [], M = mesh?.instanceMatrix?.array;
  for (let i = 0; i < (M && mesh.count); i++) {
    const at = i * 16, x = M[at + 12], y = M[at + 13], z = M[at + 14], sx = Math.hypot(M[at], M[at + 2]), sz = Math.hypot(M[at + 8], M[at + 10]);
    if (Math.hypot(x - px, z - pz) < REACH + 12) out.push(x, z, y, y + STORE[1], STORE[0] * sx, M[at + 8] / sz, M[at + 10] / sz);
  }
  return out;
}

// write(x, z, nx, nz, distance, word, width, y, letter height, dark board)
// wide: x, z, name of windows that belong to a named shop beside them (planSignsGen in src/signs.js).
// wallAt: the chosen fronts of a wall (storefronts.js). A bay that is a blank wall in the street (win: solid) is no shop, so it gets no trade word.
// porches: [x, z, radius] of main entrances. The bays there are the building's own doors, not shops.
export function* shopWords(geometry, rects, px, pz, write, porches = [], wide = [], wallAt = null) {
  const { position, normal, uv } = geometry?.attributes || {};
  if (!position?.array?.length || !normal?.array?.length || !uv?.array?.length) return 0;
  let count = 0;
  const used = new Map(); // last words of a building, so a corner does not name the same trade twice
  for (const f of shopFronts(position.array, normal.array, uv.array, px, pz, REACH)) {
    const [x, z, rx, rz, nx, nz, y, height, width, first, dir, bays, seed] = f, k = height / HEIGHT, taken = [], last = used.get(seed) || [];
    used.set(seed, last);
    for (let i = 0; i < rects.length; i += 7) {
      const dx = rects[i] - x, dz = rects[i + 1] - z;
      if (Math.abs(dx * nx + dz * nz) > 1.2 || rects[i + 5] * nx + rects[i + 6] * nz < .9 || rects[i + 3] < y + 3 * k || rects[i + 2] > y + height + .2) continue;
      const t = dx * rx + dz * rz;
      taken.push([t - rects[i + 4] - .15, t + rects[i + 4] + .15]);
    }
    const chosen = wallAt?.(x + rx * width * bays / 2, z + rz * width * bays / 2, nx, nz);
    let door = null; // the bay nearest to a main entrance, with its distance
    for (let i = 0; i < bays; i++) {
      const bay = first + i * dir, mx = x + rx * (i + .5) * width, mz = z + rz * (i + .5) * width;
      let name;
      if (chosen?.[i]?.win === 'solid') continue;
      for (let k = 0; k < wide.length && !name; k += 3) if (Math.abs(wide[k] - mx) < 1 && Math.abs(wide[k + 1] - mz) < 1) name = wide[k + 2];
      const words = name ? [name] : WORDS[roomOf(seed, bay)];
      if (!words) continue;
      const [t, free] = gap(i * width + .35, (i + 1) * width - .35, taken);
      if (free < 1.5 || free < (width - .7) * .8) continue; // a real sign already names this shop
      const near = Math.min(...porches.map(([a, b, r]) => Math.hypot(x + rx * t - a, z + rz * t - b) - r));
      if (near < .5) { if (!door || near < door[0]) door = [near, t, free, bay]; continue; }
      const pick = Math.floor(sample(seed, bay, 43) * words.length);
      const word = name || words.map((_, j) => words[(pick + j) % words.length]).find(w => !last.includes(w));
      if (!word) continue;
      if (!name) { last.push(word); if (last.length > 5) last.shift(); }
      const look = geometry.userData?.cafe?.get(bayKey(f, i));
      if (look) { // converted house: small letters on the wall, or on both sides of a plate
        const n = [...word].length, out = .044 + PLATE.gap + PLATE.w / 2, at = i * width + PLATE.at(width, bay), px2 = x + rx * at + nx * out, pz2 = z + rz * at + nz * out;
        if (look.name !== 1) write(x + rx * t, z + rz * t, nx, nz, .085, word, Math.min(free, n * .4), y + 3.5 * k, .32 * k, !look.dark);
        if (look.name) for (const s of [-1, 1]) write(px2, pz2, rx * s, rz * s, .03, word, PLATE.w - .08, y + (PLATE.y + PLATE.h / 2 - .015) * k, .19 * k, !look.pale);
        count++;
        continue;
      }
      write(x + rx * t, z + rz * t, nx, nz, boardDepth(seed, bay) + .02, word, Math.min(free, [...word].length * .62), y + MIDDLE * k, LETTER * k, sample(seed, bay, 19) < .88, free);
      count++;
    }
    if (door) {
      const [, t, free, bay] = door;
      write(x + rx * t, z + rz * t, nx, nz, boardDepth(seed, bay) + .02, ENTRANCE, Math.min(free, 1.24), y + MIDDLE * k, LETTER * k, true);
      count++;
    }
    yield;
  }
  return count;
}
