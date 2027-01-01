import { sceneAt } from './scenes.js';
import { choices, inspect, result } from './engine.js';
import { fresh, edit, read, restore } from './progress.js';
import { guide } from './solver.js';
import { practice } from './tutorial.js';
import { copy } from './labels.js';
import { el, group, button, selected, floor, sec, description, doorName, queue } from './view.js';
import { styles } from './styles.js';

function choose(scene, state) {
  const event = scene.events[state.turn];
  if (!event) return null;
  const first = choices(scene, state)[0];
  if (first) return first.command;
  return {
    door: event.door === '*' ? 'F' : event.door,
    place: event.board ? scene.groups[event.id].places[0] : state.places[event.id]
  };
}

function timing(scene, state, t) {
  return group('line',
    el('strong', state.elapsed > scene.target ? 'warn' : 'mint', t.elapsed + ' ' +
      sec(state.elapsed, t) + ' / ' + t.target + ' ' + sec(scene.target, t)),
    el('span', '', state.turn + '/' + scene.events.length));
}

function eventText(scene, event, ctx) {
  const { name, t } = ctx;
  const person = scene.groups[event.id];
  return group('event',
    el('strong', '', description(scene, event, ctx)),
    event.board && el('span', 'dim', t.alight + ' / ' + name(scene.stops[person.to]) + ' / ' + doorName(person.exit, t)));
}

function route(move, t) {
  if (!move.next) return el('p', 'warn', t.blocked);
  return group('route',
    el('span', '', t.path + '  ' + move.path.map(cell => cell + 1).join(' → ')),
    el('b', '', t.duration + ' +' + sec(move.duration, t)));
}

export function mount({ root, level, hold = false, en, data, save, finish, exit }) {
  const name = pair => pair[en ? 1 : 0];
  const t = Object.fromEntries(Object.entries(copy).map(([key, pair]) => [key, name(pair)]));
  const ctx = { t, name };
  const scene = sceneAt(level, hold);
  let log = restore(scene, data);
  let record = read(scene, log || fresh(scene));
  let choice = choose(scene, record.state);
  let plan = null, training = null;
  let active = true, help = false, timetable = false, ask = false, failed = false;
  const wrap = el('section');
  wrap.className = 'ts-cabin';
  const body = group('body');
  const live = el('p', 'live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  wrap.append(el('style', '', styles), body, live);
  root.replaceChildren(wrap);

  function persist(next) {
    log = next;
    record = read(scene, log);
    choice = choose(scene, record.state);
    plan = null;
    ask = false;
    try {
      failed = save(log) === false;
    } catch {
      failed = true;
    }
  }

  function recommend() {
    plan = guide(scene, record);
    if (plan && !plan.undo && plan.commands.length) choice = plan.commands[0];
  }

  function command(key) {
    if (key === 'practice') {
      training = practice();
      paint(key);
      return;
    }
    if (training) {
      if (key === 'leave') training = null;
      else if (key === 'previous') training = practice(Math.max(0, training.index - 1));
      else if (key === 'repeat') training = practice();
      else if (key === training.expected) training = practice(training.index + 1);
      paint(training ? key : 'practice');
      return;
    }
    if (key === 'exit') {
      active = false;
      exit();
      return;
    }
    const score = result(scene, record.state);
    if (key === 'finish' && score) {
      active = false;
      finish(score);
      return;
    }
    if (key === 'reset') ask = true;
    else if (key === 'cancel') ask = false;
    else if (key === 'restart') persist(fresh(scene));
    else if (key === 'rules') help = !help;
    else if (key === 'tasks') timetable = !timetable;
    else if (key === 'undo' || key === 'redo') persist(edit(scene, log, key));
    else if (key === 'hint') recommend();
    else if (key === 'rewind' && plan?.undo) {
      persist({ ...log, cursor: log.cursor - plan.undo });
      recommend();
    } else if (key === 'go') {
      const follow = plan && !plan.undo;
      const next = edit(scene, log, choice);
      if (next === log) return;
      persist(next);
      if (follow && !result(scene, record.state)) recommend();
    } else if (key.startsWith('cell-')) {
      choice = { ...choice, place: Number(key.slice(5)) };
      plan = null;
    } else if (key.startsWith('door-')) {
      choice = { ...choice, door: key.slice(5) };
      plan = null;
    }
    paint(key);
  }

  function steps() {
    if (!plan) return null;
    if (plan.undo) {
      return group('guide', el('p', '', t.trapped),
        button('rewind', t.rewind + ' (' + plan.undo + ')', false, 'primary'));
    }
    return el('p', 'guide', [t.suggested, t[choice.door], t.seatNo, choice.place + 1,
      '/', t.elapsed, sec(record.state.elapsed + plan.seconds, t)].join(' '));
  }

  function play() {
    const state = record.state;
    const event = scene.events[state.turn];
    const next = scene.events[state.turn + 1];
    const move = inspect(scene, state, choice);
    const detail = route(move, t);
    live.textContent = [description(scene, event, ctx), t[choice.door], detail.textContent, plan?.undo ? t.trapped : ''].join(' ');
    return group('play', floor(scene, state, choice, move, ctx),
      group('console', eventText(scene, event, ctx), detail,
        steps(),
        group('row', button('hint', t.hint), button('go', event.board ? t.board : t.alight, !move.next, 'primary')),
        next && el('p', 'dim', t.next + ' / ' + description(scene, next, ctx)),
        !state.turn && el('p', 'clue', name(scene.clue))));
  }

  function end() {
    const score = result(scene, record.state);
    live.textContent = score ? t.success : t.overtime;
    return group('end', el('h3', '', live.textContent),
      score && el('b', 'mint', t.total + ' ' + sec(score.seconds, t)),
      score ? button('finish', t.finish, false, 'primary') : button('hint', t.hint),
      !score && steps(), queue(scene, record, ctx));
  }

  function focus(key) {
    const buttons = [...body.querySelectorAll('button:not(:disabled)')];
    const find = id => buttons.find(b => b.dataset.cabin === id);
    const target = find('cancel') || find('rewind') || find(key) ||
      find('finish') || find('go') || find('hint') || find('exit');
    target?.focus({ preventScroll: true });
  }

  function tutorial() {
    const { scene, record, index, expected, total, text, move } = training;
    const nodes = [group('line', el('h3', '', t.practice), button('leave', t.leave)), el('p', 'dim', t.safe)];
    if (expected) {
      const message = name(text);
      nodes.push(el('p', 'guide', (index + 1) + '/' + total + '  ' + message),
        group('play', floor(scene, record.state, move.command, move, ctx),
          group('console', eventText(scene, move.event, ctx), route(move, t),
            group('row', button('previous', t.previous, !index),
              button('go', move.event.board ? t.board : t.alight)))));
      live.textContent = message;
    } else {
      nodes.push(el('h3', '', t.practiceWon), button('repeat', t.repeat));
      live.textContent = t.practiceWon;
    }
    body.replaceChildren(...nodes);
    for (const button of body.querySelectorAll('button')) {
      const key = button.dataset.cabin;
      if (!['leave', 'previous', 'repeat', expected].includes(key)) button.disabled = true;
      if (key === expected) button.classList.add('cb-primary');
    }
    focus(expected || 'leave');
  }

  function paint(key) {
    if (training) return tutorial();
    const nodes = [group('line', el('h3', '', name(scene.title)), button('exit', t.exit))];
    if (!log || ask) {
      nodes.push(el('p', 'warn', log ? t.ask : t.damaged),
        group('row', button('restart', t.reset), log && button('cancel', t.cancel)));
    } else {
      const ended = record.state.turn === scene.events.length;
      nodes.push(group('line', el('b', 'mode', scene.hold ? t.held : t.immediate),
        selected(button('rules', t.rules), help), button('practice', t.practice)));
      if (help) nodes.push(group('help', ...[t.fiction, t.doors, t.flow, t.reserved, t.timing, t.counter].map(p => el('p', '', p))));
      if (!ended) nodes.push(el('p', 'dim', t.goal));
      nodes.push(timing(scene, record.state, t), ended ? end() : play(),
        group('row', button('undo', t.undo, !log.cursor), button('redo', t.redo, log.cursor === log.commands.length),
          button('reset', t.reset, !log.commands.length)));
      if (!ended) {
        nodes.push(selected(button('tasks', t.tasks), timetable));
        if (timetable) nodes.push(queue(scene, record, ctx));
      }
    }
    if (failed) nodes.push(el('p', 'warn', t.failed));
    body.replaceChildren(...nodes);
    if (key) focus(key);
  }

  function click(event) {
    const item = event.target.closest('button[data-cabin]');
    if (active && item && body.contains(item) && !item.disabled) command(item.dataset.cabin);
  }
  wrap.addEventListener('click', click);
  paint();
  return () => {
    active = false;
    wrap.removeEventListener('click', click);
    wrap.remove();
  };
}
