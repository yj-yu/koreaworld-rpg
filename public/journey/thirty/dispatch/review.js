import { clock, tickSeconds } from './engine.js';
import { compare, gapIssue, metrics } from './analysis.js';
import {
  code, el, group, button, toggle, table, sec, signed, markText, actionName
} from './widgets.js';

function occupancy(stop, seats) {
  const row = group('load');
  const meter = el('meter');
  meter.min = 0;
  meter.max = seats;
  meter.value = stop.riders;
  meter.setAttribute('aria-hidden', 'true');
  row.append(meter, el('span', '', stop.riders + '/' + seats));
  return row;
}

export function serviceTable(scene, trip, ctx) {
  const { t } = ctx;
  const rows = trip.stops.map(stop => [
    code(stop.stop),
    clock(scene, stop.time),
    stop.alight,
    stop.boarded,
    occupancy(stop, trip.bus.seats),
    stop.left,
    sec(stop.dwell, t)
  ]);
  return table(t.details, [t.station, t.time, t.alight, t.boarded, t.onboard, t.left, t.extra], rows);
}

export function queues(scene, trip, ctx, stop) {
  const { name, t } = ctx;
  const tabs = group('choices');
  for (let i = 0; i < 3; i++) {
    const label = code(i) + ' ' + name(scene.stops[i]);
    tabs.append(toggle('stop-' + i, label, i === stop));
  }
  const headers = [t.arrived, t.heading, t.waiting, t.boarded, t.left];
  const waiting = trip.groups[stop].map(batch => [
    clock(scene, batch.tick), code(batch.to), batch.remaining,
    batch.later ? '-' : batch.boarded, batch.later ? t.next : batch.left
  ]);
  const title = name(scene.stops[stop]) + ' / ' + clock(scene, trip.stops[stop].time);
  return group('passengers', tabs, waiting.length ? table(title, headers, waiting) : el('p', 'dim', t.noRiders));
}

function timelinePlot(scene, trips, chosen, t) {
  const rail = group('sequence');
  const start = trips[0].stops[3].time;
  const end = trips[trips.length - 1].stops[3].time;
  const span = Math.max(end - start, 1);
  const bounds = group('line', el('span', '', clock(scene, start)), el('span', '', clock(scene, end)));
  for (let index = 0; index < trips.length; index++) {
    const trip = trips[index];
    const pin = el('span', 'pin', index + 1);
    pin.style.left = (100 * (trip.stops[3].time - start) / span) + '%';
    if (index === chosen) pin.classList.add('td-selected');
    if (gapIssue(scene, trip.gap)) pin.classList.add('td-tight');
    rail.append(pin);
  }
  rail.setAttribute('aria-hidden', 'true');
  return group('plot', el('strong', '', t.terminal), rail, bounds);
}

export function schedule(scene, record, selected, t) {
  const rows = record.trips.map((trip, i) => {
    const link = toggle('review-' + i, String(i + 1), selected === i);
    link.setAttribute('aria-label', t.bus + ' ' + (i + 1) + ' / ' + t.replay);
    return [
      link,
      actionName(trip.key, t),
      clock(scene, trip.stops[0].time),
      clock(scene, trip.stops[3].time),
      markText('', sec(trip.gap, t), Boolean(gapIssue(scene, trip.gap))),
      sec(trip.delay, t)
    ];
  });
  const columns = [t.bus, t.direction, 'A', 'D', t.gap, t.delay];
  return group('history', timelinePlot(scene, record.trips, selected, t),
    el('p', 'dim', t.reviewTip), table(t.history, columns, rows));
}

function numericRow(label, actual, other, suffix = '') {
  const gap = actual - other;
  return [label, actual + suffix, other + suffix, signed(gap) + suffix];
}

export function comparison(scene, commands, t) {
  const delta = compare(scene, commands);
  const main = delta.actual.state;
  const alt = delta.other.state;
  const a = metrics(scene, main), b = metrics(scene, alt);
  const labels = [t.compare, scene.hold ? t.held : t.release, scene.hold ? t.release : t.held, t.change];
  const rows = [
    numericRow(t.total, tickSeconds * main.delay, tickSeconds * alt.delay, t.sec),
    numericRow(t.boarded, a.riders, b.riders),
    numericRow(t.longest, tickSeconds * main.wait, tickSeconds * alt.wait, t.sec),
    numericRow(t.combined, main.totalWait * tickSeconds, alt.totalWait * tickSeconds, t.sec),
    numericRow(t.busiest, a.peak, b.peak),
    numericRow(t.misses, a.misses, b.misses),
    numericRow(t.dwell, a.delayedStops, b.delayedStops)
  ];
  if (a.meanWait != null && b.meanWait != null) {
    rows.splice(3, 0, numericRow(t.average, a.meanWait, b.meanWait, t.sec));
  }
  const arrivals = delta.differences.map((change, index) => [
    index + 1,
    clock(scene, delta.actual.trips[index].stops[3].time),
    clock(scene, delta.other.trips[index].stops[3].time),
    signed(change.terminal * tickSeconds) + t.sec
  ]);
  return group('compare', el('p', 'dim', t.counter), table(t.compare, labels, rows),
    table(t.difference, [t.bus, t.chosen, t.alternate, t.change], arrivals));
}

export function playback(scene, trip, ctx, index) {
  const { t } = ctx;
  const times = trip.stops.slice(0, 3).map(stop => stop.transit);
  return group('playback',
    group('line', markText(t.ready, clock(scene, trip.bus.ready)), markText(t.due, clock(scene, trip.bus.due)),
      markText(t.travel + ' AB / BC / CD', times.map(gap => sec(gap, t)).join(' / '))),
    serviceTable(scene, trip, ctx),
    el('p', 'dim', t.recovery),
    group('buttons', button('fork-' + index, t.before), button('back', t.back)));
}
