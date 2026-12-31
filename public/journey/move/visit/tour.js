import { make, button, row, div, note, paint, item, heading } from '../paper.js';
import { camera, raster, FLOOR, MAX_WIDTH, STRIP } from './raster.js';
import { house, route, direction } from './house.js';
import { neighbours } from '../room.js';

export function tour(parent, ui, state, returnToPlan) {
  const { t, tr, person } = ui;
  const options = { quarter: 0, overhead: false, dusk: false, path: [], at: state.room.door, turn: Math.PI, selected: null };
  const seen = new Set();
  const panes = div(parent, 'mv-panes');
  const left = div(panes, 'mv-left');
  const right = div(panes, 'mv-right');
  const canvas = make(left, 'canvas', '', 'mv-model');
  const ctx = canvas.getContext('2d');
  const width = Math.min(MAX_WIDTH, Math.max(320, Math.round((left.clientWidth || panes.clientWidth * .54) * Math.min(2, devicePixelRatio))));
  const height = Math.round(width * .87);
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', t('walkIn') + ' / ' + tr(person.name));
  const surface = raster(width, height);
  const tale = div(left, 'mv-tale');
  tale.setAttribute('role', 'status');
  const controls = row(left);
  const status = note(left, t('walkHelp'));
  status.setAttribute('role', 'status');
  const counter = heading(right, t('visited'), '0 / 10').querySelector('small');
  const shelf = div(right, 'mv-shelf');
  const buttons = [];


  let strip;
  function draw() {
    const view = camera(width, height, options.quarter, options.overhead);
    const scene = house(state, person, ui.level, view, options);
    surface.draw(scene, view, options.dusk, (pixels, top, rows) => {
      strip ??= new ImageData(pixels, width, STRIP);
      ctx.putImageData(strip, 0, top, 0, 0, width, rows);
    });
    canvas.classList.toggle('mv-dusk', options.dusk);
  }

  function visit(target) {
    const path = route(state, options.at, target);
    if (!path.length) {
      status.textContent = t('noRoute');
      return;
    }
    options.path = path.slice(0, -1);
    options.at = path.at(-1);
    status.textContent = t('steps') + ' ' + (path.length - 1) + ' / ' +
      t('row') + ' ' + (Math.floor(options.at / 7) + 1) + ' / ' + t('col') + ' ' + (options.at % 7 + 1);
    if (target < FLOOR) {
      const end = state.floor.placed.get(target).find(cell => neighbours(options.at).includes(cell));
      options.turn = direction(options.at, end);
      options.selected = target;
      seen.add(target);
      counter.textContent = seen.size + ' / 10';
      tale.replaceChildren();
      make(tale, 'strong', item(ui, target));
      make(tale, 'p', tr(person.items[target][1]));
      if (seen.size === 10) make(tale, 'small', t('visitAll'));
      buttons[target].textContent = '✓ ' + item(ui, target);
    } else {
      if (path.length > 1) options.turn = direction(path.at(-2), options.at);
      options.selected = null;
      tale.replaceChildren();
      make(tale, 'p', tr(person.ending));
    }
    for (const [i, b] of buttons.entries()) b.setAttribute('aria-pressed', String(i === options.selected));
    draw();
    // A pointer choice below the fold should reveal both the object and its
    // story. Preserve keyboard focus and scroll position for Tab navigation.
    if (matchMedia('(max-width:720px)').matches && !document.activeElement?.matches(':focus-visible')) {
      canvas.scrollIntoView({ block: 'start' });
    }
  }

  canvas.addEventListener('click', event => {
    const rect = canvas.getBoundingClientRect();
    const target = surface.pick((event.clientX - rect.left) * width / rect.width,
      (event.clientY - rect.top) * height / rect.height);
    if (target >= 0) visit(target);
  });
  for (const [key, delta, symbol] of [['spinLeft', -1, '↶'], ['spinRight', 1, '↷']]) {
    const b = button(controls, symbol, key, () => {
      options.quarter = (options.quarter + delta + 4) % 4;
      draw();
    });
    b.title = t(key);
    b.setAttribute('aria-label', t(key));
  }
  for (const key of ['overhead', 'dusk']) {
    const b = button(controls, t(key), key, () => {
      options[key] = !options[key];
      b.setAttribute('aria-pressed', String(options[key]));
      draw();
    });
    b.setAttribute('aria-pressed', 'false');
  }
  button(controls, t('doorway'), 'doorway', () => visit(FLOOR + state.room.door));
  button(controls, t('previous'), 'plan', returnToPlan, 'mv-primary');
  for (let i = 0; i < person.items.length; i++) {
    const b = paint(button(shelf, item(ui, i), 'see-' + i, () => visit(i)), i);
    buttons.push(b);
  }
  make(tale, 'p', tr(person.ending));
  draw();
}
