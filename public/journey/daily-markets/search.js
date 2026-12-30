import { extractInitials } from '../directory-initials.js';
import { localQuery } from '../province-query.js';
import { marketAlias } from '../market-directory-core.js';

// Each register page belongs to one province. Resolve address qualifiers
// only while searching, without extending the per-market token string.
const metro = {
  광주: 'gwangju', 대구: 'daegu', 대전: 'daejeon', 부산: 'busan',
  울산: 'ulsan', 인천: 'incheon', 세종시: 'sejong',
};

function addressQuery(input, province) {
  if (!Object.hasOwn(metro, province)) return localQuery(input, province);
  const full = province === '세종시' ? '세종특별자치시' : province + '광역시';
  if (input.startsWith(full)) return input.slice(full.length);
  const english = metro[province];
  if (input === english || input.startsWith(english + ' ')) {
    return input.slice(english.length).replace(/^\s+(?:metropolitan\s+)?city\b/, '');
  }
  return input;
}

// A pasted address can join the municipality to a market name. Only split
// on a complete administrative unit and match the tail in the name itself.
function joined(term, province) {
  // Require at least two characters after the split. Otherwise 강릉시장
  // would match every shop ending in 장 throughout 강릉시.
  if (!/.[시군구]../.test(term)) return null;
  const candidates = [];
  function collect(word) {
    for (let i = 1; i < Math.min(word.length - 2, 10); i++) {
      if (!'시군구'.includes(word[i])) continue;
      const area = word.slice(0, i + 1);
      const tail = word.slice(i + 1);
      const initials = extractInitials([tail]);
      candidates.push(row => {
        const town = row.town;
        if (town !== area && !(town.length > area.length && town.includes(' ') && (town.startsWith(area + ' ') ||
            town.endsWith(' ' + area) || town.replace(' ', '') === area))) return false;
        const name = marketAlias(row.name.normalize('NFKC').toLowerCase().replace(/[\s'-]/g, ''));
        return initials ? initials(name) : name.includes(tail);
      });
    }
  }
  collect(term);
  if (province && term.startsWith(province)) collect(term.slice(province.length));
  if (candidates.length < 2) return candidates[0];
  return row => {
    for (const check of candidates) if (check(row)) return true;
    return false;
  };
}

function compile(term, province) {
  const initials = extractInitials([term]);
  const address = joined(term, province);
  if (!address) return initials ? row => initials(row.tokens) : row => row.tokens.includes(term);
  return row => (initials ? initials(row.tokens) : row.tokens.includes(term)) || address(row);
}

export function matches(rows, { town = '', mask = 0, query = '' }) {
  if (!query && !town && !mask) return rows.slice();
  if (!rows.length) return [];
  // Keep ordinary Korean names on the indexed path. A complete address
  // needs at least four letters, except for province names ending in 도.
  if (!town && !mask && /^[가-힣]{1,3}$/.test(query) && !query.endsWith('도') && !query.includes('일')) {
    const hits = [];
    for (const row of rows) if (row.tokens.includes(query)) hits.push(row);
    return hits;
  }
  const input = marketAlias(query.toLowerCase().normalize('NFKC').replace(/[-']/g, '')).trim();
  const place = rows[0].place || '';
  const space = place.indexOf(' ');
  const province = space < 0 ? place : place.slice(0, space);
  const terms = input ? addressQuery(input, province).split(/\s+/).filter(Boolean) : [];
  if (terms.length === 1 && !town && !mask) return rows.filter(compile(terms[0], province));
  const checks = terms.map(term => compile(term, province));
  return rows.filter(row => {
    if ((town && town !== row.town) || (row.goods & mask) !== mask) return false;
    for (const check of checks) if (!check(row)) return false;
    return true;
  });
}
