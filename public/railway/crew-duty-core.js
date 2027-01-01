// Regional railway crew-duty simulation: deterministic state, persistence-safe and UI-agnostic.
// The UI layer owns presentation; this module owns the playable loop and scoring.
export const VERSION = 1;
export const STATIONS = [
  { id: 'daejeon', name: '대전역', line: '호남·경부선', lat: 36.3327, lon: 127.4348, sections: ['대전→오송', '오송→천안아산', '천안아산→서울'] },
  { id: 'dongdaegu', name: '동대구역', line: '경부선', lat: 35.8799, lon: 128.6284, sections: ['동대구→김천구미', '김천구미→대전', '대전→서울'] },
  { id: 'gwangjusongjeong', name: '광주송정역', line: '호남선', lat: 35.1379, lon: 126.7906, sections: ['광주송정→익산', '익산→오송', '오송→용산'] },
  { id: 'busan', name: '부산역', line: '경부선', lat: 35.1151, lon: 129.0414, sections: ['부산→울산', '울산→신경주', '신경주→동대구'] },
  { id: 'suncheon', name: '순천역', line: '전라선', lat: 34.9506, lon: 127.4872, sections: ['순천→여수엑스포', '순천→구례구', '구례구→익산'] },
];
export const ACTIONS = Object.freeze({ SIGN_ON: 'sign-on', ACCEPT: 'accept-train', GATE: 'gate-check', GUIDE: 'guide-passenger', HANDOVER: 'handover', CANCEL: 'cancel', CLOSE: 'close' });
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const stationAt = (lat, lon, radiusKm = 0.25) => STATIONS.find(s => Math.hypot((s.lat - lat) * 111, (s.lon - lon) * 91) <= radiusKm) || null;
export const freshState = (stationId = STATIONS[0].id) => ({ v: VERSION, stationId, phase: 'off-duty', shiftId: null, section: 0, gates: 0, correctGates: 0, wrongGuidance: 0, delayMinutes: 0, handedOver: false, score: 0, completed: 0, rewardedShift: null, lastResult: null });
export const encode = state => JSON.stringify({ ...freshState(state.stationId), ...state, v: VERSION });
export const decode = raw => { try { const x = JSON.parse(raw); return x && x.v === VERSION && typeof x.stationId === 'string' ? { ...freshState(x.stationId), ...x } : null; } catch { return null; } };
const result = (state, message, extra = {}) => ({ ...state, lastResult: message, ...extra });
export function reduce(state, action, payload = {}) {
  const s = { ...state };
  if (action === ACTIONS.CANCEL || action === ACTIONS.CLOSE) return s.phase === 'off-duty' ? s : result({ ...freshState(s.stationId), completed: s.completed }, '근무를 취소하고 교대실로 돌아왔습니다.');
  if (action === ACTIONS.SIGN_ON) {
    if (s.phase !== 'off-duty') return result(s, '이미 진행 중인 근무가 있습니다.');
    return result({ ...s, phase: 'signed-on', shiftId: payload.shiftId || `shift-${Date.now()}`, section: 0, gates: 0, correctGates: 0, wrongGuidance: 0, delayMinutes: 0, handedOver: false, score: 0, lastResult: null }, '근무표를 확인했습니다. 열차를 인수하세요.');
  }
  if (action === ACTIONS.ACCEPT) {
    if (s.phase !== 'signed-on') return result(s, '먼저 근무표에 서명하세요.');
    return result({ ...s, phase: 'on-board' }, '열차를 인수했습니다. 첫 구간 개찰을 시작합니다.');
  }
  if (action === ACTIONS.GATE) {
    if (s.phase !== 'on-board') return result(s, '열차를 먼저 인수해야 합니다.');
    const expected = s.section % 3 === 1 ? 'transfer' : 'board';
    const answer = payload.answer || 'board';
    const correct = answer === expected;
    const next = s.section + 1;
    const done = next >= 3;
    return result({ ...s, section: next, gates: s.gates + 1, correctGates: s.correctGates + (correct ? 1 : 0), phase: done ? 'service-check' : 'on-board', score: s.score + (correct ? 12 : -4) }, correct ? '개찰이 정확했습니다.' : '승차권 유형을 잘못 판별했습니다.', { gateCorrect: correct });
  }
  if (action === ACTIONS.GUIDE) {
    if (!['on-board', 'service-check'].includes(s.phase)) return result(s, '승객 안내는 열차 안에서만 할 수 있습니다.');
    const correct = payload.answer === (s.section % 2 ? 'platform' : 'car');
    return result({ ...s, wrongGuidance: s.wrongGuidance + (correct ? 0 : 1), score: s.score + (correct ? 8 : -6) }, correct ? '환승 승객을 올바른 승강장으로 안내했습니다.' : '안내가 어긋나 승객이 다시 물었습니다.', { guideCorrect: correct });
  }
  if (action === ACTIONS.HANDOVER) {
    if (s.phase !== 'service-check') return result(s, '세 구간 개찰 뒤에만 지연 인계를 할 수 있습니다.');
    const minutes = clamp(Number(payload.delayMinutes) || 0, 0, 120);
    const timely = minutes > 0 && payload.note === 'handover';
    const next = { ...s, delayMinutes: minutes, handedOver: timely, phase: 'complete', score: s.score + (timely ? 15 : -10) };
    const finalScore = next.score + next.correctGates * 5 - next.wrongGuidance * 3;
    const grade = finalScore >= 60 ? '우수' : finalScore >= 35 ? '통과' : '재교육';
    return result({ ...next, score: finalScore, completed: s.completed + 1, lastResult: `근무 평가: ${grade} (${finalScore}점)`, rewardedShift: s.shiftId }, '근무 평가를 저장했습니다.');
  }
  return result(s, '알 수 없는 근무 동작입니다.');
}
export const canReward = (state, shiftId = state.shiftId) => Boolean(shiftId && state.rewardedShift !== shiftId);
export const evaluation = state => ({ score: state.score, grade: state.score >= 60 ? '우수' : state.score >= 35 ? '통과' : '재교육', gates: state.correctGates + '/' + state.gates, handover: state.handedOver ? '완료' : '미완료' });
