import {empty, request, requestBatch, schedule, scheduleBatch, depart, display, extend, extendBundle, reviseTransport, reviseTransportBundle, cancel, returnLoan, visit, restore, summary, resumeLoanId} from './loan-relay-core.js';

const DAY = 86400000;
const number = value => Number.isFinite(Number(value)) ? Number(value) : null;

export function mount(ui) {
  const {root, en, t, el, button, signal, items = [], host, sites = [], region = 'museum'} = ui;
  if (signal?.aborted) return;
  const title = items[0] || t('지방 소장품', 'Regional collection');
  const destination = sites.find(site => site.id !== host?.id) || sites[0];
  const key = `seoulworld-rpg.exhibit-loans.v1.${region}`;
  const storage = (() => { try { return globalThis.localStorage; } catch { return null; } })();
  const load = () => {
    try { return restore(storage?.getItem(key), region) || empty(region); } catch { return empty(region); }
  };
  let state = load();
  let now = Date.now();
  let activeId = resumeLoanId(state);
  let message = '';
  const save = () => { try { storage?.setItem(key, JSON.stringify(state)); } catch {} };
  const text = (ko, english) => en ? english : ko;
  const write = (parent, value, role) => {
    const node = el('p', parent, value, 'ex-note');
    if (role) node.setAttribute('role', role);
    return node;
  };
  const when = days => now + days * DAY;
  const current = () => activeId && state.loans.find(loan => loan.id === activeId);
  const bundleFor = loan => state.bundles?.find(bundle => bundle.loanIds.includes(loan?.id)) || null;
  const apply = (next, okMessage) => {
    if (!next) { message = text('요청한 순서를 수행할 수 없어요.', 'That action is not valid for this loan.'); render(); return; }
    state = next;
    if (okMessage) message = okMessage;
    save();
    render();
  };
  const field = (parent, label, value, type = 'text') => {
    const wrap = el('label', parent, '', 'ex-stack');
    el('span', wrap, label);
    const input = el('input', wrap);
    input.type = type;
    input.value = value;
    input.min = '0';
    input.inputMode = type === 'number' ? 'numeric' : undefined;
    return input;
  };
  const action = (parent, label, fn, primary = false) => {
    const control = button(parent, label, () => { if (!signal?.aborted) fn(); });
    if (primary) control.classList.add('ex-primary');
    return control;
  };
  function render() {
    root.replaceChildren();
    const loan = current();
    el('h3', root, text('소장품 대여·반납 창구', 'Collection loan desk'));
    write(root, text('대여 신청부터 운송, 전시 기한 연장, 반납과 다음 지역 관람 기록까지 한 여정으로 연결합니다.',
      'Connect a loan request, transport, extension, return and the next regional viewing in one relay.'));
    const info = el('div', root, '', 'ex-stack');
    const overview = summary(state);
    write(info, text(`권역 ${state.region} / 진행 ${overview.active}건 / 관람 기록 ${overview.visits}건`,
      `Region ${state.region} / active loans ${overview.active} / viewing records ${overview.visits}`));
    if (message) write(info, message, 'status');
    if (!loan) {
      const form = el('div', root, '', 'ex-stack');
      const origin = field(form, text('출발 박물관', 'Origin museum'), host?.name || 'Regional museum');
      const destinationInput = field(form, text('다음 지역 박물관', 'Next regional museum'), destination?.name || 'Next museum');
      const due = field(form, text('기본 대여 기한(일)', 'Initial loan days'), '14', 'number');
      action(form, text('대여 신청', 'Request loan'), () => {
        const days = number(due.value);
        const input = {id: `loan-${Date.now()}`, title, owner: origin.value, origin: origin.value,
          destination: destinationInput.value, requestedAt: now, dueAt: when(Math.max(1, Math.min(60, days || 14)))};
        const next = request(state, input);
        if (next) activeId = input.id;
        apply(next, text('대여 신청이 접수됐어요.', 'Loan request submitted.'));
      }, true);
      action(form, text('두 점 묶음 대여', 'Request two-piece bundle'), () => {
        const days = Math.max(1, Math.min(60, number(due.value) || 14));
        const stamp = Date.now();
        const inputs = [
          {id: `loan-${stamp}-a`, title, owner: origin.value, origin: origin.value, destination: destinationInput.value, requestedAt: now, dueAt: when(days)},
          {id: `loan-${stamp}-b`, title: items[1] || title, owner: origin.value, origin: origin.value, destination: destinationInput.value, requestedAt: now, dueAt: when(days)},
        ];
        const next = requestBatch(state, inputs);
        if (next) activeId = inputs[0].id;
        apply(next, text('두 소장품을 한 운송 묶음으로 신청했어요.', 'Two collections were requested as one transport bundle.'));
      });
    } else {
      const heading = el('div', root, '', 'ex-cover');
      el('strong', heading, title);
      el('span', heading, `${loan.origin} → ${loan.destination} / ${loan.state}`);
      const controls = el('div', root, '', 'ex-stack');
      const bundle = bundleFor(loan);
      if (bundle) {
        const states = bundle.loanIds.map(id => state.loans.find(row => row.id === id));
        const remaining = states.filter(row => !['returned', 'cancelled'].includes(row.state)).length;
        write(controls, text(`묶음 운송 ${states.length}점 / 아직 진행 ${remaining}점`,
          `Transport bundle ${states.length} items / ${remaining} still active`));
        const peers = el('div', controls, '', 'ex-row');
        for (const peer of states) if (peer.id !== loan.id) {
          action(peers, text(`묶음 작품 전환: ${peer.title} (${peer.state})`,
            `Switch bundle item: ${peer.title} (${peer.state})`), () => { activeId = peer.id; render(); });
        }
      }
      if (!['returned', 'cancelled'].includes(loan.state)) {
        action(controls, text('시간 하루 진행', 'Advance one day'), () => {
          now += DAY;
          message = text('게임 시간을 하루 진행했어요.', 'Advanced the game clock by one day.');
          render();
        });
        write(controls, text(`현재 게임 시각 ${new Date(now).toLocaleDateString('ko-KR')}`,
          `Game date ${new Date(now).toLocaleDateString('en-US')}`));
      }
      if (loan.state === 'requested') {
        const departure = field(controls, text('출발까지 기다릴 일수', 'Days until departure'), '1', 'number');
        const arrival = field(controls, text('운송 소요일', 'Transit days'), '1', 'number');
        const slot = field(controls, text('운송 차량', 'Transport slot'), 'regional-van-1');
        action(controls, text('운송 일정 확정', 'Schedule transport'), () => apply(schedule(state, loan.id, when(Math.max(0, number(departure.value) || 0)),
          when(Math.max(0, (number(departure.value) || 0) + (number(arrival.value) || 0))), slot.value),
          text('운송 일정이 저장됐어요.', 'Transport schedule saved.')), true);
        const peers = state.loans.filter(row => row.id !== loan.id && row.state === 'requested' &&
          row.origin === loan.origin && row.destination === loan.destination && row.dueAt === loan.dueAt);
        if (peers.length) action(controls, text(`묶음 운송 확정 (${peers.length + 1}점)`, `Schedule bundle (${peers.length + 1} items)`), () => {
          const ids = [loan.id, ...peers.map(row => row.id)];
          const start = Math.max(0, number(departure.value) || 0);
          const end = start + Math.max(0, number(arrival.value) || 0);
          apply(scheduleBatch(state, ids, when(start), when(end), slot.value),
            text('묶음 운송 일정을 저장했어요.', 'Bundle transport schedule saved.'));
        });
        action(controls, text('신청 취소', 'Cancel request'), () => apply(cancel(state, loan.id, now, 'player'),
          text('대여 신청을 취소했어요.', 'Loan request cancelled.')));
      } else if (loan.state === 'scheduled') {
        const delayDays = field(controls, text('지연 일수', 'Delay days'), '1', 'number');
        const rerouteDestination = field(controls, text('대체 동선 목적지', 'Reroute destination'), loan.destination);
        action(controls, text('운송 지연·동선 변경', 'Delay and reroute'), () => {
          const days = Math.max(1, Math.min(30, number(delayDays.value) || 1));
          const next = bundleFor(loan)
            ? reviseTransportBundle(state, bundleFor(loan).id, now, days, rerouteDestination.value)
            : reviseTransport(state, loan.id, now, days, 'reroute', {destination: rerouteDestination.value});
          apply(next, text('운송 지연을 반영하고 다음 동선으로 변경했어요.', 'Transport delay recorded and route changed.'));
        });
        const replacement = field(controls, text('대체 소장품명', 'Replacement collection'), loan.title);
        action(controls, text('운송 지연·대체품 선택', 'Delay and choose substitute'), () => {
          const days = Math.max(1, Math.min(30, number(delayDays.value) || 1));
          apply(reviseTransport(state, loan.id, now, days, 'replacement', {replacementTitle: replacement.value}),
            text('운송 지연으로 대체 소장품을 선택했어요.', 'A substitute collection was selected after the transport delay.'));
        });
        action(controls, text('출발 처리', 'Depart'), () => apply(depart(state, loan.id, now),
          text('운송이 출발했어요.', 'The transport has departed.')), true);
        action(controls, text('일정 취소', 'Cancel schedule'), () => apply(cancel(state, loan.id, now, 'schedule-change'),
          text('운송 일정을 취소했어요.', 'Transport schedule cancelled.')));
      } else if (loan.state === 'inTransit') {
        action(controls, text('전시장 도착·배치', 'Arrive and display'), () => apply(display(state, loan.id, now, 'regional-gallery-a'),
          text('소장품을 전시대에 배치했어요.', 'The collection is now on display.')), true);
      } else if (['displayed', 'extended'].includes(loan.state)) {
        const days = field(controls, text('연장 일수(최대 14일)', 'Extension days (max 14)'), '3', 'number');
        const reason = field(controls, text('연장 사유', 'Extension reason'), text('지역 학교 연계 관람', 'Regional school programme'));
        action(controls, bundle ? text('묶음 기한 연장', 'Extend bundle deadline') : text('기한 연장', 'Extend due date'), () => apply(bundle ? extendBundle(state, bundle.id, now, Math.max(1, Math.min(14, number(days.value) || 1)), reason.value) : extend(state, loan.id, now, Math.max(1, Math.min(14, number(days.value) || 1)), reason.value),
          text('반납 기한을 연장했어요.', 'The return deadline was extended.')));
        action(controls, bundle ? text('부분 반납 (묶음 유지)', 'Partial return (keep bundle)') : text('소장품 반납', 'Return collection'), () => apply(returnLoan(state, loan.id, now, 'intact'),
          text('소장품을 반납하고 운송 자원을 해제했어요.', 'The collection was returned and transport resources released.')), true);
        const viewer = field(controls, text('다음 지역 관람객', 'Next-region viewer'), 'school-group-1');
        action(controls, text('관람 기록 남기기', 'Record next viewing'), () => apply(visit(state, loan.id, viewer.value, now, `${loan.id}:${viewer.value}`),
          text('다음 지역 관람 기록을 연결했어요.', 'The next regional viewing was recorded.')));
      } else if (loan.state === 'returned') {
        write(controls, text('반납 완료. 이 기록은 다음 지역 관람 도록에 남아요.', 'Returned. This record remains in the next-region viewing catalogue.'));
        const viewer = field(controls, text('다음 지역 관람객', 'Next-region viewer'), 'school-group-2');
        action(controls, text('관람 기록 추가', 'Add viewing record'), () => apply(visit(state, loan.id, viewer.value, now, `${loan.id}:${viewer.value}`),
          text('관람 기록을 추가했어요.', 'Viewing record added.')));
      } else {
        write(controls, text('이 신청은 종료됐어요. 새 소장품을 신청할 수 있어요.', 'This request is closed. You can request another collection.'));
        activeId = null;
      }
      const events = el('details', root);
      el('summary', events, text('운송·전시 일지', 'Transport and display log'));
      for (const row of loan.events) write(events, `${row.type} / ${new Date(row.at).toISOString()}${row.reason ? ` / ${row.reason}` : ''}`);
    }
    if (state.loans.length > 1) {
      const list = el('details', root);
      el('summary', list, text('이전 대여 기록', 'Previous loan records'));
      for (const row of state.loans) action(list, `${row.title} / ${row.state}`, () => { activeId = row.id; render(); });
    }
  }
  render();
}
