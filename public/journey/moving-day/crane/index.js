import { el, group, announce } from '../elements.js';
import { copy } from './labels.js';
import { sceneAt } from './scenes.js';
import { position, speed, requirements, offset, trace, wind, outcome, maxBeats } from './physics.js';
import { empty, append, seek, replay, read } from './history.js';
import { search } from './planner.js';
import { diagram } from './diagram.js';

function button(id, text, disabled = false, kind = '') {
  const node = el('button', 'cr-btn ' + kind, text);
  node.type = 'button';
  node.disabled = disabled;
  node.dataset.crane = id;
  return node;
}

function meter(name, text, good) {
  return group('cr-meter' + (good ? ' cr-pass' : ''),
    el('span', '', name), el('strong', '', text + (good ? ' ✓' : '')));
}

function stats(scene, state, t) {
  const checks = requirements(scene, state);
  const [x, length] = scene.to;
  const trim = offset(scene, state);
  return group('cr-stats',
    meter(t.cart, state.x + '/' + x, checks.aligned),
    meter(t.length, state.length + '/' + length, checks.height),
    meter(t.weight, trim > 0 ? '+' + trim : String(trim), checks.balanced),
    meter(t.speed, speed(state).toFixed(2), checks.steady));
}

function forecast(scene, state, t) {
  const row = group('cr-wind', el('span', '', t.wind));
  if (scene.gust.length === 1) {
    row.append(el('strong', '', t.noWind));
    return row;
  }
  for (let i = 0; i < 4; i++) {
    const value = wind(scene, state.beat + i);
    const arrow = value > 0 ? '→' : value < 0 ? '←' : '○';
    const label = value === 0 ? t.noWind : (value > 0 ? t.right : t.left);
    const beat = el('span', i ? '' : 'cr-first', arrow + Math.abs(value).toFixed(1));
    beat.setAttribute('aria-label', [t.beat, state.beat + i + 1, label, Math.abs(value)].join(' '));
    row.append(beat);
  }
  return row;
}

function balance(scene, state, t) {
  const track = group('cr-scale');
  const value = offset(scene, state);
  track.setAttribute('role', 'img');
  track.setAttribute('aria-label', t.weight + ' ' + value);
  for (let i = -4; i <= 4; i++) {
    const point = el('span', i === value ? 'cr-needle' : '', i === value ? '◆' : i === 0 ? '0' : '│');
    point.setAttribute('aria-hidden', 'true');
    track.append(point);
  }
  return track;
}

function controls(t) {
  return group('cr-controls',
    group('cr-row', button('left', '← ' + t.left), button('right', t.right + ' →')),
    group('cr-row', button('up', '↑ ' + t.up), button('down', t.down + ' ↓')),
    group('cr-row', button('minus', '− ' + t.minus), button('plus', t.plus + ' +')),
    button('wait', t.wait, false, 'cr-wait'));
}

function routeBox(plan, t) {
  const box = group('cr-plan');
  if (plan.length) {
    const text = plan.slice(0, 4).map(move => t[move]).join(' → ');
    box.append(el('strong', '', t.steps + ' ' + plan.length), el('p', '', text + (plan.length > 4 ? ' …' : '')));
  }
  box.append(group('cr-row', button('plan', t.plan), button('step', t.step, !plan.length, 'cr-primary')));
  return box;
}

export function mount({ root, english, level, data, save, finish, exit }) {
  const name = pair => pair[english ? 1 : 0];
  const t = Object.fromEntries(Object.entries(copy).map(([id, pair]) => [id, name(pair)]));
  const scene = sceneAt(level);
  let record = read(scene, data);
  let state = replay(scene, record || empty(scene));
  let plan = [], impact = null, notice = '';
  let active = true, reset = false, failed = false, help = false;
  const wrap = el('section', 'md-crane');
  const body = group('cr-body');
  const live = announce(el('p', 'cr-live'));
  wrap.append(body, live);
  root.replaceChildren(wrap);

  function update(next) {
    record = next;
    state = replay(scene, next);
    plan = [];
    reset = false;
    try {
      failed = save(record) === false;
    } catch {
      failed = true;
    }
  }

  function act(cmd) {
    const move = trace(scene, state, cmd);
    if (move.blocked) {
      impact = move.impact && move;
      notice = move.blocked === 'weight' ? t.weightLimit : t[move.blocked];
      return;
    }
    const rest = plan[0] === cmd ? plan.slice(1) : [];
    update(append(record, cmd));
    plan = rest;
    notice = t[cmd] + ' / ' + t.beat + ' ' + state.beat;
  }

  function click(event) {
    const button = event.target.closest('button[data-crane]');
    if (!active || !button || button.disabled || !body.contains(button)) return;
    const id = button.dataset.crane;
    if (id === 'exit') {
      active = false;
      exit();
      return;
    }
    if (id === 'finish' && outcome(scene, state)) {
      active = false;
      finish(outcome(scene, state));
      return;
    }
    notice = '';
    impact = null;
    if (id === 'reset') reset = true;
    else if (id === 'cancel') reset = false;
    else if (id === 'restart') update(empty(scene));
    else if (id === 'rules') help = !help;
    else if (id === 'undo' || id === 'redo') update(seek(record, id === 'undo' ? -1 : 1));
    else if (id === 'plan') {
      plan = search(scene, state) || [];
      if (!plan.length) notice = t.stuck;
    } else if (id === 'step' && plan.length) act(plan[0]);
    else act(id);
    paint(id);
  }

  function scenePanel() {
    const [x, y] = position(state);
    const angle = Math.round(180 * state.angle / Math.PI);
    const alt = [name(scene.object), x.toFixed(2), y.toFixed(2), t.goal, scene.to.join(', '), t.sway, angle + '°'].join(' ');
    const preview = impact || (plan.length ? trace(scene, state, plan[0]) : null);
    return group('cr-stage',
      diagram(scene, state, preview, alt),
      stats(scene, state, t),
      forecast(scene, state, t));
  }

  function play() {
    const outcomeNow = outcome(scene, state);
    if (outcomeNow) {
      live.textContent = t.success + ' ' + t.score + ' ' + outcomeNow.score;
      return group('cr-game', scenePanel(), group('cr-success',
        el('h3', '', t.success),
        meter(t.score, outcomeNow.score, outcomeNow.score === 100),
        el('p', '', t.beat + ' ' + state.beat + ' / ' + scene.target),
        button('finish', t.finish, false, 'cr-primary')));
    }
    const instruction = state.beat >= maxBeats ? t.limit : notice || name(scene.clue);
    const upcoming = plan[0] ? t.hint + ' ' + t[plan[0]] : '';
    live.textContent = [instruction, upcoming, t.cart, state.x, t.length, state.length, t.weight,
      offset(scene, state), t.speed, speed(state).toFixed(2)].join(' ');
    return group('cr-game', scenePanel(), group('cr-console',
      balance(scene, state, t),
      controls(t),
      el('p', impact ? 'cr-alert' : 'cr-message', instruction),
      routeBox(plan, t)));
  }

  function paint(focus) {
    const title = group('cr-head', el('h3', '', name(scene.name)), button('exit', t.exit));
    const nodes = [title];
    if (reset || !record) {
      nodes.push(el('p', 'cr-alert', record ? t.resetPrompt : t.damaged),
        group('cr-row', button('restart', t.reset), record && button('cancel', t.cancel)));
    } else {
      const rules = button('rules', t.rules);
      rules.setAttribute('aria-expanded', String(help));
      nodes.push(group('cr-title', el('b', '', name(scene.object)),
        el('span', '', t.beat + ' ' + state.beat + ' / ' + scene.target), rules));
      if (help) {
        const details = [t.swing, t.balance, t.safety, t.advice, name(scene.clue)];
        nodes.push(group('cr-rules', ...details.map(text => el('p', '', text))));
      }
      nodes.push(el('p', 'cr-guide', t.guide), play(),
        group('cr-row', button('undo', t.undo, !record.cursor),
          button('redo', t.redo, record.cursor === record.actions.length),
          button('reset', t.reset, !record.actions.length)));
    }
    if (failed) nodes.push(el('p', 'cr-alert', t.failed));
    body.replaceChildren(...nodes);
    if (focus) {
      const buttons = [...body.querySelectorAll('button:not(:disabled)')];
      const find = id => buttons.find(node => node.dataset.crane === id);
      const next = find('finish') || find('cancel') || find(focus) || find('step') || find('plan') || find('exit');
      next?.focus({ preventScroll: true });
    }
  }

  wrap.addEventListener('click', click);
  paint();
  return () => {
    active = false;
    wrap.removeEventListener('click', click);
    wrap.remove();
  };
}
