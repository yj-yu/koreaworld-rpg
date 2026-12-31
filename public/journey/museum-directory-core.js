import { directoryTerms, districtMatch, provinces, nearestProvince } from './heritage-directory-core.js';

// These are words in published names, not a classification supplied by
// the register. Keep every applicable filter, including the fallback.
export const themes = [
  ['art', '미술과 갤러리', 'Art and galleries', /미술|갤러리|아트센터|아트뮤지엄|조각관/],
  ['history', '역사와 민속', 'History and folklore', /역사|유물|민속|선사|고고|유적|향토|고인돌/],
  ['science', '과학과 자연', 'Science and nature', /과학|천문|자연사|우주|공룡|곤충|화석|생태|지질/],
  ['memory', '기념과 추모', 'Memorials', /기념관|기념전시|기념박물관|추모관/],
  ['literature', '문학', 'Literature', /문학|시인기념관/],
  ['children', '어린이', 'Children', /어린이|아동/],
  ['other', '그 밖의 이름', 'Other names'],
];

// Facility words and operator codes in the national museum register.
// The compact integer travels with its provincial page. Decode labels and
// dates only for the six visible cards, with no nationwide client lookup.
export const operators = [
  ['국립','National'],
  ['공립','Local public'],
  ['사립','Private'],
  ['대학','University'],
];
export const facilities = [
  ['parking','주차장','Parking'],
  ['wc','화장실','Restrooms'],
  ['nursing','수유실','Nursing room'],
  ['cafe','카페','Cafe'],
  ['rest','휴게 공간','Rest area'],
  ['locker','물품 보관','Storage'],
  ['shop','기념품점','Gift shop'],
  ['experience','체험 공간','Activity room'],
  ['library','도서실, 자료실','Reading room'],
  ['auditorium','강당, 공연장','Auditorium'],
  ['accessibleWC','장애인 화장실','Accessible toilet'],
  ['reservedParking','장애인 주차구역','Accessible parking'],
  ['lift','승강기','Lift'],
  ['wheelchairLift','휠체어 리프트','Wheelchair lift'],
  ['wheelchairLoan','휠체어 대여','Wheelchair loan'],
  ['wheelchairService','휠체어 제공','Wheelchair provision'],
];

export const day = 86400000;
export const since = Date.UTC(2019,0,1);
// Bits 0..1: operator, 2..11: explicit facilities, 12+: days since 2019.
const lastDay = (Date.UTC(2026,11,31)-since)/day;
const days = code=>Math.floor(code/4096);
export const validFacts = code=>Number.isSafeInteger(code) && code>0 &&
  days(code)>0 && days(code)<=lastDay;
export const operator = code=>code & 3;
// Only decoded rows use bits 24..29. Older clients can still read the
// unchanged facts array and ignore the optional row-indexed register notes.
export const amenities = code=>((code>>2)&1023) | ((code>>>24)<<10);

function validMobility(data) {
  if (data.mobility===undefined) return true;
  const extra = data.mobility;
  return data.facts && extra!==null && typeof extra==='object' && !Array.isArray(extra) &&
    Object.keys(extra).every(key=>/^(0|[1-9][0-9]*)$/.test(key) && Number(key)<data.rows.length &&
      Number.isInteger(extra[key]) && extra[key]>0 && extra[key]<64);
}

export function describe(code,en) {
  const stamp = new Date(since+days(code & 0xffffff)*day).toISOString().slice(0,10);
  const mask = amenities(code);
  const labels = [];
  for (let i=0;i<((code>>>24) ? facilities.length : 10);i++) {
    if (mask & 1<<i) labels.push(facilities[i][en?2:1]);
  }
  const type = operators[operator(code)][en?1:0];
  return [type,stamp,...labels].join(' / ');
}

export const sources = [
  ['경기', new URL('../data/museum-local/gg.json', import.meta.url)],
  ['강원', new URL('../data/museum-local/gw.json', import.meta.url)],
  ['충북', new URL('../data/museum-local/cb.json', import.meta.url)],
  ['충남', new URL('../data/museum-local/cn.json', import.meta.url)],
  ['전북', new URL('../data/museum-local/jb.json', import.meta.url)],
  ['전남', new URL('../data/museum-local/jn.json', import.meta.url)],
  ['경북', new URL('../data/museum-local/gb.json', import.meta.url)],
  ['경남', new URL('../data/museum-local/gn.json', import.meta.url)],
  ['제주', new URL('../data/museum-local/jj.json', import.meta.url)],
].map(([key,url])=>[key,provinces.find(row=>row[0]===key)[1],url]);

sources.push(
  ['부산','Busan',new URL('../data/museum-local/bs.json',import.meta.url)],
  ['대구','Daegu',new URL('../data/museum-local/dg.json',import.meta.url)],
  ['광주','Gwangju',new URL('../data/museum-local/gj.json',import.meta.url)],
  ['대전','Daejeon',new URL('../data/museum-local/dj.json',import.meta.url)],
  ['울산','Ulsan',new URL('../data/museum-local/us.json',import.meta.url)],
  ['세종','Sejong',new URL('../data/museum-local/sj.json',import.meta.url)],
  ['인천','Incheon',new URL('../data/museum-local/ic.json',import.meta.url)],
);

export function museumRegion(cities, position, cityAt) {
  const city = cityAt?.(position.x,position.z);
  // City ids distinguish 광주 from 경기 광주시.
  if (city && sources.some(([key])=>key===city.id)) return city.id;
  return nearestProvince(cities,position,()=>city);
}

export function themeMask(name) {
  const words = name.replace(/\s/g,'');
  let bits = 0;
  for (let i=0;i<themes.length-1;i++) {
    if (themes[i][3].test(words)) bits |= 1<<i;
  }
  return bits || 1<<(themes.length-1);
}

const fold = s=>s.normalize('NFC').toLowerCase().replace(/[\s'()-]/g,'');
const label = s=>typeof s==='string' && s.trim() && s.length<=72 && !/[<>\p{Cc}\p{Cf}]/u.test(s);

// Only translate the names on visible cards or needed for a search.
// The open list owns these values. No cross-province or global cache.
class MuseumLabel {
  #label;
  #search;

  constructor(name) {
    this.name = name;
  }

  get en() { return this.#label ??= this.translate(this.name); }
  get search() { return this.#search ??= fold(this.en); }
}

class MuseumDistrict extends MuseumLabel {
  constructor(name,translate) {
    super(name);
    this.translate = translate;
  }
}

class Museum extends MuseumLabel {
  translate(name) { return this.area.translate(name); }

  constructor(name,area,facts,x,z,position) {
    super(name);
    this.ward = null;
    this.area = area;
    this.facts = facts;
    this.x = x;
    this.z = z;
    this.distance = Math.hypot(x-position.x,z-position.z);
    this.mask = themeMask(name);
    this.local = /[A-Za-z]/.test(name) ? fold(name) : null;
  }
}

// A province or lower ward qualifies a city only at a token boundary.
// A literal name such as 부천시립박물관 must never lose its first syllables.
const provinceNames = {
  경기도:'경기', 강원도:'강원', 강원특별자치도:'강원', 전북특별자치도:'전북',
  전라북도:'전북', 전라남도:'전남', 전남광주통합특별시:'전남', 경상북도:'경북',
  경상남도:'경남', 충청북도:'충북', 충청남도:'충남', 제주특별자치도:'제주',
};
function museumAddress(query,rows) {
  if (query.length < 5 || !/[시군]\s/.test(query)) return null;
  const parts = query.trim().split(/\s+/);
  const region = provinceNames[parts[0]];
  const city = parts[region ? 1 : 0];
  if (!city || !/^[가-힣]{1,7}[시군]$/.test(city)) return null;
  const start = region ? 2 : 1;
  // A suffix alone is not evidence of a ward. Preserve 연구 and other literal title words.
  const next = parts[start];
  const ward = next?.endsWith('구') && rows.some(row=>row.ward===next && row.area.name===city) ? next : '';
  if (!region && !ward) return null;
  return {city,ward,region,query:parts.slice(ward ? start+1 : start).join(' ')};
}

function assignWards(rows,wards) {
  if (wards===undefined) return;
  if (!wards || typeof wards!=='object' || Array.isArray(wards)) throw Error('Invalid museum wards');
  for (const [ward,list] of Object.entries(wards)) {
    if (!/^[가-힣]{1,5}구$/.test(ward) || !Array.isArray(list) || !list.length) throw Error('Invalid museum ward');
    for (const i of list) {
      if (!Number.isInteger(i) || !rows[i]?.area.name.endsWith('시') || rows[i].ward) throw Error('Invalid museum ward index');
      rows[i].ward = ward;
    }
  }
}

export function museumRows(data,province,position,toXZ,english) {
  if (data?.v!==1 || data.province!==province || !Array.isArray(data.rows) ||
      !data.rows.length || data.rows.length>180 ||
      (data.facts!==undefined && (!Array.isArray(data.facts) || data.facts.length!==data.rows.length ||
        !data.facts.every(validFacts))) || !validMobility(data)) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown museum file');
  }
  const provincial = provinces.some(([key])=>key===province);
  const pattern = provincial ? /^[가-힣]+[시군]$/ : province==='세종' ? /^세종시$/ : /^[가-힣]+[구군]$/;
  const districts = new Map();
  const pins = new Set();
  const rows = data.rows.map((record,i)=>{
    if (!Array.isArray(record) || record.length!==4) throw Error('Unexpected museum row');
    const [district,name,lat,lon] = record;
    if (!label(name) || !label(district) || !pattern.test(district) ||
        !Number.isFinite(lat) || lat<=33 || lat>=39 || !Number.isFinite(lon) || lon<=124 || lon>=132) {
      throw Error('Invalid museum location');
    }
    const [x,z] = toXZ(lat,lon);
    const pin = Math.round(x)+','+Math.round(z);
    if (!Number.isFinite(x) || !Number.isFinite(z) || pins.has(pin)) throw Error('Invalid museum pin');
    pins.add(pin);
    let area = districts.get(district);
    if (!area) {
      districts.set(district,area=new MuseumDistrict(district,english));
    }
    let code = data.facts?.[i];
    if (data.mobility && Object.prototype.hasOwnProperty.call(data.mobility,i)) {
      code |= data.mobility[i]<<24;
    }
    return new Museum(name,area,code,x,z,position);
  });
  assignWards(rows,data.wards);
  return rows.sort((a,b)=>a.distance-b.distance);
}

export function findMuseums(rows,{query='',province,district,theme,owner='',feature=''}={}) {
  if (owner!=='' && !/^[0-3]$/.test(owner) || feature!=='' && !/^(?:[0-9]|1[0-5])$/.test(feature)) return [];
  const scope = province && museumAddress(query,rows);
  if (scope) {
    if ((scope.region && scope.region!==province) || (district && scope.city!==district)) return [];
    query = scope.query;
    district = scope.city;
    // Do not shorten a complete title into a city stem and a generic suffix.
    scope.exact = query && rows.some(row=>row.name===query);
  }
  const terms = directoryTerms(query,true);
  const bit = theme ? themes.findIndex(t=>t[0]===theme) : -1;
  if (theme && bit<0) return [];
  return rows.filter(row=>{
    if (district && row.area.name!==district || theme && !(row.mask & (1<<bit))) return false;
    if (scope && ((scope.ward && row.ward!==scope.ward) || (scope.exact && row.name!==query))) return false;
    if (owner!=='' && (!row.facts || operator(row.facts)!==Number(owner))) return false;
    if (feature!=='' && (!row.facts || !(amenities(row.facts) & (1<<Number(feature))))) return false;
    for (const term of terms) {
      // One-letter stems such as 중 in 중구 are ambiguous. Accept the
      // shortened district only with the complete museum name.
      if (term.text[0]===row.area.name[0] && row.area.name.endsWith('구') &&
          term.text.startsWith(row.area.name.slice(0,-1)) &&
          (term.text.slice(row.area.name.length-1)===fold(row.name) ||
           term.text===row.area.name+fold(row.name))) continue;
      if (term.ranges) {
        if (!districtMatch(term,row.area.name,null,row.local ?? row.name)) return false;
      } else if (term.latin && /[가-힣]/.test(term.text)) {
        // Mixed-script titles such as 영월Y파크 need the original Latin letter.
        if (!row.local || (!row.local.includes(term.text) &&
            !districtMatch(term,row.area.name,null,row.local))) return false;
      } else if (!row.search.includes(term.text) && !row.area.search.includes(term.text) &&
                 !districtMatch(term,row.area.name,row.area.search,row.search)) return false;
    }
    return true;
  });
}
