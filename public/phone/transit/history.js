import { t } from './labels.js';
import { AREA_GOAL, LINE_GOAL, readChallenges } from './journal.js';

function stamp(count, goal) {
  return count >= goal ? '<em>✓ ' + count + '</em>' : count + ' / ' + goal;
}

function serviceAreas(pack) {
  if (!pack) return [];
  if (pack.areaNames?.length) return [...new Set(pack.areaNames)];
  const names = new Set();
  for (const route of pack.routes || []) names.add(route.areaName ?? pack.name);
  return names.size ? [...names] : [pack.name];
}

function koreaDate(ms) {
  return new Date(ms + 9 * 3600000).toISOString().slice(0, 10);
}

export function history(ui, pack) {
  const { sv, card, arr, note, m, esc, nm } = ui;
  const { trips, areas, crossed } = readChallenges(sv.regional);
  const place = name => esc(nm(name));
  const current = serviceAreas(pack);
  const challenges = current.map(region => {
    const local = areas.get(region);
    return '<b>' + place(region) + '</b>' +
      arr(t('lines'), stamp(local?.lines.length ?? 0, LINE_GOAL)) +
      arr(t('switch'), stamp(local?.transferred ? 1 : 0, 1));
  }).join('<hr>');
  const achievements = [];
  for (const { region, lines, transferred } of areas.values()) {
    const titles = [];
    if (lines.length === LINE_GOAL) titles.push(t('lines'));
    if (transferred) titles.push(t('switch'));
    if (titles.length) achievements.push('<b>' + place(region) + '</b> ' + m(titles.join(', ')));
  }
  const earned = achievements.length ? '<details><summary>' + t('earned') + ' (' + achievements.length +
    ')</summary>' + achievements.join('<br>') + '</details>' : '';
  const recent = trips.map(r => arr('<span style="overflow-wrap:anywhere">' + place(r.region) + ' ' +
    esc(r.route) + '</span>', '<time style="white-space:nowrap">' + koreaDate(r.time) + '</time>') +
    m(place(r.from) + ' → ' + place(r.to)) + (r.transfer ? ' ' + m('✓ ' + t('switch')) : '')).join('<hr>');
  return card(t('challenge'), challenges + arr(t('regions'), stamp(areas.size, AREA_GOAL)) +
    arr(t('areaTransfer'), stamp(crossed ? 1 : 0, 1)) + earned + note(t('savedGoals'))) +
    card(t('records'), recent ? note(t('tripList')) + recent : note(t('historyEmpty')));
}
