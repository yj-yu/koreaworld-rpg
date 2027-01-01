import { scenario } from './scenarios.js';
import { actions, available, issues, result } from './engine.js';
import { fresh, restore, history, edit, fork, stateAt } from './journal.js';
import { guide } from './planner.js';
import { lesson, follow } from './training.js';
import { timeline } from './analysis.js';
import { schedule, playback, serviceTable, queues, comparison } from './review.js';
import { copy } from './copy.js';
import { styles } from './styles.js';
import {
  button, toggle, el, group, markText, goalLine, diagram, choices, handover, rulebook,
  actionName, sec
} from './widgets.js';

function problemText(state, scene, t) {
  return issues(scene, state).map(id => id === 'left' ? t.remaining : t[id]).join(' ');
}

function suggestion(plan, t) {
  if (plan.undo) {
    return group('repair', el('p', '', t.rewindTip),
      button('rewind', t.rewind + ' (' + plan.undo + ')', false, 'primary'));
  }
  const route = plan.commands.map(key => actionName(key, t)).join(' → ');
  return group('guide', el('strong', '', t.suggested + ' / ' + t.total + ' ' + sec(plan.state.delay, t)),
    el('p', '', route));
}

function navigation(journal, t) {
  return group('buttons', button('undo', t.undo, !journal.cursor),
    button('redo', t.redo, journal.cursor === journal.commands.length),
    button('reset', t.reset, !journal.commands.length));
}

export function mount({ root, level, en, data, save, finish, exit, hold = false }) {
  const name = pair => pair[en ? 1 : 0];
  const t = Object.fromEntries(Object.entries(copy).map(([key, pair]) => [key, name(pair)]));
  const ctx = { name, t };
  const scene = scenario(level, hold);
  let journal = restore(scene, data);
  let record = history(scene, journal || fresh(scene));
  let selection = 'go', suggestionPlan = null, frame = null;
  let review = -1, stop = 0;
  let rules = false, detail = false, compare = false, ask = false, failed = false;
  let active = true, animation = null;
  const wrap = el('section');
  wrap.className = 'ts-dispatch';
  const style = el('style', '', styles);
  const body = group('body');
  const live = el('p', 'live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  wrap.append(style, body, live);
  root.replaceChildren(wrap);

  function persist(next) {
    journal = next;
    record = history(scene, next);
    review = -1;
    ask = compare = false;
    selection = 'go';
    suggestionPlan = null;
    try {
      failed = save(next) === false;
    } catch {
      failed = true;
    }
  }

  function recommend() {
    suggestionPlan = guide(scene, record);
    if (suggestionPlan && !suggestionPlan.undo) selection = suggestionPlan.commands[0] || 'go';
  }

  function commit() {
    const followPlan = suggestionPlan && !suggestionPlan.undo && selection === suggestionPlan.commands[0];
    const next = edit(scene, journal, selection);
    if (next === journal) return;
    persist(next);
    if (followPlan && !result(scene, record.state)) recommend();
  }

  function dispatch(cmd) {
    if (cmd === 'tutorial') {
      frame = lesson();
      paint('tutorial');
      return;
    }
    if (frame) {
      if (cmd === 'leave') {
        frame = null;
        paint('tutorial');
      } else {
        const next = follow(frame, cmd);
        if (next === frame) live.textContent = t.tutorialTip;
        else {
          frame = next;
          paint(cmd);
        }
      }
      return;
    }
    if (cmd === 'exit') {
      active = false;
      exit();
      return;
    }
    const score = result(scene, record.state);
    if (cmd === 'finish' && score) {
      active = false;
      finish(score);
      return;
    }
    if (cmd === 'restart') persist(fresh(scene));
    else if (cmd === 'reset') ask = true;
    else if (cmd === 'cancel') ask = false;
    else if (cmd === 'rules') rules = !rules;
    else if (cmd === 'details') detail = !detail;
    else if (cmd === 'compare') compare = !compare;
    else if (cmd === 'undo' || cmd === 'redo') persist(edit(scene, journal, cmd));
    else if (cmd === 'review') review = Math.max(0, journal.cursor - 1);
    else if (cmd === 'back') review = -1;
    else if (cmd === 'replay') {
      animation?.play();
      live.textContent = t.replay;
      return;
    } else if (cmd === 'go') commit();
    else if (cmd === 'hint') recommend();
    else if (cmd === 'rewind' && suggestionPlan?.undo) {
      const previous = journal.cursor - suggestionPlan.undo;
      persist(fork(scene, journal, previous));
      recommend();
    } else if (cmd.startsWith('fork-')) {
      persist(fork(scene, journal, Number(cmd.slice(5))));
    } else if (cmd.startsWith('review-')) review = Number(cmd.slice(7));
    else if (cmd.startsWith('stop-')) stop = Number(cmd.slice(5));
    else if (cmd.startsWith('choice-')) {
      selection = cmd.slice(7);
      suggestionPlan = null;
    }
    paint(cmd);
  }

  function laneFor(challenge, trip) {
    const lane = diagram(challenge, trip, ctx);
    animation = lane.animation;
    return lane.section;
  }

  function tutorial() {
    const room = frame.scene, state = frame.record.state;
    const header = group('line', el('h3', '', name(frame.title)),
      button('leave', t.leave));
    const nodes = [header, el('p', 'dim', t.safe), goalLine(room, state, t)];
    if (!frame.expected) {
      nodes.push(el('h3', '', t.practiceDone), group('buttons',
        button('repeat', t.again), button('next-course', t.nextCourse)));
      live.textContent = t.practiceDone;
    } else {
      const text = name(frame.copy);
      nodes.push(el('p', 'coach', (frame.index + 1) + '/' + frame.count + '  ' + text),
        handover(room, frame.proposal, t), laneFor(room, frame.proposal),
        choices(room, state, frame.choice, t),
        group('buttons', button('previous', t.previous, !frame.index),
          button('undo', t.undo), button('go', t.send)));
      live.textContent = text;
    }
    body.replaceChildren(...nodes);
    const allowed = ['leave', 'previous', 'next-course', 'repeat', frame.expected];
    for (const item of body.querySelectorAll('button')) {
      if (!allowed.includes(item.dataset.dispatch)) item.disabled = true;
      if (item.dataset.dispatch === frame.expected) item.classList.add('td-primary');
    }
    focus(frame.expected || 'leave');
  }

  function controls(trip) {
    const state = record.state;
    const previewWarning = problemText(trip.next, scene, t);
    const controls = group('commands',
      group('line', el('strong', '', t.preview + ' / ' + actionName(selection, t)),
        scene.tokens && markText(t.passes, state.tokens + '/' + scene.tokens)),
      choices(scene, state, selection, t),
      previewWarning && el('p', 'warn', previewWarning),
      suggestionPlan && suggestion(suggestionPlan, t),
      group('buttons', button('hint', t.hint),
        button('go', t.send + ' ' + trip.next.bus, false, 'primary')));
    live.textContent = [
      t.bus, trip.next.bus, actionName(selection, t), t.gap, sec(trip.gap, t),
      t.boarded, trip.boarded, t.delay, sec(trip.delay, t), previewWarning,
      suggestionPlan?.undo ? t.rewindTip : ''
    ].join(' ');
    return controls;
  }

  function playing() {
    const trip = timeline(scene, record.state, selection);
    return group('play',
      handover(scene, trip, t), laneFor(scene, trip),
      controls(trip),
      group('buttons', toggle('details', t.queue, detail), button('replay', t.replay)),
      detail && group('panel', serviceTable(scene, trip, ctx), queues(scene, trip, ctx, stop)));
  }

  function end() {
    const score = result(scene, record.state);
    const text = score ? t.winning : problemText(record.state, scene, t);
    live.textContent = text;
    return group('end',
      el('h3', '', score ? text : t.retry), !score && el('p', 'warn', text),
      score ? button('finish', t.finish, false, 'primary') : button('hint', t.hint),
      !score && suggestionPlan && suggestion(suggestionPlan, t),
      comparison(scene, journal.commands.slice(0, journal.cursor), t));
  }

  function analysis() {
    const before = stateAt(scene, record, review);
    const trip = timeline(scene, before, journal.commands[review]);
    live.textContent = t.bus + ' ' + (review + 1) + ' / ' + actionName(trip.key, t);
    return group('review',
      group('line', el('h3', '', t.review + ' ' + (review + 1)),
        button('back', t.back), button('replay', t.replay)),
      laneFor(scene, trip),
      schedule(scene, record, review, t),
      playback(scene, trip, ctx, review),
      queues(scene, trip, ctx, stop),
      comparison(scene, journal.commands.slice(0, journal.cursor), t));
  }

  function focus(key) {
    const buttons = [...body.querySelectorAll('button:not(:disabled)')];
    const find = id => buttons.find(item => item.dataset.dispatch === id);
    const node = find('cancel') || find('rewind') || find(key) || find('finish') ||
      find('back') || find('go') || find('hint') || find('exit');
    node?.focus({ preventScroll: true });
  }

  function paint(key) {
    animation?.cancel();
    animation = null;
    if (frame) {
      tutorial();
      animation?.play();
      return;
    }
    const heading = group('line',
      group('title', el('span', 'route', scene.route), el('h3', '', name(scene.title))),
      button('exit', t.exit));
    const nodes = [heading];
    if (!journal || ask) {
      nodes.push(el('p', 'warn', journal ? t.ask : t.damaged),
        group('buttons', button('restart', t.reset), journal && button('cancel', t.cancel)));
    } else {
      nodes.push(group('line', el('span', 'dim', t.fictional),
        el('b', 'mode', scene.hold ? t.held : t.release)));
      if (review >= 0) nodes.push(analysis());
      else {
        const ended = journal.cursor === scene.fleet.length;
        nodes.push(goalLine(scene, record.state, t));
        if (rules) nodes.push(rulebook(scene, t));
        if (!journal.cursor) nodes.push(el('p', 'brief', name(scene.brief)));
        nodes.push(ended ? end() : playing(),
          navigation(journal, t),
          group('buttons', button('tutorial', t.tutorial),
            toggle('rules', t.rules, rules), button('review', t.review, !journal.cursor)));
        if (!ended && journal.cursor) {
          nodes.push(toggle('compare', t.compare, compare));
          if (compare) nodes.push(comparison(scene, journal.commands.slice(0, journal.cursor), t));
        }
      }
    }
    if (failed) nodes.push(el('p', 'warn', t.failed));
    body.replaceChildren(...nodes);
    if (key) focus(key);
    animation?.play();
  }

  function click(event) {
    const item = event.target.closest('button[data-dispatch]');
    if (!active || !item || item.disabled || !body.contains(item)) return;
    dispatch(item.dataset.dispatch);
  }

  function keyboard(event) {
    if (!active || ask || frame || review !== -1 || !journal || event.metaKey ||
        event.altKey || event.ctrlKey || event.repeat) return;
    const valid = available(scene, record.state);
    let id = null;
    if (/^[1-5]$/.test(event.key)) id = actions[Number(event.key) - 1]?.key;
    else if (event.target.dataset.dispatch?.startsWith('choice-') &&
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      const here = valid.findIndex(item => item.key === event.target.dataset.dispatch.slice(7));
      const step = event.key === 'ArrowRight' ? 1 : -1;
      id = valid[(here + step + valid.length) % valid.length]?.key;
    }
    if (!id || !valid.some(action => action.key === id)) return;
    event.preventDefault();
    event.stopPropagation();
    dispatch('choice-' + id);
  }

  wrap.addEventListener('click', click);
  wrap.addEventListener('keydown', keyboard);
  paint();
  return () => {
    active = false;
    animation?.cancel();
    wrap.removeEventListener('click', click);
    wrap.removeEventListener('keydown', keyboard);
    wrap.remove();
  };
}
