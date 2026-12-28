import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { districts } from './districts.mjs';
import { loadBoundaries } from './geography.mjs';

// Stop labels, never coordinates of offices or promises about postal coverage.
// Exclude compound stop names except where a direction follows a single place.
const roles = [
  ['post', '우체국', 'Post Office'],
  ['post', '우편집중국', 'Mail Sorting Center'],
  ['county', '군청', 'County Hall'],
  ['city', '시청', 'City Hall'],
  ['town', '읍사무소', 'Town Office'],
  ['town', '면사무소', 'Township Office'],
  ['town', '행정복지센터', 'Community Service Center'],
  ['town', '주민센터', 'Community Center'],
  ['clinic', '보건진료소', 'Health Post'],
  ['clinic', '보건지소', 'Health Branch'],
  ['clinic', '보건의료원', 'Medical Center'],
  ['clinic', '보건소', 'Health Center'],
  ['clinic', '의료원', 'Medical Center'],
  ['safety', '소방서', 'Fire Station'],
  ['safety', '119안전센터', '119 Safety Center'],
  ['safety', '파출소', 'Police Post'],
  ['safety', '경찰서', 'Police Station'],
  ['library', '도서관', 'Library'],
  ['library', '문화센터', 'Cultural Center'],
  ['library', '박물관', 'Museum'],
  ['school', '초등학교', 'Elementary School'],
  ['school', '중학교', 'Middle School'],
  ['school', '고등학교', 'High School'],
  ['cooperative', '농협', 'Farm Cooperative'],
  ['cooperative', '수협', 'Fisheries Cooperative'],
  ['cooperative', '농업기술센터', 'Agricultural Technology Center'],
  ['village', '마을회관', 'Village Hall'],
  ['village', '경로당', 'Senior Center'],
  ['welfare', '복지회관', 'Welfare Hall'],
  ['welfare', '복지관', 'Welfare Center'],
  ['hall', '회관', 'Hall'],
  ['pier', '여객선터미널', 'Ferry Terminal'],
  ['pier', '선착장', 'Pier'],
  ['depot', '버스터미널', 'Bus Terminal'],
  ['depot', '터미널', 'Terminal'],
  ['depot', '버스정류장', 'Bus Stop'],
  ['depot', '버스승강장', 'Bus Stop'],
  ['depot', '정류소', 'Bus Stop'],
  ['depot', '정류장', 'Bus Stop'],
  ['depot', '차고지', 'Depot'],
  ['cooperative', '농공단지', 'Rural Industrial Park'],
  ['market', '전통시장', 'Traditional Market'],
  ['market', '오일시장', 'Five-Day Market'],
  ['market', '5일시장', 'Five-Day Market'],
  ['market', '시장', 'Market'],
  ['village', '마을', 'Village'],
];

export function classify(label) {
  if (/^구\s|^옛|폐교/.test(label)) return null;
  const base = label.replaceAll(' ', '').replace(/(?:정문|건너편|맞은편|앞|입구|건너|\[[동서남북]\])$/, '');
  if (!/^[가-힣0-9]+$/.test(base) || /^구우체국|전시장$|공시장$|앞.+시장$/.test(base)) return null;
  const exit = base.match(/^([가-힣]{2,8})역(\d{1,2})번출구$/);
  if (exit) return { role: 'depot', base, stem: exit[1], en: 'Station Exit ' + exit[2] };
  for (const [role, suffix, en] of roles) {
    if (!base.endsWith(suffix)) continue;
    const stem = base.slice(0, -suffix.length);
    if (stem.length > 9 || (role === 'village' && suffix === '마을' && !stem)) return null;
    return { role, base, stem, en };
  }
  return null;
}

export function project(x, z, origin) {
  return {
    lat: Number((origin.lat - z / 10 / origin.kz).toFixed(6)),
    lon: Number((origin.lon + x / 10 / origin.kx).toFixed(6)),
  };
}

function inArea(stop, district) {
  // If a name unambiguously points at a different town hall, skip it.
  if (stop.role === 'county' || stop.role === 'city') {
    return !stop.stem || stop.base === district.name + '청';
  }
  return true;
}

export function loadSources(root) {
  const read = path => JSON.parse(readFileSync(join(root, path), 'utf8'));
  const { origin } = read('public/chunks/manifest.json');
  const centers = districts(read('data/gov/korea-sigungu-2025.json').rows);
  const lookup = loadBoundaries(root, centers);
  const paths = readdirSync(join(root, 'public/korea')).filter(path => /^bs_-?\d+_-?\d+\.json$/.test(path)).sort();
  const groups = new Map(centers.filter(c => c.id).map(c => [c, []]));
  for (const path of paths) {
    for (const [x, z, , , name] of read('public/korea/' + path)) {
      if (Math.hypot(x, z) <= 130000 || !name) continue;
      const label = classify(name);
      if (!label) continue;
      const point = project(x, z, origin);
      const district = lookup(point);
      if (!district || !inArea(label, district)) continue;
      groups.get(district).push({ ...point, ...label, name });
    }
  }
  return { groups, centers, origin };
}
