import { shift } from './shifts.js';
import { dutyIssue, idle, inspect, sessions, result } from './engine.js';
import { fresh, restore, read, assign, seek } from './journal.js';
import { guide } from './solver.js';
import { compare } from './timeline.js';
import { copy, reasons } from './copy.js';
import {
  el, group, button, selected, chart, tripInfo, fleet, ports, starts, describe, roster, audit, minutes
} from './view.js';
import { styles } from './styles.js';

function firstChoice(scene, state) {
  const candidates = scene.fleet.filter(bus => !dutyIssue(scene, state, bus.id));
  const ready = candidates.find(bus => inspect(scene, state, idle(bus.id)).next);
  return idle(ready?.id ?? candidates[0]?.id ?? 0);
}

function firstSpace(scene, state, command) {
  const list = sessions(scene, state, command.bus);
  return list.find(c => c.port === command.port && c.slots === command.slots) || { ...command, start: 0 };
}

function energyText(turn, t) {
  if (!turn.job) return '';
  return [t.energy, turn.before, '+', turn.added, '−', turn.job.cost,
    '=', turn.after].join(' ');
}

export function mount({ root, level, hold = false, en, data, save, finish, exit }) {
  const name = pair => pair[en ? 1 : 0];
  const t = Object.fromEntries(Object.entries(copy).map(([key, pair]) => [key, name(pair)]));
  const ctx = { name, t };
  const scene = shift(level, hold);
  let journal = restore(scene, data);
  let record = read(scene, journal || fresh(scene));
  let choice = firstChoice(scene, record.state);
  let hint = null, comparison = null;
  let active = true, schedule = false, help = false, reset = false, failed = false;
  const wrap = el('section');
  wrap.className = 'ts-depot';
  const body = group('body');
  const live = el('p', 'live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  wrap.append(el('style', '', styles), body, live);
  root.replaceChildren(wrap);

  function persist(next) {
    journal = next;
    record = read(scene, journal);
    choice = firstChoice(scene, record.state);
    comparison = hint = null;
    reset = false;
    try {
      failed = save(next) === false;
    } catch {
      failed = true;
    }
  }

  function recommend() {
    hint = guide(scene, record);
    if (hint && !hint.undo && hint.commands.length) choice = hint.commands[0];
  }

  function change(key) {
    hint = null;
    const [kind, value] = key.split('-');
    const id = Number(value);
    if (kind === 'bus') choice = idle(id);
    else if (kind === 'none') choice = idle(choice.bus);
    else if (kind === 'start') choice = { ...choice, start: id };
    else if (kind === 'port') choice = firstSpace(scene, record.state, { ...choice, port: id, slots: choice.slots || 1 });
    else if (kind === 'span') choice = firstSpace(scene, record.state, { ...choice, slots: id });
  }

  function command(key) {
    if (key === 'exit') {
      active = false;
      exit();
      return;
    }
    const completed = result(scene, record.state);
    if (key === 'finish' && completed) {
      active = false;
      finish(completed);
      return;
    }
    if (key === 'help') help = !help;
    else if (key === 'schedule') schedule = !schedule;
    else if (key === 'reset') reset = true;
    else if (key === 'cancel') reset = false;
    else if (key === 'restart') persist(fresh(scene));
    else if (key === 'hint') recommend();
    else if (key === 'rewind' && hint?.undo) {
      persist(seek(journal, journal.cursor - hint.undo));
      recommend();
    } else if (key === 'undo' || key === 'redo') {
      persist(seek(journal, journal.cursor + (key === 'undo' ? -1 : 1)));
    } else if (key.startsWith('revise-')) {
      persist(seek(journal, Number(key.slice(7))));
      schedule = false;
    } else if (key === 'go') {
      const usePlan = hint && !hint.undo;
      const next = assign(scene, journal, choice);
      if (next === journal) return;
      persist(next);
      if (usePlan && !result(scene, record.state)) recommend();
    } else change(key);
    paint(key);
  }

  function planning() {
    if (!hint) return null;
    if (hint.undo) return group('advice', el('p', '', t.stuck),
      button('rewind', t.recover + ' (' + hint.undo + ')', false, 'primary'));
    return group('advice',
      el('strong', '', t.plan + ' / ' + describe(scene, choice, t)),
      el('span', 'dim', t.total + ' ' + minutes(hint.state.duration, t)));
  }

  function controls(turn) {
    const state = record.state;
    let warning = turn.blocked ? name(reasons[turn.blocked]) : '';
    if (turn.short) warning += ' ' + turn.short;
    const message = energyText(turn, t);
    const current = describe(scene, choice, t);
    live.textContent = [t.duty, state.turn + 1, current, message, warning, hint?.undo ? t.stuck : ''].join(' ');
    const list = choice.port >= 0 ? sessions(scene, state, choice.bus) : [];
    return group('controls',
      fleet(scene, state, choice, ctx),
      ports(scene, choice.port, choice.slots, t),
      choice.port >= 0 && starts(scene, choice, list, t),
      group('estimate', message && el('strong', '', message),
        turn.waste && el('span', 'dim', t.waste + ' ' + turn.waste),
        warning && el('span', 'warn', warning)),
      planning(),
      group('row', button('hint', t.hint), button('go', t.assign, !turn.next, 'primary')));
  }

  function shiftPanel() {
    const duty = scene.duties[record.state.turn];
    const turn = inspect(scene, record.state, choice);
    return group('layout',
      group('left', tripInfo(scene, duty, ctx), chart(scene, record, turn, t),
        !journal.cursor && el('p', 'dim', name(scene.hint))),
      controls(turn));
  }

  function end() {
    comparison ??= compare(scene, record);
    live.textContent = t.won + ' ' + t.total + ' ' + minutes(record.state.duration, t);
    return group('end',
      group('line', el('h3', '', t.won), button('finish', t.finish, false, 'primary')),
      chart(scene, record, null, t),
      audit(scene, record, comparison, t));
  }

  function paint(key) {
    const nodes = [group('line', el('h3', '', name(scene.title)), button('exit', t.exit))];
    if (!journal || reset) {
      nodes.push(el('p', 'warn', journal ? t.ask : t.damaged),
        group('row', button('restart', t.restart), journal && button('cancel', t.cancel)));
    } else {
      const completed = result(scene, record.state);
      nodes.push(group('line', el('strong', 'time', scene.hold ? t.held : t.loose),
        el('b', '', t.total + ' ' + minutes(record.state.duration, t))));
      if (help) {
        nodes.push(group('rules',
          ...[t.model, t.times, t.sequence, t.timing, t.capacityRule, t.legend, t.scoring].map(p => el('p', '', p))));
      }
      if (!completed) nodes.push(el('p', 'dim', t.task));
      nodes.push(completed ? end() : shiftPanel(),
        group('row', button('undo', t.undo, !journal.cursor),
          button('redo', t.redo, journal.cursor === journal.bookings.length),
          button('reset', t.restart, !journal.bookings.length)),
        group('row', selected(button('help', t.help), help), selected(button('schedule', t.schedule), schedule)));
      if (schedule) nodes.push(roster(scene, record, ctx));
    }
    if (failed) nodes.push(el('p', 'warn', t.saveFailed));
    body.replaceChildren(...nodes);
    if (!key) return;
    const buttons = [...body.querySelectorAll('button:not(:disabled)')];
    const find = id => buttons.find(item => item.dataset.depot === id);
    const target = find('cancel') || find('rewind') || find(key) ||
      find('finish') || find('go') || find('hint') || find('exit');
    target?.focus({ preventScroll: true });
  }

  function click(event) {
    const item = event.target.closest('button[data-depot]');
    if (!active || !item || item.disabled || !body.contains(item)) return;
    command(item.dataset.depot);
  }

  function keyboard(event) {
    if (!active || reset || !journal || result(scene, record.state) ||
        event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    const key = event.key.toUpperCase();
    const bus = 'ABC'.indexOf(key);
    const port = 'XY'.indexOf(key);
    if (bus >= 0 && scene.fleet[bus]) command('bus-' + bus);
    else if (port >= 0 && scene.ports[port]) command('port-' + port);
    else if (key === '0') command('none');
    else if (choice.port >= 0 && /^[123]$/.test(key)) command('span-' + key);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  wrap.addEventListener('click', click);
  wrap.addEventListener('keydown', keyboard);
  paint();
  return () => {
    active = false;
    wrap.removeEventListener('click', click);
    wrap.removeEventListener('keydown', keyboard);
    wrap.remove();
  };
}
