// Names and trades of the national shop register (소상공인시장진흥공단 상가(상권)정보) as they stand on a sign. Used by scripts/build-regional-shops.mjs.
import { cleanSignName } from './sign-names.mjs';

// Company or register spellings of chains -> what the sign says.
const CHAINS = [[/^(주식회사)?(씨제이|CJ)?올리브영/, '올리브영'], [/^(지에스|GS) ?25/i, 'GS25'], [/^(씨유|CU)(?![A-Za-z])/i, 'CU'], [/^(이마트24|이마트이십사)/, '이마트24'],
  [/^(주식회사)?(코리아)?세븐일레븐/, '세븐일레븐'], [/^(아성)?다이소/, '다이소']];

const KEPT = /(반점|주점|정육점|편의점|백화점|할인점|문구점|서점|매점|상점|철물점|양품점|전문점|양복점|제과점|음식점|양장점|총판점)$/;
// A name ends in "ju" for the company form (주) too: 탑컬렉션주. Real words that end so stay.
const JU = /(광|전|제|경|청|충|나|여|원|파|양|진|상|영|공|성|무|맥|소|약|청|탁|명|안|우|진|유|구|호|미|포|족|교|연|남|한|이|사|만|누|자|아|수|신)주$/;
const ju = s => s.length > 4 && s.endsWith('주') && !JU.test(s) || /(광|대구|부산|대전|울산|인천)주$/.test(s) && !/광주$/.test(s) ? s.slice(0, -1) : s;

// Cuts the branch off the end: 르꼬끄스포르티브충장로점 -> 르꼬끄스포르티브. places: words of its own address, around: words of the
// addresses round it, which count behind 점 only or as the name of a street.
function offBranch(s, places, around) {
  const all = s, own = v => v.length > 1 && !/^(원조|신|구|본가|옛날|the)$/i.test(v);
  let cut = false, words = places.concat(around.filter(w => /[로동길]$/.test(w)));
  if (/..점$/.test(s) && !KEPT.test(s)) { s = s.slice(0, -1).replace(/(제?\d+호?|본|직영|지|영업)$/, ''); cut = true; words = places.concat(around); }
  for (let go = true; go;) {
    go = false;
    const v = s.replace(/(\d+가|\d+|역|입구|본점|직영점|점)$/, '');
    for (const w of words) for (const t of [s, v]) if (!go && t.endsWith(w) && own(t.slice(0, -w.length).trim())) { s = t.slice(0, -w.length).trim(); go = cut = true; }
  }
  return cut && own(s) ? s : all;
}

// The city at the end is where the shop is, not what its sign says: 더벤티광주, CGV 대전. A name that is only a city is no name.
// Without a space it goes for the big cities alone, and never from a short name (대구 is also a fish: 생대구, 왕대구).
const CITY = '부산|대구|인천|광주|대전|울산', TOWN = CITY + '|세종|수원|전주|청주|천안|창원|포항|제주|춘천|원주|강릉';
const CITY_END = [new RegExp(`^(.{2,}?) (?:${TOWN})$`), new RegExp(`^(.{3,}?)(?<![생왕동서남북]|바다)(?:${CITY})$`), /^(?!경기|전남|한국)(.{2,}?)광주$/], ONLY = new RegExp(`^(${TOWN})$`);
export const offCity = s => ONLY.test(s) ? '' : CITY_END.map(e => e.exec(s)).find(Boolean)?.[1].trim() || s;

export function registerName(raw, branch = '', places = [], around = []) {
  let s = String(raw || '').replace(/\u00B7/g, ',').replace(/\(주\)|㈜|\(유\)|주식회사|유한회사/g, ' ').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [re, name] of CHAINS) if (re.test(s)) return name;
  // A branch written into the name without a space cannot be told apart, one in its own column can
  if (branch && s.endsWith(branch) && s.length > branch.length + 1) s = s.slice(0, -branch.length).trim();
  if (/[@#<>|\\]|업소|상호|폐업|휴업|^\d+$/.test(s)) return '';
  // Names of companies, not of shops
  if (/(개발|산업|건설|물산|상사|무역|홀딩스|컴퍼니|네트웍스|시스템|엔지니어링|디앤씨|이앤씨|에프앤비|에프앤씨|통상|유통|코퍼레이션|엔터프라이즈)$/.test(s) && s.length > 5) return '';
  s = offBranch(ju(s), places, around);
  // Longer than a sign holds: cutting it off would show half a word, so the name is left out
  const sign = cleanSignName(s);
  return sign && !(sign.length === 11 && s.length > 11 && s[11] !== ' ' && !s.slice(0, 12).includes(' ')) ? sign : '';
}

// Trades of the street signs: 0 food, 1 retail, 2 health, 3 school, 4 service, 5 other
const GROUP = { I2: 0, G2: 1, Q1: 2, P1: 3, S2: 4, L1: 4, R1: 5, I1: 5 };
export const registerTrade = (group, kind, sort) => /약국/.test(sort) ? 2 : /독서실/.test(sort) ? 3 : /헬스장|필라테스/.test(sort) ? 4 : GROUP[group] ?? 4;
