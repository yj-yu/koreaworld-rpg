import { assess, cellName, construct, CELL_COUNT } from './blueprint.js';
import { lightAt } from './lamplight.js';
import { postSettings } from './post-design.js';

export function timetable(block) {
  const frames = [];
  const totals = new Map();
  for (let turn = 1; turn <= block.turns; turn++) {
    const cells = Array(CELL_COUNT).fill(null);
    for (const p of block.pads) {
      const light = lightAt(block, p.id, turn);
      cells[p.cell] = light;
      totals.set(p.cell, (totals.get(p.cell) ?? 0) + Number(light === 'lit'));
    }
    frames.push(cells);
  }
  return { frames, totals };
}

// Yield after each full check. Switching plans removes the results
// container, so no stale action can change the replacement document.
export function* compareSweeps(plan) {
  for (const [offset] of postSettings.offset.entries()) {
    const result = assess({ ...plan, offset });
    yield { offset, turns: result.steps?.length, sightings: result.mail?.sightings, error: result.error };
  }
}

function compare(host, plan, apply, { t, button, append }) {
  const results = append(host, 'div', '', 'ac-sweep-results');
  const query = compareSweeps(plan);
  const count = postSettings.offset.length;
  const status = append(host, 'small');
  status.setAttribute('role', 'status');
  function step() {
    if (!results.isConnected) return;
    const next = query.next();
    if (next.done) {
      status.textContent = '';
      return;
    }
    const { offset, turns, sightings, error } = next.value;
    status.textContent = t('sweepBusy') + ' ' + (offset + 1) + '/' + count;
    const text = '#' + (offset + 1) + ' / ' + (error ? t('sweepImpossible') :
      t('turn') + ' ' + turns + ' / ' + t('mailSeen') + ' ' + sightings);
    const item = button(results, text, 'phase-use-' + offset, () => apply(offset));
    item.disabled = !!error || plan.offset === offset;
    item.setAttribute('aria-pressed', String(plan.offset === offset));
    if (!item.disabled) item.setAttribute('aria-label', t('sweepUse') + ' / ' + text);
    setTimeout(step, 0);
  }
  step();
}

const signs = { outside: '○', shadow: '◐', lit: '!' };
const titles = { outside: 'sweepClear', shadow: 'mailShade', lit: 'sweepHit' };

export function previewLights(host, plan, checked, apply, ui) {
  const { t, section, button, append } = ui;
  host.replaceChildren();
  const block = checked?.block ?? construct(plan).block;
  if (!block) return;
  const { frames, totals } = timetable(block);
  const report = checked?.mail;
  append(host, 'strong', t('sweepChart'));
  append(host, 'small', t('sweepTips'));
  append(host, 'small', t('mailLegend'));
  const map = section(host, 'sweep-map');
  const controls = section(host, 'row');
  const prev = button(controls, '←', 'sweep-prev', () => draw(turn - 1));
  prev.setAttribute('aria-label', t('sweepPrev'));
  const heading = append(controls, 'strong');
  const next = button(controls, '→', 'sweep-next', () => draw(turn + 1));
  next.setAttribute('aria-label', t('sweepNext'));
  const slider = append(host, 'input');
  slider.type = 'range';
  slider.min = '1';
  slider.max = String(block.turns);
  slider.dataset.cat = 'sweep-turn';
  slider.setAttribute('aria-label', t('sweepChart'));
  const info = append(host, 'div');
  info.setAttribute('role', 'status');
  const total = button(host, t('sweepAll'), 'sweep-total', () => {
    cumulative = !cumulative;
    draw(turn);
  });
  let turn = 1, cumulative = false;
  function draw(value) {
    turn = Math.max(1, Math.min(value, block.turns));
    slider.value = String(turn);
    heading.textContent = t('turn') + ' ' + turn + ' / ' + block.turns;
    prev.disabled = turn === 1;
    next.disabled = turn === block.turns;
    total.setAttribute('aria-pressed', String(cumulative));
    const action = report?.route[turn - 1];
    map.replaceChildren();
    frames[turn - 1].forEach((hit, index) => {
      const tile = append(map, 'div');
      if (!hit) return;
      tile.dataset.light = cumulative ? 'total' : hit;
      tile.dataset.onRoute = String(action?.cell === index);
      const amount = totals.get(index);
      if (cumulative) tile.style.background = 'hsl(38 90% ' + (97 - amount / block.turns * 46) + '%)';
      append(tile, 'small', cellName(index));
      append(tile, 'strong', cumulative ? String(amount) : signs[hit]);
      tile.setAttribute('role', 'img');
      tile.setAttribute('aria-label', cellName(index) + ' / ' + (cumulative ?
        t('sweepAll') + ' ' + amount : t(titles[hit])));
    });
    if (!report) {
      info.textContent = checked?.error ? t(checked.error) : t('sweepRoute');
      return;
    }
    if (!action) {
      info.textContent = t('delivered') + ' / ' + t('turn') + ' ' + report.route.length;
      return;
    }
    const key = block.byId.has(action.key) ? 'move' : action.key;
    info.textContent = [t('sweepReport'), t(key) + ' ' + cellName(action.cell),
      t('energy') + ' ' + action.energy, t('mailSeen') + ' ' + action.exposure].join(' / ');
  }
  slider.addEventListener('input', () => draw(slider.valueAsNumber));
  draw(1);
  if (report) append(host, 'small', [t('sweepSpare') + ' ' + report.spare,
    t('sweepHides') + ' ' + report.hidden, t('mailSeen') + ' ' + report.sightings].join(' / '));
  const run = button(host, t('sweepCompare'), 'sweep-compare', () => {
    run.disabled = true;
    append(host, 'small', t('sweepPhaseTip'));
    compare(host, plan, apply, ui);
  });
}
