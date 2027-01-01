import { liveCopy, rememberFilm, recoveryPanel } from './photo-recovery.js';
import { blockLink } from '../../online/block-room.js';
import { filmSettings, filmTables, liveFilm, resumeOffer } from './photo-link.js';
import { contactLine, contactPrint } from './photo-strip.js';
import { drift } from './photo-clock.js';
import { narrow } from './photo-split.js';

export function livePanel(ui, graph, district, describe, terms) {
  const { add, tr, main, signal } = ui;
  const root = add(main, 'div');
  const districts = [...new Set(graph.people.map(p => p.district))];
  let table, link, timer, previous = '';
  let area = 0, length = 3, edition = 0;
  const selection = index => {
    const settings = filmSettings(index);
    return district(districts[settings.area]) + ' / ' + settings.length +
      tr('명 / 필름 ', ' visits / Roll ') + (settings.edition + 1);
  };
  function button(parent, key, text, run, disabled = false) {
    const b = add(parent, 'button', text);
    b.type = 'button';
    b.disabled = disabled;
    b.dataset.key = key;
    b.onclick = () => { if (!signal.aborted) run(); };
    return b;
  }
  function end() {
    clearInterval(timer);
    rememberFilm(table);
    table?.close();
    table = null;
    previous = '';
  }
  signal.addEventListener('abort', end, { once: true });

  function lobby(message = '') {
    end();
    root.replaceChildren();
    link = blockLink();
    if (message) add(root, 'p', message, 'warn').setAttribute('role', 'status');
    add(root, 'p', tr('같은 함께하기 채널에서 두 명이 실시간으로 단서를 보냅니다. 이 화면을 떠나면 방에서 나갑니다.',
      'Two players exchange clues in the same Together channel. Leaving this screen disconnects you.'));
    button(root, 'liveRefresh', tr('방 새로고침', 'Refresh rooms'), () => lobby());
    recoveryPanel(ui, root, graph, selection, button, link && !link.token ?
      (index, restore) => start({ index, restore, room: Math.floor(Math.random() * 1024) }) : null);
    if (!link) {
      add(root, 'small', tr('먼저 함께하기에 접속하거나 두 사람의 암실에서 봉투를 교환하세요.',
        'Join Together first or exchange codes in Two photographers.'));
      return;
    }
    if (link.token) {
      add(root, 'small', tr('다른 놀이가 연결을 사용 중입니다.', 'Another activity is using the connection.'));
      return;
    }
    const settings = add(root, 'nav');
    function choose(key, title, values, index, run) {
      const field = add(settings, 'select');
      field.dataset.key = key;
      field.setAttribute('aria-label', title);
      values.forEach((v, i) => { add(field, 'option', v).value = i; });
      field.value = index;
      field.onchange = () => run(Number(field.value));
    }
    choose('liveArea', tr('출발 지역', 'District'), districts.map(district), area, n => { area = n; });
    choose('liveLength', tr('약속 수', 'Visits'), [3,4,5].map(n => n + tr('명', ' visits')), length - 3,
      n => { length = n + 3; });
    choose('liveEdition', tr('필름', 'Roll'), [1,2,3].map(n => tr('필름 ', 'Roll ') + n), edition,
      n => { edition = n; });
    button(root, 'liveHost', tr('A로 방 열기', 'Host as A'), () => start({
      room: Math.floor(Math.random() * 1024), index: area * 9 + (length - 3) * 3 + edition,
    }));
    const tables = filmTables(link);
    for (const [i, { frame, id }] of tables.entries()) {
      const row = add(root, 'article');
      add(row, 'p', '#' + frame.room + ' / ' + selection(frame.index));
      if (frame.resume) {
        const offer = resumeOffer(graph, frame);
        if (!offer) {
          add(row, 'p', tr('이전 기록과 호환되지 않습니다.', 'Incompatible saved roll.'));
          continue;
        }
        add(row, 'strong', tr('복구한 방 / 이전 B 단서 ', 'Recovered room / B clues ') + offer.cards.length);
        for (const n of offer.cards) {
          const c = offer.film.puzzle.cards[n];
          add(row, 'small', terms.label(c) + ' / ' + terms.value(c.field, c.values[offer.film.puzzle.answer]));
        }
        button(row, 'liveAccept' + i, tr('단서 확인 후 B로 참가', 'Accept clues and join as B'), () =>
          start({ room: frame.room, index: frame.index, host: id, accept: offer.token }));
        continue;
      }
      button(row, 'liveJoin' + i, tr('B로 참가', 'Join as B'), () =>
        start({ room: frame.room, index: frame.index, host: id }));
    }
    if (!tables.length) add(root, 'small', tr('참가할 방이 없습니다.', 'No open rooms.'));
  }

  function start(settings) {
    if (link !== blockLink()) return lobby(tr('채널이 바뀌었습니다.', 'Channel changed.'));
    table = liveFilm(graph, link, settings);
    if (!table) return lobby(tr('방이 닫혔거나 사건 자료가 다릅니다.', 'Room closed or case version differs.'));
    timer = setInterval(update, 350);
    update();
  }

  function update() {
    if (signal.aborted || !table) return;
    if (link !== blockLink()) return lobby(tr('함께하기 연결이 바뀌었습니다.', 'Together connection changed.'));
    table.poll();
    const state = table.view();
    if (state.closed) return lobby(tr('연결이 종료됐습니다.', 'Connection ended.'));
    if (state.lostSeat) return lobby(tr('다른 친구가 먼저 참가했습니다.', 'Another guest joined first.'));
    const stamp = JSON.stringify(state);
    if (stamp === previous) return;
    previous = stamp;
    const focus = root.contains(document.activeElement) && document.activeElement.dataset.key;
    const expanded = root.querySelector('[data-key="liveRoute"]')?.open;
    const saving = root.querySelector('[data-key="liveBackup"]')?.open;
    root.replaceChildren();
    const { side, room, index, connected, picks, signed, unique, solved, remaining, total } = state;
    const { puzzle, minimum, sides } = table.film;
    const { frame, printed, rows, cards, answer } = puzzle;
    const name = n => terms.label(cards[n]) + ' / ' + terms.value(cards[n].field, cards[n].values[answer]);
    const bar = add(root, 'nav');
    add(bar, 'strong', '#' + room + ' / ' + 'AB'[side] + ' / ' + selection(index));
    button(bar, 'liveLeave', tr('방 나가기', 'Leave room'), () => lobby());
    if (!solved) {
      liveCopy(ui, root, table);
      const backup = root.querySelector('[data-key="liveBackup"]');
      if (backup) backup.open = !!saving;
    }
    if (!connected && !solved) {
      add(root, 'p', tr('상대 연결 대기 중입니다. 친구의 방 목록을 새로고침하세요.',
        'Waiting for a partner. Refresh the room list on the other device.')).dataset.key = 'liveWaiting';
      return;
    }
    const status = add(root, 'p', tr('공동 후보 ', 'Joint routes ') + remaining.length +
      tr(' / 총비용 ', ' / Film spent ') + total);
    status.dataset.key = 'liveStatus';
    status.setAttribute('role', 'status');
    for (const [s, ids] of picks.entries()) {
      add(root, 'small', 'AB'[s] + ' / ' + (ids.map(name).join(', ') || tr('아직 없음', 'None yet')));
    }
    if (!unique) {
      add(root, 'p', tr('보낸 단서는 회수할 수 없습니다. 전송 후 남는 후보 수를 확인하세요.',
        'Sent clues are permanent. Check how many routes will remain.'));
      const nav = add(root, 'nav');
      for (const n of sides[side]) {
        if (picks[side].includes(n)) continue;
        const count = narrow(table.film, [...picks.flat(), n]).length;
        button(nav, 'liveSend' + n, name(n) + ' (+' + cards[n].cost + ') → ' + count,
          () => { table.send(n); update(); }, count === remaining.length);
      }
    } else {
      const row = rows[answer];
      add(root, 'strong', tr('약속 번호 ', 'Visit ') + (frame + 1));
      contactPrint(ui, root, printed, row, frame).dataset.key = 'liveClocks';
      const details = add(root, 'details');
      details.dataset.key = 'liveRoute';
      details.open = !!expanded;
      add(details, 'summary', tr('복원한 일정', 'Recovered route'));
      contactLine(ui, details, row, frame, describe);
      if (solved) {
        add(root, 'strong', tr('두 사람 모두 시차를 맞혔습니다!', 'Both offsets correct!'), 'ok').dataset.key = 'liveSolved';
        add(root, 'p', tr('최소 비용 ', 'Minimum cost ') + minimum.cost);
        for (const n of minimum.cards) add(root, 'small', (sides[0].includes(n) ? 'A' : 'B') + ' / ' + name(n));
      } else if (signed[side]) {
        add(root, 'p', tr('친구의 시차 확인을 기다립니다.', 'Waiting for your partner’s answer.'));
      } else {
        add(root, 'p', tr('각자 사진 시각에서 약속 시각을 빼세요.',
          'Each player subtracts meeting time from photo time.'));
        const offsets = add(root, 'nav');
        drift.forEach((v, n) => button(offsets, 'liveOffset' + n, (v > 0 ? '+' : '') + v + tr('분', ' min'),
          () => { table.confirm(v); update(); }));
        if (state.errors) add(root, 'p', tr('내 시차 실수 ', 'My offset errors ') + state.errors, 'warn');
      }
    }
    if (focus) {
      const next = [...root.querySelectorAll('button')].find(b => b.dataset.key === focus);
      (next || root.querySelector('nav:last-child button:enabled'))?.focus({ preventScroll: true });
    }
  }
  lobby();
}
