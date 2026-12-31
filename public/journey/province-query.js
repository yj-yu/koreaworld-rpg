// Province pickers already bound the loaded register. Remove only a matching
// qualifier, once per query, before building the shared directory terms.
const names = {
  경기: /경기도/,
  강원: /강원(?:특별자치도|도)/,
  충북: /충청북도/,
  충남: /충청남도/,
  전북: /전(?:북특별자치도|라북도)/,
  전남: /전라남도/,
  경북: /경상북도/,
  경남: /경상남도/,
  제주: /제주(?:특별자치도|도)/,
};

const english = {
  경기: 'gyeonggi',
  강원: 'gangwon',
  충북: 'chungbuk|chungcheongbuk',
  충남: 'chungnam|chungcheongnam',
  전북: 'jeonbuk|jeollabuk',
  전남: 'jeonnam|jeollanam',
  경북: 'gyeongbuk|gyeongsangbuk',
  경남: 'gyeongnam|gyeongsangnam',
  제주: 'jeju',
};

const patterns = new Map();

export function localQuery(query, key) {
  if (!query || query.length < 2 || !Object.hasOwn(names, key)) return query;
  let pattern = patterns.get(key);
  if (!pattern) {
    // Abbreviations must be separate words: 제주 must not consume 제주시.
    // Allow a joined address only after a long form and before a 시/군.
    const full = names[key].source + /(?=[가-힣]{1,5}[시군]|\s|$)/.source;
    const latin = '(?:' + english[key] + ')(?:-?do|\\s+province)?';
    pattern = new RegExp('(^|\\s)(?:' + full + '|(?:' + key + '|' + latin + ')(?=\\s|$))\\s*', 'i');
    patterns.set(key, pattern);
  }
  const input = /[ᄀ-ᇿ]/.test(query) ? query.normalize('NFC') : query;
  return input.replace(pattern, '$1').trim();
}
