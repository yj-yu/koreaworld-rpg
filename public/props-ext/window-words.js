// Vinyl words on the upper windows of shop buildings: academies, salons, billiard halls and study rooms advertise on the glass.
//   Who: a real tenant of the floor lends the kind at the end of its name. Every other word is a general trade word, an estimate, never a shop name.
//   Where: the second to fifth floor of walls with a shop front, on the windows that the wall really shows (faceWindows in facade-relief.js).
//   Shares, colours and styles are estimates after ordinary shopping streets. The words are flat quads of the floor signs, no draw call of their own.
import { CELL, FACE, faceWindows, sample, wallClass } from './facade-relief.js';

// A trade: how common it is on upper floors (estimate), its name, then what it writes on its other windows.
const TRADES = [[3, '당구장', '3쿠션', '포켓볼'], [4, '입시학원', '영어', '수학', '국어'], [2, '영어학원', '내신', '회화', '토익'], [2, '수학학원', '초등', '중등', '고등'],
  [2, '미술학원', '입시미술', '취미반'], [2, '피아노', '음악학원', '성인반'], [2, '네일', '속눈썹', '왁싱'], [2, '피부관리', '경락', '윤곽관리'], [2, '필라테스', '체형교정', '개인레슨'],
  [3, '헬스', 'PT', '다이어트'], [1, '요가', '명상'], [1, '댄스', '방송댄스', '키즈반'], [.4, '보컬', '녹음'], [2, '스터디카페', '24시간', '독서실'], [1, '만화카페', '보드게임'],
  [2, 'PC방', '24시간'], [3, '노래방', '코인노래방'], [2, '호프', '치킨', '생맥주'], [1, '주점', '안주', '막걸리'], [.6, '타로', '사주', '작명'], [1, '사진관', '증명사진', '여권사진'],
  [3, '미용실', '커트', '펌', '염색'], [.5, '탁구장', '레슨'], [2, '태권도', '줄넘기', '체육관'], [.4, '검도', '체육관'], [1, '공방', '도예', '가죽'], [2, '세무회계', '기장', '세무상담'],
  [1, '법무사', '등기', '상속'], [1, '여행사', '항공권'], [1, '마사지', '발마사지'], [1, '직업소개소', '간병', '파출']];
const ALL = TRADES.reduce((n, t) => n + t[0], 0);
// The trade at this share (0 to 1) of all, for the boards of floor-signs.js
export const tradeAt = share => { let i = 0; for (let left = share * ALL; i < TRADES.length - 1 && (left -= TRADES[i][0]) >= 0;) i++; return TRADES[i][1]; };
// Kind at the end of a real tenant's name: the word on its glass.
const KINDS = ['피부과', '성형외과', '정형외과', '이비인후과', '산부인과', '소아과', '치과', '한의원', '안과', '내과', '필라테스', '요가', '태권도', '당구', '네일', '헤어', '미용실', '학원', '스튜디오'];
export const kindOf = name => KINDS.find(k => name.includes(k));
const SHARE = [.62, .5, .38, .26]; // floors two to five
const INKS = ['#f1eee6', '#f1eee6', '#f1eee6', '#dcb650', '#b8433a', '#f1eee6', '#f1eee6'], BANDS = [['#e8e6df', '#1f3a66'], ['#e8e6df', '#26282b'], ['#303338', '#f1eee6'], ['#8f2320', '#f1eee6'], ['#24466f', '#f1eee6'], ['#e8e6df', '#a5231f']];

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

// Storeys and bays of a glass front (the painted grid of tower-fins.js) on this wall: { y, h, u, bay } of every full storey above the
// lobby, from the lowest up. y: foot of the storey, u: first upright along the wall, n: bays, bay: their width, odd: see below.
export function glassRows(F, wall) {
  const out = [];
  for (let o = 0; o < F.length; o += FACE) {
    if (F[o + 9] < 512 || F[o + 12] * wall.nx + F[o + 13] * wall.nz < .98 || Math.abs((F[o] - wall.ax) * wall.nx + (F[o + 1] - wall.az) * wall.nz) > .4) continue;
    const at = i => (F[o + i] - wall.ax) * wall.rx + (F[o + i + 1] - wall.az) * wall.rz, a = at(0), b = at(2), L = Math.abs(b - a), du = F[o + 7] - F[o + 6];
    if (L < 6 || Math.min(a, b) < -.5 || Math.max(a, b) > wall.len + .5 || Math.abs(du) < 3) continue;
    const bay = L / Math.abs(du), h = (F[o + 5] - F[o + 4]) / (F[o + 9] - F[o + 8]), first = (du > 0 ? Math.ceil(F[o + 6] - 1e-4) - F[o + 6] : F[o + 6] - Math.floor(F[o + 6] + 1e-4)) * bay;
    if (h < 2.6 || h > 6) continue;
    const n = Math.floor((L - first) / bay + 1e-3), u = b > a ? a + first : a - first - n * bay;
    // the uprights stand on even bays: 1 where the first field starts one bay later
    const odd = Math.abs(Math.round(F[o + 6] + du * Math.abs(u - a) / L)) % 2;
    for (let v = Math.max(Math.ceil(F[o + 8] - 1e-3), Math.floor(F[o + 9] / 512) * 512 + 17); v + 1 <= F[o + 9] + 1e-3; v++) out.push({ y: F[o + 4] + (v - F[o + 8]) * h, h, u, n, bay, odd });
  }
  return out.sort((p, q) => p.y - q.y);
}

// Clinics and schools in a glass tower: the real name on the glass of a floor of their own, never a made-up word.
//   The floor is an estimate, one name a floor from the third up. A name stands inside one field of two bays, between two uprights
//   (tower-fins.js), on two lines where it is long: whose it is, then what it is. All names of a wall share one column of fields.
const LONG = 11; // the list cuts names off at eleven letters: those only count with a whole kind at the end
const TAIL = /(소아청소년과|정신건강의학과|재활의학과|가정의학과|피부과|성형외과|정형외과|이비인후과|산부인과|소아과|치과|한의원|안과|내과|필라테스|태권도|헤어|어학원|학원|스튜디오)?(의원|병원|센터)?$/;
export function nameLines(name) {
  const at = name.length > 5 ? name.search(TAIL) : 0;
  return at > 1 && at < name.length - 1 ? [name.slice(0, at), name.slice(at)] : [name];
}
export function glassNames(rows, names, seed, taken = []) {
  const out = [], own = names.map(n => n.replace(/\s+/g, '')).filter(n => n.length > 2 && (n.length < LONG || /(의원|병원|학원|센터)$/.test(n)));
  let i = 0, last = -Infinity, column = -1;
  for (const r of rows.slice(1, 12)) {
    if (i >= own.length || i >= 6) break;
    if (r.y - last < r.h * .9 || i && sample(seed, i + Math.round(r.y), 97) < .3) continue; // an empty floor here and there
    const fields = Math.floor((r.n - r.odd) / 2), field = r.bay * 2;
    if (fields < 1) continue;
    if (column < 0 || column >= fields) column = Math.floor(sample(seed, 7, 61) * fields);
    const ink = ['#f6f3ea', '#f6f3ea', '#f6f3ea', '#1f4e98', '#c4302b'][Math.floor(sample(seed, i, 43) * 5)], rowsOf = nameLines(own[i]);
    const size = Math.min(.62, r.h * .17, field * .84 / Math.max(...rowsOf.map(w => w.length)));
    const y = r.y + r.h * .56, high = size * (rowsOf.length > 1 ? 1.2 : .5), t = r.u + (r.odd + column * 2 + 1) * r.bay;
    if (taken.some(o => t - field / 2 < o[1] && t + field / 2 > o[0] && y - high < o[3] && y + high > o[2])) continue;
    rowsOf.forEach((text, k) => out.push({ t, y: y + (rowsOf.length > 1 ? (.5 - k) * size * 1.3 : 0), w: text.length * size, h: size, text, ink }));
    last = r.y; i++;
  }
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
    let terms = real && (TRADES.find(t => t[1] === real)?.slice(1) || [real]), i = 0;
    if (!terms) {
      const first = tradeAt(pick(1)); i = TRADES.findIndex(t => t[1] === first);
      for (let k = 0; k < TRADES.length && used.has(i); k++) i = (i + 1) % TRADES.length;
      used.add(i); terms = TRADES[i].slice(1);
    }
    const word = terms[0];
    const letters = [...word], longest = Math.max(...terms.map(t => t.length)), ink = INKS[Math.floor(pick(2) * INKS.length)], style = pick(3), side = Math.min(...list.map(l => l[1]));
    // Places where the word fits on windows next to each other, with no board or wall between two letters
    const runs = side < .8 ? [] : list.map((_, k) => k).filter(k => k + letters.length <= list.length && list.slice(k + 1, k + letters.length).every(([t], j) => t - list[k + j][0] < 3.4));
    if (style < .45 && runs.length) {
      const from = runs[Math.floor(pick(4) * runs.length)], size = Math.min(1.1, side * .72, h * .6);
      letters.forEach((c, k) => out.push({ t: list[from + k][0], y: row.y0 + h * .52, w: size, h: size, text: c, ink }));
    } else if (style < .6) {
      // A strip of coloured film along the foot of some windows, the word on each
      const [film, print] = BANDS[Math.floor(pick(5) * BANDS.length)], reach = Math.min(list.length, 2 + Math.floor(pick(6) * 4)), from = Math.floor(pick(4) * (list.length - reach + 1));
      list.slice(from, from + reach).forEach(([t, w], k) => {
        const y = row.y0 + h * .17, tall = Math.min(.5, h * .28), size = Math.min(tall * .7, w * .84 / longest);
        out.push({ t, y, w: w * .96, h: tall, band: film });
        out.push({ t, y, w: w * .86, h: size, text: terms[k % terms.length], ink: print });
      });
    } else {
      // The name on one window, the services on every other one after it
      const from = Math.floor(pick(4) * 2) % list.length;
      for (let k = from, m = 0; k < list.length && m < 4; k += 2, m++) {
        const [t, w] = list[k];
        out.push({ t, y: row.y0 + h * .55, w: w * .86, h: Math.min(.55, w * .84 / longest), text: terms[m % terms.length], ink });
      }
    }
  }
  return out;
}
