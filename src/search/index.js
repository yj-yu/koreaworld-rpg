import './search.css';
import { mapPin } from './map-pin.js';
import { getSh, fmt, ldJ, svJ, assetUrl } from '../streamer.js';
import { romanizeKo } from '../road-name-roman.js';

const R = 6378137, P = Math.PI, D = P / 180, RD = R * D, _UI = getSh().ui, _SR = _UI.srch, CHO = _UI.map.cho;
const _RE = _SR.re.map(s => new RegExp(s, 'i'));
export const SEOUL_BOUNDS = { latMin: 37.41, latMax: 37.71, lonMin: 126.75, lonMax: 127.2 };
export const KOREA_BOUNDS = { latMin: 33.02, latMax: 43.1, lonMin: 124.1, lonMax: 131.97 };
const inB = (b, a, o) => a >= b.latMin && a <= b.latMax && o >= b.lonMin && o <= b.lonMax;
export const inSeoul = (a, o) => inB(SEOUL_BOUNDS, a, o);
export const inKorea = (a, o) => inB(KOREA_BOUNDS, a, o);
export const mercToWgs = (x, y) => ({ lon: x / 111319.4908, lat: (2 * Math.atan(Math.exp(y / R)) - P / 2) * 57.2957795 });
export const wgsToMerc = (a, o) => ({ mx: o * RD, my: Math.log(Math.tan(P / 4 + a * D / 2)) * R });
export const buildNaverMapUrl = (a, o, z = 16) => { const m = wgsToMerc(a, o); return `${_SR.url[0]}${m.mx.toFixed(2)},${m.my.toFixed(2)},${z}${_SR.url[1]}`; };
export const buildKakaoMapUrl = (a, o, n = 'SeoulWorld') => `${_SR.url[2]}${encodeURIComponent(n)},${a.toFixed(6)},${o.toFixed(6)}`;
export const toChoseong = s => s.replace(/[가-힣]/g, c => CHO[(c.charCodeAt(0) - 44032) / 588 | 0]);
const ltn = q => /[a-z]/i.test(q) && q.toLowerCase().replace(/[^a-z0-9]/g, '');
const matchTok = (t, tc, tk) => {
  if (!tk || t.includes(tk) || tc.includes(tk)) return true;
  if (!/[ㄱ-ㅎ]/.test(tk) || tk.length > t.length) return false;
  for (let i = 0; i <= t.length - tk.length; i++) {
    let ok = true;
    for (let j = 0; j < tk.length; j++) { const c = tk[j]; if (t[i + j] !== c && (c < 'ㄱ' || c > 'ㅎ' || tc[i + j] !== c)) { ok = false; break; } }
    if (ok) return true;
  }
  return false;
};
const matchesName = (name, cho, whole, query) => matchTok(name, cho, whole) ||
  query.includes(' ') && query.split(/\s+/).every(tk => matchTok(name, cho, tk));
const initialsFor = (name, query) => /[ㄱ-ㅎ]/.test(query) ? toChoseong(name) : '';
export const matchKorean = (t, q) => {
  const q0 = (q || '').toLowerCase().trim();
  if (!q0) return true;
  const t0 = (t || '').toLowerCase().replace(/\s+/g, '');
  return matchesName(t0, initialsFor(t0, q0), q0.replace(/\s+/g, ''), q0);
};
export const rankSearchMatch = (item, q, distKm = 0, enText = '') => {
  const st = item[2] === 's';
  // Opening the panel scans the nationwide index. Nonblank names all
  // match the empty prefix, including stations with the usual penalty.
  if (!q && item[2] !== 'a' && /\S/.test(item[0] || '')) return 1e6 + (st ? 5e5 : 0) + distKm;
  const query = (q || '').toLowerCase().trim(), qn = query.replace(/\s+/g, ''), ql = ltn(q);
  const n0 = (item[0] || '').toLowerCase().replace(/\s+/g, '');
  const rn = ql && (item.rm ??= ltn(romanizeKo(item[0] || '')) || ''), et = enText ? ltn(enText) || '' : '';
  if (n0 === qn || item[2] === 'a' && n0 === qn + '시' || (ql && (rn === ql || et === ql))) return distKm;
  // map.indexNames stores the province twice: "경상북도 청송군", "경상북도".
  // Keep the full label for disambiguation, but rank the municipality ahead
  // of facilities starting with its name. Don't turn 중구 into a hit for 중.
  if (qn && item[2] === 'a' && item[1] && item[0]?.startsWith(item[1] + ' ')) {
    const local = n0.slice(item[1].replace(/\s+/g, '').length);
    let target = qn;
    if (q.includes(' ')) {
      const parts = q.trim().split(/\s+/);
      if (parts.length === 2 && parts[0].length >= 2 && item[1].startsWith(parts[0])) target = parts[1];
    }
    if (target === local) return 2e5 + distKm;
    if (local.length >= 3 && /[시군]$/.test(local) && target === local.slice(0, -1)) return 3e5 + distKm;
  }
  // '광화문, 경복궁'처럼 묶인 명소도 각 이름이 일치하면 건물의 접두사보다 앞에 둔다.
  if (qn && n0.includes(',') && n0.split(',').includes(qn))
    return 5e5 + (item[1] ? 0 : 1e5) + Math.min(100, n0.length) * 1000 + distKm;
  const cho = initialsFor(n0, qn);
  if (n0.startsWith(qn) || cho.startsWith(qn) || (ql && (rn.startsWith(ql) || et.startsWith(ql)))) return 1e6 + (st ? 5e5 : 0) + distKm;
  if (matchesName(n0, cho, qn, query) || (ql && (rn.includes(ql) || et.includes(ql)))) return 2e6 + (st ? 2e5 : 0) + distKm;
  return 3e6 + distKm;
};

export function parseExternalMapInput(raw) {
  const t = (raw || '').trim(); if (!t) return null;
  let a, o, lb, m; const M = r => (m = t.match(r));
  const src = _SR.src[M(/naver/i) ? 0 : M(/kakao/i) ? 1 : M(/google/i) ? 2 : 3];
  const pin = mapPin(t);
  if (pin === null) return null;
  if (pin) [a, o] = pin;
  else if (M(_RE[0])) [, lb, a, o] = m;
  else if (M(_RE[1])) o = 127 + (m[1] - 5e5) / 220594, a = 38 + (m[2] - 125e4) / 277475;
  else if (M(_RE[2])) [, a, o] = m;
  else if (M(_RE[3]) && (a = m[1], M(_RE[4]))) o = m[1];
  else return null;
  a = +a; o = +o; lb ||= M(_RE[5])?.[1];
  if (!pin && a > 1e3) ({ lat: a, lon: o } = mercToWgs(a, o));
  else if (a > 120 && o <= KOREA_BOUNDS.latMax) [a, o] = [o, a];
  try { lb &&= decodeURIComponent(lb.replace(/\+/g, ' ')); } catch {}
  const ok = inKorea(a, o);
  return a + o ? { ok, outOfBounds: !ok, inSeoul: inSeoul(a, o), lat: a, lon: o, label: lb || src, source: src } : null;
}

const mkJ = (s, la, lo, d) => s.split('|').map((n, k) => [n, la[k] / d, lo[k] / d]);
export const QUICK_JUMPS = mkJ(..._SR.qJ);
export const KOREA_QUICK_JUMPS = mkJ(..._SR.kJ);
const NORTH_JUMPS = mkJ(..._SR.nJ);
export const formatShareLocation = (n, a, o) => `${n || 'SeoulWorld'} (${a.toFixed(4)},${o.toFixed(4)}) ${buildNaverMapUrl(a, o)}`;

// 검색 창 본체는 번들 밖 public/app-ext/search.js (번들 줄이기 2026-12-18). 게임은 loadSearchBody() 를 기다린 뒤 만들고, node 테스트는 여기서 미리 받는다
const appExtUrl = n => (globalThis.process?.versions?.node ? import.meta.url.replace(/\/src\/.*$/, '/public/app-ext/') + n : new URL('app-ext/' + n, document.baseURI).href);
const loadGuide = () => import(/* @vite-ignore */ appExtUrl('north-guide.js'));
let B, bP;
export const loadSearchBody = () => (bP ||= import(/* @vite-ignore */ appExtUrl('search.js')).then(m => (B = m.default({ getSh, fmt, ldJ, svJ, romanizeKo, matchTok, toChoseong, parseExternalMapInput, rankSearchMatch, inKorea, QUICK_JUMPS, KOREA_QUICK_JUMPS, NORTH_JUMPS, loadGuide, assetUrl }))));
if (!import.meta.env?.PROD) await loadSearchBody();
export function createSearchManager(o) { return B.createSearchManager(o); }
