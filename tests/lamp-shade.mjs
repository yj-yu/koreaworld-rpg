// Night shadows under street lamps: direction and length from the lamp geometry, depth from the lamp's share of the
// street glow, the batch for walkers and cars, and the wiring into the contact shadows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { lampShade, nearLamps, light, casts, lit, tall, PER, QUADS, WALKERS, CARS, NEAR, FLOOR, DARK, MIN_SHARE, MIN_LIGHT, MAX_LEN, CAR_LEN, REACH, MOVE, JOINTS, LIMBS, LEG, CROWN, PALM, ROW } from '../public/npc/lamp-shade.js';
import { ALLEY, glowSources, falloff } from '../public/app-ext/street-glow.js';
import { footShade } from '../public/npc/foot-shade.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const near = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const lamp = (x, z, y = 0) => ({ hx: x, hz: z, x, z, y }), alley = (x, z, y = 0) => ({ hx: x, hz: z, y, h: 5.2, dim: .3 });

// The lamps are the sources the glow map is drawn from, nearest first, and their light is the map's.
const lights = { lamps: [lamp(0, 0)], lowLamps: [[], []], glow: 1, version: 1 }, L = new Float32Array(NEAR * 6), out = new Float32Array(PER * 5);
assert.equal(nearLamps(lights, 4, 0, L), 1);
const s0 = glowSources(lights.lamps, lights.lowLamps)[0], H = s0.h;
assert.deepEqual([...L.slice(0, 6)], [s0.x, s0.y + s0.h, s0.z, s0.k, s0.h, s0.r].map(Math.fround));
near(light(L, 0, 4, 0, 0), s0.k * (1 - 16 / s0.r ** 2) ** 2 * falloff(4, H), 1e-6);
assert.ok(light(L, 0, 2, 0, 0) > light(L, 0, 8, 0, 0) && light(L, 0, 8, 0, 0) > light(L, 0, 30, 0, 0));
assert.equal(light(L, 0, s0.r + 1, 0, 0), 0, 'beyond the reach of the lamp');
assert.equal(light(L, 0, 4, H - 1, 0), 0, 'a deck at the height of the lamp'); assert.equal(light(L, 0, 4, -8, 0), 0, 'a road far underneath');
assert.ok(lit(L, 1, 4, 0, 0) && !lit(L, 1, 45, 0, 0) && !lit(L, 1, 4, -8, 0)); assert.ok(light(L, 0, 45, 0, 0) < MIN_LIGHT);

// A 1.7 m walker 4 m east of the lamp throws a shadow further east, 1.7 * 4 / (H - 1.7) m long, as deep as the lamp's share.
assert.equal(casts(L, 1, 4, 0, 0, 1.7, FLOOR[0], out), 1);
const e4 = light(L, 0, 4, 0, 0);
near(out[0], 1); near(out[1], 0); near(out[2], 4); near(out[3], 1.7 * 4 / (H - 1.7)); near(out[4], e4 / (e4 + FLOOR[0]), 1e-6);
// more light from elsewhere, a shallower shadow
casts(L, 1, 4, 0, 0, 1.7, FLOOR[1], out); near(out[4], e4 / (e4 + FLOOR[1]), 1e-6); assert.ok(FLOOR[1] > FLOOR[0]);
// taller and further means longer, and never past the cap
assert.equal(casts(L, 1, 0, 0, -9, 3.1, FLOOR[0], out, CAR_LEN), 1);
near(out[0], 0); near(out[1], -1); near(out[3], 3.1 * 9 / (H - 3.1));
assert.equal(casts(L, 1, 7, 0, 0, H - .5, FLOOR[0], out), 1); assert.equal(out[3], MAX_LEN);
// no shadow that ends: under the lamp, where the lamp gives too small a share, a lamp no higher than the caster, another deck
assert.equal(casts(L, 1, 0, 0, 0, 1.7, FLOOR[0], out), 0);
assert.equal(casts(L, 1, 45, 0, 0, 1.7, FLOOR[0], out), 0); assert.ok(light(L, 0, 45, 0, 0) / (light(L, 0, 45, 0, 0) + FLOOR[0]) < MIN_SHARE);
assert.equal(casts(L, 1, 2, 0, 0, H - .2, FLOOR[0], out), 0);
assert.equal(casts(L, 1, 4, -8, 0, 1.7, FLOOR[0], out), 0);
// two lamps: two shadows, the nearer lamp first, each away from its own lamp, and the shares never add up to all the light
lights.lamps = [lamp(10, 0), lamp(0, 0), lamp(3, 40)];
assert.equal(nearLamps(lights, 3, 0, L), 3); assert.deepEqual([L[0], L[6], L[12]], [0, 10, 3], 'nearest first');
assert.equal(casts(L, 3, 3, 0, 0, 1.7, FLOOR[0], out), PER);
near(out[0], 1); near(out[2], 3); near(out[5], -1); near(out[7], 7); assert.ok(out[3] < out[8] && out[4] > out[9] && out[4] + out[9] < 1);
// a low alley light: as bright at its foot as a mast (ALLEY), and the same walker throws a longer shadow under it
lights.lamps = []; lights.lowLamps = [[alley(0, 0)], []];
assert.equal(nearLamps(lights, 3, 0, L), 1); near(L[1], 5.2); near(L[3], .3 * ALLEY); near(L[5], 5.2 * 3.2);
assert.equal(casts(L, 1, 3, 0, 0, 1.7, FLOOR[0], out), 1); near(out[3], 1.7 * 3 / (5.2 - 1.7));
// the list keeps the nearest NEAR and nothing past REACH
lights.lowLamps = [[], []]; lights.lamps = Array.from({ length: 80 }, (_, i) => lamp(i * 2, 0)).concat(lamp(REACH + 5, 0));
assert.equal(nearLamps(lights, 0, 0, L), NEAR); assert.equal(L[(NEAR - 1) * 6], (NEAR - 1) * 2);
lights.lamps = [lamp(REACH + 5, 0)]; assert.equal(nearLamps(lights, 0, 0, L), 0);
assert.ok(tall({ isBus: true }) > tall({ kind: 'truck', wid: 1.9 }) && tall({ kind: 'truck', wid: 1.9 }) > tall({ kind: 'sedan', wid: 1.8 }));

// The batch: transparent, no depth writes, drawn after the contact shadows, empty until a lamp is lit.
const scene = new T.Scene(), S = lampShade(T, scene), mesh = scene.getObjectByName('lamp-shade'), geo = mesh.geometry;
assert.ok(mesh.renderOrder > 0 && mesh.material.transparent && !mesh.material.depthWrite && mesh.material.depthTest && !mesh.visible);
assert.equal(geo.attributes.position.count, QUADS * 4); assert.equal(QUADS, (WALKERS + CARS) * PER);
// GLSL reserves these names.
assert.doesNotMatch(mesh.material.fragmentShader.replace(/\/\/.*$/gm, ''), /\b(half|input|output|sample|filter|common|active|partition)\b/);
const player = { x: 0, y: 0, z: 0 }, walk = (x, z) => ({ x, y: 0, z, shade: 1 }), game = { heightAt: () => 0 };
lights.lamps = [lamp(0, 0)]; lights.version++; lights.glow = 0;
S.update(lights, player, false, true, game, [walk(4, 0)]);
assert.ok(!mesh.visible, 'no lamp lit');
lights.glow = 1;
S.update(lights, player, false, true, game, [walk(4, 0), { ...walk(5, 1), shade: 0 }, walk(60, 0)]);
assert.ok(mesh.visible); assert.equal(geo.drawRange.count, 6); assert.equal(S.stats.walkers, 1); assert.equal(S.stats.lamps, 1);
const depth = () => geo.attributes.aB.getX(0);
{ // the strip starts at the feet and runs away from the lamp, just above the paving
  const P = geo.attributes.position, A = geo.attributes.aA, x0 = (P.getX(0) + P.getX(1)) / 2, x1 = (P.getX(2) + P.getX(3)) / 2, len = 1.7 * 4 / (H - 1.7);
  near(x0, 3.95); near(x1, 4 + len + .05); near(P.getY(0), .03); near(P.getY(2), .03);
  near(A.getX(0), len); near(A.getY(0), 4); assert.equal(A.getW(0), 0, 'a figure');
  near(depth(), DARK * e4 / (e4 + FLOOR[0]));
}
// dusk: the lamps are dim and the sky still lights the paving, so the same shadow is much shallower
const night = depth();
lights.glow = .6; S.update(lights, player, false, false, game, [walk(4, 0)]);
near(depth(), DARK * e4 / (e4 + FLOOR[1] / .36)); assert.ok(depth() < night * .55); // close to a mast, in its core (street-glow.js POOL)
lights.glow = 1;
// rising ground lifts the far end, and only where the terrain is the ground the walker stands on
S.update(lights, player, false, true, { heightAt: x => (x - 4) * .1 }, [walk(4, 0)]);
assert.ok(geo.attributes.position.getY(2) > geo.attributes.position.getY(0) + .05);
S.update(lights, player, false, true, { heightAt: x => 30 + (x - 4) * .1 }, [walk(4, 0)]);
near(geo.attributes.position.getY(2), geo.attributes.position.getY(0));
// the lamp list is drawn up again when lamps are placed anew or the player has walked on, not every frame
lights.lamps.push(lamp(6, 3)); S.update(lights, player, false, true, game, [walk(4, 0)]); assert.equal(S.stats.lamps, 1, 'same version, same place');
S.update(lights, { x: MOVE + 1, y: 0, z: 0 }, false, true, game, [walk(4, 0)]); assert.equal(S.stats.lamps, 2, 'walked on');
lights.lamps.pop(); lights.version++; S.update(lights, { x: MOVE + 1, y: 0, z: 0 }, false, true, game, [walk(4, 0)]); assert.equal(S.stats.lamps, 1, 'placed anew');
// the player, the ambient walkers (the whole simulation when it is published) and the limit of the batch
S.update(lights, { x: 3, y: 0, z: 0 }, true, true, game); assert.equal(geo.drawRange.count, 6);
const crowd = [{ x: 2, y: 0, z: 2, shade: 1 }, { x: -3, y: 0, z: 1, shade: 0 }];
S.update(lights, player, false, true, game, crowd); assert.equal(S.stats.walkers, 1);
crowd.sim = { N: 3, x: [2, -3, 5], y: [0, 0, 0], z: [2, 1, -1], fade: [1, 1, 0], ch: [1, 1, 1] };
S.update(lights, player, false, true, game, crowd); assert.equal(S.stats.walkers, 2);
{
  // Reuse the complete avoidance list without a second simulation
  // scan. Include the original fade and keep the same vertex data.
  const near = Object.assign([walk(2, 2), walk(-3, 1)], { sim: crowd.sim, reach: 60, x: 0, z: 0 });
  near[1].shade = near.sim.fade[1] = .375;
  const picture = list => {
    S.update(lights, player, false, true, game, list);
    const n = geo.drawRange.count / 6 * 4;
    return Object.values(geo.attributes).map(a => a.array.slice(0, n * a.itemSize));
  };
  const reference = picture(crowd);
  let read = 0;
  near.sim.ch = new Proxy(near.sim.ch, { get(a, k) { read++; return a[k]; } });
  assert.deepEqual(picture(near), reference);
  assert.equal(read, 0);
  near.x = 50;
  near.pop();
  assert.deepEqual(picture(near), reference, 'moved outside the covered square');
  assert.equal(read, 3);
  near.x = near.reach = 0;
  near.sim.slotEnd = 2;
  assert.deepEqual(picture(near), reference, 'a capped list may miss a closer walker');
  assert.equal(read, 5, 'scan only occupied slots in a sparse pool');
}
S.update(lights, player, true, true, game, Array.from({ length: 200 }, (_, i) => walk(2 + (i % 20) * .3, -3 + (i / 20 | 0) * .6)));
assert.ok(S.stats.walkers <= WALKERS * PER && S.stats.quads <= QUADS && geo.drawRange.count === S.stats.quads * 6);

// A car: a box in its own axes that reaches from the body out to the shadow of its roof. Hidden slots cast nothing.
const im = { instanceMatrix: { array: new Float32Array(48) } }, M = new T.Matrix4();
M.makeRotationY(Math.PI / 2).setPosition(5, 0, 0).toArray(im.instanceMatrix.array, 16);
const car = { active: true, im, slot: 1, wid: 1.8, len: 4.4, kind: 'sedan' }, ghost = { active: true, im, slot: 2, wid: 1.8, len: 4.4, kind: 'sedan' };
S.update(lights, player, false, true, { traffic: { agents: [car, ghost], parked: [] } });
assert.equal(S.stats.cars, 1); assert.equal(S.stats.walkers, 0);
{
  const P = geo.attributes.position, A = geo.attributes.aA, B = geo.attributes.aB, s = H / (H - 1.48), e5 = light(L.fill(0) && (nearLamps(lights, 0, 0, L), L), 0, 5, 0, 0);
  near(A.getZ(0), .9); near(A.getW(0), 2.2); near(B.getY(0), s); near(B.getX(0), DARK * e5 / (e5 + FLOOR[0]));
  // the car faces +x after the turn, so the sweep away from the lamp runs along its own forward axis
  near(A.getX(0), 0, 1e-3); near(A.getY(0), 5 * (s - 1), 1e-3);
  let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < 4; i++) { x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); near(P.getY(i), .04); }
  assert.ok(x0 < 5 - 2.2 && x1 > 5 + 5 * (s - 1) + 2.2 * s, `box ${x0} to ${x1}`);
}
S.update(lights, { x: 0, y: 20, z: 0 }, false, true, { traffic: { agents: [car] } }); assert.ok(!mesh.visible, 'a road on another level');

// The realistic people (public/people) are thrown joint by joint. A stand-in for people/levels.js: everybody near in one
// list, each with joint(name, m) that hands the rows of a 3x4 matrix about the group's own origin, while they are posed.
const POSE = { Root: [0, 0, 0], Head: [0, 1.6, 0], Neck: [0, 1.5, 0], Hips: [0, .95, 0], 'UpperArm.L': [.17, 1.42, 0], 'LowerArm.L': [.2, 1.14, 0], 'Wrist.L': [.21, .88, 0],
  'UpperArm.R': [-.17, 1.42, 0], 'LowerArm.R': [-.2, 1.14, 0], 'Wrist.R': [-.21, .88, 0], 'UpperLeg.L': [.09, .92, 0], 'LowerLeg.L': [.09, .5, .3], 'Foot.L': [.09, .08, .3],
  'UpperLeg.R': [-.09, .92, 0], 'LowerLeg.R': [-.09, .5, 0], 'Foot.R': [-.09, .08, 0] };
assert.ok(JOINTS.every(n => POSE[n]) && JOINTS.length === 16 && ROW === 12, 'sixteen joints: eight texels of two points, four of their growth');
assert.ok(LIMBS.length === 13 && LIMBS.every(([a, b, ra, rb]) => a !== b && a < 16 && b < 16 && ra > .03 && ra < .15 && rb > .03 && rb < .15));
const origin = new T.Vector3(16, 0, -32), group = new T.Group(); group.position.copy(origin);
const person = (x, z, more = {}) => ({ visible: true, mesh: {}, own: true, size: 1, position: new T.Vector3(x, 0, z), posedAt: [x, 0, z],
  joint(name, m) { const j = POSE[name], q = this.posedAt; return this.own && j ? m.set(1, 0, 0, q[0] + j[0] - origin.x, 0, 1, 0, q[1] + j[1] - origin.y, 0, 0, 1, q[2] + j[2] - origin.z, 0, 0, 0, 1) : null; }, ...more });
const people = { group, people: new Map() };
{
  const sc = new T.Scene(), B = lampShade(T, sc), mesh = sc.getObjectByName('lamp-shade'), geo = mesh.geometry, A = geo.attributes.aA, Q = geo.attributes.aQ, P = geo.attributes.position;
  const table = mesh.material.uniforms.uJoints.value, rows = table.image.data, at = (row, i) => [rows[row * ROW * 4 + i * 2], rows[row * ROW * 4 + i * 2 + 1], rows[row * ROW * 4 + 32 + i]];
  assert.equal(table.image.width, ROW); assert.equal(table.image.height, QUADS); assert.equal(table.type, T.FloatType); assert.equal(rows.length, QUADS * ROW * 4);
  // every limb of the table is drawn, and the shader reads no more varyings than the least a phone must offer (15)
  const frag = mesh.material.fragmentShader, vert = mesh.material.vertexShader;
  assert.equal(frag.match(/a=max\(a,limb\(/g).length, LIMBS.length); assert.match(vert, /texelFetch\(uJoints,ivec2\(8\+i,row\),0\)/);
  assert.match(frag, /flat varying vec4 vP\[8\];\s*flat varying vec4 vS\[4\];/); assert.equal(vert.match(/varying/g).length, 3, 'A and B, the points, their growth: fourteen vectors');
  lights.lamps = [lamp(0, 0)]; lights.lowLamps = [[], []]; lights.version++; lights.glow = 1;
  const one = person(4, 0); people.people.set('a', one);
  // drawn in a room, nobody is under the street lamps
  B.update(lights, player, false, true, game, null, people); assert.ok(!mesh.visible, 'the crowd is in a room');
  sc.add(group);
  B.update(lights, player, false, true, game, null, people);
  assert.ok(mesh.visible); assert.equal(geo.drawRange.count, 6); assert.deepEqual([B.stats.bodies, B.stats.walkers], [1, 1]);
  assert.equal(A.getW(0), -1, 'a body of joints'); assert.equal(A.getX(0), 0, 'its row of the table'); assert.ok(table.version > 0);
  // The lamp is at the origin, H up, and the person 4 m east: a joint j high lands H / (H - j) times as far from the foot
  // of the lamp as it stands. Along is away from the lamp (here east of the feet), across is to its right (here -z).
  const k = (Math.hypot(0, .42, .3) + .42 + .42 + .42) / (2 * LEG), grow = j => H / (H - j);
  near(A.getZ(0), k, 1e-5); // the size of the body: its thighs and shins against LEG
  { const [across, along, s] = at(0, 0); near(s, grow(1.6), 1e-5); near(along, 4 * s - 4, 1e-4); near(across, 0, 1e-5); }               // the head, straight behind the feet
  { const [across, along, s] = at(0, 1); near(s, grow(1.6 + CROWN * k), 1e-5); near(along, 4 * s - 4, 1e-4); assert.ok(along > at(0, 0)[1]); } // the crown, CROWN up the head's own axis
  { const [across, along, s] = at(0, 4); near(s, grow(1.42), 1e-5); near(across, 0, 1e-5); near(along, (4 + .17) * s - 4, 1e-4); }     // a shoulder, .17 m to the east
  { const [across, along, s] = at(0, 11); near(s, grow(.5), 1e-5); near(across, -.3 * s, 1e-4); near(along, 4.09 * s - 4, 1e-4); }     // the knee that swings forward, to +z
  { const [, along, s] = at(0, 15); near(s, grow(.08), 1e-5); near(along, 3.91 * s - 4, 1e-4); assert.ok(Math.abs(along + .09) < .05, 'a foot lands where it stands'); }
  { const [, along] = at(0, 6), s = grow(.88 - PALM * k * .26 / Math.hypot(.01, .26)); near(at(0, 6)[2], s, 1e-4); assert.ok(along > 0); }  // the middle of the hand, PALM past the wrist
  // the quad holds every thrown joint with room for the width of a limb and its soft edge
  { let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity; for (let i = 0; i < 16; i++) { const [c, a] = at(0, i); a0 = Math.min(a0, a); a1 = Math.max(a1, a); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    assert.ok(Q.getY(0) < a0 - .2 && Q.getY(2) > a1 + .2 && Q.getX(0) < c0 - .2 && Q.getX(1) > c1 + .2);
    near(P.getX(0), 4 + Q.getY(0), 1e-4); near(P.getZ(0), -Q.getX(0), 1e-4); near(P.getY(0), .03); near(P.getX(2), 4 + Q.getY(2), 1e-4); }
  // as deep as the lamp's share of the light at the feet, like any other shadow
  near(geo.attributes.aB.getX(0), DARK * e4 / (e4 + FLOOR[0]));
  // The shadow follows the body where it was posed, not where the simulation has moved it since.
  one.position.set(4.3, 0, 0); B.update(lights, player, false, true, game, null, people); near(at(0, 0)[1], 4 * grow(1.6) - 4, 1e-4);
  one.position.set(4, 0, 0);
  // a child: the same joints closer together, so thinner limbs
  const kid = person(4, 3); const grown = kid.joint; kid.joint = function (name, m) { const r = grown.call(this, name, m); if (r) { r.x = (r.x - (4 - origin.x)) * .6 + 4 - origin.x; r.y *= .6; r.z = (r.z - (3 - origin.z)) * .6 + 3 - origin.z; } return r; };
  people.people.set('kid', kid); B.update(lights, player, false, true, game, null, people);
  assert.equal(B.stats.bodies, 2); near(Math.min(A.getZ(0), A.getZ(4)), .6 * k, 1e-4); people.people.delete('kid');
  // Nobody who is not posed this frame has joints: out of the picture or far away they keep the standing outline.
  one.own = false; B.update(lights, player, false, true, game, null, people);
  assert.deepEqual([B.stats.bodies, B.stats.walkers, A.getW(0)], [0, 1, 0]); near(A.getX(0), 1.7 * 4 / (H - 1.7));
  one.own = true; one.visible = false; B.update(lights, player, false, true, game, null, people); assert.ok(!mesh.visible, 'hidden');
  one.visible = true; one.mesh = null; B.update(lights, player, false, true, game, null, people); assert.ok(!mesh.visible, 'no shape yet');
  one.mesh = {};
  // two lamps, two rows
  lights.lamps = [lamp(0, 0), lamp(10, 0)]; lights.version++;
  B.update(lights, player, false, true, game, null, people); assert.equal(B.stats.bodies, 2); assert.deepEqual([A.getX(0), A.getX(4)], [0, 1]);
  assert.ok(at(0, 0)[1] > 0 && at(1, 0)[1] > 0 && Math.abs(at(0, 2)[2] - at(1, 2)[2]) < 1e-5, 'away from either lamp, grown alike');
  lights.lamps = [lamp(0, 0)]; lights.version++;
  // A walker of the crowd who is one of the people stands exactly where the simulation put them and is drawn once.
  // The others (out of the picture) keep the standing outline.
  const far = [{}]; far.sim = { N: 3, x: Float32Array.of(4, 2, 5), y: new Float32Array(3), z: Float32Array.of(0, 2, -1), fade: Float32Array.of(1, 1, 0), ch: [1, 1, 1] };
  B.update(lights, player, false, true, game, far, people); assert.deepEqual([B.stats.bodies, B.stats.walkers], [1, 2]);
  Object.assign(far, { x: 0, z: 0, reach: 60 });
  far.splice(0, 1, walk(4, 0), walk(2, 2));
  B.update(lights, player, false, true, game, far, people);
  assert.deepEqual([B.stats.bodies, B.stats.walkers], [1, 2], 'one shadow per person when reusing the square');
  sc.remove(group); B.update(lights, player, false, true, game, far, people); assert.ok(!mesh.visible, 'in a room the street crowd is not drawn either'); sc.add(group);
  // The player's own body is a skinned figure under the group 'player' with the same joints, their names without the dot.
  const host = new T.Group(), figure = new T.Group(), bones = Object.entries(POSE).map(([name, at]) => { const b = new T.Bone(); b.name = name.replace('.', ''); b.position.set(...at); return b; });
  host.name = 'player'; figure.userData.look = {}; const skin = new T.SkinnedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial()); skin.add(...bones); skin.bind(new T.Skeleton(bones)); figure.add(skin); host.add(figure); sc.add(host);
  host.position.set(3, 0, 0); sc.updateMatrixWorld(true);
  people.people.clear(); const me = { x: 3, y: 0, z: 0 };
  B.update(lights, me, true, true, game, null, people);
  assert.deepEqual([B.stats.bodies, A.getW(0)], [1, -1], 'the player as joints'); near(at(0, 0)[1], 3 * grow(1.6) - 3, 1e-4);
  // the joints are those of the last picture: taken about the figure and set down where the player is now
  me.x = 3.5; B.update(lights, me, true, true, game, null, people); near(at(0, 0)[1], 3.5 * (H / (H - 1.6)) - 3.5, 1e-4); me.x = 3;
  // without the body (in a car it is hidden) the player keeps the standing outline
  host.visible = false; B.update(lights, me, true, true, game, null, people); assert.deepEqual([B.stats.bodies, A.getW(0)], [0, 0]);
  // twenty posed people fill the batch with bodies and never overrun it
  for (let i = 0; i < 40; i++) people.people.set(i, person(2 + (i % 8) * .5, -2 + (i >> 3) * .8));
  B.update(lights, me, false, true, game, null, people); assert.ok(B.stats.bodies === WALKERS && B.stats.quads <= QUADS, `${B.stats.bodies} bodies`);
  B.dispose(); assert.ok(!sc.getObjectByName('lamp-shade'));
}
S.dispose(); assert.equal(scene.children.length, 0);

// Wiring: the contact shadows fetch this batch on the first lit night and hide and dispose it with their own.
const src = read('../public/npc/foot-shade.js');
assert.match(src, /sun\.castShadow && game\?\.streetlights;/); assert.match(src, /lights\?\.glow > \.01/); assert.match(src, /import\('\.\/lamp-shade\.js'\)/);
assert.match(read('../public/npc/npc.js'), /ambGh\.length = 0; ambGh\.sim = S;/);
// The people bring their own contact shade. The lamps still need them.
assert.match(src, /lamp\?\.update\(lights,player,who\?\.onFoot,night,game,who\?\.crowd,who\?\.people\);/);
assert.match(read('../public/npc/npc.js'), /lampWho = \{ people: null, crowd: ambGh, onFoot: false \}/);
assert.match(read('../public/npc/npc.js'), /lampWho\.people = nearAv\?\.levels;/);
// what the batch reads of the people is what they offer: the list, the group they are drawn in, the joints of whoever is posed
{ const lv = read('../public/people/levels.js'), ps = read('../public/people/pose.js');
  assert.match(lv, /people: all,/); assert.match(lv, /joint\(name, m\) \{ return this\.row >= 0 && this\.body\.joint\(name, m\); \}/); assert.match(lv, /p\.wasOwn = p\.own; p\.own = own;/);
  assert.match(ps, /joint\(name, m\) \{ const i = names\.indexOf\(name\) \* 12; return i < 0 \? null : m\.set\(W\[i\], W\[i \+ 1\], W\[i \+ 2\], W\[i \+ 3\],/);
  assert.match(read('../public/people/walkers.js'), /if \(w\.body\) \{ const b = w\.body; b\.position\.set\(x, y, z\);/); assert.match(read('../public/people/player.js'), /next\.obj\.userData\.look = next\.look;/); }
{
  const sc = new T.Scene(), sun = new T.DirectionalLight(); sc.add(sun); sun.position.set(10, 15, 0);
  const shade = footShade(T, sc), who = { people: null, crowd: [walk(4, 0)], onFoot: true }, g = { streetlights: lights, heightAt: () => 0 }, me = { x: 2, y: 0, z: 1 };
  shade.update(me, false, undefined, who); assert.ok(!sc.getObjectByName('lamp-shade'), 'no lamp layer, no batch');
  shade.update(me, true, g, who);
  await new Promise(r => setTimeout(r, 60));
  assert.ok(!sc.getObjectByName('lamp-shade'), 'low quality, without shadow maps, goes without');
  sun.castShadow = true;
  shade.update(me, true, g, who);
  await new Promise(r => setTimeout(r, 60));
  shade.update(me, true, g, who);
  const m = sc.getObjectByName('lamp-shade');
  assert.ok(m?.visible && m.geometry.drawRange.count === 12, 'walker and player');
  lights.glow = 0; shade.update(me, true, g, who); assert.ok(!m.visible, 'lamps off');
  lights.glow = 1; shade.update(me, true, g, who); assert.ok(m.visible);
  shade.hide(); assert.ok(!m.visible && !sc.getObjectByName('vehicle-contact').visible);
  shade.dispose(); assert.ok(!sc.getObjectByName('lamp-shade') && !sc.getObjectByName('vehicle-contact'));
}
console.log('lamp-shade ok');
