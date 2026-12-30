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

// Atlas camping uses a separate bounded page instead of the OSM prefix page.
export const campPage = key => String(parseInt(pageFor(key), 16) & 7);

export const provinceKeys = {
  강원: '강원특별자치도', 경기: '경기도', 경남: '경상남도', 경북: '경상북도',
  전북: '전북특별자치도', 전남: '전남광주통합특별시', 충남: '충청남도',
  충북: '충청북도', 제주: '제주특별자치도', 부산: '부산광역시', 대전: '대전광역시',
  대구: '대구광역시', 울산: '울산광역시', 인천: '인천광역시', 세종: '세종특별자치시',
};

const aliases = {
  캠핑장: 'camp', 야영장: 'camp', 캠핑: 'camp', camping: 'camp', campground: 'camp', campgrounds: 'camp', campsite: 'camp', campsites: 'camp',
  봉우리: 'peak', 산봉우리: 'peak', 해수욕장: 'beach', 선착장: 'ferry',
  약수터: 'spring', 전망: 'viewpoint', 도서: 'island', 항: 'harbour',
  harbor: 'harbour', beaches: 'beach', ferries: 'ferry', harbors: 'harbour', passes: 'pass',
};

// Districts in the nature pages. Match complete tokens only so ordinary
// multiword names still use their name prefix. Checked against the pack.
export const districts = `가평군 강릉시 강서구 강진군 강화군 거제시 거창군 검단구 경산시 경주시 계룡시 계양구 고령군 고성군 고양시
고창군 고흥군 곡성군 공주시 과천시 광명시 광산구 광양시 광주시 괴산군 구례군 구리시 구미시 군산시 군위군
군포시 금산군 금정구 기장군 김제시 김천시 김포시 김해시 나주시 남구 남동구 남양주시 남원시 남해군 논산시
단양군 달서구 달성군 담양군 당진시 대덕구 동구 동두천시 동래구 동해시 목포시 무안군 무주군 문경시 미추홀구
밀양시 보령시 보성군 보은군 봉화군 부산진구 부안군 부여군 부천시 부평구 북구 사상구 사천시 사하구 산청군
삼척시 상주시 서구 서귀포시 서산시 서천군 서해구 성남시 성주군 세종시 속초시 수성구 수영구 수원시 순창군
순천시 시흥시 신안군 아산시 안동시 안산시 안성시 안양시 양구군 양산시 양양군 양주시 양평군 여수시 여주시
연수구 연제구 연천군 영광군 영덕군 영도구 영동군 영암군 영양군 영월군 영종구 영주시 영천시 예산군 예천군
오산시 옥천군 옹진군 완도군 완주군 용인시 울릉군 울주군 울진군 원주시 유성구 음성군 의령군 의성군 의왕시
의정부시 이천시 익산시 인제군 임실군 장성군 장수군 장흥군 전주시 정선군 정읍시 제물포구 제주시 제천시 중구
증평군 진도군 진안군 진주시 진천군 창녕군 창원시 천안시 철원군 청도군 청송군 청양군 청주시 춘천시 충주시
칠곡군 태백시 태안군 통영시 파주시 평창군 평택시 포천시 포항시 하남시 하동군 함안군 함양군 함평군 합천군
해남군 해운대구 홍성군 홍천군 화성시 화순군 화천군 횡성군`.split(/\s+/);
const localities = new Map();
const romanized = new WeakMap();
for (const label of districts) {
  localities.set(label, label);
  if (label.length > 2) localities.set(label.slice(0, -1), label);
}

function locality(token, romanizeKo) {
  if (localities.has(token)) return localities.get(token);
  if (!romanizeKo || !/^[a-z-]+$/i.test(token)) return;
  let names = romanized.get(romanizeKo);
  if (!names) {
    names = new Map();
    for (const label of districts) {
      const stem = districtKey(label, romanizeKo);
      const suffix = { 시: 'si', 군: 'gun', 구: 'gu' }[label[label.length - 1]];
      names.set(stem, label);
      if (label.length > 2) names.set(stem + suffix, label);
    }
    romanized.set(romanizeKo, names);
  }
  return names.get(normalize(token));
}

function category(token) {
  const key = normalize(token);
  return Object.prototype.hasOwnProperty.call(aliases, key) ? aliases[key]
    : Object.keys(kinds).find(k => kinds[k] === key || k === key || (!/[sy]$/.test(k) && k + 's' === key));
}

const provinces = new Map(Object.entries(provinceKeys));
for (const name of Object.values(provinceKeys)) provinces.set(name, name);
for (const [alias, key] of Object.entries({
  강원도: '강원', 전라북도: '전북', 전라남도: '전남', 제주도: '제주',
})) provinces.set(alias, provinceKeys[key]);

// Recognise only an entire district plus a category. Short forms without
// the administrative suffix might instead be names of individual sights.
function districtTokens(parts, romanizeKo) {
  if (parts.length === 1 || (parts.length === 2 && provinces.has(parts[0]))) {
    const joined = /^([가-힣]+[시군구])([가-힣]+)$/.exec(parts[parts.length - 1]);
    if (joined && localities.get(joined[1]) === joined[1]) {
      // Short boroughs can also begin real names such as 동구산 and 동구섬.
      if (parts.length === 1 && joined[1].length === 2 && joined[2].length === 1) return;
      const kind = category(joined[2]);
      if (kind && (kind !== 'camp' || /^(캠핑장|야영장)$/.test(joined[2]))) {
        parts.splice(-1, 1, joined[1], joined[2]);
      }
    }
    return;
  }
  // English searches may explicitly distinguish the two Goseong counties.
  // Parse the province only in a district category query, never in a name.
  if (parts.length < 3 || parts.length > 5 || !romanizeKo) return;
  const first = /^city$/i.test(parts[1]) ? '' : englishProvince(parts[0]), last = englishProvince(parts[parts.length - 1]);
  const province = first || last;
  const begin = first ? 1 : 0, end = parts.length - (!first && last ? 1 : 0);
  const reverse = /^in$/i.test(parts[begin + 1]);
  const district = parts[begin + (reverse ? 2 : 0)];
  const type = parts[reverse ? begin : end - 1];
  const width = end - begin - (reverse ? 2 : 1);
  if (!/^[a-z]+$/i.test(type) || !category(type) || !/^[a-z-]+$/i.test(district)) return;
  const label = locality(district, romanizeKo);
  if (!label) return;
  if (width === 2) {
    const suffix = parts[reverse ? end - 1 : begin + 1].toLowerCase();
    const word = label.endsWith('군') ? 'county' : label.endsWith('시') ? 'city' : 'district';
    if (word !== suffix || districtKey(label, romanizeKo) !== district.toLowerCase()) return;
  } else if (width !== 1 || !province) return;
  parts.splice(0, parts.length, label, type);
  if (province) parts.unshift(province);
}

function englishProvince(token) {
  switch (token.toLowerCase().replace(/-do$/, '')) {
    case 'gangwon': return '강원';
    case 'gyeonggi': return '경기';
    case 'chungnam': case 'chungcheongnam': return '충남';
    case 'chungbuk': case 'chungcheongbuk': return '충북';
    case 'jeonnam': case 'jeollanam': return '전남';
    case 'jeonbuk': case 'jeollabuk': return '전북';
    case 'gyeongnam': case 'gyeongsangnam': return '경남';
    case 'gyeongbuk': case 'gyeongsangbuk': return '경북';
    case 'jeju': return '제주';
  }
}

export function queryPlan(raw, romanizeKo) {
  // Some source names contain paired Korean labels or a final backslash.
  // Only accept separators inside a Korean label, never URL paths.
  if (raw.length > 240) return;
  const text = raw.normalize('NFC').replace(/([가-힣])(?:\(|\s*\/\s*)(?=[가-힣])/g, '$1')
    .replace(/([가-힣])\\(?=\s|$)/g, '$1').replace(/[().,]/g, ' ').trim();
  if (text.length > 80 || !/^[가-힣a-zA-ZÀ-ž0-9][가-힣a-zA-ZÀ-ž0-9\s'-]*$/.test(text)) return;
  const parts = text.split(/\s+/);
  districtTokens(parts, romanizeKo);
  let province = '', region = '';
  // A place can itself be a district stem ("안산 옹진군"). Prefer the
  // explicit district over an abbreviated name at the opposite end.
  if (parts.length > 1 && localities.get(parts[parts.length - 1]) === parts[parts.length - 1]
      && localities.get(parts[0]) !== parts[0] && (parts.length === 2 || !localities.has(parts[1]))) {
    region = parts.pop();
  }
  // With an explicit trailing district, the preceding words belong to
  // the name, including a leading city in names like 부산 제1수원지.
  if (!region && parts.length > 1) {
    // Keep "제주 해변" as a district lookup, including its existing page key.
    if (provinces.has(parts[0]) && (parts.length > 2 || !category(parts[1]))) {
      province = provinces.get(parts.shift());
    } else if (parts.length > 2 && provinces.has(parts[parts.length - 1])) {
      province = provinces.get(parts.pop());
    }
  }
  if (!region && parts.length > 1) {
    region = locality(parts[0], romanizeKo);
    if (region) parts.shift();
    else {
      region = locality(parts[parts.length - 1], romanizeKo);
      if (region) parts.pop();
    }
  }
  if (region && parts.length > 1 && /^in$/i.test(parts[parts.length - 1])) parts.pop();
  const kind = region && parts.length === 1 && category(parts[0]);
  const name = normalize(parts.join(''));
  const district = kind ? districtKey(region, romanizeKo) : '';
  const key = kind ? district + '/' + kind : prefix(name);
  if (key) return { province, region, district, name, kind, key, page: kind === 'camp' ? campPage(key) : pageFor(key) };
}
