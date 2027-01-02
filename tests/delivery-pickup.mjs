// Start a real delivery with each row forced as the sole pickup candidate.
// The quest can be accepted before the neighbour chunk has streamed in.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { decodeChunk } from '../src/chunk-format.js';
import * as Dist from '../src/districts.js';
import { ChunkCollider, colGeo, fmt, pointInPoly } from '../src/streamer.js';
import { taskTravel } from '../src/task-travel.js';

const read = path => fs.readFileSync('public/' + path);
const json = path => JSON.parse(read(path));
const { chunks, grid, origin, namedBuildings } = json('chunks/manifest.json');
const catalog = json('data/quests-catalog.json');
const world = json('data/world-static.json');
Dist.setSeoulHeroLandmarks(world.heroLandmarks);
const sites = [
  ['20,6', '강변테크노마트', 96, 29],
  ['-16,13', '신도림테크노마트', 16, 27],
  ['-16,12', '디큐브시티 타워동', 42, 7],
  ['0,0', '롯데호텔 및 백화점 본관동', 19, 17],
  ['1,-1', '페럼타워', 329, 11],
  ['1,-1', '미래에셋 센터원', 330, 12],
  ['1,-1', '한화빌딩', 332, 4]
];
const pins = sites.map(([, name]) => {
  const [, ref, lon, lat, yaw] = world.jumpSpots.find(p => p[0] === name);
  assert.ok(!ref && Number.isFinite(yaw), name);
  return [name, (lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz, yaw];
});
const shaders = json('data/streamer-shaders.json');
const en = json('i18n/en.json');
let row, hud, moved, tile;
const cards = [], toasts = [];
const el = () => ({ children: [{}, {}], style: {}, querySelector: el, querySelectorAll: () => [], remove() {} });
globalThis.document = {
  head: { appendChild() {} }, body: { classList: { contains() { return false; }, remove() {} } }, createElement: el, getElementById: () => null
};
globalThis.window = globalThis;
const events = new EventTarget(), saves = new Map();
globalThis.addEventListener = events.addEventListener.bind(events);
globalThis.removeEventListener = events.removeEventListener.bind(events);
globalThis.dispatchEvent = events.dispatchEvent.bind(events);
globalThis.__koopLib = {
  THREE, mergeGeometries, colGeo, fmt, getSh: () => shaders,
  ldJ: key => saves.get(key), svJ: (key, data) => saves.set(key, structuredClone(data)),
  Dist,
  mkEl: (tag, props) => {
    const node = props.id === 'quest-hud' ? (hud = el()) : el();
    node.querySelector = () => ({ ...el(), replaceChildren() { cards.length = 0; } });
    if (props.className === 'qcard') {
      const buttons = Array.from(props.innerHTML.matchAll(/<button/g), () => ({}));
      node.querySelectorAll = () => buttons;
      cards.push({ html: props.innerHTML, buttons });
    }
    return node;
  }
};
globalThis.fetch = async path => {
  if (path === 'data/quests-catalog.json') return Response.json(catalog);
  assert.equal(path, 'chunks/' + tile.sFile);
  return { ok: true, json: () => [row] };
};
const { createQuestManager, loadQuestMeta, setPhotoSpots } = await import('../public/quests/quests.js');
const meta = await loadQuestMeta();
setPhotoSpots([], world.questStatic);
const pos = new THREE.Vector3();
const st = { pos, mode: 'walk' };
const manifest = { origin, grid, chunks: {} };
const manager = createQuestManager({
  scene: new THREE.Scene(), st, manifest,
  heightAt: () => 0, assetUrl: p => p, teleport: (...p) => { moved = p; }, onToast: text => toasts.push(text)
});
const go = () => {
  moved = null;
  hud.onclick({ target: { dataset: { qact: 'go' } } });
  return moved;
};
const step = (x, z) => { pos.set(x, 0, z); manager.update(.25); };
let pickups = 0, others = 0;
for (const [key, name, index, count] of sites) {
  tile = chunks[key];
  manifest.chunks = { [key]: tile };
  const rows = json('chunks/' + tile.sFile);
  const { buildings } = decodeChunk(read('chunks/' + tile.file));
  const mall = buildings[index], dst = namedBuildings.find(b => b[3] === name);
  const [, x, z, yaw] = pins.find(p => p[0] === name);
  const [bx, bz] = dst;
  assert.ok(!('pickupAreas' in tile), 'keep extended shapes out of the packed chunk table');
  assert.deepEqual(catalog.pickupAreas[tile.sFile].find(a => a[0] === name)[1],
    Array.from(mall.pts, v => Math.round(v * 10) / 10));
  assert.ok(pointInPoly(bx, bz, mall.pts), name + ' centre is inside');
  assert.ok(!buildings.some(b => pointInPoly(x, z, b.pts)), name + ' entrance must be outside buildings');
  assert.ok(en[name], name);
  if (key === '20,6') assert.equal(en[name], 'Gangbyeon Techno Mart');
  globalThis.__jumpSpots = pins;
  pos.set(x, 0, z);
  manifest.namedBuildings = [dst];
  // Force a delivery to this named building from a real, eligible shop.
  row = rows.find(s => Math.hypot(s[0] - bx, s[1] - bz) >= 380);
  const m = await manager.startJob('delivery');
  assert.equal(m.toName, name);
  assert.deepEqual([m.toX, m.toZ], [x, z], name + ' dropoff');
  assert.deepEqual(go(), [row[0] + 12, row[1] + 12]);
  step(row[0], row[1]);
  assert.equal(m.phase, 'dropoff');
  assert.deepEqual([m.x, m.z], [x, z]);
  st.mode = 'fly'; st.camYaw = 0;
  assert.deepEqual(go(), [x, z]);
  assert.equal(st.camYaw, 0);
  st.mode = 'walk';
  assert.deepEqual(go(), [x, z]);
  assert.equal(st.camYaw, yaw);
  assert.equal(st.camPitch, -.04);
  assert.equal(st.yaw, yaw - Math.PI);
  const before = manager.stats();
  step(x + 27, z);
  assert.equal(manager.activeMission, m);
  step(x, z);
  assert.equal(manager.activeMission, null);
  step(x, z);
  assert.equal(manager.state.jobsDone.delivery, before.jobsDone.delivery + 1);
  // Two teleports finish the job for a plainly smaller share and never build a streak.
  assert.ok(m.paid.jumped && m.paid.won === Math.round(m.fare * .25 / 100) * 100);
  assert.equal(manager.state.won, before.won + m.paid.won);
  assert.ok(!manager.state.shift, 'no streak from a jump');

  // An unrelated name inside the polygon or the same name elsewhere is not a match.
  for (const other of [[bx, bz, dst[2], 'other'], [bx + (bx >= row[0] ? 180 : -180), bz, dst[2], name]]) {
    manifest.namedBuildings = [other];
    const order = await manager.startJob('delivery');
    assert.deepEqual([order.toX, order.toZ], other.slice(0, 2));
    step(row[0], row[1]);
    assert.deepEqual(go(), [other[0] + 12, other[1] + 12]);
  }

  // The pickup and dropoff may have different offset policies.
  manifest.namedBuildings = [];
  let inside = 0;
  globalThis.__i18n = { on: true, en: key => en[key] };
  globalThis.__jumpSpots = [[name, x + 5000, z + 5000], ...pins];
  for (const shop of rows) {
    row = Object.freeze(shop);
    const indoor = pointInPoly(row[0], row[1], mall.pts);
    // Other buildings in the same tile have their own assertions.
    if (!indoor && sites.some(([k, , i]) => k === key && i !== index &&
      pointInPoly(row[0], row[1], buildings[i].pts))) continue;
    const order = await manager.startJob('delivery');
    assert.equal(order.shopName, row[4] || catalog.fallback.shop);
    assert.deepEqual([order.x, order.z], indoor ? [x, z] : row.slice(0, 2), order.shopName);
    if (!indoor) {
      assert.deepEqual(go(), [row[0] + 12, row[1] + 12]);
      others++;
      continue;
    }
    inside++;
    st.camYaw = 0;
    assert.deepEqual(go(), [x, z]);
    assert.equal(st.camYaw, yaw);
    step(x + 25, z);
    assert.equal(order.phase, 'pickup');
    step(x, z);
    assert.equal(order.phase, 'dropoff');
    assert.deepEqual(go(), [order.toX + 12, order.toZ + 12]);
  }
  delete globalThis.__i18n;
  assert.equal(inside, count, name);
  pickups += inside;
  const areas = meta.pickupAreas;
  for (const legacyPins of [[], [[name, x + 5000, z]], pins]) {
    globalThis.__jumpSpots = legacyPins;
    if (legacyPins === pins) meta.pickupAreas = undefined;
    row = rows.find(s => pointInPoly(s[0], s[1], mall.pts));
    const legacy = await manager.startJob('delivery');
    assert.deepEqual([legacy.x, legacy.z], row.slice(0, 2));
    manifest.namedBuildings = [dst];
    row = rows.find(s => Math.hypot(s[0] - bx, s[1] - bz) >= 380);
    const oldDst = await manager.startJob('delivery');
    assert.deepEqual([oldDst.toX, oldDst.toZ], [bx, bz]);
  }
  meta.pickupAreas = areas;
}
// The destination may be in the next chunk. Possession changes the wallet,
// while route and quest progress follow the player through the handover.
{
  tile = chunks['-16,12'];
  const [name, x, z] = pins.find(p => p[0] === '신도림테크노마트');
  const dst = namedBuildings.find(b => b[3] === name);
  row = json('chunks/' + tile.sFile).find(s => Math.hypot(s[0] - dst[0], s[1] - dst[1]) > 380);
  pos.set(row[0], 0, row[1]);
  manifest.chunks = { '-16,12': tile, '-16,13': chunks['-16,13'] };
  manifest.namedBuildings = [dst];
  globalThis.__jumpSpots = [[name, x, z]]; // old pins had no heading
  const m = await manager.startJob('delivery');
  assert.equal(m.shopName, row[4]);
  step(row[0], row[1]);
  assert.equal(m.phase, 'dropoff');
  dispatchEvent(new Event('koop:body-save'));
  const key = catalog.keys[0], oldWallet = saves.get(key).won;
  saves.set(key, { ...saves.get(key), won: 500 });
  dispatchEvent(new Event('koop:body'));
  assert.equal(manager.state.won, 500);
  st.camYaw = .25;
  assert.deepEqual(go(), [x, z]);
  assert.equal(st.camYaw, .25);
  step(x, z);
  assert.equal(saves.get(key).won, 500 + m.paid.won);
  const xp = manager.state.xp;
  saves.set(key, { ...saves.get(key), won: oldWallet });
  dispatchEvent(new Event('koop:body'));
  assert.equal(manager.state.won, oldWallet);
  assert.equal(manager.state.xp, xp);
}
// With a real neighbourhood loaded, an order at a shop entrance must not
// be sent to the first tile in a fixed north-west scan. Each block has shops.
{
  const requested = [];
  const readShops = path => {
    requested.push(path);
    return Response.json(json(path));
  };
  globalThis.fetch = async path => readShops(path);
  manifest.chunks = chunks;
  manifest.namedBuildings = namedBuildings;
  globalThis.__jumpSpots = pins;
  const rows = json('chunks/s_1_-1.json');
  const { buildings } = decodeChunk(read('chunks/c_1_-1.bin'));
  for (const [key, name, i] of sites.filter(([k]) => k === '1,-1')) {
    const [, x, z] = pins.find(p => p[0] === name);
    pos.set(x + 2, 0, z);
    requested.length = 0;
    const m = await manager.startJob('delivery');
    assert.deepEqual(requested, ['chunks/' + chunks[key].sFile]);
    assert.deepEqual([m.x, m.z], [x, z]);
    assert.ok(rows.some(s => pointInPoly(s[0], s[1], buildings[i].pts) && s[4] === m.shopName));
  }
  // A failed fetch and an empty tile must fall through to the next closest
  // boundary, without fetching all nine sign lists.
  pos.set(530, 0, -140);
  requested.length = 0;
  globalThis.fetch = async path => {
    if (requested.length > 1) return readShops(path);
    requested.push(path);
    if (requested.length === 1) throw Error('offline');
    return Response.json([]);
  };
  await manager.startJob('delivery');
  assert.deepEqual(requested, ['chunks/s_1_-1.json', 'chunks/s_0_-1.json', 'chunks/s_1_0.json']);
}
// Adjacent ground-floor businesses often share the address pin. The
// pickup is in front of one leaf, not anywhere within a city block.
{
  const rows = json('chunks/s_1_0.json'), cafe = rows.find(s => s[4] === '명동시골닭한마리');
  const next = rows.find(s => s[4] === '보리미용실');
  assert.deepEqual(cafe.slice(0,2), next.slice(0,2));
  const sign = (row, z) => Object.assign([540, z, 3, row[4], row[3], 1, 0, 1], { pinX: row[0], pinZ: row[1] });
  const signs = [sign(next, 183), sign(cafe, 187)];
  const leaves = new WeakMap(signs.map(s => [s, [{ x: s[0], z: s[1], y: 0, nx: 1, nz: 0 }]]));
  const interact = {}, group = { children: [{ userData: { signInfo: signs } }] };
  globalThis.__game = { interact, scene: { userData: { shopEntrances: leaves } }, streamer: { root: { children: [group] } } };
  globalThis.fetch = async () => Response.json([next, cafe]);
  manifest.namedBuildings = [namedBuildings.find(s => s[3] === '31빌딩')];
  pos.set(541, 0, 187);
  const m = await manager.startJob('delivery');
  step(554, 187);
  assert.equal(m.phase, 'pickup', 'no collection across the road');
  assert.equal(m.shopName, cafe[4]);
  assert.equal(m.z, 187);
  assert.deepEqual(m.walkTo, { x: m.x, z: m.z });
  assert.ok(m.x > 540 && m.x < 542);
  assert.deepEqual(go(), [m.x, m.z]);
  assert.equal(st.camYaw, Math.PI / 2);
  step(541, 183);
  assert.equal(m.phase, 'pickup', 'the next door belongs to the hairdresser');
  step(539, 187);
  assert.equal(m.phase, 'pickup', 'behind this shop wall');
  pos.set(541, 5, 187); manager.update(.25);
  assert.equal(m.phase, 'pickup', 'upstairs');
  // Hovering at the door collects nothing. Say so once in each phase.
  const landing = '내려서 걸어가야 물건을 주고받을 수 있어요.';
  const hints = () => toasts.filter(text => text === landing).length;
  assert.ok(en[landing]);
  assert.equal(hints(), 0);
  st.mode = 'fly'; step(600, 187);
  assert.equal(hints(), 0, 'no hint on the way');
  step(541, 187); step(541, 187); st.mode = 'walk';
  assert.equal(m.phase, 'pickup');
  assert.equal(hints(), 1);
  interact.inside = true; step(541, 187); interact.inside = false;
  assert.equal(m.phase, 'pickup');
  step(541, 187);
  assert.equal(m.phase, 'dropoff');
  assert.deepEqual(m.walkTo, { x: m.toX, z: m.toZ });
  const before = manager.state.jobsDone.delivery;
  step(m.toX + 18, m.toZ);
  assert.equal(manager.state.jobsDone.delivery, before);
  st.mode = 'fly'; step(m.toX, m.toZ); step(m.toX, m.toZ); st.mode = 'walk';
  assert.equal(manager.state.jobsDone.delivery, before);
  assert.equal(hints(), 2);
  st.metro = true; step(m.toX, m.toZ); st.metro = false;
  assert.equal(manager.state.jobsDone.delivery, before);
  step(m.toX, m.toZ); step(m.toX, m.toZ);
  assert.equal(manager.state.jobsDone.delivery, before + 1);
  assert.ok(m.paid.jumped);
  // The pickup street can unload before a worker orders the return meal.
  // Stream it in only after the second job is on its way back.
  assert.equal(manager.returnOffer?.name, cafe[4]);
  const other = json('chunks/s_1_-1.json').find(s => s[4] === '토마토' && s[0] === 756.7);
  group.children = [];
  const { scene } = globalThis.__game;
  scene.userData.shopEntrances = new WeakMap();
  globalThis.fetch = async file => Response.json(file === 'chunks/s_1_0.json' ? [cafe] : [other]);
  const meal = await manager.startJob('delivery', true);
  assert.equal(meal.toName, cafe[4]);
  // The old diagonal jump landed inside a different building. Safe
  // arrival then picked a road beyond the collection radius.
  const coll = new ChunkCollider(() => 0);
  const buildings = decodeChunk(read('chunks/c_1_-1.bin')).buildings.map(({ pts, h }) => {
    const x = pts.filter((_, i) => !(i % 2)), z = pts.filter((_, i) => i % 2);
    return { pts, top: h, x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) };
  });
  coll.setChunk('1,-1', buildings);
  const inside = (x, z) => buildings.find(b => pointInPoly(x, z, b.pts));
  assert.ok(inside(meal.x, meal.z));
  assert.ok(inside(meal.x + 12, meal.z + 12));
  assert.notEqual(inside(meal.x, meal.z), inside(meal.x + 12, meal.z + 12));
  globalThis.__game.streamer.collider = coll;
  const [px, pz] = go();
  assert.ok(!inside(px, pz), 'arrive beside the shop, not in the next building');
  assert.ok(Math.hypot(px - meal.x, pz - meal.z) < 5);
  assert.ok(Math.abs(st.camYaw - Math.atan2(px - meal.x, pz - meal.z)) < .01, 'look back at the shop with the camera on the street');
  assert.equal(st.yaw, st.camYaw - Math.PI);
  delete globalThis.__game.streamer.collider;
  step(px, pz);
  assert.equal(meal.phase, 'dropoff');
  assert.deepEqual([meal.x, meal.z], cafe.slice(0, 2));
  let reads = 0;
  group.children = [{ userData: { get signInfo() { reads++; return signs; } } }];
  step(490, 187);
  step(490, 187);
  assert.equal(reads, 1, 'no polling a street that has not changed');
  const earned = meal.carried;
  // Automatic travel follows the pin from the address to the drawn door.
  const map = globalThis.__game.map = { mission: () => manager.activeMission }, walked = [];
  const walker = { go: (...to) => { walked.push(to.slice(0, 2)); return new Promise(() => {}); }, step() {}, stop() {} };
  const trip = taskTravel(map, st, {
    fly: {}, stopFly() {}, takeoff() { assert.fail('walk the last 50 m'); },
    traffic: () => null, aircraft: () => false, walker: async () => walker
  });
  const settle = () => new Promise(done => setTimeout(done));
  map.travel(meal); await settle();
  assert.deepEqual(walked, [cafe.slice(0, 2)]);
  scene.userData.shopEntrances = leaves;
  step(490, 187);
  assert.equal(reads, 2);
  trip.step(.25); await settle();
  assert.ok(map.moving(meal), 'the walk continues when the pin moves to the door');
  assert.deepEqual(walked, [cafe.slice(0, 2), [meal.x, meal.z]]);
  trip.stop();
  delete globalThis.__game.map;
  assert.equal(meal.carried, earned, 'the player did not move with the pin');
  step(554, 187);
  assert.equal(reads, 2);
  assert.equal(manager.activeMission, meal, 'bringing a meal back also needs the shop door');
  assert.equal(meal.z, 187);
  assert.deepEqual(meal.walkTo, { x: meal.x, z: meal.z });
  assert.equal(meal.toEntrance.yaw, Math.PI / 2);
  step(541, 183);
  assert.equal(manager.activeMission, meal, 'not at the next business');
  step(541, 187);
  assert.equal(manager.activeMission, null);
  assert.equal(manager.state.jobsDone.delivery, before + 2);
  // A replacement tile with no match must not hold the old door.
  group.children = [];
  globalThis.fetch = async () => Response.json([cafe]);
  pos.set(541, 0, 187);
  const old = await manager.startJob('delivery');
  assert.deepEqual([old.x, old.z], cafe.slice(0,2));
  delete globalThis.__game;
}
manager.dispose();
// One worker at Center One asks for a meal after the first delivery.
// Use two actual shops sharing their respective building's public door.
{
  saves.clear();
  const key = catalog.keys[0], notes = [];
  const [, ax, az] = pins.find(p => p[0] === '미래에셋 센터원');
  const [dest, bx, bz] = pins.find(p => p[0] === '롯데호텔 및 백화점 본관동');
  const home = json('chunks/s_1_-1.json').find(s => s[4] === '애호식당');
  const meal = json('chunks/s_0_0.json').find(s => s[4] === '드로잉룸');
  manifest.chunks = { '1,-1': chunks['1,-1'], '0,0': chunks['0,0'] };
  manifest.namedBuildings = [namedBuildings.find(b => b[3] === dest)];
  globalThis.__jumpSpots = pins;
  let foods = [meal], shops = [home];
  globalThis.fetch = async path => Response.json(path === 'chunks/s_1_-1.json' ? shops : foods);
  const reload = () => createQuestManager({ scene: new THREE.Scene(), st, manifest,
    heightAt: () => 0, assetUrl: p => p, teleport: (...p) => { moved = p; },
    onToast: text => { notes.push(text); }, getRoofProgress: () => ({ roofs: {}, titles: {} }) });
  let q = reload();
  const move = (x, z) => { pos.set(x, 0, z); q.update(.25); };
  const outward = async () => {
    move(ax, az);
    await q.startJob('delivery');
    move(ax, az);
    assert.equal(q.returnOffer, null);
    move(bx, bz);
    assert.equal(q.returnOffer?.name, home[4]);
  };
  await outward();
  const paid = q.stats();
  const paidOrder = structuredClone(saves.get(key));
  assert.equal(q.state.xp, 45, 'jumping to the destination outside the quest HUD pays 25%');
  assert.ok(notes.at(-1).includes('알바 앱'));
  q.dispose(); q = reload();
  move(bx + 86, bz);
  assert.equal(q.returnOffer, null);
  move(bx, bz);
  q.toggle(true);
  const card = cards.find(c => c.html.includes(home[4]));
  assert.equal(card.buttons.length, 2);
  const accept = card.buttons[1].onclick;
  const [stale, order] = await Promise.all([accept(), accept()]);
  assert.equal(stale, undefined);
  assert.equal(order, q.activeMission);
  assert.equal(order.shopName, meal[4]);
  assert.equal(order.toName, home[4]);
  assert.deepEqual([order.x, order.z, order.toX, order.toZ], [bx, bz, ax, az]);
  hud.onclick({ target: { dataset: { qact: 'cancel' } } });
  assert.equal(q.returnOffer.name, home[4]);
  assert.deepEqual(q.stats(), paid);
  // Phone acceptance after cancel. Two deliveries, no bonus or recursive order.
  const again = await q.startJob('delivery', true);
  move(bx, bz);
  assert.deepEqual(go(), [ax, az]);
  move(ax, az); move(ax, az);
  assert.equal(q.state.won, paid.won + again.paid.won);
  assert.equal(q.state.xp, 90, 'HUD travel pays the same 25% and no carrying bonus');
  assert.equal(again.paid.won, Math.round(again.fare * .25 / 100) * 100);
  assert.equal(q.state.jobsDone.delivery, 2);
  assert.equal(q.returnOffer, null);
  assert.equal(saves.get(key).returnTrip, undefined);
  assert.ok(notes.at(-1).includes('혼자 가게'));
  q.dispose(); q = reload();
  await outward();
  foods = [[...meal.slice(0, 4), '스터디카페'], [...meal.slice(0, 3), 1, 'CU']];
  const snack = await q.startJob('delivery', true);
  assert.equal(snack.shopName, 'CU');
  move(bx, bz);
  const beforeWalk = q.state.xp;
  // Retread the first quarter, then walk the whole way at about 1.5 m/s.
  const walk = i => move(bx + (ax - bx) * i / 1100, bz + (az - bz) * i / 1100);
  for (let i = 1; i <= 275; i++) walk(i);
  for (let i = 274; i >= 0; i--) walk(i);
  for (let i = 1; i <= 1100; i++) walk(i);
  assert.equal(q.state.xp - beforeWalk, 240, 'unhurried delivery earns the full bonus once');
  assert.deepEqual([snack.paid.jumped, snack.paid.won, snack.paid.tip], [false, snack.fare, 0], 'full fare on foot, no tip when late');
  assert.equal(q.state.shift.n, 1);
  assert.ok(notes.at(-1).includes('또 와 주셨네요'));
  await outward();
  const fetchRows = globalThis.fetch;
  globalThis.fetch = async () => { throw Error('offline'); };
  await q.startJob('delivery', true);
  assert.ok(q.returnOffer);
  globalThis.fetch = fetchRows;
  shops = [[home[0] + 1, ...home.slice(1)]];
  await q.startJob('delivery', true);
  assert.equal(q.returnOffer, null, 'same name at a different address');
  assert.equal(q.activeMission, null);
  shops = [home]; foods = [];
  await outward();
  await q.startJob('delivery', true);
  assert.equal(q.returnOffer, null, 'fully searched, no meal available');
  q.dispose();

  // Stale orders can be withdrawn while the two store tiles load.
  // A real wallet read deserializes the shop even if just XP changed.
  const offer = paidOrder.returnTrip;
  const replacement = { ...offer, atZ: offer.atZ + 1 };
  const openOrder = () => {
    saves.set(key, structuredClone(paidOrder));
    pos.set(bx, 0, bz);
    q = reload();
    saves.set(key, structuredClone(saves.get(key)));
  };
  const otherTab = request => {
    const next = structuredClone(saves.get(key));
    if (request) next.returnTrip = request;
    else delete next.returnTrip;
    saves.set(key, next);
    dispatchEvent(Object.assign(new Event('storage'), { key, newValue: JSON.stringify(next) }));
  };
  foods = [meal];
  openOrder();
  const waiting = q.startJob('delivery', true);
  q.addXp(1);
  const ordinary = await waiting;
  assert.equal(ordinary?.shopName, meal[4], 'recording XP did not cancel acceptance');
  move(bx, bz);
  otherTab({ ...offer });
  move(ax, az);
  assert.ok(ordinary.paid);
  assert.equal(q.state.lastMeal, [home[0], home[1], home[4]].join(','));
  q.dispose();
  for (const request of [undefined, replacement]) {
    openOrder();
    const job = await q.startJob('delivery', true);
    move(bx, bz);
    otherTab(request);
    move(ax, az);
    assert.equal(q.activeMission, null);
    assert.ok(!job.paid, 'do not pay or remember a withdrawn favour');
    assert.equal(q.state.lastMeal, paidOrder.lastMeal);
    assert.deepEqual(q.state.returnTrip, request);
    assert.equal(q.state.won, paidOrder.won);
    q.dispose();
  }
  openOrder();
  shops = [];
  const gone = q.startJob('delivery', true);
  otherTab(replacement);
  await gone;
  assert.deepEqual(q.state.returnTrip, replacement, 'a late tile cannot withdraw a new request');
  q.dispose();
}
// Use the live quest manager to exercise arrival and the periodic visit
// check. A lookup of the nearest Seoul seed would give Hamhung Nowon-gu.
{
  saves.clear();
  Dist.setSeoulDistricts(world.districts);
  const spot = (lat, lon) => pos.set((lon - origin.lon) * origin.kx, 0, (origin.lat - lat) * origin.kz);
  spot(39.9151434, 127.52431635);
  const q = createQuestManager({
    scene: new THREE.Scene(), st, manifest, heightAt: () => 0, assetUrl: p => p, teleport() {}
  });
  assert.deepEqual(Object.keys(q.state.visited), [], 'no Seoul district on a direct Hamhung start');
  Dist.setSeoulDistrictBoundaries(json('data/seoul-district-boundaries.json'));
  for (const [lat, lon] of [[39.03215, 125.75296], [37.971, 126.554], [35.1587, 129.1604], [37.4264, 126.9898]]) {
    q.onTeleport(spot(lat, lon));
    q.update(.25); q.update(.25);
    assert.deepEqual(Object.keys(q.state.visited), [], 'outside Seoul at ' + lat);
    assert.equal(q.state.xp, 0);
  }
  q.onTeleport(spot(37.4995, 127.032));
  const gangnam = Dist.SEOUL_DISTRICTS.find(d => d.name === '강남구');
  assert.deepEqual(Object.keys(q.state.visited), [String(gangnam.code)]);
  const xp = q.state.xp;
  q.onTeleport(spot(39.9151434, 127.52431635));
  q.update(.25); q.update(.25);
  assert.deepEqual(Object.keys(q.state.visited), [String(gangnam.code)]);
  assert.equal(q.state.xp, xp);
  q.dispose();
}
console.log('Delivery entrances: ' + pickups + ' indoor pickups, ' + others + ' other stores unchanged, ' + sites.length + ' named dropoffs');
