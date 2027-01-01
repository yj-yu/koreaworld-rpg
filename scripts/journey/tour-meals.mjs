// Resolve public pins at build time so that search and tasting share one
// small list, without loading the full tour catalogue to search for food.
import { ROUTES } from '../../public/journey/tour-data.js';
import { directory, menu } from '../../public/journey/meals/menu.js';

function only(rows, label) {
  if (rows.length !== 1) throw Error('Check tasting location: ' + label);
  return rows[0];
}

function tourStop(city, name, kind) {
  const route = only(ROUTES.filter(r => r[0] === city), city);
  const matches = [];
  for (let i = 1; i < route.length; i += 4) {
    if (route[i+2] === kind && route[i+3] === name)
      matches.push([route[i] / 1e6, route[i+1] / 1e6]);
  }
  return only(matches, name);
}

// The city registry uses '세종', while the market directory uses '세종시'.
function market(pack, district, name) {
  const row = only(pack.rows.filter(r => r[0] === name && r[1] === district), name);
  return [row[2] / 1e6, row[3] / 1e6];
}

// Each dish appears in a MOIS 3045247 listing for the same municipality (2026 Q3).
// The market or station marks a game stop. Vendor menus can differ.
// Resolve these pairs only at build time. No names, prices or extra requests
// from the directory are needed in the discovery loop.
// Most pins are already on a walking tour. Keep the station and terminal stops
// distinct from the market stops, without placing food at heritage sites.
const gyeonggi = [
  ['고양시', '일산시장', '뼈칼국수', '🍜'],
  ['과천시', '과천새서울프라자시장', '간장계란밥', '🍳'],
  ['광명시', '광명전통시장', '멸치주먹밥', '🍙'],
  ['광주시', '경안시장', '메밀전', '🥞'],
  ['구리시', '구리전통시장', '야채곱창', '🥢'],
  ['군포시', '산본시장', '장터국밥', '🍲'],
  ['김포시', '양곡시장', '열무냉국수', '🍜'],
  ['남양주시', '남양주장현 전통시장', '뚝배기불고기', '🥩'],
  ['동두천시', '동두천제일시장', '부대볶음', '🍳', 'daily'],
  ['부천시', '중동사랑시장', '손수제비', '🥣'],
  ['성남시', '하대원공설시장', '치즈등갈비찜', '🧀'],
  ['수원시', '팔달문시장', '양념치킨', '🍗'],
  ['시흥시', '오이도전통수산시장', '삼치구이', '🐟', 'daily'],
  ['안산시', '스타프라자전통시장', '고추장불고기', '🥩'],
  ['안양시', '안양남부시장', '우렁된장찌개', '🍲'],
  ['양주시', '양주역 관광안내소', '들기름막국수', '🍜', 'station'],
  ['여주시', '여주종합터미널', '찐만두', '🥟', 'terminal'],
  ['연천군', '전곡전통시장', '시래기들깨탕', '🥣', 'daily'],
  ['오산시', '오색시장', '표고김치만두', '🥟'],
  ['용인시', '용인중앙시장', '김치칼국수', '🍜'],
  ['의왕시', '의왕도깨비시장', '단팥빵', '🍞'],
  ['의정부시', '의정부시장', '닭개장', '🍲'],
  ['하남시', '신장전통시장', '꽈배기', '🥨'],
];

function gyeonggiMeals(read, toLL) {
  const data = path => JSON.parse(read('public/data/' + path + '.json'));
  const daily = data('daily-markets/gg');
  const bus = data('bus-terminals/gyeonggi');
  const towns = directory('gg');
  function pin(town, name, source) {
    if (source === 'daily') return market(daily, town, name);
    if (source === 'terminal') {
      const row = only(bus.t.filter(r => r[0] === name && bus.c[r[4]]?.split(' ')[0] === town), name);
      return toLL(row[1], row[2]);
    }
    return tourStop('경기 ' + town, name, source === 'station' ? 'l' : 'm');
  }
  return gyeonggi.map(([town, name, dish, icon, source]) => {
    const [key, , , hash] = only(towns.filter(r => r[1] === town), town);
    const dishes = menu(data('local-meals/' + hash), key);
    if (!dishes.some(r => r.dish === dish)) throw Error('Check district menu: ' + town + ' ' + dish);
    return ['경기 ' + town, name, ...pin(town, name, source), dish, icon];
  });
}

// These are regional game dishes, not a list of vendors. See docs/TOUR-MEALS.md.
export function bakeTourMeals(read, toLL) {
  const dishes = {
    '강원 동해시': ['동쪽바다중앙시장', '곰치국', '🍲'],
    '강원 삼척시': ['삼척중앙시장', '성게백반', '🍚'],
    '강원 속초시': ['속초관광수산시장', '오징어순대', '🦑'],
    '강원 영월군': ['서부아침시장', '메밀전병', '🥞'],
    '강원 춘천시': ['춘천중앙시장', '닭갈비', '🍗'],
    '강원 태백시': ['황지자유시장', '물닭갈비', '🍲'],
    '강원 홍천군': ['홍천중앙시장', '찐찰옥수수', '🌽'],
    '경남 통영시': ['북신전통시장', '충무김밥', '🍙'],
    '경북 김천시': ['부곡시장', '자두화채', '🍹'],
    '경북 영주시': ['영주문화시장', '사과정과', '🍎'],
    '전남 목포시': ['동부시장', '낙지연포탕', '🐙'],
    '전남 여수시': ['쌍봉시장', '돌산갓김치', '🥬'],
    '전북 부안군': ['부안상설시장', '바지락죽', '🥣'],
    '전북 전주시': ['모래내시장', '전주비빔밥', '🍚'],
    '전북 정읍시': ['샘고을시장', '쌍화차', '🍵'],
    '충남 아산시': ['온양온천시장', '배깍두기', '🍐'],
    '충북 옥천군': ['옥천공설시장', '포도떡', '🍇'],
    '충북 음성군': ['음성시장', '고추전', '🌶️'],
  };
  const rows = Object.entries(dishes).map(([city, [name, dish, icon]]) =>
    [city, name, ...tourStop(city, name, 'm'), dish, icon]);

  const sj = JSON.parse(read('public/data/daily-markets/sj.json'));
  const cn = JSON.parse(read('public/data/daily-markets/cn.json'));
  const terminals = JSON.parse(read('public/data/bus-terminals/chungnam.json'));
  const terminal = only(terminals.t.filter(r =>
    r[0] === '계룡시 정류장' && terminals.c[r[4]] === '계룡시 금암동'), '계룡 금암동');
  const seosan = '서산동부전통시장(동부시장)';
  const port = '울릉도 도동항';
  rows.push(
    ['경북 울릉군', port, ...tourStop('경북 울릉군', port, 'l'), '홍합밥', '🍚'],
    ['세종', '세종전통시장', ...market(sj, '세종시', '세종전통시장'), '씨앗호떡', '🥞'],
    ['충남 계룡시', '계룡 금암동', ...toLL(terminal[1], terminal[2]), '즉석떡볶이', '🍲'],
    ['충남 서산시', seosan, ...market(cn, '서산시', seosan), '우럭포', '🐟'],
  );
  rows.push(...gyeonggiMeals(read, toLL));
  return 'export function tourMeals(base) {\n  base.push(\n'
    + rows.map(row => '    ' + JSON.stringify(row)).join(',\n')
    + '\n  );\n  return base;\n}\n';
}
