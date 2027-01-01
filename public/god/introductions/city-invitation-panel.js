import { outingGuide, pinnedOuting } from './city-outing-panel.js';
import { nextOutingStep } from './city-outing.js';
import { formatClock, closing } from './city-calendar.js';
import { rankInvitation } from './city-invitations.js';
import { drawMeetings } from './atlas.js';

const panelState = new WeakMap();
function reset(parent, open = false) {
  panelState.set(parent, { open, side: 0, tip: null, failed: false, confirm: false });
}

export function closeInvitations(parent) {
  if (parent) reset(parent);
}

export function invitationEntry(ui, parent, completed) {
  const { main, add, tr, action } = ui;
  if (!panelState.has(parent)) reset(parent);
  const state = panelState.get(parent);
  const current = parent.continuation();
  if (state.open && current) return true;
  if (!completed && !current) return false;
  const info = add(main, 'article');
  add(info, 'strong', tr('합류 후 초대장 배달', 'Invitations after the meetup'));
  if (current) {
    const saved = current.snapshot();
    add(info, 'small', formatClock(saved.start) + tr(' 출발 / 전달 ', ' departure / Delivered ') +
      saved.states.reduce((n, s) => n + s.log.length, 0));
    action(info, 'inviteResume', tr('배달 이어하기', 'Resume deliveries'), () => reset(parent, true));
    if (!parent.sameDeparture()) {
      action(info, 'inviteOrigin', tr('배달 전 합류 경로 불러오기', 'Recall original meetup'), () => {
        parent.restoreDeparture();
        reset(parent);
      });
    }
  }
  if (!completed || parent.sameDeparture()) return false;
  add(info, 'small', tr('두 팀이 각각 한 명 이상 초대한 뒤 저녁 8시까지 돌아올 수 있는지 확인합니다.',
    'Check whether each team can invite at least one guest and return by 20:00.'));
  const key = JSON.stringify(parent.snapshot().events);
  if (state.failed === key) {
    add(info, 'p', tr('이 경로로는 두 팀 모두 돌아올 수 없습니다. 더 일찍 합류하거나 표를 아껴 보세요.',
      'Both teams cannot return on this route. Meet earlier or save tickets.'));
    return false;
  }
  if (current && !state.confirm) {
    action(info, 'inviteChange', tr('이번 경로에서 새로 시작', 'Start from this meetup'), () => { state.confirm = true; });
    return false;
  }
  if (current) {
    add(info, 'p', tr('가능한 경로라면 이전 배달 기록을 교체합니다.', 'If feasible, this replaces the previous delivery run.'));
    action(info, 'inviteCancel', tr('취소', 'Cancel'), () => reset(parent));
  }
  action(info, 'inviteStart', current ? tr('배달 기록 교체', 'Replace delivery run') :
    tr('배달 가능 여부 확인하고 출발', 'Check route and depart'), () => {
    if (parent.openInvitations(true)) reset(parent, true);
    else state.failed = key;
  });
  return false;
}

export function invitationPanel(ui, parent, describe, venue, shelf) {
  const { main, add, action, signal, tr } = ui;
  const state = panelState.get(parent);
  const book = parent.continuation();
  const view = book.snapshot();
  const best = book.optimum();
  const team = i => i ? tr('B팀', 'Team B') : tr('A팀', 'Team A');
  const score = r => tr('초대 ', 'Guests ') + r.guests + ' / ' + formatClock(r.end) +
    tr(' 복귀 / 승차권 ', ' return / Tickets ') + r.used + ' / ' + r.walk + ' m';
  const label = move => (move.ride ? tr('승차', 'Transit') : tr('도보', 'Walk')) +
    ' ' + move.trip.minutes + tr('분 / ', ' min / ') + (move.returning ? tr('복귀', 'Return') :
      describe(move.to)) + ' / ' + formatClock(move.end);
  const pinned = pinnedOuting(shelf);
  if (pinned && parent.sameDeparture() && nextOutingStep(pinned.meeting.paths, parent.snapshot().events, 0).complete) {
    outingGuide(ui, shelf, book, view, state.side, describe, (i, move) => {
      if (move) play(i, move);
      else { state.side = i; state.tip = null; }
    }, true);
  }
  const header = add(main, 'article');
  header.setAttribute('role', 'status');
  add(header, 'strong', tr('초대장 배달', 'Deliver invitations') + ' / ' + describe(venue));
  add(header, 'p', tr('첫 손님은 앞서 만난 시민이, 두 번째 손님은 첫 손님이 소개합니다. 서로 다른 사람에게 한 팀당 한두 장을 전달하세요.',
    'A previous contact introduces the first guest, who can introduce a second. Invite one or two different guests per team.'));
  add(header, 'div', formatClock(view.start) + tr(' 출발, ', ' start, ') + formatClock(closing) +
    tr('까지 복귀 / 남은 표 ', ' return deadline / Tickets left ') + view.left + ' / ' + view.budget);
  add(header, 'small', tr('합류 후 남은 표에 두 장을 더했습니다. 많이 초대하고 일찍 돌아오세요.',
    'Two tickets were added to the unused fare. Invite as many guests as possible, then return early.'));
  for (const [i, s] of view.states.entries()) {
    add(header, 'div', team(i) + ' / ' + formatClock(s.time) + ' / ' + s.log.length +
      tr('명 / ', ' guests / ') + (s.returned ? tr('복귀 완료', 'Back') : describe(s.at)));
  }
  const tools = add(main, 'nav');
  action(tools, 'inviteExit', tr('합류로 돌아가기', 'Back to meetup'), () => reset(parent));
  function seek(n) {
    return () => {
      if (n < view.cursor) state.side = view.events[n][0];
      book.seek(n);
      state.tip = null;
    };
  }
  action(tools, 'inviteUndo', tr('한 수 취소', 'Undo'), seek(view.cursor - 1), !view.cursor);
  action(tools, 'inviteRedo', tr('다시 진행', 'Redo'), seek(view.cursor + 1), !view.redo);
  action(tools, 'inviteReset', tr('처음부터', 'Rewind'), seek(0), !view.cursor);
  if (view.record) action(main, 'inviteRecall', tr('최고 기록 ', 'Best run ') + score(view.record), () => {
    book.recall();
    state.tip = null;
  });
  const tabs = add(main, 'nav');
  for (const i of [0, 1]) {
    action(tabs, 'inviteSide' + i, team(i), () => { state.side = i; state.tip = null; })
      .setAttribute('aria-pressed', String(state.side === i));
  }
  const side = state.side;
  function play(i, move) {
    if (book.move(i, move.key)) state.side = book.snapshot().states[1 - i].returned ? i : 1 - i;
    state.tip = null;
  }
  if (view.score) {
    const result = add(main, 'article');
    add(result, 'strong', score(view.score), 'ok').dataset.key = 'inviteDone';
    add(result, 'div', !rankInvitation(view.score, best) ? tr('최적 배달 달성', 'Optimal delivery') :
      tr('도전 목표 ', 'Route to beat ') + score(best));
    const lines = view.states.map(s => [view.venue, ...s.log.map(m => m.window.place), view.venue]);
    const active = view.states[side];
    add(result, 'small', team(side) + tr(' 경로와 다른 팀의 복귀 경로', ' route and the other team’s return loop'));
    drawMeetings(result, lines[side], tr, signal, null, false, [...active.log, active.homeward], lines[1 - side]);
  } else {
    action(tabs, 'inviteHint', tr('힌트', 'Hint'), () => { state.tip = book.hint(side); });
    const tip = state.tip;
    if (tip) {
      const help = add(main, 'article');
      add(help, 'strong', team(tip.side) + ' / ' + label(tip.step));
      add(help, 'small', tr('되돌릴 수 ', 'Steps to undo ') + tip.rewind + ' / ' + score(tip.score));
      action(help, 'inviteFollow', tr('힌트대로 진행', 'Follow hint'), () => {
        book.seek(view.cursor - tip.rewind);
        play(tip.side, tip.step);
      });
    }
    if (!view.choices[side].length) add(main, 'p', view.states[side].returned ?
      tr('복귀했습니다. 다른 팀을 선택하세요.', 'Already back. Choose the other team.') :
      tr('진행이 막혔습니다. 힌트로 돌아갈 지점을 찾으세요.', 'No moves left. Ask for a hint to recover.'));
    for (const [i, move] of view.choices[side].entries()) {
      const row = add(main, 'article');
      if (!move.returning) add(row, 'small', tr('소개한 시민 ', 'Introduced by ') + describe(move.source) +
        ' / ' + formatClock(move.begin) + tr(' 대화 시작', ' conversation'));
      action(row, 'inviteMove' + i, label(move), () => play(side, move));
    }
  }
  const counts = [0, 0];
  for (const [i, [who]] of view.events.entries()) {
    const s = view.states[who];
    const move = s.log[counts[who]++] ?? s.homeward;
    action(main, 'inviteStep' + i, team(who) + ' / ' + label(move), seek(i));
  }
}
