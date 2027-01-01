import { checkAccessibility } from './interpretation-accessibility.js';
// Citizen interpretation studio. Registry text is separated from virtual testimony.
export const audiences = ['주민', '학생', '방문객'];
export const formats = ['해설 패널', '큰 글씨 설명표', '촉각 지도'];
export const topics = ['생활의 흔적', '물길과 마을', '수리와 돌봄'];
export const sourceKinds = ['등록 자료', '현장 관찰', '가상 인터뷰'];
export const sites = [
  { id: 'seoul-bukchon', name: '북촌 한옥마을', district: '서울 종로구' },
  { id: 'suwon-hwaseong', name: '수원화성', district: '경기 수원시' },
  { id: 'jeonju-hyanggyo', name: '전주향교', district: '전북 전주시' },
  { id: 'andong-hahoe', name: '안동 하회마을', district: '경북 안동시' },
  { id: 'gongju-gongsanseong', name: '공주 공산성', district: '충남 공주시' }
];
const site = id => sites.find(item => item.id === id) || sites[0];
const unique = list => [...new Set(list)];
const clean = value => String(value || '').trim();

export function createInterpretation(siteIds = sites.slice(0, 3).map(item => item.id), topic = topics[0]) {
  const selected = unique(siteIds).filter(id => sites.some(item => item.id === id)).slice(0, 3);
  return { v: 1, id: 'heritage-interpretation:' + selected.join('-') + ':' + topic, siteIds: selected,
    topic: topics.includes(topic) ? topic : topics[0], audience: '', format: '', consent: {},
    sourceNotes: selected.map(id => ({ siteId: id, source: '등록 자료', note: '' })),
    panels: selected.map((id, order) => ({ siteId: id, order, title: '', body: '', source: '등록 자료' })),
    feedback: [], final: false, updatedAt: 0 };
}
export function setAudience(state, audience, format) {
  return { ...state, audience: audiences.includes(audience) ? audience : '', format: formats.includes(format) ? format : '', final: false };
}
export function recordConsent(state, siteId, accepted, witness = '주민') {
  if (!state.siteIds.includes(siteId)) return state;
  return { ...state, consent: { ...state.consent, [siteId]: { accepted: Boolean(accepted), witness: clean(witness) } }, final: false };
}
export function writePanel(state, siteId, patch = {}) {
  if (!state.siteIds.includes(siteId)) return state;
  return { ...state, panels: state.panels.map(panel => panel.siteId === siteId ? {
    ...panel, title: clean(patch.title ?? panel.title), body: clean(patch.body ?? panel.body),
    source: sourceKinds.includes(patch.source) ? patch.source : panel.source
  } : panel), final: false };
}
export function reorderPanels(state, orderedIds) {
  const order = unique(orderedIds).filter(id => state.siteIds.includes(id));
  if (order.length !== state.siteIds.length) return state;
  return { ...state, panels: order.map((siteId, index) => ({ ...state.panels.find(panel => panel.siteId === siteId), order: index })), final: false };
}
export function recordFeedback(state, siteId, kind, fixed) {
  if (!state.siteIds.includes(siteId) || !clean(kind)) return state;
  return { ...state, feedback: [...state.feedback, { siteId, kind: clean(kind), fixed: Boolean(fixed) }], final: false };
}
export function scoreInterpretation(state) {
  const reasons = [];
  if (state.siteIds.length !== 3) reasons.push('세 곳을 선택해야 합니다');
  if (!audiences.includes(state.audience)) reasons.push('대상을 선택해야 합니다');
  if (!formats.includes(state.format)) reasons.push('접근성 형식을 선택해야 합니다');
  const accessibility = checkAccessibility(state);
  if (!accessibility.ok) reasons.push(accessibility.reason);
  const missingConsent = state.siteIds.filter(id => !state.consent[id]?.accepted);
  if (missingConsent.length) reasons.push('동의를 확인해야 합니다');
  const incomplete = state.panels.filter(panel => !panel.title || !panel.body);
  if (incomplete.length) reasons.push('모든 전시 패널을 작성해야 합니다');
  if (state.panels.some(panel => !sourceKinds.includes(panel.source))) reasons.push('모든 설명의 출처를 표시해야 합니다');
  if (state.feedback.some(item => !item.fixed)) reasons.push('관람객 피드백을 반영해야 합니다');
  const score = Math.max(0, Math.min(100, state.siteIds.length * 12 + (state.audience ? 12 : 0) + (state.format ? 12 : 0) + (missingConsent.length ? 0 : 20) + (incomplete.length ? 0 : 20) + (state.feedback.length ? 4 : 0)));
  return { score, complete: !reasons.length, reasons, accessibility, sites: state.siteIds.map(id => site(id).name) };
}
export function migrateInterpretation(value) {
  const base = createInterpretation(value?.siteIds, value?.topic);
  const fallbackSites = base.siteIds.length ? base.siteIds : createInterpretation().siteIds;
  if (!value || typeof value !== 'object') return base;
  return { ...base, ...value,
    siteIds: (() => { const ids = unique(value.siteIds || base.siteIds).filter(id => sites.some(item => item.id === id)).slice(0, 3); return ids.length ? ids : fallbackSites; })(),
    panels: Array.isArray(value.panels) ? value.panels : base.panels,
    feedback: Array.isArray(value.feedback) ? value.feedback : [],
    consent: value.consent && typeof value.consent === 'object' ? value.consent : {} };
}
