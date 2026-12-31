// Keep source labels intact for display. The cycling register groups
// Gwangju's districts and Jeonnam's cities/counties under one heading.
const normalize = value => value.normalize('NFC').replace(/[\s()-]/g, '').toLowerCase();
const province = /^(강원특별자치도|강원도|경기도|경상남도|경상북도|충청남도|충청북도|전라남도|전라북도|전북특별자치도|제주특별자치도|제주도|세종특별자치시|(?:광주|대구|대전|부산|인천)광역시|전남(?!광주)|광주)/;
const short = {
  경상남도:'경남', 경상북도:'경북', 충청남도:'충남', 충청북도:'충북',
  전라남도:'전남', 전라북도:'전북', 세종특별자치시:'세종시',
};

function district(label) {
  if (!label.startsWith('전남광주 ')) return normalize(label);
  return (label.endsWith('구') ? '광주' : '전남') + normalize(label.slice(5));
}

const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function initialMatch(term, atlas) {
  // Only construct ranges from known consonants. Each Hangul initial
  // occupies 21 vowels × 28 finals in the precomposed syllable block.
  const pattern = new RegExp(Array.from(term, letter => {
    const start = 0xac00 + initials.indexOf(letter) * 588;
    return '[' + String.fromCharCode(start) + '-' + String.fromCharCode(start + 587) + ']';
  }).join(''));
  const areas = atlas.rawAreas.map(label => pattern.test(district(label)));
  const roads = atlas.rawRoads.map(label => pattern.test(normalize(label)));
  return point => {
    if (areas[point.area] || roads[point.road - 1]) return true;
    if (!point.name) return false;
    // A centre's existing search key starts with translation + original.
    // Test just the original, never crossing a label boundary.
    const start = normalize(point.name).length;
    const road = point.road - 1;
    const suffix = normalize(atlas.areas[point.area] + atlas.rawAreas[point.area] +
      atlas.roads[road] + atlas.rawRoads[road]);
    return pattern.test(point.search.slice(start, -suffix.length));
  };
}

function compile(term, atlas) {
  if (term.length >= 2 && term.length <= 80 &&
      /^[ㄱ-ㅎ]+$/.test(term) && [...term].every(c => initials.includes(c))) {
    return initialMatch(term, atlas);
  }
  const prefix = province.exec(term)?.[0];
  if (!prefix) return point => point.search.includes(term);
  const canonical = (short[prefix] || prefix.slice(0, 2)) + term.slice(prefix.length);
  const areas = atlas.rawAreas.map(label => district(label).startsWith(canonical));
  return point => areas[point.area];
}

export function matcher(query, atlas) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) return null;
  if (terms.length === 1) return compile(terms[0], atlas);
  const checks = terms.map(term => compile(term, atlas));
  return point => {
    for (let i = 0; i < checks.length; i++) if (!checks[i](point)) return false;
    return true;
  };
}
