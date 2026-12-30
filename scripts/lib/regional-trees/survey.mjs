// Rows of the surveys -> trees { x, z, code } in the game's metres. No file access here.
import { korea, xz } from '../korea-cells.mjs';
import { tmToLatLon } from '../tm5186.mjs';
import { utmkToXZ } from '../road-projection.mjs';
import { speciesClass } from './species.mjs';

export const decode = bytes => { try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('euc-kr').decode(bytes); } };

// Records of a CSV as objects by its heading. A quote only opens a field at its start: the Daegu file has bare inch marks in the text.
export function* records(text) {
  let head = null, row = [], field = '', quoted = false;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (c === '"') quoted = false;
      else if (c === undefined) return; else field += c;
    } else if (c === '"' && !field) quoted = true;
    else if (c === ',') { row.push(field); field = ''; } else if (c === '\n' || c === undefined) {
      row.push(field.replace(/\r$/, '')); field = '';
      if (!head) head = row.map(h => h.replace(/^\ufeff/, '').trim());
      else if (row.length === head.length) yield Object.fromEntries(head.map((h, k) => [h, row[k].trim()]));
      row = [];
    } else field += c;
  }
}

// The two grids have ranges that do not meet, and some rows name the wrong one or none: the numbers decide. null: not a place in Korea
export function gridPlace(east, north) {
  if (east > 8e5 && east < 1.4e6 && north > 1.4e6 && north < 2.1e6) return utmkToXZ(east, north);
  if (east > 1.1e5 && east < 6.3e5 && north > 3e4 && north < 7.2e5) { const [lat, lon] = tmToLatLon(east, north); return xz(lon, lat); }
  return null;
}
const degrees = (lon, lat) => lat > 33 && lat < 38.7 && lon > 124.5 && lon < 131.2 && korea(lon, lat) ? xz(lon, lat) : null;
// '3종' or '미분류' says that a tree stands there and not which: no code, left out
const placed = (at, name) => { const code = at && speciesClass(name); return code ? { x: at[0], z: at[1], code } : null; };
export const TREE_ROWS = {
  forest: r => placed(gridPlace(+r.지역X좌표, +r.지역Y좌표), r.수종명.replace('미분류', '')),
  daegu: r => r.수목구분 === '가로수' && r.수목유형 === '교목' ? placed(degrees(+r.수목경도, +r.수목위도), r.수종) : null,
};
