import { actions, clock, served, tickSeconds } from './engine.js';
import { gapIssue, peakLoad } from './analysis.js';
import { lane } from './lane.js';

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = 'td-' + className;
  if (text != null) node.textContent = text;
  return node;
}

export function group(name, ...items) {
  const node = el('div', name);
  node.append(...items.filter(Boolean));
  return node;
}

export function button(key, text, disabled = false, kind) {
  const b = el('button', 'btn', text);
  if (kind) b.classList.add('td-' + kind);
  b.type = 'button';
  b.disabled = disabled;
  b.dataset.dispatch = key;
  return b;
}

export function toggle(key, text, selected, disabled = false) {
  const b = button(key, text, disabled);
  b.setAttribute('aria-pressed', String(selected));
  return b;
}

export function table(caption, columns, rows) {
  const node = el('table', 'table');
  node.append(el('caption', '', caption));
  const head = el('thead');
  const labels = el('tr');
  for (const text of columns) {
    const cell = el('th', '', text);
    cell.scope = 'col';
    labels.append(cell);
  }
  head.append(labels);
  const body = el('tbody');
  for (const row of rows) {
    const cells = el('tr');
    row.forEach((value, i) => {
      const cell = el(i ? 'td' : 'th');
      if (!i) cell.scope = 'row';
      if (typeof value === 'object') cell.append(value);
      else cell.textContent = value;
      cells.append(cell);
    });
    body.append(cells);
  }
  node.append(head, body);
  return group('scroll', node);
}

export const code = i => 'ABCD'[i];
export const sec = (ticks, t) => ticks == null ? '-' : ticks * tickSeconds + t.sec;
export const signed = number => number > 0 ? '+' + number : String(number);
export const actionName = (key, t) => key === 'go' ? t.now : t[key];

export function markText(label, value, flag = false) {
  const item = el('span', flag ? 'warn' : 'value');
  item.append(el('span', '', label + ' '), el('b', '', (flag ? '! ' : '') + value));
  return item;
}

export function goalLine(scene, state, t) {
  const [min, max] = scene.gap;
  return group('goals',
    markText(t.boarded, served(state) + '/' + scene.total, state.bus === scene.fleet.length && served(state) < scene.total),
    markText(t.interval, min * tickSeconds + '~' + sec(max, t),
      Boolean(gapIssue(scene, state.shortest) || gapIssue(scene, state.longest))),
    markText(t.longest, sec(state.wait, t) + '/' + sec(scene.wait, t), state.wait > scene.wait),
    markText(t.total, sec(state.delay, t) + '/' + sec(scene.budget, t), state.delay > scene.budget));
}

function station(scene, stop, ctx) {
  const { name, t } = ctx;
  const i = stop.stop;
  const caption = code(i) + ' ' + name(scene.stops[i]);
  const counts = i < 3 ? t.boarded + ' +' + stop.boarded : t.alight + ' ' + stop.alight;
  const report = stop.left ? t.left + ' ' + stop.left :
    stop.dwell ? t.extra + ' +' + sec(stop.dwell, t) : '';
  return group('station', el('strong', '', caption), el('span', 'clock', clock(scene, stop.time)),
    el('span', '', counts), report && el('span', 'warn', report));
}

export function diagram(scene, trip, ctx) {
  const { name, t } = ctx;
  const description = trip.stops.map(stop =>
    [name(scene.stops[stop.stop]), clock(scene, stop.time), t.boarded, stop.boarded,
      t.left, stop.left, t.onboard, stop.riders].join(' ')).join('. ');
  const animation = lane(scene, trip, description);
  const stations = group('stations', ...trip.stops.map(stop => station(scene, stop, ctx)));
  const section = group('map', animation.svg, stations);
  const recap = group('facts',
    markText(t.gap, sec(trip.gap, t), Boolean(gapIssue(scene, trip.gap))),
    markText(t.delay, '+' + sec(trip.delay, t)),
    markText(t.peak, peakLoad(trip) + '/' + trip.bus.seats),
    markText(t.left, trip.missed, trip.missed > 0));
  return { animation, section: group('projection', section, recap) };
}

export function choices(scene, state, chosen, t) {
  const options = group('choices');
  options.setAttribute('role', 'group');
  options.setAttribute('aria-label', t.direction);
  for (const [index, action] of actions.entries()) {
    if (!scene.tokens && action.pass) continue;
    const item = toggle('choice-' + action.key, actionName(action.key, t), action.key === chosen,
      state.tokens < action.pass);
    item.setAttribute('aria-keyshortcuts', String(index + 1));
    options.append(item);
  }
  return options;
}

export function handover(scene, trip, t) {
  return group('line',
    el('strong', '', t.bus + ' ' + trip.next.bus + ' / ' + scene.fleet.length),
    markText(t.ready, clock(scene, trip.bus.ready)),
    markText(t.due, clock(scene, trip.bus.due)));
}

export function rulebook(scene, t) {
  const lines = [t.intro, t.ordering, t.boarding, t.crowd + ' ' + scene.crowd,
    t.spacing, scene.tokens && t.priority, t.scoring, t.keyboard];
  return group('rules', ...lines.filter(Boolean).map(text => el('p', '', text)));
}
