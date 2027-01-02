// The list of things to do in the help tab: every place a row jumps to is a real place of the game inside the country, and a ride of the
// regional sights lets go of a player who jumps away instead of pulling them back.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THINGS } from '../public/ui/things-to-do.js';
import { PLACES } from '../public/visit/places.js';
import { startRide } from '../public/visit/east/ride.js';

// A merge can leave both the plain help text and a second copy with
// destinations. Count all rows, including the ones that have no jump.
const activities = THINGS.flatMap(([, list]) => list);
const descriptions = new Set();
for (const [what, where] of activities) {
  const key = JSON.stringify([what, where]);
  assert.ok(!descriptions.has(key), `Duplicate help activity: ${what}`);
  descriptions.add(key);
}
const retreat = activities.find(([what]) => what === '족욕, 야영데크, 모닥불');
assert.deepEqual(retreat?.[2]?.map(([label]) => label), ['유성온천', '수안보온천', '동래온천', '망상 캠핑장']);

let n = 0, rows = 0;
for (const [title, list] of THINGS) for (const [what, where, to] of list) {
  assert.ok(what && where, title); if (!to) continue; rows++; assert.ok(Array.isArray(to) && to.length, what);
  assert.ok(to.length === 1 || to.every(t => t[0]), `${what}: several places need labels`);
  for (const [label, a, b] of to) {
    n++; assert.equal(typeof label, 'string');
    if (a === '?') { assert.ok(label, what); continue; }
    if (typeof a === 'string') { assert.equal(PLACES.filter(p => p.id === a).length, 1, `${what}: place ${a}`); continue; }
    assert.ok(a > 33 && a < 38.7 && b > 124.5 && b < 131, `${what}: ${a}, ${b}`);
  }
}
assert.ok(rows >= 20 && n >= 50, `${rows} rows, ${n} places`);
// the activities in the world all have a place
for (const what of ['집라인', '서핑', '스카이다이빙', '패러글라이딩', '스키, 스노보드', '등산']) assert.ok(THINGS.some(g => g[1].some(r => r[0] === what && r[2]?.length)), what);
// the menu draws them and jumps the way the map does
{ const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'); assert.ok(read('ui/menu.js').includes('data-jump=') && read('ui/menu.js').includes('goThing('));
  // the phone's activity app and the quest book show the same list and jump the same way
  assert.ok(read('phone/phone.js').includes('TD.goThing(') && JSON.parse(read('data/phone.json')).apps.some(a => a[0] === 'play')); assert.ok(read('quests/quests.js').includes('td.goThing(')); }
// ---- the jump itself: a kind of shop opens the search, a seat that would pull back refuses, a place id and a point go through search.visit
{ const { goThing } = await import('../public/ui/things-to-do.js'), went = [], said = []; let left = 0;
  const g = { st: { seat: null }, ensureSearch: async () => ({ openModal: q => went.push(['search', q]), visit: row => went.push(row) }) }, o = { toast: s => said.push(s), leave: () => left++ };
  assert.equal(await goThing(g, '볼링', ['볼링장', '?'], o), true); assert.deepEqual(went.pop(), ['search', '볼링장']); assert.equal(left, 1);
  g.st.seat = () => true; assert.equal(await goThing(g, '서핑', ['', 37.9754, 128.7596], o), false); assert.equal(left, 1); assert.equal(said.length, 1); assert.equal(went.length, 0);
  assert.match(said.at(-1), /자리에서 일어난/);
  // The room controller owns the seat slot even when walking inside.
  for (const room of ['home', 'shop']) {
    g.st.home = room === 'home' ? { active: true } : null;
    g.interact = { inside: room === 'shop' };
    assert.equal(await goThing(g, '집라인', ['', 'zip'], o), false);
    assert.equal(said.at(-1), '밖으로 나가면 쓸 수 있어요');
    assert.equal(left, 1); assert.equal(went.length, 0);
  }
  g.interact = null;
  g.st.seat.jump = true; assert.equal(await goThing(g, '서핑', ['', 37.9754, 128.7596], o), true); { const r = went.pop(); assert.equal(r[0], '서핑'); assert.equal(r[1], ''); assert.ok(Math.abs(r[3] - (128.7596 - 126.978) * 88237.38) < 1 && Math.abs(r[4] - (37.5665 - 37.9754) * 110950) < 1); }
  g.st.seat = null; assert.equal(await goThing(g, '집라인', ['', 'zip'], o), true); { const r = went.pop(), p = PLACES.find(p => p.id === 'zip'); assert.equal(r[3], p.x); assert.equal(r[4], p.z); } assert.equal(left, 3);
  assert.equal(await goThing(g, '스키, 스노보드', ['용평', 37.6442, 128.6805], o), true); { const r = went.pop(); assert.deepEqual(r.slice(0, 2), ['용평', '스키, 스노보드']); }
  assert.equal(await goThing(g, 'x', ['', 'no-such-place'], o), false); }

// The new market map pins and the existing food counters have separate
// visit IDs. Landing at either pin must offer the selected counter's action.
{
  const { goThing } = await import('../public/ui/things-to-do.js');
  const [title, , pins] = activities.find(([what]) => what === '시장 먹거리와 구경');
  for (const [label, market, counter] of [
    ['광장시장', 'market-gwangjang', 'gwangjang'],
    ['통인시장', 'market-tongin', 'seochon'],
  ]) {
    const pin = pins.find(([name]) => name === label);
    const map = PLACES.find(p => p.id === market);
    const pos = { x: 0, z: 0 };
    const st = { pos, mode: 'walk' };
    const target = { x: map.x + 8, z: map.z, label: 'counter', r: 1 };
    const game = {
      st, ensureSearch: async () => ({ visit(row) { [pos.x, pos.z] = row.slice(3, 5); } }),
      visit: { get: id => id === counter ? { destination: () => target } : undefined },
      async teleport(x, z, prepared, options) { pos.x = x; pos.z = z; options.onMove(); },
    };
    assert.ok(await goThing(game, title, pin));
    assert.deepEqual(pos, { x: map.x, z: map.z });
    const guide = st.activityTrip.select([]);
    assert.deepEqual(st.activityTrip.waypoint, { x: target.x, z: target.z, kind: 'pin' });
    await guide.run();
    const action = { placeId: counter, d: 0, r: 1, label: target.label };
    assert.equal(st.activityTrip.select([{ ...action, placeId: market }, action]), action);
  }
}

// Markets share blocks and generic map pins with unrelated actions.
// Travelling from the phone must prefer the selected counter on arrival.
{
  const { goThing } = await import('../public/ui/things-to-do.js');
  const { xz } = await import('../public/visit/places.js');
  const counters = {
    'market-gyeongdong': 2, 'market-majang': 1, 'market-mangwon': 1, 'market-dongwon': 1,
    'market-jungang': 1, 'market-jungbu': 2, 'market-yeongdeungpo': 1,
    'market-yeongcheon': 1, 'market-garak': 2, 'market-noryangjin': 1,
    'market-yongmun': 1, 'market-inheon': 1, 'market-taereung': 1, 'market-usijang': 1, 'market-nammun': 1, 'market-dongdaemun': 2, 'market-dongmyo': 2, 'namdaemun-market': 1, haebangchon: 1,
  };
  for (const [id, count] of Object.entries(counters)) {
    const pins = activities.flatMap(([name, , entries]) =>
      (entries || []).filter(t => t[3] === id).map(t => [name, t]));
    assert.equal(pins.length, count, id);
    for (const [what, pin] of pins) {
      const pos = {}, st = { mode: 'walk', pos };
      const game = { st, ensureSearch: async () => ({ visit(row) { [pos.x, pos.z] = row.slice(3, 5); } }) };
      assert.ok(await goThing(game, what, pin), what);
      assert.deepEqual([pos.x, pos.z], xz(pin[1], pin[2]));
      const offer = { placeId: id, d: .5, r: 2, label: what };
      assert.equal(st.activityTrip.select([{ ...offer, placeId: 'next-door', d: 0 }, offer]), offer);
    }
  }
}

// A guide is local to one walk. Its own second move must survive the city
// scan while landmarks stream, but not a new trip or a change of body.
{
  const { arrive, atLandmark } = await import('../public/ui/activity-arrival.js');
  const { goThing } = await import('../public/ui/things-to-do.js');
  const { xz } = await import('../public/visit/places.js');
  const pos = { x: 0, z: 0 }, st = { pos, mode: 'walk' }, player = { uuid: 'mountain' };
  let target = { label: '입구', x: 100, z: 0, r: 2 }, release, moves = 0;
  const g = { st, npc: { life: { n: player } }, setMode(m) { st.mode = m; },
    visit: { get: () => ({ destination: () => target }) },
    teleport: async (x, z, prepared, options) => {
      moves++; st.tpFrom = [pos.x, pos.z]; pos.x = x; pos.z = z; options?.onMove?.();
      await new Promise(r => { release = r; });
    } };
  const t = arrive(g, 'trial', '입구', pos), first = t.select([]);
  assert.equal(t.waypoint.x, 100);
  target.x += 5;
  await first.run();
  assert.equal(moves, 0, 'a changed entrance invalidates its old button');
  const move = t.select([]), pending = move.run();
  assert.equal(t.select([]), undefined);
  assert.equal(t.waypoint, null);
  await move.run();
  assert.equal(moves, 1);
  release(); await pending;
  const second = st.activityTrip;
  assert.notEqual(second, t); assert.ok(second.close());
  const local = { d: 1, r: 2, label: '입구', placeId: 'trial' };
  assert.equal(second.select([local]), local);
  pos.x += 29; second.select([]);
  pos.x -= 29;
  assert.equal(st.activityTrip, null, 'walking away gives the controls back');
  assert.equal(second.close(), false);
  const search = st.tpFrom;
  assert.equal(atLandmark(g, '죽도해변', search, xz), undefined);
  [pos.x, pos.z] = xz(37.97562, 128.75956);
  assert.equal(atLandmark(g, '죽도해변', [], xz), undefined);
  assert.equal(atLandmark(g, '죽도해변', search, xz)?.id, 'surf');
  player.uuid = 'field';
  assert.equal(st.activityTrip.close(), false);
  st.activityTrip.select([]);
  assert.equal(st.activityTrip, null);
  const jump = () => goThing(g, '집라인', ['', 'zip']);
  st.mode = 'fly';
  g.ensureSearch = async () => ({ visit: () => ({ ok: false, cancelled: true }) });
  assert.equal(await jump(), false);
  assert.equal(st.mode, 'fly');
  let finish;
  g.ensureSearch = () => new Promise(done => { finish = done; });
  const old = jump(); await new Promise(resolve => setImmediate(resolve));
  player.uuid = 'river';
  finish({ visit() { throw Error('wrong citizen'); } });
  assert.equal(await old, false);
  assert.equal(st.mode, 'fly');
  assert.equal(st.activityTrip, null);
}

// A second map trip, a new body or going inside can interrupt the
// entrance move while its scenery is still loading.
{
  const { arrive } = await import('../public/ui/activity-arrival.js');
  for (const reason of ['map', 'body', 'home', 'shop', 'ride', 'seat', 'drive', 'replacement']) {
    const pos = { x: 10, z: 22 }, st = { pos, mode: 'walk' }, person = { uuid: 'first' };
    const line = { label: '투호 던지기', x: 23, z: 22, r: 1.5 }, notices = [];
    let finish;
    const g = { st, npc: { life: { n: person } }, toast: s => notices.push(s),
      visit: { get: () => ({ destination: () => line }) },
      teleport(x, z, prepared, options) {
        st.tpFrom = [pos.x, pos.z, 1000, 'travel', x, z];
        Object.assign(pos, { x, z });
        options?.onMove?.();
        return new Promise((resolve, reject) => { finish = () => reason === 'map' ? reject(Error('old scenery')) : resolve(true); });
      } };
    const trip = arrive(g, 'namsangol', '투호', pos);
    const pending = trip.select([]).run();
    assert.equal(trip.select([]), undefined);
    assert.ok(trip.pending(), 'own movement keeps F until the controls arrive');
    if (reason === 'map') { st.tpFrom = [23, 22, 2000, 'search', 3000, 0]; Object.assign(pos, { x: 3000, z: 0 }); }
    if (reason === 'body') person.uuid = 'next';
    if (reason === 'home') st.home = { active: true };
    if (reason === 'shop') g.interact = { inside: true };
    if (reason === 'ride') g.traffic = { riding: true };
    if (reason === 'drive') st.mode = 'drive';
    if (reason === 'seat') st.seat = () => true;
    const other = reason === 'replacement' ? arrive(g, 'zip', '집라인', pos) : null;
    assert.equal(trip.pending(), false, reason + ' releases the hotkey before the next scan');
    trip.select([]);
    assert.ok(st.activityTrip === other, reason + ' clears only the old trip');
    finish(); await pending;
    assert.ok(st.activityTrip === other, reason + ' does not reopen the old activity');
    assert.deepEqual(notices, []);
  }
}

// Search loads only on demand. Changing one's mind while it loads must
// not take the player away from a new seat or a different choice.
{
  const { interruptVisitors } = await import('../public/lib/visitor.js');
  const { goThing } = await import('../public/ui/things-to-do.js');
  for (const next of ['train', 'seat', 'shop']) {
    const st = { mode: 'walk', pos: { x: 0, z: 0 } }, log = [];
    const search = { openModal: q => log.push(q), visit: row => log.push(row[0]) };
    let release;
    const g = { st, ensureSearch: () => new Promise(resolve => { release = resolve; }) };
    const old = goThing(g, '승마', ['', 'horse']);
    await new Promise(resolve => setImmediate(resolve));
    if (next === 'train') interruptVisitors(st);
    if (next === 'seat') st.seat = () => true;
    if (next === 'shop') {
      g.ensureSearch = async () => search;
      assert.equal(await goThing(g, '볼링', ['볼링장', '?']), true);
    }
    release(search);
    assert.equal(await old, false);
    assert.deepEqual(log, next === 'shop' ? ['볼링장'] : []);
  }
}

// Reuse the regular launch action once, even with a second tap.
{
  const { goThing } = await import('../public/ui/things-to-do.js');
  const spot = activities.find(([what]) => what === '로켓 발사와 우주 비행');
  const pos = {}, st = { mode: 'walk', pos };
  const g = { st, ensureSearch: async () => ({ visit: r => { [pos.x, pos.z] = r.slice(3,5); } }) };
  let launches = 0;
  globalThis.__spaceGo = () => { launches++; };
  try {
    assert.ok(await goThing(g, spot[0], spot[2][0]));
    const launch = st.activityTrip.select([]);
    assert.equal(launch.label, '나로호 타기');
    assert.equal(launches, 0);
    await Promise.all([launch.run(), launch.run()]);
    assert.equal(launches, 1);
    assert.equal(st.activityTrip, null, 'undefined is success for the regular launch');
  } finally { delete globalThis.__spaceGo; }
}

// Exercise the actual inline loader. Simulate one failed module URL, then a
// slow import. No network request, countdown, WebGL context or timers.
{
  const { runInNewContext } = await import('node:vm');
  const { goThing } = await import('../public/ui/things-to-do.js');
  const [name, , [pin]] = activities.find(([what]) => what === '로켓 발사와 우주 비행');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const at = html.indexOf('window.__spaceGo =');
  const script = html.slice(html.lastIndexOf('<script>', at) + 8, html.indexOf('</script>', at)).replace('import(', 'getModule(');
  for (const action of ['retry', 'outage', 'body', 'move', 'another', 'leave']) {
    const pos = {}, st = { mode: 'walk', pos }, person = { uuid: 'one' }, urls = [], notices = [];
    const g = { st, npc: { life: { n: person } }, toast: s => notices.push(s),
      manifest: { origin: { lon: 126.978, lat: 37.5665, kx: 88237.38, kz: 110950 } },
      ensureSearch: async () => ({ visit(r) { [pos.x, pos.z] = r.slice(3, 5); st.tpFrom = []; } }) };
    const window = { __game: g };
    let warm, key, release, count = 0, offline = true, checks = 0;
    runInNewContext(script, { window, URL, console: { warn() {} }, addEventListener(type, fn) { if (type === 'keydown') key = fn; },
      document: { baseURI: 'https://example.invalid/', querySelector() {} }, setInterval(f) { warm = f; },
      async fetch(url, init) {
        assert.equal(init.method, 'HEAD');
        assert.equal(url.search, '?retry=3');
        checks++;
        return { ok: !offline, status: offline ? 503 : 200 };
      },
      async getModule(url) {
        urls.push(url);
        if (action === 'outage' && offline || action === 'retry' && url === urls[0]) throw Error('unavailable module');
        await new Promise(done => { release = done; });
        return { init() {}, go() { count++; } };
      } });
    globalThis.__spaceGo = window.__spaceGo;
    try {
      assert.ok(await goThing(g, name, pin));
      const trip = st.activityTrip;
      if (action === 'outage') {
        warm(); await new Promise(setImmediate); warm();
        assert.equal(urls.length, 1, 'a failed regional preload stays idle');
        assert.equal(notices.length, 0);
        for (let i = 0; i < 6; i++) await trip.select([]).run();
        assert.equal(new Set(urls).size, 3, 'the last module URL survives repeated failed taps');
        assert.equal(count, 0);
        assert.equal(checks, 4);
        offline = false;
        const pending = trip.select([]).run();
        await new Promise(setImmediate);
        release(); await pending;
        assert.equal(count, 1);
        assert.equal(new Set(urls).size, 4);
        continue;
      }
      if (action === 'retry') {
        await trip.select([]).run();
        assert.ok(notices.length && !trip.pending());
        warm(); warm();
        assert.equal(urls.length, 1, 'never retry in the background');
      }
      const launch = trip.select([]), pending = launch.run();
      launch.run();
      assert.ok(trip.pending());
      if (action === 'body') person.uuid = 'two';
      if (action === 'move') st.tpFrom = [];
      if (action === 'another') await goThing(g, '집라인', ['', 'zip']);
      if (action === 'leave') pos.x += 30;
      release(); await pending;
      assert.equal(count, +(action === 'retry'), action);
      assert.equal(urls.length, action === 'retry' ? 2 : 1);
      if (action === 'retry') {
        assert.notEqual(urls[0], urls[1], 'bypass a cached rejection on tap');
        key({ code: 'KeyL', shiftKey: true, preventDefault() {}, stopImmediatePropagation() {} });
        await new Promise(setImmediate);
        assert.equal(count, 2, 'Shift+L');
        let tap;
        g.phoneApps.find(x => x.id === 'space').render({ card() {}, m() {}, btn(_, f) { tap = f; }, note() {} });
        tap(); await new Promise(setImmediate);
        assert.equal(count, 3, 'phone');
        await window.__spaceGo();
        assert.equal(count, 4, 'powers');
        assert.equal(urls.length, 2, 'all launchers reuse the loaded module');
      }
      if (action === 'another') assert.equal(st.activityTrip.id, 'zip');
    } finally { delete globalThis.__spaceGo; }
  }

  // Stop at the countdown boundary, after the real space travel checks.
  const { samePlayer, visitor } = await import('../public/lib/visitor.js');
  const code = fs.readFileSync(new URL('../public/space/space.js', import.meta.url), 'utf8');
  const start = code.indexOf('async function go()');
  const prepare = code.slice(start, code.indexOf('if (G.ui?.isOpen)', start)) + 'return true; } go';
  for (const action of ['own', 'cancel', 'other', 'citizen', 'before']) {
    const person = { uuid: 'one' }, st = { mode: 'walk', pos: { x: 1000, z: 0 } };
    let jumps = 0;
    const G = { st, npc: () => ({ life: { n: person } }),
      streamer: { async ensureInitial() { if (action === 'before') st.tpFrom = []; } },
      async teleport(x, z, prepared, options) {
        jumps++;
        if (action === 'cancel') return false;
        Object.assign(st.pos, { x, z }); st.tpFrom = []; options.onMove();
        if (action === 'other' && jumps === 2) st.tpFrom = [];
        if (action === 'citizen') person.uuid = 'two';
      } };
    const go = runInNewContext(prepare, { G, visitor, samePlayer, mode: 0, going: false,
      M: Math, toast() {}, naroXZ: () => [0, 0], site: [400, 0], findSite: () => true, pad: {}, placePad() {} });
    assert.equal(await go(), action === 'own', action);
    assert.equal(jumps, action === 'before' ? 0 : ['own', 'other'].includes(action) ? 2 : 1);
  }
}

// A shop button keeps the actual floor and activity through map preview.
// Opening a different search, walking away or changing citizens releases it.
{
  const { goThing } = await import('../public/ui/things-to-do.js');
  for (const [label, kind, name] of [['노래방','kara','코인노래연습장'], ['헬스장','gym','동네휘트니스'],
    ['PC방','pc','동네PC방'], ['볼링장','bowl','볼링센터']]) {
    const sign = [20, 7, 6.4, name, 4, 0, 1, 2], signs = [[20, 7, 3, '카페', 0, 0, 1, 1], sign];
    const st = { mode: 'fly', pos: { x: 0, z: 0 } }, n = { uuid: 'one' };
    let places;
    const g = { st, npc: { life: { n } }, setMode: mode => { st.mode = mode; },
      interact: { activityShop: k => s => k === kind && s === name },
      streamer: { root: { children: [{ children: [{ userData: { signInfo: signs } }] }] },
        collider: { hits: p => p.z < 9 } }, surfaceAt: () => 0, coverAt: () => 0,
      ensureSearch: async () => ({ openModal(q, pick, app) { assert.equal(q, label); assert(!pick); places = app; } }) };
    assert(await goThing(g, label, [label, '?']));
    const [row] = places.rows([]);
    assert.deepEqual(row.slice(3), [20, 9.5], 'the first two points are obstructed');
    assert.equal(await places.move(row, async () => false), false);
    assert.equal(st.mode, 'fly', 'cancelled jump restores flight');
    await places.move(row, async (x,z) => { st.pos = { x, z }; st.tpFrom = []; });
    assert.equal(st.mode, 'walk');
    const door = { kind: 'shop', name, sk: kind === 'bowl' ? 'sport' : kind, x: 20, z: 7, d: 2.5, r: 5, signY: 6.4 };
    const out = [{ kind: 'taxi', d: .1 }, { ...door, signY: 3 }, { ...door, x: 21 }, door];
    assert.equal(st.activityTrip.select(out), door);
    assert(!st.activityTrip.select(out.slice(0, -1)), 'no substitution on a different floor');
    if (kind === 'pc') n.uuid = 'other';
    else st.pos.z -= 1;
    assert(!st.activityTrip.select(out));
    assert.equal(st.activityTrip, null);
  }
}

// ---- a ride: holds the player, follows its own path, and lets go on a jump
{ const pos = { x: 0, y: 3, z: 0, set(x, y, z) { pos.x = x; pos.y = y; pos.z = z; } }, st = { pos, mode: 'walk', yaw: 0 }, G = { st, keys: new Set() }, S = { G: () => G, ride: null }; let left = 0;
  const r = startRide(S, { free: Infinity, place(dt, o) { o.x += 10 * dt; return true; }, leave(o) { left++; pos.set(-5, 3, -5); } });
  assert.ok(r && st.seat && st.seat.jump); for (let i = 0; i < 20; i++) assert.equal(st.seat(.05), true); assert.ok(Math.abs(pos.x - 10) < 1e-9);
  pos.set(5000, 12, -300); assert.equal(st.seat(.05), false); assert.equal(st.seat, null); assert.equal(S.ride, null); assert.equal(left, 1);
  assert.deepEqual([pos.x, pos.y, pos.z], [5000, 12, -300], 'stays where the jump put them'); }
// Short jumps and new citizens are still interruptions. Teardown can
// happen either in the walking loop or in the unload before that loop.
for (const reason of ['travel', 'citizen']) {
  const pos = { x: 0, y: 3, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } };
  const st = { pos, mode: 'walk', yaw: 0, camYaw: 0, camPitch: .2, tpFrom: [] };
  const body = { uuid: 'first' }, game = { st, npc: () => ({ life: { n: body } }) }, S = { G: () => game };
  const ends = [];
  const ride = startRide(S, {
    place(dt, o) { o.x += 1; },
    leave(o, interrupted) { ends.push(interrupted); pos.set(-5, 3, -5); st.yaw = st.camYaw = st.camPitch = -1; },
  });
  assert.ok(st.seat(.05));
  pos.set(2, 7, 3); st.yaw = 1; st.camYaw = 2;
  if (reason === 'travel') { st.tpFrom = []; assert.equal(st.seat(.05), false); }
  else { body.uuid = 'second'; ride.stop(); }
  ride.stop();
  assert.equal(S.ride, null); assert.equal(st.seat, null);
  assert.deepEqual(ends, [true]);
  assert.deepEqual([pos.x, pos.y, pos.z, st.yaw, st.camYaw, st.camPitch], [2, 7, 3, 1, 2, .2]);
  // A completed ride may itself write a distant endpoint. Keep the normal exit.
  startRide(S, { place(dt, o) { o.x = 300; return false; }, leave(o, cut) { ends.push(cut); pos.x = o.x; } });
  assert.equal(st.seat(.05), false); assert.equal(pos.x, 300);
  assert.deepEqual(ends, [true, false]);
}

// No ticket and no ride while the first terrain cells are loading. A
// held tap on that status may not become a later paid action.
{
  const { arrive } = await import('../public/ui/activity-arrival.js');
  const pos = { x: 17, z: 29 }, st = { mode: 'walk', pos }, site = { on: false };
  let comments = 0, launches = 0;
  const g = { st, visit: { get: () => site }, toast() { comments++; } };
  const t = arrive(g, 'icefish', '얼음낚시', pos);
  const loading = t.select([]);
  assert.match(loading?.label || '', /준비 중/);
  loading.run();
  assert.equal(comments, 1);
  site.on = true;
  const paid = { kind: 'visit', quick: true, placeId: t.id, d: 0, r: 1, run() { launches++; } };
  assert.equal(t.select([paid]), paid);
  loading.run();
  assert.deepEqual([comments, launches], [1, 0], 'do not replay an early tap');
  site.on = false;
  assert.equal(t.select([]), undefined, 'a later rebuild cannot take over the HUD');
  const other = arrive(g, 'zip', '집라인', pos);
  pos.x += 2;
  assert.equal(other.select([]), undefined, 'walking away releases the loading hint');
}

// Both walks share the models. The destination chosen in the phone
// and the views this visitor has seen determine which walk to suggest.
{
  const { goThing } = await import('../public/ui/things-to-do.js');
  const { life } = await import('../public/visit/naksan-life.js');
  const [title,,pins] = activities.find(([key]) => key === '벽화 찾기, 성곽길, 전망');
  const pos = {x:0,y:0,z:0}, st = {mode:'walk',pos}, rewards = [];
  let kept = {};
  const g = {st, ensureSearch: async () => ({visit:q => g.teleport(q[3],q[4])}),
    teleport(x,z,_,opt) { st.tpFrom = [pos.x,pos.z]; Object.assign(pos,{x,z}); opt?.onMove?.(); return true; }};
  const openPark = () => life({G:()=>g, L:s=>s, hour:()=>12, kst:()=>new Date('2026-03-03T12:00Z'), onFoot:()=>true,
    ground:()=>0, kept, say(){}, save(){}, fun(){}, reward:n=>rewards.push(n)}, {desks:{},seats:{}});
  let site = openPark();
  g.visit = {get:id=>id === 'naksan' ? site : null};
  const choose = name => goThing(g, title, pins.find(([label]) => label === name));
  const action = () => {
    const out = [];
    site.near(pos.x,pos.z,out);
    for (const o of out) o.placeId = 'naksan';
    return st.activityTrip.select(out);
  };
  async function look() {
    const timer = globalThis.setTimeout;
    let finish, pending;
    try {
      globalThis.setTimeout = f => { finish = f; };
      pending = action().run();
    } finally { globalThis.setTimeout = timer; }
    assert.equal(action(), undefined, 'do not jump away during the look');
    finish(); await pending;
  }
  const [hill, wall] = site.VIEWS;
  assert.ok(await choose('낙산공원'));
  assert.equal(action().x, hill.x);
  assert.equal(action().label, '남산이 보이는 곳으로');
  Object.assign(pos,{x:hill.x,z:hill.z});
  assert.equal(action().label, hill.label);
  await look();
  assert.equal(action().label, hill.label, 'keep a second look available here');
  assert.equal(st.activityTrip.waypoint.x, wall.x);
  kept = JSON.parse(JSON.stringify(kept));
  site = openPark();
  assert.ok(await choose('낙산공원'));
  assert.equal(action().label, '창신동이 보이는 곳으로');
  await action().run();
  assert.equal(action().label, wall.label);
  await look(); await look();
  assert.deepEqual(kept.views, ['namsan','changsin']);
  assert.deepEqual(rewards, [10,10]);
  assert.ok(await choose('이화벽화마을'));
  assert.equal(action().label, '벽화 앞에서 사진 찍기');
}
console.log('things-jump ok:', rows, 'rows,', n, 'places');
