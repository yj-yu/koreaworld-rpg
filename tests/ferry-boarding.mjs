import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { solidsOf } from '../public/traffic-ext/moving-solids.js';
import { createFerries, DWELL, RAMP_T, CLOSE } from '../public/traffic-ext/ferries.js';
import { createLandings } from '../public/harbours/landings.js';

const saved = { document: globalThis.document, __game: globalThis.__game };
const scene = new THREE.Scene(), collider = new ChunkCollider();
const st = { mode: 'walk', pos: new THREE.Vector3(1e6, 0, 1e6) };
const game = globalThis.__game = {
  st, weekday: 2, hour: 8, streamer: { collider, hasTerrainAt: () => true },
  heightAt: () => 2, coverAt: () => 3,
};
let draws = 0, line, message;
const ctx = { fillRect() {}, fillText(s, x, y) { if (y === 143) { draws++; line = s; } } };
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const ferry = createFerries({ THREE, scene, assetUrl: p => p });
const booths = createLandings({ THREE, scene, tr: s => s, say: s => { message = s; } });
try {
  for (let i = 0; i < 100 && !ferry.routes.length; i++) await new Promise(r => setTimeout(r, 10));
  assert.deepEqual(ferry.routes.map(r => r.id), ['mokpo', 'yeosu', 'tongyeong']);
  for (const r of ferry.routes) for (const end of ['a', 'b']) {
    const [x, z] = r[end].land, pos = { x, z };
    const half = DWELL + r.T.T;
    function check(since, board, expected, hidden = false) {
      r.off = (end === 'a' ? 0 : half) + since;
      game.coverAt = () => hidden ? 0 : 3;
      ferry.update(0, pos, 'noon');
      game.coverAt = () => 0; // level, dry plot for the booth
      booths.update(1, pos);
      assert.equal(booths.current?.key, r.id + end);
      assert.match(line, expected);
      const before = draws;
      for (let i = 0; i < 60; i++) booths.update(1 / 60, pos);
      assert.equal(draws, before, 'unchanged message redrew the texture');
      message = '';
      const counter = solidsOf(collider).list.find(b => b.spots?.length);
      counter.spots[0].run();
      assert.ok(message);
      assert.equal(message.includes('올라가세요'), board, r.id + end + since);
    }
    check(1, false, /탑승 준비/);
    check(RAMP_T - .1, false, /탑승 준비/);
    check(RAMP_T + .1, true, /타는 중/);
    check(80, false, /탑승 준비/, true);
    check(80, true, /타는 중/);
    check(DWELL - CLOSE - 1, true, /곧 출항/);
    check(DWELL - CLOSE + .1, false, /출항 준비/);
    check(DWELL - 2, false, /출항 준비/);
    check(DWELL + 4, false, /배가 오는 중/);
    r.run = false;
    game.weather = { mode: 'wind' };
    check(10, false, /풍랑으로 결항/);
    game.weather = { liveOn: true, foggy: true };
    check(10, false, /안개로 결항/);
    game.weather = null;
    game.hour = 23;
    check(10, false, /운항 종료/);
    game.hour = 8;
  }
  console.log('PASS car ferry booth and live ramp state at all six landings');
} finally {
  booths.dispose();
  ferry.dispose();
  Object.assign(globalThis, saved);
}
