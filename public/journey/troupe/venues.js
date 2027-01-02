// The map is a playbill, not transport advice. Coordinates, fares and
// opening windows are invented for a twenty-four-day production.
function house(id, title, city, x, y, favourite, seats, nights, welcome, kind) {
  return { id, title, city, x, y, favourite, seats, nights, welcome, kind };
}
export const houses = [
  house('bridge', ['다리 밑 천막', 'Underbridge tent'], ['대전', 'Daejeon'], 318, 342, 0, 34, [0, 2, 4, 5],
    ['종이배를 기다리는 어린 손님이 많습니다.', 'Young visitors are waiting for paper boats.'], 'tent'),
  house('pine', ['소나무 바람극장', 'Pine wind theatre'], ['강릉', 'Gangneung'], 538, 125, 1, 43, [1, 2, 5],
    ['해변 산책을 마친 가족들이 찾아옵니다.', 'Families stop by after their beach walk.'], 'yard'),
  house('ridge', ['메밀창고 소극장', 'Buckwheat loft'], ['평창', 'Pyeongchang'], 441, 183, 2, 30, [0, 3, 5],
    ['맷돌 이야기를 들고 오면 다락도 엽니다.', 'The attic opens for a tale about the mill.'], 'hall'),
  house('island', ['돌담 등불마당', 'Basalt lamp yard'], ['제주', 'Jeju'], 195, 704, 3, 52, [0, 1, 4],
    ['돌담에 등을 거는 저녁이 가장 붐빕니다.', 'The evening lanterns draw the largest crowd.'], 'yard'),
  house('arch', ['홍예문 안뜰', 'Brick arch court'], ['서울', 'Seoul'], 235, 144, 1, 61, [1, 4, 5],
    ['도심의 관객은 처음 보는 극본을 좋아합니다.', 'City audiences like an unfamiliar story.'], 'hall'),
  house('pier', ['창고 부두 무대', 'Warehouse quay'], ['인천', 'Incheon'], 111, 159, 3, 38, [0, 2, 3],
    ['뱃고동이 들릴 때 조명을 맞춰 주세요.', 'Match the lanterns to the ship horns.'], 'tent'),
  house('willow', ['버들섬 나루', 'Willow island landing'], ['춘천', 'Chuncheon'], 356, 74, 0, 36, [1, 3, 5],
    ['호숫가 나루에서 답장을 기다립니다.', 'A reply is due at the lakeside.'], 'yard'),
  house('paper', ['한지 병풍방', 'Paper screen room'], ['전주', 'Jeonju'], 232, 436, 2, 40, [0, 1, 3],
    ['두꺼운 한지 뒤에서 달빛이 부드러워집니다.', 'Thick paper softens the moonlight.'], 'hall'),
  house('reed', ['갈대 정거장', 'Reed stop'], ['순천', 'Suncheon'], 277, 572, 0, 39, [2, 4, 5],
    ['철새가 지나면 그림자를 띄워 주세요.', 'Cast the shadows after the birds fly by.'], 'tent'),
  house('cliff', ['벼랑 위 포구', 'Clifftop harbour'], ['목포', 'Mokpo'], 82, 562, 3, 42, [0, 1, 3, 5],
    ['바다 건너 공연 소식을 전할 자리가 있습니다.', 'The next boat carries news of your show.'], 'hall'),
  house('bay', ['바다 다리 극장', 'Bay bridge stage'], ['부산', 'Busan'], 584, 551, 3, 65, [0, 3, 4],
    ['다리의 불빛이 인형과 함께 움직입니다.', 'Bridge lights dance with the puppets.'], 'yard'),
  house('tiles', ['기와 골목 극장', 'Tiled lane theatre'], ['경주', 'Gyeongju'], 591, 414, 1, 41, [0, 2, 4],
    ['골목의 바람이 처마 아래로 모입니다.', 'The lane funnels wind under the eaves.'], 'yard'),
  house('loom', ['베틀 작업장', 'Loom workshop'], ['대구', 'Daegu'], 454, 424, 2, 48, [1, 2, 5],
    ['직조 모임이 천막을 이어 붙여 주었습니다.', 'The weavers stitched a tent for the stage.'], 'hall'),
  house('pass', ['고갯길 정원', 'Pass garden'], ['안동', 'Andong'], 502, 296, 1, 32, [0, 1, 4],
    ['고개 너머에서 온 이야기를 들려주세요.', 'Tell us a story from beyond the pass.'], 'tent'),
  house('mill', ['수차 옆 헛간', 'Waterwheel barn'], ['청주', 'Cheongju'], 327, 249, 2, 35, [2, 3, 5],
    ['물레방아를 멈추고 객석을 마련했습니다.', 'The wheel is still and the seats are ready.'], 'hall'),
  house('sun', ['빛고을 창문극장', 'Window theatre'], ['광주', 'Gwangju'], 146, 487, 0, 46, [0, 3, 4],
    ['창틀마다 작은 배가 한 척씩 놓여 있습니다.', 'A little boat rests on every windowsill.'], 'tent'),
];
export const lookup = new Map(houses.map(venue => [venue.id, venue]));

export function nearestHouse(district) {
  const name = district.split(' ').at(-1);
  if (/^전남광주 .*구$/.test(district)) return lookup.get('sun');
  const city = houses.find(venue => district.startsWith(venue.city[0]) || name === venue.city[0] + '시' ||
    name === venue.city[0] + '군');
  if (city) return city;
  const regional = {
    강원: 'ridge', 경기: 'arch', 전북: 'paper', 전남: 'reed', 전남광주: 'reed',
    충북: 'mill', 충남: 'bridge', 경북: 'pass', 경남: 'bay', 울산: 'tiles',
  };
  return lookup.get(regional[district.split(' ')[0]]) || houses[0];
}

export const lines = [
  ['pier', 'arch', 'bus'], ['arch', 'mill', 'train'],
  ['arch', 'willow', 'bus'], ['willow', 'pine', 'train'],
  ['willow', 'ridge', 'bus'], ['ridge', 'pine', 'bus'],
  ['ridge', 'mill', 'bus'], ['ridge', 'pass', 'bus'],
  ['pine', 'pass', 'train'], ['mill', 'bridge', 'bus'],
  ['pier', 'bridge', 'train'], ['bridge', 'paper', 'bus'],
  ['bridge', 'loom', 'train'], ['bridge', 'pass', 'bus'],
  ['pass', 'loom', 'bus'], ['pass', 'tiles', 'train'],
  ['tiles', 'loom', 'bus'], ['tiles', 'bay', 'bus'],
  ['loom', 'bay', 'train'], ['loom', 'reed', 'bus'],
  ['paper', 'sun', 'bus'], ['paper', 'reed', 'train'],
  ['sun', 'cliff', 'bus'], ['sun', 'reed', 'bus'],
  ['cliff', 'reed', 'bus'], ['reed', 'bay', 'train'],
  ['cliff', 'island', 'ship'], ['bay', 'island', 'ship'],
].map(([a, b, mode]) => ({ a, b, mode }));

export const transport = {
  bus: { title: ['극단 버스', 'Troupe bus'], days: 1, cost: 9, wear: 1 },
  train: { title: ['악기 열차', 'Stage train'], days: 1, cost: 16, wear: 0 },
  ship: { title: ['야간 여객선', 'Night ferry'], days: 2, cost: 19, wear: 2 },
};

export function connections(id) {
  return lines.filter(({ a, b }) => a === id || b === id)
    .map(({ a, b, mode }) => ({ to: a === id ? b : a, mode, ...transport[mode] }));
}

export const days = 24;
export function opens(venue, day) {
  return day >= 1 && day <= days && venue.nights.includes((day - 1) % 6);
}

export function nextOpening(venue, day) {
  for (let i = day; i <= days; i++) if (opens(venue, i)) return i;
  return null;
}

export function weather(venue, month, day) {
  const phase = (houses.indexOf(venue) * 17 + month * 7 + day * 13 + Math.floor(day / 4)) % 19;
  if (phase < 3) return month === 12 || month < 3 ? 'frost' : 'rain';
  return phase < 6 ? 'wind' : phase < 11 ? 'bright' : 'mild';
}

export const forecasts = {
  frost: ['서리', 'Frost'], rain: ['빗줄기', 'Rain'], wind: ['돌풍', 'Gusts'],
  bright: ['맑음', 'Clear'], mild: ['구름', 'Cloudy'],
};
