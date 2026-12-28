import { inlandMeals } from './inland-meals.mjs';
import { yeongnamMeals } from './yeongnam-meals.mjs';
import { woodlandMeals } from './woodland-meals.mjs';
import { shoreMeals } from './shore-meals.mjs';
import { localMeals } from './local-meals.mjs';

// Food associations only. No claims about vendors, GI status of meals, or stock.
// Source: NAQS, 2025-06-18, regional table on p. 3 (KOGL attribution, text).
// https://www.korea.kr/briefing/pressReleaseView.do?newsId=156711682
// https://www.korea.kr/common/download.do?fileId=198184924&tblKey=GMN
// Market anchors: SEMAS national traditional market standard, via market-directory.json.
// https://www.data.go.kr/data/15012894/standard.do
// [district, market, regional product, original in-game dish, translation, icon]
export const meals = [
  ['강원 양구군', '양구중앙시장', '양구시래기', '시래기밥', 'rice with dried radish greens', '🍚'],
  ['강원 원주시', '문막시장', '원주치악산복숭아', '복숭아화채', 'peach punch', '🍑'],
  ['강원 인제군', '기린전통시장', '인제콩', '콩국수', 'soy milk noodles', '🍜'],
  ['강원 정선군', '정선아리랑시장', '정선찰옥수수', '찐찰옥수수', 'steamed waxy corn', '🌽'],
  ['강원 철원군', '동송전통시장', '철원쌀', '쌀밥 정식', 'steamed rice set', '🍚'],
  ['강원 횡성군', '횡성시장', '횡성한우고기', '한우구이', 'grilled Korean beef', '🥩'],
  ['경기 안성시', '죽산시장', '안성배', '배숙', 'poached pear', '🍐'],
  ['경기 이천시', '장호원전통시장', '이천쌀', '쌀떡', 'rice cakes', '🍡'],
  ['경남 남해군', '남해전통시장', '남해마늘', '마늘구이', 'roasted garlic', '🧄'],
  ['경남 밀양시', '송백시장', '밀양얼음골사과', '사과정과', 'candied apples', '🍎'],
  ['경남 사천시', '곤양종합시장', '사천풋마늘', '풋마늘무침', 'seasoned green garlic', '🥗'],
  ['경남 의령군', '의령시장', '의령망개떡', '망개떡', 'leaf-wrapped rice cakes', '🍡'],
  ['경남 창녕군', '남지시장', '창녕양파', '양파전', 'onion pancakes', '🧅'],
  ['경남 창녕군', '영산시장', '창녕마늘', '마늘장아찌', 'pickled garlic', '🧄'],
  ['경남 창원시', '진동전통시장', '창원단감', '단감샐러드', 'sweet persimmon salad', '🥗'],
  ['경남 하동군', '하동공설시장', '하동녹차', '녹차떡', 'green tea rice cakes', '🍡'],
  ['경남 함안군', '가야상설시장', '함안수박', '수박화채', 'watermelon punch', '🍉'],
  ['경북 고령군', '고령대가야시장', '고령감자', '감자전', 'potato pancakes', '🥔'],
  ['경북 성주군', '성주시장', '성주참외', '참외무침', 'seasoned Korean melon', '🍈'],
  ['경북 영양군', '영양시장', '영양고춧가루', '매운 떡볶이', 'spicy rice cakes', '🌶️'],
  ['경북 영천시', '금호공설시장', '영천포도', '포도즙', 'grape juice', '🍇'],
  ['경북 예천군', '예천중앙시장', '예천참기름', '참기름비빔밥', 'sesame oil bibimbap', '🍚'],
  ['경북 의성군', '의성공설재래시장', '의성마늘', '마늘볶음밥', 'garlic fried rice', '🧄'],
  ['경북 청도군', '청도공설시장', '청도한재미나리', '미나리전', 'water dropwort pancakes', '🥬'],
  ['경북 청송군', '청송시장', '청송사과', '사과파이', 'apple pie', '🥧'],
  ['경북 포항시', '구룡포시장', '포항시금치', '시금치나물', 'seasoned spinach', '🥬'],
  ['전남 고흥군', '고흥전통시장', '고흥유자', '유자차', 'citron tea', '🍵'],
  ['전남 고흥군', '녹동전통시장', '고흥석류', '석류즙', 'pomegranate juice', '🍹'],
  ['전남 곡성군', '곡성기차마을전통시장', '곡성토란', '토란국', 'taro soup', '🍲'],
  ['전남 곡성군', '옥과5일시장', '곡성멜론', '멜론빙수', 'melon shaved ice', '🍧'],
  ['전남 광양시', '광양5일시장', '광양매실', '매실차', 'green plum tea', '🍵'],
  ['전남 나주시', '남평5일시장', '나주배', '배화채', 'pear punch', '🍐'],
  ['전남 담양군', '창평전통시장', '담양딸기', '딸기찹쌀떡', 'strawberry rice cakes', '🍓'],
  ['전남 무안군', '일로전통시장', '무안양파', '양파장아찌', 'pickled onion', '🧅'],
  ['전남 보성군', '녹차골보성향토시장', '보성녹차', '녹차빙수', 'green tea shaved ice', '🍧'],
  ['전남 보성군', '벌교전통시장', '보성키위', '키위주스', 'kiwi juice', '🥝'],
  ['전남 영광군', '영광고추특화시장', '영광고추', '고추전', 'stuffed pepper pancakes', '🌶️'],
  ['전남 영암군', '영암5일시장', '영암무화과', '무화과샐러드', 'fig salad', '🥗'],
  ['전남 진도군', '진도읍조금시장', '진도검정쌀', '흑미밥', 'black rice', '🍚'],
  ['전남 함평군', '함평천지전통시장', '함평한우', '한우국밥', 'Korean beef and rice soup', '🍲'],
  ['전남 해남군', '해남읍5일시장', '해남고구마', '군고구마', 'roasted sweet potatoes', '🍠'],
  ['전남 해남군', '우수영5일시장', '해남겨울배추', '배추전', 'cabbage pancakes', '🥬'],
  ['전북 고창군', '고창전통시장', '고창복분자', '복분자주스', 'black raspberry juice', '🍹'],
  ['전북 고창군', '흥덕전통시장', '고창수박', '수박주스', 'watermelon juice', '🍉'],
  ['전북 무주군', '무주시장', '무주사과', '사과차', 'apple tea', '🍎'],
  ['전북 순창군', '순창시장', '순창전통고추장', '고추장비빔국수', 'chili paste noodles', '🍜'],
  ['제주 서귀포시', '표선오일시장', '제주한라봉', '한라봉주스', 'Hallabong juice', '🍊'],
  ['제주 제주시', '한림민속오일시장', '제주돼지고기', '돼지고기국수', 'pork noodles', '🍜'],
  ['제주 제주시', '세화오일시장', '제주녹차', '녹차라테', 'green tea latte', '🍵'],
  ['충남 금산군', '마전시장', '금산깻잎', '깻잎전', 'perilla leaf pancakes', '🌿'],
  ['충남 예산군', '덕산시장', '예산사과', '사과주스', 'apple juice', '🍎'],
  ['충남 천안시', '성환이화시장', '천안배', '배즙', 'pear juice', '🍐'],
  ['충남 청양군', '청양전통시장', '청양고추', '고추장떡', 'spicy pepper pancakes', '🌶️'],
  ['충남 태안군', '태안서부시장', '태안달래', '달래된장국', 'wild chive soybean soup', '🍲'],
  ['충북 괴산군', '괴산전통시장', '괴산찰옥수수', '옥수수전', 'corn pancakes', '🌽'],
  ['충북 괴산군', '청천전통시장', '괴산고추', '고추장아찌', 'pickled chili peppers', '🌶️'],
  ['충북 단양군', '단양구경시장', '단양마늘', '마늘빵', 'garlic bread', '🧄'],
  ['충북 영동군', '영동전통시장', '영동포도', '포도화채', 'grape punch', '🍇'],
  ['충북 충주시', '엄정내창시장', '충주사과', '사과칩', 'apple chips', '🍎'],
  ...woodlandMeals,
  ...shoreMeals,
  ...localMeals,
  ...inlandMeals,
  ...yeongnamMeals,
];

// Reuse the directory's vetted coordinates without shipping a second catalogue
// or loading its JSON on the game thread. Keep metro discovery and quiz keys intact.
export function bakeMeals(markets, cities) {
  const used = new Set();
  const rows = meals.map(([city, name, product, dish, , icon]) => {
    const matches = markets.filter(r => r[0] === name && r[1] === city);
    const [province, town] = city.split(' ');
    const expected = province === '제주' ? province : town.slice(0, -1);
    if (!product.startsWith(expected) || !cities.some(c => c.id === city)) throw Error(city);
    if (matches.length !== 1 || used.has(name)) throw Error('Check market: ' + city + ' ' + name);
    used.add(name);
    const [, , , lat, lon] = matches[0];
    return JSON.stringify([city, name, lat, lon, dish, icon]);
  });
  return '// Game dishes inspired by regional products. SEMAS locations. See scripts/journey/regional-meals.mjs.\n'
    + 'export function regionalMeals() { return [\n' + rows.join(',\n') + '\n]; }\n';
}
