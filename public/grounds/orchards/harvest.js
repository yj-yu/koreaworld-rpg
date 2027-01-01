// Seasonal Seogwipo orchard harvest: pick, sort, and pack one crop.
import { VISIT_SITES } from './visit-sites.js';

export const HARVEST = 'orchard-harvest';
const seasons = [['겨울','봄','여름','가을'],['Winter','Spring','Summer','Autumn']];
const stages = [['수확 준비','개화 뒤 열매를 살펴보세요.'],['생육 중','열매의 크기와 잎의 색을 비교하세요.'],['선별 시기','빛깔과 흠집을 확인하세요.'],['겨울 수확','익은 감귤을 조심히 따세요.']];
const pick = ['careful','quick'];
const sort = ['premium','market'];
const pack = ['crate','basket'];
const seasonOf = day => day < 59 || day >= 334 ? 0 : day < 151 ? 1 : day < 243 ? 2 : 3;
const label = (s,en) => seasons[Number(en)][s];
const clean = raw => {
  const records = Array.isArray(raw?.records) ? raw.records.slice(0,4) : [];
  while (records.length < 4) records.push(null);
  const active = raw?.active && Number.isInteger(raw.active.season) &&
    raw.active.season >= 0 && raw.active.season < 4 &&
    ['pick','sort','pack'].includes(raw.active.phase) ? { ...raw.active } : null;
  return { records, active };
};
const text = (s,en) => en ? s[1] : s[0];
const choiceText = (choice,en) => ({
  careful:['천천히 따기','Careful pick'], quick:['빠르게 따기','Quick pick'],
  premium:['상품 선별','Premium sort'], market:['시장 선별','Market sort'],
  crate:['상자 포장','Crate pack'], basket:['바구니 포장','Basket pack'],
}[choice]?.[Number(en)] || choice);

export function growth(day,en=false) {
  const season = seasonOf(day);
  return { season, stage: text(stages[season],en), hint: en
    ? ['Watch the buds and new leaves.','Compare young fruit with the leaves.','Check colour and blemishes.','Pick only ripe fruit.'][season]
    : ['눈과 새잎을 살펴보세요.','어린 열매와 잎의 크기를 비교하세요.','빛깔과 흠집을 확인하세요.','익은 열매만 따세요.'][season] };
}

export function begin(raw,day,en=false) {
  const state = clean(raw), season = seasonOf(day), g = growth(day,en);
  const active = state.active?.season === season ? state.active : { season, phase:'pick' };
  const site = VISIT_SITES[season % VISIT_SITES.length];
  const replay = !!state.records[season];
  return {
    id: HARVEST, season, phase: active.phase, replay,
    x: site.x, z: site.z, targetName: text([g.stage, g.stage],en),
    choices: active.phase === 'pick' ? pick : active.phase === 'sort' ? sort : pack,
    line: g.hint,
  };
}

export function step(raw,mission,choice,day,en=false) {
  const state = clean(raw), season = seasonOf(day);
  if (!mission || mission.id !== HARVEST || mission.season !== season ||
      !['pick','sort','pack'].includes(mission.phase)) {
    return { state, message: en ? 'The season changed. Open the harvest again.' : '계절이 바뀌었습니다. 수확을 다시 열어 주세요.' };
  }
  const allowed = mission.phase === 'pick' ? pick : mission.phase === 'sort' ? sort : pack;
  if (!allowed.includes(choice)) return { state, message: en ? 'Choose one of the displayed harvest actions.' : '표시된 수확 행동 중 하나를 선택하세요.' };
  const active = { ...(state.active?.season === season ? state.active : { season }), season, [mission.phase]: choice };
  if (mission.phase === 'pick') {
    active.phase = 'sort';
    state.active = active;
    return { state, mission: begin(state,day,en), message: en ? 'The basket is full. Sort fruit by quality.' : '바구니가 찼습니다. 열매 품질을 골라 주세요.' };
  }
  if (mission.phase === 'sort') {
    active.phase = 'pack';
    state.active = active;
    return { state, mission: begin(state,day,en), message: en ? 'The grades are ready. Choose a packing method.' : '선별이 끝났습니다. 포장 방법을 골라 주세요.' };
  }
  const points = (active.pick === 'careful' ? 2 : 1) + (active.sort === 'premium' ? 2 : 1) + (choice === 'crate' ? 2 : 1);
  const grade = points >= 6 ? 'A' : points >= 4 ? 'B' : 'C';
  const first = !state.records[season];
  state.records[season] = { grade, pick: active.pick, sort: active.sort, pack: choice, day };
  state.active = null;
  const reward = first ? 100 : 0;
  const message = (en ? label(season,true) + ' harvest ' : label(season,false) + ' 수확 ') +
    grade + (first ? (en ? ': +100 XP, revisit safely.' : ': +100 XP, 다시 와도 보상은 한 번만 받아요.') :
      (en ? ': revisit recorded with no duplicate reward.' : ': 재방문을 기록했지만 중복 보상은 없습니다.'));
  return { state, mission: null, xp: reward, message, grade, first };
}

export function summary(raw,day,en=false) {
  const state = clean(raw), done = state.records.filter(Boolean).length, g = growth(day,en);
  return {
    title: (en ? 'Seogwipo seasonal harvest' : '서귀포 계절 과수원 수확'),
    tip: en ? g.stage + '. Pick, sort, and pack; ' + done + '/4 seasons recorded.'
      : g.stage + '에서 따고 선별하고 포장하세요. 계절 ' + done + '/4 기록.',
    got: done === 4, done,
  };
}
