// Seasonal Seogwipo orchard harvest: weather-aware pick, sort, and pack.
import { VISIT_SITES } from './visit-sites.js';

export const HARVEST = 'orchard-harvest';
const seasons = [['겨울','봄','여름','가을'],['Winter','Spring','Summer','Autumn']];
const stages = [['수확 준비','개화 뒤 열매를 살펴보세요.'],['생육 중','열매의 크기와 잎의 색을 비교하세요.'],['선별 시기','빛깔과 흠집을 확인하세요.'],['겨울 수확','익은 열매만 조심히 따세요.']];
const weatherNames = { sunny:['맑음','Sunny'], rain:['비','Rain'], wind:['바람','Wind'], frost:['서리','Frost'] };
const basePick = ['careful','quick'];
const sort = ['premium','market'];
const pack = ['crate','basket'];
const MAX_HISTORY = 15;
const seasonOf = day => day < 59 || day >= 334 ? 0 : day < 151 ? 1 : day < 243 ? 2 : 3;
const label = (s,en) => seasons[Number(en)][s];
const text = (s,en) => en ? s[1] : s[0];
const weatherOf = day => ['sunny','rain','wind','frost'][Math.floor(Math.max(0,day) / 80) % 4];
const choicesFor = weather => weather === 'rain' ? ['shelter','wait'] : weather === 'wind' ? ['steady','secure'] : weather === 'frost' ? ['warm','delay'] : basePick;
export const choiceText = (choice,en) => ({
  careful:['천천히 따기','Careful pick'], quick:['빠르게 따기','Quick pick'],
  shelter:['비를 피해 따기','Pick under shelter'], wait:['비가 그칠 때까지 기다리기','Wait for a break'],
  steady:['바람을 등지고 따기','Pick steady'], secure:['나뭇가지를 고정하기','Secure the branch'],
  warm:['서리 난 열매를 덥히기','Warm frosted fruit'], delay:['서리 뒤로 미루기','Delay until thaw'],
  premium:['상품 선별','Premium sort'], market:['시장 선별','Market sort'],
  crate:['상자 포장','Crate pack'], basket:['바구니 포장','Basket pack'],
}[choice]?.[Number(en)] || choice);

// Seasonal requests are optional. A delivery stamp is permanent and separate
// from first-harvest XP, so returning for a missed order never pays twice.
const requests = [
  { name: ['겨울 선물 세트', 'Winter gifts'], sort: 'premium', pack: 'crate' },
  { name: ['봄 소풍 도시락', 'Spring picnic'], sort: 'market', pack: 'basket' },
  { name: ['여름 과일 가게', 'Summer fruit stand'], sort: 'market', pack: 'crate' },
  { name: ['가을 시식회', 'Autumn tasting'], sort: 'premium', pack: 'basket' },
];
function orderFor(state, season, weatherId, en) {
  const order = requests[season];
  const pick = choicesFor(weatherId)[0];
  const name = text(order.name, en);
  const stamped = Boolean(state.farm.orders[season]);
  const requirements = [pick, order.sort, order.pack];
  const guide = requirements.map(id => choiceText(id, en)).join(' / ');
  const progress = state.farm.orders.filter(Boolean).length;
  const title = name + (stamped ? (en ? ' (fulfilled)' : ' (납품 완료)') : '');
  return { name, title, requirements, guide, stamped, progress };
}

function deliver(state, season, weatherId, day, active, en) {
  const order = orderFor(state, season, weatherId, en);
  if (order.stamped) return { delivered: false, note: order.title };
  const values = [active.pick, active.sort, active.pack];
  const missed = order.requirements.filter((id, i) => values[i] !== id);
  if (missed.length) {
    const hint = missed.map(id => choiceText(id, en)).join(' / ');
    return { delivered: false, note: order.name + (en ? ' - Retry with ' : ' 재도전 조건: ') + hint };
  }
  state.farm.orders[season] = { day, weather: weatherId };
  const count = order.progress + 1;
  const note = count === 4
    ? (en ? 'All orders filled! Four-season grower' : '모든 주문을 마쳤습니다! 사계절 농장 달인')
    : order.name + (en ? ' delivered ' : ' 납품 완료 ') + count + '/4';
  return { delivered: true, note };
}

const clean = raw => {
  const records = Array.isArray(raw?.records) ? raw.records.slice(0,4) : [];
  while (records.length < 4) records.push(null);
  const active = raw?.active && Number.isInteger(raw.active.season) &&
    raw.active.season >= 0 && raw.active.season < 4 &&
    ['weather','pick','sort','pack'].includes(raw.active.phase) ? { ...raw.active } : null;
  const farm = raw?.farm && typeof raw.farm === 'object' ? { ...raw.farm } : {};
  farm.visits = Number(farm.visits || 0); farm.quality = Number(farm.quality || 0);
  farm.history = Array.isArray(farm.history) ? farm.history.slice(-MAX_HISTORY) : [];
  farm.orders = requests.map((_, i) => {
    const entry = farm.orders?.[i];
    return Number.isInteger(entry?.day) && entry.day >= 0 && seasonOf(entry.day) === i &&
      entry.weather === weatherOf(entry.day) ? { day: entry.day, weather: entry.weather } : null;
  });
  return { records, active, farm };
};

export function weather(day,en=false) {
  const id = weatherOf(day);
  return { id, name: weatherNames[id][Number(en)], choices: choicesFor(id).map(choice => choiceText(choice,en)) };
}

export function growth(day,en=false) {
  const season = seasonOf(day), w = weather(day,en);
  return { season, stage: text(stages[season],en), weather: w.name, hint: en
    ? ['Watch the buds and new leaves.','Compare young fruit with the leaves.','Check colour and blemishes.','Pick only ripe fruit.'][season] +
      ' Weather: ' + w.name + '.'
    : ['눈과 새잎을 살펴보세요.','어린 열매와 잎의 크기를 비교하세요.','빛깔과 흠집을 확인하세요.','익은 열매만 따세요.'][season] +
      ' 오늘 날씨는 ' + w.name + '입니다.' };
}

export function begin(raw,day,en=false) {
  const state = clean(raw), season = seasonOf(day), g = growth(day,en);
  const active = state.active?.season === season && state.active.weather === weatherOf(day) ? state.active : { season, phase:'weather', weather: weatherOf(day) };
  const phaseChoices = active.phase === 'weather' ? choicesFor(active.weather) :
    active.phase === 'pick' ? choicesFor(active.weather) : active.phase === 'sort' ? sort : pack;
  const site = VISIT_SITES[season % VISIT_SITES.length];
  const order = orderFor(state, season, active.weather, en);
  const replay = !!state.records[season];
  return {
    id: HARVEST, season, phase: active.phase, weather: active.weather, replay,
    x: site.x, z: site.z, targetName: order.stamped ? order.title : order.name + ' / ' + choiceText(
      order.requirements[active.phase === 'pack' ? 2 : active.phase === 'sort' ? 1 : 0], en),
    order,
    choices: phaseChoices, line: g.hint,
    weatherName: weatherNames[active.weather][Number(en)],
  };
}

function qualityFor(choice,phase,weatherId) {
  if (phase === 'pick') {
    if (weatherId === 'rain') return choice === 'shelter' ? 2 : 0;
    if (weatherId === 'wind') return choice === 'steady' ? 2 : 0;
    if (weatherId === 'frost') return choice === 'warm' ? 2 : 0;
    return choice === 'careful' ? 2 : 0;
  }
  if (phase === 'sort') return choice === 'premium' ? 2 : 0;
  return choice === 'crate' ? 2 : 0;
}

export function cancel(raw,mission,en=false) {
  const state = clean(raw);
  if (mission?.id !== HARVEST) return { state, message: en ? 'No orchard task is active.' : '진행 중인 과수원 작업이 없습니다.' };
  if (mission.phase !== 'weather' && state.active?.phase !== mission.phase) {
    return { state, message: en ? 'The saved orchard task was already changed.' : '저장된 과수원 작업이 이미 변경되었습니다.' };
  }
  state.farm.lastCancel = { season: mission.season, phase: mission.phase };
  return { state, message: en ? 'Orchard progress saved. Reopen the harvest to resume.' : '과수원 진행 상태를 저장했습니다. 수확을 다시 열면 이어집니다.' };
}

export function step(raw,mission,choice,day,en=false) {
  const state = clean(raw), season = seasonOf(day), currentWeather = weatherOf(day);
  if (!mission || mission.id !== HARVEST || mission.season !== season ||
      !['weather','pick','sort','pack'].includes(mission.phase)) {
    return { state, message: en ? 'The season changed. Open the harvest again.' : '계절이 바뀌었습니다. 수확을 다시 열어 주세요.' };
  }
  if (mission.weather !== currentWeather) return { state, message: en ? 'The weather changed. Reopen the orchard task.' : '날씨가 바뀌었습니다. 과수원 작업을 다시 열어 주세요.' };
  const expected = state.active?.season === season && state.active.weather === currentWeather
    ? state.active.phase : 'weather';
  if (mission.phase !== expected) {
    return { state, message: en ? 'Reopen your current harvest step.' : '현재 수확 단계를 다시 열어 주세요.' };
  }
  const allowed = mission.phase === 'weather' || mission.phase === 'pick' ? choicesFor(currentWeather) :
    mission.phase === 'sort' ? sort : pack;
  if (!allowed.includes(choice)) return { state, message: en ? 'Choose one of the displayed orchard actions.' : '표시된 과수원 작업 중 하나를 선택하세요.' };
  if (mission.phase === 'weather') {
    state.active = { season, weather: currentWeather, phase:'pick' };
    return { state, mission: begin(state,day,en), message: en ? 'Weather set. Choose how to protect the fruit.' : '날씨를 확인했습니다. 열매를 지킬 방법을 골라 주세요.' };
  }
  const active = { ...(state.active || { season, weather: currentWeather }), season, weather: currentWeather, [mission.phase]: choice };
  if (mission.phase === 'pick') {
    active.phase = 'sort'; state.active = active;
    return { state, mission: begin(state,day,en), message: en ? 'The basket is full. Sort fruit by quality.' : '바구니가 찼습니다. 열매 품질을 골라 주세요.' };
  }
  if (mission.phase === 'sort') {
    active.phase = 'pack'; state.active = active;
    return { state, mission: begin(state,day,en), message: en ? 'The grades are ready. Choose a packing method.' : '선별이 끝났습니다. 포장 방법을 골라 주세요.' };
  }
  const points = qualityFor(active.pick, 'pick', currentWeather) + qualityFor(active.sort, 'sort', currentWeather) + qualityFor(choice, 'pack', currentWeather);
  const grade = points >= 6 ? 'A' : points >= 4 ? 'B' : 'C';
  const first = !state.records[season];
  state.records[season] = { grade, weather: currentWeather, pick: active.pick, sort: active.sort, pack: choice, quality: points, day };
  state.farm.visits = Number(state.farm.visits || 0) + 1;
  state.farm.quality = Number(state.farm.quality || 0) + points;
  state.farm.last = { season, grade, weather: currentWeather, quality: points, day };
  state.active = null;
  const delivery = deliver(state, season, currentWeather, day, active, en);
  const reward = first ? 100 : 0;
  state.farm.history.push({ season, grade, weather: currentWeather, quality: points, day, reward });
  if (state.farm.history.length > MAX_HISTORY) state.farm.history.shift();
  const message = (en ? label(season,true) + ' harvest ' : label(season,false) + ' 수확 ') +
    grade + (first ? (en ? ': +100 XP, revisit safely.' : ': +100 XP, 다시 와도 보상은 한 번만 받아요.') :
      (en ? ': revisit recorded with no duplicate reward.' : ': 재방문을 기록했지만 중복 보상은 없습니다.'));
  return { state, mission: null, xp: reward, message: message + ' ' + delivery.note, delivered: delivery.delivered, grade, first, quality: points };
}

export function summary(raw,day,en=false) {
  const state = clean(raw), done = state.records.filter(Boolean).length, g = growth(day,en);
  const order = orderFor(state, g.season, weatherOf(day), en);
  const next = [1, 2, 3, 4].map(i => (g.season + i) % 4)
    .find(i => !state.records[i] || !state.farm.orders[i]);
  const status = order.progress === 4
    ? (en ? 'Four-season grower' : '사계절 농장 달인')
    : (en ? 'Orders ' : '납품 ') + order.progress + '/4. ' + order.title + (order.stamped ? '' : ' / ' + order.guide);
  return {
    title: (en ? 'Seogwipo seasonal harvest' : '서귀포 계절 과수원 수확'),
    order, tip: status + '. ' + (en ? g.stage + ' ' + g.weather + '. Pick, sort, and pack; ' + done + '/4 seasons recorded. Farm quality ' + state.farm.quality + '.'
      : g.stage + ' ' + g.weather + '에서 따고 선별하고 포장하세요. 계절 ' + done + '/4 기록, 농장 품질 ' + state.farm.quality + '.'),
    got: done === 4, done, nextSeason: next == null ? null : label(next,en),
    journal: state.farm.history.map(row => ({ season: label(row.season,en), weather: weatherNames[row.weather]?.[Number(en)] || row.weather, grade: row.grade, quality: row.quality, day: row.day, reward: row.reward })),
    farm: { ...state.farm, history: state.farm.history.slice() },
  };
}
