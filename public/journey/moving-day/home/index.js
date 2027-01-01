import { faces, footprint, shape, trace } from './floor.js';
import { openPractice } from './practice.js';
import { openVisit } from './visit.js';
import { rooms } from './rooms.js';
import { session } from './session.js';
import { coordinate, directions, explain, markers, symbols, wishText } from './text.js';

function node(parent, kind, className, text) {
  const el = document.createElement(kind);
  if (className) el.className = 'md-home-' + className;
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}

function button(parent, label, action, cls) {
  const el = node(parent, 'button', cls, label);
  el.type = 'button';
  el.addEventListener('click', action);
  return el;
}

const palette = ['#ffda88', '#80e3c5', '#96cbff', '#f7b0bc', '#c5bbfa', '#e3ea95', '#ffa77a'];

export function mount({ root, english, level, data, save, finish, exit }) {
  const stage = rooms[level];
  const { items, plan, wishes } = stage;
  const game = session(stage, level, data, save);
  const t = pair => pair[english ? 1 : 0];
  let selected = Math.max(0, game.board.indexOf(null));
  let turn = game.board[selected]?.[1] ?? 0;
  let anchor = null;
  let focused = plan.cells.indexOf('W');
  let done = false;

  const home = node(root, 'section');
  home.className = 'md-home';
  const header = node(home, 'div', 'header');
  node(header, 'h2', '', t(stage.name));
  const nav = node(header, 'div', 'nav');
  let closePractice;
  const practiceButton = button(nav, t(['연습', 'Practice']), () => {
    if (done || home.hidden) return;
    home.hidden = true;
    closePractice = openPractice({ root, t, palette, node, button, leave() {
      home.hidden = false;
      practiceButton.focus();
    } });
  }, 'practice-start');
  button(nav, t(['목록으로', 'Back']), exit);
  node(home, 'p', 'intro', t(stage.intro));

  const columns = node(home, 'div', 'columns');
  const workspace = node(columns, 'div', 'workspace');
  const summary = node(workspace, 'div', 'summary');
  const title = node(summary, 'strong');
  const position = node(summary, 'span');
  const board = node(workspace, 'div', 'board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', t(['평면도, 방향키로 이동', 'Floor plan, use the arrow keys to move']));
  board.style.setProperty('--cols', plan.width);
  const tiles = Array.from(plan.cells, (cell, tile) => {
    const el = button(board, '', () => choose(tile), 'tile');
    el.dataset.kind = cell;
    const marker = node(el, 'span', 'marker', symbols[cell] || '');
    const icon = node(el, 'span', 'icon');
    return { el, icon, marker };
  });
  board.addEventListener('keydown', event => {
    const direction = ['ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight'].indexOf(event.key);
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (direction >= 0) {
      event.preventDefault();
      const next = plan.neighbors[focused][direction];
      if (next >= 0) {
        choose(next);
        tiles[next].el.focus();
      }
    } else if (event.key.toLowerCase() === 'r') {
      event.preventDefault();
      rotate();
    } else if (event.key === 'Enter' && anchor === focused && !place.disabled) {
      event.preventDefault();
      if (!event.repeat) commit();
    } else if (event.key === 'Escape') {
      select(selected);
    }
  });

  const message = node(workspace, 'div', 'message');
  message.setAttribute('role', 'status');
  const main = node(workspace, 'div', 'main');
  const spin = button(main, t(['↻ 회전', '↻ Turn']), rotate);
  const place = button(main, '', commit, 'place');
  const hint = button(main, t(['힌트', 'Hint']), showHint, 'hint');
  const actions = node(workspace, 'div', 'actions');
  const pack = button(actions, t(['다시 포장', 'Pack']), () => {
    anchor = -1;
    commit();
  });
  const undo = button(actions, t(['무르기', 'Undo']), () => review('undo'));
  const redo = button(actions, t(['다시 실행', 'Redo']), () => review('redo'));
  const reset = button(actions, t(['비우기', 'Clear']), () => review('reset'));
  const legend = node(workspace, 'div', 'legend');
  for (const [kind, mark] of Object.entries(symbols)) {
    if (plan.cells.includes(kind)) node(legend, 'span', '', mark + ' ' + t(markers[kind]));
  }

  const panel = node(columns, 'div', 'panel');
  const count = node(panel, 'h3');
  const tray = node(panel, 'div', 'tray');
  const cards = items.map((item, i) => {
    const card = button(tray, '', () => select(i), 'card');
    const badge = node(card, 'b', '', i + 1);
    badge.style.backgroundColor = palette[i];
    node(card, 'span', '', t(item.name));
    return { card, tag: node(card, 'small') };
  });
  const progress = node(panel, 'h3');
  const requests = node(panel, 'ul', 'requests');
  const checks = wishes.map(rule => {
    const row = node(requests, 'li');
    const mark = node(row, 'b');
    node(row, 'span', '', wishText(stage, rule, t));
    return { mark, row };
  });
  const story = node(panel, 'p', 'story');
  story.setAttribute('aria-live', 'polite');
  const end = node(panel, 'div', 'end');
  const result = node(end, 'p');
  let closeVisit;
  function startVisit() {
    const walk = game.tour();
    if (!walk || done || home.hidden) return;
    home.hidden = true;
    if (!walk.visitor.active) walk.visitor.show(true);
    closeVisit = openVisit({ root, stage, game, t, palette, node, button, leave() {
      home.hidden = false;
      render();
      tourButton.focus();
    } });
  }
  const tourButton = button(end, t(['선택 도전 / 집들이 산책', 'Optional housewarming walk']), startVisit, 'tour-start');
  const finishButton = button(end, t(['집들이 시작', 'Welcome home']), () => {
    if (done || !game.result) return;
    done = true;
    finishButton.disabled = true;
    finish(game.result);
  }, 'finish');

  const help = node(home, 'details', 'help');
  node(help, 'summary', '', t(['배치 방법과 점수', 'How to play and score']));
  for (const line of [
    ['가구를 고른 뒤 왼쪽 위 모서리를 놓을 칸을 눌러요. 회전하면 화살표가 가리키는 앞면이 바뀌어요.',
      'Choose an item and tap its top left tile. Turn changes the arrow showing the usable front.'],
    ['현관에서 모든 문과 각 가구 앞 한 칸까지 걸어갈 길을 남겨요. 대각선 이동은 안 돼요. 점은 가장 짧은 길이에요.',
      'Leave a walkable route from the entry to each door and at least one tile in front of each item. Dots show a shortest path. No diagonal steps.'],
    ['방향키로 칸 선택, R로 회전, Enter로 배치, Esc로 선택 취소.',
      'Use arrows to choose a tile, R to turn, Enter to place and Escape to cancel.'],
    ['모든 가구를 놓고 부탁을 전부 들어주세요. 기본 100점에서 추가 배치, 포장, 비우기마다 2점씩 줄어 최저 60점이에요. 무르기로 횟수가 줄지는 않아요.',
      'Unpack everything and fulfill all wishes. Start at 100 and lose 2 per extra placement, packing or clear, down to 60. Undo does not erase moves.']
  ]) node(help, 'p', '', t(line));

  function select(i) {
    selected = i;
    anchor = null;
    turn = game.board[i]?.[1] ?? 0;
    if (game.board[i]) story.textContent = t(items[i].memory);
    render();
  }

  function choose(tile) {
    focused = tile;
    anchor = tile;
    render();
  }

  function rotate() {
    if (anchor === -1) return;
    turn = (turn + 1) % 4;
    if (anchor === null && game.board[selected]) anchor = game.board[selected][0];
    render();
  }

  function showHint() {
    const step = game.hint();
    if (!step) return;
    selected = step.i;
    turn = step.turn;
    anchor = step.tile;
    if (anchor >= 0) focused = anchor;
    render();
  }

  function commit() {
    if (anchor === null || done) return;
    const step = game.place(selected, anchor, turn);
    if (step.error) return;
    const placed = anchor >= 0;
    story.textContent = placed ? t(items[selected].memory) : '';
    const next = game.board.indexOf(null);
    anchor = null;
    if (placed && next !== -1) selected = next;
    turn = game.board[selected]?.[1] ?? 0;
    render();
    if (game.result) finishButton.focus();
    else if (document.activeElement === document.body || document.activeElement?.disabled) {
      tiles[focused].el.focus({ preventScroll: true });
    }
  }

  function review(action) {
    game[action]();
    story.textContent = '';
    select(Math.max(0, game.board.indexOf(null)));
    if (document.activeElement === document.body || document.activeElement?.disabled) {
      tiles[focused].el.focus({ preventScroll: true });
    }
  }

  function render() {
    const { view, board: slots } = game;
    const option = anchor === null ? null : game.preview(selected, anchor, turn);
    const ghost = anchor !== null && anchor >= 0
      ? footprint(plan, items[selected], anchor, turn).tiles : [];
    const display = option?.view ?? view;
    const route = trace(display.previous, display.parts[selected]?.stop);
    const name = t(items[selected].name);
    const direction = t(directions[turn]);
    title.textContent = (selected + 1) + ' ' + name + ' ' + shape(items[selected], turn).join('×');
    position.textContent = (ghost.length ? coordinate(plan, anchor) + ' ' : '') + faces[turn] + ' ' + direction;
    tiles.forEach(({ el, icon, marker }, tile) => {
      const i = display.owner[tile];
      const part = display.parts[i];
      const pending = ghost.includes(tile);
      const blocked = pending && option?.error && option.error !== 'unchanged';
      const path = route.includes(tile);
      const label = [coordinate(plan, tile), t(markers[plan.cells[tile]])];
      el.tabIndex = tile === focused ? 0 : -1;
      el.style.setProperty('--tone', palette[i] ?? 'transparent');
      el.classList.toggle('occupied', !!part);
      el.classList.toggle('preview', pending);
      el.classList.toggle('invalid', !!blocked);
      el.classList.toggle('route', path);
      marker.hidden = !!part && part.anchor === tile;
      icon.textContent = '';
      if (part) {
        label.push(t(items[i].name), t(directions[part.turn]));
        icon.textContent = String(i + 1) + (part.anchor === tile ? faces[part.turn] : '');
      }
      if (path) label.push(t(['통로', 'Path']));
      if (pending) label.push(t(['미리 보기', 'Preview']));
      if (blocked && !part) icon.textContent = '×';
      el.setAttribute('aria-label', label.join(', '));
    });
    message.classList.toggle('error', !!option?.error && option.error !== 'unchanged');
    if (anchor === -1) {
      message.textContent = name + ' / ' + t(['다시 포장해서 자리를 만들어요.', 'Pack to make room.']);
    } else if (option?.error) {
      message.textContent = explain(stage, option, t);
    } else if (option) {
      message.textContent = name + ' / ' + t(['배치 가능', 'Fits']) + ' / ' +
        t(['현관에서', 'Steps from entry']) + ' ' + (route.length - 1);
    } else if (view.complete) {
      message.textContent = t(stage.ending);
    } else if (view.count === items.length) {
      message.textContent = t(['남은 부탁을 보고 가구를 옮겨 보세요.', 'Move items to fulfill the remaining wishes.']);
    } else {
      message.textContent = t(['왼쪽 위 모서리를 놓을 칸을 고르세요. 화살표가 앞면이에요.',
        'Pick the top left tile. The arrow points to the front.']);
    }
    place.disabled = !option?.view;
    place.textContent = anchor === -1 ? t(['포장 확인', 'Confirm pack']) : t(['배치', 'Place']);
    hint.disabled = view.complete;
    spin.disabled = anchor === -1;
    pack.disabled = !slots[selected];
    undo.disabled = !game.canUndo;
    redo.disabled = !game.canRedo;
    reset.disabled = !view.count;
    count.textContent = t(['가구', 'Furniture']) + ' ' + view.count + '/' + items.length +
      ' / ' + t(['이동', 'Moves']) + ' ' + game.moves;
    cards.forEach(({ card, tag }, i) => {
      card.setAttribute('aria-pressed', String(selected === i));
      tag.textContent = slots[i] ? '✓ ' + coordinate(plan, slots[i][0]) : shape(items[i], 0).join('×');
    });
    progress.textContent = t(['이웃의 부탁', 'Wishes']) + ' ' + view.checks.filter(Boolean).length + '/' +
      wishes.length + (option?.view ? ' → ' + display.checks.filter(Boolean).length : '');
    checks.forEach(({ mark, row }, i) => {
      const ok = display.checks[i];
      mark.textContent = ok === null ? '○' : ok ? '✓' : '×';
      mark.setAttribute('aria-label', ok === null ? t(['대기', 'Waiting']) :
        ok ? t(['완료', 'Met']) : t(['조정 필요', 'Adjust']));
      row.dataset.status = String(ok);
    });
    end.hidden = !view.complete;
    result.textContent = view.complete ? t(['배치 점수', 'Layout score']) + ' ' + game.result.score + '/100' : '';
  }
  render();
  if (game.tour()?.visitor.active) startVisit();
  return () => {
    closePractice?.();
    closeVisit?.();
    done = true;
    home.remove();
  };
}
