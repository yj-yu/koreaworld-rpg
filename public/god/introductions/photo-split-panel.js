import { splitCase, narrow, pairSession, printEnvelope, readEnvelope } from './photo-split.js';
import { contactLine, contactPrint } from './photo-strip.js';
import { drift } from './photo-clock.js';

const sessions = new Map();
let current;
let area = 0, length = 3, edition = 0;
let input = '', pending, bad = false;

function reset() {
  pending = null;
  bad = false;
  input = '';
}

function slot(film) {
  if (!sessions.has(film.key)) sessions.set(film.key, {
    film, session: pairSession(film), side: 0, screen: 'cover', index: 0,
  });
  return sessions.get(film.key);
}

function textField(ui, root, key, title, code) {
  const { add } = ui;
  add(root, 'p', title);
  const field = add(root, 'textarea');
  field.rows = 2;
  field.style.width = '100%';
  field.dataset.key = key;
  field.maxLength = 220;
  field.spellcheck = false;
  field.setAttribute('aria-label', title);
  if (code) {
    field.readOnly = true;
    field.value = code;
    field.onfocus = () => field.select();
  } else {
    field.value = input;
    field.placeholder = 'DARK1/';
    field.oninput = () => { input = field.value; };
  }
}

function exchange(ui, graph, districts, district) {
  const { main, tr, add, action } = ui;
  const exchange = add(main, 'details');
  exchange.open = !!pending || bad;
  exchange.dataset.key = 'darkExchange';
  add(exchange, 'summary', tr('다른 기기에서 온 봉투', 'Envelope from another device'));
  textField(ui, exchange, 'darkInput', tr('봉투 코드 붙여넣기', 'Paste envelope code'));
  action(exchange, 'darkRead', tr('봉투 확인', 'Check envelope'), () => {
    pending = readEnvelope(graph, input.trim());
    bad = !pending;
    if (pending) pending.code = input.trim();
  });
  if (bad) add(exchange, 'p', tr('봉투나 시민 일정이 맞지 않습니다.',
    'Invalid envelope or different schedule.'), 'warn').setAttribute('role', 'alert');
  if (!pending) return;
  const existing = sessions.get(pending.film.key)?.session.view();
  const side = pending.side;
  add(exchange, 'p', district(districts[pending.area]) + ' / ' + pending.length +
    tr('명 / 필름 ', ' visits / Roll ') + (pending.edition + 1) + ' / ' + 'AB'[side] +
    tr(' 봉투, 단서 ', ' envelope, clues ') + pending.ids.length);
  if (existing?.solved) add(exchange, 'p', tr('이미 복원한 필름입니다.', 'Already restored.'));
  else if (existing?.picks[side].length) add(exchange, 'p', tr('같은 쪽의 기존 단서를 교체합니다.',
    'This will replace the previous clues on that side.'), 'warn');
  action(exchange, 'darkAccept', existing?.solved ? tr('결과 보기', 'See result') :
    tr('받고 반대쪽 맡기', 'Accept and play the other side'), () => {
    if (pending.code !== input.trim()) {
      pending = null;
      bad = true;
      return;
    }
    const item = slot(pending.film);
    if (!existing?.solved && !item.session.receive(pending)) return;
    ({ area, length, edition } = pending);
    item.side = 1 - side;
    item.screen = existing?.solved ? 'joint' : 'cover';
    item.index = 0;
    reset();
  });
  action(exchange, 'darkCancel', tr('취소', 'Cancel'), reset);
}

export function splitPanel(ui, graph, district, describe, terms) {
  const { main, add, tr, select, action } = ui;
  const { label, value } = terms;
  const districts = [...new Set(graph.people.map(p => p.district))];
  add(main, 'p', tr('두 사진사가 봉투를 하나씩 맡으세요. 혼자서는 경로가 확정되지 않습니다. 단서를 적게 써서 함께 시차를 알아내세요.',
    'Take one envelope each. Neither can identify the route alone. Find the clock offset together with as little film as possible.'));
  const nav = add(main, 'nav');
  select(nav, 'darkArea', tr('출발 지역', 'District'), districts.map(district), area, n => { area = n; reset(); });
  select(nav, 'darkLength', tr('약속 수', 'Meetings'), [3, 4, 5].map(n => n + tr('명', ' visits')),
    length - 3, n => { length = n + 3; reset(); });
  select(nav, 'darkEdition', tr('필름', 'Roll'), [1, 2, 3].map(n => tr('필름 ', 'Roll ') + n),
    edition, n => { edition = n; reset(); });
  exchange(ui, graph, districts, district);
  const key = [area, length, edition].join('/');
  if (current?.key !== key) current = { key, film: splitCase(graph, area, length, edition) };
  const { film } = current;
  if (!film) return add(main, 'p', tr('다른 필름을 골라 주세요.', 'Choose another roll.'));
  const item = slot(film);
  const { session, side, screen } = item;
  const { puzzle, sides, minimum } = film;
  const { printed, frame, cards, rows, answer } = puzzle;
  const state = session.view();
  const { picks, total, remaining, unique, solved } = state;
  const name = i => label(cards[i]) + ' / ' + value(cards[i].field, cards[i].values[answer]);
  const switchView = (mode, n) => () => {
    item.screen = mode;
    item.side = n;
    item.index = 0;
  };
  const bar = add(main, 'nav');
  for (const n of [0,1]) {
    action(bar, 'darkSide' + n, 'AB'[n] + tr(' 봉투 ', ' envelope ') + picks[n].length,
      switchView('cover', n), solved).setAttribute('aria-pressed', String(side === n && screen !== 'joint'));
  }
  action(bar, 'darkJoint', tr('두 봉투 합치기', 'Combine'), switchView('joint', side),
    picks.some(s => !s.length)).setAttribute('aria-pressed', String(screen === 'joint'));
  if (screen === 'cover') {
    add(main, 'p', tr('기기를 건네거나 각자 같은 지역, 인원수, 필름을 고르세요. 선택한 단서는 봉투 코드로 옮길 수 있습니다.',
      'Pass the device or choose the same district, visits and roll separately. Use codes to send selected clues.'));
    action(main, 'darkReveal', 'AB'[side] + tr(' 봉투 열기', ' / Open envelope'), switchView('pick', side));
    return;
  }
  if (screen === 'pick') {
    const list = picks[side];
    const ids = narrow(film, list);
    const summary = add(main, 'article');
    add(summary, 'strong', 'AB'[side] + tr(' 후보 ', ' routes ') + ids.length +
      tr(' / 비용 ', ' / Cost ') + state.costs[side]).dataset.key = 'darkPartial';
    add(summary, 'small', tr('선택한 단서를 다시 누르면 회수합니다. 숫자는 이 봉투에만 남는 후보 수입니다.',
      'Press again to remove a clue. Counts are for this envelope only.'));
    if (list.length) {
      const code = printEnvelope(film, side, list);
      textField(ui, summary, 'darkOutput', tr('선택한 단서 보내기', 'Send selected clues'), code);
      action(summary, 'darkPass', tr('가리고 건네기', 'Hide and pass'), switchView('cover', 1 - side));
    }
    const group = add(main, 'nav');
    for (const i of sides[side]) {
      const picked = list.includes(i);
      const reduced = narrow(film, picked ? list.filter(n => n !== i) : [...list, i]).length;
      const button = action(group, 'darkCard' + i, name(i) + ' (+' + cards[i].cost + ') / ' +
        (picked ? tr('회수 시 ', 'If removed ') : tr('선택 시 ', 'If sent ')) + reduced,
      () => { session.change(side, i); item.index = 0; });
      button.setAttribute('aria-pressed', String(picked));
    }
    return;
  }
  const result = add(main, 'article');
  add(result, 'strong', tr('공동 후보 ', 'Joint routes ') + remaining.length + tr(' / 총비용 ', ' / Total ') + total)
    .dataset.key = 'darkResult';
  for (const [n, list] of picks.entries()) {
    add(result, 'small', 'AB'[n] + ' / ' + list.map(name).join(', '));
  }
  const route = rows[remaining[item.index]];
  if (!unique) {
    add(result, 'p', tr('경로가 여러 개예요. 한쪽 봉투로 돌아가 새로운 단서를 추가하세요.',
      'Several paths remain. Reopen either envelope to add a clue.'));
    select(result, 'darkRoutes', tr('후보 경로', 'Candidate routes'), remaining.map(n =>
      '#' + (n + 1) + ' / ' + terms.day(rows[n].day)), item.index, i => { item.index = i; });
  }
  add(result, 'p', tr('사진에 찍힌 약속 번호 ', 'Photographed visit ') + (frame + 1));
  contactPrint(ui, result, printed, route, frame).dataset.key = 'darkClocks';
  const details = add(result, 'details');
  add(details, 'summary', tr('약속 시간표', 'Itinerary'));
  contactLine(ui, details, route, frame, describe);
  if (!unique) return;
  if (!solved) {
    add(result, 'p', tr('사진에서 약속 시각을 뺀 값은?', 'Photo time minus meeting time?'));
    const offsets = add(result, 'nav');
    drift.forEach((v, i) => action(offsets, 'darkOffset' + i, (v > 0 ? '+' : '') + v + tr('분', ' min'),
      () => session.confirm(v)));
    if (state.misses) add(result, 'p', tr('다시 계산해 보세요. 시차 실수 ', 'Try again. Offset errors ') + state.misses, 'warn');
    return;
  }
  add(result, 'strong', tr('공동 복원 완료', 'Restored together'), 'ok').dataset.key = 'darkDone';
  add(result, 'p', tr('두 사람 비용 ', 'Team cost ') + total + tr(' / 최소 ', ' / Minimum ') + minimum.cost +
    tr(' / 시차 실수 ', ' / Offset errors ') + state.misses);
  for (const n of [0,1]) {
    const proof = minimum.cards.filter(i => sides[n].includes(i));
    add(result, 'p', 'AB'[n] + tr(' 최소 비용 예시 ', ' optimal selection ') + proof.map(name).join(', '));
    textField(ui, result, 'darkReturn' + n, 'AB'[n] + tr(' 최종 봉투', ' final envelope'),
      printEnvelope(film, n, picks[n]));
  }
}
