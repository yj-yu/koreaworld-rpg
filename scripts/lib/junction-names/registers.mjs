// Junction registers of local governments on data.go.kr that carry names and coordinates (all three pages state 이용허락범위 제한 없음).
// Download without a key: node scripts/bus/get.mjs 15063101 15110217 15084050
// The files list every signal or crossing, most of them under a working label (a school, a shop, "단" for a mid-block crossing), so only
// names that say they are a junction pass, and OpenStreetMap comes first where both know the place.
import { besselToLatLon } from '../bessel-tm.mjs';
import { LONGEST } from '../../../public/traffic-ext/junction-names/codec.js';

export const REGISTERS = [
  { id: '15063101', title: '충청남도_3차원공간정보_교차로', version: '2023-07-26', name: '교차로명', x: '엑스축좌표', y: '와이축좌표', toLatLon: besselToLatLon },
  { id: '15110217', title: '대전광역시_교차시설 현황', version: '2022-12-01', name: '교차로명', x: '경도', y: '위도' },
  { id: '15084050', title: '부산광역시_교통안전시설물정보(교차로 정보)', version: '2026-03-20', name: '교차로명', x: '경도', y: '위도' },
];
const NAME = /^[가-힣0-9 ]+(?:IC[가-힣0-9 ]*)?(?:[삼사오육칠네]거리|교차로|로터리|로타리)$/;
export const TAKEN = 80; // a register row this near a mapped name is the same junction (m)

export const registerName = raw => { const ko = String(raw || '').replace(/\s+/g, ' ').trim(); return NAME.test(ko) && [...ko].length <= LONGEST ? ko : ''; };

// UTF-8 when the bytes are valid UTF-8, else the Korean code page
export function decodeText(bytes) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('euc-kr').decode(bytes); }
}

export function csvRows(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; } else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') { row.push(cell.trim()); cell = ''; if (c === '\n') { rows.push(row); row = []; } } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell.trim()]);
  return rows;
}

// One register file to { ko, lon, lat }
export function parseRegister(register, text) {
  const [head, ...body] = csvRows(text), [name, x, y] = [register.name, register.x, register.y].map(k => {
    const i = head.indexOf(k);
    if (i < 0) throw Error(`${register.id}: no column ${k}`);
    return i;
  });
  const out = [];
  for (const r of body) {
    const ko = registerName(r[name]), a = Number(r[x]), b = Number(r[y]);
    if (!ko || !a || !b) continue;
    const [lat, lon] = register.toLatLon ? register.toLatLon(a, b) : [b, a];
    if (lat > 33 && lat < 39 && lon > 124 && lon < 132) out.push({ ko, lon, lat });
  }
  return out;
}

// Register rows that add a junction to the mapped ones: none within TAKEN, and not the same name within gap
export function newJunctions(mapped, rows, gap) {
  const same = (a, b) => a.ko.replace(/ /g, '') === b.ko.replace(/ /g, ''), cells = new Map(), key = (x, z) => Math.floor(x / 200) + ',' + Math.floor(z / 200);
  for (const m of mapped) { const k = key(m.x, m.z); (cells.get(k) || cells.set(k, []).get(k)).push(m); }
  return rows.filter(r => {
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const m of cells.get(key(r.x + i * 200, r.z + j * 200)) || []) {
      const d = Math.hypot(m.x - r.x, m.z - r.z);
      if (d <= TAKEN || d <= gap && same(m, r)) return false;
    }
    return true;
  });
}
