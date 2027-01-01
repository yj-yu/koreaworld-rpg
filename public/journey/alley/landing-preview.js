import { cellName, CELL_COUNT } from './blueprint.js';

// This overlay has no independent game state. A hypothetical pump time
// must not give credit for rescues that relied on a different waterline.
export function landingPreview(host, block, report, ui) {
  const { append, section, t } = ui;
  const map = section(host, 'water-map');
  map.setAttribute('role', 'group');
  map.setAttribute('aria-label', t('waterOverview'));
  const cells = new Map(block.pads.map(p => [p.cell, p]));
  const { boat, switchAt, animals } = block.flood;
  const entries = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    const card = append(map, 'div');
    const pad = cells.get(i);
    if (!pad) {
      card.setAttribute('aria-hidden', 'true');
      continue;
    }
    const passenger = animals.find(a => a.at === pad.id);
    const title = passenger ? t(passenger.kind) : pad.id === boat ? t('boatAt') :
      pad.id === switchAt ? t('pumpAt') : t(pad.name);
    const marker = passenger ? '♥' : pad.id === boat ? '★' : pad.id === switchAt ? '↓' : '';
    append(card, 'small', cellName(i));
    const icon = append(card, 'strong');
    const pickup = report?.pickups.find(p => p.cell === i);
    entries.push({ card, pad, title, icon, pickup, marker });
  }
  const caption = append(host, 'small');
  append(host, 'small', t('waterKey'));
  return (row, activation) => {
    const exact = report && activation === report.activation && row.turn <= report.timeline.length;
    const at = exact ? (row.turn ? report.timeline[row.turn - 1].cell : block.byId.get(block.start).cell) : null;
    caption.textContent = exact ? t('waterRouteMap') + ' / ' + cellName(at) :
      report && activation !== report.activation ? t('waterRiskMap') : '';
    for (const { card, pad, title, icon, pickup, marker } of entries) {
      const wet = row.submerged.includes(pad.cell);
      const saved = exact && pickup && pickup.saved <= row.turn;
      const here = at === pad.cell;
      card.dataset.wet = String(wet);
      card.dataset.here = String(here);
      const role = saved ? '✓' : marker;
      icon.textContent = (wet ? '≈' : '') + role || '-';
      card.title = [cellName(pad.cell), title, wet && t('simWet'), saved && t('onBoard'), here && t('current')]
        .filter(Boolean).join(' / ');
      card.setAttribute('role', 'img');
      card.setAttribute('aria-label', card.title);
    }
  };
}
