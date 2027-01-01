const allowed = {
  주민: ['해설 패널', '큰 글씨 설명표'],
  학생: ['해설 패널', '촉각 지도'],
  방문객: ['해설 패널', '큰 글씨 설명표', '촉각 지도']
};
export function allowedFormats(audience) { return [...(allowed[audience] || [])]; }
export function checkAccessibility(state) {
  const choices = allowedFormats(state.audience);
  if (!state.audience || !state.format) return { ok: false, reason: '관객과 접근성 형식을 먼저 선택해야 합니다', missing: choices };
  if (!choices.includes(state.format)) return { ok: false, reason: '선택한 관객에게 맞는 접근성 형식이 아닙니다', missing: choices };
  return { ok: true, reason: '', missing: [] };
}
export function accessibilityChecklist(state) {
  const result = checkAccessibility(state);
  return [
    { key: 'audience', done: Boolean(state.audience) },
    { key: 'format', done: Boolean(state.format) },
    { key: 'audience-format', done: result.ok }
  ];
}
