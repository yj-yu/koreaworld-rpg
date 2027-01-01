// KW24 regional railway crew-duty v2: deterministic playable state machine.
// The game shell owns proximity and presentation; this module owns the full duty loop.
export const VERSION = 3;
export const ACTIONS = Object.freeze({
  SIGN_ON: 'sign-on', ACCEPT: 'accept-train', CHECK_TICKET: 'check-ticket',
  GUIDE: 'guide-passenger', REPORT_DELAY: 'report-delay', HANDOVER: 'handover',
  FINISH: 'finish-duty', CANCEL: 'cancel'
});
export const STATIONS = Object.freeze([
  { id: 'daejeon', name: '대전역', en: 'Daejeon', line: '경부·호남선', lat: 36.3327, lon: 127.4348,
    shifts: [{ id: 'daejeon-morning', label: '오전 KTX 201', en: 'Morning KTX 201', departure: '07:20', route: ['대전→오송', '오송→천안아산', '천안아산→서울'] } }, { id: 'daejeon-late', label: '저녁 ITX 431', en: 'Evening ITX 431', departure: '19:10', route: ['대전→논산', '논산→익산', '익산→전주'] }] },
  { id: 'dongdaegu', name: '동대구역', en: 'Dongdaegu', line: '경부선', lat: 35.8799, lon: 128.6284,
    shifts: [{ id: 'dongdaegu-day', label: '낮 KTX 128', en: 'Day KTX 128', departure: '12:10', route: ['동대구→김천구미', '김천구미→대전', '대전→서울'] } }, { id: 'dongdaegu-late', label: '저녁 무궁화 1742', en: 'Evening Mugunghwa 1742', departure: '20:40', route: ['동대구→경산', '경산→영천', '영천→포항'] }] },
  { id: 'gwangjusongjeong', name: '광주송정역', en: 'Gwangju-Songjeong', line: '호남선', lat: 35.1379, lon: 126.7906,
    shifts: [{ id: 'gwangju-evening', label: '저녁 SRT 612', en: 'Evening SRT 612', departure: '18:05', route: ['광주송정→익산', '익산→오송', '오송→수서'] } }, { id: 'gwangju-local', label: '낮 무궁화 1982', en: 'Day Mugunghwa 1982', departure: '13:25', route: ['광주송정→장성', '장성→정읍', '정읍→익산'] }] },
  { id: 'busan', name: '부산역', en: 'Busan', line: '경부선', lat: 35.1151, lon: 129.0414,
    shifts: [{ id: 'busan-coast', label: '해안 KTX 84', en: 'Coastal KTX 84', departure: '09:40', route: ['부산→울산', '울산→신경주', '신경주→동대구'] } }, { id: 'busan-local', label: '낮 ITX 202', en: 'Day ITX 202', departure: '13:05', route: ['부산→구포', '구포→밀양', '밀양→동대구'] }] },
  { id: 'suncheon', name: '순천역', en: 'Suncheon', line: '전라선', lat: 34.9506, lon: 127.4872,
    shifts: [{ id: 'suncheon-rail', label: '전라선 ITX 780', en: 'Jeolla ITX 780', departure: '14:30', route: ['순천→구례구', '구례구→익산', '익산→용산'] } }, { id: 'suncheon-local', label: '낮 남도해양열차 2521', en: 'Day South Coast 2521', departure: '10:15', route: ['순천→여수엑스포', '여수엑스포→벌교', '벌교→광주송정'] }] }
]);
const TICKET_TYPES = ['general', 'transfer', 'child'];
const passengerFor = (segment, index) => {
  const patterns = [
    [['general', 'board'], ['transfer', 'transfer'], ['child', 'board']],
    [['transfer', 'transfer'], ['general', 'board'], ['child', 'board']],
    [['child', 'board'], ['general', 'board'], ['transfer', 'transfer']]
  ];
  const row = patterns[segment % patterns.length][index % 3];
  return { ticket: row[0], action: row[1], id: `p-${segment}-${index}` };
};
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
export const stationAt = (lat, lon, radiusKm = 0.3) =>
  STATIONS.find(s => Math.hypot((s.lat - lat) * 111, (s.lon - lon) * 91) <= radiusKm) || null;
export const shiftFor = (station, shiftId) =>
  station?.shifts.find(shift => shift.id === shiftId) || station?.shifts[0] || null;
export const freshState = (stationId = STATIONS[0].id) => ({
  v: VERSION, stationId, shiftId: null, phase: 'off-duty', segmentIndex: 0, passengerIndex: 0,
  checked: 0, correctChecks: 0, guided: 0, correctGuidance: 0, delayMinutes: 0,
  guideIndex: 0, guidedPassengerIds: [], checkHistory: [], checkpoints: [],
  dutyStartedAt: null, cancelled: 0,
  delayReported: false, handedOver: false, score: 0, completed: 0, rewardedShifts: [],
  lastResult: null, log: []
});
export const encode = state => JSON.stringify({ ...freshState(state.stationId), ...state, v: VERSION });
export const decode = raw => {
  try {
    const value = JSON.parse(raw);
    if (!value || ![2, VERSION].includes(value.v) || typeof value.stationId !== 'string') return null;
    return {
      ...freshState(value.stationId), ...value, v: VERSION,
      guidedPassengerIds: Array.isArray(value.guidedPassengerIds) ? value.guidedPassengerIds : [],
      checkHistory: Array.isArray(value.checkHistory) ? value.checkHistory : [],
      checkpoints: Array.isArray(value.checkpoints) ? value.checkpoints : [],
      rewardedShifts: Array.isArray(value.rewardedShifts) ? value.rewardedShifts : []
    };
  } catch { return null; }
};
const note = (state, message, event = {}) => ({
  ...state, lastResult: message,
  log: [...state.log, { at: Date.now(), message, ...event }].slice(-12)
});
const currentPassenger = state => passengerFor(Math.min(2, state.segmentIndex), state.segmentIndex >= 3 ? 2 : state.passengerIndex);
const segmentDone = state => state.passengerIndex >= 3;
const allSegmentsDone = state => state.segmentIndex >= 3;
const resetRun = (state, phase = 'off-duty') => ({
  ...freshState(state.stationId), phase, completed: state.completed, rewardedShifts: [...state.rewardedShifts]
});
export function reduce(state, action, payload = {}) {
  const s = { ...state };
  if (action === ACTIONS.CANCEL) {
    if (s.phase === 'off-duty') return note(s, '이미 교대실에 있습니다.');
    return note({ ...resetRun(s), cancelled: (s.cancelled || 0) + 1 }, '근무를 취소하고 교대실로 돌아왔습니다.', { type: 'cancel' });
  }
  if (action === ACTIONS.SIGN_ON) {
    if (s.phase !== 'off-duty') return note(s, '이미 진행 중인 근무가 있습니다.');
    const shift = shiftFor(STATIONS.find(x => x.id === s.stationId), payload.shiftId);
    if (!shift) return note(s, '선택한 근무표를 찾지 못했습니다.');
    return note({ ...s, shiftId: shift.id, phase: 'signed-on', segmentIndex: 0, passengerIndex: 0, score: 0,
      checked: 0, correctChecks: 0, guided: 0, correctGuidance: 0, guideIndex: 0,
      guidedPassengerIds: [], checkHistory: [], checkpoints: [], dutyStartedAt: Date.now(),
      delayMinutes: 0, delayReported: false, handedOver: false, cancelled: 0
    }, `근무표 확인: ${shift.label}. 열차를 인수하세요.`, { type: 'sign-on', shiftId: shift.id });
  }
  if (action === ACTIONS.ACCEPT) {
    if (s.phase !== 'signed-on') return note(s, '먼저 근무표에 서명하세요.');
    return note({ ...s, phase: 'on-board' }, '열차를 인수했습니다. 첫 구간 개찰을 시작합니다.', { type: 'accept' });
  }
  if (action === ACTIONS.CHECK_TICKET) {
    if (s.phase !== 'on-board') return note(s, '열차를 인수한 뒤 개찰할 수 있습니다.');
    if (segmentDone(s)) return note(s, '이 구간의 승객을 모두 확인했습니다. 다음 구간으로 이동하세요.');
    const passenger = currentPassenger(s);
    const answer = TICKET_TYPES.includes(payload.ticket) ? payload.ticket : 'general';
    const correct = answer === passenger.ticket;
    const nextPassenger = s.passengerIndex + 1;
    const completedSegment = nextPassenger >= 3;
    const nextSegment = completedSegment ? s.segmentIndex + 1 : s.segmentIndex;
    const next = { ...s, passengerIndex: completedSegment ? 0 : nextPassenger, segmentIndex: nextSegment,
      checked: s.checked + 1, correctChecks: s.correctChecks + (correct ? 1 : 0),
      checkHistory: [...s.checkHistory, { segment: s.segmentIndex, passenger: passenger.id, ticket: answer, correct }],
      checkpoints: completedSegment ? [...s.checkpoints, { segment: s.segmentIndex, checked: s.checked + 1, correct }] : s.checkpoints,
      score: s.score + (correct ? 10 : -5) };
    if (nextSegment >= 3) next.phase = 'service-check';
    return note(next, correct ? '승차권과 승객 정보를 정확히 확인했습니다.' : '승차권 유형이 맞지 않습니다. 기록에 오판이 남았습니다.',
      { type: 'check', passenger: passenger.id, correct });
  }
  if (action === ACTIONS.GUIDE) {
    if (!['on-board', 'service-check'].includes(s.phase)) return note(s, '승객 안내는 열차 안에서만 할 수 있습니다.');
    if (s.guided >= 3) return note(s, '필수 안내 3건을 모두 완료했습니다.', { type: 'guide-complete' });
    const guideSegment = Math.min(2, s.guideIndex);
    const guidePassenger = 1;
    const passenger = passengerFor(guideSegment, guidePassenger);
    if (s.guidedPassengerIds.includes(passenger.id)) return note(s, '이미 안내한 승객입니다. 다음 승객을 확인하세요.', { type: 'guide-duplicate', passenger: passenger.id });
    const answer = payload.destination === 'transfer' ? 'transfer' : 'board';
    const correct = answer === passenger.action;
    return note({ ...s, guided: s.guided + 1, guideIndex: s.guideIndex + 1,
      guidedPassengerIds: [...s.guidedPassengerIds, passenger.id],
      correctGuidance: s.correctGuidance + (correct ? 1 : 0),
      score: s.score + (correct ? 8 : -6) }, correct ? '오승객을 맞는 승강장으로 안내했습니다.' : '안내가 어긋나 승객이 다시 물었습니다.',
      { type: 'guide', segment: guideSegment, passenger: passenger.id, correct });
  }
  if (action === ACTIONS.REPORT_DELAY) {
    if (!['service-check', 'delay-report'].includes(s.phase)) return note(s, '세 구간 개찰을 마친 뒤 지연을 보고할 수 있습니다.');
    if (s.guided < 3) return note(s, '각 구간의 승객 안내를 3건 완료한 뒤 지연을 보고하세요.');
    const minutes = clamp(Number(payload.minutes) || 0, 0, 120);
    return note({ ...s, phase: 'delay-report', delayMinutes: minutes, delayReported: true,
      score: s.score + (minutes > 0 ? 2 : -4) }, minutes > 0 ? `${minutes}분 지연을 운행일지에 기록했습니다.` : '지연 없음으로 기록했습니다.',
      { type: 'delay-report', minutes });
  }
  if (action === ACTIONS.HANDOVER) {
    if (s.phase !== 'delay-report') return note(s, '지연 보고를 먼저 마쳐야 인계할 수 있습니다.');
    const hasNote = String(payload.note || '').trim().length >= 4;
    const timely = Boolean(s.delayReported && hasNote);
    return note({ ...s, phase: 'complete', handedOver: timely, score: s.score + (timely ? 15 : -10) },
      timely ? '지연 시각과 승객 상황을 다음 승무원에게 인계했습니다.' : '인계 메모가 부족해 재교육 대상이 되었습니다.',
      { type: 'handover', timely });
  }
  if (action === ACTIONS.FINISH) {
    if (s.phase !== 'complete') return note(s, '인계를 완료한 뒤 근무를 종료하세요.');
    const finalScore = s.score + s.correctChecks * 4 + s.correctGuidance * 3 - (s.checked - s.correctChecks) * 2;
    const grade = finalScore >= 70 ? '우수' : finalScore >= 42 ? '통과' : '재교육';
    const rewardedShifts = s.rewardedShifts.includes(s.shiftId) ? s.rewardedShifts : [...s.rewardedShifts, s.shiftId];
    return note({ ...s, phase: 'off-duty', score: finalScore, completed: s.completed + 1,
      rewardedShifts, lastResult: `근무 평가: ${grade} (${finalScore}점)` }, `근무 평가: ${grade} (${finalScore}점)`, { type: 'finish', grade, finalScore });
  }
  return note(s, '알 수 없는 근무 동작입니다.');
}
export const canReward = (state, shiftId = state.shiftId) =>
  Boolean(shiftId && !state.rewardedShifts.includes(shiftId));
export const dutyProgress = state => ({
  section: Math.min(state.segmentIndex + 1, 3),
  sections: 3,
  checked: state.checked,
  checkTarget: 9,
  guided: state.guided,
  guideTarget: 3,
  complete: state.phase === 'off-duty' && state.completed > 0,
  resumable: !['off-duty', 'complete'].includes(state.phase)
});
export const evaluation = state => {
  const score = Number(state.score) || 0;
  return { score, grade: score >= 70 ? '우수' : score >= 42 ? '통과' : '재교육',
    checks: `${state.correctChecks}/${state.checked}`, guidance: `${state.correctGuidance}/${state.guided}`,
    delay: state.delayReported ? `${state.delayMinutes}분` : '미보고', sections: `${Math.min(state.checkpoints.length, 3)}/3`, handover: state.handedOver ? '완료' : '미완료' };
};
