// KW24 regional railway crew-duty v3: roster, carriage checks, seat conflicts and handover branches.
export const VERSION = 3;
export const ACTIONS = Object.freeze({
  SIGN_ON: 'sign-on', ACCEPT: 'accept-train', CHECK_TICKET: 'check-ticket',
  GUIDE: 'guide-passenger', REPORT_DELAY: 'report-delay', CHANGE_TRAIN: 'change-train',
  HANDOVER: 'handover', FINISH: 'finish-duty', CANCEL: 'cancel'
});
export const STATIONS = Object.freeze([
  { id: 'daejeon', name: '대전역', en: 'Daejeon', line: '경부·호남선', lat: 36.3327, lon: 127.4348,
    shifts: [{ id: 'daejeon-morning', label: '오전 KTX 201', en: 'Morning KTX 201', departure: '07:20',
      train: 'KTX 201', route: ['대전→오송', '오송→천안아산', '천안아산→서울'] },
      { id: 'daejeon-late', label: '오후 KTX 223', en: 'Afternoon KTX 223', departure: '15:10',
        train: 'KTX 223', route: ['대전→오송', '오송→광명', '광명→서울'] }] },
  { id: 'dongdaegu', name: '동대구역', en: 'Dongdaegu', line: '경부선', lat: 35.8799, lon: 128.6284,
    shifts: [{ id: 'dongdaegu-day', label: '낮 KTX 128', en: 'Day KTX 128', departure: '12:10',
      train: 'KTX 128', route: ['동대구→김천구미', '김천구미→대전', '대전→서울'] },
      { id: 'dongdaegu-night', label: '저녁 SRT 356', en: 'Evening SRT 356', departure: '19:30',
        train: 'SRT 356', route: ['동대구→대전', '대전→천안아산', '천안아산→수서'] }] },
  { id: 'gwangjusongjeong', name: '광주송정역', en: 'Gwangju-Songjeong', line: '호남선', lat: 35.1379, lon: 126.7906,
    shifts: [{ id: 'gwangju-evening', label: '저녁 SRT 612', en: 'Evening SRT 612', departure: '18:05',
      train: 'SRT 612', route: ['광주송정→익산', '익산→오송', '오송→수서'] }] },
  { id: 'busan', name: '부산역', en: 'Busan', line: '경부선', lat: 35.1151, lon: 129.0414,
    shifts: [{ id: 'busan-coast', label: '해안 KTX 84', en: 'Coastal KTX 84', departure: '09:40',
      train: 'KTX 84', route: ['부산→울산', '울산→신경주', '신경주→동대구'] }] },
  { id: 'suncheon', name: '순천역', en: 'Suncheon', line: '전라선', lat: 34.9506, lon: 127.4872,
    shifts: [{ id: 'suncheon-rail', label: '전라선 ITX 780', en: 'Jeolla ITX 780', departure: '14:30',
      train: 'ITX 780', route: ['순천→구례구', '구례구→익산', '익산→용산'] }] }
]);
const TICKET_TYPES = ['general', 'transfer', 'child'];
const PASSENGER_NAMES = ['김서윤', '박도현', '이하린'];
const passengerFor = (segment, index) => {
  const patterns = [
    [['general', 'board', '2A'], ['transfer', 'transfer', '5C'], ['child', 'board', '7D']],
    [['transfer', 'transfer', '2A'], ['general', 'board', '5C'], ['child', 'board', '7D']],
    [['child', 'board', '2A'], ['general', 'board', '5C'], ['transfer', 'transfer', '7D']]
  ];
  const row = patterns[segment % patterns.length][index % 3];
  return { ticket: row[0], action: row[1], seat: row[2], name: PASSENGER_NAMES[index % 3],
    id: `p-${segment}-${index}`, destination: row[1] === 'transfer' ? '환승역' : '서울' };
};
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
export const stationAt = (lat, lon, radiusKm = 0.3) =>
  STATIONS.find(s => Math.hypot((s.lat - lat) * 111, (s.lon - lon) * 91) <= radiusKm) || null;
export const shiftFor = (station, shiftId) =>
  station?.shifts.find(shift => shift.id === shiftId) || station?.shifts[0] || null;
export const freshState = (stationId = STATIONS[0].id) => ({
  v: VERSION, stationId, shiftId: null, trainId: null, phase: 'off-duty', segmentIndex: 0, passengerIndex: 0,
  checked: 0, correctChecks: 0, seatConflicts: 0, guided: 0, correctGuidance: 0, delayMinutes: 0,
  delayReported: false, trainChanged: false, handedOver: false, handoverNote: '', handoverAttempts: 0,
  score: 0, completed: 0, rewardedShifts: [], incidentLog: [], lastResult: null, log: []
});
export const encode = state => JSON.stringify({ ...freshState(state.stationId), ...state, v: VERSION });
export const decode = raw => {
  try {
    const value = JSON.parse(raw);
    if (!value || ![2, VERSION].includes(value.v) || typeof value.stationId !== 'string') return null;
    return { ...freshState(value.stationId), ...value, v: VERSION,
      rewardedShifts: Array.isArray(value.rewardedShifts) ? value.rewardedShifts : [],
      incidentLog: Array.isArray(value.incidentLog) ? value.incidentLog : [] };
  } catch { return null; }
};
const note = (state, message, event = {}) => ({
  ...state, lastResult: message,
  log: [...state.log, { at: Date.now(), message, ...event }].slice(-12)
});
const currentPassenger = state => passengerFor(Math.min(2, state.segmentIndex), Math.min(2, state.passengerIndex));
const segmentDone = state => state.passengerIndex >= 3;
const resetRun = (state, phase = 'off-duty') => ({
  ...freshState(state.stationId), phase, completed: state.completed, rewardedShifts: [...state.rewardedShifts]
});
export function reduce(state, action, payload = {}) {
  const s = { ...state };
  if (action === ACTIONS.CANCEL) {
    if (s.phase === 'off-duty') return note(s, '이미 교대실에 있습니다.');
    return note(resetRun(s), '근무를 취소하고 교대실로 돌아왔습니다.', { type: 'cancel' });
  }
  if (action === ACTIONS.SIGN_ON) {
    if (s.phase !== 'off-duty') return note(s, '이미 진행 중인 근무가 있습니다.');
    const shift = shiftFor(STATIONS.find(x => x.id === s.stationId), payload.shiftId);
    if (!shift) return note(s, '선택한 근무표를 찾지 못했습니다.');
    return note({ ...s, shiftId: shift.id, trainId: shift.train, phase: 'signed-on', segmentIndex: 0, passengerIndex: 0,
      score: 0, checked: 0, correctChecks: 0, seatConflicts: 0, guided: 0, correctGuidance: 0,
      delayMinutes: 0, delayReported: false, trainChanged: false, handedOver: false, handoverNote: '',
      handoverAttempts: 0, incidentLog: [] }, `근무표 확인: ${shift.label}. 열차를 인수하세요.`, { type: 'sign-on', shiftId: shift.id });
  }
  if (action === ACTIONS.ACCEPT) {
    if (s.phase !== 'signed-on') return note(s, '먼저 근무표에 서명하세요.');
    return note({ ...s, phase: 'on-board' }, `열차 ${s.trainId}를 인수했습니다. 첫 구간 개찰을 시작합니다.`, { type: 'accept', trainId: s.trainId });
  }
  if (action === ACTIONS.CHANGE_TRAIN) {
    if (!['signed-on', 'on-board', 'service-check', 'delay-report'].includes(s.phase))
      return note(s, '근무 중인 열차가 있을 때만 열차 변경을 처리할 수 있습니다.');
    const trainId = String(payload.trainId || '').trim();
    if (trainId.length < 3 || trainId === s.trainId) return note(s, '새 열차 번호를 확인하지 못했습니다.');
    return note({ ...s, trainId, trainChanged: true, delayMinutes: s.delayMinutes + 8, score: s.score - 2,
      incidentLog: [...s.incidentLog, { type: 'train-change', from: s.trainId, to: trainId }].slice(-8) },
      `열차 변경 ${trainId}을 운행일지에 반영했습니다. 지연 8분을 인계하세요.`, { type: 'train-change', from: s.trainId, to: trainId });
  }
  if (action === ACTIONS.CHECK_TICKET) {
    if (s.phase !== 'on-board') return note(s, '열차를 인수한 뒤 개찰할 수 있습니다.');
    if (segmentDone(s)) return note(s, '이 구간의 승객을 모두 확인했습니다. 다음 구간으로 이동하세요.');
    const passenger = currentPassenger(s);
    const answer = TICKET_TYPES.includes(payload.ticket) ? payload.ticket : 'general';
    const seat = String(payload.seat || passenger.seat).toUpperCase();
    const seatConflict = seat !== passenger.seat || s.log.some(x => x.type === 'check' && x.segment === s.segmentIndex && x.seat === seat);
    const correct = answer === passenger.ticket && !seatConflict;
    const nextPassenger = s.passengerIndex + 1;
    const completedSegment = nextPassenger >= 3;
    const nextSegment = completedSegment ? s.segmentIndex + 1 : s.segmentIndex;
    const next = { ...s, passengerIndex: completedSegment ? 0 : nextPassenger, segmentIndex: nextSegment,
      checked: s.checked + 1, correctChecks: s.correctChecks + (correct ? 1 : 0),
      seatConflicts: s.seatConflicts + (seatConflict ? 1 : 0), score: s.score + (correct ? 10 : -5) };
    if (nextSegment >= 3) next.phase = 'service-check';
    return note(next, correct ? ` ${passenger.name}의 ${seat} 좌석과 승차권을 확인했습니다.` :
      seatConflict ? ` ${passenger.name} 좌석 중복을 발견해 재배정 기록을 남겼습니다.` : '승차권 유형이 맞지 않습니다. 기록에 오판이 남았습니다.',
      { type: 'check', passenger: passenger.id, segment: s.segmentIndex, seat, correct, seatConflict });
  }
  if (action === ACTIONS.GUIDE) {
    if (!['on-board', 'service-check'].includes(s.phase)) return note(s, '승객 안내는 열차 안에서만 할 수 있습니다.');
    const passenger = currentPassenger(s);
    const answer = payload.destination === 'transfer' ? 'transfer' : 'board';
    const correct = answer === passenger.action;
    return note({ ...s, guided: s.guided + 1, correctGuidance: s.correctGuidance + (correct ? 1 : 0),
      score: s.score + (correct ? 8 : -6) }, correct ? `${passenger.name}을 ${passenger.destination}(으)로 안내했습니다.` : '안내가 어긋나 승객이 다시 물었습니다.',
      { type: 'guide', passenger: passenger.id, correct });
  }
  if (action === ACTIONS.REPORT_DELAY) {
    if (!['service-check', 'delay-report'].includes(s.phase)) return note(s, '세 구간 개찰을 마친 뒤 지연을 보고할 수 있습니다.');
    const minutes = clamp((Number(payload.minutes) || 0) + (s.trainChanged ? 8 : 0), 0, 120);
    return note({ ...s, phase: 'delay-report', delayMinutes: minutes, delayReported: true,
      score: s.score + (minutes > 0 ? 2 : -4) }, `${minutes}분 지연을 운행일지에 기록했습니다.`, { type: 'delay-report', minutes });
  }
  if (action === ACTIONS.HANDOVER) {
    if (s.phase !== 'delay-report') return note(s, '지연 보고를 먼저 마쳐야 인계할 수 있습니다.');
    const text = String(payload.note || '').trim();
    const hasNote = text.length >= 8 && /지연|승객|열차|seat|delay|passenger/i.test(text);
    const timely = Boolean(s.delayReported && hasNote);
    return note({ ...s, phase: 'complete', handedOver: timely, handoverNote: text, handoverAttempts: s.handoverAttempts + 1,
      score: s.score + (timely ? 15 : -10) }, timely ? '지연 시각과 승객 상황을 다음 승무원에게 인계했습니다.' : '인계 메모에 지연 또는 승객 상황이 없어 재교육 대상이 되었습니다.',
      { type: 'handover', timely, noteLength: text.length });
  }
  if (action === ACTIONS.FINISH) {
    if (s.phase !== 'complete') return note(s, '인계를 완료한 뒤 근무를 종료하세요.');
    const finalScore = s.score + s.correctChecks * 4 + s.correctGuidance * 3 - (s.checked - s.correctChecks) * 2 - s.seatConflicts * 3;
    const grade = finalScore >= 70 ? '우수' : finalScore >= 42 ? '통과' : '재교육';
    const rewardedShifts = s.rewardedShifts.includes(s.shiftId) ? s.rewardedShifts : [...s.rewardedShifts, s.shiftId];
    return note({ ...s, phase: 'off-duty', score: finalScore, completed: s.completed + 1, rewardedShifts },
      `근무 평가: ${grade} (${finalScore}점)`, { type: 'finish', grade, finalScore });
  }
  return note(s, '알 수 없는 근무 동작입니다.');
}
export const canReward = (state, shiftId = state.shiftId) => Boolean(shiftId && !state.rewardedShifts.includes(shiftId));
export const evaluation = state => {
  const score = Number(state.score) || 0;
  return { score, grade: score >= 70 ? '우수' : score >= 42 ? '통과' : '재교육',
    checks: `${state.correctChecks}/${state.checked}`, guidance: `${state.correctGuidance}/${state.guided}`,
    seats: String(state.seatConflicts || 0), delay: state.delayReported ? `${state.delayMinutes}분` : '미보고',
    handover: state.handedOver ? '완료' : '미완료', train: state.trainChanged ? '변경' : '정상' };
};