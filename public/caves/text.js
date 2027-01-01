// What the ticket gate, the guide and the signs of a cave say. Every text is a key of public/i18n/en.json.
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const ROCK = { lime: '석회동굴', lava: '용암동굴', mine: '옛 광산' };
export const clock = h => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
const metres = n => n.toLocaleString('en-US');

const CLOSED = {
  rest: '🕯️ 오늘은 동굴이 쉬는 날입니다',
  flood: '🕯️ 폭우로 동굴 안 물이 불어 관람을 멈췄습니다',
  early: '🕯️ 아직 문을 열지 않았습니다. {a}에 엽니다',
  late: '🕯️ 오늘 입장은 끝났습니다. 문은 {b}에 닫습니다',
  shut: '🕯️ 오늘 관람이 끝났습니다. {a}에 다시 엽니다',
};
/** [text, slots] for a state of rules.js that is not open */
export const closedText = (state, row) => [CLOSED[state], row ? { a: clock(row[2]), b: clock(row[3]) } : {}];

function restLine(rest, L) {
  if (rest.date) return ['🕘 매월 {n}일은 쉽니다. 주말이나 공휴일이면 다음 평일에 쉽니다', { n: rest.date }];
  const day = L(DOW[rest.week]);
  if (rest.nth) return ['🕘 매월 {n}번째 {day}요일은 쉽니다', { n: rest.nth, day }];
  if (rest.market) return ['🕘 {day}요일은 쉽니다. 공휴일이나 정선 오일장 날이면 다음 날 쉽니다', { day }];
  return [rest.shift ? '🕘 {day}요일은 쉽니다. 공휴일이면 다음 날 쉽니다' : '🕘 {day}요일은 쉽니다', { day }];
}
/** The board at the gate, line after line. L translates a single word */
export function boardLines(cave, row, L) {
  const lines = [[cave.total > cave.open ? '🕯️ {name}: {rock}, 길이 {total}m 가운데 {open}m를 엽니다' : '🕯️ {name}: {rock}, 관람 구간 {open}m', { name: L(cave.ko), rock: L(ROCK[cave.rock]), total: metres(cave.total || 0), open: metres(cave.open) }]];
  if (row) lines.push(['🕘 오늘은 {a}부터 {b}까지 문을 엽니다', { a: clock(row[2]), b: clock(row[3]) }]);
  if (cave.rest) lines.push(restLine(cave.rest, L));
  lines.push(['🎫 어른 입장료는 {won}원입니다', { won: metres(cave.fee) }]);
  if (cave.party) lines.push(['👥 한 번에 {n}명까지 해설사와 함께 들어갑니다', { n: cave.party }]);
  if (cave.helmet) lines.push(['⛑️ 안전모를 쓰고 들어갑니다', {}]);
  return lines;
}

/** The air inside, against the air outside when that is known */
export function airLine({ temp }, outside) {
  if (!temp) return null;
  const c = temp[0] === temp[1] ? String(temp[0]) : `${temp[0]}~${temp[1]}`;
  if (!Number.isFinite(outside)) return ['🌡️ 동굴 안은 일 년 내내 {c}도입니다', { c }];
  return [outside > temp[1] + 3 ? '🌡️ 바깥은 {o}도, 동굴 안은 {c}도로 서늘합니다' : outside < temp[0] - 3 ? '🌡️ 바깥은 {o}도, 동굴 안은 {c}도로 따뜻합니다' : '🌡️ 바깥은 {o}도, 동굴 안은 {c}도입니다', { o: Math.round(outside), c }];
}

const KIND = {
  mite: '천장에서 떨어진 물방울이 바닥에 쌓아 올린 석순입니다',
  mites: '물방울이 떨어진 자리마다 작은 석순이 돋았습니다',
  tites: '천장의 물방울이 석회질을 남기며 아래로 자란 종유석입니다',
  straw: '속이 빈 대롱 모양 종유관입니다. 끝에 물방울이 맺혀 지금도 자랍니다',
  column: '종유석과 석순이 만나 하나가 된 석주입니다',
  throne: '흘러내린 석회질이 굳어 의자처럼 넓게 퍼졌습니다',
  rim: '흐르던 물이 석회질 둑을 쌓아 만든 계단 모양 웅덩이입니다',
  pearl: '물방울이 굴려 만든 동굴진주와 노른자 모양 심이 든 석순입니다',
  flow: '벽을 타고 흐른 물이 폭포처럼 굳은 유석입니다',
  curtain: '비스듬한 천장을 따라 흐른 물이 얇은 막으로 자란 커튼입니다',
  bacon: '붉은 줄무늬가 든 얇은 커튼이라 베이컨 시트라고 부릅니다',
  coral: '벽에 산호처럼 돋은 석회질 알갱이입니다',
  flower: '벽에서 꽃처럼 사방으로 자란 결정입니다',
  channel: '물이 천장을 깎으며 흘러간 자국입니다',
  falls: '동굴 속 물길이 떨어지는 폭포입니다',
  drowned: '바다가 낮았던 시절에 자란 석순이 지금은 물에 잠겨 있습니다',
  soot: '임진왜란 때 숨어 지낸 고씨 가족이 불을 피운 자리로 전합니다',
  lines: '흐르던 용암의 높이가 벽에 남긴 줄입니다',
  shelf: '용암의 겉이 벽에 붙어 굳으며 선반처럼 남았습니다',
  raft: '천장에서 떨어진 바위가 용암에 떠내려가다 멈춘 자리입니다',
  toes: '녹은 천장이 방울져 굳은 짧은 용암종유입니다',
  lavacolumn: '천장에서 쏟아진 용암이 바닥에 쌓여 굳은 기둥입니다',
  pillar: '용암이 두 갈래로 갈라졌다 다시 만난 자리에 남은 기둥입니다',
  lake: '물이 고여 만들어진 자리입니다. 난간 밖은 깊습니다',
  vein: '석영 속에 금이 섞인 금맥입니다',
  cart: '광석을 실어 나르던 광차입니다',
  seats: '갱도 속 넓은 공간에 꾸민 공연장입니다',
  casks: '서늘한 갱도에 둔 와인 통입니다',
};
export const SHAPES = Object.keys(KIND);
/** Lines about one named formation: [text, slots][] */
export function sightLines({ ko, k, h }, L) {
  const tall = h >= 1 && !['lake', 'cart', 'seats', 'casks', 'lines', 'channel', 'vein', 'soot'].includes(k);
  return [[tall ? '🔦 {name}, 높이 {h}m쯤' : '🔦 {name}', { name: L(ko), h }], [KIND[k], {}]];
}
