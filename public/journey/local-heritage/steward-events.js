export const eventKinds = ['집중호우', '폭염', '낙엽과 눈', '한파'];
const seasonEvents = Object.freeze({
  봄: ['집중호우', '낙엽과 눈'],
  여름: ['집중호우', '폭염'],
  가을: ['낙엽과 눈', '집중호우'],
  겨울: ['한파', '집중호우']
});
const effects = Object.freeze({
  집중호우: { budget: 18, days: 2, required: '배수팀', clue: '배수 기록을 먼저 확인' },
  폭염: { budget: 12, days: 1, required: '안전요원', clue: '관람 시간대를 조정' },
  '낙엽과 눈': { budget: 9, days: 1, required: '기록관', clue: '방문자 제보를 재확인' },
  한파: { budget: 15, days: 2, required: '안전요원', clue: '안전 차단 기록을 먼저 확인' }
});
const hash = text => [...String(text)].reduce((sum, ch) => (sum * 31 + ch.codePointAt(0)) >>> 0, 7);
export function eventsForSeason(season, seed = '') {
  const candidates = seasonEvents[season] || eventKinds;
  const start = hash(season + ':' + seed) % candidates.length;
  return candidates.map((_, index) => candidates[(start + index) % candidates.length]).map((kind, index) => ({
    id: season + ':' + seed + ':event-' + index, kind, ...effects[kind], resolved: false, choice: null
  }));
}
export function resolveEvent(event, choice) {
  if (!event || !effects[event.kind]) return event;
  const safe = choice === 'prepare' || choice === 'defer' ? choice : 'defer';
  const effect = effects[event.kind];
  return { ...event, resolved: true, choice: safe, budget: safe === 'prepare' ? Math.ceil(effect.budget / 2) : effect.budget, days: safe === 'prepare' ? 0 : effect.days };
}
export function eventImpact(events = []) {
  return events.reduce((result, event) => {
    if (!event.resolved) { result.unresolved++; result.budget += Number(event.budget || 0); result.days += Number(event.days || 0); }
    else if (event.choice === 'defer') { result.deferred++; result.budget += Number(event.budget || 0); result.days += Number(event.days || 0); }
    return result;
  }, { unresolved: 0, deferred: 0, budget: 0, days: 0 });
}
export function migrateEvents(raw, season, seed = '') {
  const base = eventsForSeason(season, seed);
  if (!Array.isArray(raw)) return base;
  const byId = new Map(raw.map(event => [event.id, event]));
  return base.map(event => ({ ...event, ...(byId.get(event.id) || {}) }));
}
