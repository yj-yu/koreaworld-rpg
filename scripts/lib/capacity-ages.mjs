// Age proportions in the resident register are district observations.
// Weighting districts by estimated housing capacity gives a tile estimate.
import { readFileSync } from 'node:fs';

const source = new URL('../../data/social/korea-sigungu-age-2026-11.json', import.meta.url);
const provinces = {
  11: '서울', 12: '전남광주', 26: '부산', 27: '대구', 28: '인천', 30: '대전',
  31: '울산', 36: '세종', 41: '경기', 43: '충북', 44: '충남', 47: '경북',
  48: '경남', 50: '제주', 51: '강원', 52: '전북',
};

export function ageRegister(input = JSON.parse(readFileSync(source))) {
  const { cols, rows } = input;
  const young = cols.indexOf('age0_14'), senior = cols.indexOf('age65p');
  if (!input.source.includes('2026년 11월') || cols.slice(0, 3).join() !== 'code5,name,total' ||
      young < 3 || senior < 3) throw Error('Unexpected capacity age register');
  const byName = new Map(), seen = new Set();
  let seoul;
  for (const row of rows) {
    const [code, name, total] = row, children = row[young], older = row[senior];
    const province = provinces[code.slice(0, 2)];
    if (!province || !/^\d{5}$/.test(code) || seen.has(code)) throw Error('Invalid age code ' + code);
    seen.add(code);
    if (![total, children, older].every(Number.isSafeInteger) ||
        total <= 0 || children < 0 || older < 0 || children + older > total) {
      throw Error('Invalid age counts for ' + name);
    }
    if (code === '11000' && name === '서울특별시') seoul = [total, children, older];
    // City totals include administrative wards. Never add their counts to
    // the city again. Only the jurisdiction selected by the SGIS join is read.
    if (code.endsWith('000') || province === '서울') continue;
    const key = province + ' ' + name;
    if (byName.has(key)) throw Error('Duplicate age district ' + key);
    byName.set(key, { young: children / total, senior: older / total });
  }
  if (!seoul?.[1] || !seoul[2]) throw Error('Missing Seoul age reference');
  return { byName, seoul };
}

export function capacityAges({ byName, seoul } = ageRegister()) {
  const tiles = new Map();
  return {
    add(key, district, residents) {
      if (!residents) return;
      let group = tiles.get(key);
      if (!group) {
        group = { residents: 0, known: 0, young: 0, senior: 0 };
        tiles.set(key, group);
      }
      group.residents += residents;
      const record = byName.get(district);
      if (!record) return;
      group.known += residents;
      group.young += residents * record.young;
      group.senior += residents * record.senior;
    },
    encode(index, audit) {
      // The three bytes per tile are young and senior shares of known
      // residents in units of 1/255, then the fraction with a known district.
      const bytes = Buffer.alloc(index.length / 2 * 3);
      let covered = 0, known = 0, residents = 0;
      for (let i = 0, j = 0; i < index.length; i += 2, j += 3) {
        const group = tiles.get(index[i] + '_' + index[i + 1]);
        if (!group) continue;
        residents += group.residents;
        if (!group.known) continue;
        known += group.known;
        covered++;
        bytes[j] = Math.round(255 * group.young / group.known);
        bytes[j + 1] = Math.round(255 * group.senior / group.known);
        bytes[j + 2] = Math.round(255 * group.known / group.residents);
      }
      const result = { v: 1, seoul, data: bytes.toString('base64') };
      if (audit) Object.assign(audit, {
        ageTiles: covered, knownResidents: known, unverifiedResidents: residents - known,
        ageBytes: Buffer.byteLength(JSON.stringify(result)),
      });
      return result;
    },
  };
}
