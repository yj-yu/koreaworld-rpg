import { meters } from './line.js';

const aliases = {
  강원특별자치도: '강원도 gangwon', 전북특별자치도: '전북 전라북도 jeonbuk',
  전남광주통합특별시: '전남 전라남도 광주 jeonnam gwangju',
  경상북도: '경북 gyeongbuk', 경상남도: '경남 gyeongnam',
  충청북도: '충북 chungbuk', 충청남도: '충남 chungnam', 제주특별자치도: '제주도 jeju',
  경기도: '경기 gyeonggi', 인천광역시: '인천 incheon',
};

const keyOf = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .normalize('NFC').replace(/[^a-z0-9가-힣ㄱ-ㅎ]/g, '');

function keys(fields, romanize, initials) {
  return fields.filter(Boolean).flatMap(v => [keyOf(v), keyOf(romanize(v)), keyOf(initials(v))]);
}

export function searchable({routes, regions}, romanize, initials) {
  const areaKeys = regions.map(([p, d]) => keys([p, d, aliases[p]], romanize, initials));
  const names = routes.map(r => keys([r.name, r.en, r.from, r.to], romanize, initials));
  const provinces = Array.from(new Set(regions.map(r => r[0]))).sort((a,b) => a.localeCompare(b, 'ko'));
  const locations = routes.map(route => route.legs.map(leg => [leg[1] / 1e5, leg[2] / 1e5]));

  function results(filters, here, plans = []) {
    const { query = '', mode = '', province = '', district = '', order = 'near',
      minM = 0, maxM = Infinity, withStops = false, onlySaved = false } = filters;
    const words = query.trim().slice(0, 100).split(/\s+/).map(keyOf).filter(Boolean);
    const ranked = [];
    routes.forEach((route, i) => {
      if (mode && mode !== (route.kind === 'bicycle' ? 'bike' : 'walk')) return;
      const plan = plans.find(p => p.id === route.id);
      if (onlySaved && !plan) return;
      const remaining = words.filter(word => !names[i].some(key => key.includes(word)));
      const choices = [];
      route.legs.forEach(([lengthM, , , ids, count, , gainM], index) => {
        if (lengthM < minM || lengthM > maxM || withStops && !count) return;
        if (onlySaved && index !== plan.index) return;
        // Every region word and filter must match the same district on this section.
        const area = ids.find(n => (!province || regions[n][0] === province)
          && (!district || regions[n][1] === district)
          && remaining.every(word => areaKeys[n].some(key => key.includes(word))));
        if (area == null) return;
        const distance = meters(locations[i][index], here);
        const rank = order === 'short' ? lengthM : order === 'long' ? -lengthM
          : order === 'climb' ? gainM ?? Infinity : distance;
        choices.push({ index, lengthM, area, distance, rank, count, gainM });
      });
      if (!choices.length) return;
      choices.sort((a,b) => a.rank - b.rank || a.distance - b.distance || a.index - b.index);
      const exact = words.length && names[i].includes(words.join('')) ? 0 : 1;
      ranked.push({ route, choices, plan, exact, best: choices[0] });
    });
    return ranked.sort((a,b) => a.exact - b.exact || a.best.rank - b.best.rank
      || a.best.distance - b.best.distance || a.route.id.localeCompare(b.route.id));
  }

  function counties(province) {
    return regions.filter(([p, d]) => p === province && d)
      .map(r => r[1]).sort((a,b) => a.localeCompare(b, 'ko'));
  }
  return { results, counties, provinces, regions };
}
