import { clock, slot, maxSession } from './shifts.js';
import { build, busName, portName, report } from './timeline.js';
import { dutyIssue } from './engine.js';

export function el(tag, cls, text) {
  const item = document.createElement(tag);
  if (cls) item.className = 'dp-' + cls;
  if (text != null) item.textContent = text;
  return item;
}

export function group(cls, ...nodes) {
  const box = el('div', cls);
  box.append(...nodes.filter(Boolean));
  return box;
}

export function button(key, label, disabled = false, kind = '') {
  const item = el('button', 'button', label);
  item.type = 'button';
  item.dataset.depot = key;
  if (kind) item.classList.add('dp-' + kind);
  item.disabled = disabled;
  return item;
}

export function selected(item, value) {
  item.setAttribute('aria-pressed', String(value));
  return item;
}

export const minutes = (seconds, t) => seconds / 60 + t.minute;
const stat = (title, text) => group('pair', el('span', '', title), el('strong', '', text));

function blockLabel(scene, tile, i, t) {
  const text = { charge: t.port, trip: t.duty, plug: t.fleet, closed: t.blocked, late: t.held };
  const label = tile ? [text[tile.kind], tile.text, tile.planned ? t.planned : ''].join(' ') : t.empty;
  return clock(scene, i * slot) + ' ' + label;
}

export function chart(scene, record, proposal, t) {
  const panel = group('chart');
  const list = build(scene, record, proposal);
  panel.style.setProperty('--dp-columns', scene.horizon);
  const axis = group('axis', el('span', '', ''));
  for (let i = 0; i < scene.horizon; i++) axis.append(el('span', '', i));
  panel.append(axis);
  for (const row of list) {
    const strip = group('strip', el('b', '', row.label));
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', (row.type === 'bus' ? t.fleet : t.port) + ' ' + row.label);
    row.tiles.forEach((tile, i) => {
      const cell = el('span', tile?.kind || 'vacant', tile?.first ? tile.text : '');
      if (tile?.planned) cell.classList.add('dp-preview');
      if (tile?.first) cell.classList.add('dp-first');
      if (tile?.last) cell.classList.add('dp-last');
      cell.title = blockLabel(scene, tile, i, t);
      cell.setAttribute('role', 'img');
      cell.setAttribute('aria-label', cell.title);
      strip.append(cell);
    });
    panel.append(strip);
  }
  const labels = group('line', el('span', '', '0 = ' + clock(scene, 0)), el('span', '', t.slot + ' = ' + minutes(slot, t)),
    el('span', '', clock(scene, scene.horizon * slot)));
  const legend = group('key', el('span', 'trip', t.duty), el('span', 'charge', t.charge),
    el('span', 'planned', t.planned), el('span', 'closed', t.blocked));
  return group('timeline', labels, panel, legend);
}

export function tripInfo(scene, duty, ctx) {
  const { name, t } = ctx;
  const clockRange = clock(scene, duty.depart) + ' → ' + clock(scene, duty.returnAt);
  return group('summary',
    group('line', el('strong', '', t.duty + ' ' + (duty.id + 1) + '/' + scene.duties.length +
      '  ' + name(duty.stop)), el('span', 'time', clockRange)),
    group('line', stat(t.cost, duty.cost), stat(t.reserve, scene.reserve),
      stat(t.needed, duty.cost + scene.reserve), duty.large && el('b', 'warn', t.only)));
}

function battery(remaining, capacity, reserve) {
  const bar = group('battery');
  bar.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < capacity; i++) {
    const color = i >= remaining ? 'spent' : i < reserve ? 'reserve' : 'power';
    bar.append(el('i', color));
  }
  return bar;
}

export function fleet(scene, state, selection, ctx) {
  const { t } = ctx;
  const groupBox = group('fleet');
  for (const bus of scene.fleet) {
    const b = selected(button('bus-' + bus.id, '', false, 'vehicle'), bus.id === selection.bus);
    const { ready, energy } = state.buses[bus.id];
    const blocked = dutyIssue(scene, state, bus.id);
    const title = busName(bus.id) + (bus.large ? ' ' + t.large : '');
    b.append(el('strong', '', title),
      battery(energy, bus.capacity, scene.reserve),
      el('span', '', t.energy + ' ' + energy + '/' + bus.capacity),
      el('span', blocked ? 'warn' : 'ready', clock(scene, ready)));
    b.setAttribute('aria-label', [t.fleet, title, t.energy, energy + '/' + bus.capacity, t.ready, clock(scene, ready)].join(' '));
    groupBox.append(b);
  }
  return groupBox;
}

export function ports(scene, selectedPort, span, t) {
  const row = group('row');
  row.append(selected(button('none', t.none), selectedPort === -1));
  for (const port of scene.ports) {
    row.append(selected(button('port-' + port.id, portName(port.id) + '  +' + port.rate), selectedPort === port.id));
  }
  if (selectedPort === -1) return row;
  const durations = group('row');
  for (let i = 1; i <= maxSession; i++) {
    durations.append(selected(button('span-' + i, minutes(i * slot, t)), i === span));
  }
  return group('pick', row, durations);
}

export function starts(scene, command, list, t) {
  const row = group('times');
  for (const candidate of list) {
    if (candidate.port === command.port && candidate.slots === command.slots) {
      const index = candidate.start;
      row.append(selected(button('start-' + index, index + '  ' + clock(scene, index * slot)), index === command.start));
    }
  }
  return row.childElementCount ? group('pick', el('span', 'dim', t.start), row) : null;
}

export function describe(scene, command, t) {
  const { bus, port, start, slots } = command;
  if (port === -1) return busName(bus) + ' / ' + t.none;
  return [busName(bus), portName(port), clock(scene, start * slot), minutes(slots * slot, t)].join(' / ');
}

function grid(caption, headings, rows) {
  const node = el('table', 'grid');
  node.append(el('caption', '', caption));
  const head = el('thead'), body = el('tbody');
  const titles = el('tr');
  for (const label of headings) titles.append(el('th', '', label));
  head.append(titles);
  for (const row of rows) {
    const line = el('tr');
    row.forEach((value, i) => {
      const cell = el(i ? 'td' : 'th');
      if (typeof value === 'object') cell.append(value);
      else cell.textContent = value;
      line.append(cell);
    });
    body.append(line);
  }
  node.append(head, body);
  return group('scroll', node);
}

export function roster(scene, record, ctx) {
  const { t, name } = ctx;
  const rows = scene.duties.map(job => {
    const turn = record.turns[job.id];
    const start = turn ? button('revise-' + job.id, busName(turn.command.bus)) : '-';
    if (turn) start.setAttribute('aria-label', t.revise + ' ' + (job.id + 1));
    return [
      (job.id + 1) + (job.id === record.state.turn ? ' ◀' : ''),
      name(job.stop) + (job.large ? ' / ' + t.large : ''),
      clock(scene, job.depart), clock(scene, job.returnAt), job.cost, start
    ];
  });
  return group('roster',
    grid(t.schedule, [t.duty, t.place, t.departure, t.returns, t.cost, t.fleet], rows),
    record.turns.length && el('p', 'dim', t.revise + ' → ' + t.fleet));
}

export function audit(scene, record, compare, t) {
  const reportData = report(scene, record);
  const rows = reportData.buses.map((bus, id) => [
    busName(id), bus.turns, bus.initial, bus.charged, bus.spent, bus.energy
  ]);
  const ports = reportData.ports.map((port, id) => [
    portName(id), minutes(port.duration, t), port.added, port.lost
  ]);
  return group('audit',
    group('line', stat(t.best, minutes(compare.best, t)), stat(t.other, minutes(compare.other, t))),
    el('p', 'dim', compare.conflict ? t.conflict + ' ' + (compare.conflict.duty + 1) : t.compatible),
    grid(t.ledger, [t.fleet, t.duty, t.energy, t.added, t.cost, t.after], rows),
    grid(t.ports, [t.port, t.length, t.added, t.waste], ports));
}
