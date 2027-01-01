import { behaviourOf, behaviours, isPassenger } from './flood-design.js';
import { cellName, flags } from './blueprint.js';
import { isClue, periodOf, periods } from './case-design.js';

export function markName(flag, t) {
  if (!flag) return '';
  if (isPassenger(flag)) return t(flags[flag]) + ' / ' + t(behaviours[behaviourOf(flag)]);
  return t(flags[flag]) + (isClue(flag) ? ' / ' + t(periods[periodOf(flag)]) : '');
}

export function analysisPanel(host, plan, result, onSelect, revise, ui) {
  host.replaceChildren();
  const info = result?.evidence;
  if (!info) return;
  const { append, button, t } = ui;
  const coords = new Map(plan.cells.map((_, i) => ['plot' + i, i]));
  const name = id => cellName(coords.get(id));
  if (result.suggestions) {
    append(host, 'strong', t('caseRepair'));
    append(host, 'span', t(result.suggestions.length ? 'caseRepairGuide' : 'caseNoRepair'));
    for (const { cell, kind } of result.suggestions.slice(0, 3)) {
      const current = t(flags[plan.cells[cell][1]]);
      const line = cellName(cell) + ' / ' + current + ' → ' + t(kind);
      button(host, line, 'revise-' + cell + '-' + kind, () => revise(cell, kind));
    }
    if (result.suggestions.length) append(host, 'small', t('caseRepairUndo'));
  }
  append(host, 'strong', t('caseAnalysis') + ' / ' + info.total);
  for (const reading of info.readings) {
    const i = coords.get(reading.at);
    const b = button(host, '', 'inspect-' + i, () => onSelect(i));
    const title = name(reading.at) + ' / ' + markName(plan.cells[i][1], t);
    append(b, 'b', title);
    append(b, 'span', t('caseOne') + ' ' + reading.remaining + ' / ' + info.total);
    if (reading.needed) append(b, 'small', t('caseRequired'));
    const value = typeof reading.value === 'number' ? t('bellHops') + ' ' + reading.value : t(reading.value);
    append(b, 'span', value);
    b.title = t('caseReview');
  }
  if (info.alternatives.length) {
    append(host, 'strong', t('caseCombinations'));
    const list = append(host, 'ul');
    for (const combo of info.alternatives) append(list, 'li', combo.map(name).join(' + '));
    append(host, 'small', t('caseTiming'));
  }
}
