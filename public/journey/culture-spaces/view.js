import { button, element, tr } from '../directory-controls.js';
import { spaces } from './catalog.js';

const labels = [
  ['생활문화센터', '마주침공간', '방음 연습실', '주민자율공간', '특성화공간'],
  ['문예회관', '대공연장 좌석 수', '중공연장 좌석 수', '소공연장 좌석 수', '전시장 수', '교육장 수'],
  ['지방문화원', '회의실', '강당', '전시실', '도서실'],
  ['문화의집', '문화 관람실', '문화 창작실', '취미교실', '자료실'],
  ['문학관', '전시실 수', '행사, 교육, 체험 공간 수'],
];

// Keep the full translation authoritative. Split only still-joined
// romanizations of a known facility type on the corresponding sheet.
// In particular the place names Suseong, Hwaseong and Sinbu must never
// be passed separately to a general dictionary as ordinary words.
export function spaceTitle(name, sheet, whole, category) {
  if (name === whole || !whole) return whole;
  let ending;
  if (sheet === 5 && name.endsWith('생활문화센터')) ending = 'saenghwalmunhwasenteo';
  if (sheet === 6) {
    if (name.endsWith('문화예술회관')) ending = 'munhwayesulhoegwan';
    else if (name.endsWith('문예회관')) ending = 'munyehoegwan';
    else if (name.endsWith('예술회관')) ending = 'yesulhoegwan';
    else if (name.endsWith('문화회관')) ending = 'munhwahoegwan';
    else if (name.endsWith('문화예술의전당')) ending = 'munhwayesuruijeondang';
    else if (name.endsWith('예술의전당')) ending = 'yesuruijeondang';
    else if (name.endsWith('문예의전당')) ending = 'munyeuijeondang';
  }
  if (sheet === 7 && name.endsWith('문화원')) ending = 'munhwawon';
  if (sheet === 8 && name.endsWith('문화의집')) ending = 'munhwauijip';
  if (sheet === 9 && name.endsWith('문학관')) ending = 'munhakgwan';
  if (!ending || !whole.endsWith(ending)) return whole.length > 22 ? compoundTitle(whole) : whole;
  let stem = whole.slice(0, -ending.length).trimEnd();
  if (!stem) return whole;
  // Undo consonant assimilation at a boundary that is now a space.
  const boundary = name.lastIndexOf('문');
  const batchim = (name.charCodeAt(boundary - 1) - 0xac00) % 28;
  if (name.endsWith('문화원') || name.endsWith('문학관') || name.endsWith('문화예술회관')) {
    if (batchim === 1 && stem.endsWith('ng')) stem = stem.slice(0, -2) + 'k';
    if (batchim === 17 && stem.endsWith('m')) stem = stem.slice(0, -1) + 'p';
  }
  if (stem === 'Hanbin' && name === '한빛문학관') stem = 'Hanbit';
  if (stem.endsWith('teukbyeoljachido')) stem = stem.slice(0, -'teukbyeoljachido'.length) + ' Special Self-Governing Province';
  if (stem.endsWith('Dong')) stem = stem.replace(/(\d+)Dong$/, ' $1-dong');
  return stem + ' ' + (ending === 'munhwahoegwan' ? 'Cultural Hall' : category);
}

// The remaining long labels include branch names, nicknames and buildings
// shared with other institutions. Match the reviewed fallback text, so an
// actual translation added later takes precedence without a second lookup.
function compoundTitle(whole) {
  switch (whole) {
    case 'Donggugungmincheyungmunyesenteo': return 'Dong-gu Sports and Arts Centre';
    case 'Hasosaenghwalmunhwasenteo Walk': return 'Haso Community Arts Centre Sanchaek';
    case 'Hongseonggunpyeongsaenghakseupgwan': return 'Hongseong-gun Lifelong Learning Centre';
    case 'Hongjumunhwacheyuksenteo': return 'Hongju Culture and Sports Centre';
    case 'Dalseosaenghwalmunhwasenteo Song Hyeonjeom': return 'Dalseo Community Arts Centre, Songhyeon Branch';
    case 'Jeonghoseungmunhakgwan(Community arts centre)': return 'Jeong Ho-seung Literature Centre (Community Arts Centre)';
    case 'Seonnammyeonbokhammunhwacheyuksenteo(Seongjubandabicheyuksenteo)':
      return 'Seonnam-myeon Culture and Sports Complex (Seongju Bandabi Sports Centre)';
    case 'Geumseongmyeononnuriteo': return 'Geumseong-myeon Onnuriteo';
    case 'Pohangsiripjungangateuhol': return 'Pohang Municipal Central Art Hall';
    case 'Dongducheonsiminhoegwan': return 'Dongducheon Civic Hall';
    case 'Seongnamseohyeonmunhwauijip Community arts centre': return 'Seongnam Seohyeon House of Culture Community Arts Centre';
    case 'Jeongjotemagongyeonjang': return 'Jeongjo Theme Theatre';
    case 'Gyeonggichangjakkaempeoseu Community arts centre': return 'Gyeonggi Creative Campus Community Arts Centre';
    case 'Hwaseong-si Saenghwalmunhwachangjakso': return 'Hwaseong-si Community Arts Studio';
    case 'Goseonggunmunhwacheyuksenteo': return 'Goseong-gun Culture and Sports Centre';
    case 'Gimhaeseobumunhwasenteo': return 'Gimhae Western Culture Centre';
    case 'Jonghapsahoebokjigwan(Hong Ragwon)': return 'Community Welfare Centre (Hongnakwon)';
    case 'Changwonjungangdoseogwan Community arts centre(Darak)': return 'Changwon Central Library Community Arts Centre (Darak)';
    case 'Jinhaeateuhol(Jinhaeguminhoegwan)': return 'Jinhae Art Hall (Jinhae District Hall)';
    case 'Gunbungmyeonbokjihoegwan': return 'Gunbuk-myeon Welfare Hall';
    case 'Gangneungdanojejeonsugyoyukgwan': return 'Gangneung Danoje Training Centre';
    case 'Yanggumunhwabokjisenteo': return 'Yanggu Culture and Welfare Centre';
    case 'Chuncheoninhyeonggeukjang': return 'Chuncheon Puppet Theatre';
    case 'Bupyeongsaenghwalmunhwasenteo Gonggam168': return 'Bupyeong Community Arts Centre Gonggam168';
    case 'Gochangmunhwauijeondang': return 'Gochang Culture Hall';
    case 'Gunminyesulhoegwan(Sunchanghyangtohoegwan)': return 'County Arts Centre (Sunchang Local Heritage Hall)';
    case 'Jeonjuhanbyeongmunhwagwan': return 'Jeonju Hanbyeok Culture Centre';
    case 'Hanguksorimunhwauijeondang': return 'Korean Sound Culture Hall';
    case 'Gangjingunsimunhakpaginyeomgwan': return 'Gangjin-gun Simunhakpa Memorial Hall';
    case 'Mokposiminmunhwacheyuksenteo': return 'Mokpo Civic Culture and Sports Centre';
    case 'Ungchonmunhwabokjisenteo': return 'Ungchon Culture and Welfare Centre';
    case 'Goyangsaenghwalmunhwasenteo(Arammadang)': return 'Goyang Community Arts Centre (Aram Madang)';
    case 'Goyangsaenghwalmunhwasenteo(Eoullimmadang)': return 'Goyang Community Arts Centre (Eoullim Madang)';
    case 'Goyangsaenghwalmunhwasenteo(Hosumadang)': return 'Goyang Community Arts Centre (Hosu Madang)';
    default: return whole;
  }
}

// Keep only the last three filtered districts for this calendar instance.
// A closed dialog releases its entries along with its panel.
const recent = new WeakMap();

async function districtRows(root, key, signal) {
  let entries = recent.get(root);
  if (entries?.has(key)) return entries.get(key);
  const rows = await spaces(key, signal);
  if (!signal.aborted) {
    if (!entries) recent.set(root, entries = new Map());
    if (entries.size === 3) entries.delete(entries.keys().next().value);
    entries.set(key, rows);
  }
  return rows;
}

export async function showSpaces(root, key, place, signal) {
  const rows = await districtRows(root, key, signal);
  if (signal.aborted) return;
  const chunk = document.createDocumentFragment();
  element('strong', chunk, place(key));
  element('small', chunk, tr('문화체육관광부 2026 전국 문화기반시설 총람, 2026년 1월 1일 기준'));
  element('small', chunk, tr('기록된 공간만 표시합니다. 행사 개최 장소와 현재 운영 여부는 확인되지 않았습니다.'));
  const cards = element('div', chunk);
  let start = 0;
  const size = 4;
  function draw() {
    cards.replaceChildren();
    const end = Math.min(start + size, rows.length);
    for (let i = start; i < end; i++) {
      const row = rows[i], sheet = row[2], fields = labels[sheet - 5];
      const card = element('article', cards);
      const category = tr(fields[0]);
      element('strong', card, spaceTitle(row[1], sheet, place(row[1]), category));
      element('small', card, category);
      let description = '';
      for (let j = 4; j < row.length; j++) {
        if (!row[j]) continue;
        if (description) description += ' / ';
        description += tr(fields[j - 3]);
        if (sheet === 6 || sheet === 9) description += ' ' + row[j];
      }
      element('div', card, description);
    }
    if (rows.length > size) {
      const bar = element('div', cards, null, 'md-bar');
      button(bar, tr('이전'), () => { start -= size; draw(); }).disabled = start === 0;
      element('output', bar, (start + 1) + ' - ' + end + ' / ' + rows.length);
      button(bar, tr('다음'), () => { start += size; draw(); }).disabled = end === rows.length;
    }
  }
  draw();
  root.replaceChildren(chunk);
}
