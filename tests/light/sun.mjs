import test from 'node:test';
import assert from 'node:assert/strict';
import { models } from '../../public/journey/light/sun/index.js';
import { experiment, initial, valid } from '../../public/journey/light/shadow/mechanism.js';
import { sun, times, clock } from '../../public/journey/light/sun/solar.js';
import { tip } from '../../public/journey/light/sun/dial.js';
import { footprint, covers } from '../../public/journey/light/sun/garden.js';
import { opening, landing, receives, tiles } from '../../public/journey/light/sun/window.js';
import { start, pack, unpack, daylight, setTile } from '../../public/journey/light/sun/courtyard.js';

const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, x + ' differs from ' + y);

test('sun positions remain unit length and symmetric around local solar noon', () => {
  for (const s of [0, 1, 2]) {
    for (const h of times) {
      const sky = sun(h, s);
      const other = sun(24 - h, s);
      close(sky.east, -other.east);
      close(sky.up, other.up);
      close(sky.south, other.south);
      close(Math.hypot(sky.east, sky.south, sky.up), 1);
      close(Math.hypot(sky.dx, sky.dy), 1 / Math.tan(sky.altitude * Math.PI / 180));
      assert.ok(sky.up > 0 && sky.south > 0);
    }
    close(sun(12, s).altitude, 31 + 21 * s);
  }
  assert.equal(clock(9.5), '09:30');
  assert.throws(() => sun(17, 0));
  assert.throws(() => sun(12, 3));
});

test('equinox shadow path is straight and the dial transformation preserves lengths', () => {
  for (const hour of times) {
    const base = tip(hour, 1, 1, 0);
    const rotated = tip(hour, 1, 2, 90);
    close(base.y, tip(12, 1, 1, 0).y);
    close(rotated.x, -base.y * 2);
    close(rotated.y, base.x * 2);
  }
  assert.ok(tip(9, 0, 1, 0).x < 0);
  assert.ok(tip(15, 0, 1, 0).x > 0);
});

test('canopy footprints preserve area, translate by height, and include boundaries', () => {
  const roof = { x: 1, y: 1, h: 2, width: 1, depth: 1 };
  assert.ok(covers(roof, 0) && covers(roof, 8));
  assert.ok(!covers(roof, 2));
  const sky = sun(12, 0);
  const rect = footprint(roof, sky);
  close(rect.x, 1);
  close(rect.y, 1 + sky.dy * 2);
  assert.equal(rect.depth * rect.width, 1);
  assert.ok(rect.y < 0);
});

test('seasonal eave clipping traces floor and wall rays by inverse propagation', () => {
  const setting = { sill: .5, span: 2, reach: .75, gap: .25 };
  const summer = opening(setting, sun(12, 2));
  const winter = opening(setting, sun(12, 0));
  assert.ok(!summer.clear && winter.clear);
  assert.ok(tiles.every(tile => !receives(summer, tile)));
  const blank = opening({ ...setting, reach: 0 }, sun(9, 0));
  assert.equal(blank.top, blank.head);
  assert.equal(landing(blank, blank.sill).z, 0);
  assert.equal(landing(blank, blank.top).x, 4);
  assert.ok(!receives(blank, { x: 0, z: blank.head }));
  for (const tile of tiles) {
    const z = tile.z + tile.x * winter.slope;
    const through = z > setting.sill && z < winter.head && z + winter.slope * setting.reach < winter.eave;
    assert.equal(receives(winter, tile), through);
  }
  assert.throws(() => opening(setting, { south: -1, up: 1 }));
});

for (const [mode, create] of models.entries()) {
  test('sun mode ' + mode + ' all eight observations solvable after undo, restore and hints', () => {
    for (let level = 0; level < 8; level++) {
      const model = create(level);
      assert.ok(model.solutions.length);
      assert.ok(!model.read(initial(model.controls)).solved);
      for (const answer of model.solutions) {
        assert.ok(valid(model.controls, answer));
        const view = model.read(answer);
        assert.ok(view.solved);
        assert.equal(view.count, view.total);
      }
      const results = [];
      let draft = null;
      const play = () => experiment(model, mode, level, draft, d => { draft = structuredClone(d); },
        outcome => results.push(outcome));
      let game = play();
      const { index, direction, distance } = game.hint();
      assert.ok(distance > 1 && distance <= 80);
      game.turn(index, direction);
      assert.ok(game.undo() && game.redo());
      assert.ok(JSON.stringify(draft).length < 16384);
      game.close();
      game = play();
      assert.ok(!game.readOnly);
      for (let n = distance - 1; n > 0; n--) {
        const hint = game.hint();
        assert.equal(hint.distance, n);
        assert.ok(game.turn(hint.index, hint.direction));
      }
      assert.ok(game.finished);
      assert.deepEqual(results, [{ moves: distance }]);
      assert.equal(draft, null);
      assert.ok(!game.restart());
      draft = { v: 1, mode, level, frames: [model.solutions[0]], offset: 20, cursor: 0 };
      assert.ok(play().readOnly);
    }
  });
}

test('courtyard inventory, overlapping roofs, sunlight goals and safe restoration', () => {
  for (let i = 0; i < 3; i++) assert.deepEqual(unpack(pack(start(i))), start(i));
  for (const invalid of [null, [], 'x'.repeat(49), '0'.repeat(50), '0'.repeat(48)]) {
    assert.equal(unpack(invalid), null);
  }
  const empty = start(2);
  const flower = setTile(empty, 'plants', 24, 3);
  assert.equal(daylight(flower, 2).happy, 1);
  const roof = setTile(flower, 'roofs', 24, 1);
  const other = setTile(roof, 'roofs', 31, 3);
  const result = daylight(other, 2);
  assert.deepEqual(result.day[4].blocked[24], [24, 31]);
  assert.equal(result.planted, 1);
  assert.equal(result.report[24].count, result.day.filter(item => !item.blocked[24].length).length);
  assert.equal(roof.roofs[31], 0);
  assert.equal(empty.plants[24], 0);
  assert.throws(() => setTile(empty, 'plants', 49, 1));
  assert.throws(() => setTile(empty, 'roofs', 1, 4));
});
