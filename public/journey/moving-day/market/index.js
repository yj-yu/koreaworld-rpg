import { act } from './exchange.js';
import { visit } from './journal.js';
import { neighbours } from './neighbours.js';
import { button, el, items, ledger, listings, passport, schedule, tradeLine } from './stalls.js';

function help(day, t) {
  const info = el('details', 'mk-info');
  info.append(el('summary', '', t(['예약과 교환 방법', 'How swaps and holds work'])));
  for (const pair of [
    day.tip,
    ['목표 물건을 가방에 넣고 필요한 만큼 도장을 모으세요. 처음 교환한 모임에서만 도장을 받아요.',
      'Carry all goal items and collect the required stamps. Each club stamps your first exchange with them.'],
    ['한 차례에 두 번 행동해요. 숫자 버튼으로 다른 차례의 제안을 미리 볼 수 있어요.',
      'You have two turns per round. Use the number buttons to preview offers in other rounds.'],
    ['예약은 행동 한 번과 한 장뿐인 예약권을 써요. 지금 물건이 없어도 돼요. 다음 차례가 끝나면 사라져요.',
      'A hold costs one turn and your only ticket. No goods are needed yet. Redeem it in the next round before it expires.'],
    ['교환은 묶음 전체를 주고받아요. 목표 물건도 다른 교환에 쓸 수 있으니 가방을 살피세요.',
      'Exchange the whole bundle at once. Even goal items can be traded away. Watch your bag.'],
    ['100점에서 힌트마다 2점, 되돌릴 때마다 1점이 줄어요. 최저 점수는 10점이에요.',
      'Start with 100 points. Hints cost 2 and each undo costs 1. Minimum 10.']
  ]) info.append(el('p', '', t(pair)));
  return info;
}

function explain(state, key, t) {
  if (key === 'undo') return t(['이대로는 길을 찾지 못했어요. 한 수 되돌려 보세요.',
    'No route found. Try undoing one move.']);
  if (key === 'pass') return t(['다음 차례로 넘어가세요.', 'Skip to the next round.']);
  const { offer, kind } = act(state, key);
  const action = kind === 'hold' ? t(['예약', 'Hold']) : t(['교환', 'Swap']);
  return action + ' / ' + t(neighbours[offer.stall].name) + ' / ' + tradeLine(offer, t);
}

function endCard(game, t) {
  const card = el('div', 'mk-end');
  if (game.result) {
    card.append(el('h3', '', t(['이웃과 나눈 하루', 'A day of swaps'])),
      el('strong', 'mk-total', game.result.score + ' / 100'));
    const line = [
      t(['교환', 'Swaps']) + ' ' + game.state.trades.length,
      t(['힌트', 'Hints']) + ' ' + game.stats.hints,
      t(['되돌리기', 'Undos']) + ' ' + game.stats.undos
    ];
    card.append(el('span', '', line.join(' / ')));
    if (!game.practice) card.append(button('finish', t(['장터 나가기', 'Leave the fair']), 'mk-primary'));
  } else {
    card.append(el('strong', 'mk-warn', t(['장터가 끝났어요. 되돌려서 다른 교환을 시도하세요.',
      'The market has closed. Undo to try a different swap.'])));
  }
  card.append(ledger(game.state, t));
  return card;
}

export function mount({ root, english, level, data, save, finish, exit }) {
  const t = pair => pair[english ? 1 : 0];
  const game = visit(level, data, save);
  const { day } = game.state;
  let viewing = game.state.round;
  let suggested = null;
  let active = true;
  const shell = el('section', 'md-market');
  const head = el('div', 'mk-head');
  head.append(el('h3', '', t(day.name)), button('exit', t(['목록', 'Hub'])));
  shell.append(head, el('p', 'mk-dim', t(day.request)));
  if (game.practice) {
    if (data?.version > 1) window.dispatchEvent(new Event('koop:skew'));
    shell.append(el('p', 'mk-warn', t(['저장 기록을 읽지 못해 이번 판은 연습으로 진행해요.',
      'The existing record cannot be read. This is a practice round.'])));
  }
  const stats = el('div', 'mk-stats');
  const tools = el('div', 'mk-tools');
  const live = el('div', 'mk-live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-atomic', 'true');
  const body = el('div', 'mk-body');
  const log = el('details', 'mk-info');
  const logTitle = el('summary', '', t(['교환 기록', 'Trade history']));
  shell.append(stats, tools, live, body, log, help(day, t));
  root.replaceChildren(shell);

  function render(message = '', focus = null, warning = false) {
    const { state } = game;
    stats.replaceChildren(passport(state, t));
    live.textContent = message;
    live.classList.toggle('mk-warn', warning);
    const undo = button('undo', t(['되돌리기', 'Undo']));
    undo.disabled = !game.depth;
    tools.replaceChildren(undo);
    log.hidden = state.phase !== 'open';
    log.replaceChildren(logTitle, ledger(state, t));
    if (state.phase !== 'open') {
      body.replaceChildren(endCard(game, t));
      focus = game.result ? game.practice ? 'exit' : 'finish' : 'undo';
    } else {
      if (state.round + 1 < day.rounds.length) tools.append(button('pass', t(['차례 넘기기', 'Pass round'])));
      tools.append(suggested ? button('apply', t(['힌트 실행', 'Apply hint']), 'mk-primary') : button('hint', t(['힌트', 'Hint'])));
      const bar = el('div', 'mk-head');
      const turns = t(['남은 행동', 'Turns left']) + ' ' + state.slots;
      const ticket = state.ticket ? t(['예약권 1장', '1 ticket'])
        : state.held ? t(['예약 중', 'Offer held']) : t(['예약권 사용함', 'Ticket used']);
      bar.append(el('strong', '', turns), el('span', 'mk-dim', ticket));
      const header = el('div', 'mk-head');
      header.append(el('span', '', t(['차례', 'Round']) + ' ' + (state.round + 1) + '/' + day.rounds.length));
      if (viewing !== state.round) header.append(button('back', t(['현재로 돌아가기', 'Back to now'])));
      if (state.held && state.held.round === state.round) {
        header.append(el('span', 'mk-dim', t(neighbours[state.held.stall].name) + ' ✓'));
      }
      body.replaceChildren(bar, schedule(state, viewing, t), header, listings(state, viewing, suggested, t));
    }
    if (focus) {
      const target = [...shell.querySelectorAll('button')].find(btn => btn.dataset.action === focus && !btn.disabled);
      (target || tools.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
    }
  }

  function perform(key) {
    const result = game.play(key);
    suggested = null;
    if (result.error) {
      if (result.error === 'full') render(t(['더 필요한 가방 칸', 'Extra bag slots needed']) + ' ' + result.over, key, true);
      else if (result.error === 'missing') render(t(['필요한 물건', 'Missing']) + ' / ' + items(result.missing, t), key, true);
      return;
    }
    viewing = game.state.round;
    let message = t(['새 차례가 시작됐어요.', 'The next round has begun.']);
    if (result.kind === 'hold') {
      message = t(neighbours[result.offer.stall].name) + ' / ' + t(['다음 차례에 교환하세요.', 'Redeem next round.']);
    }
    if (result.kind === 'trade') {
      const club = neighbours[result.offer.stall];
      message = t(club.name) + ' / ' + t(club.thanks);
    }
    render(message, 'hint');
  }

  function click(event) {
    const target = event.target.closest('button');
    if (!active || !target || target.disabled || !shell.contains(target)) return;
    const action = target.dataset.action;
    if (action === 'exit') {
      cleanup();
      exit();
    } else if (action === 'finish' && game.result && !game.practice) {
      cleanup();
      finish(game.result);
    } else if (action === 'undo' || (action === 'apply' && suggested === 'undo')) {
      game.undo();
      suggested = null;
      viewing = game.state.round;
      render(t(['한 수 되돌렸어요.', 'One turn undone.']), 'undo');
    } else if (action === 'hint') {
      suggested = game.hint();
      viewing = game.state.round;
      render(explain(game.state, suggested, t), 'apply');
    } else if (action === 'apply' && suggested) perform(suggested);
    else if (action === 'back' || action.startsWith('round-')) {
      viewing = action === 'back' ? game.state.round : Number(action.slice(6));
      const label = viewing === game.state.round ? t(['지금 교환할 수 있어요.', 'Current offers.'])
        : t(['다른 차례의 제안을 보고 있어요.', 'Viewing another round.']);
      render(label, 'round-' + viewing);
    } else perform(action);
  }

  function cleanup() {
    active = false;
    shell.removeEventListener('click', click);
  }
  shell.addEventListener('click', click);
  render();
  return cleanup;
}
