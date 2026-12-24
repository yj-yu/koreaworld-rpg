// Vinyl words on the upper windows of shop buildings: academies, salons, billiard halls and study rooms advertise on the glass.
//   Who: a real tenant of the floor lends the kind at the end of its name. Every other word is a general trade word, an estimate, never a shop name.
//   Where: the second to fifth floor of walls with a shop front, on the windows that the wall really shows (faceWindows in facade-relief.js).
//   Shares, colours and styles are estimates after ordinary shopping streets. The words are flat quads of the floor signs, no draw call of their own.
import { CELL, FACE, faceWindows, sample, wallClass } from './facade-relief.js';

const TRADES = ['당구장', '학원', '영어', '수학', '미술', '피아노', '네일', '왁싱', '피부관리', '필라테스', '요가', '댄스', '보컬', '스터디카페', '독서실', '만화카페',
  '보드게임', 'PC방', '노래방', '호프', '주점', '타로', '사진관', '미용실', '탁구장', '태권도', '검도', '공방', '세무회계', '여행사', '마사지', '속눈썹'];
// Kind at the end of a real tenant's name: the word on its glass.
const KINDS = ['피부과', '성형외과', '정형외과', '이비인후과', '산부인과', '소아과', '치과', '한의원', '안과', '내과', '필라테스', '요가', '태권도', '당구', '네일', '헤어', '미용실', '학원', '스튜디오'];
export const kindOf = name => KINDS.find(k => name.includes(k));
const SHARE = [.62, .5, .38, .26]; // floors two to five
const INKS = ['#f6f3ea', '#f6f3ea', '#f2c832', '#d3322c', '#2360b8', '#f6f3ea'], BANDS = [['#c9332d', '#fbf8f2'], ['#1f5cae', '#fbf8f2'], ['#f2c62e', '#2a2320'], ['#22724a', '#fbf8f2'], ['#e8e5dc', '#1f4e98']];

// Windows of the wall that lie on this line, sorted into rows from the lowest up: { y0, y1, list: [[middle along the wall, width], ...] }.
export function windowRows(F, wall) {
  const rows = new Map();
  let seed = 0;
  const bx = wall.ax + wall.rx * wall.len, bz = wall.az + wall.rz * wall.len, cells = [];
  for (let cx = Math.floor((Math.min(wall.ax, bx) - .5) / CELL); cx <= Math.floor((Math.max(wall.ax, bx) + .5) / CELL); cx++)
    for (let cz = Math.floor((Math.min(wall.az, bz) - .5) / CELL); cz <= Math.floor((Math.max(wall.az, bz) + .5) / CELL); cz++) cells.push([cx, cz]);
  // The faces that cross these cells (F.by, made in facade-relief.js), or all of them
  const some = F.by ? new Set(cells.flatMap(([x, z]) => F.by.get(x + ',' + z) || [])) : Array.from({ length: F.length / FACE }, (_, i) => i * FACE);
  for (const o of some) {
    if (F[o + 12] * wall.nx + F[o + 13] * wall.nz < .98) continue;
    const at = (x, z) => (x - wall.ax) * wall.rx + (z - wall.az) * wall.rz, off = (F[o] - wall.ax) * wall.nx + (F[o + 1] - wall.az) * wall.nz;
    const a = at(F[o], F[o + 1]), b = at(F[o + 2], F[o + 3]);
    if (Math.abs(off) > .4 || Math.max(a, b) < .5 || Math.min(a, b) > wall.len - .5) continue;
    seed = F[o + 20];
    // Flats keep their windows clear.
    if (wallClass(F[o + 17], F[o + 18], F[o + 19], F[o + 10] >= 5000 ? F[o + 10] : 0, seed, F[o], F[o + 1], F[o + 4] - F[o + 10])[0] === 3) continue;
    for (const [cx, cz] of cells)
      faceWindows(F, o, cx * CELL, cz * CELL, (x, z, dx, dz, y0, y1, recess) => {
        const w = Math.hypot(dx, dz), t = at(x + dx / 2, z + dz / 2);
        if (!(recess > .05) || w < .7 || y1 - y0 < 1 || t - w / 2 < 0 || t + w / 2 > wall.len) return;
        const k = Math.round(y0 * 10), row = rows.get(k) || rows.set(k, { y0, y1, list: new Map() }).get(k);
        row.list.set(Math.round(t * 10), [t, w]); // a window on the edge of two cells comes twice
      });
  }
  const out = [...rows.values()].sort((a, b) => a.y0 - b.y0).map(r => ({ ...r, list: [...r.list.values()].sort((a, b) => a[0] - b[0]) }));
  out.seed = seed;
  return out;
}

// Middle heights of the solid wall between two rows of windows, the first above the lowest row, where boards belong. Heights above floor only.
export function bandsOf(rows, floor) {
  const up = rows.filter(r => r.y0 >= floor), out = [];
  for (let i = 1; i < up.length; i++) if (up[i].y0 - up[i - 1].y1 > .5) out.push((up[i].y0 + up[i - 1].y1) / 2);
  return out;
}

// Words and bands for the rows of one wall: { t, y, w, h, text, ink } and { t, y, w, h, band }. kinds: words of the real tenants, lowest first.
//   floor: height of the lowest row that counts, taken: [t0, t1, y0, y1] of boards on the wall.
export function windowWords(rows, seed, { floor = 0, taken = [], kinds = [] } = {}) {
  const out = [], own = [...kinds], used = new Set();
  const clear = (t, w, y0, y1) => !taken.some(o => t - w / 2 < o[1] && t + w / 2 > o[0] && y0 < o[3] && y1 > o[2]);
  let n = -1;
  for (const row of rows) {
    if (row.y0 < floor) continue;
    if (++n >= SHARE.length) break;
    const pick = k => sample(seed, n * 7 + k, 311);
    const real = own.shift();
    if (!real && pick(0) > SHARE[n]) continue;
    const h = row.y1 - row.y0, list = row.list.filter(([t, w]) => clear(t, w, row.y0, row.y1));
    if (!list.length) continue;
    let word = real, i = Math.floor(pick(1) * TRADES.length);
    for (let k = 0; !word && k < TRADES.length; k++) if (!used.has(TRADES[(i + k) % TRADES.length])) word = TRADES[(i + k) % TRADES.length];
    used.add(word);
    const letters = [...word], ink = INKS[Math.floor(pick(2) * INKS.length)], style = pick(3), side = Math.min(...list.map(l => l[1]));
    // Places where the word fits on windows next to each other, with no board or wall between two letters
    const runs = side < .8 ? [] : list.map((_, k) => k).filter(k => k + letters.length <= list.length && list.slice(k + 1, k + letters.length).every(([t], j) => t - list[k + j][0] < 3.4));
    if (style < .45 && runs.length) {
      const from = runs[Math.floor(pick(4) * runs.length)], size = Math.min(1.1, side * .72, h * .6);
      letters.forEach((c, k) => out.push({ t: list[from + k][0], y: row.y0 + h * .52, w: size, h: size, text: c, ink }));
    } else if (style < .75) {
      // A strip of coloured film along the foot of some windows, the word on each
      const [film, print] = BANDS[Math.floor(pick(5) * BANDS.length)], reach = Math.min(list.length, 2 + Math.floor(pick(6) * 4)), from = Math.floor(pick(4) * (list.length - reach + 1));
      for (const [t, w] of list.slice(from, from + reach)) {
        const y = row.y0 + h * .17, tall = Math.min(.5, h * .28), size = Math.min(tall * .7, w * .84 / letters.length);
        out.push({ t, y, w: w * .96, h: tall, band: film });
        out.push({ t, y, w: w * .86, h: size, text: word, ink: print });
      }
    } else {
      // The whole word on every other window
      const from = Math.floor(pick(4) * 2) % list.length;
      for (let k = from, m = 0; k < list.length && m < 4; k += 2, m++) {
        const [t, w] = list[k];
        out.push({ t, y: row.y0 + h * .55, w: w * .86, h: Math.min(.55, w * .84 / letters.length), text: word, ink });
      }
    }
  }
  return out;
}
