// 지방 철도 승무 교대·개찰 체험의 순수 상태 엔진.
// DOM과 저장소를 받지 않아 브라우저·회귀 테스트가 같은 진행 규칙을 공유한다.
const VERSION = 1;
const MAX_DELAY = 1800;
const PHASES = new Set(['schedule', 'takeover', 'gate', 'handoff', 'result', 'cancelled']);

const idFor = (duty, stop, passenger) => `${duty.id}:${stop}:${passenger.id}`;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export const DUTY_ROUTES = [
  { id: 'jungang-local', ko: '중앙선 원주–영주 교대', en: 'Jungang local: Wonju–Yeongju',
    lineNames: ['ktx-jungang'], names: ['원주', '제천', '영주'], introKo: '원주에서 열차를 인수해 제천과 영주까지 객실 개찰을 진행합니다.', introEn: 'Take over at Wonju and check coaches through Jecheon to Yeongju.' },
  { id: 'chungbuk-local', ko: '충북선 청주–제천 교대', en: 'Chungbuk local: Cheongju–Jecheon',
    lineNames: ['chungbuk'], names: ['청주', '오근장', '증평', '음성', '제천'], introKo: '충북선 구간을 맡아 오승객을 안내하고 지연 인계를 남깁니다.', introEn: 'Work the Chungbuk section, redirect wrong passengers and hand over delays.' },
  { id: 'donghae-local', ko: '동해선 삼척–동해 교대', en: 'Donghae local: Samcheok–Donghae',
    lineNames: ['donghae'], names: ['삼척', '동해', '묵호'], introKo: '짧은 해안 구간에서 승무 교대와 개찰 정확도를 겨룹니다.', introEn: 'Test handover and ticket accuracy on a short coastal section.' },
];

export function buildDuties(rail, profiles = new Map()) {
  return DUTY_ROUTES.map(route => {
    const stops = route.names.map(name => rail.stations.find(s => s.name === name)).filter(Boolean);
    const lines = route.lineNames.map(id => rail.lines.find(line => line.id === id)).filter(Boolean);
    if (stops.length !== route.names.length || !lines.length) return null;
    return { ...route, stops, lines, profiles };
  }).filter(Boolean);
}

function passengersFor(duty, stopIndex) {
  const from = duty.stops[stopIndex], to = duty.stops[stopIndex + 1];
  const base = duty.profiles?.get?.(from)?.[1] || 90000;
  const count = 4 + (base % 3);
  return Array.from({ length: count }, (_, i) => ({
    id: `${stopIndex}-${i}`,
    name: ['김민서', '박도윤', '이서준', '최하늘', '정유나', '한지후'][i % 6],
    destination: i === count - 1 ? duty.stops[Math.min(duty.stops.length - 1, stopIndex + 2)].name : to.name,
    ticket: i === 1 && stopIndex === 1 ? 'wrong-direction' : 'valid',
  }));
}

function scoreFor(s) {
  return clamp(100 - s.errors * 12 - s.wrongGuidance * 4 - Math.floor(s.delay / 30) + s.handoffs, 0, 100);
}

export function createDuty(duty, now = Date.now()) {
  if (!duty?.id || duty.stops?.length < 2) throw Error('Invalid duty');
  return { version: VERSION, dutyId: duty.id, phase: 'schedule', stopIndex: 0, segment: 0,
    passengers: [], checked: [], errors: 0, wrongGuidance: 0, delay: 0, handoffs: 0,
    reward: 0, startedAt: 0, updatedAt: now, completedAt: 0 };
}

function copy(state, patch) { return { ...state, ...patch, updatedAt: Date.now() }; }

export function selectSchedule(state, duty, slot = 'morning') {
  if (state.phase !== 'schedule' || !['morning', 'evening'].includes(slot)) return state;
  return copy(state, { phase: 'takeover', slot, startedAt: Date.now(), passengers: passengersFor(duty, 0) });
}

export function takeOver(state, duty, stationName) {
  if (state.phase !== 'takeover' || duty.stops[0].name !== stationName) return { state, ok: false, reason: 'wrong-station' };
  return { state: copy(state, { phase: 'gate' }), ok: true };
}

export function inspectPassenger(state, duty, passengerId, decision) {
  if (state.phase !== 'gate') return { state, ok: false, reason: 'not-gate' };
  const passenger = state.passengers.find(p => p.id === passengerId);
  if (!passenger || state.checked.includes(passengerId)) return { state, ok: false, reason: 'already-checked' };
  const shouldGuide = passenger.ticket !== 'valid' || passenger.destination === duty.stops[state.stopIndex].name;
  const correct = shouldGuide ? decision === 'guide' : decision === 'board';
  const checked = [...state.checked, passengerId];
  return { state: copy(state, { checked, errors: state.errors + (correct ? 0 : 1), wrongGuidance: state.wrongGuidance + (shouldGuide && correct ? 1 : 0) }), ok: correct };
}

export function finishGate(state, duty) {
  if (state.phase !== 'gate' || state.checked.length !== state.passengers.length) return { state, ok: false, reason: 'gate-incomplete' };
  const next = state.stopIndex + 1;
  if (next >= duty.stops.length - 1) return { state: copy(state, { phase: 'result', stopIndex: next, reward: scoreFor(state) }), ok: true };
  return { state: copy(state, { phase: 'gate', stopIndex: next, segment: next, passengers: passengersFor(duty, next), checked: [] }), ok: true };
}

export function reportDelay(state, seconds) {
  if (!['gate', 'handoff'].includes(state.phase) || !Number.isFinite(seconds) || seconds < 0) return { state, ok: false };
  const delay = clamp(state.delay + Math.round(seconds), 0, MAX_DELAY);
  return { state: copy(state, { delay, phase: delay >= 300 ? 'handoff' : state.phase }), ok: true };
}

export function handoff(state, successor) {
  if (state.phase !== 'handoff' || typeof successor !== 'string' || successor.trim().length < 2) return { state, ok: false };
  return { state: copy(state, { handoffs: state.handoffs + 1, phase: 'gate' }), ok: true };
}

export function completeDuty(state) {
  if (state.phase !== 'result') return state;
  return copy(state, { completedAt: state.completedAt || Date.now(), reward: state.reward || scoreFor(state) });
}

export function cancelDuty(state) {
  if (state.phase === 'result' || state.phase === 'cancelled') return state;
  return copy(state, { phase: 'cancelled', reward: 0 });
}

export function saveDuty(storage, state) {
  storage.setItem('kw.railDuty.v1', JSON.stringify(state));
}

export function loadDuty(storage) {
  try {
    const state = JSON.parse(storage.getItem('kw.railDuty.v1'));
    if (state?.version !== VERSION || !PHASES.has(state.phase) || !Number.isInteger(state.stopIndex)) return null;
    return state;
  } catch { return null; }
}

export function rewardOnce(storage, state) {
  if (state.phase !== 'result' || state.reward <= 0) return 0;
  const key = `kw.railDuty.reward.v1.${state.dutyId}.${state.completedAt || state.updatedAt}`;
  if (storage.getItem(key)) return 0;
  storage.setItem(key, String(state.reward));
  return state.reward;
}

export { MAX_DELAY, scoreFor };
