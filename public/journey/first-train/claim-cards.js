import { desk, items } from './lost-property.js';
import { check, investigation } from './claims.js';
import { labels } from './copy.js';
import { lines } from './network.js';
import { clock, nights } from './nights.js';

const captions = {
  desk: ['새벽 분실물 센터', 'Dawn lost and found'],
  task: ['승차권과 안내 방송을 보고 물건마다 주인을 찾아주세요. 귀가 시간은 흐르지 않아요.',
    'Match each item to a rider using the tickets and announcements. Your trip clock is paused.'],
  round: ['접수 번호', 'Case'],
  ticket: ['승차권', 'Ticket'],
  stops: ['이동한 정거장 수', 'Stops travelled'],
  announcement: ['안내 방송', 'Announcement'],
  none: ['아직 배정하지 않았어요.', 'Not assigned yet.'],
  select: ['승차권 고르기', 'Choose ticket'],
  move: ['옮기기', 'Reassign'],
  remove: ['배정 취소', 'Unassign'],
  swap: ['서로 바꾸기', 'Swap'],
  switch: ['다른 물건에 배정한 승차권을 고르면 두 물건의 자리가 바뀌어요.',
    'Choosing a ticket already in use swaps the two items.'],
  hint: ['도움말', 'Hint'],
  clear: ['모두 주인을 찾았어요', 'All items returned'],
  checked: ['확인된 단서', 'Clues verified'],
  wrong: ['다시 볼 단서', 'Check these clues'],
  reconsider: ['이 물건의 배정으로는 모든 단서를 만족할 수 없어요.',
    'These assignments cannot satisfy every clue.'],
  only: ['지금 배정과 아래 단서를 함께 보면 가능한 승차권이 하나뿐이에요.',
    'With the current assignments and these clues, only one ticket fits.'],
  hints: ['도움말 사용 횟수', 'Hints used'],
  back: ['접수대로', 'Back to desk'],
  other: ['다음 접수', 'Next case'],
  assigned: ['배정된 물건', 'Assigned item'],
  available: ['비어 있는 승차권', 'Unused ticket'],
  claim: ['이 승차권에 배정', 'Assign to this ticket'],
  list: ['단서와 물건', 'Clues and items']
};

const statements = {
  earlier: ['{a} 손님은 {b} 손님보다 먼저 탔어요.',
    'The rider with {a} boarded before the rider with {b}.'],
  later: ['{a} 손님은 {b} 손님보다 나중에 내렸어요.',
    'The rider with {a} got off after the rider with {b}.'],
  longer: ['{a} 손님은 {b} 손님보다 차에 오래 있었어요.',
    'The rider with {a} spent longer on board than the rider with {b}.'],
  fewer: ['{a} 손님은 {b} 손님보다 적은 정거장을 갔어요.',
    'The rider with {a} travelled fewer stops than the rider with {b}.'],
  aboard: ['{b} 손님이 탄 시각은 {a} 손님이 탄 뒤이고 내리기 전이에요.',
    'The rider with {b} boarded strictly between the boarding and exit times of the rider with {a}.'],
  together: ['{a} 손님과 {b} 손님은 같은 노선을 탔어요.',
    'The riders with {a} and {b} used the same line.'],
  different: ['{a} 손님과 {b} 손님은 내린 곳이 달라요.',
    'The riders with {a} and {b} got off at different stops.'],
  short: ['{a} 손님은 차에 20분 이하로 있었어요.',
    'The rider with {a} was on board for at most 20 minutes.'],
  express: ['{a} 손님은 한 정거장만 갔어요.',
    'The rider with {a} travelled just one stop.'],
  notFrom: ['{a} 손님의 출발지는 {b} 쪽이 아니에요.',
    'The rider with {a} did not board at {b}.'],
  notTo: ['{a} 손님의 도착지는 {b} 쪽이 아니에요.',
    'The rider with {a} did not get off at {b}.']
};

export function openDesk({ id, english, draw, back, storage, cases }) {
  const { w, tr, place, duration } = labels(english);
  const t = key => tr(captions[key]);
  let session, game;
  const label = i => tr(items[game.tray[i]]);
  const ticketName = i => t('ticket') + ' ' + (i + 1);
  const clueName = i => t('announcement') + ' ' + (i + 1);
  const caseName = i => t('round') + ' ' + (i + 1);

  function speech(i) {
    const { kind, left, right, stop } = game.clues[i];
    const other = stop ? place(stop) : right == null ? '' : label(right);
    return tr(statements[kind]).replace('{a}', label(left)).replace('{b}', other);
  }

  function ticketText(ticket) {
    const line = lines.find(row => row.id === ticket.service);
    return [
      tr(line.name),
      place(ticket.from) + ' ' + clock(ticket.leave) + ' → ' + place(ticket.to) + ' ' + clock(ticket.arrive),
      duration(ticket.duration),
      t('stops') + ' ' + ticket.stops
    ].join(' / ');
  }

  function show(round) {
    const key = id + '/' + round;
    if (!cases.has(key)) cases.set(key, investigation(desk(id, round), storage));
    session = cases.get(key);
    game = session.game;
    tray();
  }

  function overview() {
    draw(card => {
      card(false, t('desk'), t('task'), [[w('continue'), back]]);
      for (let i = 0; i < 3; i++) {
        const key = id + '/' + i;
        if (!cases.has(key)) cases.set(key, investigation(desk(id, i), storage));
        const file = cases.get(key);
        card(file.cleared, caseName(i), tr(nights[id].title) + ' / ' +
          file.marks.filter(n => n !== -1).length + ' / ' + file.marks.length,
        [[w('resume'), () => show(i)]]);
      }
    });
  }

  function help() {
    const hint = session.ask();
    draw(card => {
      const buttons = [[t('list'), tray]];
      if (hint.type === 'clue') {
        card(false, t('wrong') + ' / ' + clueName(hint.index), speech(hint.index), buttons);
      } else if (hint.type === 'move') {
        card(false, hint.items.map(label).join(' / '), t('reconsider'), buttons);
      } else {
        card(false, label(hint.item) + ' → ' + ticketName(hint.ticket), t('only'), buttons);
        for (const i of hint.evidence) card(false, clueName(i), speech(i));
      }
    });
  }

  function assign(item) {
    draw(card => {
      const marks = session.marks;
      const buttons = [[t('list'), tray]];
      function move(n) {
        session.place(item, n);
        tray();
      }
      if (marks[item] !== -1) buttons.push([t('remove'), () => move(-1)]);
      card(false, label(item), t('switch'), buttons);
      game.tickets.forEach((ticket, i) => {
        const holder = marks.indexOf(i);
        const name = holder === -1 ? t('available') : label(holder);
        card(holder === item, ticketName(i) + ' / ' + name, ticketText(ticket),
          holder === item ? [] : [[holder === -1 ? t('claim') : t('swap'), () => move(i)]]);
      });
      game.clues.forEach((_, i) => card(false, clueName(i), speech(i)));
    });
  }

  function tray() {
    const marks = session.marks;
    const report = check(game, marks);
    const verified = game.clues.length - report.pending - report.conflicts.length;
    draw(card => {
      const info = [
        t('checked') + ' ' + verified + ' / ' + game.clues.length,
        t('hints') + ' ' + session.hints
      ];
      if (session.warning) info.push(w(session.warning));
      if (report.conflicts.length) info.push(t('wrong') + ' ' + report.conflicts.map(i => i + 1).join(', '));
      const buttons = [[t('back'), overview], [w('continue'), back]];
      if (session.canUndo) buttons.push([w('undo'), () => { session.undo(); tray(); }]);
      if (!report.solved) buttons.push([t('hint'), help]);
      else if (game.round < 2) buttons.push([t('other'), () => show(game.round + 1)]);
      card(report.solved, report.solved ? t('clear') : caseName(game.round), info.join(' / '), buttons);
      game.clues.forEach((_, i) => card(false, clueName(i), speech(i)));
      marks.forEach((ticket, i) => {
        const caption = ticket === -1 ? t('none') : ticketName(ticket) + ' / ' + ticketText(game.tickets[ticket]);
        card(report.solved, label(i), caption,
          report.solved ? [] : [[t(ticket === -1 ? 'select' : 'move'), () => assign(i)]]);
      });
    });
  }

  overview();
}
