import { initialPrefix } from '../indexing.js';

// Compare whole units rather than a prefix of the combined name.
// A complete district may omit its final 시, 군 or 구.
function unitTest(word) {
  const literal = /^[가-힣]+$/.test(word);
  const key = literal ? null : initialPrefix(word);
  if (!literal && (key.length < 2 || key.length !== word.length)) return;
  return (name, district = false) => {
    if (!name) return false;
    if (word.length !== name.length && !(district && name.length > 2 &&
        word.length === name.length - 1 && /[시군구]$/.test(name))) return false;
    if (literal) return name.startsWith(word);
    for (let i = 0; i < key.length; i++) {
      if (Math.floor((name.charCodeAt(i) - 0xac00) / 588) !== key.charCodeAt(i) - 97) return false;
    }
    return true;
  };
}

// Keep each typed boundary. In ㄱㅇ ㄱㅅ, ㄱㅇ scopes the search
// to 강원 so the namesake 고성 in 경남 is excluded.
export function scopedUnits(words, regionNames) {
  if (words.length < 2 || words.length > 3 ||
      !words.slice(0, -1).some(w => /^[ㄱ-ㅎᄀ-ᄒ]{2,}$/.test(w))) return;
  const units = words.map(unitTest);
  if (units.includes(undefined)) return;
  const last = units.at(-1);
  const first = words.at(-1)[0];
  const key = initialPrefix(first);
  const starts = key
    ? (area, offset) => Math.floor((area.charCodeAt(offset) - 0xac00) / 588) === key.charCodeAt(0) - 97
    : (area, offset) => area[offset] === first;

  function candidate(area) {
    const town = area.indexOf(' ') + 1;
    if (!town) return false;
    if (units.length === 2 && starts(area, town)) return true;
    const ward = area.indexOf(' ', town) + 1;
    return ward > 0 && starts(area, ward);
  }

  function match(region, city, ward) {
    if (!city) return;
    const town = last(city, true), district = last(ward, true);
    if (!town && !district) return;
    if (units.length === 3 && (!district || !units[1](city, true))) return;
    const parent = regionNames(region, city).some(alias => units[0](alias));
    if (units.length === 3) return parent && 'ward';
    if (district && (parent || units[0](city, true))) return 'ward';
    if (town && parent) return 'city';
  }
  return { candidate, match };
}
