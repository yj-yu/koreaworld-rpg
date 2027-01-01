// The KHS register already used by scripts/heritage-kr/bake.mjs. That bake
// suppresses geometry near a hand-built landmark to avoid drawing it twice.
// Search still needs the registered name and point, not the model's centroid.
import { readCsv } from '../heritage-kr/csv.mjs';
import { modelled } from '../heritage-kr/ground.mjs';
import { CLASSES, monuments } from '../heritage-kr/monuments.mjs';
import { addUnique } from './attractions.mjs';

const source = new URL('../../data/heritage/khs-sites.csv', import.meta.url);
const classes = new Set([...CLASSES, '시도등록문화유산', '사적 및 명승', '국가무형유산', '시도무형유산']);
const decimal = /^\d+(?:\.\d+)?$/;

function regional(row, index) {
  const { name, province, province_code: code, lat, lon } = row;
  if (typeof name !== 'string' || !/[가-힣]/.test(name) || /[\p{Cc}\p{Cf}]/u.test(name) ||
      !classes.has(row.class) || !/^\d{13}$/.test(row.number) || !/^\d{2}$/.test(row.kind_code) ||
      !province || !/^\d{2}$/.test(code) || !decimal.test(lat) || !decimal.test(lon) ||
      !(lat > 33 && lat < 38.7 && lon > 124 && lon < 132)) {
    throw Error('Invalid KHS register row ' + (index + 2));
  }
  return !province.startsWith('서울') && code !== '11';
}

export function* modelledSites(register = readCsv(source), models = modelled()) {
  if (!Array.isArray(register) || !register.length) throw Error('Missing KHS register');
  // Classify and thin the full register first. Nearby ordinary sites must
  // still count towards the limit at crowded addresses. The caller gives
  // existing cultural destinations and baked tiles priority over this list.
  const { rows } = monuments(register.filter(regional), { covers: () => false });
  const accept = addUnique();
  for (const site of rows) {
    const { x, z } = site;
    if (site.kind === 'tree' || !models.covers(x, z, site.name)) continue;
    const name = site.name.normalize('NFC').replace(/<([^<>]+)>/g, '($1)')
      .replace(/[\u00b7\u2013\u2014]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!/[가-힣]/.test(name) || name.length > 100 || /[<>]/.test(name) ||
        !Number.isFinite(x) || !Number.isFinite(z)) throw Error('Invalid modelled KHS site');
    const point = { name, x, z, kind: 'monument', source: 'khs' };
    if (accept(point)) yield point;
  }
}
