import { cellName, code } from './draw.js';
import { cast } from './theatre.js';
import { rayDiagram, scene } from './puppets.js';
import { lanternArt, miniature } from './lantern-art.js';
import { open } from './stencil.js';
import { sensors, paint } from './penumbra.js';
import { namesAt, screen, traceNote } from './spectrum.js';
import { cells, heading, key, make, pressed } from './ui.js';

export function stage(parent, game, t) {
  const { model } = game;
  let focus = 0;
  const drawing = make(parent, 'div', 'drawing');
  const actorButtons = make(parent, 'div', 'choices');
  const select = model.actors.map((actor, i) => {
    const node = key(actorButtons, '', () => {
      focus = i;
      render(game.view);
    });
    node.setAttribute('aria-label', t(cast[actor.shape]));
    return node;
  });
  const readout = make(parent, 'div', 'readout');
  const height = heading(readout, t(['그림자 높이 / 목표', 'Shadow height / target']));
  const center = heading(readout, t(['중심 높이 / 목표', 'Center height / target']));
  const diagram = make(parent, 'div', 'ray');
  make(parent, 'small', '', t(['옆면도 / 빨강은 인형, 검정은 그림자, 민트 점선은 목표예요.',
    'Side view / Red is the puppet, black is its shadow and mint marks the target.']));
  function render(view, changed) {
    if (changed?.owner >= 0) focus = changed.owner;
    drawing.replaceChildren();
    scene(drawing, model, view, focus, t);
    const actor = model.actors[focus], point = view.images[focus];
    height.textContent = point.height + ' / ' + actor.height + ' cm' + (point.sizeMatch ? ' ✓' : '');
    center.textContent = point.center + ' / ' + actor.center + ' cm' + (point.centerMatch ? ' ✓' : '');
    select.forEach((node, i) => {
      pressed(node, i === focus);
      node.textContent = (view.images[i].match ? '✓ ' : '') + t(cast[model.actors[i].shape]);
      node.setAttribute('aria-label', node.textContent);
    });
    diagram.replaceChildren();
    rayDiagram(diagram, model, view, focus, t);
  }
  return render;
}

export function lantern(parent, game, t) {
  const { model } = game;
  const { n, target } = model;
  const panel = make(parent, 'div', 'aperture');
  const drawing = make(panel, 'div');
  let focus = null;
  const updateCells = cells(panel, n, t(['빛무늬 검사', 'Inspect the lamp']), i => {
    focus = i;
    render(game.view);
  });
  const legend = make(parent, 'div', 'heading');
  const miss = make(legend, 'strong');
  const spill = make(legend, 'strong');
  const next = key(parent, t(['다른 칸 검사', 'Inspect another mismatch']), () => {
    const view = game.view;
    const different = [...view.missing, ...view.extra].sort((a, b) => a - b);
    focus = different.find(i => i > focus) ?? different[0] ?? focus;
    render(view);
  });
  const caption = make(parent, 'p', 'caption');
  caption.setAttribute('role', 'status');
  const rail = make(parent, 'div', 'thumbs');
  const previews = model.layers.map((_, i) => {
    const slot = make(rail, 'div');
    const label = make(slot, 'strong');
    const graphic = make(slot, 'div');
    const result = make(slot, 'small');
    return { i, label, graphic, result };
  });
  function render(view) {
    if (focus === null) focus = view.missing[0] ?? view.extra[0] ?? Math.floor(n * n / 2);
    const blocked = previews.filter(({ i }) => !open(view.plates[i].mask, focus));
    const state = blocked.length ? t(['가로막는 종이', 'Blocked by']) + ' ' +
      blocked.map(({ i }) => code(i)).join(', ') : t(['모두 통과', 'All sheets clear']);
    caption.textContent = cellName(n, focus) + ' / ' + state;
    miss.textContent = t(['◇ 필요한 빛', '◇ Missing']) + ' ' + view.missing.length;
    spill.textContent = t(['× 넘친 빛', '× Extra']) + ' ' + view.extra.length;
    spill.style.color = '#ffcd7e';
    drawing.replaceChildren();
    lanternArt(drawing, {
      n, target, lit: view.lit, selection: focus,
      description: miss.textContent + ', ' + spill.textContent + ', ' + caption.textContent
    });
    next.disabled = view.solved;
    updateCells(i => {
      if (view.missing.includes(i)) return t(['빛이 필요해요', 'Needs light']);
      if (view.extra.includes(i)) return t(['빛이 넘쳐요', 'Extra light']);
      return open(view.lit, i) ? t(['밝게 일치', 'Correctly lit']) : t(['어둡게 일치', 'Correctly dark']);
    }, i => i === focus);
    for (const { i, label, graphic, result } of previews) {
      const plate = view.plates[i];
      const isOpen = open(plate.mask, focus);
      label.textContent = code(i) + ' ' + plate.angle * 90 + '°';
      result.textContent = isOpen ? t(['통과', 'Open']) : t(['가림', 'Blocked']);
      result.style.color = isOpen ? '#83f0dc' : '#ffcd7e';
      graphic.replaceChildren();
      miniature(graphic, n, plate, label.textContent + ' / ' + result.textContent, focus);
    }
  }
  return render;
}

export function beams(parent, game, t) {
  const { model } = game;
  let focus = game.view.light.findIndex((mask, i) => mask !== model.target[i]);
  if (focus < 0) focus = 8;
  let all = true;
  const drawing = make(parent, 'div', 'drawing');
  drawing.addEventListener('click', event => {
    const bounds = drawing.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const row = (event.clientY - bounds.top) / bounds.height;
    const column = Math.round(((event.clientX - bounds.left) / bounds.width * 576 - 288) / 31) + 8;
    if (row > .65 && column >= 0 && column < sensors.length) {
      focus = column;
      render(game.view);
    }
  });
  make(parent, 'small', '', t(['윗줄은 현재 빛, 아랫줄은 목표예요. 칸을 눌러 두 광선을 따라가세요.',
    'Top row is observed light, bottom row is the target. Tap a cell to trace its rays.']));
  const legend = make(parent, 'div', 'legend');
  const clues = [
    ['× 어둠', '× Dark'], ['R 빨강', 'R Red'], ['C 청록', 'C Cyan'], ['+ 두 빛', '+ Both']
  ];
  clues.forEach((label, i) => {
    const item = make(legend, 'span', '', t(label));
    item.style.background = paint[i];
    item.style.color = i === 0 ? '#f8f4e8' : '#101828';
  });
  const bar = make(parent, 'div', 'inspection');
  function shift(delta) {
    focus = (focus + delta + sensors.length) % sensors.length;
    render(game.view);
  }
  key(bar, '←', () => shift(-1)).setAttribute('aria-label', t(['왼쪽 칸', 'Left cell']));
  const caption = make(bar, 'strong');
  caption.setAttribute('role', 'status');
  key(bar, '→', () => shift(1)).setAttribute('aria-label', t(['오른쪽 칸', 'Right cell']));
  const lines = make(parent, 'div', 'choices');
  const paths = [make(lines, 'span'), make(lines, 'span')];
  paths[0].style.color = '#ffacac';
  paths[1].style.color = '#8feefc';
  const actions = make(parent, 'div', 'choices');
  const toggle = key(actions, t(['전체 광선', 'All rays']), () => {
    all = !all;
    render(game.view);
  });
  const mismatch = key(actions, t(['다음 불일치', 'Next mismatch']), () => {
    const view = game.view;
    for (let offset = 1; offset <= sensors.length; offset++) {
      const i = (focus + offset) % sensors.length;
      if (view.light[i] !== model.target[i]) {
        focus = i;
        break;
      }
    }
    render(view);
  });
  function render(view) {
    pressed(toggle, all);
    mismatch.disabled = view.solved;
    drawing.replaceChildren();
    screen(drawing, model, view, focus, all, t);
    caption.textContent = sensors[focus] + ' / ' + namesAt(model, view, focus, t);
    paths.forEach((node, i) => { node.textContent = traceNote(view, focus, i, t); });
  }
  return render;
}
