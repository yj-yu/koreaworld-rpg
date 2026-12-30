// Rows of the standard dataset -> the reduced rows kept in data/enforcement-cameras/cameras.json.gz. Pure: no files.
// Codes: the portal lists the kinds as speed, signal, passage, illegal parking, other (1, 2, 3, 4, 99). The rows agree: 1 has the
// expressways and the section controls, 2 stands at crossroads, 4 has no speed limit. Some providers write 01 or 01+02.
// Protected areas: 1 older people, 2 children, 3 disabled people, 99 or empty none.
import { SIDO } from '../lib/power-plants-province.mjs';

export const FIELDS = ['lat', 'lon', 'kind', 'limit', 'zone', 'road', 'sido', 'section'];
export const SPEED = 1, SIGNAL = 2;
export const LIMITS = [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
const FULL = { 서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시', 경기: '경기도', 강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도', 전남: '전라남도', 경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도' };
const code = v => String(v ?? '').trim().replace(/^0+(?=\d)/, '');

export function kindOf(text) {
  const parts = String(text ?? '').split('+').map(code);
  return (parts.includes('1') ? SPEED : 0) | (parts.includes('2') ? SIGNAL : 0);
}
// Gwangju and South Jeolla report as one merged body: its five districts (gu) are Gwangju.
export function sidoOf(name, district) {
  if (name === '전남광주통합특별시') return SIDO.indexOf(/구$/.test(district || '') ? '광주' : '전남');
  return SIDO.findIndex(s => FULL[s] === name);
}
// 0 expressway, 1 national road, 2 any other
export const roadOf = name => name === '고속국도' ? 0 : name === '일반국도' ? 1 : 2;

// One raw row -> { row, id, date } or { drop: reason }
export function readRow(r) {
  const kind = kindOf(r.REGLT_SE);
  if (!kind) return { drop: 'parking, passage and other kinds' };
  const lat = Number(r.LATITUDE), lon = Number(r.LONGITUDE);
  if (!(lat > 33 && lat < 38.7 && lon > 124.5 && lon < 132)) return { drop: 'no usable position' };
  const sido = sidoOf(r.CTPRVN_NM, r.SIGNGU_NM);
  if (sido < 0) return { drop: 'unknown province' };
  const posted = Number(r.LMTT_VE), limit = LIMITS.includes(posted) ? posted : 0;
  if (!limit && !(kind & SIGNAL)) return { drop: 'speed camera without a usable limit' };
  const zone = Number(code(r.PRTCAREA_TYPE)), section = Number(code(r.REGLT_SCTN_LC_SE));
  return {
    id: String(r.MNLSS_REGLT_CAMERA_MANAGE_NO || '').trim(), date: String(r.REFERENCE_DATE || ''),
    row: [+lat.toFixed(6), +lon.toFixed(6), kind, limit, zone >= 1 && zone <= 3 ? zone : 0, roadOf(r.ROAD_KND), sido, section === 1 || section === 2 ? section : 0],
  };
}

// The police and a city often list one camera each under the same number: within 100 m the newer row stands.
const SAME = 100;
const apart = (a, b) => Math.hypot((a[0] - b[0]) * 110950, (a[1] - b[1]) * 88237);
export function reduce(raw) {
  const dropped = {}, byId = new Map(), kept = [], note = k => { dropped[k] = (dropped[k] || 0) + 1; };
  for (const r of raw) {
    const c = readRow(r);
    if (c.drop) { note(c.drop); continue; }
    const same = byId.get(c.id) || [], old = c.id && same.find(o => apart(o.row, c.row) <= SAME);
    if (old) { note('listed twice'); if (c.date > old.date) Object.assign(old, c); continue; }
    kept.push(c); same.push(c); byId.set(c.id, same);
  }
  const rows = kept.map(c => c.row).sort((a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; });
  const newest = kept.reduce((m, c) => c.date > m ? c.date : m, '');
  return { rows, dropped, newest };
}
