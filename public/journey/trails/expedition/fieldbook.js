// Branching field observations for the nine-leg Three Roads Expedition.
// This layer is deliberately separate from walking certificates: changing a
// field choice never rewrites a completed leg or grants the same ending twice.
const make = (id, label, detail, next, trait) => ({ id, label, detail, next, trait });
const choices = [
  [
    make('ridge', '능선의 바람을 따라 기록', '바람이 센 쪽의 표식과 능선을 관찰한다.', '다음 구간에서는 높은 곳의 흔적을 먼저 찾는다.', 'wind'),
    make('shelter', '쉼터의 사용 흔적을 기록', '사람이 머문 자리와 비어 있는 자리를 비교한다.', '다음 구간에서는 쉬어 갈 자리의 방향을 살핀다.', 'village'),
    make('water', '물길의 소리를 기록', '물소리와 지형이 만나는 지점을 표시한다.', '다음 구간에서는 낮은 곳으로 이어지는 길을 살핀다.', 'water'),
  ],
  [
    make('lookback', '돌아본 풍경을 기록', '지나온 길을 뒤돌아보고 가장 오래 남는 선을 적는다.', '앞 구간의 기록과 이어지는 전망을 찾는다.', 'wind'),
    make('trace', '길의 흔적을 따라 기록', '발자국·표지·마모된 길 가장자리를 관찰한다.', '사람이 실제로 이용한 길을 우선해 찾는다.', 'village'),
    make('shade', '그늘의 변화를 기록', '빛이 끊기는 지점과 머물기 좋은 그늘을 표시한다.', '다음 구간에서는 빛과 물의 경계를 살핀다.', 'water'),
  ],
  [
    make('summit', '가장 높은 곳을 기록', '오르막의 끝과 내려다보이는 경계를 적는다.', '마지막에는 능선에서 본 길을 결말로 묶는다.', 'wind'),
    make('meeting', '사람이 만난 자리를 기록', '벤치·쉼터·이정표가 만드는 만남의 장소를 적는다.', '마지막에는 함께 걷는 사람의 흔적을 결말로 묶는다.', 'village'),
    make('stream', '다음 물길을 기록', '물이 모이고 흩어지는 방향을 마지막 지도에 남긴다.', '마지막에는 물길을 따라 이어진 길을 결말로 묶는다.', 'water'),
  ],
];
const endings = {
  wind: { id:'wind', title:'바람의 능선', reward:'능선에 남긴 방향표', story:'세 번의 관찰에서 높은 곳과 돌아본 풍경을 이어, 다음 답사자가 능선을 읽을 수 있는 표식을 남겼어요.' },
  water: { id:'water', title:'물길의 지도', reward:'물소리를 그린 접지 지도', story:'낮은 곳과 그늘의 변화를 이어, 보이지 않던 물길이 아홉 구간의 지도 위에 드러났어요.' },
  village: { id:'village', title:'사람의 쉼표', reward:'빈 벤치를 위한 책갈피', story:'쉼터와 길의 흔적을 이어, 먼저 온 사람과 다음 사람을 연결하는 쉼표를 남겼어요.' },
};
const key = (chapterId, index) => chapterId + ':' + index;
const valid = value => typeof value === 'string' && /^[a-z]+$/.test(value);
function cleanChoices(source) {
  const result = {};
  if (!source || typeof source !== 'object' || Array.isArray(source)) return result;
  for (const [id, value] of Object.entries(source)) {
    const [chapter, index] = id.split(':');
    if (!/^[a-z]+$/.test(chapter) || !/^\d$/.test(index) || !valid(value)) continue;
    if (choices[Number(index)]?.some(item => item.id === value)) result[id] = value;
  }
  return result;
}
function cleanEndings(source) {
  if (!Array.isArray(source)) return [];
  return [...new Set(source.filter(id => Object.hasOwn(endings, id)))];
}
export function readFieldbook(book) {
  const source = book?.expedition ?? (book?.choices ? book : null);
  return { version: 1, choices: cleanChoices(source?.choices), endings: cleanEndings(source?.endings) };
}
export function fieldFor(chapterId, index) { return choices[index] ?? choices[0]; }
export function choiceFor(book, chapterId, index) {
  const selected = readFieldbook(book).choices[key(chapterId, index)];
  return fieldFor(chapterId, index).find(item => item.id === selected) ?? null;
}
export function recordObservation(book, chapterId, index, choiceId) {
  const next = readFieldbook(book);
  const option = fieldFor(chapterId, index).find(item => item.id === choiceId);
  if (!option || !/^[a-z]+$/.test(chapterId) || !Number.isInteger(index) || index < 0 || index > 2) return null;
  next.choices[key(chapterId, index)] = option.id;
  return next;
}
export function effectiveClue(chapter, index, book) {
  const base = chapter.legs[index]?.clue ?? '';
  const previous = index > 0 ? choiceFor(book, chapter.id, index - 1) : null;
  return previous ? previous.next + ' ' + base : base;
}
export function candidateEnding(chapterId, book, done = 3) {
  const state = readFieldbook(book);
  if (done < 3) return null;
  const selected = [0, 1, 2].map(i => state.choices[key(chapterId, i)]).filter(Boolean);
  if (selected.length !== 3) return null;
  const scores = {wind:0, water:0, village:0};
  for (const [index, id] of selected.entries()) scores[fieldFor(chapterId, index).find(item => item.id === id).trait]++;
  return endings[Object.entries(scores).sort((a,b) => b[1] - a[1] || ['wind','water','village'].indexOf(a[0]) - ['wind','water','village'].indexOf(b[0]))[0][0]];
}
export function fieldProgress(chapter, book, done) {
  const state = readFieldbook(book);
  const selected = [0,1,2].map(index => choiceFor(book, chapter.id, index));
  const candidate = candidateEnding(chapter.id, book, done);
  return { choices: selected, complete: selected.every(Boolean), candidate,
    claimed: candidate ? state.endings.includes(candidate.id) : false,
    endings: state.endings.map(id => endings[id]).filter(Boolean) };
}
export function collectEnding(book, chapterId, done) {
  const next = readFieldbook(book), ending = candidateEnding(chapterId, next, done);
  if (!ending || next.endings.includes(ending.id)) return { state: next, ending, added: false };
  next.endings.push(ending.id);
  return { state: next, ending, added: true };
}
export function allEndings(book) { return readFieldbook(book).endings.map(id => endings[id]).filter(Boolean); }
