// Three-path field trip: nine local observations become a replayable route.
// This module keeps game progress separate from the quiz notebook so an
// unfinished branch can be resumed without replacing quiz records.
export const STORAGE_KEY = 'seoulworld.journey.three-path.v1';
export const SEGMENTS = 9;

export function routeIndex(route, segment) {
  let index = segment;
  for (let i = 0; i < segment; i++) index = (index + route[i] * 2 + 1) % regions.length;
  return index;
}

const regions = [
  ['강원 영월군', 'Yeongwol, Gangwon'], ['충북 단양군', 'Danyang, North Chungcheong'],
  ['전남 완도군', 'Wando, South Jeolla'], ['경북 안동시', 'Andong, North Gyeongsang'],
  ['제주 제주시', 'Jeju City, Jeju'], ['전북 남원시', 'Namwon, North Jeolla'],
  ['경남 통영시', 'Tongyeong, South Gyeongsang'], ['충남 서천군', 'Seocheon, South Chungcheong'],
  ['대구 달성군', 'Dalseong, Daegu'],
];

const choices = [
  [['물길을 따라 측량', 'Follow the waterline', 'water'], ['시장 골목을 기록', 'Record the market lane', 'people'], ['옛길 표석을 찾기', 'Find the old-road marker', 'heritage']],
  [['강변 단면을 스케치', 'Sketch the river section', 'water'], ['마을 회관에서 구술 채록', 'Collect an oral history', 'people'], ['성곽의 방향을 대조', 'Compare the fortress bearings', 'heritage']],
  [['갯벌의 물때를 관찰', 'Observe the tidal flat', 'water'], ['섬 배편의 흐름을 기록', 'Record the island ferry flow', 'people'], ['등대의 역사층을 살피기', 'Read the lighthouse layers', 'heritage']],
  [['논두렁의 관개선을 따라가기', 'Trace the irrigation line', 'water'], ['장터의 이동 경로를 그리기', 'Map the market movement', 'people'], ['고택의 축을 측정', 'Measure the old-house axis', 'heritage']],
  [['해안 바람의 방향을 표시', 'Mark the coastal wind', 'water'], ['해녀 공동체의 표식을 기록', 'Record the haenyeo markers', 'people'], ['돌담의 시대 단서를 찾기', 'Find clues in the stone walls', 'heritage']],
  [['하천 합류점을 관찰', 'Observe the river confluence', 'water'], ['장인의 작업 순서를 듣기', 'Listen to a craft sequence', 'people'], ['고분의 배치를 비교', 'Compare the burial mounds', 'heritage']],
  [['항구의 조류를 확인', 'Check the harbour current', 'water'], ['어시장 새벽을 기록', 'Record the dawn fish market', 'people'], ['봉수대의 시야를 확인', 'Check the beacon sightline', 'heritage']],
  [['갈대밭의 물 흐름을 표시', 'Mark water through the reed bed', 'water'], ['철새 관찰자의 기록을 대조', 'Compare birdwatchers’ notes', 'people'], ['옛 포구 흔적을 찾기', 'Find the old-port trace', 'heritage']],
  [['저수지 수위를 기록', 'Record the reservoir level', 'water'], ['농촌 버스의 정류 순서를 관찰', 'Observe the rural bus order', 'people'], ['도읍지의 경계를 대조', 'Compare the old-town boundary', 'heritage']],
];

const observations = {
  water: [['수면의 반사선이 끊긴 곳을 표시', 'Mark where the reflection line breaks'], ['물이 모이는 낮은 지점을 기록', 'Record the low point where water gathers']],
  people: [['서로 다른 두 목소리를 분리해 기록', 'Record two different voices separately'], ['반복되는 이동 순서를 화살표로 표시', 'Mark the repeated movement with arrows']],
  heritage: [['후대에 덧댄 흔적을 따로 표시', 'Mark later additions separately'], ['방향과 재료가 바뀌는 지점을 기록', 'Record where direction and material change']],
};

const endings = [
  {id: 'river', title: ['물의 기억', 'Memory of water'], need: {water: 4, people: 2, heritage: 1}},
  {id: 'living', title: ['살아 있는 길', 'The living route'], need: {water: 2, people: 4, heritage: 1}},
  {id: 'layers', title: ['겹쳐진 시간', 'Layered time'], need: {water: 1, people: 2, heritage: 4}},
  {id: 'weave', title: ['세 길의 직조', 'Woven three paths'], need: {water: 3, people: 3, heritage: 3}},
];

const empty = () => ({version: 1, active: null, endings: [], rewards: []});
const validText = value => typeof value === 'string' && value.length < 80 && !/[\u0000-\u001f<>]/.test(value);

export function decode(text) {
  if (!text) return empty();
  try {
    const value = JSON.parse(text);
    if (value?.version !== 1 || !Array.isArray(value.endings) || !Array.isArray(value.rewards)) return empty();
    const endingsFound = value.endings.filter(validText).filter((v, i, a) => a.indexOf(v) === i && endings.some(e => e.id === v));
    const rewards = value.rewards.filter(validText).filter((v, i, a) => a.indexOf(v) === i && endings.some(e => e.id === v));
    const active = value.active;
    if (!active) return {...empty(), endings: endingsFound, rewards};
    if (!Number.isInteger(active.segment) || active.segment < 0 || active.segment > SEGMENTS ||
        !Array.isArray(active.route) || active.route.length !== active.segment ||
        !active.route.every(n => Number.isInteger(n) && n >= 0 && n < 3) ||
        !Array.isArray(active.notes) || active.notes.length !== active.segment ||
        !active.notes.every(n => Number.isInteger(n) && n >= 0 && n < 2)) return {...empty(), endings: endingsFound, rewards};
    return {version: 1, active: {segment: active.segment, route: active.route.slice(), notes: active.notes.slice()}, endings: endingsFound, rewards};
  } catch { return empty(); }
}

function save(storage, state) {
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* play continues in memory */ }
}

export function createTrip(storage, seed = null) {
  const state = decode(storage?.getItem(STORAGE_KEY));
  const active = state.active || {segment: 0, route: [], notes: []};
  const trip = {
    state, active,
    choose(choice, note) {
      if (active.segment >= SEGMENTS || !Number.isInteger(choice) || choice < 0 || choice > 2 || !Number.isInteger(note) || note < 0 || note > 1) return false;
      active.route.push(choice); active.notes.push(note); active.segment++;
      state.active = active; save(storage, state); return true;
    },
    finish() {
      if (active.segment !== SEGMENTS) return null;
      const counts = {water: 0, people: 0, heritage: 0};
      active.route.forEach((choice, i) => { counts[choices[routeIndex(active.route, i)][choice][2]]++; });
      const ending = endings.find(e => Object.entries(e.need).every(([kind, count]) => counts[kind] >= count)) || endings[3];
      if (!state.endings.includes(ending.id)) state.endings.push(ending.id);
      const firstReward = !state.rewards.includes(ending.id);
      if (firstReward) state.rewards.push(ending.id);
      state.active = null; save(storage, state);
      return {ending, counts, firstReward};
    },
    restart() { state.active = {segment: 0, route: [], notes: []}; save(storage, state); return createTrip(storage, seed); },
  };
  return trip;
}

export function openThreePath(ui, storage) {
  const {button, note, body, el, en, reset, valid, signal, back} = ui;
  const t = (ko, english) => en ? english : ko;
  const state = decode(storage?.getItem(STORAGE_KEY));
  function screen(title) { const token = reset(); body.replaceChildren(); el('h2', title, 'margin:12px 0;font-size:20px;line-height:1.4'); return fn => button(fn.label, () => { if (valid(token)) fn.run(); }); }
  function home() {
    const act = screen(t('세 길 답사기', 'Three-path field trip'));
    note(t('9구간에서 현장을 고르고 관찰을 남기면 다음 길과 결말이 달라집니다.', 'Choose a site and leave an observation across nine segments. Your route and ending will change.'));
    if (state.active) act({label: t('이어서 답사', 'Resume trip'), run: play});
    act({label: t('새 답사 시작', 'Start a new trip'), run: () => { state.active = {segment: 0, route: [], notes: []}; save(storage, state); play(); }});
    act({label: t('결말 도감', 'Ending collection'), run: collection});
    act({label: t('‹ 탐방 수첩', '‹ Expedition journal'), run: back});
  }
  function play() {
    const trip = createTrip(storage), i = trip.active.segment;
    if (i >= SEGMENTS) return result(trip.finish());
    const place = routeIndex(trip.active.route, i);
    const [ko, english] = regions[place]; const act = screen((en ? english : ko) + '  ·  ' + t('구간 ', 'Segment ') + (i + 1) + '/' + SEGMENTS);
    note(t('현장에서 무엇을 먼저 볼까요?', 'What will you look at first on site?'));
    choices[place].forEach((choice, index) => act({label: (en ? choice[1] : choice[0]), run: () => observe(trip, index, place)}));
    act({label: t('‹ 답사 메뉴', '‹ Field trip menu'), run: home});
  }
  function observe(trip, choice, place) {
    const act = screen(t('관찰 기록', 'Observation record')); const kind = choices[place][choice][2];
    note(t('선택한 현장: ', 'Selected site: ') + (en ? choices[trip.active.segment][choice][1] : choices[trip.active.segment][choice][0]));
    observations[kind].forEach((item, index) => act({label: en ? item[1] : item[0], run: () => { trip.choose(choice, index); play(); }}));
    act({label: t('‹ 현장 선택', '‹ Choose site'), run: play});
  }
  function result(outcome) {
    const act = screen(t('답사 결말', 'Field trip ending')); note(en ? outcome.ending.title[1] : outcome.ending.title[0]);
    note(t('물길 ', 'Water ') + outcome.counts.water + ' · ' + t('생활 ', 'Living ') + outcome.counts.people + ' · ' + t('시간 ', 'Heritage ') + outcome.counts.heritage);
    note(outcome.firstReward ? t('새 결말 보상을 기록했어요.', 'A new ending reward was recorded.') : t('이미 수집한 결말입니다. 보상은 중복 지급되지 않아요.', 'This ending is already collected. The reward is not duplicated.'));
    act({label: t('다른 선택으로 재답사', 'Replay with different choices'), run: () => { state.active = {segment: 0, route: [], notes: []}; save(storage, state); play(); }});
    act({label: t('결말 도감 보기', 'View ending collection'), run: collection});
    act({label: t('‹ 답사 메뉴', '‹ Field trip menu'), run: home});
  }
  function collection() {
    const act = screen(t('결말 도감', 'Ending collection')); const current = decode(storage?.getItem(STORAGE_KEY));
    note(t('수집한 결말 ', 'Collected endings ') + current.endings.length + '/' + endings.length);
    endings.forEach(ending => note((current.endings.includes(ending.id) ? '✓ ' : '○ ') + (en ? ending.title[1] : ending.title[0]) + (current.rewards.includes(ending.id) ? ' · ★' : '')));
    act({label: t('‹ 답사 메뉴', '‹ Field trip menu'), run: home});
  }
  if (signal?.aborted) return; signal?.addEventListener('abort', () => {}, {once: true}); home();
}

export const __data = {regions, choices, observations, endings};
