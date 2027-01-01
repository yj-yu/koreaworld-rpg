import { landingPreview } from './landing-preview.js';
import { construct, cellName } from './blueprint.js';
import { waterChart } from './flood-design.js';

function plot(host, block, checked, ui) {
  const { t, append, button, section } = ui;
  const natural = waterChart(block);
  const details = checked?.rescue;
  const level = n => n < 0 ? t('dryBed') : n + ' cm';
  const names = cells => cells.map(cellName).join(', ');
  const labels = natural.map(row => row.turn ? String(row.turn) : t('simInitial'));
  append(host, 'strong', t('simTitle'));
  append(host, 'small', t('simExplain'));
  const controls = section(host, 'row');
  const pumpLabel = append(controls, 'label', t('simActive'));
  const pump = append(pumpLabel, 'select');
  pump.dataset.cat = 'sim-pump';
  append(pump, 'option', t('simNone')).value = '0';
  for (let i = 1; i <= block.turns; i++) append(pump, 'option', String(i)).value = String(i);
  const axis = section(host, 'water-axis');
  axis.setAttribute('role', 'group');
  axis.setAttribute('aria-label', t('simCompare'));
  const markers = natural.map(row => {
    const tick = button(axis, '', 'water-' + row.turn, () => inspect(row.turn));
    const normal = append(tick, 'span', '', 'ac-normal');
    const adjusted = append(tick, 'span', '', 'ac-adjusted');
    const number = append(tick, 'small', String(row.turn));
    number.setAttribute('aria-hidden', 'true');
    normal.style.height = Math.max(2, row.depth * .62) + 'px';
    return { tick, adjusted };
  });
  const at = append(host, 'div', '', 'ac-water-detail');
  at.setAttribute('role', 'status');
  const warning = append(host, 'small', '', 'ac-pump-warning');
  const slide = append(host, 'input');
  slide.type = 'range';
  slide.min = '0';
  slide.max = String(block.turns);
  slide.dataset.cat = 'sim-turn';
  slide.setAttribute('aria-label', t('simAfter'));
  const preview = landingPreview(host, block, details, ui);
  let rows;
  function inspect(turn) {
    const row = rows[turn];
    preview(row, Number(pump.value) || null);
    const tick = markers[turn].tick;
    const left = tick.getBoundingClientRect().left - axis.getBoundingClientRect().left;
    if (left < 0 || left + tick.offsetWidth > axis.clientWidth) {
      axis.scrollLeft += left - (axis.clientWidth - tick.offsetWidth) / 2;
    }
    slide.value = String(turn);
    slide.setAttribute('aria-valuetext', labels[turn] + ' / ' + level(row.depth));
    at.replaceChildren();
    const title = turn ? t('simAfter') + ' ' + turn : t('simInitial');
    append(at, 'strong', title + ' / ' + level(natural[turn].depth) + ' → ' + level(row.depth));
    append(at, 'div', row.submerged.length ? t('simWet') + ' / ' + names(row.submerged) : t('simDry'));
    if (row.danger.length) append(at, 'div', t('simWetAnimals') + ' / ' + names(row.danger));
    if (row.remaining) append(at, 'div', t('pumpLeft') + ' ' + row.remaining);
    markers.forEach(({ tick }, i) => tick.setAttribute('aria-pressed', String(turn === i)));
  }
  function draw(activation) {
    pump.value = String(activation ?? 0);
    rows = waterChart(block, activation);
    warning.textContent = activation && natural[activation - 1].switchWet ? t('simBlocked') : '';
    for (const [i, { tick, adjusted }] of markers.entries()) {
      const row = rows[i];
      adjusted.style.height = Math.max(2, row.depth * .62) + 'px';
      tick.title = labels[i] + ' / ' + level(natural[i].depth) + ' → ' + level(row.depth);
      tick.setAttribute('aria-label', tick.title);
      tick.dataset.danger = String(row.danger.length > 0);
    }
    inspect(activation ?? block.flood.rises[0][0]);
  }
  pump.onchange = () => draw(Number(pump.value) || null);
  slide.oninput = () => inspect(Number(slide.value));
  draw(details?.activation ?? null);
  if (!details) return;
  button(controls, t('simReplay'), 'sim-reset', () => draw(details.activation));
  append(host, 'strong', t('simPickups') + ' / ' + t('simSpare') + ' ' + details.spare);
  for (const pickup of details.pickups) {
    const expiry = pickup.deadline === null ? t('simNoRisk') : t('simLast') + ' ' + (pickup.deadline - 1);
    append(host, 'div', cellName(pickup.cell) + ' ' + t(pickup.kind) + ' / ' + pickup.saved + ' / ' + expiry);
  }
  const solution = append(host, 'details');
  append(solution, 'summary', t('simWalk'));
  const moves = append(solution, 'ol');
  for (const step of details.timeline) {
    const action = block.byId.has(step.key) ? t(step.event) : t(step.key);
    const text = [cellName(step.cell), action, level(step.depth), t('energy') + ' ' + step.energy].join(' / ');
    button(append(moves, 'li'), text, 'verify-' + step.turn, () => {
      draw(details.activation);
      inspect(step.turn);
      at.scrollIntoView({ block: 'nearest' });
      slide.focus({ preventScroll: true });
    });
  }
}

// Keep draws independent of the editable snapshot. Previewing a pump
// must never change a saved plan or count as a verified rescue.
export function previewWater(host, plan, checked, ui) {
  host.replaceChildren();
  const block = checked?.block ?? construct(plan).block;
  if (block?.flood) plot(host, block, checked, ui);
}
