import { countyList } from './county-life.js';

const KEY = 'koreaworld.county-life-schedule.v1';
const DAY = 86400000;
const MAX_HISTORY = 16;
const WINDOWS = [
  { id: 'morning', start: 7, end: 10, role: 'family', kind: 'family', label: '아침 가족 식사', labelEn: 'Morning family meal' },
  { id: 'afternoon', start: 11, end: 15, role: 'job', kind: 'job', label: '오후 직업 의뢰', labelEn: 'Afternoon work errand' },
  { id: 'evening', start: 18, end: 22, role: 'meal', kind: 'meal', label: '저녁 이웃 식사', labelEn: 'Evening neighbor meal' },
];
const clean = v => String(v ?? '').trim();
const read = storage => {
  try { return JSON.parse(storage?.getItem(KEY) || 'null'); } catch { return null; }
};
const write = (storage, value) => {
  try { storage?.setItem(KEY, JSON.stringify(value)); return true; } catch { return false; }
};
const dayOf = now => Math.floor(now / DAY);
const hourOf = now => new Date(now).getHours();
const validCounty = c => c && clean(c.name).length > 0;
const defaultOutcome = roles => roles.includes('family') ? 'family-branch' : roles.includes('job') ? 'work-branch' : 'community-branch';

export function scheduleWindows() { return WINDOWS.map(x => ({ ...x })); }

export function createCountyLifeSchedule({
  life, data, g, toast, onLabel, storage = globalThis.localStorage, now = () => Date.now(),
} = {}) {
  let state = read(storage);
  if (!state || state.version !== 1 || !Array.isArray(state.completed)) {
    state = { version: 1, stage: 'idle', day: dayOf(now()), step: 0, county: null, assignee: null, resident: null, delegated: false, revisit: false, completed: [], rewarded: [], handoffTrail: [], branchTrail: [], history: [], outcome: null, branchPath: null };
  }
  let active = null;
  let lastLifeStage = life?.current?.()?.stage || null;
  const save = () => write(storage, { ...state, savedAt: now() });
  const currentWindow = () => WINDOWS[state.step] || null;
  const historySuffix = () => state.history?.length ? ' · 이전 일정 ' + state.history.length + '회 / ' + state.history.length + ' prior cycles' : '';
  const historyForCounty = county => {
    const name = clean(typeof county === 'string' ? county : county?.name);
    return (state.history || []).filter(entry => entry.county === name).map(entry => ({
      ...entry,
      branches: [...(entry.branches || [])],
      handoffs: [...(entry.handoffs || [])],
    }));
  };
  const revisitSummary = county => {
    const visits = historyForCounty(county);
    const latest = visits.at(-1) || null;
    return {
      county: clean(typeof county === 'string' ? county : county?.name),
      visits: visits.length,
      latestDay: latest?.day ?? null,
      outcome: latest?.outcome ?? null,
      branchPath: latest?.branchPath ?? null,
      handedOff: Boolean(latest?.handoffs?.length),
    };
  };
  const priorResidents = county => {
    const names = [];
    for (const entry of historyForCounty(county)) {
      for (const handoff of entry.handoffs || []) {
        const name = clean(handoff.assignee);
        if (name && !names.includes(name)) names.push(name);
      }
    }
    return names;
  };
  const label = () => {
    if (state.stage === 'idle') return '시군 일정 시작 / Start county schedule';
    if (state.stage === 'handoff') return state.county + ' 의뢰를 다른 주민에게 인계 / Handoff to another resident';
    const w = currentWindow();
    if (w) return state.county + ' · ' + w.label + ' / ' + w.labelEn + (state.revisit ? ' · 재방문 / Revisit' : '') + historySuffix();
    return state.county + ' 일정 결말 / County schedule ending' + (state.revisit ? ' · 재방문 / Revisit' : '') + historySuffix();
  };
  const refresh = () => onLabel?.(label());
  const announce = text => toast?.(text);
  const countyRows = () => {
    const rows = typeof life?.counties === 'function' ? life.counties() : countyList(data);
    return Array.isArray(rows) ? rows.filter(validCounty) : [];
  };
  const chooseCounty = preferred => {
    if (validCounty(preferred)) return preferred;
    const rows = countyRows();
    if (rows.length) return rows[state.step % rows.length];
    const name = clean(g?.region?.name ?? g?.region ?? g?.county ?? g?.district);
    return name ? { name } : null;
  };
  const rewardOnce = () => {
    const key = state.day + ':' + state.county;
    if (state.rewarded.includes(key)) return;
    state.rewarded.push(key);
    g?.reward?.({ type: 'county-life-schedule', points: 30, county: state.county, outcome: state.outcome, branches: [...(state.branchTrail || [])], history: [...(state.history || [])] });
  };
  const captureLifeResult = () => {
    const result = typeof life?.lastResult === 'function' ? life.lastResult() : null;
    const branch = result?.branchPath || result?.jobPath || result?.outcome;
    if (branch && !state.branchTrail?.some(x => x.day === state.day && x.step === state.step)) {
      state.branchTrail = [...(state.branchTrail || []), { day: state.day, step: state.step, role: currentWindow()?.role || null, branch }];
    }
    return result;
  };
  const complete = (result = captureLifeResult()) => {
    const roles = state.completed.map(x => x.role);
    state.outcome = result?.outcome || defaultOutcome(roles);
    state.jobPath = result?.jobPath || state.jobPath || null;
    state.branchPath = result?.branchPath || state.branchPath || state.branchTrail?.at(-1)?.branch || (state.handoffTrail?.length ? 'handoff-' + state.handoffTrail[state.handoffTrail.length - 1].assignee : null);
    state.stage = 'complete';
    rewardOnce();
    save();
    announce(state.county + ' 생활 일정 완료 / Schedule complete · ' + state.outcome + ' 결말 / branch' + (state.revisit ? ' · 재방문 / Revisit' : ''));
    refresh();
  };
  const advance = () => {
    const lifeResult = captureLifeResult();
    const w = currentWindow();
    if (w && !state.completed.some(x => x.day === state.day && x.step === state.step)) {
      state.completed.push({ day: state.day, step: state.step, role: w.role, delegated: state.delegated });
    }
    state.delegated = false;
    state.step += 1;
    if (state.step >= WINDOWS.length) return complete(lifeResult);
    state.stage = 'scheduled';
    save();
    refresh();
    announce(state.county + ' 다음 일정 / Next: ' + WINDOWS[state.step].label + ' / ' + WINDOWS[state.step].labelEn);
  };
  const begin = () => {
    const w = currentWindow();
    const county = chooseCounty(state.assignee || state.county);
    if (!w || !county || typeof life?.start !== 'function') return false;
    state.county = county.name;
    const ok = life.start(w.kind, county, { resident: state.resident, revisit: state.revisit });
    if (!ok) {
      state.stage = 'handoff';
      save();
      refresh();
      announce(state.county + ' 주민이 부재 중입니다. 다른 주민에게 인계하세요.');
      return false;
    }
    active = { day: state.day, step: state.step };
    state.stage = 'active';
    save();
    refresh();
    return true;
  };
  const start = ({ county, startDay = dayOf(now()), role = 'meal', resident = null } = {}) => {
    const first = role === 'family' ? 0 : role === 'job' ? 1 : 2;
    const nextCounty = chooseCounty(county)?.name || null;
    const history = Array.isArray(state.history) ? state.history : [];
    const revisitedCounty = history.some(entry => entry.county === nextCounty);
    const revisit = state.stage === 'complete' && state.county === nextCounty && state.day === startDay || revisitedCounty;
    if (state.county && (state.completed?.length || state.branchTrail?.length || state.handoffTrail?.length)) {
      history.push({
        day: state.day,
        county: state.county,
        outcome: state.outcome || null,
        branchPath: state.branchPath || null,
        branches: [...(state.branchTrail || [])],
        handoffs: [...(state.handoffTrail || [])],
      });
    }
    const retainedHistory = history.slice(-MAX_HISTORY);
    state = { version: 1, stage: 'scheduled', day: startDay, step: first, county: nextCounty, assignee: null, resident: clean(resident) || null, delegated: false, revisit, completed: [], rewarded: state.rewarded || [], handoffTrail: [], branchTrail: [], history: retainedHistory, outcome: null, jobPath: null, branchPath: null };
    active = null;
    save();
    refresh();
    announce((state.county || '시군') + ' 생활 일정에 참여했습니다 / Schedule started' + (state.revisit ? ' · 재방문 / Revisit' : '') + historySuffix());
    return true;
  };
  const handoff = ({ assignee = 'neighbor', county } = {}) => {
    if (state.stage !== 'handoff' && state.stage !== 'scheduled') return false;
    state.assignee = clean(assignee) || 'neighbor';
    state.resident = state.assignee;
    state.county = chooseCounty(county || state.county)?.name || state.county;
    state.delegated = true;
    state.handoffTrail = [...(state.handoffTrail || []), { day: state.day, step: state.step, assignee: state.assignee }];
    state.stage = 'scheduled';
    save();
    refresh();
    announce(state.assignee + ' 주민에게 ' + state.county + ' 의뢰를 인계했습니다 / Handoff complete.');
    return true;
  };
  const cancel = () => {
    if (typeof life?.stop === 'function') life.stop();
    state.stage = 'cancelled';
    active = null;
    save();
    refresh();
    announce('시군 생활 일정을 취소했습니다. 보상은 지급되지 않습니다.');
  };
  const restore = () => {
    const loaded = read(storage);
    if (!loaded || loaded.version !== 1) return false;
    state = { ...state, ...loaded };
    // Migrate saves created before branch and handoff trails were introduced.
    state.completed = Array.isArray(state.completed) ? state.completed : [];
    state.rewarded = Array.isArray(state.rewarded) ? state.rewarded : [];
    state.handoffTrail = Array.isArray(state.handoffTrail) ? state.handoffTrail : [];
    state.branchTrail = Array.isArray(state.branchTrail) ? state.branchTrail : [];
    state.resident = clean(state.resident) || null;
    const loadedHistory = Array.isArray(state.history) ? state.history : [];
    state.history = loadedHistory.slice(-MAX_HISTORY);
    state.outcome = state.outcome || null;
    state.branchPath = state.branchPath || null;
    active = null;
    if (loadedHistory.length !== state.history.length) save();
    refresh();
    return true;
  };
  const step = ({ hour = hourOf(now()), at = now() } = {}) => {
    if (!['scheduled', 'active'].includes(state.stage)) return state.stage;
    if (dayOf(at) !== state.day) {
      state.day = dayOf(at);
      if (state.stage === 'scheduled') state.step = Math.min(state.step, WINDOWS.length - 1);
      save();
    }
    const w = currentWindow();
    if (!w) return state.stage;
    if (state.stage === 'scheduled' && hour >= w.start && hour < w.end) begin();
    const lifeState = life?.current?.() || null;
    if (state.stage === 'active' && active && lifeState?.stage === 'idle' && lastLifeStage && lastLifeStage !== 'idle') advance();
    lastLifeStage = lifeState?.stage || lastLifeStage;
    return state.stage;
  };
  refresh();
  return { start, step, handoff, cancel, restore, historyForCounty, priorResidents, revisitSummary, current: () => ({ ...state, window: currentWindow() }), windows: scheduleWindows };
}




