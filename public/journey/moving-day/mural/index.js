import { el, group, selected, announce } from '../elements.js';
import { design, palette } from './designs.js';
import { width, height } from './shapes.js';
import { cellColor, effects, progress, result, maxCoats } from './paint.js';
import { load, fresh, replay, seek, stroke } from './record.js';
import { plan } from './solver.js';
import { picture, thumbnail } from './art.js';
import { words } from './labels.js';

function button(id, text, disabled = false, kind = '') {
  const node = el('button', 'mu-btn ' + kind, text);
  node.type = 'button';
  node.dataset.mural = id;
  node.disabled = disabled;
  return node;
}

function swatches(row, chosen, t, name) {
  const box = group('mu-paints');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', t[row]);
  for (let i = 1; i < palette.length; i++) {
    const { mark, name: label } = palette[i];
    const b = selected(button(row + i, mark, false, 'mu-swatch mu-paint' + i), i === chosen);
    b.title = name(label);
    b.setAttribute('aria-label', t[row] + ' ' + name(label));
    box.append(b);
  }
  return group('mu-color',
    group('mu-line', el('b', '', t[row]), el('span', '', name(palette[chosen].name))), box);
}

function stencilTray(scene, chosen, t, name) {
  const tray = group('mu-tray');
  scene.tools.forEach((tool, i) => {
    const b = selected(button('tool' + i, '', false, 'mu-tool'), i === chosen);
    const caption = [i + 1, name(tool.name), tool.partner ? t.together : t.solo].join(' ');
    b.title = caption;
    b.setAttribute('aria-label', caption);
    b.append(thumbnail(tool), el('span', '', i + 1));
    tray.append(b);
  });
  return tray;
}

function panel(id, title, wall, point, symbols, t) {
  const b = button(id, '', false, 'mu-picture');
  b.setAttribute('aria-label', title + '. ' + t.inspect);
  b.append(picture(wall, symbols, point));
  return group('mu-card', el('strong', '', title), b);
}

function clamp(number, bound) {
  return Math.max(0, Math.min(bound - 1, number));
}

function hit(event, button) {
  if (event.detail === 0) return { x: 0, y: 0 };
  const rect = button.querySelector('svg').getBoundingClientRect();
  return {
    x: clamp(Math.floor((event.clientX - rect.left) * width / rect.width), width),
    y: clamp(Math.floor((event.clientY - rect.top) * height / rect.height), height)
  };
}

const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function mount({ root, level, english, data, save, finish, exit }) {
  const name = pair => pair[english ? 1 : 0];
  const t = Object.fromEntries(Object.entries(words).map(([k, pair]) => [k, name(pair)]));
  const scene = design(level);
  let record = load(scene, data);
  let wall = replay(scene, record || fresh(scene));
  let id = 0, primary = 1, partner = 2;
  let preview = false, symbols = false, help = false, history = false;
  let hint = '', point = null, active = true, ask = false, failed = false;
  const wrap = el('section', 'md-mural');
  const body = group('mu-body');
  const live = announce(el('p', 'mu-live'));
  wrap.append(body, live);
  root.replaceChildren(wrap);

  function move() {
    return { id, primary, partner: scene.tools[id].partner ? partner : 0 };
  }

  function describe(coat) {
    return [name(scene.tools[coat.id].name), name(palette[coat.primary].name),
      coat.partner && name(palette[coat.partner].name)].filter(Boolean).join(' / ');
  }

  function persist(next) {
    record = next;
    wall = replay(scene, record);
    ask = preview = false;
    point = null;
    hint = '';
    try {
      failed = save(record) === false;
    } catch {
      failed = true;
    }
  }

  function recommend() {
    const steps = plan(scene, wall);
    if (!steps?.length) return;
    id = steps[0].id;
    primary = steps[0].primary;
    partner = steps[0].partner || partner;
    preview = true;
    hint = t.suggested + ' / ' + t.remaining + ' ' + steps.length;
    if (steps.length + record.cursor > maxCoats) hint += ' / ' + t.limit;
  }

  function select(key) {
    if (key.startsWith('tool')) id = Number(key.slice(4));
    if (key.startsWith('painter')) primary = Number(key.slice(7));
    if (key.startsWith('partner')) partner = Number(key.slice(7));
    hint = '';
    preview = true;
  }

  function click(event) {
    const b = event.target.closest('button[data-mural]');
    if (!active || !b || b.disabled || !body.contains(b)) return;
    const key = b.dataset.mural;
    if (key === 'exit') {
      active = false;
      exit();
      return;
    }
    if (key === 'finish' && result(scene, wall, record.cursor)) {
      active = false;
      finish(result(scene, wall, record.cursor));
      return;
    }
    if (key === 'help') help = !help;
    else if (key === 'history') history = !history;
    else if (key === 'symbols') symbols = !symbols;
    else if (key === 'reset') ask = true;
    else if (key === 'cancel') ask = false;
    else if (key === 'restart') persist(fresh(scene));
    else if (key === 'preview') preview = !preview;
    else if (key === 'design' || key === 'wall') point = hit(event, b);
    else if (key === 'hint') recommend();
    else if (key === 'paint') persist(stroke(scene, record, move()));
    else if (key === 'undo' || key === 'redo') persist(seek(record, key === 'undo' ? -1 : 1));
    else select(key);
    paint(key);
  }

  function inspect(event) {
    const id = event.target.dataset.mural;
    if (!active || (id !== 'design' && id !== 'wall') || !Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const [dx, dy] = directions[event.key];
    const { x, y } = point || { x: 0, y: 0 };
    point = { x: clamp(x + dx, width), y: clamp(y + dy, height) };
    paint(id);
  }

  function readPoint(shown, title) {
    const { x, y } = point;
    const color = source => name(palette[cellColor(source, x, y)].name);
    return [t.row, y + 1, t.column, x + 1, '/', t.title, color(scene.target), '/', title, color(shown)].join(' ');
  }

  function wallPanel(change, done) {
    const { matched, total } = progress(scene, wall);
    const shown = !done && preview ? change.preview : wall;
    const title = !done && preview ? t.after : t.wall;
    const description = point && readPoint(shown, title);
    if (description) live.textContent = description;
    return group('mu-display',
      group('mu-line',
        el('strong', '', t.match + ' ' + matched + '/' + total),
        el('span', '', t.turns + ' ' + record.cursor + ' / ' + t.goal + ' ' + scene.par)),
      group('mu-compare',
        panel('design', t.title, scene.target, point, symbols, t),
        panel('wall', title, shown, point, symbols, t)),
      description && el('p', 'mu-inspection', description),
      group('mu-row', selected(button('symbols', t.symbols), symbols),
        !done && selected(button('preview', preview ? t.current : t.preview), preview)));
  }

  function studio(change) {
    const tool = scene.tools[id];
    const capped = record.cursor >= maxCoats;
    const diff = [t.gained, '+' + change.gained, '/', t.lost, change.lost].join(' ');
    const status = capped ? t.limit : change.changed ? diff : t.same;
    const header = [t.choose, id + 1, '/', name(tool.name), '/', tool.partner ? t.together : t.solo].join(' ');
    return group('mu-studio',
      el('strong', 'mu-selection', header),
      stencilTray(scene, id, t, name),
      swatches('painter', primary, t, name),
      tool.partner && swatches('partner', partner, t, name),
      group('mu-info', hint && el('strong', '', hint), el('p', '', status)),
      group('mu-row', button('hint', t.hint), button('paint', t.paint, capped || !change.changed, 'mu-primary')));
  }

  function logbook() {
    const list = el('ol', 'mu-log');
    for (const action of record.coats.slice(0, record.cursor)) list.append(el('li', '', describe(action)));
    return record.cursor ? list : el('p', '', t.empty);
  }

  function paint(focus) {
    const nodes = [group('mu-line', el('h3', '', name(scene.name)), button('exit', t.exit))];
    if (!record || ask) {
      nodes.push(el('p', '', record ? t.ask : t.corrupt),
        group('mu-row', button('restart', t.reset), record && button('cancel', t.cancel)));
    } else {
      const done = result(scene, wall, record.cursor);
      const change = effects(scene, wall, move());
      const count = progress(scene, wall);
      live.textContent = done ? t.won : [hint, describe(move()), t.match, count.matched, '/', count.total].join(' ');
      nodes.push(el('p', 'mu-guide', t.guide));
      if (help) nodes.push(group('mu-rules', ...[t.tutorial, t.partnerTip, t.overlap, t.inspect].map(p => el('p', '', p))));
      const summary = done && group('mu-end', el('strong', '', t.won), el('h3', '', t.score + ' ' + done.score),
        button('finish', t.finish, false, 'mu-primary'));
      nodes.push(group('mu-game', wallPanel(change, done), summary || studio(change)),
        group('mu-row', button('undo', t.undo, !record.cursor),
          button('redo', t.redo, record.cursor === record.coats.length), button('reset', t.reset, !record.coats.length)),
        group('mu-row', selected(button('help', t.help), help), selected(button('history', t.history), history)));
      if (history) nodes.push(logbook());
    }
    if (failed) nodes.push(el('p', 'mu-alert', t.saveError));
    body.replaceChildren(...nodes);
    if (!focus) return;
    const buttons = [...body.querySelectorAll('button:not(:disabled)')];
    const find = key => buttons.find(b => b.dataset.mural === key);
    const target = find('cancel') || find(focus) || find('finish') || find('hint') || find('exit');
    target?.focus({ preventScroll: true });
  }

  wrap.addEventListener('click', click);
  wrap.addEventListener('keydown', inspect);
  paint();
  return () => {
    active = false;
    wrap.removeEventListener('click', click);
    wrap.removeEventListener('keydown', inspect);
    wrap.remove();
  };
}
