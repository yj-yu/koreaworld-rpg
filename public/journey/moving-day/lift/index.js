import { el, group, announce, selected } from '../elements.js';
import { practiceRoom, lesson, practiceAction } from './practice.js';
import { stage, width } from './levels.js';
import { pick, preview, loadSize, result, sortYard } from './game.js';
import { edit, replay, restore, fresh } from './journal.js';
import { plannedTrip } from './guide.js';
import { labels, reasons } from './labels.js';
import { control, facade, number } from './facade.js';

const metric = (label, value) => group('lf-meter', el('span', '', label), el('b', '', value));
const numbers = list => list.map(number).join(' ');

function ledger(scene, state, t) {
  const line = (label, ids, used, total) => group('lf-ledger',
    metric(label, used + '/' + total), el('strong', '', numbers(ids) || t.empty));
  return group('lf-storage',
    line(t.lift, state.cargo, loadSize(scene, state.cargo), scene.slots),
    line(t.yard, state.yard, state.yard.length, scene.yard));
}

function detail(scene, state, ctx, move) {
  const { t, key, name } = ctx;
  const item = scene.boxes.find(box => pick(box.id) === key);
  const lines = [];
  if (item) {
    lines.push([number(item.id), name(item.name), t.slots, item.size, item.direct ? '★ ' + t.direct : ''].join(' '));
  }
  if (move.blocked) {
    lines.push(name(reasons[move.blocked]));
    if (move.blocked === 'yard' || move.blocked === 'direct') {
      lines.push(t.needed + ' ' + number(sortYard(state).delivered));
    }
  } else if (move.next) {
    const next = move.next;
    lines.push([t.time, '+' + (next.clock - state.clock), t.waiting, move.waiting].join(' '));
    if (key === 'unload') {
      lines.push(t.sent + ' +' + (next.delivered - state.delivered));
      if (next.yard.length) lines.push(t.yard + ' ' + numbers(next.yard));
    }
    if (key === 'shift') lines.push(t.bay + ' ' + (next.bay ? t.right : t.left));
  }
  return lines.join(' / ');
}

function summary(scene, state, t) {
  const done = result(scene, state);
  return group('lf-end',
    el('h3', '', t.done),
    group('lf-stats', metric(t.score, done.score), metric(t.time, state.clock),
      metric(t.runs, state.runs), metric(t.shifts, state.parked),
      metric(t.peak, state.peak), metric(t.waiting, state.waits)),
    control('finish', t.finish, false, 'lf-primary'));
}

export function mount({ root, english, level, save, data, finish, exit }) {
  const name = pair => pair[english ? 1 : 0];
  const t = Object.fromEntries(Object.entries(labels).map(([k, pair]) => [k, name(pair)]));
  let room, frame;
  let scene = stage(level, data?.night === true);
  let log = restore(scene, data);
  let state = replay(scene, log || fresh(scene));
  let key = '', hint = '', message = log && data ? t.saved : '';
  let ask = false, active = true, rules = false, failed = false;
  const wrap = el('section', 'md-lift');
  const body = group('lf-main');
  const live = announce(el('p', 'lf-announce'));
  wrap.append(body, live);
  root.replaceChildren(wrap);

  function persist(next) {
    log = next;
    state = replay(scene, log);
    key = hint = message = '';
    ask = false;
    try {
      failed = save(log) === false;
    } catch {
      failed = true;
    }
  }

  function describe(cmd) {
    if (cmd === 'shift') return t.change;
    if (cmd === 'unload') return t.unload;
    const box = scene.boxes.find(b => pick(b.id) === cmd);
    return box ? number(box.id) : '';
  }

  function run(cmd) {
    const move = preview(scene, state, cmd);
    if (!move.next) return;
    persist(edit(scene, log, cmd));
    message = describe(cmd) + ' / ' + t.time + ' ' + state.clock;
  }

  function choose(cmd) {
    if (key === cmd && preview(scene, state, cmd).next) run(cmd);
    else key = cmd;
  }

  function click(event) {
    const button = event.target.closest('button[data-action]');
    if (!active || !button || button.disabled || !wrap.contains(button)) return;
    const cmd = button.dataset.action;
    if (cmd === 'practice') {
      room = practiceRoom();
      frame = lesson(room);
      paintLesson();
      return;
    }
    if (frame) {
      if (cmd === 'close-practice') {
        frame = room = null;
        paint('practice');
      } else {
        frame = practiceAction(room, frame, cmd);
        paintLesson();
      }
      return;
    }
    if (cmd === 'exit') {
      active = false;
      exit();
      return;
    }
    if (cmd === 'finish' && result(scene, state)) {
      active = false;
      finish(result(scene, state));
      return;
    }
    message = hint = '';
    if (cmd === 'restart') persist(fresh(scene));
    else if (cmd === 'reset') ask = true;
    else if (cmd === 'cancel') ask = false;
    else if (cmd === 'rules') rules = !rules;
    else if (cmd === 'day' || cmd === 'night') {
      scene = stage(level, cmd === 'night');
      persist(fresh(scene));
    } else if (cmd === 'undo' || cmd === 'redo') persist(edit(scene, log, cmd));
    else if (cmd === 'hint') {
      const plan = plannedTrip(scene, state);
      if (plan.length) {
        key = plan[0].key;
        hint = t.plan + ' ' + plan.map(m => describe(m.key)).join(' → ') +
          ' / ' + t.total + ' ' + (plan[plan.length - 1].at - state.clock);
      }
    } else if (cmd === 'go') run(key);
    else choose(cmd);
    paint(cmd);
  }

  function paintLesson() {
    const { state, key, index, total, expected, instruction, move, ready } = frame;
    const ctx = { t, name, key };
    const title = group('lf-top', el('h3', '', t.practice + ' ' + Math.min(total, index + 1) + '/' + total),
      control('close-practice', t.leave));
    const step = expected ? name(instruction) : t.graduated;
    const text = key && !ready && !move.blocked ? t.other : detail(room, state, ctx, move);
    const panel = group('lf-console',
      ledger(room, state, t),
      expected && group('lf-choices',
        selected(control('unload', t.unload), key === 'unload'),
        selected(control('shift', t.change), key === 'shift')),
      group('lf-info', el('strong', '', step), text && el('p', ready ? 'lf-tip' : 'lf-alert', text)),
      expected ? control('go', t.do, !ready, 'lf-primary') : control('again', t.reset));
    const board = facade(room, state, ctx, move.path || []);
    body.replaceChildren(title, el('p', 'lf-tip', t.safe), group('lf-play', board, panel),
      group('lf-row', control('previous', t.previous, !index),
        metric(t.truck, state.delivered + '/' + room.boxes.length),
        metric(t.reach, '±' + room.range)));
    live.textContent = [step, text, t.truck, state.delivered].join(' ');
    const buttons = [...body.querySelectorAll('button[data-action]')];
    const find = cmd => buttons.find(b => b.dataset.action === cmd);
    const target = find(expected) || find('close-practice');
    target.classList.add('lf-coach');
    target.focus({ preventScroll: true });
  }

  function play() {
    const ctx = { name, t, key };
    const move = key ? preview(scene, state, key) : {};
    const caption = detail(scene, state, ctx, move);
    const tip = hint || (key ? '' : name(scene.tip));
    const swap = log.commands[log.cursor - 1] === 'shift';
    const command = key.startsWith('pick:') ? t.take + ' ' + describe(key) : describe(key);
    const controls = group('lf-console',
      ledger(scene, state, t),
      group('lf-choices',
        selected(control('unload', t.unload), key === 'unload'),
        selected(control(swap ? 'undo' : 'shift', swap ? t.cancelShift : t.change), key === 'shift'),
        control('hint', t.hint)),
      group('lf-info', tip && el('p', 'lf-tip', tip), caption && el('p', move.blocked ? 'lf-alert' : '', caption)),
      control('go', command ? t.do + ' / ' + command : t.take, !move.next, 'lf-primary'));
    live.textContent = [message, tip, caption].filter(Boolean).join(' ');
    return group('lf-play', facade(scene, state, ctx, move.path || []), controls);
  }

  function paint(focus) {
    const top = group('lf-top', el('h3', '', name(scene.title)), control('exit', t.exit));
    const nodes = [top];
    live.textContent = '';
    if (!log || ask) {
      nodes.push(el('p', 'lf-alert', log ? t.ask : t.corrupt),
        group('lf-row', control('restart', t.reset), log && control('cancel', t.cancel)));
    } else {
      const complete = result(scene, state);
      const mode = scene.night ? t.night : t.day;
      const next = sortYard(state).delivered;
      const header = group('lf-row', el('strong', '', mode),
        log.commands.length === 0 && control(scene.night ? 'day' : 'night', scene.night ? t.day : t.night),
        !complete && control('practice', t.practice),
        selected(control('rules', t.rules), rules));
      nodes.push(header);
      if (rules) {
        nodes.push(group('lf-rules', ...[t.handover, t.route, t.timing].map(p => el('p', '', p))));
      }
      if (complete) {
        nodes.push(summary(scene, state, t));
        live.textContent = t.done + ' ' + t.score + ' ' + complete.score;
      } else {
        nodes.push(el('p', 'lf-goal', t.goal),
          group('lf-stats',
            metric(t.truck, state.delivered + '/' + scene.boxes.length),
            metric(t.next, next === scene.boxes.length ? "✓" : number(next)),
            metric(t.time, state.clock + '/' + scene.target),
            metric(t.reach, '±' + scene.range)),
          play());
        if (scene.night) nodes.push(el('p', 'lf-tip', t.nightGoal));
      }
      nodes.push(group('lf-row',
        control('undo', t.undo, !log.cursor), control('redo', t.redo, log.cursor === log.commands.length),
        control('reset', t.reset, !log.commands.length)));
    }
    if (failed) nodes.push(el('p', 'lf-alert', t.failed));
    body.replaceChildren(...nodes);
    if (!focus) return;
    const buttons = [...body.querySelectorAll('button:not(:disabled)')];
    const find = action => buttons.find(button => button.dataset.action === action);
    const target = find('finish') || find('cancel') || find(focus) || find('go') ||
      find(pick(sortYard(state).delivered)) || find('unload') || find('exit');
    target?.focus({ preventScroll: true });
  }

  // Tab reaches every action. Arrow keys additionally move between
  // nearby occupied windows, skipping glass, walls and empty bays.
  function navigate(event) {
    const origin = event.target.dataset.cell;
    if (origin == null || !active || event.altKey || event.metaKey || event.ctrlKey) return;
    const axis = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (!Object.hasOwn(axis, event.key)) return;
    const [dx, dy] = axis[event.key];
    let next, best = Infinity;
    for (const node of body.querySelectorAll('button[data-cell]')) {
      const cell = Number(node.dataset.cell);
      const x = cell % width - origin % width;
      const y = Math.floor(cell / width) - Math.floor(origin / width);
      const forward = x * dx + y * dy;
      const lateral = Math.abs(y * dx - x * dy);
      const cost = forward + lateral * width;
      if (forward > 0 && cost < best) {
        next = node;
        best = cost;
      }
    }
    event.preventDefault();
    next?.focus();
  }

  wrap.addEventListener('keydown', navigate);
  wrap.addEventListener('click', click);
  paint();
  return () => {
    active = false;
    wrap.removeEventListener('keydown', navigate);
    wrap.removeEventListener('click', click);
    wrap.remove();
  };
}
