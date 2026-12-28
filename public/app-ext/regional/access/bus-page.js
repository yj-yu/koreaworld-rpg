import { copyStop, REGIONS } from './plan.js';

// Hash rounded game metres. A lookup needs one page and no directory.
// Always verify the original name and both coordinates inside the page.
export const COUNT = 640;
export function bucket(x, z) {
  return ((Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) >>> 0) % COUNT;
}

export const stop = '버스 정류장';
const detail = stop + ', 추정 위치';
const goodNumber = s => typeof s === 'string' && s.trim() && s.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(s);

export function decodeBoard(rows, anchor) {
  if (!Array.isArray(rows) || rows.length > 256) throw Error('Invalid stop page');
  const [name, , , x, z] = copyStop(anchor);
  const hit = rows.find(r => Array.isArray(r) && r[0] === name && r[1] === x && r[2] === z);
  if (!hit) return [];
  const links = decodeLinks(hit[3], x, z);
  if (hit.length === 4) return links;
  const extra = hit[4];
  if (hit.length !== 5 || !Array.isArray(extra) || extra.length !== 2 ||
      !Number.isInteger(extra[0]) || !REGIONS[extra[0]]) throw Error('Invalid bus extension');
  const region = REGIONS[extra[0]];
  // A road arrival without ordinary shelter exits still uses its original
  // full board, which may include estimated directions and other variants.
  const source = anchor[6]?.bus;
  if (source && (!links.length || !source.startsWith(region + '/'))) return links;
  const road = decodeLinks(extra[1], x, z);
  if (!road.length || links.length + road.length > 40) throw Error('Invalid exit count');
  let count = 0;
  for (const link of links) count += link.lines.length;
  for (const exit of road) {
    const { row, lines, confirmed } = exit;
    const u = row[3], v = row[4];
    if (!(u % 8000) || !(v % 8000) || lines.length !== confirmed ||
        (count += lines.length) > 512) throw Error('Invalid route call');
    // Only a documented call with no shelter match can enter this column.
    const bus = region + '/' + Math.floor(u / 8000) + '_' + Math.floor(v / 8000);
    // Keep the retained stop and board arrays at their final sizes.
    exit.row = [row[0], detail, 'p', u, v, '', { bus, roadOnly: true }];
  }
  return links.length ? links.concat(road) : road;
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
    const lines = estimated.length ? known.concat(estimated) : known.slice();
    count += lines.length;
    if (!lines.length || count > 512) throw Error('Invalid line count');
    const row = copyStop([label, detail, 'p', x + dx, z + dz]);
    return { row, lines, confirmed: known.length };
  });
}
