// 전국 시군 생활 연쇄 퀘스트.
// 기존 NPC 군중/자동생활과 분리된 작은 상태기라서, 지역 모듈을 불러오지 않은 화면에는 비용이 없다.
// 좌표와 NPC는 이미 열린 게임 상태에서만 사용하고, 저장에는 수치와 단계만 남긴다.
const KEY = 'koreaworld.county-life.v1';
const DAY = 86400000;
const FALLBACK = [
  ['강원특별자치도', '춘천시', '강릉시', '원주시'],
  ['충청북도', '청주시', '충주시'],
  ['충청남도', '공주시', '서산시'],
  ['전북특별자치도', '전주시', '남원시'],
  ['전라남도', '순천시', '여수시'],
  ['경상북도', '안동시', '경주시', '포항시'],
  ['경상남도', '진주시', '통영시'],
  ['제주특별자치도', '서귀포시'],
];
const clean = v => String(v ?? '').trim();
const textOf = x => clean(x?.name ?? x?.label ?? x?.title ?? x);
const listOf = data => {
  const found = [];
  const visit = (x, depth = 0) => {
    if (depth > 4 || x == null || found.length >= 205) return; // regions[] can contain a cities[] list
    if (Array.isArray(x)) return x.forEach(v => visit(v, depth + 1));
    if (typeof x !== 'object') return;
    const n = textOf(x);
    if (n && /(?:시|군|구)$/.test(n) && !found.some(v => v.name === n)) {
      const county = { name: n, region: textOf(x.region ?? x.province ?? x.do) };
      for (const p of [x.point, x.entrance, x.pos]) {
        if (Number.isFinite(p?.x) && Number.isFinite(p?.z)) {
          county.point = { x: p.x, z: p.z };
          break;
        }
      }
      found.push(county);
    }
    for (const [k, v] of Object.entries(x)) if (/count(?:y|ies)|district|region|cit(?:y|ies)|군|시|구/i.test(k)) visit(v, depth + 1);
  };
  visit(data);
  return found.length ? found : FALLBACK.flatMap(([region, ...names]) => names.map(name => ({ name, region })));
};
// Active quests check for a new day on each tick. Keep the existing
// UTC save format and only format a date when the day changes.
let epochDay, date;
const day = () => {
  const now = Math.floor(Date.now() / DAY);
  if (epochDay !== now) {
    epochDay = now;
    date = new Date(now * DAY).toISOString().slice(0, 10);
  }
  return date;
};
const safeRead = () => { try { return JSON.parse(globalThis.localStorage?.getItem(KEY) || 'null'); } catch { return null; } };
const safeWrite = value => { try { globalThis.localStorage?.setItem(KEY, JSON.stringify(value)); } catch {} };
const say = (toast, line) => toast?.(line);
const points = kind => kind === 'family' ? 45 : kind === 'romance' ? 35 : kind === 'job' ? 30 : 25;
const label = kind => ({ meal: '공동 식사', job: '직업 의뢰', romance: '성인 관계', family: '가족 연쇄' }[kind] || '시군 생활');
const JOB_PATHS = [
  { id: 'harvest', label: '수확 지원 / Harvest support', branch: 'work-harvest' },
  { id: 'market', label: '장터 납품 / Market delivery', branch: 'work-market' },
  { id: 'care', label: '돌봄 교대 / Care shift', branch: 'work-care' },
];
const FAMILY_PATHS = [
  { id: 'family-table', label: '가족 밥상 / Family table', branch: 'family-meal' },
  { id: 'family-errand', label: '가족 심부름 / Family errand', branch: 'family-errand' },
  { id: 'family-care', label: '가족 돌봄 / Family care', branch: 'family-care' },
];
const MEAL_PATHS = [
  { id: 'neighbor-table', label: '이웃 밥상 / Neighbor table', branch: 'community-meal' },
  { id: 'meal-share', label: '반찬 나눔 / Shared side dishes', branch: 'community-share' },
  { id: 'market-meal', label: '장터 한 끼 / Market meal', branch: 'community-market' },
];
export function countyJobPaths() { return JOB_PATHS.map(x => ({ ...x })); }
export function countyLifePaths(kind) {
  if (kind === 'family') return FAMILY_PATHS.map(x => ({ ...x }));
  if (kind === 'meal') return MEAL_PATHS.map(x => ({ ...x }));
  return JOB_PATHS.map(x => ({ ...x }));
}

export function countyList(data) { return listOf(data); }
export function createCountyLife({ g, data, toast, onLabel }) {
  const counties = listOf(data);
  let state = safeRead() || { version: 1, day: day(), county: null, kind: null, stage: 'idle', reward: 0, chain: 0, adult: false, jobPath: null, jobOutcome: null, branchPath: null, resident: null, revisit: false, lastResult: null };
  if (state.version !== 1) state = { version: 1, day: day(), county: null, kind: null, stage: 'idle', reward: 0, chain: 0, adult: false, jobPath: null, jobOutcome: null, lastResult: null };
  state.jobPath ||= null;
  state.jobOutcome ||= null;
  state.branchPath ||= null;
  state.lastResult ||= null;
  state.resident ||= null;
  state.revisit = Boolean(state.revisit);
  let target = null;
  const title = () => state.stage === 'idle' ? '시군 생활 시작' : `${state.county}에서 ${label(state.kind)} 진행 중${state.jobPath ? ' · ' + (JOB_PATHS.find(x => x.id === state.jobPath)?.label || state.jobPath) : ''}`;
  let shown;
  const refresh = () => {
    if (!onLabel) return;
    const text = title();
    if (shown === text) return;
    shown = text;
    onLabel(text);
  };
  refresh();
  const save = () => { safeWrite({ ...state, savedAt: Date.now() }); refresh(); };
  const current = () => state.stage === 'idle' ? null : { ...state, target: target && { ...target } };
  const pick = () => {
    const here = clean(g?.region?.name ?? g?.region ?? g?.county ?? g?.district);
    return counties.find(c => c.name === here) || counties[Math.floor((Date.now() / DAY) % counties.length)];
  };
  const move = c => {
    target = c;
    const p = c?.point || c?.entrance || c?.pos;
    if (Number.isFinite(p?.x) && Number.isFinite(p.z) && typeof g?.teleport === 'function') void Promise.resolve(g.teleport(p.x, p.z));
    else if (typeof g?.countyTravel === 'function') void Promise.resolve(g.countyTravel(c));
  };
  const finish = () => {
    const got = points(state.kind);
    const baseOutcome = state.jobOutcome || state.branchPath || (state.kind === 'job' ? 'work-branch' : label(state.kind));
    const outcome = state.revisit && state.resident ? baseOutcome + '-revisit' : baseOutcome;
    const result = { kind: state.kind, county: state.county, resident: state.resident, revisit: state.revisit, jobPath: state.jobPath, branchPath: state.branchPath, outcome, chain: state.chain + 1 };
    state.lastResult = result;
    state.reward += got; state.chain = result.chain; state.stage = 'idle'; state.adult = state.adult || state.kind === 'romance' || state.kind === 'family';
    save(); say(toast, `${label(state.kind)} 완료, ${target?.name || state.county}, ${result.outcome}, +${got} 지역생활 포인트`);
    g?.reward?.({ type: 'county-life', points: got, county: state.county, chain: state.chain, jobPath: state.jobPath, branchPath: state.branchPath, outcome: result.outcome });
    target = null;
  };
  const interact = (choice = null) => {
    if (state.stage !== 'meet' && state.stage !== 'meal' && state.stage !== 'job' && state.stage !== 'family') return;
    if (state.stage === 'meet') {
      state.stage = state.kind === 'meal' ? 'meal' : state.kind === 'job' ? 'job' : 'family';
      save();
      say(toast, state.resident ? `${state.resident} 주민과 다시 만나 이전 인계의 후속 의뢰를 확인했습니다. / Returning follow-up.` : state.kind === 'job' ? `${state.county}에서 직업 의뢰 내용을 확인했습니다. 작업 방식을 선택하세요 / Choose a work path.` : `${state.county}에서 함께 식탁을 차렸습니다.`);
      return;
    }
    if ((state.stage === 'job' && !state.jobPath) || ((state.stage === 'family' || state.stage === 'meal') && !state.branchPath)) {
      const paths = state.kind === 'family' ? FAMILY_PATHS : state.kind === 'meal' ? MEAL_PATHS : JOB_PATHS;
      const picked = paths.find(x => x.id === choice) || paths[0];
      if (state.kind === 'job') { state.jobPath = picked.id; state.jobOutcome = picked.branch; }
      else state.branchPath = picked.branch;
      save();
      say(toast, `${picked.label}을 선택했습니다. 후속 의뢰를 진행하세요 / Follow-up started.`);
      return;
    }
    finish();
  };
  const start = (kind = 'meal', county = pick(), context = {}) => {
    if (!county) return false;
    const k = ['meal','job','romance','family'].includes(kind) ? kind : 'meal';
    state = { ...state, day: day(), county: county.name || textOf(county), kind: k, stage: 'travel', adult: state.adult || k !== 'meal', resident: clean(context.resident) || null, revisit: Boolean(context.revisit), jobPath: null, jobOutcome: null, branchPath: null };
    move(county); save(); say(toast, `${state.county}에서 ${label(k)} 시작. 동행 NPC를 찾아 이동하세요.`); return true;
  };
  const step = dt => {
    if (!state || state.stage === 'idle') return;
    if (state.day !== day()) { state.day = day(); state.stage = 'travel'; save(); }
    if (state.stage === 'travel') { state.stage = 'meet'; save(); say(toast, `${state.county} 도착, 동행 NPC와 상호작용하세요.`); }
    else if (state.stage === 'meet' && dt > 0 && g?.countyLifeAutoMeet) interact();
  };
  const restore = () => { const saved = safeRead(); if (saved?.version === 1) { state = saved; refresh(); say(toast, `${state.county || '시군 생활'} 저장본을 복원했습니다.`); return true; } return false; };
  return { start, interact, step, save, restore, jobPaths: countyJobPaths, lastResult: () => state.lastResult && { ...state.lastResult }, stop() { if (state.stage !== 'idle') { state.stage = 'idle'; save(); } target = null; }, current, counties, label: title, end() { save(); } };
}


