import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createDongs } from '../public/app-ext/kr-dongs.js';
import { detectRegion, regionForArea, seasonalUtility } from '../public/lib/kr-life-economy.js';
import { fresh, homeCost, passDay } from '../public/life/own-rules.js';

const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const homeAt = (lat, lon) => ({ x: (lon - origin.lon) * origin.kx, z: (origin.lat - lat) * origin.kz });
const points = JSON.parse(readFileSync(new URL('../public/data/kr-dong-points.json', import.meta.url)));
const grid = createDongs(points);
const areaAt = (x, z) => grid.at(origin.lat - z / origin.kz, origin.lon + x / origin.kx);
const phone = 'seoulworld-rpg.phone.v1';

// Exercise the real ownership tick, monthly quote and wallet debit. Keep
// the character far from home so billing by current position cannot pass.
async function session(t, id = 'me') {
  const state = new Map([
    ['seoulworld-rpg.body.v1', JSON.stringify({ cur: id })],
    ['seoulworld-rpg.own.v1', JSON.stringify({ ...fresh(), set: 1 })],
  ]);
  const saveHome = home => state.set(phone, JSON.stringify({ home }));
  const game = { st: { pos: { x: 0, z: 0 }, mode: 'walk' }, manifest: { origin }, worldFrames: 1 };
  for (const [key, value] of Object.entries({
    __game: game, __koopOwn: undefined, document: { getElementById: () => null },
    localStorage: { getItem: k => state.get(k), setItem: (k, v) => state.set(k, v) },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
  }
  t.mock.method(Date, 'now', () => Date.UTC(2026, 0, 15));
  const own = await import('../public/life/own.js?home-test=' + id);
  own.tick();
  await import('../public/lib/kr-life-economy.js');
  return { game, saveHome, ...own };
}

test('the first home quote recovers when district data arrives and the daily bill follows it', async t => {
  const { game, saveHome, homes, charge } = await session(t);
  const address = homeAt(38.292, 127.330375); // 강원 철원군 갈말읍
  saveHome(address);
  const fallback = { fee: 84000, util: 93000 };
  assert.deepEqual(homes.cost('studio'), fallback);
  for (const missing of [null, {}, { sido: '미상' }]) {
    game.areaAt = () => missing;
    assert.deepEqual(homes.cost('studio'), fallback);
  }
  game.areaAt = (x, z) => {
    assert.deepEqual({ x, z }, address);
    return areaAt(x, z);
  };
  assert.deepEqual(homes.cost('studio'), { fee: 73000, util: 123000 });
  assert.equal(homes.day().home, 6530);
  const wallet = 1000000;
  const expected = passDay(structuredClone(homes.own), wallet, { seoul: false, extra: 80000 });
  assert.equal(charge(wallet), expected);

  // A prospective move quotes its explicit destination. A completed move
  // immediately uses the new saved coordinates, without restarting the game.
  game.areaAt = () => assert.fail('a destination profile was already supplied');
  assert.deepEqual(homes.cost('studio', 'seoul'), fallback);
  game.areaAt = areaAt;
  saveHome(homeAt(38.1109, 127.0395)); // 경기 연천군 군남면
  assert.deepEqual(homes.cost('studio'), { fee: 73000, util: 99000 });
  saveHome(null);
  assert.deepEqual(homes.cost('studio'), fallback);
});

test('citizens pay only the mapped maintenance fee', async t => {
  const { game, saveHome, homes } = await session(t, 'local:1');
  saveHome(homeAt(38.292, 127.330375));
  game.areaAt = areaAt;
  assert.deepEqual(homes.cost('studio'), { fee: 73000, util: 0 });
  game.areaAt = () => ({ sido: '서울', gu: '강남구' });
  assert.deepEqual(homes.cost('studio'), { fee: 84000, util: 0 });
});

test('published non-Seoul representative points bill by the indexed province', async t => {
  const { game, saveHome, homes } = await session(t);
  game.areaAt = areaAt;
  const bytes = Buffer.from(points.p, 'base64');
  let changes = 0, counties = 0, seoulFees = 0;
  for (let i = 0; i < bytes.length; i += 6) {
    const lat = 33 + bytes.readUInt16LE(i) / 10000, lon = 124 + bytes.readUInt16LE(i + 2) / 8000;
    const area = grid.at(lat, lon), region = regionForArea(area);
    saveHome(homeAt(lat, lon));
    const extra = seasonalUtility(1, region.id, 1).extraWon;
    assert.deepEqual(homes.cost('studio'), homeCost('studio', { seoul: false, extra }), area.place);
    const old = detectRegion({ lat, lon }).id;
    if (old === region.id) continue;
    changes++;
    if (area.gu.endsWith('군')) counties++;
    if (old === 'seoul' || old === 'gangnam') seoulFees++;
  }
  t.diagnostic(JSON.stringify({ samples: bytes.length / 6, changes, counties, seoulFees }));
});
