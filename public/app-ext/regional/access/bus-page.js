import { copyStop } from './plan.js';

// Hash rounded game metres. A lookup needs one page and no directory.
// Always verify the original name and both coordinates inside the page.
export const COUNT = 640;
export function bucket(x, z) {
  return ((Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) >>> 0) % COUNT;
}

export const stop = '버스 정류장';
const goodNumber = s => typeof s === 'string' && s.trim() && s.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(s);

export function decodeBoard(rows, anchor) {
  if (!Array.isArray(rows) || rows.length > 256) throw Error('Invalid stop page');
  const [name, , , x, z] = copyStop(anchor);
  const hit = rows.find(r => Array.isArray(r) && r[0] === name && r[1] === x && r[2] === z);
  if (!hit) return [];
  return decodeLinks(hit[3], x, z);
}

// Road calls have one additional destination cell. Both board formats
// share the safety checks and limits on stops and line numbers.
export function decodeLinks(links, x, z, road = false) {
  if (!Array.isArray(links) || links.length > 40) throw Error('Invalid stop links');
  let count = 0;
  return links.map(link => {
    if (!Array.isArray(link) || link.length !== (road ? 6 : 5)) throw Error('Invalid next stop');
    const [label, dx, dz, known, estimated] = link;
    if (!Number.isInteger(dx) || !Number.isInteger(dz) || (!dx && !dz) ||
        Math.abs(x + dx) > 450000 || Math.abs(z + dz) > 510000 ||
        !Array.isArray(known) || !Array.isArray(estimated) ||
        !known.every(goodNumber) || !estimated.every(goodNumber)) throw Error('Invalid bus link');
    const lines = known.concat(estimated);
    count += lines.length;
    if (!lines.length || count > 512) throw Error('Invalid line count');
    const row = copyStop([label, stop + ', 추정 위치', 'p', x + dx, z + dz]);
    return { row, lines, confirmed: known.length };
  });
}
