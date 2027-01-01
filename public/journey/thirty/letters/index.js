import { clock, duration } from '../people/journey.js';
import { check, eventNames, partNames } from './archive.js';
import { paper, evidence, comparison } from './diagram.js';
import { journal } from './session.js';
import { styles } from './style.js';

function add(parent, tag, kind, value) {
  const node = document.createElement(tag);
  if (kind) node.className = 'ts-letters-' + kind;
  if (value !== undefined) node.textContent = value;
  parent.append(node);
  return node;
}

function key(parent, kind, text, action) {
  const node = add(parent, 'button', kind, text);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function selected(button, yes) {
  button.setAttribute('aria-pressed', String(yes));
}

function signed(seconds) {
  return (seconds > 0 ? '+' : seconds < 0 ? '-' : '') + duration(Math.abs(seconds));
}

function description(file, card, t) {
  return t(file.scene.people[card.who].label) + ' / ' + t(eventNames[card.kind]);
}

function inspect(parent, file, board, card, hint, t) {
  const { scene } = file;
  parent.replaceChildren();
  const heading = add(parent, 'h4', '', description(file, card, t));
  heading.style.color = paper(card.who);
  evidence(parent, file, board, card);
  const source = card.anchor ?? file.stamps[board.indexOf(card.depends)];
  const known = source === undefined ? '?' : clock(scene, source);
  const placed = file.stamps[board.indexOf(card.id)];
  const finish = placed === undefined ? '?' : clock(scene, placed);
  const signedTime = signed(card.sign * card.distance);
  const clue = t(eventNames[card.baseKind]) + ' ' + known + ' ' + signedTime + ' = ' + finish;
  add(parent, 'p', 'clue', clue);
  if (card.depends !== null) {
    add(parent, 'small', '', t(['기준 시각은 같은 사람의 다른 쪽지에 배정한 값이에요.',
      'The starting time comes from your placement of this traveler’s other slip.']));
  }
  const pieces = add(parent, 'ul', 'pieces');
  for (const part of card.pieces) {
    const row = add(pieces, 'li');
    add(row, 'span', '', t(partNames[part.kind]) + (part.meters ? ' ' + part.meters + ' m' : ''));
    add(row, 'span', '', duration(part.length));
  }
  if (hint) {
    add(parent, 'p', 'hint-text', t(['복원식', 'Reconstruction']) + ' / ' + clock(scene, hint.start) +
      ' ' + signedTime + ' = ' + clock(scene, file.stamps[hint.slot]));
  }
}

function debrief(parent, file, who, t, change) {
  const { trips, scene } = file;
  const panel = add(parent, 'section', 'comparison');
  add(panel, 'h3', '', t(['다른 출발 시각과 비교', 'Compare with the other departure']));
  add(panel, 'p', '', t(file.note));
  const nav = add(panel, 'div', 'tabs');
  scene.people.forEach((person, i) => {
    const button = key(nav, 'person', t(person.label), () => change(i));
    selected(button, who === i);
  });
  add(panel, 'p', 'story', t(trips[who].event));
  const captions = file.hold ? [
    ['● 30초 기다리기', '● Wait 30 seconds'], ['□ 바로 출발', '□ Leave now']
  ] : [
    ['● 바로 출발', '● Leave now'], ['□ 30초 기다리기', '□ Wait 30 seconds']
  ];
  add(panel, 'p', 'legend', captions.map(t).join(' / '));
  const split = add(panel, 'div', 'compare');
  const graph = add(split, 'div');
  comparison(graph, file, who, t);
  const ledger = add(split, 'div', 'ledger');
  for (const card of file.cards.filter(item => item.who === who)) {
    add(ledger, 'strong', '', t(eventNames[card.kind]));
    add(ledger, 'p', '', '● ' + clock(scene, card.time) + ' / □ ' + clock(scene, card.opposite));
  }
}

export function mount({ root, level, en, hold, data, save, finish, exit }) {
  const t = pair => pair[en ? 1 : 0];
  const game = journal(level, hold, data, save);
  const { file } = game;
  const { scene, cards } = file;
  let hint = null, who = 0, closed = false;
  const page = add(root, 'section');
  page.className = 'ts-letters';
  page.lang = en ? 'en' : 'ko';
  add(page, 'style', '', styles);
  const top = add(page, 'div', 'bar');
  add(top, 'h3', '', t(scene.origin));
  add(top, 'strong', '', clock(scene, hold ? 30 : 0) + ' / ' +
    (hold ? t(['30초 기다리기', 'Wait 30 seconds']) : t(['바로 출발', 'Leave now'])));
  add(page, 'p', 'intro', t(file.intro));
  add(page, 'p', 'small', t(['가상 기록이에요. 쪽지 하나를 고르고 맞는 시각을 누르세요. 소요 시간은 분과 초예요.',
    'Fictional records. Pick a slip and then its matching time. Durations are in minutes and seconds.']));
  if (game.readOnly) add(page, 'p', 'warning', t(['이 초안은 읽기 전용이에요.', 'This draft is read-only.']));
  const work = add(page, 'div', 'desk');
  const left = add(work, 'section', 'left');
  const count = add(left, 'h4');
  const packet = add(left, 'div', 'packet');
  const slips = file.order.map(id => {
    const card = cards[id];
    const button = key(packet, 'card', '', () => {
      game.select(id);
      hint = null;
      render();
    });
    button.style.setProperty('--paper', paper(card.who));
    const label = add(button, 'span', '', t(scene.people[card.who].label));
    add(button, 'small', '', t(eventNames[card.kind]));
    label.setAttribute('data-person', String(card.who + 1));
    return { button, id };
  });
  const clue = add(left, 'section', 'evidence');
  clue.setAttribute('aria-live', 'polite');
  const help = add(left, 'div', 'assist');
  const ask = key(help, 'hint', t(['단서 풀기', 'Explain clue']), () => {
    hint = game.hint();
    if (hint) game.select(hint.id);
    render();
  });
  const apply = key(help, 'apply', t(['추천 위치에 놓기', 'Place suggestion']), () => {
    if (hint) assign(hint.slot);
  });
  const right = add(work, 'section', 'right');
  add(right, 'h4', '', t(['시각 도장', 'Time stamps']));
  const slots = file.stamps.map((time, i) => {
    const button = key(right, 'slot', '', () => assign(i));
    add(button, 'time', '', clock(scene, time));
    const summary = add(button, 'span');
    const difference = add(button, 'strong');
    return { button, summary, difference };
  });
  const actions = add(right, 'div', 'actions');
  const undo = key(actions, 'undo', t(['무르기', 'Undo']), () => review('undo'));
  const redo = key(actions, 'redo', t(['다시 실행', 'Redo']), () => review('redo'));
  const reset = key(actions, 'reset', t(['비우기', 'Clear']), () => review('reset'));
  const verify = key(right, 'check', t(['시각 대조하기', 'Check the stamps']), () => {
    if (!game.verify()) return;
    hint = null;
    render();
    status.focus();
  });
  const status = add(right, 'p', 'status');
  status.setAttribute('role', 'status');
  status.tabIndex = -1;
  const complete = key(right, 'finish', '', () => {
    if (closed || !game.result) return;
    closed = true;
    finish(game.result);
  });
  const extra = add(page, 'div');
  const rules = add(page, 'details', 'rules');
  add(rules, 'summary', '', t(['복원 방법과 오차', 'How to reconstruct and check']));
  for (const pair of [
    ['첫 버스 출발과 뒷이야기 끝에는 정확한 시각이 남아 있어요. 같은 사람의 기록끼리 더하거나 빼세요.',
      'First departures and final scene endings are known. Add or subtract within one traveler’s records.'],
    ['금색, 민트색, 보라색은 세 사람을 구별해요. 시각표에 이미 있는 쪽지는 다른 쪽지와 맞바꿀 수 있어요. 같은 시각을 다시 누르면 꺼내요.',
      'Gold, mint and violet identify the travelers. Placed slips can swap positions. Pick a slip and select its own time to remove it.'],
    ['단서 풀기는 기준이 되는 쪽지를 먼저 찾아요. 시각을 대조하면 각 쪽지의 오차가 보여요. 빠른 쪽지는 음수, 늦은 쪽지는 양수예요.',
      'Explain clue starts with a prerequisite slip. Checking shows negative errors for early stamps and positive ones for late stamps.'],
    ['기록할 때 각 오차의 절댓값을 초로 더해요. 쪽지를 옮긴 뒤 다시 대조해서 고칠 수 있어요. +1은 다음 날이에요.',
      'The saved error sums absolute differences in seconds. Move slips and check again to correct them. +1 means the next day.']
  ]) add(rules, 'p', '', t(pair));
  key(page, 'exit', t(['목록으로', 'Back to stories']), () => {
    if (closed) return;
    closed = true;
    exit();
  });

  function assign(i) {
    if (game.place(i)) {
      hint = null;
      render();
    }
  }
  function review(action) {
    game[action]();
    hint = null;
    render();
  }
  function recap() {
    extra.replaceChildren();
    if (game.checked) debrief(extra, file, who, t, i => {
      who = i;
      recap();
      extra.querySelectorAll('.ts-letters-person')[i].focus({ preventScroll: true });
    });
  }
  function render() {
    const score = check(file, game.board);
    const remaining = game.board.filter(id => id === null).length;
    count.textContent = t(['남은 쪽지', 'Unplaced']) + ' ' + remaining + ' / ' +
      t(['배치 횟수', 'Moves']) + ' ' + game.moves;
    for (const { button, id } of slips) {
      selected(button, game.card.id === id);
      button.classList.toggle('placed', game.board.includes(id));
    }
    inspect(clue, file, game.board, game.card, hint, t);
    slots.forEach(({ button, summary, difference }, i) => {
      const id = game.board[i];
      const card = cards[id];
      summary.textContent = card ? description(file, card, t) : t(['빈칸', 'Empty']);
      button.style.setProperty('--paper', card ? paper(card.who) : '#c4d6e8');
      const highlighted = hint?.slot === i;
      button.classList.toggle('target', highlighted);
      button.classList.toggle('assigned', id === game.card.id);
      difference.textContent = highlighted ? '←' : game.checked ?
        score.differences[i] === 0 ? '✓' : signed(score.differences[i]) : '';
      button.disabled = game.limit;
    });
    ask.disabled = game.limit || (game.checked && score.perfect);
    apply.disabled = !hint;
    undo.disabled = reset.disabled = !game.moves;
    redo.disabled = !game.canRedo;
    verify.disabled = !score.full;
    complete.hidden = !game.checked || game.readOnly;
    complete.textContent = score.perfect ? t(['복원 완료', 'Finish reconstruction']) :
      t(['현재 오차로 기록', 'Save with this error']);
    if (game.checked) {
      status.textContent = t(['일치', 'Matched']) + ' ' + score.exact + '/' + cards.length + ' / ' +
        t(['오차 합계', 'Total error']) + ' ' + duration(score.seconds);
    } else if (game.limit) {
      status.textContent = t(['기록이 가득 찼어요. 무르기를 사용하세요.', 'History full. Use Undo.']);
    } else if (score.full) {
      status.textContent = t(['시각을 대조해 오차를 확인하세요.', 'Check the stamps to see the error.']);
    } else {
      status.textContent = description(file, game.card, t) + ' / ' + t(['시각을 고르세요.', 'Pick a time.']);
    }
    recap();
  }
  render();
  return () => {
    closed = true;
    page.remove();
  };
}
