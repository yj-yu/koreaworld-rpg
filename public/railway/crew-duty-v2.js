// KW24 regional railway crew-duty v3. Mobile-safe in-game activity.
import { ACTIONS, STATIONS, stationAt, freshState, decode, encode, reduce, canReward, evaluation, shiftFor } from './crew-duty-core-v3.js';
const KEY = 'koreaworld.railway-crew-duty.v3';
const G = () => window.__game;
const english = () => document.documentElement.lang === 'en';
const text = (ko, en) => english() ? en : ko;
const read = () => { try { return decode(localStorage.getItem(KEY)); } catch { return null; } };
let state = read() || freshState();
let mounted = false;
const save = () => { try { localStorage.setItem(KEY, encode(state)); } catch {} };
const esc = value => String(value).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const stationTitle = station => text(station.name, station.en);
const shiftNow = station => shiftFor(station, state.shiftId);
const routeText = station => shiftNow(station)?.route[state.segmentIndex] || shiftNow(station)?.route[2] || '';
const card = async (title, body, choices) => {
  const visit = await import('../god/visit.js');
  return new Promise(done => visit.sideCard(
    `<div class="k" translate="no">${esc(title)}</div><p class="t" translate="no">${esc(body)}</p>`,
    choices.map(choice => ({ t: choice.label, aria: choice.aria || choice.label })),
    done, text('나가기', 'Leave')
  ));
};
const resultLine = () => {
  const e = evaluation(state);
  return text(`열차 ${e.train} · 개찰 ${e.checks} · 좌석충돌 ${e.seats} · 안내 ${e.guidance} · 지연 ${e.delay} · 인계 ${e.handover}`,
    `Train ${e.train} · Tickets ${e.checks} · Seat conflicts ${e.seats} · Guidance ${e.guidance} · Delay ${e.delay} · Handover ${e.handover}`);
};
const choicesFor = () => {
  if (state.phase === 'off-duty') return [{ label: text('근무표에 서명', 'Sign the roster'), action: 'sign' }, { label: text('취소', 'Cancel'), action: 'cancel' }];
  if (state.phase === 'signed-on') return [{ label: text('열차 인수', 'Accept the train'), action: 'accept' }, { label: text('열차 변경', 'Change train'), action: 'change' }, { label: text('취소', 'Cancel'), action: 'cancel' }];
  if (state.phase === 'on-board') return [
    { label: text('승차권·좌석 개찰', 'Check ticket and seat'), action: 'check' },
    { label: text('오승객 안내', 'Guide passenger'), action: 'guide' },
    { label: text('열차 변경 처리', 'Record train change'), action: 'change' },
    { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }
  ];
  if (state.phase === 'service-check') return [
    { label: text('오승객 안내', 'Guide passenger'), action: 'guide' },
    { label: text('지연 보고', 'Report delay'), action: 'delay' },
    { label: text('열차 변경 처리', 'Record train change'), action: 'change' },
    { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }
  ];
  if (state.phase === 'delay-report') return [
    { label: text('인계 메모 선택', 'Choose handover note'), action: 'handover' },
    { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }
  ];
  return [{ label: text('평가 확인 및 종료', 'Review and finish'), action: 'finish' }];
};
async function chooseShift(station) {
  const options = station.shifts.map(shift => ({ label: `${shift.label} · ${shift.departure}`, aria: shift.id }));
  const picked = await card(text('근무표 선택', 'Choose roster'), text('오늘 승무할 열차와 출발 시각을 선택하세요.', 'Choose the train and departure time.'), [...options, { label: text('취소', 'Cancel') }]);
  return picked >= 0 && picked < options.length ? station.shifts[picked] : null;
}
async function open(station) {
  if (state.stationId !== station.id) {
    if (state.phase !== 'off-duty') {
      const active = STATIONS.find(s => s.id === state.stationId);
      if (active) { G()?.toast?.(text('진행 중인 근무지로 돌아가세요. ', 'Return to your active station. ') + stationTitle(active)); return; }
    }
    state = { ...freshState(station.id), completed: state.completed, rewardedShifts: state.rewardedShifts };
  }
  const shift = shiftNow(station);
  const selected = await card(
    text(`${stationTitle(station)} · 승무 교대`, `${stationTitle(station)} · Crew change`),
    [state.lastResult, resultLine(), shift ? `${shift.label} · ${shift.departure} · ${routeText(station)}` : text('근무표를 선택하세요.', 'Choose a roster.')].filter(Boolean).join(' / '),
    choicesFor()
  );
  if (selected < 0) return;
  const action = choicesFor()[selected]?.action;
  if (action === 'cancel') state = reduce(state, ACTIONS.CANCEL);
  if (action === 'sign') {
    const chosen = await chooseShift(station);
    if (chosen) state = reduce(state, ACTIONS.SIGN_ON, { shiftId: chosen.id });
  }
  if (action === 'accept') state = reduce(state, ACTIONS.ACCEPT);
  if (action === 'change') {
    const picked = await card(text('열차 변경', 'Change train'), text('차량 고장으로 대체 열차를 배정합니다.', 'Assign a replacement train after a vehicle fault.'), [
      { label: 'KTX 901' }, { label: 'SRT 700' }, { label: text('취소', 'Cancel') }
    ]);
    if (picked < 2) state = reduce(state, ACTIONS.CHANGE_TRAIN, { trainId: ['KTX 901', 'SRT 700'][picked] });
  }
  if (action === 'check') {
    const ticket = await card(text('승차권 확인', 'Ticket check'), text(`${routeText(station)} · 승객의 표 종류를 고르세요.`, `${routeText(station)} · Choose the ticket type.`), [
      { label: text('일반 승차', 'General') }, { label: text('환승 승차', 'Transfer') }, { label: text('어린이 승차', 'Child') }, { label: text('취소', 'Cancel') }
    ]);
    if (ticket < 0 || ticket > 2) { save(); return setTimeout(() => open(station), 0); }
    const seat = await card(text('좌석 대조', 'Seat match'), text('승객의 좌석표와 객차 좌석을 대조하세요.', 'Match the ticket with the carriage seat.'), [
      { label: '2A' }, { label: '5C' }, { label: '7D' }, { label: text('취소', 'Cancel') }
    ]);
    if (seat < 0 || seat > 2) { save(); return setTimeout(() => open(station), 0); }
    state = reduce(state, ACTIONS.CHECK_TICKET, { ticket: ['general', 'transfer', 'child'][ticket], seat: ['2A', '5C', '7D'][seat] });
  }
  if (action === 'guide') {
    const result = await card(text('오승객 안내', 'Passenger guidance'), text('환승 승객인지 목적지 승객인지 판단하세요.', 'Decide whether the passenger needs a transfer platform.'), [
      { label: text('환승 승강장', 'Transfer platform') }, { label: text('현재 객차', 'Stay in this car') }, { label: text('취소', 'Cancel') }
    ]);
    if (result < 2) state = reduce(state, ACTIONS.GUIDE, { destination: result === 0 ? 'transfer' : 'board' });
  }
  if (action === 'delay') {
    const result = await card(text('지연 보고', 'Delay report'), text('운행일지에 지연 시간을 기록하세요.', 'Record the delay in the running log.'), [
      { label: text('지연 없음', 'No delay') }, { label: text('5분 지연', '5 minutes') }, { label: text('20분 지연', '20 minutes') }, { label: text('취소', 'Cancel') }
    ]);
    if (result < 3) state = reduce(state, ACTIONS.REPORT_DELAY, { minutes: [0, 5, 20][result] });
  }
  if (action === 'handover') {
    const result = await card(text('다음 승무원 인계', 'Handover to next crew'), text('지연·열차·승객 상황을 메모에 포함하세요.', 'Include delay, train and passenger status.'), [
      { label: text('지연 8분, 승객 좌석 확인 완료', '8-minute delay, passenger seats checked') },
      { label: text('승객 상황만 전달', 'Passenger situation only') },
      { label: text('취소', 'Cancel') }
    ]);
    if (result < 2) state = reduce(state, ACTIONS.HANDOVER, { note: result === 0 ? '지연 8분, 열차 변경과 승객 좌석 확인 완료' : '승객 상황만 전달' });
  }
  if (action === 'finish') {
    const rewardEligible = canReward(state, state.shiftId);
    state = reduce(state, ACTIONS.FINISH);
    if (rewardEligible) {
      const quests = await G()?.ensureQuests?.().catch(() => null);
      quests?.addXp?.(evaluation(state).grade === '우수' ? 30 : 15);
    }
  }
  save();
  if (state.phase !== 'off-duty' || action === 'sign' || action === 'accept') setTimeout(() => open(station), 0);
}
export function start() {
  const game = G();
  if (!game?.interact?.register || mounted) return mounted;
  const origin = game.manifest?.origin;
  if (!origin) return false;
  const desks = STATIONS.map(station => ({ station, px: (station.lon - origin.lon) * origin.kx, pz: (origin.lat - station.lat) * origin.kz }));
  mounted = true;
  game.interact.register({ near(x, z, out) {
    for (const { station, px, pz } of desks) {
      const distance = Math.hypot(x - px, z - pz);
      if (distance < 52) out.push({ kind: 'railway-crew-duty-v3', placeId: `railway-v3-${station.id}`, x: px, z: pz, r: 52, d: distance, icon: '🚆',
        label: text('승무 교대실', 'Crew change room'), run: () => open(station) });
    }
  }});
  game.railwayCrewDutyV3 = { get state() { return state; }, stationAt, evaluation, reset() { state = freshState(); save(); } };
  return true;
}