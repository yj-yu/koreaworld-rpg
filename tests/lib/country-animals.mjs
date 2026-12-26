// For tests/countryside-animals.mjs: the pose of an animal by the shader's own formulas, turned into JavaScript, the size of a shape, and the mesh of farmland.js
// with the cattle sheds of one block.
import * as THREE from 'three';
import * as SHIPPED from '../../src/three-ns.js';
import { landAt } from '../../scripts/bake-salt-pans.mjs';
import { CELL, SHED, layBlock } from '../../public/nature/farmland-plan.js';
import { createCountryAnimals } from '../../public/countryside/animals/index.js';
import { GIVEN, KNOWN, MOTION } from '../../public/countryside/animals/motion.js';
import { NUMBERS, kindNumbers } from '../../public/countryside/animals/shapes.js';
import { KINDS, kindIndex } from '../../public/countryside/animals/species.js';
import { testEnv } from './countryside.mjs';

const js = MOTION.replace(/^(float \w+; ?)+$/m, l => 'let ' + l.replaceAll('float ', '').replace(/;\s*(?=\w)/g, ', '))
  .replace(/(?:float|void) (\w+)\(([^)]*)\) \{/g, (_, name, args) => `function ${name}(${args.replaceAll('float ', '')}) {`).replaceAll('float ', 'let ');
const compile = new Function(...GIVEN, ...KNOWN, `const { sin, cos, max, min, floor, abs, sqrt } = Math; const atan = Math.atan2; const clamp = (v, a, b) => min(b, max(a, v));
const mod = (a, b) => a - b * floor(a / b); const fract = a => a - floor(a);
${js}
return (c, now, mx, mz) => { [anPx, anPy, anPz] = c.p; [anNx, anNy, anNz] = c.n; anPose(c.part, now, mx, mz); return { p: [anPx, anPy, anPz], n: [anNx, anNy, anNz], go: anGo, x: aX + anX, z: aZ + anZ }; };`);
const numbers = kindNumbers();
export const FARAWAY = [1e5, 1e5];
/** An animal as the table has it, and its pose at a time */
export function posed(kind, over = {}) {
  const a = { aX: 0, aY: 0, aZ: 0, aSeed: .31, aSlopeX: 0, aSlopeZ: 0, aRoam: 0, aFree: 1, aTau: 0, aSince: -100, aRun: 1, aSize: 1, aLie0: 0, aLie1: 0, aDown0: 0, aDown1: 0, aYaw: 0, ...over };
  const k = kindIndex(kind) * NUMBERS * 4;
  return compile(...GIVEN.map(n => a[n]), ...numbers.slice(k, k + NUMBERS * 4));
}

/** Extent of a shape along x, y and z: [[from, to], ...] */
export const box = (kind, detail) => {
  const P = KINDS[kind][detail]().map(c => c.p);
  return [0, 1, 2].map(i => [Math.min(...P.map(p => p[i])), Math.max(...P.map(p => p[i]))]);
};

const region = { name: '안성시', lit: 0, straw: 0 };
/** The mesh of farmland.js with the sheds of one block */
export function farmMesh(i, j, angle) {
  const pieces = layBlock(i, j, 'cattle', region, angle, 20);
  const g = new THREE.BufferGeometry();
  g.setAttribute('aFrm', new THREE.InstancedBufferAttribute(new Float32Array(pieces.flatMap(p => [p.l, p.w, p.h, p.kind])), 4));
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), pieces.length);
  mesh.name = 'farmland';
  const [ox, oz] = [Math.round((i + .5) * CELL) + 40, Math.round((j + .5) * CELL)];
  mesh.position.set(ox, 0, oz);
  pieces.forEach((p, k) => mesh.setMatrixAt(k, new THREE.Matrix4().makeRotationY(p.yaw).setPosition(p.x - ox, 20, p.z - oz)));
  return { mesh, sheds: pieces.filter(p => p.kind === SHED) };
}

let now = 1e6;
let date = 0;
Object.defineProperty(globalThis.performance, 'now', { value: () => { now += .002; return now; }, configurable: true });
Date.now = () => date;
globalThis.document = { baseURI: 'http://localhost/' };
/** Lets time go by */
export const pass = ms => { now += ms; };

/** A game with nothing in it but the animals, at noon of a date and an hour of the game's clock */
export async function world(when, hour, { low = false, over = {}, mesh = null } = {}) {
  date = Date.parse(when + 'T12:00:00+09:00');
  const extra = [];
  const scene = new THREE.Scene();
  globalThis.__game = { hour, scene, st: { pos: { x: 0, y: 0, z: 0 } }, streamer: { collider: { extra } } };
  if (mesh) scene.add(mesh);
  const own = Object.create(await testEnv({ THREE: SHIPPED, low, cover: (x, z) => { const c = landAt(x, z)?.cover; return c === 13 ? 3 : c; }, ...over }));
  const animals = createCountryAnimals(own, scene);
  animals.tick(0, 0);
  await new Promise(r => setTimeout(r, 5));
  const run = (x, z, seconds) => {
    globalThis.__game.st.pos = { x, y: 0, z };
    for (let i = 0; i < seconds * 2; i++) { pass(500); animals.tick(x, z, 0); }
    return animals.stats;
  };
  return { animals, scene, extra, run, mesh: () => scene.getObjectByName('country-animals') };
}
