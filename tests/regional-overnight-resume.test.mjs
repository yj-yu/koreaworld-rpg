import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { createRegional } from '../public/phone/transit/controller.js';
import { record } from '../public/phone/transit/journal.js';
import { t } from '../public/phone/transit/labels.js';
import { checkpoint, pendingTransfer, restoreTransfer } from '../public/phone/transit/resume.js';
import { beginTransfer, clockMinute, departureContext } from '../public/phone/transit/transfer.js';

const id = 'kr-chungcheong-cheongju';
const load = name => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + name + '.json', import.meta.url)));
const index = load('index'), raw = load(id);
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const base = preparePack(raw, id, project);
const friday = withCalendar(base, calendar('2026-12-18'));
const saturday = withCalendar(base, calendar('2026-12-19'));
const stop = code => base.stops.find(s => s.id === 'cheongju-CJB' + code).index;
const start = stop('283000111'), exit = stop('284000343'), dest = stop('274000285');

// These times belong to the game estimates. The last 710 reaches Ochang
// at 24:06. A 53 that started on Friday serves this same bay at 24:08.
function saveAtExit() {
  const journey = createPlanner(friday).plan(start, dest, 1349);
  assert.deepEqual(journey.legs.map(l => [friday.routes[l.route].name, l.depart, l.arrive]),
    [['710', 1350, 1446], ['53', 1448, 1456]]);
  const first = journey.legs.shift();
  assert.equal(first.to, exit);
  const state = { pack: friday, origin: exit, originArea: id, dest, plannedAt: 1349, journey };
  beginTransfer(state, first.arrive);
  const time = Date.parse('2026-12-19T00:06:00+09:00');
  return JSON.parse(JSON.stringify({
    pendingRegional: checkpoint(state, time), regional: record(null, friday, first, time)
  }));
}

test('overnight transfer uses the confirmed exit and the new service-day clock', () => {
  const saved = pendingTransfer(saveAtExit(), index.regions);
  const same = restoreTransfer(friday, saved, 1349);
  assert.deepEqual([same.arrival, same.plannedAt, same.ready], [1446, 1349, 1448]);
  const state = restoreTransfer(saturday, saved, 7);
  assert.deepEqual([state.arrival, state.plannedAt, state.ready], [6, 0, 8]);
  const planner = createPlanner(saturday);
  function resume(now) {
    const { from, minute, options } = departureContext(state, now);
    return planner.plan(from, state.dest, minute, options);
  }
  for (const now of [0, 6, 7, 8]) {
    const trip = resume(now);
    assert.equal(trip.legs[0].depart, 8);
    assert.equal(trip.arrive, 16);
  }
  assert.ok(resume(9).legs.filter(l => l.type === 'bus').every(l => l.depart >= 9));
  assert.equal(saved.arrival, 1446, 'reopening does not subtract a second day');
});

test('walks and the transfer buffer rebase together at year and leap-day boundaries', () => {
  const saved = saveAtExit().pendingRegional;
  const platform = { ...base.stops[exit], index: base.stops.length, id: 'other', x: base.stops[exit].x + 80 };
  for (const [before, after] of [['2026-12-31', '2027-01-01'], ['2028-02-29', '2028-03-01']]) {
    const updated = { ...saturday, serviceDate: after, stops: [...base.stops, platform] };
    const state = restoreTransfer(updated, { ...saved, board: { ...platform, area: id },
      arrival: 1440, serviceDate: before, extended: true }, 0);
    assert.deepEqual([state.footpath.depart, state.footpath.arrive, state.ready], [0, 2, 4]);
    assert.equal(departureContext(state, 1).options.maxTransfers, 4);
  }
});

test('an unrelated day, expired night or changed platform cannot revive a checkpoint', () => {
  const saved = saveAtExit().pendingRegional;
  for (const change of [
    { serviceDate: '2026-12-17' }, { serviceDate: '2026-12-20' }, { serviceDate: '' },
    { arrival: 1439 }, { arrival: 1620 }, { from: { ...saved.from, lon: 127 } }
  ]) assert.equal(restoreTransfer(saturday, { ...saved, ...change }, 6), null);
  for (const now of [-1, 180, 1440, NaN, undefined]) assert.equal(restoreTransfer(saturday, saved, now), null);
  assert.equal(restoreTransfer({ ...saturday, serviceDate: '2027-03-02' },
    { ...saved, serviceDate: '2027-02-29' }, 6), null);
});

function transferPhone(sv, { x, z }, minute, toast = assert.fail, save = assert.fail) {
  const buttons = new Map();
  let loads = 0;
  const join = (...parts) => parts.join(' ');
  const ui = {
    sv, toXZ: project, P: { x, z }, G: { clockH: () => minute() / 60, st: { mode: 'walk' },
      manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 } } },
    async json(path) {
      if (path === 'data/korea-bus-stops.json') return { k: [] };
      if (path === 'data/regional-transit/index.json') return index;
      assert.equal(path, 'data/regional-transit/' + id + '.json');
      loads++;
      return raw;
    },
    btn(label, action) { buttons.set(label, action); return label; },
    note: String, card: join, row: () => '', arr: join, esc: String, m: String, nm: String,
    dist: String, dir: () => '', redraw() {}, busy: () => false, toast, save
  };
  return { ui, buttons, loads: () => loads };
}

test('an open phone and a restarted phone both replan after midnight', async () => {
  const original = Date.now;
  const sv = saveAtExit();
  const { x, z } = base.stops[exit];
  let day = '2026-12-18', minute = 1349;
  const { ui, buttons, loads } = transferPhone(sv, { x, z }, () => minute);
  let phone;
  async function open() {
    phone = createRegional(ui);
    await phone.reload();
    phone.render();
    await buttons.get(t('resume'))();
    await new Promise(resolve => setImmediate(resolve));
    return phone.render();
  }
  try {
    Date.now = () => Date.parse(day + 'T00:00:00+09:00') + minute * 60000;
    assert.match(await open(), /\+1 00:08/);
    day = '2026-12-19';
    minute = 7;
    await buttons.get(t('recalculate'))();
    await new Promise(resolve => setImmediate(resolve));
    const live = phone.render();
    assert.match(live, /00:08/);
    assert.doesNotMatch(live, /\+1 00:08/);
    assert.equal(loads(), 2);
    phone.dispose();
    assert.equal(await open(), live);
    assert.equal(loads(), 3);
    assert.ok(sv.pendingRegional);
  } finally {
    phone?.dispose();
    Date.now = original;
  }
});

test('a pre-midnight exit cannot board on a different day through a still-open phone', async () => {
  const plannedAt = 1329;
  const journey = createPlanner(friday).plan(start, dest, plannedAt);
  assert.deepEqual(journey.legs.map(l => [friday.routes[l.route].name, l.depart, l.arrive]),
    [['30-1', 1333, 1354], ['712', 1366, 1423]]);
  const first = journey.legs.shift();
  const state = { pack: friday, origin: first.to, originArea: id, dest, plannedAt, journey };
  beginTransfer(state, first.arrive);
  const time = Date.parse('2026-12-18T22:34:00+09:00');
  const snapshot = { pendingRegional: checkpoint(state, time), regional: record(null, friday, first, time) };
  assert.equal(restoreTransfer(saturday, snapshot.pendingRegional, first.arrive), null);
  const original = Date.now;
  const { x, z } = base.stops[first.to];
  const settle = () => new Promise(resolve => setImmediate(resolve));
  for (const trigger of ['render', 'board', 'recalculate']) {
    const sv = structuredClone(snapshot);
    const notices = [];
    let saves = 0;
    const { ui, buttons: actions, loads } = transferPhone(sv, { x, z }, () => first.arrive,
      message => notices.push(message), () => saves++);
    const phone = createRegional(ui);
    try {
      Date.now = () => time;
      await phone.reload();
      phone.render();
      await actions.get(t('resume'))();
      await settle();
      assert.match(phone.render(), /22:46/);
      assert.ok(actions.has(t('board')));
      // The minute is identical, so checking the clock alone cannot detect the stale ticket.
      Date.now = () => time + 86400000;
      if (trigger === 'render') {
        assert.ok(phone.render().includes(t('loading')));
        phone.render();
      } else await actions.get(t(trigger))();
      await settle();
      actions.clear();
      phone.render();
      assert.equal(actions.has(t('board')), false, trigger);
      assert.equal(actions.has(t('resume')), false, trigger);
      assert.equal(sv.pendingRegional, undefined, trigger);
      assert.deepEqual(sv.regional, snapshot.regional);
      assert.deepEqual(notices, [t('expired')]);
      assert.equal(saves, 1);
      assert.equal(loads(), 1);
    } finally {
      phone.dispose();
      Date.now = original;
    }
  }
});

test('Cheongju 08:10 cannot reboard the 08:09 connection after a confirmed exit', () => {
  for (let minute = 0; minute < 1440; minute++) {
    assert.equal(clockMinute(minute / 60), minute);
    assert.equal(clockMinute((minute + 1 - 1 / 60000) / 60), minute);
  }
  const planner = createPlanner(friday);
  const state = { origin: stop('271000382'), arrival: 487, plannedAt: 432, transfer: true };
  const next = now => {
    const { from, minute, options } = departureContext(state, clockMinute(now / 60));
    const trip = planner.plan(from, stop('270000816'), minute, options);
    return trip.legs.map(l => [friday.routes[l.route].name, l.depart, l.arrive]);
  };
  assert.deepEqual(next(489), [['503', 489, 491]]);
  assert.deepEqual(next(490), [['513', 491, 493]]);
});

test('Cheongju remembers a longer connection chosen after missing the 21:44 bus', async tcase => {
  const plannedAt = 1243, dest = stop('274000227');
  const journey = createPlanner(friday).plan(stop('284000171'), dest, plannedAt);
  const first = journey.legs.shift();
  assert.equal(friday.routes[first.route].name, '713');
  assert.equal(journey.legs[0].depart, 1304);
  const state = { pack: friday, origin: first.to, originArea: id, dest, plannedAt, journey };
  beginTransfer(state, first.arrive);
  const time = Date.parse('2026-12-18T21:40:00+09:00');
  const pending = checkpoint(state, time);
  const regional = record(null, friday, first, time);
  const original = Date.now;
  tcase.after(() => { Date.now = original; });
  Date.now = () => time + 5 * 60000;
  let saved;
  async function open(sv) {
    const { ui, buttons } = transferPhone(sv, base.stops[first.to], () => 1305, assert.fail,
      () => { saved = structuredClone(sv); });
    const phone = createRegional(ui);
    await phone.reload();
    phone.render();
    await buttons.get(t('resume'))();
    await new Promise(resolve => setImmediate(resolve));
    const html = phone.render();
    return { phone, buttons, html };
  }
  // An older phone view must not edit another ticket that replaced its own.
  const other = structuredClone({ pendingRegional: pending, regional });
  const stale = await open(other);
  other.pendingRegional = { ...pending, time: time + 1 };
  await stale.buttons.get(t('extend'))();
  stale.phone.dispose();
  assert.equal(other.pendingRegional.extended, undefined);
  assert.equal(saved, undefined);

  const session = await open(structuredClone({ pendingRegional: pending, regional }));
  assert.ok(session.buttons.has(t('extend')));
  assert.equal(saved, undefined);
  await session.buttons.get(t('extend'))();
  const plan = session.phone.render();
  assert.match(plan, /23:46/);
  session.phone.dispose();
  assert.deepEqual(saved, { pendingRegional: { ...pending, extended: true }, regional });
  const reopened = await open(saved);
  assert.equal(reopened.html, plan);
  reopened.phone.dispose();
});

test('lost and invalid tickets cannot continue a pending Cheongju timetable load', async tc => {
  const original = Date.now;
  tc.after(() => { Date.now = original; });
  Date.now = () => Date.parse('2026-12-19T00:07:00+09:00');
  for (const change of ['deleted', 'invalid', 'history']) {
    const sv = saveAtExit();
    const { ui, buttons } = transferPhone(sv, base.stops[exit], () => 7);
    const phone = createRegional(ui);
    try {
      await phone.reload();
      phone.render();
      const loading = buttons.get(t('resume'))();
      if (change === 'deleted') delete sv.pendingRegional;
      if (change === 'invalid') sv.pendingRegional.version++;
      if (change === 'history') sv.regional.trips[0].time++;
      await loading;
      await new Promise(resolve => setImmediate(resolve));
      buttons.clear();
      phone.render();
      assert.ok(!buttons.has(t('board')), change);
      assert.ok(!buttons.has(t('resume')), change);
    } finally {
      phone.dispose();
    }
  }
});

test('a replacement confirmed exit wins before and during alighting', async tc => {
  const original = Date.now;
  tc.after(() => { Date.now = original; });
  Date.now = () => Date.parse('2026-12-19T00:07:00+09:00');
  for (const stage of ['before', 'during', 'unchanged']) {
    const sv = saveAtExit();
    const replacement = saveAtExit();
    replacement.pendingRegional.time += 60000;
    replacement.regional.trips[0].time = replacement.pendingRegional.time;
    let saves = 0, moves = 0;
    const { ui, buttons } = transferPhone(sv, base.stops[exit], () => 7, () => {}, () => saves++);
    ui.safeTeleport = async () => {
      moves++;
      if (stage === 'during') Object.assign(sv, replacement);
      return true;
    };
    const phone = createRegional(ui);
    try {
      await phone.reload();
      phone.render();
      await buttons.get(t('resume'))();
      await new Promise(resolve => setImmediate(resolve));
      phone.render();
      buttons.get(t('board'))();
      phone.render();
      (buttons.get(t('skip')) || buttons.get(t('go')))();
      phone.render();
      if (stage === 'before') Object.assign(sv, replacement);
      await buttons.get(t('leave'))();
      assert.equal(moves, stage === 'before' ? 0 : 1, stage);
      if (stage === 'unchanged') {
        assert.equal(saves, 1);
        assert.equal(sv.pendingRegional, undefined);
        assert.equal(sv.regional.trips.length, 2);
      } else {
        assert.equal(saves, 0, stage);
        assert.equal(sv.pendingRegional, replacement.pendingRegional);
        assert.equal(sv.regional, replacement.regional);
        buttons.clear();
        phone.render();
        assert.ok(buttons.has(t('resume')), stage);
      }
    } finally {
      phone.dispose();
    }
  }
});

test('a stale Cheongju transfer cannot discard or board a replacement ticket', async tc => {
  const original = Date.now;
  tc.after(() => { Date.now = original; });
  Date.now = () => Date.parse('2026-12-19T00:07:00+09:00');
  for (const trigger of ['back', 'board', 'loading']) {
    const sv = saveAtExit();
    const replacement = saveAtExit();
    replacement.pendingRegional.time += 60000;
    replacement.regional.trips[0].time = replacement.pendingRegional.time;
    assert.equal(pendingTransfer(replacement, index.regions), replacement.pendingRegional);
    let saves = 0;
    const { ui, buttons } = transferPhone(sv, base.stops[exit], () => 7, assert.fail, () => saves++);
    const phone = createRegional(ui);
    try {
      await phone.reload();
      phone.render();
      const loading = buttons.get(t('resume'))();
      if (trigger === 'loading') Object.assign(sv, replacement);
      await loading;
      await new Promise(resolve => setImmediate(resolve));
      buttons.clear();
      const screen = phone.render();
      if (trigger !== 'loading') {
        assert.match(screen, /00:08/);
        Object.assign(sv, replacement);
        if (trigger === 'back') phone.back();
        else buttons.get(t('board'))();
      }
      assert.equal(saves, 0, trigger);
      assert.equal(sv.pendingRegional, replacement.pendingRegional);
      buttons.clear();
      phone.render();
      assert.ok(!buttons.has(t('board')), trigger);
      if (trigger !== 'back') assert.ok(buttons.has(t('resume')), trigger);
    } finally {
      phone.dispose();
    }
  }
});
