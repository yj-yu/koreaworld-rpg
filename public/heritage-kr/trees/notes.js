// What a visitor reads at the notice of a protected tree (read.js shows the card; loaded on the first read).
// From the register: species, age, height, girth, number of trees, place (Korea Forest Service), name and class (Korea Heritage Service).
// A value the register leaves empty is left out here, though the tree is drawn with a typical size of its species (shape.js).
// The accounts of the species are general knowledge in our own words, chosen by the species name. They say nothing about the single tree.
// English: public/i18n/en.json (the key is the Korean sentence).
import { CLASS } from '../notes.js';
import { plainSpecies } from './species.js';

export const PROTECTED = '보호수: 산림보호법에 따라 오래된 나무, 큰 나무, 드문 나무 가운데 특별히 지킬 필요가 있는 나무를 시장, 도지사나 지방산림청장이 지정합니다.';
export const SOURCE = '수종, 수령, 높이, 둘레는 산림청과 국가유산청 목록의 값이고 수령은 추정값입니다. 목록에 없는 높이와 둘레는 수종의 보통 값으로 그렸고, 나무 모양과 서 있는 자리는 추정입니다.';

// The narrower word comes first. One account is shown for one tree.
export const SPECIES = [
  [/느티/, '느티나무는 오래 살고 가지를 넓게 펼쳐 그늘이 큽니다. 그래서 마을 어귀에 심어 여름에 쉬는 정자나무로 삼거나 마을을 지키는 당산나무로 모셨고, 보호수 가운데 가장 많습니다.'],
  [/^팽나무$/, '팽나무는 소금기 섞인 바닷바람에 잘 견뎌 남부 지방과 바닷가 마을에 많습니다. 포구와 마을 어귀에서 정자나무와 당산나무가 되었고 제주에서는 폭낭이라고 부릅니다.'],
  [/푸조/, '푸조나무는 따뜻한 남부 지방과 바닷가에서 자라고 팽나무와 닮았습니다. 바닷바람에 강해 바람을 막는 숲에 심었습니다.'],
  [/곰솔/, '곰솔은 바닷가에서 자라는 소나무로 해송이라고도 합니다. 줄기 껍질이 검고 소금기와 바닷바람에 강해 바람과 모래를 막는 숲으로 심었습니다.'],
  [/^(소나무|반송|처진소나무)$/, '소나무는 한국에서 가장 친숙한 나무로 집 짓는 재목과 땔감이 되었습니다. 사철 푸르러 변하지 않는 절개를 뜻했고, 아기가 태어나면 대문에 거는 금줄에 솔가지를 끼웠습니다.'],
  [/은행/, '은행나무는 향교와 서원에 많습니다. 공자가 제자를 가르친 곳을 행단이라 하는데 한국에서는 그 나무를 은행나무로 여겨 심었습니다. 암나무와 수나무가 따로 있어 암나무에만 열매가 열립니다.'],
  [/회화/, '회화나무는 학자나무라고도 부릅니다. 옛 중국에서 높은 벼슬을 뜻하던 나무여서 조선 시대에 궁궐, 서원, 양반 집 마당에 즐겨 심었습니다.'],
  [/왕버들/, '왕버들은 물을 좋아해 냇가와 못 둑에서 자랍니다. 버드나무 무리 가운데 유난히 굵고 오래 살며, 늙으면 줄기 속이 썩어 큰 구멍이 생기기 쉽습니다.'],
  [/(버들|버드나무)$/, '버드나무 무리는 물을 좋아해 냇가, 둑, 못 가에서 잘 자랍니다. 뿌리가 흙을 붙들어 둑을 지켜 줍니다.'],
  [/^향나무$/, '향나무는 속살에서 좋은 향이 나서 깎아 제사 때 향으로 피웠습니다. 그래서 사당, 무덤, 절과 우물가에 많이 심었습니다.'],
  [/느릅/, '느릅나무는 껍질을 약으로 썼고 흉년에는 속껍질을 가루 내어 먹었습니다.'],
  [/(상수리|굴참|갈참|졸참|떡갈|신갈)/, '상수리나무, 굴참나무, 갈참나무 같은 참나무 무리에는 도토리가 열립니다. 도토리로 묵을 쑤어 먹었고 흉년에는 귀한 먹거리였습니다.'],
  [/이팝/, '이팝나무는 늦봄에 흰 꽃이 나무를 뒤덮습니다. 그 모습이 흰 쌀밥 같아서 이름이 붙었다고 하며, 꽃이 잘 피면 풍년이 든다고 믿었습니다.'],
  [/배롱/, '배롱나무는 여름에 백 일 가까이 꽃이 이어 피어 백일홍 나무라고도 합니다. 서원, 정자, 절, 무덤가에 즐겨 심었습니다.'],
  [/서어/, '서어나무는 줄기가 근육처럼 울퉁불퉁합니다. 한국 중부의 숲이 오래되어 안정되면 서어나무가 많아집니다.'],
  [/(돌배|^배나무$)/, '돌배나무는 산과 들에서 절로 자라는 배나무로 열매가 작고 단단합니다.'],
  [/^음나무$/, '음나무는 가지에 굵은 가시가 많아 엄나무라고도 합니다. 나쁜 기운이 가시에 걸려 들어오지 못한다고 믿어 가지를 대문 위에 걸었고, 봄의 새순은 개두릅이라 하여 나물로 먹습니다.'],
  [/모과/, '모과나무는 가을에 노랗고 향이 짙은 열매가 열려 차와 약으로 썼습니다. 줄기 껍질이 조각조각 벗겨져 얼룩무늬가 집니다.'],
  [/동백/, '동백나무는 남해안과 섬에서 자라며 늦겨울부터 봄까지 붉은 꽃이 핍니다. 씨에서 짠 기름은 머릿기름으로 썼습니다.'],
  [/^감나무$/, '감나무는 집 둘레에 흔히 심은 과일나무입니다. 감을 말린 곶감은 제사상에 올렸고, 까치가 먹도록 가지 끝에 몇 개 남겨 두는 감을 까치밥이라 합니다.'],
  [/물푸레/, '물푸레나무는 가지를 물에 담그면 물이 푸르게 변한다고 붙은 이름입니다. 나무가 단단하고 질겨 도리깨와 도끼 자루 같은 농기구를 만들었습니다.'],
  [/후박/, '후박나무는 남해안과 섬에서 자라는 늘푸른 넓은잎나무입니다. 껍질은 약으로 썼습니다.'],
  [/^비자나무$/, '비자나무는 남부 지방과 제주에서 자라는 늘푸른 바늘잎나무입니다. 나무는 바둑판을 만드는 가장 좋은 재목으로 쳤고 씨는 기생충 약으로 썼습니다.'],
  [/^밤나무$/, '밤나무의 밤은 대추, 감과 함께 제사상에 오르는 과일입니다.'],
  [/^뽕나무$/, '뽕나무 잎은 누에를 먹여 비단실을 얻는 데 썼습니다.'],
];

const metres = v => String(Math.round(v * 10) / 10);

/** Species name as the card tells it, or '' where the tile does not hold one: a natural monument without a tree word in its name gets a stand-in species in the bake. */
export function speciesName(s, F) {
  const name = plainSpecies(s.species, s.label, F);
  return s.rank && !String(s.label).includes(name) ? '' : name;
}

/** The account of a species name, or null. */
export const accountOf = name => (name && SPECIES.find(([word]) => word.test(name))?.[1]) || null;

/** Lines of the card. s: a site of index.js, F: species.js. */
export function reading(s, F) {
  const name = speciesName(s, F), lines = [], account = accountOf(name);
  if (name) lines.push(s.age ? `수종 ${name}, 수령 약 ${s.age}년` : `수종 ${name}`);
  if (s.height && s.girth) lines.push(`높이 ${metres(s.height)}m, 둘레 ${metres(s.girth / 100)}m`);
  else if (s.height) lines.push(`높이 ${metres(s.height)}m`);
  else if (s.girth) lines.push(`둘레 ${metres(s.girth / 100)}m`);
  if (s.count > 1) lines.push(`이 자리에 ${s.count}주가 함께 등록되어 있습니다.`);
  if (!s.rank && s.label) lines.push(`소재지 ${s.label}`);
  if (account) lines.push(account);
  lines.push((s.rank && CLASS[s.rank]) || PROTECTED, SOURCE);
  return lines;
}
