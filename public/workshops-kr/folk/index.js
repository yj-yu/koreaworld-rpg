// The people at work, in one mesh: every corner knows whose it is and is bent by the vertex shader of public/countryside/people/motion.js. Unlike the crowd of the fields,
// which shares one texture of shapes, these few carry tools of their own, so their shapes are simply laid one after the other when somebody comes or goes.
// One draw call of at most MOST x 400 triangles near a craft place at work, nothing elsewhere. A frame blends the key poses of those in sight into one small array.
import { hash } from '../../nature/kit.js';
import { CHANNELS, KEYS } from '../../countryside/people/body.js';
import { outfitNumbers, outfitOf, TONES } from '../../countryside/people/dress.js';
import { shapeOf } from '../../countryside/people/figures.js';
import { GIVEN, MOTION } from '../../countryside/people/motion.js';
import { between } from '../../countryside/between.js';
import { ROLES, STRUCK, TASKS, posesOf } from './cast.js';
import { crewOf } from './crew.js';

const { floor, hypot } = Math;
export const MOST = 8;
const SEEN = 110;
const FINE = 40; // from here on the simple shape
const SLICE = 1.5; // ms
const WHO = GIVEN.length / 4;
const EACH = CHANNELS.length; // numbers of a pose
const POSE = EACH / 4;

const lanes = (names, from) => names.map((n, i) => `${n} = ${from}[who * ${names.length / 4} + ${i >> 2}].${'xyzw'[i & 3]};`).join(' ');
const HEAD = `
uniform vec4 uCrWho[${MOST * WHO}]; uniform vec4 uCrPose[${MOST * POSE}]; uniform float uCrNow; uniform vec2 uCrMan;
attribute vec2 aCr; varying vec3 vCrCoat; varying vec3 vCrLit;
${[...GIVEN, ...CHANNELS].map(n => `float ${n};`).join(' ')}
${MOTION}
void worker() {
  int who = int(aCr.y + .5);
  ${lanes(GIVEN, 'uCrWho')}
  ${lanes(CHANNELS, 'uCrPose')}
  pnPx = position.x; pnPy = position.y; pnPz = position.z; pnNx = normal.x; pnNy = normal.y; pnNz = normal.z;
  pnPose(aCr.x, uCrNow, uCrMan.x, uCrMan.y);
}
`;

function material(THREE, U) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCrCoat;\n' + HEAD)
      .replace('#include <beginnormal_vertex>', 'worker();\nvec3 objectNormal = vec3(pnNx, pnNy, pnNz);\nvCrLit = normalMatrix * objectNormal; vCrCoat = aCrCoat;')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(pnPx, pnPy, pnPz);');
    s.fragmentShader = 'uniform vec3 uCrFill; varying vec3 vCrCoat; varying vec3 vCrLit;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vCrCoat;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;\nvec3 normal = normalize(vCrLit);\nvec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uCrFill;');
  };
  m.customProgramCacheKey = () => 'craft-people-1';
  return m;
}

/** Everybody at work round (x, z), the nearest first: { ...of crew.js, x, y, z, yaw, seed, size, dress, d } */
export function gather(pieces, t, x, z, ground, most = MOST) {
  const out = [];
  for (const p of pieces) {
    if (hypot(p.x - x, p.z - z) > SEEN) continue;
    crewOf(p, t).forEach((c, i) => {
      const [wx, wz] = p.spot.point(c.u, c.v);
      const seed = p.seed + i * 7;
      const { size: [small, tall], wardrobe } = ROLES[c.role];
      out.push({
        ...c, x: wx, z: wz, y: c.floor === undefined ? ground(wx, wz) : p.spot.y + c.floor, yaw: p.spot.yaw + c.yaw, d: hypot(wx - x, wz - z),
        phase: c.phase ?? hash(seed, 1, 701), size: small + (tall - small) * hash(seed, 2, 701), dress: outfitOf(wardrobe, hash(seed + t.day, 3, 701)), key: `${p.x},${p.z},${i},${c.role}`,
      });
    });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, most);
}

export function createFolk(THREE, scene, env) {
  const stats = { people: 0, triangles: 0 };
  const U = {
    uCrWho: { value: new Float32Array(MOST * WHO * 4) }, uCrPose: { value: new Float32Array(MOST * POSE * 4) },
    uCrNow: { value: 0 }, uCrMan: { value: new THREE.Vector2(1e6, 1e6) }, uCrFill: { value: new THREE.Color(0) },
  };
  let mesh = null;
  let here = []; // [{ poses: the key poses one after the other, cycle, phase, ... }]
  let sign = '';
  let work = null;
  let tones = null;
  const rest = between(slice);
  const seconds = () => performance.now() / 1000 % 7200;

  function pose() {
    const now = seconds();
    U.uCrNow.value = now;
    const man = globalThis.__game?.st?.pos;
    if (man && mesh) U.uCrMan.value.set(man.x - mesh.position.x, man.z - mesh.position.z);
    const to = U.uCrPose.value;
    for (let i = 0; i < here.length; i++) {
      const { poses, cycle, phase } = here[i];
      const at = (now / cycle + phase) % 1 * KEYS;
      const k = floor(at);
      const q = at - k;
      const share = q * q * (3 - 2 * q);
      const [a, b] = [k * EACH, (k + 1) % KEYS * EACH];
      for (let c = 0; c < EACH; c++) to[i * EACH + c] = poses[a + c] * (1 - share) + poses[b + c] * share;
    }
  }

  function* assemble(list, low) {
    tones ||= outfitNumbers();
    const made = [];
    for (const a of list) {
      const { task, figure } = ROLES[a.role];
      const poses = yield* posesOf(task);
      made.push({ a, poses, corners: shapeOf(figure, !low && a.d < FINE) });
      yield;
    }
    const n = made.reduce((sum, m) => sum + m.corners.length, 0);
    const at = { position: new Float32Array(n * 3), normal: new Int8Array(n * 4), aCrCoat: new Uint8Array(n * 4), aCr: new Float32Array(n * 2) };
    const [ox, oy, oz] = [Math.round(list[0].x), list[0].y, Math.round(list[0].z)];
    let o = 0;
    made.forEach(({ a, corners }, who) => {
      const { colours = {} } = ROLES[a.role];
      const own = a.colour ? { ...colours, 8: a.colour } : colours; // 8: LOAD, what is carried
      for (const c of corners) {
        at.position.set(c.p, o * 3);
        for (let k = 0; k < 3; k++) {
          at.normal[o * 4 + k] = Math.round(c.n[k] * 127);
          at.aCrCoat[o * 4 + k] = 255 * (own[c.colour] ? own[c.colour][k] ** 2.2 : tones[(a.dress * TONES + c.colour) * 4 + k]);
        }
        at.aCr.set([c.part, who], o++ * 2);
      }
      const given = { aX: a.x - ox, aY: a.y - oy, aZ: a.z - oz, aSeed: .1 + .1 * who, aSpeed: 1, aYaw: a.yaw, aSize: a.size, aCycle: 1, aStride: 1 };
      U.uCrWho.value.set(GIVEN.map(name => given[name] || 0), who * GIVEN.length);
    });
    drop();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at.position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(at.normal, 4, true));
    g.setAttribute('aCrCoat', new THREE.BufferAttribute(at.aCrCoat, 4, true));
    g.setAttribute('aCr', new THREE.BufferAttribute(at.aCr, 2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.max(...list.map(a => hypot(a.x - ox, a.z - oz))) + 4);
    mesh = new THREE.Mesh(g, material(THREE, U));
    mesh.name = 'craft-people';
    mesh.position.set(ox, oy, oz);
    mesh.updateMatrixWorld();
    mesh.onBeforeRender = pose;
    here = made.map(({ a, poses }) => ({ ...a, poses: Float32Array.from(poses.flatMap(p => CHANNELS.map(c => p[c]))), cycle: TASKS[ROLES[a.role].task].cycle }));
    pose();
    scene.add(mesh);
    Object.assign(stats, { people: here.length, triangles: n / 3 });
  }

  function slice() {
    const from = performance.now();
    while (work && performance.now() - from < SLICE) if (work.next().done) work = null;
    return !!work;
  }

  function drop() {
    if (mesh) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    mesh = null;
    here = [];
    Object.assign(stats, { people: 0, triangles: 0 });
  }

  return {
    stats,
    get here() { return here; },
    /** pieces near the player that stand, with their states; twice a second. fill: light of the ground at night. at once: for tests and pictures */
    show(pieces, t, x, z, { low = false, fill = null, once = false } = {}) {
      if (fill) U.uCrFill.value.copy(fill);
      const list = gather(pieces, t, x, z, env.H, low ? MOST / 2 : MOST);
      const now = list.map(a => a.key + a.y.toFixed(2) + (a.d < FINE ? '+' : '')).sort().join() + low;
      if (now === sign) return;
      sign = now;
      work = null;
      if (!list.length) { drop(); return; }
      work = assemble(list, low);
      if (once) while (work) slice();
      else rest.go();
    },
    /** Blows that fall between two moments in seconds: [{ role, x, z, after: seconds from now }] */
    blows(from, to, now) {
      const out = [];
      for (const { role, x, z, cycle, phase } of here) {
        if (!(role in STRUCK)) continue;
        // the loop is at STRUCK when its tool lands
        for (let n = Math.ceil(from / cycle + phase - STRUCK[role]); ; n++) {
          const at = (n - phase + STRUCK[role]) * cycle;
          if (at >= to) break;
          out.push({ role, x, z, after: at - now });
        }
      }
      return out;
    },
    seconds,
    dispose() { rest.stop(); work = null; sign = ''; drop(); },
  };
}
