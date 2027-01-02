// Regional nine-section fieldwork profiles for KW20.
// The records are intentionally small and deterministic so a phone can resume
// the exact trail, access decision and next section without network state.
export const TRAILS = [
  {
    id: 'jeju-olle', regions: ['jj'],
    ko: '제주 올레', en: 'Jeju Olle',
    accessKo: '조수와 해안 통제에 따라 물가 구간의 진입이 달라집니다.',
    accessEn: 'Tide and coastal closures change which shore section can be entered.',
    detours: {market: 1, bridge: 1},
    blocked: [{section: 3, choice: 'bridge', needs: 'ridge',
      ko: '해안 통제: 높은 곳을 먼저 고른 뒤에는 이 건넘길이 닫혀 있습니다.',
      en: 'Coastal closure: this crossing is closed after choosing the high route.'}],
  },
  {
    id: 'geumodo-bireong', regions: ['jn'],
    ko: '금오도 비렁길', en: 'Geumodo Bireong-gil',
    accessKo: '절벽 난간과 선착장 상황을 확인해야 다음 구간으로 갈 수 있습니다.',
    accessEn: 'Cliff rails and the pier condition determine the next accessible section.',
    detours: {dry: 1, gate: 1},
    blocked: [{section: 5, choice: 'window', needs: 'bank',
      ko: '난간 점검: 물가 경계를 잰 뒤에는 먼 표식 구간이 잠시 제한됩니다.',
      en: 'Rail inspection: the distant-marker section is limited after measuring the shore.'}],
  },
  {
    id: 'jirisan-round', regions: ['gn', 'jb', 'jn'],
    ko: '지리산둘레길', en: 'Jirisan Dulle-gil',
    accessKo: '마을 우회로와 산길의 상태를 관찰해 다음 구간을 선택합니다.',
    accessEn: 'Village detours and mountain conditions determine the next section.',
    detours: {quiet: 1, shade: 1},
    blocked: [{section: 7, choice: 'sound', needs: 'quiet',
      ko: '산길 우회: 조용한 우회로를 택한 뒤에는 계곡 소리 구간이 닫혀 있습니다.',
      en: 'Mountain detour: the valley-sound section is closed after the quiet detour.'}],
  },
];
const GENERIC = {
  id: 'generic', regions: [], ko: '세 길 공통 답사', en: 'Shared fieldwork',
  accessKo: '현장 상태에 따라 다음 구간이 달라집니다.',
  accessEn: 'The next section changes with the observed field condition.',
  detours: {}, blocked: [],
};
export function trailFor(id) { return TRAILS.find(row => row.id === id) ?? GENERIC; }
export function trailsForRegion(region) { return TRAILS.filter(row => row.regions.includes(region)); }
export function trailTitle(id, en = false) { const row = trailFor(id); return row[en ? 'en' : 'ko']; }
function priorHas(state, need) {
  return state?.observations?.some(row => row.choice === need || row.tags?.includes(need)) ?? false;
}
export function trailAccess(id, state, choice) {
  const trail = trailFor(id);
  const section = state?.path?.[state.section] ?? state?.section;
  const rule = trail.blocked.find(row => row.section === section && row.choice === choice);
  if (!rule || !priorHas(state, rule.needs)) return {ok: true, reason: ''};
  return {ok: false, reason: rule[state.en ? 'en' : 'ko']};
}
export function trailNext(id, section, choice) {
  const trail = trailFor(id);
  const extra = trail.detours[choice] ?? 0;
  return (section + 1 + extra) % 9;
}
export function trailAccessNotes(id, en = false) {
  const trail = trailFor(id);
  return trail[en ? 'accessEn' : 'accessKo'];
}
