/** Shared by the offline packer and the optional search provider. */
export const kinds = {
  peak: '산', pass: '고개', viewpoint: '전망대', reservoir: '저수지',
  lake: '호수', spring: '샘', waterfall: '폭포', wetland: '습지',
  island: '섬', beach: '해변', harbour: '항구', ferry: '여객선터미널', cape: '곶',
};

export const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .normalize('NFC').toLowerCase().replace(/[^가-힣a-z0-9]/g, '');

export function prefix(s) {
  const key = normalize(s);
  if (/^[가-힣0-9]{2}/.test(key)) return key.slice(0, 2);
  if (/^[a-z]{4}/.test(key)) return key.slice(0, 4);
  return '';
}

export function pageFor(key) {
  let hash = 2166136261;
  for (const c of key) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return ((hash >>> 16 ^ hash) & 255).toString(16).padStart(2, '0');
}

// Keep a one-syllable borough such as 중구 intact. A full district can still
// qualify a name where the short form would be ambiguous.
export function districtKey(name, romanizeKo) {
  const stem = name.length > 2 ? name.replace(/[시군구]$/, '') : name;
  return normalize(romanizeKo(stem)).replace(/(?:gun|si|gu)$/, suffix =>
    /-(gun|si|gu)$/i.test(name) ? '' : suffix);
}

const provinceKeys = {
  강원: '강원특별자치도', 경기: '경기도', 경남: '경상남도', 경북: '경상북도',
  전북: '전북특별자치도', 전남: '전남광주통합특별시', 충남: '충청남도',
  충북: '충청북도', 제주: '제주특별자치도', 부산: '부산광역시', 대전: '대전광역시',
  대구: '대구광역시', 울산: '울산광역시', 인천: '인천광역시', 세종: '세종특별자치시',
};

const aliases = {
  봉우리: 'peak', 산봉우리: 'peak', 해수욕장: 'beach', 선착장: 'ferry',
  약수터: 'spring', 전망: 'viewpoint', 도서: 'island', 항: 'harbour',
  harbor: 'harbour', islands: 'island', beaches: 'beach', peaks: 'peak',
};

export function queryPlan(raw, romanizeKo) {
  const text = raw.normalize('NFC').trim().replace(/[().,]/g, ' ').trim();
  if (text.length > 80 || !/^[가-힣a-zA-ZÀ-ž0-9][가-힣a-zA-ZÀ-ž0-9\s'-]*$/.test(text)) return;
  const parts = text.split(/\s+/);
  const province = parts.length >= 3 && Object.hasOwn(provinceKeys, parts[0])
    ? provinceKeys[parts.shift()] : '';
  const last = normalize(parts.at(-1));
  const kind = parts.length === 2 && (Object.hasOwn(aliases, last) ? aliases[last]
    : Object.keys(kinds).find(k => kinds[k] === last || k === last));
  const region = parts.length > 1 && (kind || /^[가-힣]+[시군구]$/.test(parts[0]))
    ? parts.shift() : '';
  const name = normalize(parts.join(''));
  const district = kind ? districtKey(region, romanizeKo) : '';
  const key = kind ? district + '/' + kind : prefix(name);
  if (key) return { province, region, district, name, kind, key, page: pageFor(key) };
}
