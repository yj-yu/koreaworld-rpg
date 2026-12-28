import { metersFrom } from './line.js';

const aliases = {
  강원특별자치도: '강원 강원도 gangwon', 전북특별자치도: '전북 전라북도 jeonbuk',
  전남광주통합특별시: '전남 전라남도 광주 jeonnam gwangju',
  경상북도: '경북 gyeongbuk', 경상남도: '경남 gyeongnam',
  충청북도: '충북 chungbuk', 충청남도: '충남 chungnam', 제주특별자치도: '제주 제주도 jeju',
  경기도: '경기 gyeonggi', 인천광역시: '인천 incheon',
  울산광역시: '울산 ulsan', 부산광역시: '부산 busan', 대전광역시: '대전 daejeon', 대구광역시: '대구 daegu',
};

const keyOf = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .normalize('NFC').replace(/[^a-z0-9가-힣ㄱ-ㅎ]/g, '');

function keys(fields, romanize, initials) {
  const list = fields.filter(Boolean).flatMap(v => [keyOf(v), keyOf(romanize(v)), keyOf(initials(v))]);
  return [...new Set(list.filter(Boolean))];
}

function contains(keys, word) {
  for (const key of keys) if (key.includes(word)) return true;
  return false;
}

// Resolve a joined query only at a complete district name. A province
// abbreviation by itself cannot split an unrelated trail name. Each row
// carries the suffix still required from the route, or null for no match.
function areaWord(word, provinces, districts) {
  if (contains(provinces, word) || contains(districts, word)) return '';
  for (const d of districts) if (word.startsWith(d)) return word.slice(d.length);
  for (const p of provinces) {
    if (!word.startsWith(p)) continue;
    for (const d of districts) if (word.startsWith(d, p.length)) return word.slice(p.length + d.length);
  }
  return null;
}

export function searchable({routes, regions}, romanize, initials) {
  // Share province aliases across districts. Keep each alias separate so
  // no query can match the end of one alias and the start of another.
  const provinces = Array.from(new Set(regions.map(r => r[0]))).sort((a,b) => a.localeCompare(b, 'ko'));
  const namesByProvince = new Map(provinces.map(p =>
    [p, keys([p, ...(Object.hasOwn(aliases, p) ? aliases[p].split(' ') : [])], romanize, initials)]));
  const areaKeys = regions.map(([p,d]) => [namesByProvince.get(p), keys([d], romanize, initials)]);
  const names = routes.map(r => keys([r.name, r.en, r.from, r.to], romanize, initials));

  function results(filters, here, plans = []) {
    const { query = '', mode = '', province = '', district = '', order = 'near',
      minM = 0, maxM = Infinity, withStops = false, onlySaved = false } = filters;
    const words = query.trim().slice(0, 100).split(/\s+/).map(keyOf).filter(Boolean);
    const exactName = words.join('');
    // Resolve area phrases once per query, before walking the sections.
    const terms = words.map(word => {
      let suffix;
      const areas = areaKeys.map(([provinceKeys, districtKeys]) => {
        const tail = areaWord(word, provinceKeys, districtKeys);
        if (tail !== null) {
          // A common suffix can reject unrelated routes before visiting
          // any legs. Ambiguous initials may require different suffixes.
          if (suffix === undefined) suffix = tail;
          else if (suffix !== tail) suffix = '';
        }
        return tail;
      });
      return { word, areas, suffix };
    });
    const ranked = [];
    routes.forEach((route, i) => {
      if (mode && mode !== (route.kind === 'bicycle' ? 'bike' : 'walk')) return;
      const plan = plans.find(p => p.id === route.id);
      if (onlySaved && !plan) return;
      let remaining;
      for (const { word, areas, suffix } of terms) {
        // A later word can be part of an official route name (for
        // example 국토종주 화성시자전거길 also crosses 오산시). Preserve literal
        // names and initials before interpreting a leading place qualifier.
        if (contains(names[i], word) && (!suffix || word !== words[0] ||
            names[i].includes(word) || !/[가-힣]/.test(word))) continue;
        if (suffix === undefined || (suffix && !contains(names[i], suffix))) return;
        (remaining ??= []).push(areas);
      }
      const choices = [];
      route.legs.forEach(([lengthM, lon, lat, ids, count, , gainM], index) => {
        if (lengthM < minM || lengthM > maxM || withStops && !count) return;
        if (onlySaved && index !== plan.index) return;
        // Every region word and filter must match the same district on this section.
        const area = ids.find(n => {
          if (province && regions[n][0] !== province || district && regions[n][1] !== district) return false;
          if (remaining) for (const parts of remaining) {
            const tail = parts[n];
            if (tail === null || (tail && !contains(names[i], tail))) return false;
          }
          return true;
        });
        if (area == null) return;
        const distance = metersFrom(lon / 1e5, lat / 1e5, here);
        const rank = order === 'short' ? lengthM : order === 'long' ? -lengthM
          : order === 'climb' ? gainM ?? Infinity : distance;
        choices.push({ index, lengthM, area, distance, rank, count, gainM });
      });
      if (!choices.length) return;
      choices.sort((a,b) => a.rank - b.rank || a.distance - b.distance || a.index - b.index);
      const exact = words.length && names[i].includes(exactName) ? 0 : 1;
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
