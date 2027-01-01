// KW24 duty journal presentation and coaching metrics. Pure functions keep the game shell cheap on mobile.
const ko = (locale, korean, english) => locale === 'en' ? english : korean;
export const journalTotals = history => {
  const rows = Array.isArray(history) ? history : [];
  return rows.reduce((out, row) => ({
    duties: out.duties + 1, points: out.points + (Number(row.score) || 0),
    checks: out.checks + (Number(row.checked) || 0), correctChecks: out.correctChecks + (Number(row.correctChecks) || 0),
    guidance: out.guidance + (Number(row.guided) || 0), correctGuidance: out.correctGuidance + (Number(row.correctGuidance) || 0),
    minutes: out.minutes + (Number(row.delayMinutes) || 0), handovers: out.handovers + (row.handedOver ? 1 : 0)
  }), { duties: 0, points: 0, checks: 0, correctChecks: 0, guidance: 0, correctGuidance: 0, minutes: 0, handovers: 0 });
};
export const dutyStreak = history => {
  const rows = Array.isArray(history) ? history : []; let streak = 0;
  for (const row of rows) { if (row.grade === '우수' || row.grade === '통과') streak += 1; else break; }
  return streak;
};
export const nextBriefing = history => {
  const totals = journalTotals(history);
  if (!totals.duties) return '첫 근무는 승차권 유형과 환승 여부를 천천히 확인하세요.';
  if (totals.correctChecks < totals.checks) return '다음 근무는 개찰 전에 승차권 유형을 다시 확인하세요.';
  if (totals.correctGuidance < totals.guidance) return '다음 근무는 환승 승객의 목적지를 먼저 물어보세요.';
  if (totals.handovers < totals.duties) return '다음 근무는 지연 시각과 승객 상황을 인계 메모에 남기세요.';
  return '모든 기록이 안정적입니다. 더 긴 지연 상황에서도 같은 절차를 유지하세요.';
};
export const formatJournal = (history, locale = 'ko') => {
  const rows = Array.isArray(history) ? history : [];
  if (!rows.length) return ko(locale, '아직 종료한 근무가 없습니다.', 'No completed duties yet.');
  const totals = journalTotals(rows);
  const header = ko(locale, `누적 ${totals.duties}회 · ${totals.points}점 · 개찰 ${totals.correctChecks}/${totals.checks} · 안내 ${totals.correctGuidance}/${totals.guidance} · 인계 ${totals.handovers}/${totals.duties}회`, `${totals.duties} duties · ${totals.points} pts · tickets ${totals.correctChecks}/${totals.checks} · guidance ${totals.correctGuidance}/${totals.guidance} · handovers ${totals.handovers}/${totals.duties}`);
  const lines = rows.map((item, index) => ko(locale, `${index + 1}. ${item.shiftId} · ${item.grade} · ${item.score}점 · 지연 ${item.delayMinutes}분`, `${index + 1}. ${item.shiftId} · ${item.grade} · ${item.score} pts · delay ${item.delayMinutes} min`));
  return [header, `연속 통과 ${dutyStreak(rows)}회`, nextBriefing(rows), ...lines].join('\\n');
};