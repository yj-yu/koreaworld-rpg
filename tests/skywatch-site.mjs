// Visits to the observatories (public/skywatch) with the real models, kit and mesh: old domes go and come back, live ones fit the drum, open at dusk, turn with the
// telescope and shut in rain; a visitor goes up, looks, asks for the next thing and comes down where they started; nothing is left behind and a phone can carry it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { PLACES } from '../public/visit/places.js';
import { within } from '../public/skywatch/hide.js';
import { corners, readModel } from './lib/observatory-model.mjs';

const RealDate = Date;
let now = RealDate.parse('2027-01-15T12:00+09:00');
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
globalThis.fetch = async url => new Response(readFileSync(new URL(url)));
const { sites } = JSON.parse(readFileSync('public/data/skywatch/sites.json', 'utf8'));
const { hypot, PI, cos, sin, abs } = Math;

async function stage(id, hour) {
  const place = PLACES.find(p => p.id === 'sky-' + id.slice(6));
  const scene = new THREE.Scene();
  const group = await readModel(id);
  const entry = { id, x: place.x, y: 700, z: place.z, ry: .4, yOff: 1, nearLoaded: true, nearGroup: group, nearObj: group, footprints: [{ pts: new Float32Array([-10, -10, 10, -10, 10, 10, -10, 10].map((v, i) => v + (i % 2 ? place.z : place.x))) }] };
  const said = [];
  const S = { hour };
  const camera = new THREE.PerspectiveCamera(65, 16 / 9, .3, 1000);
  const game = globalThis.__game = {
    st: { pos: new THREE.Vector3(place.x + 12, 700, place.z), mode: 'walk', camYaw: 0, camPitch: 0 }, clockH: () => S.hour, weather: { mode: 'clear', cloudO: 0 }, keys: new Set(), camera,
    landmarks: { entries: [entry] }, toast: s => said.push(s), mobile: { lowSpecActive: true },
  };
  const kit = makeKit({ THREE, scene, place });
  const it = await (await place.load()).create(kit);
  const run = async (seconds, dt = .1) => { for (let i = 0; i < seconds / dt; i++) { game.st.seat?.(dt); it.step(dt); if (i % 40 === 0) await new Promise(r => setTimeout(r)); } };
  const offers = () => { const out = []; it.near(game.st.pos.x, game.st.pos.z, out); return out; };
  return Object.assign(S, { place, scene, group, entry, said, game, kit, it, run, offers });
}
/** Live corners of one dome in the frame of the model */
function live(S, dome) {
  const { mesh } = S.it.state.rig;
  const bones = mesh.skeleton.boneMatrices;
  const { position: p, skinIndex: at } = mesh.geometry.attributes;
  const M = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const out = [];
  for (let i = 0; i < p.count; i++) {
    const b = at.getX(i);
    if (b >> 0 < dome * 5 || b >= dome * 5 + 5) continue;
    v.fromBufferAttribute(p, i).applyMatrix4(M.fromArray(bones, b * 16));
    out.push([b - dome * 5, v.x, v.y, v.z]);
  }
  return out;
}

let heaviest = 0;
for (const site of sites) {
  const S = await stage(site.id, 20);
  const before = corners(S.group);
  await S.run(3);
  const { rig, reason, targets } = S.it.state;
  assert.ok(rig, `${site.id}: a live dome stands`);
  assert.equal(reason, '', `${site.id}: a clear Friday evening in January`);
  assert.ok(targets.every(t => t.alt >= 15), `${site.id}: telescopes look up`);
  const after = corners(S.group);
  const gone = before.length - after.length;
  assert.ok(gone > 250, `${site.id}: ${gone} triangles of the old dome are away`);
  for (const d of site.domes) {
    assert.ok(!after.some(t => t.every(c => within(d, ...c))), `${site.id}: nothing of the old dome is left`);
    if (d.box) continue;
    // the drum or a deck reaches up to the rim all round: the live one neither floats nor sinks
    const ring = after.filter(t => { const far = t.map(c => hypot(c[0] - d.at[0], c[2] - d.at[2])); return Math.max(...far) > d.r - .55 && Math.min(...far) < d.r + .55 && t.every(c => c[1] < d.at[1] + .5); });
    const top = Math.max(...ring.flat().map(c => c[1]));
    const sides = new Set(ring.filter(t => t.some(c => c[1] > d.at[1] - .75)).flat().map(c => Math.floor(Math.atan2(c[2] - d.at[2], c[0] - d.at[0]) / PI * 4)));
    assert.ok(sides.size >= 8 && top > d.at[1] - .75, `${site.id}: the drum ends ${(d.at[1] - top).toFixed(2)} m below the rim, on ${sides.size} sides`);
  }
  const triangles = rig.mesh.geometry.attributes.position.count / 3;
  heaviest = Math.max(heaviest, triangles - gone);
  site.domes.forEach((d, i) => {
    for (const [bone, x, y, z] of live(S, i)) {
      const [ax, ay, az] = rig.at[i];
      const wide = d.box ? 14.5 : d.r + .35;
      assert.ok(hypot(x - ax, z - az) < wide && y - ay < (d.box ? 10.8 : d.r + .35) && y - ay > -.35, `${site.id}: part ${bone} stays with its dome`);
      // the telescope has to turn free of the wall
      if (!d.box && bone > 2) assert.ok(hypot(x - ax, y - ay, z - az) < d.r - .05, `${site.id}: the telescope touches the dome`);
    }
  });
  S.it.dispose();
  assert.equal(corners(S.group).length, before.length, `${site.id}: the old dome is back`);
  assert.equal(S.scene.children.length, 0, `${site.id}: nothing stays in the scene`);
}
assert.ok(heaviest < 4000, `${heaviest} triangles more at most`);

// An evening in Yeongwol: shut by day, open after dusk, the slit follows the telescope, rain shuts it
{
  const S = await stage('astro-yeongwol-byeolmaro', 16);
  await S.run(3);
  const m = S.it.state.motions[0];
  assert.equal(S.it.state.reason, 'day');
  assert.equal(m.open, 0);
  assert.ok(S.offers()[0].label.includes('올라가기'));
  S.offers()[0].run();
  await S.run(1);
  assert.ok(S.said.at(-1).includes('아직 하늘이 밝아요') && !S.game.st.seat, 'nobody goes up by day');
  S.hour = 19.5;
  await S.run(2);
  assert.ok(m.open > 0 && m.open < .2 && m.moving, 'the shutter starts to slide');
  await S.run(60);
  const { targets: [target], motions } = S.it.state;
  assert.ok(motions[0].settled(), 'open and on the target');
  // the slit points at the azimuth of the target: x east, z south
  assert.ok(abs(sin(m.dome) - sin(target.az * PI / 180)) < .02 && abs(cos(m.dome) + cos(target.az * PI / 180)) < .02);
  S.game.weather.mode = 'rain';
  await S.run(50);
  assert.ok(m.open === 0 && S.it.state.reason === 'rain', 'shut in the rain');
  S.game.weather.mode = 'clear';
  await S.run(70);

  // up to the telescope
  const from = S.game.st.pos.clone();
  S.offers()[0].run();
  await S.run(1);
  assert.ok(S.game.st.seat && hypot(S.game.st.pos.x - from.x, S.game.st.pos.z - from.z) > 1);
  assert.ok(S.offers()[0].label.includes('접안렌즈'));
  S.offers()[0].run();
  // The eyepiece draws in 4 ms slices per frame. Simulate four seconds at 60 Hz
  // so the coarse 10 Hz clock used for dome motion does not starve the renderer.
  await S.run(4, 1 / 60);
  const { eyepiece } = S.it.state.visit;
  assert.ok(eyepiece.mesh.visible, 'the picture is there');
  const { data, width } = eyepiece.mesh.material.map.image;
  let light = 0;
  for (let i = 0; i < data.length; i += 4) light += data[i] > 90;
  assert.ok(light > 20 && light < width * width * .8, `${light} bright pixels`);
  assert.equal(data[0] + data[(width - 1) * 4], 0, 'black round the field');
  const seen = S.it.state.targets[0].id;
  S.offers()[0].run();
  assert.notEqual(S.it.state.targets[0].id, seen, 'something else');
  assert.ok(!eyepiece.mesh.visible, 'up from the eyepiece while the telescope turns');
  await S.run(75);
  assert.ok(eyepiece.mesh.visible && S.it.state.motions[0].settled());
  // walking off: first from the eyepiece, then down
  S.game.keys.add('KeyW');
  await S.run(.3);
  assert.ok(S.game.st.seat && !eyepiece.mesh.visible);
  await S.run(1.2);
  assert.ok(!S.game.st.seat && S.game.st.pos.distanceTo(from) < .01, 'down where the stairs began');
  assert.equal(S.scene.children.length, 1);
  S.game.keys.clear();
  // the house closes at ten and sends its visitor down
  S.hour = 21.9;
  await S.run(70);
  S.offers()[0].run();
  await S.run(1);
  assert.ok(S.game.st.seat);
  S.hour = 22.1;
  await S.run(2);
  assert.ok(!S.game.st.seat && S.it.state.reason === 'late');
  // A second trip to the same hill still changes the owner of the camera.
  // Model removal can run before the old seat callback on the next frame.
  S.hour = 20;
  await S.run(80);
  const { st } = S.game;
  const citizen = { uuid: 'first' };
  S.game.npc = { life: { n: citizen } };
  for (const change of ['same site', 'different citizen', 'new seat', 'model gone']) {
    st.pos.copy(from);
    S.offers()[0].run();
    await S.run(.2);
    const visit = S.it.state.visit;
    assert.ok(visit && st.seat);
    const replacement = () => true;
    if (change === 'same site') {
      st.tpFrom = st.pos.clone();
      st.pos.copy(from).x += .5;
      assert.ok(st.pos.distanceTo(st.tpFrom) < 40);
    } else if (change === 'different citizen') {
      citizen.uuid = 'second';
      st.pos.copy(from).x -= 1;
    } else if (change === 'new seat') {
      st.seat = replacement;
    } else {
      st.pos.set(from.x + 5000, 3, from.z);
      S.entry.nearLoaded = false;
    }
    const destination = st.pos.clone();
    const camera = S.game.camera;
    camera.position.set(1, 2, 3);
    if (change === 'model gone') S.it.step(1);
    else if (change === 'same site') assert.equal(st.seat(.02), false);
    else S.it.step(.02);
    assert.ok(visit.over && !S.it.state.visit, change);
    assert.equal(st.seat, change === 'new seat' ? replacement : null);
    assert.ok(st.pos.equals(destination), change + ' keeps the new position');
    assert.deepEqual(camera.position.toArray(), [1, 2, 3]);
    assert.equal(S.scene.children.length, change === 'model gone' ? 0 : 1);
    st.seat = null;
  }
  S.entry.nearLoaded = true;
  st.pos.copy(from);
  await S.run(3);
  // a jump on the map from inside is not undone
  S.offers()[0].run();
  await S.run(1);
  S.game.st.pos.set(from.x + 5000, 3, from.z);
  await S.run(.2);
  assert.ok(!S.game.st.seat && S.game.st.pos.x === from.x + 5000);
  // the model goes and comes back
  S.entry.nearLoaded = false;
  await S.run(1);
  assert.equal(S.scene.children.length, 0);
  S.entry.nearLoaded = true;
  await S.run(3);
  assert.equal(S.scene.children.length, 1);
  S.it.dispose();
  assert.equal(S.scene.children.length, 0);
}
// Research houses keep their visitors at the door
{
  const S = await stage('astro-yeongcheon-bohyunsan', 2);
  await S.run(3);
  assert.equal(S.it.state.reason, '');
  assert.ok(S.offers()[0].label.includes('소식'));
  S.offers()[0].run();
  await S.run(1);
  assert.ok(S.said.at(-1).includes('1800mm') && !S.game.st.seat);
  S.it.dispose();
}

// A visitor can step from M46 to M47 without leaving the eyepiece. Let the
// real dome turn, wait for each field to develop, then check teardown.
{
  const saved = now;
  now = RealDate.parse('2027-01-24T21:00+09:00');
  const S = await stage('astro-yeongwol-byeolmaro', 21);
  await S.run(75);
  const target = () => S.it.state.targets[0].id;
  S.offers()[0].run();
  await S.run(1);
  S.offers()[0].run();
  await S.run(4, 1 / 60);
  const { eyepiece } = S.it.state.visit;
  for (let i = 0; i < 5 && target() !== 'M46'; i++) {
    S.offers()[0].run();
    await S.run(75);
  }
  assert.equal(target(), 'M46');
  assert.ok(eyepiece.mesh.visible);
  const before = eyepiece.mesh.material.map.image.data.slice();
  S.offers()[0].run();
  assert.equal(target(), 'M47');
  await S.run(75);
  assert.ok(eyepiece.mesh.visible);
  assert.notDeepEqual(eyepiece.mesh.material.map.image.data, before);
  S.it.dispose();
  assert.ok(!S.game.st.seat);
  assert.equal(S.scene.children.length, 0);
  now = saved;
}
console.log(`skywatch site: ${sites.length} observatories open, turn, shut and are looked through; at most ${heaviest} triangles more`);
