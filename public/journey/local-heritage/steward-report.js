import { scorePlan, siteById } from './steward-model.js';

export const reportVersion = 1;

function clean(value) {
  return String(value ?? '').replace(/[\u0000-\u001f]/g, ' ').trim();
}

export function buildReport(state, route = null) {
  const result = scorePlan(state);
  const site = siteById(state?.siteId);
  const issues = Array.isArray(state?.issues) ? state.issues : [];
  return {
    v: reportVersion,
    id: (state?.siteId || 'unknown') + ':' + (state?.season || 'unknown'),
    siteId: site.id,
    siteName: site.name,
    season: state?.season || null,
    route: route ? { stops: [...route.stops], distance: route.distance, mode: route.mode } : null,
    checked: issues.filter(issue => issue.discovered).map(issue => ({
      id: issue.id,
      kind: issue.kind,
      evidence: issue.evidence,
      severity: issue.severity
    })),
    repairOrder: [...(state?.order || [])],
    budget: Number(state?.budget) || 0,
    spent: Number(state?.spent) || 0,
    score: result.score,
    complete: result.complete,
    reasons: [...result.reasons],
    generatedAt: Number(state?.updatedAt) || 0
  };
}

export function reportChecklist(report) {
  const checked = report.checked.length;
  const repairs = report.repairOrder.length;
  return [
    { id: 'evidence', label: '증거 확인', done: checked >= 4, value: checked + '/4' },
    { id: 'safety', label: '안전 순서', done: report.repairOrder.indexOf('기록') < report.repairOrder.indexOf('안전 차단'), value: repairs + '단계' },
    { id: 'budget', label: '예산 확인', done: report.spent <= report.budget, value: report.spent + '/' + report.budget },
    { id: 'accessibility', label: '접근성 확인', done: report.repairOrder.includes('경사로 설치') || !report.checked.some(item => item.kind === '접근성 단차'), value: report.repairOrder.includes('경사로 설치') ? '완료' : '검토' }
  ];
}

export function serializeReport(report) {
  const normalized = {
    ...report,
    siteName: clean(report.siteName),
    reasons: report.reasons.map(clean),
    checked: report.checked.map(item => ({ ...item, kind: clean(item.kind), evidence: clean(item.evidence) }))
  };
  return JSON.stringify(normalized, null, 2) + '\n';
}

export function recoverReport(raw) {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      ...parsed,
      v: Number(parsed.v) || reportVersion,
      checked: Array.isArray(parsed.checked) ? parsed.checked : [],
      repairOrder: Array.isArray(parsed.repairOrder) ? parsed.repairOrder : [],
      reasons: Array.isArray(parsed.reasons) ? parsed.reasons : []
    };
  } catch {
    return null;
  }
}
