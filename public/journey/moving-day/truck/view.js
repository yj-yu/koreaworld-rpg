import { balance, counterweights, drop, readyToDrive, exposed, pressure, room, size, waiting } from './engine.js';

export function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function button(action, text, className) {
  const el = element('button', className, text);
  el.type = 'button';
  el.dataset.action = action;
  return el;
}

function place(el, x, y, w, h, height) {
  el.style.gridColumn = (x + 1) + ' / span ' + w;
  el.style.gridRow = (height - y - h + 1) + ' / span ' + h;
}

function itemButton(box, action, t) {
  const el = button(action + box.id, undefined, 'mt-item mt-room' + box.room);
  el.append(element('strong', '', box.id + ' / ' + box.room));
  el.setAttribute('aria-label', box.id + ' ' + t(box.name) + ', ' + t(['순서', 'Room order']) + ' ' + box.room);
  return el;
}

function meter(state, t) {
  const { center, offset, good } = balance(state);
  const { width, tolerance } = state.move;
  const el = element('div', good ? 'mt-meter' : 'mt-meter mt-error');
  const bar = element('div', 'mt-track');
  const target = element('div', 'mt-target');
  const cursor = element('div', 'mt-cursor');
  target.style.width = (200 * tolerance / width) + '%';
  cursor.style.left = (100 * center / width) + '%';
  bar.append(target, cursor);
  el.append(bar, element('span', '', [
    t(['무게 중심', 'Balance']), offset.toFixed(2), '/', '±' + tolerance,
    good ? '✓' : t(['조정 필요', 'Adjust'])
  ].join(' ')));
  return el;
}

export function truck(state, selected, turned, advised, t) {
  const { move, deck, phase } = state;
  const wrap = element('div', 'mt-truck');
  const board = element('div', 'mt-bed');
  board.style.gridTemplateRows = 'repeat(' + move.height + ', var(--mt-cell))';
  const ready = exposed(state);
  const { loads } = pressure(deck, move.width);
  for (let x = 0; x < move.width; x++) {
    for (let y = 0; y < move.height; y++) {
      const cell = element('div', y < move.floor[x] ? 'mt-wheel' : 'mt-empty');
      cell.setAttribute('aria-hidden', 'true');
      place(cell, x, y, 1, 1, move.height);
      board.append(cell);
    }
  }
  for (const b of deck) {
    const el = itemButton(b, 'box-', t);
    place(el, b.x, b.y, b.w, b.h, move.height);
    if (phase === 'load' || phase === 'stop') {
      const load = Math.ceil(loads.get(b.id) * 10) / 10;
      const reading = load + '/' + b.limit;
      el.append(element('small', '', reading));
      el.setAttribute('aria-label', el.getAttribute('aria-label') + ', ' + t(['뚜껑 하중', 'Lid load']) + ' ' + reading);
    } else {
      if (ready.includes(b)) {
        const direct = b.room === room(state);
        el.append(element('small', '', direct ? '↑' : '↗'));
        el.setAttribute('aria-label', el.getAttribute('aria-label') + ', ' + (direct ? t(['배달', 'Deliver']) : t(['임시 보관', 'Stage'])));
      } else {
        el.classList.add('mt-covered');
        el.setAttribute('aria-label', el.getAttribute('aria-label') + ', ' + t(['가려짐', 'Covered']));
      }
    }
    if (advised === 'u' + b.id) el.classList.add('mt-glow');
    board.append(el);
  }
  wrap.append(board);
  if (phase === 'load') {
    if (selected) {
      const columns = element('div', 'mt-columns');
      for (let x = 0; x < move.width; x++) {
        const valid = drop(state, selected.id, x, turned).state;
        const el = button('drop-' + x, (valid ? '↓ ' : '× ') + (x + 1), valid ? 'mt-ok' : '');
        if (advised?.endsWith(String(x))) el.classList.add('mt-glow');
        el.setAttribute('aria-label', t(['시작 칸', 'Starting lane']) + ' ' + (x + 1)
          + ' ' + (valid ? t(['가능', 'Available']) : t(['불가', 'Blocked'])));
        columns.append(el);
      }
      wrap.append(columns);
    }
    if (!readyToDrive(state)) wrap.append(meter(state, t));
  }
  return wrap;
}

export function stock(state, selected, turned, t) {
  const panel = element('div', 'mt-stock');
  const { w, h } = size(selected, turned);
  const row = element('div', 'mt-row');
  const detail = element('div', 'mt-detail');
  detail.append(element('strong', '', selected.id + ' ' + t(selected.name) + '  ' + w + '×' + h));
  detail.append(element('span', '', t(['무게', 'Weight']) + ' ' + selected.weight
    + ' / ' + t(['한도', 'Lid limit']) + ' ' + selected.limit));
  if (selected.strap != null) {
    detail.append(element('span', 'mt-strap', t(['고정띠 칸', 'Strap lane']) + ' ' + (selected.strap + 1)));
  }
  const turn = button('turn', '↻ ' + t(['회전', 'Turn']));
  turn.disabled = !selected.turns;
  turn.setAttribute('aria-pressed', String(turned));
  row.append(detail, turn);
  const items = element('div', 'mt-list');
  for (const piece of waiting(state)) {
    const el = itemButton(piece, 'pick-', t);
    const active = selected.id === piece.id;
    el.setAttribute('aria-pressed', String(active));
    el.append(element('span', '', t(piece.name)));
    const shape = size(piece, active && turned);
    const dimensions = shape.w + '×' + shape.h + (piece.turns ? ' ↻' : '');
    el.append(element('small', '', dimensions));
    if (piece.strap != null) {
      const label = t(['고정띠', 'Strap']) + ' ' + (piece.strap + 1);
      el.append(element('small', 'mt-strap', label));
      el.setAttribute('aria-label', el.getAttribute('aria-label') + ', ' + label);
    }
    el.setAttribute('aria-label', el.getAttribute('aria-label') + ', ' + dimensions);
    items.append(el);
  }
  panel.append(row, items);
  return panel;
}

export function staging(state, advised, t) {
  const el = element('div', 'mt-stock');
  el.append(element('strong', '', t(['임시 자리', 'Staging bay']) + ' ' + state.staged.length + '/' + state.move.bays));
  const items = element('div', 'mt-list');
  for (const box of state.staged) {
    const cell = itemButton(box, 'box-', t);
    cell.append(element('span', '', t(box.name)));
    if (advised === 'u' + box.id) cell.classList.add('mt-glow');
    items.append(cell);
  }
  el.append(items);
  const list = element('ol', 'mt-manifest');
  for (const box of state.move.pieces) {
    const done = state.delivered.some(b => b.id === box.id);
    const line = element('li', done ? 'mt-delivered' : '', box.id + ' ' + t(box.name) + (done ? ' ✓' : ''));
    list.append(line);
  }
  el.append(list);
  return el;
}

export function itinerary(state, t) {
  const el = element('div', 'mt-route');
  state.move.rooms.forEach((name, i) => {
    const leg = element('span', 'mt-room' + (i + 1), (i + 1) + ' ' + t(name));
    if ((state.phase === 'unload' || readyToDrive(state)) && room(state) === i + 1) leg.setAttribute('aria-current', 'step');
    el.append(leg);
  });
  return el;
}

// Predict all five possible offsets before committing the departure.
// This doubles as a readable table for players who cannot use colour.
export function dispatch(state, advised, t) {
  const { move } = state;
  const next = room(state);
  const el = element('div', 'mt-dispatch');
  el.append(element('h4', '', t(['다음 정류장', 'Next stop']) + ' ' + next + ' / ' + t(move.rooms[next - 1])));
  el.append(element('p', '', t(['평형추를 놓을 칸을 누르면 출발해요.', 'Tap a counterweight lane to depart.'])));
  const status = element('div', 'mt-ballast');
  status.append(element('span', '', t(['평형추 무게', 'Counterweight']) + ' ' + move.ballast));
  status.append(element('span', '', t(['허용 범위', 'Target']) + ' ±' + move.tolerance));
  el.append(status);
  const options = element('div', 'mt-lanes');
  const placements = counterweights(state);
  for (const { lane, offset, good } of placements) {
    const key = 'd' + lane;
    const option = button('drive-' + lane, undefined, good ? 'mt-ok' : '');
    const marker = good ? '✓' : '×';
    option.append(element('strong', '', (lane + 1) + ' ' + marker), element('small', '', offset.toFixed(3)));
    option.setAttribute('aria-label', [
      t(['평형추 칸', 'Counterweight lane']), lane + 1, t(['무게 중심', 'Balance']),
      offset.toFixed(3), good ? t(['출발 가능', 'Ready to leave']) : t(['범위 밖', 'Outside target'])
    ].join(' '));
    if (advised === key) option.classList.add('mt-glow');
    options.append(option);
  }
  el.append(options);
  if (!placements.some(p => p.good)) {
    el.append(element('p', 'mt-error', t(['균형을 맞출 수 없어요. 되돌려서 짐 배치나 임시 보관 순서를 바꿔 보세요.',
      'No safe lane. Undo and change the load or the staging order.'])));
  }
  if (state.staged.length) {
    el.append(element('p', '', t(['중앙 선반', 'Centre rack']) + ' / ' + state.staged.map(b => t(b.name)).join(', ')));
  }
  if (state.departures?.length) {
    el.append(element('p', '', t(['이전 평형추 칸', 'Previous lanes']) + ' / ' + state.departures.map(x => x + 1).join(' → ')));
  }
  return el;
}
