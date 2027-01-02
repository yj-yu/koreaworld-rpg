// KW24 regional railway crew-duty v3: roster selection, ticket gatework and handover queue.
export const VERSION = 3;
export const ACTIONS = Object.freeze({
  SIGN_ON: 'sign-on', ACCEPT: 'accept-train', CHECK_TICKET: 'check-ticket',
  GUIDE: 'guide-passenger', REPORT_DELAY: 'report-delay', HANDOVER: 'handover',
  FINISH: 'finish-duty', CANCEL: 'cancel'
});
export const STATIONS = Object.freeze([
  { id: 'daejeon', name: '대전역', en: 'Daejeon', line: '경부·호남선', lat: 36.3327, lon: 127.4348,
    shifts: [
      { id: 'daejeon-morning', label: '오전 KTX 201', en: 'Morning KTX 201', departure: '07:20', route: ['대전→오송', '오송→천안아산', '천안아산→서울'] },
      { id: 'daejeon-evening', label: '저녁 ITX 119', en: 'Evening ITX 119', departure: '18:40', route: ['대전→조치원', '조치원→천안', '천안→용산'] }
    ] },
  { id: 'dongdaegu', name: '동대구역', en: 'Dongdaegu', line: '경부선', lat: 35.8799, lon: 128.6284,
    shifts: [
      { id: 'dongdaegu-day', label: '낮 KTX 128', en: 'Day KTX 128', departure: '12:10', route: ['동대구→김천구미', '김천구미→대전', '대전→서울'] },
      { id: 'dongdaegu-night', label: '야간 SRT 342', en: 'Night SRT 342', departure: '21:05', route: ['동대구→경주', '경주→울산', '울산→수서'] }
    ] },
  { id: 'gwangjusongjeong', name: '광주송정역', en: 'Gwangju-Songjeong', line: '호남선', lat: 35.1379, lon: 126.7906,
    shifts: [
      { id: 'gwangju-evening', label: '저녁 SRT 612', en: 'Evening SRT 612', departure: '18:05', route: ['광주송정→익산', '익산→오송', '오송→수서'] },
      { id: 'gwangju-morning', label: '아침 KTX 502', en: 'Morning KTX 502', departure: '06:30', route: ['광주송정→정읍', '정읍→익산', '익산→용산'] }
    ] },
  { id: 'busan', name: '부산역', en: 'Busan', line: '경부선', lat: 35.1151, lon: 129.0414,
    shifts: [
      { id: 'busan-coast', label: '해안 KTX 84', en: 'Coastal KTX 84', departure: '09:40', route: ['부산→울산', '울산→신경주', '신경주→동대구'] },
      { id: 'busan-late', label: '막차 KTX 168', en: 'Last KTX 168', departure: '22:00', route: ['부산→밀양', '밀양→대구', '대구→서울'] }
    ] },
  { id: 'suncheon', name: '순천역', en: 'Suncheon', line: '전라선', lat: 34.9506, lon: 127.4872,
    shifts: [
      { id: 'suncheon-rail', label: '전라선 ITX 780', en: 'Jeolla ITX 780', departure: '14:30', route: ['순천→구례구', '구례구→익산', '익산→용산'] },
      { id: 'suncheon-morning', label: '아침 KTX 704', en: 'Morning KTX 704', departure: '08:15', route: ['순천→여수엑스포', '여수엑스포→익산', '익산→용산'] }
    ] }
]);
const TICKET_TYPES = ['general', 'transfer', 'child'];
const passengerFor = (segment, index) => {
  const patterns = [
    [['general', 'board'], ['transfer', 'transfer'], ['child', 'board']],
    [['transfer', 'transfer'], ['general', 'board'], ['child', 'board']],
    [['child', 'board'], ['general', 'board'], ['transfer', 'transfer']]
  ];
  const row = patterns[segment % patterns.length][index % 3];
  return { ticket: row[0], action: row[1], id: 'p-' + segment + '-' + index, segment, index };
};
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
export const stationAt = (lat, lon, radiusKm = 0.3) =>
  STATIONS.find(s => Math.hypot((s.lat - lat) * 111, (s.lon - lon) * 91) <= radiusKm) || null;
export const shiftFor = (station, shiftId) =>
  station?.shifts.find(shift => shift.id === shiftId) || station?.shifts[0] || null;
export const rosterFor = station => station?.shifts.map(shift => ({
  id: shift.id, label: shift.label, en: shift.en, departure: shift.departure
})) || [];
export const freshState = (stationId = STATIONS[0].id) => ({
  v: VERSION, stationId, shiftId: null, phase: 'off-duty', segmentIndex: 0, passengerIndex: 0,
  checked: 0, correctChecks: 0, guided: 0, correctGuidance: 0, guidanceQueue: [],
  delayMinutes: 0, delayReported: false, handedOver: false, handoverNote: '',
  score: 0, completed: 0, rewardedShifts: [], history: [], lastResult: null, log: []
});
export const encode = state => JSON.stringify({ ...freshState(state.stationId), ...state, v: VERSION });
export const decode = raw => {
  try {
    const value = JSON.parse(raw);
    if (!value || ![2, VERSION].includes(value.v) || typeof value.stationId !== 'string') return null;
    return {
      ...freshState(value.stationId), ...value, v: VERSION,
      guidanceQueue: Array.isArray(value.guidanceQueue) ? value.guidanceQueue : [],
      rewardedShifts: Array.isArray(value.rewardedShifts) ? value.rewardedShifts : [],
      history: Array.isArray(value.history) ? value.history.slice(-8) : [],
      log: Array.isArray(value.log) ? value.log.slice(-12) : []
    };
  } catch { return null; }
};
const note = (state, message, event = {}) => ({
  ...state, lastResult: message,
  log: [...state.log, { at: Date.now(), message, ...event }].slice(-12)
});
const segmentDone = state => state.passengerIndex >= 3;
const resetRun = state => ({
  ...freshState(state.stationId), completed: state.completed,
  rewardedShifts: [...state.rewardedShifts], history: [...state.history]
});
export function reduce(state, action, payload = {}) {
  const s = { ...state };
  if (action === ACTIONS.CANCEL) {
    if (s.phase === 'off-duty') return note(s, '이미 교대실에 있습니다.');
    return note(resetRun(s), '근무를 취소하고 교대실로 돌아왔습니다.', { type: 'cancel' });
  }
  if (action === ACTIONS.SIGN_ON) {
    if (s.phase !== 'off-duty') return note(s, '이미 진행 중인 근무가 있습니다.');
    const station = STATIONS.find(x => x.id === s.stationId);
    const shift = shiftFor(station, payload.shiftId);
    if (!shift || !station?.shifts.some(x => x.id === payload.shiftId)) return note(s, '선택한 근무표를 찾지 못했습니다.');
    return note({ ...s, shiftId: shift.id, phase: 'signed-on', segmentIndex: 0, passengerIndex: 0,
      checked: 0, correctChecks: 0, guided: 0, correctGuidance: 0, guidanceQueue: [],
      delayMinutes: 0, delayReported: false, handedOver: false, handoverNote: '', score: 0
    }, '근무표 확인: ' + shift.label + '. 열차를 인수하세요.', { type: 'sign-on', shiftId: shift.id });
  }
  if (action === ACTIONS.ACCEPT) {
    if (s.phase !== 'signed-on') return note(s, '먼저 근무표에 서명하세요.');
    return note({ ...s, phase: 'on-board' }, '열차를 인수했습니다. 첫 구간 개찰을 시작합니다.', { type: 'accept' });
  }
  if (action === ACTIONS.CHECK_TICKET) {
    if (s.phase !== 'on-board') return note(s, '열차를 인수한 뒤 개찰할 수 있습니다.');
    if (segmentDone(s)) return note(s, '이 구간의 승객을 모두 확인했습니다.');
    const passenger = passengerFor(Math.min(2, s.segmentIndex), s.passengerIndex);
    const answer = TICKET_TYPES.includes(payload.ticket) ? payload.ticket : 'general';
    const correct = answer === passenger.ticket;
    const nextPassenger = s.passengerIndex + 1;
    const completedSegment = nextPassenger >= 3;
    const nextSegment = completedSegment ? s.segmentIndex + 1 : s.segmentIndex;
    const queue = passenger.action === 'transfer'
      ? [...s.guidanceQueue, passenger] : s.guidanceQueue;
    const next = { ...s, passengerIndex: completedSegment ? 0 : nextPassenger, segmentIndex: nextSegment,
      checked: s.checked + 1, correctChecks: s.correctChecks + (correct ? 1 : 0),
      guidanceQueue: queue, score: s.score + (correct ? 10 : -5) };
    if (nextSegment >= 3) next.phase = queue.length ? 'service-check' : 'delay-report';
    return note(next, correct ? '승차권과 승객 정보를 정확히 확인했습니다.' : '승차권 유형이 맞지 않습니다. 기록에 오판이 남았습니다.',
      { type: 'check', passenger: passenger.id, correct, segment: passenger.segment });
  }
  if (action === ACTIONS.GUIDE) {
    if (s.phase !== 'service-check' || !s.guidanceQueue.length) return note(s, '현재 안내할 환승 승객이 없습니다.');
    const passenger = s.guidanceQueue[0];
    const answer = payload.destination === 'transfer' ? 'transfer' : 'board';
    const correct = answer === passenger.action;
    const nextQueue = s.guidanceQueue.slice(1);
    const next = { ...s, guidanceQueue: nextQueue, guided: s.guided + 1,
      correctGuidance: s.correctGuidance + (correct ? 1 : 0), score: s.score + (correct ? 8 : -6),
      phase: nextQueue.length ? 'service-check' : 'delay-report' };
    return note(next, correct ? '오승객을 맞는 환승 승강장으로 안내했습니다.' : '안내가 어긋나 승객이 다시 물었습니다.',
      { type: 'guide', passenger: passenger.id, correct });
  }
  if (action === ACTIONS.REPORT_DELAY) {
    if (s.phase !== 'delay-report') return note(s, '안내 대기열을 먼저 처리한 뒤 지연을 보고하세요.');
    const minutes = clamp(Number(payload.minutes) || 0, 0, 120);
    return note({ ...s, delayMinutes: minutes, delayReported: true },
      minutes > 0 ? minutes + '분 지연을 운행일지에 기록했습니다.' : '지연 없음으로 기록했습니다.',
      { type: 'delay-report', minutes });
  }
  if (action === ACTIONS.HANDOVER) {
    if (s.phase !== 'delay-report' || !s.delayReported) return note(s, '지연 보고를 먼저 마쳐야 인계할 수 있습니다.');
    const handoverNote = String(payload.note || '').trim();
    const timely = handoverNote.length >= 4;
    return note({ ...s, phase: 'complete', handedOver: timely, handoverNote,
      score: s.score + (timely ? 15 : -10) },
      timely ? '지연 시각과 승객 상황을 다음 승무원에게 인계했습니다.' : '인계 메모가 부족해 재교육 대상이 되었습니다.',
      { type: 'handover', timely });
  }
  if (action === ACTIONS.FINISH) {
    if (s.phase !== 'complete') return note(s, '인계를 완료한 뒤 근무를 종료하세요.');
    const finalScore = s.score + s.correctChecks * 4 + s.correctGuidance * 3 - (s.checked - s.correctChecks) * 2;
    const grade = finalScore >= 70 ? '우수' : finalScore >= 42 ? '통과' : '재교육';
    const history = [...s.history, { shiftId: s.shiftId, score: finalScore, grade, checked: s.checked, guided: s.guided }].slice(-8);
    return note({ ...s, phase: 'off-duty', score: finalScore, completed: s.completed + 1,
      history, lastResult: '근무 평가: ' + grade + ' (' + finalScore + '점)' },
      '근무 평가: ' + grade + ' (' + finalScore + '점)', { type: 'finish', grade, finalScore });
  }
  return note(s, '알 수 없는 근무 동작입니다.');
}
export const canReward = (state, shiftId = state.shiftId) =>
  Boolean(shiftId && !state.rewardedShifts.includes(shiftId));
export const evaluation = state => {
  const score = Number(state.score) || 0;
  return { score, grade: score >= 70 ? '우수' : score >= 42 ? '통과' : '재교육',
    checks: state.correctChecks + '/' + state.checked,
    guidance: state.correctGuidance + '/' + state.guided,
    queued: state.guidanceQueue.length,
    delay: state.delayReported ? state.delayMinutes + '분' : '미보고',
    handover: state.handedOver ? '완료' : '미완료' };
};
