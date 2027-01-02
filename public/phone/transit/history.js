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

function gameTime(ms) {
  const total = Math.floor(Number(ms) / 60000);
  const minute = ((total % 1440) + 1440) % 1440;
  return String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
}

export function history(ui, pack, settlement) {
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

  const money = settlement?.snapshot?.();
  const won = value => Number(value || 0).toLocaleString() + '원';
  const fareStatus = row => row.status === 'completed' ? t('fareCompleted')
    : row.status === 'canceled' ? t('fareCanceled')
    : row.status === 'refunded' ? t('fareRefunded') : row.status === 'adjusted' ? t('fareAdjusted') : String(row.status || '');
  const fareRows = money?.ledger?.length ? money.ledger.map(row =>
    arr('<span style="overflow-wrap:anywhere">' + esc(row.route) + '</span>',
      won(row.charged) + (row.refunded ? ' · ' + t('fareReturned') + ' ' + won(row.refunded) : '') +
      (row.disputeExpectedFare != null ? ' · ' + t('fareExpected') + ' ' + won(row.disputeExpectedFare) : '') ) +
    m(esc(row.from) + ' → ' + esc(row.to) + ' · ' + fareStatus(row) +
      (row.alightAt ? ' · ' + t('fareAlighted') + ' ' + gameTime(row.alightAt) : '') +
      (row.transferExpiresAt ? ' · ' + t('fareExpires') + ' ' + gameTime(row.transferExpiresAt) : '') +
      (row.canceledAt ? ' · ' + t('fareCanceledAt') + ' ' + gameTime(row.canceledAt) : ''))
  ).join('<hr>') : note(t('fareHistoryEmpty'));
  const fareWallet = money ? card(t('fareLedger'),
    arr(t('balance'), won(money.balance)) +
    (money.transfer ? arr(t('transferValid'), esc(money.transferTo) + ' · ' + t('fareExpires') + ' ' +
      new Date(money.transferExpiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : '') +
    (money.active ? arr(t('fareActive'), esc(money.active.route) + ' · ' + won(money.active.charged) +
      ' · ' + t('fareBoarded') + ' ' + new Date(money.active.boardedAt || money.active.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : '') +
    (money.transfer ? note(t('fareRemaining') + ': ' + money.transferRemainingMin + ' ' + t('mins')) : '') +
    fareRows
  ) : '';
  const recent = trips.map(r => arr('<span style="overflow-wrap:anywhere">' + place(r.region) + ' ' +
    esc(r.route) + '</span>', '<time style="white-space:nowrap">' + koreaDate(r.time) + '</time>') +
    m(place(r.from) + ' → ' + place(r.to)) + (r.transfer ? ' ' + m('✓ ' + t('switch')) : '')).join('<hr>');
  return fareWallet +
    card(t('challenge'), challenges + arr(t('regions'), stamp(areas.size, AREA_GOAL)) +
    arr(t('areaTransfer'), stamp(crossed ? 1 : 0, 1)) + earned + note(t('savedGoals'))) +
    card(t('records'), recent ? note(t('tripList')) + recent : note(t('historyEmpty')));
}
