import { matcher } from '../planner.js';

// The game uses a local east/south grid. Derive its axes from the same
// projection as the quest marker instead of requesting device location.
export function originFor(ctx) {
  const p = ctx.position?.();
  if (!Number.isFinite(p?.x) || !Number.isFinite(p?.z)) return null;
  const [x,z] = ctx.toXZ(36,128);
  const [east,south] = ctx.toXZ(35,129);
  const lat = 36-(p.z-z)/(south-z), lon = 128+(p.x-x)/(east-x);
  return Number.isFinite(lat) && Number.isFinite(lon) ? [lat,lon] : null;
}

export function koreaDay(now=Date.now()) {
  return new Date(now+9*3600000).toISOString().slice(0,10);
}

function normalized(s) {
  return s.normalize('NFC').toLowerCase().replace(/[\s\-_.,，]/g,'');
}

// The pack directory uses short province names. Match both current and
// older address forms without duplicating the district list on mobile.
const provinceNames = {
  경기:['경기도'], 강원:['강원특별자치도','강원도'],
  충북:['충청북도'], 충남:['충청남도'],
  전북:['전북특별자치도','전라북도'], 전남:['전라남도'],
  경북:['경상북도'], 경남:['경상남도'], 제주:['제주특별자치도','제주도']
};

const longNames = {
  충북:'chungcheongbuk', 충남:'chungcheongnam',
  전북:'jeollabuk', 전남:'jeollanam',
  경북:'gyeongsangbuk', 경남:'gyeongsangnam'
};

function districtToken(needle, province, english) {
  // Jeju-si starts with the province name. Look for a trailing
  // province first, including one written in the other script.
  const names = provinceNames[province] || [];
  const long = longNames[province];
  for (const name of names) if (needle.endsWith(name)) return needle.slice(0,-name.length);
  if (needle.endsWith(english+'do')) return needle.slice(0,-english.length-2);
  if (long && needle.endsWith(long+'do')) return needle.slice(0,-long.length-2);
  if (long && needle.endsWith(long)) return needle.slice(0,-long.length);
  for (const name of names) if (needle.startsWith(name)) return needle.slice(name.length);
  if (needle.endsWith(province) && !needle.startsWith(english+'do')) return needle.slice(0,-province.length);
  if (needle.endsWith(english) && !needle.startsWith(english+'do')) return needle.slice(0,-english.length);
  if (needle.startsWith(province)) return needle.slice(province.length);
  const prefix = long && needle.startsWith(long) ? long : english;
  if (!needle.startsWith(prefix)) return needle;
  const tail = needle.slice(prefix.length);
  // "-do" can also be the start of a town (Donghae, Dongducheon).
  return tail.startsWith('do') && !tail.startsWith('dong') ? tail.slice(2) : tail;
}

export function districtMatches(regions,input,limit=6) {
  const needle = normalized(input);
  const top = [];
  if (!needle || limit<=0) return top;
  const mixed = /[ㄱ-ㅎ]/.test(needle) ? matcher(needle,true) : null;
  for (const region of regions) {
    const province = normalized(region.name);
    const english = normalized(region.en);
    const token = districtToken(needle,province,english);
    const match = token || needle;
    const latin = /[a-z]/.test(match);
    const hangul = /[가-힣ㄱ-ㅎ]/.test(match);
    const districtPrefix = mixed && match!==needle ? matcher(match,true) : mixed;
    for (const district of region.districts) {
      const ko = hangul ? normalized(district.name) : '';
      const en = latin ? normalized(district.en) : '';
      const rank = ko===needle || en===needle || ko===match || en===match ? 0 :
        ko.startsWith(match) || en.startsWith(match) ? 1 :
        districtPrefix?.(ko) ? 2 :
        !token || (province+ko).includes(needle) ||
        (english+en).includes(needle) ? 3 : -1;
      if (rank<0) continue;
      let i = top.length;
      while (i && top[i-1].rank>rank) i--;
      if (i>=limit) continue;
      top.splice(i,0,{region,district,rank});
      if (top.length>limit) top.pop();
    }
  }
  return top;
}

export function nearby(regions,ctx,limit=3) {
  const p = ctx.position?.();
  if (!Number.isFinite(p?.x) || !Number.isFinite(p?.z) || limit<=0) return [];
  const top = [];
  for (const region of regions) {
    for (const district of region.districts) {
      const [x,z] = ctx.toXZ(district.lat,district.lon);
      const km = Math.hypot(x-p.x,z-p.z)/1000;
      if (!Number.isFinite(km)) continue;
      let i = top.length;
      while (i && top[i-1].km>km) i--;
      if (i>=limit) continue;
      top.splice(i,0,{region,district,km});
      if (top.length>limit) top.pop();
    }
  }
  return top;
}
