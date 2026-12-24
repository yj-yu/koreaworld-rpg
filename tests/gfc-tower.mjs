// node tests/gfc-tower.mjs. probe the delivered GLB on the real Yeoksam slope.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const json = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const id = 'gfc-tower';
const meta = json('data/landmarks-meta.json').meta.find(m => m.id === id);
const site = json('data/world-static.json').heroLandmarks.find(m => m.id === id);
const { origin } = json('chunks/manifest.json');
const x0 = (site.lon - origin.lon) * origin.kx, z0 = (origin.lat - site.lat) * origin.kz;
const base = heightAt(x0, z0), c = Math.cos(meta.ry), s = Math.sin(meta.ry);
const ground = (x, z) => heightAt(x0 + x*c + z*s, z0 + z*c - x*s) - base;

// Keep local axes for the rays. Only the terrain samples use placement yaw.
const meshes = await landmarkMeshes({ ...meta, ry: 0 });
const ray = new Raycaster();
function cast(x, y, z, dx, dy, dz) {
  ray.set(new Vector3(x, y, z), new Vector3(dx, dy, dz));
  const first = ray.intersectObjects(meshes, false)[0];
  assert.ok(first, `opening at ${x},${y},${z}`);
  return first;
}
const lit = hit => hit.object.material.emissive.getHex() !== 0;
const below = (x, y, z) => cast(x, y, z, 0, -1, 0);
let doors = 0, maxRise = 0;
for (const [nx, nz, floor, end, bays] of [
  [0, -1, 5.04, 32.89, [-13.4, 0, 13.4]],
  [1, 0, 7.54, 38.83, [-6.7, 6.7]],
  [-1, 0, 1.72, 38.83, [-6.7, 6.7]],
]) {
  const wall = nz ? 27.45 : 32.8;
  const at = (u, d) => [nx*d + nz*u, -7*Math.abs(nx) + nz*d - nx*u];
  for (const bay of bays) {
    // Probe the leading lip of the brass drum, the landing under it, and
    // the visible steps all the way out to the first terrain-only sample.
    const [a, b] = at(bay, end);
    const lip = cast(a, floor + .08, b, -nx, 0, -nz);
    const front = end - lip.distance;
    assert.ok(Math.abs(front - wall - 2.52) < .02, 'drum projection');
    const [x, z] = at(bay, front + .06);
    assert.ok(Math.abs(below(x, floor + .1, z).point.y - floor) < .012, 'unsupported drum');
    const light = cast(a, floor + 2.68, b, -nx, 0, -nz);
    assert.ok(lit(light) && Math.abs(light.distance - lip.distance) < .02, 'door light');
    for (const u of [bay - .75, bay, bay + .75]) {
      let last = floor;
      for (let d = front + .06; d < end + .08; d += .06) {
        const [x, z] = at(u, d);
        let y = ground(x, z);
        if (d < end - .01) y = Math.max(y, below(x, floor + .1, z).point.y);
        maxRise = Math.max(maxRise, Math.abs(y - last));
        last = y;
      }
    }
    doors++;
  }
}
assert.ok(maxRise < .25, `discontinuity at the terrain or riser: ${maxRise}`);
for (const side of [-1, 1]) {
  const join = cast(side*22, 11, 13.86, -side, 0, 0);
  assert.ok(Math.abs(join.point.x) > 14, 'open service wing joint');
}
// The octagonal ledges return to the glass on both sides. The second
// cornice also needs a soffit where it projects over the dark central core.
const x = 33.25 + 4.78*Math.sin(Math.PI/8), z = -26.6 - 4.78*Math.cos(Math.PI/8);
assert.ok(Math.abs(below(x, 9.6, z).point.y - 9.27) < .015, 'open sill');
assert.ok(Math.abs(cast(x, 8.6, z, 0, 1, 0).point.y - 9) < .015, 'open sill underside');
assert.ok(Math.abs(cast(0, 169.5, -26, 0, 1, 0).point.y - 169.8) < .015, 'open cornice');
const slope = u => cast(u, 183, -52, 0, 0, 1).point.z;
assert.ok(slope(.8) - slope(0) > .015, 'missing raked glazing frame');
const deck = below(4, 208, -9);
assert.ok(!lit(deck) && Math.abs(deck.point.y - 201.42) < .015, 'roof deck');
assert.ok(lit(cast(4, 201, -28, 0, 0, 1)), 'crown fascia');

// Three separate canopies face Teheran-ro. Probe the raised folds and
// the glass between them, from outside the suspended cables.
for (const bay of [-13.4, 0, 13.4]) {
  const y0 = 9.57;
  const pane = h => -27.70-(h-.40)*2.30/2.02;
  const front = (u, h) => cast(bay+u, y0+h, -36, 0, 0, 1);
  for (const u of [-5.19, -1.775, 1.775, 5.19]) {
    for (const h of [1.03, 1.62, 2.23]) {
      const nose = front(u, h);
      assert.ok(!lit(nose) && Math.abs(nose.point.z-pane(h)+.14) < .015, 'open screen rib');
      for (const off of [-.025, .025]) {
        const flank = front(u+off, h);
        assert.ok(Math.abs(flank.point.z-nose.point.z-.042) < .015, 'flat or missing fold');
      }
    }
    const cap = below(bay+u, y0+2.8, pane(2.42)-.095);
    assert.ok(Math.abs(cap.point.y-y0-2.42) < .009, 'uncapped rib');
  }
  for (const u of [-3.55, 0, 3.55]) {
    for (const h of [1.26, 1.94]) {
      const blade = front(u, h+.04);
      assert.ok(!lit(blade) && Math.abs(blade.point.z-pane(h)+.102) < .009, 'canopy blade');
      const fold = cast(bay+u, y0+h-.15, pane(h)-.05, 0, 1, 0);
      assert.ok(Math.abs(fold.point.y-y0-h) < .009, 'open blade underside');
    }
    assert.ok(Math.abs(front(u, 1.62).point.z-pane(1.62)) < .009, 'lost inclined glazing');
    const edge = front(u, .392);
    assert.ok(Math.abs(edge.point.z+32.964) < .009, 'canopy leading edge');
  }
  // A person across the road should see the upper blade above the eave.
  const eye = ground(bay, -60)+1.65;
  const view = new Vector3(0, y0+1.98-eye, 60+pane(1.94)-.102).normalize();
  const seen = cast(bay, eye, -60, 0, view.y, view.z);
  assert.ok(Math.abs(seen.point.z-pane(1.94)+.102) < .009, 'blade concealed from the street');
  for (const u of [-4.30, -.86, .86, 4.30]) {
    const lamp = cast(bay+u, y0-.4, -32.21, 0, 1, 0);
    assert.ok(lit(lamp) && Math.abs(lamp.point.y-y0-.285) < .009, 'blocked canopy light');
  }
}
console.log({ id, doors, maxRise });
