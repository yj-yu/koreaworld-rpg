// Smelt fishing on the ice round the player: ice-fishing-plan.js says who sits where and when, ice-fishing-shapes.js has the shapes. Two instanced meshes, two draws, tents
// and holes in one and people in the other. The shader moves the people. The script looks twice a second and has no loop. Loaded once there is ice
// that carries (near.js).
import { FIRST, LAST, SPOTS, candidates, partyAt, present, sits } from './ice-fishing-plan.js';
import { HEAD, folk, gear, place } from './ice-fishing-shapes.js';
import { fieldHour, moment } from './tidal-flats.js';

const { hypot, round, cos, sin } = Math;
export const THINGS = 80;
export const PEOPLE = 44;
export const SEEN = 340;
const POP = 130; // metres: nearer than this nobody comes or goes before the eyes of the player
const WATER = 3;
// tents in the colours of the shops, coats of the winter, linear light
const TENTS = [[.33, .025, .02], [.02, .09, .27], [.42, .15, .015], [.04, .14, .07], [.30, .31, .30], [.14, .03, .12]];
const COATS = [[.03, .035, .05], [.30, .03, .03], [.03, .10, .24], [.04, .045, .045], [.34, .22, .04], [.10, .11, .09], [.42, .43, .42], [.22, .05, .14]];

/** Parties to show. all: those of the plan nearest first, shown: Map of those that are there. What does not fit in is left out from the rim */
export function choose(all, shown, px, pz, hour, fresh) {
  const out = new Map();
  let things = 0;
  let people = 0;
  const add = p => {
    if (out.has(p.key) || things + p.things.length > THINGS || people + p.people.length > PEOPLE) return;
    things += p.things.length;
    people += p.people.length;
    out.set(p.key, p);
  };
  const near = p => hypot(p.x - px, p.z - pz) < POP;
  for (const p of shown.values()) if (near(p)) add(p);
  for (const p of all) {
    if (present(p, hour) && (fresh || shown.has(p.key) || !near(p))) add(p);
    if (things === THINGS || people === PEOPLE) break;
  }
  return out;
}

export function createIceFishing(env, scene, ice) {
  const { THREE } = env;
  const stats = { parties: 0, people: 0, tents: 0 };
  const U = { uIfTime: { value: 0 }, uIfFill: { value: new THREE.Color(0) } };
  const spots = SPOTS.map(s => {
    const [x, z] = env.xz(...s.at);
    return { ...s, x, z };
  });
  const wet = (x, z) => env.cover(x, z) === WATER;
  const canSit = (x, z) => sits(x, z, ice.at, wet);
  let meshes = null;
  let shown = new Map();
  let last = null; // { x, z, day }
  let drawn = '';

  function build(shape, most, people, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(shape.P, 3));
    g.setAttribute('aIfCol', new THREE.Float32BufferAttribute(shape.C, 3));
    g.setAttribute('aIf', new THREE.Float32BufferAttribute(shape.K, 4));
    g.setAttribute('aIfOwn', new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4));
    g.setAttribute('aIfCoat', new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3));
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', place(people));
      s.fragmentShader = 'varying vec3 vIfCol; uniform vec3 uIfFill;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vIfCol;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uIfFill;');
    };
    m.customProgramCacheKey = () => 'ice-fishing-1' + (people ? 'p' : 'g');
    const mesh = new THREE.InstancedMesh(g, m, most);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SEEN + 40);
    if (people) mesh.onBeforeRender = () => { U.uIfTime.value = performance.now() / 1000 % 3600; };
    return mesh;
  }
  function put(mesh, list, ox, oz, coats) {
    const own = mesh.geometry.attributes.aIfOwn;
    const coat = mesh.geometry.attributes.aIfCoat;
    list.forEach((e, n) => {
      const [c, s] = [cos(e.yaw), sin(e.yaw)];
      mesh.instanceMatrix.array.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, e.x - ox, e.y, e.z - oz, 1], n * 16);
      own.array.set([e.what ?? e.who, e.seed, e.r || 0, 0], n * 4);
      coat.array.set(coats[Math.floor(e.seed * 997) % coats.length], n * 3);
    });
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = own.needsUpdate = coat.needsUpdate = true;
    mesh.position.set(ox, 0, oz);
    mesh.updateMatrixWorld();
    if (list.length && !mesh.parent) scene.add(mesh);
    if (!list.length) mesh.removeFromParent();
  }
  function draw(px, pz) {
    const all = [...shown.values()];
    stats.parties = all.length;
    stats.people = all.reduce((n, p) => n + p.people.length, 0);
    stats.tents = all.reduce((n, p) => n + p.things.filter(t => t.what === 0).length, 0);
    const sign = [...shown.keys()].join();
    if (sign === drawn) return;
    drawn = sign;
    if (!all.length && !meshes) return;
    meshes ||= [build(gear(), THINGS, false, 'ice-tents'), build(folk(), PEOPLE, true, 'ice-anglers')];
    const lift = (list, y) => list.map(e => ({ ...e, y }));
    const [ox, oz] = [round(px), round(pz)];
    put(meshes[0], all.flatMap(p => lift(p.things, p.y)), ox, oz, TENTS);
    put(meshes[1], all.flatMap(p => lift(p.people, p.y)), ox, oz, COATS);
  }

  // Retain only displayed parties. The same cell can become unsuitable
  // when new terrain or a revised ice map arrives during the visit.
  function* plan(px, pz, day) {
    for (const [i, j, share] of candidates(spots, px, pz, SEEN, day)) {
      const old = shown.get(i + ',' + j);
      if (old) {
        yield old;
        continue;
      }
      const p = partyAt(i, j, day, share, canSit);
      if (!p) continue;
      p.y = env.H(p.x, p.z) + .01;
      if (Number.isFinite(p.y)) yield p;
    }
  }

  return {
    stats,
    tick(px, pz, light) {
      const game = globalThis.__game;
      if (light) U.uIfFill.value.copy(light);
      const hour = fieldHour(game) ?? 12;
      // No party can be present outside the envelope of hoursOf. Weather
      // and ice also override the usual no-popping rule beside the player.
      if (hour < FIRST || hour >= LAST || /storm|rain/.test(game.weather?.mode || '')) {
        if (shown.size) {
          shown.clear();
          draw(px, pz);
        }
        return;
      }
      const day = Math.floor((moment(game) + 324e5) / 864e5);
      const fresh = !last || hypot(px - last.x, pz - last.z) > 200 || day !== last.day;
      if (fresh) {
        shown.clear();
        drawn = null; // different days can populate the same cells
      } else {
        for (const [key, p] of shown) {
          if (!canSit(p.x, p.z)) { shown.delete(key); continue; }
          const y = env.H(p.x, p.z) + .01;
          if (!Number.isFinite(y)) shown.delete(key);
          else if (p.y !== y) { p.y = y; drawn = null; }
        }
      }
      last = { x: px, z: pz, day };
      shown = choose(plan(px, pz, day), shown, px, pz, hour, fresh || !shown.size);
      draw(px, pz);
    },
    dispose() {
      shown.clear();
      for (const mesh of meshes || []) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose();
      }
      meshes = null;
    },
  };
}
