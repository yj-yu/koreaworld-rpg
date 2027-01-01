import { weddingList } from './wedding-list.js';
import { weddingBook } from './wedding-book.js';
import { envelopes, budget, vehicles, guestTrip, departure, ceremony } from './wedding-travel.js';
import { aisle, front, arrange } from './wedding-seats.js';
import { formatClock } from './city-calendar.js';
import { drawMeetings } from './atlas.js';

let session;
let source;
let replacing = false;

async function prepare(ui, connected) {
  const { main, tr, add, signal } = ui;
  if (!source) {
    const note = add(main, 'p', tr('하객 명단 확인 중', 'Reading the guest list'));
    source = await Promise.all(['seoul-citizens', 'routines'].map(async name => {
      const response = await fetch(new URL('../../data/npc/' + name + '.json', import.meta.url), { signal });
      if (!response.ok) throw Error('Missing cast');
      return response.json();
    }));
    note.remove();
  }
  signal.throwIfAborted();
  const live = globalThis.__game?.npc?.citizens;
  const list = weddingList(source[0].citizens, source[1].rel, Array.isArray(live) ? live : [],
    globalThis.__god?.s?.b ?? {}, connected());
  if (!list) throw Error('No host');
  session = { list, book: weddingBook(list), selected: null, fastest: false, tip: false };
}

function guestName(tr, g) {
  const kin = { mo: 'Mother', fa: 'Father', ch: 'Child', sb: 'Sibling', gc: 'Grandchild', rl: 'Relative' };
  const role = g.family ? tr('가족', kin[g.role] ?? 'Relative') :
    g.via ? tr('다시 이은 인연', 'Reconnected') :
    g.role === 'c' ? tr('동료', 'Colleague') : g.role.startsWith('n') ? tr('이웃', 'Neighbour') : tr('친구', 'Friend');
  return (g.index + 1) + '. ' + tr(g.name + ' / ', '') + role;
}

export async function weddingPanel(ui, connected) {
  if (!session) await prepare(ui, connected);
  if (ui.signal.aborted) return;
  const { main, add, action, tr } = ui;
  const { list, book } = session;
  const view = book.view();
  const guest = id => guestName(tr, list.guests[id]);
  const won = n => (n * 1000).toLocaleString('en-US') + tr('원', ' won');
  const title = list.partner ? tr('다시 쓰는 서약', 'Renewing vows') : tr('결혼식 초대', 'Wedding invitation');
  const card = add(main, 'article');
  card.style.cssText = 'background:#fff3dd;color:#4f3823;border:2px solid #bd9866;padding:16px';
  add(card, 'strong', title + ' / ' + tr(list.host + ', ' + list.district, 'Seoul'));
  add(card, 'p', list.practice ? tr('연습 초대장입니다. 같은 성인 시민의 소원을 다른 날 두 번 이상 들어주면 새 초대장을 확인할 수 있습니다.',
    'Practice invitation. Help the same adult citizen on two different days to receive a personal invitation.') :
    tr('소원을 들어준 날 ', 'Days you helped ') + list.visits);
  add(card, 'div', formatClock(ceremony) + tr(' 예식 / 하객 ', ' ceremony / Guests ') + list.guests.length +
    tr('명, 남은 예산 ', ', balance ') + won(view.balance));
  const bar = add(main, 'nav');
  function tidy() {
    session.selected = null;
    session.tip = false;
    replacing = false;
  }
  function apply(key, value) {
    return () => { book.change(key, value); tidy(); };
  }
  action(bar, 'wedUndo', tr('이전 선택', 'Undo'), () => { book.seek(view.cursor - 1); tidy(); }, !view.cursor);
  action(bar, 'wedRedo', tr('다시 진행', 'Redo'), () => { book.seek(view.cursor + 1); tidy(); }, !view.redo);
  action(bar, 'wedRefresh', tr('새 초대장 확인', 'Refresh invitation'), () => { replacing = !replacing; });
  if (replacing) {
    add(main, 'p', tr('이번 예식 기록을 지우고 현재 인연으로 다시 준비할까요?', 'Discard this run and use your current connections?'));
    action(main, 'wedReplace', tr('새로 시작', 'Start over'), () => { tidy(); session = null; });
    action(main, 'wedKeep', tr('그대로 두기', 'Keep this run'), () => { replacing = false; });
    return;
  }
  const names = add(main, 'details');
  names.open = view.stage === 'gift';
  add(names, 'summary', tr('하객과 인연', 'Guests and connections'));
  for (const g of list.guests) {
    const flags = [];
    if (g.estimated) flags.push(tr('가구 정보로 추정', 'Estimated household member'));
    if (g.elderly) flags.push(tr('통로석 선호', 'Prefers aisle'));
    if (g.met) flags.push(tr('나와 인연 있음', 'Met before'));
    if (g.friends.length) flags.push(tr('지인 번호 ', 'Knows ') + g.friends.map(id => id + 1).join(', '));
    add(names, 'p', [guest(g.index), ...flags].join(' / '));
  }
  if (list.empty) add(names, 'small', tr('아직 만나지 못해 비워 둔 자리 ', 'Empty seats for missed connections ') + list.empty);
  add(main, 'small', tr('가상의 예식입니다. 실제 지갑과 시민 정보는 바뀌지 않으며 이 탭에만 기록됩니다.',
    'A fictional ceremony kept in this tab. Wallets and citizen records stay unchanged.'));
  const ctx = { ...ui, list, book, view, guest, won, apply };
  if (['seat', 'toast', 'album'].includes(view.stage)) hallPreview(ctx);
  if (view.stage === 'gift') {
    add(main, 'strong', tr('1. 축의금 봉투', '1. Prepare the gift'));
    add(main, 'p', tr('축의금과 하객 교통비를 합쳐 ', 'The gift and all guest travel share ') + won(budget) +
      tr(' 안에서 준비하세요. 버스는 무료입니다.', '. The bus is free.'));
    const money = add(main, 'nav');
    for (const amount of envelopes) action(money, 'wedGift' + amount, won(amount), apply('give', amount));
  } else if (view.stage === 'ride') transport(ctx);
  else if (view.stage === 'seat') seating(ctx);
  else celebrate(ctx);
}

function hallPreview(ui) {
  const { main, tr, add, signal } = ui;
  const host = add(main, 'article');
  const button = add(host, 'button', tr('예식장 둘러보기', 'Visit the reception hall'));
  button.type = 'button';
  button.dataset.key = 'wedHall';
  button.setAttribute('aria-expanded', 'false');
  const panel = add(host, 'div');
  let controller;
  signal.addEventListener('abort', () => controller?.abort(), { once: true });
  button.onclick = async () => {
    const opening = !controller;
    controller?.abort();
    controller = null;
    panel.replaceChildren();
    button.setAttribute('aria-expanded', String(opening));
    if (!opening) return;
    controller = new AbortController();
    const current = controller.signal;
    const notice = add(panel, 'small', tr('예식장 준비 중', 'Preparing the hall'));
    notice.setAttribute('role', 'status');
    try {
      const { mountHall } = await import('./wedding-hall.js');
      if (current.aborted) return;
      notice.remove();
      mountHall({ ...ui, signal: current }, panel);
    } catch {
      if (current.aborted) return;
      controller.abort();
      controller = null;
      button.setAttribute('aria-expanded', 'false');
      panel.replaceChildren();
      add(panel, 'small', tr('예식장을 열지 못했습니다. 다시 시도하세요.', 'Could not open the hall. Please retry.'));
    }
  };
}

function transport({ main, add, tr, action, list, book, guest, view, won, apply, signal }) {
  const { rides, trip } = view;
  const mode = { van: tr('순환차', 'Shuttle'), taxi: tr('택시', 'Cab'), bus: tr('버스', 'Bus'), return: tr('식장 복귀', 'Return') };
  add(main, 'strong', tr('2. 늦은 하객 마중', '2. Pick up late guests'));
  add(main, 'p', formatClock(departure) + tr(' 출발. 순환차는 선택 순서대로 돌고, 택시와 버스는 각자 출발합니다. 이동 시간과 요금은 놀이용입니다.',
    ' departure. The shuttle follows pickup order. Cabs and buses travel separately. Times and fares are game estimates.'));
  const summary = add(main, 'article');
  summary.setAttribute('role', 'status');
  add(summary, 'strong', tr('교통비 ', 'Travel ') + won(trip.fare) + tr(' / 지각 ', ' / Late ') + trip.late.length);
  const points = [list.venue];
  for (const leg of trip.legs) {
    const label = mode[leg.vehicle] + ' / ' + formatClock(leg.end);
    if (leg.id == null) { add(summary, 'div', label); continue; }
    if (leg.vehicle === 'van') points.push(list.guests[leg.id].place);
    const row = add(summary, 'section');
    add(row, 'div', guest(leg.id) + ' / ' + label + tr(' / 도착 ', ' / Arrival ') +
      formatClock(trip.arrivals.get(leg.id)), trip.late.includes(leg.id) ? 'warn' : '');
    action(row, 'wedCancel' + leg.id, tr('배차 취소', 'Remove'), apply('cancel', leg.id),
      guestTrip(list, rides.filter(([id]) => id !== leg.id)).fare + view.gift > budget);
  }
  if (points.length > 1) drawMeetings(summary, [...points, list.venue], tr, signal, null);
  const tools = add(main, 'nav');
  action(tools, 'wedGoal', session.fastest ? tr('빠른 도착 우선', 'Fastest first') : tr('교통비 절약 우선', 'Cheapest first'),
    () => { session.fastest = !session.fastest; });
  action(tools, 'wedHint', tr('배차 힌트', 'Pickup hint'), () => { session.tip = !session.tip; });
  if (session.tip) {
    const tip = book.suggest(session.fastest);
    if (tip?.move) {
      const [id, vehicle] = tip.move;
      add(main, 'p', tr('되돌릴 배차 ', 'Undo pickups ') + tip.rewind + ' / ' + guest(id) + ' / ' + mode[vehicle] +
        tr(' / 예상 총액 ', ' / Projected travel ') + won(tip.result.fare));
      action(main, 'wedFollow', tr('추천 한 수 적용', 'Apply one step'), () => { book.follow(session.fastest); session.tip = false; });
    } else add(main, 'p', tr('현재 배차가 목표에 맞습니다.', 'This plan meets the objective.'));
  }
  for (const id of trip.remaining) {
    const row = add(main, 'article');
    add(row, 'strong', guest(id) + tr(' / ' + list.guests[id].district, ''));
    const controls = add(row, 'nav');
    for (const v of vehicles) {
      const preview = guestTrip(list, [...rides, [id, v]]);
      action(controls, 'wedRide' + id + v, mode[v] + ' / ' + formatClock(preview.arrivals.get(id)) +
        tr(' / 총 ', ' / Total ') + won(preview.fare), apply('book', [id, v]), preview.fare + view.gift > budget);
    }
  }
  action(main, 'wedDispatch', tr('배차 확정하고 자리 정하기', 'Confirm and seat guests'), apply('dispatch'), !!trip.remaining.length);
}

function seating({ main, add, tr, action, list, guest, view, apply }) {
  const { seats, locks, trip, seating: points } = view;
  const best = arrange(list.guests, trip.attending, seats.map((v, i) => locks.includes(i) ? v : null));
  add(main, 'strong', tr('3. 하객 자리 배치', '3. Seat the guests'));
  add(main, 'p', tr('두 테이블의 인원 차이는 한 명까지입니다. 가족 앞자리 2점, 어르신 통로석 3점, 지인 옆자리 2점, 아는 하객과 새로운 비가족 손님이 같은 테이블이면 아는 하객당 1점입니다.',
    'Balance tables to within one guest. Family in front earns 2, an elder on the aisle 3, adjacent friends 2, and each familiar guest sharing a table with a new non-relative 1.'));
  add(main, 'div', tr('편안함 ', 'Comfort ') + points.points + ' / ' + (best?.points ?? tr('고정 해제 필요', 'Unlock seats')));
  const picker = add(main, 'nav');
  for (const id of trip.attending) {
    action(picker, 'wedGuest' + id, (seats.includes(id) ? '✓ ' : '') + guest(id),
      () => { session.selected = id; }, locks.includes(seats.indexOf(id)))
      .setAttribute('aria-pressed', String(id === session.selected));
  }
  for (const table of [0, 1]) {
    const block = add(main, 'article');
    add(block, 'strong', (table ? 'B' : 'A') + tr(' 테이블', ' table'));
    const layout = add(block, 'div');
    layout.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px';
    for (const k of [0, 1, 3, 2]) {
      const i = table * 4 + k;
      const slot = add(layout, 'div');
      const id = seats[i];
      add(slot, 'small', (i + 1) + (front(i) ? tr(' 앞', ' Front') : tr(' 뒤', ' Back')) +
        (aisle(i) ? tr(' 통로', ' Aisle') : tr(' 안쪽', ' Inside')));
      action(slot, 'wedSeat' + i, id == null ? tr('빈자리', 'Vacant') : guest(id),
        apply('place', [session.selected, i]), session.selected == null || locks.includes(i) || session.selected === id);
      if (id != null) action(slot, 'wedLock' + i, locks.includes(i) ? tr('풀기', 'Unlock') : tr('고정', 'Lock'), apply('pin', i));
    }
  }
  const tools = add(main, 'nav');
  action(tools, 'wedArrange', tr('고정석을 유지하고 추천 배치', 'Arrange around locks'), apply('arrange'), !best);
  action(tools, 'wedCeremony', tr('예식 시작', 'Begin ceremony'), apply('ceremony'), !view.ready);
}

function celebrate({ main, add, tr, action, list, guest, view, won, apply }) {
  const messages = {
    thanks: tr('손을 내밀어 준 날들을 기억할게요.', 'I remember the days you reached out.'),
    memory: tr('오늘 이 자리의 얼굴들을 오래 기억해요.', 'Let’s remember the faces around us today.'),
    promise: tr('다음에는 제가 먼저 안부를 물을게요.', 'Next time I’ll be the first to call.'),
  };
  if (view.stage === 'toast') {
    add(main, 'strong', tr('축하의 한마디를 고르세요.', 'Choose your toast.'));
    for (const [key, text] of Object.entries(messages)) action(main, 'wedToast' + key, text, apply('toast', key));
    return;
  }
  const album = add(main, 'article');
  add(album, 'strong', tr('오늘의 방명록', 'Today’s guest book'), 'ok').dataset.key = 'wedAlbum';
  add(album, 'p', messages[view.toast]);
  add(album, 'p', tr('축의금 ', 'Gift ') + won(view.gift) + tr(' / 교통비 ', ' / Travel ') + won(view.trip.fare));
  for (const [i, id] of view.seats.entries()) add(album, 'div', (i + 1) + '. ' +
    (id == null ? tr('빈자리', 'Vacant') : guest(id)));
  for (const id of view.trip.late) add(album, 'small', guest(id) + tr(' 님이 예식 후에 도착했습니다.', ' arrived after the ceremony.'));
  add(album, 'p', tr('서로 옆에 앉은 지인 ', 'Neighbouring friends ') + view.seating.friends +
    tr('쌍 / 편안함 ', ' pairs / Comfort ') + view.seating.points);
}
