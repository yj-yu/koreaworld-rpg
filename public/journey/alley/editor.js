import { LETTER, postSettings } from './post-design.js';
import { previewLights } from './post-preview.js';
import { BOAT, PUMP, behaviours, behaviourOf, isPassenger, withBehaviour, tides, pumps, releases } from './flood-design.js';
import { previewWater } from './flood-preview.js';
import { isClue, periodOf, periods, setPeriod } from './case-design.js';
import { markName, analysisPanel } from './evidence-panel.js';
import { readPlan } from './plan-code.js';
import { COLS, flags, legalFlag, tiles, weather, limits, cellName, MAX_PLACES } from './blueprint.js';
import { studioFor } from './drafting.js';

const symbols = ['', '◎', '★', '☀ 1', '☀ 2', '☀', '◉', '◐', '◑', '♟', '♥', '♫', '↕', '🐾', '↔'];
const symbol = flag => flag === LETTER ? '✉' : flag === BOAT ? '★' : flag === PUMP ? '↓' :
  isPassenger(flag) ? ['🐕', '🐤', '🐇'][withBehaviour(flag, 0) - PUMP - 1] : symbols[isClue(flag) ? setPeriod(flag, 0) : flag];
const modeName = plan => plan.post ? 'buildPost' : plan.flood ? 'buildRescue' : plan.search ? 'buildSearch' : plan.night ? 'nightBuild' : 'dayBuild';

export function editor(city, host, ui) {
  const { append, button, section, t, back, play } = ui;
  const draft = studioFor(city);
  let swapping = false, replacing = null, message = '', checked = null;
  const header = section(host, 'row');
  button(header, '← ' + t('back'), 'directory', back);
  const heading = append(header, 'strong');
  const panes = section(host, 'panes');
  const left = section(panes, 'canvas');
  const right = section(panes, 'tools');
  const presets = section(left, 'row');
  const hint = append(left, 'p');
  const grid = section(left, 'grid');
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', t('buildGrid'));
  const commands = section(left, 'row');
  const report = section(left, 'report');
  report.setAttribute('role', 'status');
  const analysis = section(left, 'evidence');
  const selected = append(right, 'h3');
  const palette = section(right, 'palette');
  const marks = section(right, 'palette');
  const rules = append(right, 'p');
  const settings = section(right, 'row');
  const tools = section(right, 'row');
  const share = append(host, 'details');
  append(share, 'summary', t('shareAlley'));
  const code = append(share, 'textarea');
  code.setAttribute('aria-label', t('shareAlley'));
  code.rows = 2;
  code.maxLength = 128;
  code.spellcheck = false;
  code.autocapitalize = 'characters';
  const io = section(share, 'row');
  const response = append(share, 'p');
  response.setAttribute('role', 'status');
  const shelf = append(host, 'details');
  append(shelf, 'summary', t('slotsTitle'));
  const slots = section(shelf, 'shelf');
  append(host, 'p', t('tabOnly'));
  function focus(key) {
    host.querySelector('[data-cat="' + key + '"]')?.focus({ preventScroll: true });
  }
  function refresh(key) {
    const old = document.activeElement?.dataset.cat;
    render();
    if (key || old) focus(key || old);
  }
  function change(fn) {
    swapping = false;
    replacing = null;
    message = '';
    if (fn()) {
      checked = null;
      response.textContent = '';
    }
    refresh();
  }
  function inspect() {
    checked = draft.inspect();
    message = '';
    refresh();
    if (checked.error) report.scrollIntoView({ block: 'nearest' });
    return checked;
  }
  function explanation(result) {
    if (result.error) {
      const cells = result.cells?.map(cellName).join(', ');
      return t(result.error) + (cells ? ' / ' + cells : '');
    }
    const missing = result.unused.map(cellName).join(', ');
    return t('hasRoute') + ' ' + result.steps.length +
      (missing ? ' / ' + t('unusedPlot') + ' ' + missing : '');
  }
  function selectCell(i) {
    if (swapping) {
      change(() => draft.swap(i));
    } else {
      draft.focus(i);
      refresh('cell-' + i);
    }
  }
  function drawGrid(plan) {
    grid.replaceChildren();
    for (const [i, [type, flag]] of plan.cells.entries()) {
      const b = button(grid, '', 'cell-' + i, () => selectCell(i));
      b.dataset.tile = String(type);
      b.setAttribute('aria-pressed', String(i === draft.selected));
      b.setAttribute('aria-label', [cellName(i), t(tiles[type].name), plan.post && flag === 2 ? t('mailSlot') : markName(flag, t)].filter(Boolean).join(' / '));
      append(b, 'small', cellName(i));
      append(b, 'strong', symbol(flag) || (type ? tiles[type].y + 'm' : '+'));
      if (type) append(b, 'span', t(tiles[type].name));
      b.addEventListener('keydown', event => {
        const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: COLS, ArrowUp: -COLS }[event.key];
        if (!delta) return;
        event.preventDefault();
        const target = i + delta;
        if (Math.abs(delta) === 1 && Math.floor(i / COLS) !== Math.floor(target / COLS)) return;
        focus('cell-' + target);
      });
    }
  }
  function select(key, values, current) {
    const label = append(settings, 'label', t(key + 'Plan'));
    const field = append(label, 'select');
    field.dataset.cat = key === 'tide' ? 'tide-plan' : key;
    for (const [index, value] of values.entries()) append(field, 'option', value).value = String(index);
    field.selectedIndex = current;
    field.addEventListener('change', () => change(() => draft.change(key, field.selectedIndex)));
  }
  function drawTools(plan) {
    const [type, flag] = plan.cells[draft.selected];
    selected.textContent = [cellName(draft.selected), t(tiles[type].name), plan.post && flag === 2 ? t('mailSlot') : markName(flag, t)].filter(Boolean).join(' / ');
    palette.replaceChildren();
    append(palette, 'strong', t('chooseTile'));
    for (const [n, tile] of tiles.entries()) {
      const b = button(palette, t(tile.name), 'tile-' + n, () => change(() => draft.paint(n)));
      b.setAttribute('aria-pressed', String(type === n));
      if (n) append(b, 'small', tile.y + 'm');
    }
    marks.replaceChildren();
    const behaviour = isPassenger(flag) ? behaviourOf(flag) : 0;
    const phase = isClue(flag) ? periodOf(flag) : 0;
    append(marks, 'strong', t('chooseFlag'));
    for (const [n, name] of flags.entries()) {
      if (!legalFlag(plan.night, n, plan.search, plan.flood, plan.post)) continue;
      if (isPassenger(n) && behaviourOf(n) !== behaviour) continue;
      if (isClue(n) && periodOf(n) !== phase) continue;
      const b = button(marks, (symbol(n) + ' ' + t(plan.post && n === 2 ? 'mailSlot' : name)).trim(), 'flag-' + n, () => change(() => draft.mark(n)));
      b.setAttribute('aria-pressed', String(n === flag));
      b.disabled = !type;
    }
    if (isClue(flag)) {
      append(marks, 'strong', t('clueWindow'));
      for (const [p, name] of periods.entries()) {
        const b = button(marks, t(name), 'phase-' + p, () => change(() => draft.mark(setPeriod(flag, p))));
        b.setAttribute('aria-pressed', String(p === phase));
      }
    }
    if (isPassenger(flag)) {
      append(marks, 'strong', t('simBehaviour'));
      for (const [i, name] of behaviours.entries()) {
        const b = button(marks, t(name), 'animal-' + i, () => change(() => draft.mark(withBehaviour(flag, i))));
        b.setAttribute('aria-pressed', String(behaviour === i));
      }
    }
    rules.textContent = t(plan.post ? 'designPost' : plan.flood ? 'designRescue' : plan.search ? 'designSearch' : plan.night ? 'designNight' : 'designDay');
    settings.replaceChildren();
    select('weather', weather.map(t), plan.weather);
    select('limit', limits.map(String), plan.limit);
    if (plan.post) {
      for (const [key, options] of Object.entries(postSettings)) {
        select(key, key === 'span' || key === 'offset' ? options : options.map(t), plan[key]);
      }
    }
    if (plan.flood) {
      select('tide', tides.map(o => t(o.title)), plan.tide);
      select('pump', pumps.map(o => t(o.title) + ' / −' + o.relief + ' cm / ' + o.duration + ' ' + t('turn')), plan.pump);
      select('release', releases.map(n => String(n + 1)), plan.release);
    }
    tools.replaceChildren();
    button(tools, t('previewPlan'), 'inspect', inspect);
    button(tools, t('playPlan'), 'testPlan', () => {
      const result = inspect();
      if (result.block) play(result);
    }).className = 'ac-primary';
  }
  function drawSlots() {
    slots.replaceChildren();
    for (const [i, layout] of draft.slots.entries()) {
      const row = section(slots, 'row');
      append(row, 'span', (i + 1) + ' / ' + (layout ? t(modeName(layout)) : t('emptyCell')));
      button(row, t(replacing === i ? 'slotReplace' : 'slotSave'), 'save-' + i, () => {
        if (layout && replacing !== i) replacing = i;
        else {
          draft.save(i);
          replacing = null;
          message = t('kept');
        }
        refresh();
      });
      button(row, t('slotOpen'), 'load-' + i, () => change(() => draft.restore(i))).disabled = !layout;
    }
  }
  function render() {
    const plan = draft.plan;
    const count = plan.cells.filter(([type]) => type).length;
    heading.textContent = t(modeName(plan)) + ' / ' + count + ' / ' + MAX_PLACES;
    hint.textContent = t(swapping ? 'pickOther' : 'selectCell');
    drawGrid(plan);
    drawTools(plan);
    drawSlots();
    undo.disabled = !draft.canUndo;
    redo.disabled = !draft.canRedo;
    swap.setAttribute('aria-pressed', String(swapping));
    if (plan.post) previewLights(analysis, plan, checked, offset => {
      change(() => draft.change('offset', offset));
      inspect();
      analysis.scrollIntoView({ block: 'nearest' });
    }, ui);
    else if (plan.flood) previewWater(analysis, plan, checked, ui);
    else analysisPanel(analysis, plan, checked, i => {
      swapping = false;
      selectCell(i);
      selected.scrollIntoView({ block: 'nearest' });
    }, (cell, kind) => {
      change(() => draft.revise(cell, kind));
      inspect();
      report.scrollIntoView({ block: 'nearest' });
    }, ui);
    report.dataset.error = String(!!checked?.error);
    report.textContent = message || (checked ? explanation(checked) : '');
  }
  for (const night of [false, true]) {
    const key = night ? 'sampleNight' : 'sampleDay';
    button(presets, t(key), key, () => change(() => draft.reset(night)));
  }
  button(presets, t('sampleSearch'), 'sampleSearch', () => change(() => draft.reset('search')));
  button(presets, t('sampleRescue'), 'sampleRescue', () => change(() => draft.reset('flood')));
  button(presets, t('samplePost'), 'samplePost', () => change(() => draft.reset('post')));
  button(presets, t('clearPlan'), 'clearPlan', () => change(() => draft.reset(draft.plan.post ? 'post' : draft.plan.flood ? 'flood' : draft.plan.search ? 'search' : draft.plan.night, true)));
  const undo = button(commands, t('editorUndo'), 'editorUndo', () => change(draft.undo));
  const redo = button(commands, t('editorRedo'), 'editorRedo', () => change(draft.redo));
  button(commands, t('changeSides'), 'mirror', () => change(() => draft.mirror(true)));
  const swap = button(commands, t('swapPlaces'), 'swap', () => {
    swapping = !swapping;
    refresh();
  });
  button(io, t('exportPlan'), 'export', () => {
    const result = inspect();
    response.textContent = explanation(result);
    if (result.code) {
      code.value = result.code;
      code.select();
    }
  });
  button(io, t('copyPlan'), 'copy', async () => {
    const result = inspect();
    if (!result.code) {
      response.textContent = explanation(result);
      return;
    }
    code.value = result.code;
    try {
      await navigator.clipboard.writeText(result.code);
      if (code.value === result.code) response.textContent = t('copySuccess');
    } catch {
      if (code.value !== result.code) return;
      code.select();
      response.textContent = t('copyManually');
    }
  });
  append(share, 'p', t('caseBlindHelp'));
  button(io, t('caseBlind'), 'blind', () => {
    const result = readPlan(code.value);
    // An editor error may include the exact cell of a clue. This path
    // deliberately keeps both the incoming plan and its analysis hidden.
    if (!result.block?.search) {
      response.textContent = t(result.error ? 'badBlueprint' : 'caseOnly');
      return;
    }
    response.textContent = '';
    play(result);
  });
  button(io, t('loadPlan'), 'import', () => {
    const result = draft.importCode(code.value);
    if (result.error) {
      response.textContent = explanation(result);
      return;
    }
    swapping = false;
    replacing = null;
    checked = result;
    message = '';
    response.textContent = t('imported');
    refresh();
  });
  render();
  return { render };
}
