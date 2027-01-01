// Approximate syllable transliteration for local names without a supplied
// English label. District names are curated separately in districts.mjs.
// Do not present these as official English names of stops.
const initials = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
const vowels = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
const finals = ['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t'];
const linking = ['', 'g','kk','ks','n','nj','nh','d','r','lg','lm','lb','ls','lt','lp','lh','m','b','ps','s','ss','ng','j','ch','k','t','p','h'];

export function romanize(word) {
  let result = '';
  let previous = '';
  for (let i = 0; i < word.length; i++) {
    const n = word.charCodeAt(i) - 0xac00;
    if (n < 0 || n >= 11172) {
      if (previous && !/\d$/.test(result)) result += ' ';
      result += word[i];
      previous = '';
      continue;
    }
    const next = word.charCodeAt(i + 1) - 0xac00;
    const onset = initials[Math.floor(n / 588)];
    const final = Math.floor(next / 588) === 11 ? linking[n % 28] : finals[n % 28];
    const vowel = vowels[Math.floor(n / 28) % 21];
    if (/\d$/.test(result)) result += '-';
    result += (previous === 'l' && onset === 'r' ? 'l' : onset) + vowel + final;
    previous = final || vowel;
  }
  return result.charAt(0).toUpperCase() + result.slice(1);
}

const positions = [
  ['앞', 'front'], ['입구', 'entrance'], ['정문', 'main gate'], ['건너편', 'opposite'],
  ['건너', 'opposite'], ['맞은편', 'opposite'], ['[동]', 'east'], ['[서]', 'west'],
  ['[남]', 'south'], ['[북]', 'north'],
];

const qualifiers = new Map(Object.entries({
  노인종합: 'Senior', 노인: 'Senior', 장애인종합: 'Disability', 시각장애인: 'Visual Impairment',
  사회: 'Social', 종합: 'General', 근로: 'Workers', 다목적: 'Multipurpose',
  시외: 'Intercity', 시내: 'Local', 공용: 'Public', 시외버스: 'Intercity Bus',
  남부: 'South', 북부: 'North', 동부: 'East', 서부: 'West', 중앙: 'Central',
  상설: 'Permanent', 농수산물: 'Farm and Seafood', 농수산물도매: 'Farm and Seafood Wholesale',
  수산: 'Fish', 원예: 'Horticultural', 축산: 'Livestock', 군립: 'County', 시립: 'City',
  도시: 'Urban', 역전: 'Station Square',
  정부과천청사: 'Government Complex Gwacheon', 경마공원: 'Seoul Racecourse Park',
}));

export function localName(stop, area) {
  const stem = stop.stem;
  if (!stem) return '';
  const district = area.name.slice(0, -1);
  const city = area.en.split('-')[0];
  if (stem === district) return city;
  if (stem === area.name) return area.en;
  if (stem.startsWith(district)) {
    const rest = stem.slice(district.length);
    return city + ' ' + (qualifiers.get(rest) || romanize(rest));
  }
  if (qualifiers.has(stem)) return qualifiers.get(stem);
  const local = stem.match(/^(.{2,})(읍|면|동|리)$/);
  if (local && !/\d$/.test(local[1])) return romanize(local[1]) + '-' + romanize(local[2]).toLowerCase();
  return romanize(stem);
}

export function englishLabel(stop, area) {
  const where = positions.find(([suffix]) => stop.name.endsWith(suffix));
  const name = localName(stop, area);
  return (name ? name + ' ' : '') + stop.en + (where ? ' (' + where[1] + ')' : '');
}

export function title(area, route) {
  // Name the journey after a real destination, not an invented service.
  const dest = route.at(-1);
  const suffix = englishLabel(dest, area).replace(/ \([^)]+\)$/, '');
  return {
    name: area.name + ' - ' + dest.base + ' 배달',
    en: area.en + ' - Delivery to ' + suffix,
  };
}
