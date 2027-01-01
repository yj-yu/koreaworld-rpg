import assert from 'node:assert/strict';
import { formatJournal, journalTotals, dutyStreak, nextBriefing } from '../public/railway/crew-duty-journal-v1.js';
const history = [
  { shiftId: 'daejeon-morning', grade: '우수', score: 120, checked: 9, correctChecks: 9, guided: 2, correctGuidance: 2, delayMinutes: 5, handedOver: true },
  { shiftId: 'busan-coast', grade: '통과', score: 55, checked: 9, correctChecks: 8, guided: 2, correctGuidance: 1, delayMinutes: 20, handedOver: true },
  { shiftId: 'suncheon-rail', grade: '재교육', score: 20, checked: 9, correctChecks: 6, guided: 1, correctGuidance: 0, delayMinutes: 0, handedOver: false }
];
assert.deepEqual(journalTotals(history), { duties: 3, points: 195, checks: 27, correctChecks: 23, guidance: 5, correctGuidance: 3, minutes: 25, handovers: 2 });
assert.equal(dutyStreak(history), 2);
assert.match(nextBriefing(history), /개찰/);
assert.match(formatJournal(history, 'ko'), /누적 3회/);
assert.match(formatJournal(history, 'en'), /3 duties/);
assert.equal(formatJournal([], 'ko'), '아직 종료한 근무가 없습니다.');
console.log('railway journal coaching: totals, streak, next briefing and bilingual formatting OK');