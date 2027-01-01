// The waterfalls of the mainland and Ulleungdo round the player: rock, water, ice and climbers, two draws at a fall and one fall at a time. falls-list.js says which there are,
// falls-site.js sets it on the terrain, falls-flow.js how much water and ice there is. The script looks twice a second and has no loop. Loaded near a
// fall, let go on leaving (near.js).
import { CLIMBS, flow, frozen } from './falls-flow.js';
import { HEAD as ROCK_HEAD, PLACE as ROCK_PLACE, ROCK, STONE, climbers, ropes } from './falls-climbers.js';
import { FALLS } from './falls-list.js';
import { crag } from './falls-rock.js';
import { build, stand } from './falls-site.js';
import { HEAD, PAINT_HEAD, PLACE, sheet } from './falls-water.js';
import { moment } from './tidal-flats.js';

export const SEEN = 1500;

export function createMainlandFalls(env, scene) {
  const { THREE } = env;
  const stats = { id: '', height: 0, frozen: 0, flow: 0, ropes: 0, triangles: 0 };
  const U = {
    uFwIce: { value: 0 }, uFwFlow: { value: 0 }, uFwTime: { value: 0 }, uFwWide: { value: 3 }, uFwFill: { value: new THREE.Color(0) },
    uFrRopes: { value: 0 }, uFrTime: { value: 0 },
  };
  const places = FALLS.map(f => {
    const [x, z] = env.xz(...f.lip);
    return { fall: f, x, z };
  });
  let here = null; // { fall, meshes, solids, sound, site }
  let frost = { key: '', share: 0 };

  function geometry(lists) {
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of lists) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    return g;
  }
  function stone(r, p) {
    const n = r.P.length / 3;
    const K = Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : ROCK));
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = ROCK_HEAD + s.vertexShader.replace('#include <begin_vertex>', ROCK_PLACE);
      s.fragmentShader = s.fragmentShader
        .replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + STONE)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vFrC * frStone();')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFwFill;');
    };
    m.customProgramCacheKey = () => 'falls-rock-2';
    return new THREE.Mesh(geometry([['position', r.P.concat(p.P), 3], ['aFrC', r.C.concat(p.C), 3], ['aFr', K.concat(p.K), 4]]), m);
  }
  function water(w) {
    const g = geometry([['position', w.P, 3], ['aFwN', w.N, 3], ['aFw', w.F, 4]]);
    g.setIndex(w.I);
    const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', PLACE);
      s.fragmentShader = PAINT_HEAD + 'uniform float uFwWide;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor = fwPaint(uFwWide); if (diffuseColor.a < .02) discard;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz + vec3(0., 0., .7));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFwFill;');
    };
    m.customProgramCacheKey = () => 'falls-water-1';
    return new THREE.Mesh(g, m);
  }

  /** Walls that stop a walker: strips of the crag across the stream */
  function solids(w, made) {
    const out = [];
    const step = made.half / 5;
    for (let c = -made.half * .9; c < made.half * .9; c += step) {
      const s = Math.min(w.reach(c), w.reach(c + step));
      if (s < 2) continue;
      const pts = [w.place(0, c), w.place(s, c), w.place(s, c + step), w.place(0, c + step)];
      const [xs, zs] = [pts.map(p => p[0]), pts.map(p => p[1])];
      out.push({ pts: new Float32Array(pts.flat()), x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), top: w.top(c) });
    }
    return out;
  }

  function show({ fall }) {
    const site = stand(env.H, env.xz, fall);
    if (!(site.top - site.foot > fall.h * .15)) return null; // the ground is not there yet
    const made = build(site, fall.h);
    const [ox, oz] = site.lip.map(Math.round);
    const r = crag(site, made, fall, env.H, ox, oz);
    const people = fall.climb ? climbers(r.wall, made, fall, env.H, ox, oz) : { P: [], C: [], K: [] };
    const sheets = sheet(r.wall, made, fall, env.H, ox, oz);
    const meshes = [stone(r, people), water(sheets)];
    const reach = Math.max(made.height, made.half) + site.run;
    meshes.forEach((m, k) => {
      m.name = k ? 'falls-water' : 'falls-rock';
      m.castShadow = m.receiveShadow = false;
      m.position.set(ox, 0, oz);
      m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (site.top + site.foot) / 2, 0), reach);
      m.updateMatrixWorld();
      scene.add(m);
    });
    meshes[1].renderOrder = 2;
    meshes[1].onBeforeRender = () => { U.uFwTime.value = U.uFrTime.value = performance.now() / 1000 % 3600; };
    U.uFwWide.value = fall.w;
    const [fx, fz] = r.wall.place(r.wall.reach(0) + 3, 0);
    const spot = { kind: 'fall', x: fx - ox, y: site.foot + 1, z: fz - oz, r: fall.w, flow: 1 };
    const sound = { mesh: meshes[1], spots: [spot] }; // heard through public/sfx/street.js like the fountains
    (globalThis.__koopJets ||= new Set()).add(sound);
    const walls = solids(r.wall, made);
    globalThis.__game.streamer?.collider?.extra?.push(...walls);
    Object.assign(stats, { id: fall.id, height: Math.round(made.height), triangles: r.P.length / 9 + people.P.length / 9 + sheets.I.length / 3 });
    return { fall, meshes, walls, sound, spot, site };
  }
  function drop() {
    if (!here) return;
    for (const m of here.meshes) {
      m.removeFromParent();
      m.geometry.dispose();
      m.material.dispose();
    }
    globalThis.__koopJets?.delete(here.sound);
    const extra = globalThis.__game?.streamer?.collider?.extra;
    if (extra) {
      const mine = new Set(here.walls);
      let n = 0;
      for (const e of extra) if (!mine.has(e)) extra[n++] = e;
      extra.length = n;
    }
    here = null;
    stats.id = '';
  }

  /** Whether finer ground has come in since the rock was built on it */
  const moved = ({ lip: [x, z], dir: [c, s], run, top, foot }) => Math.abs(env.H(x, z) - top) > 1.2 || Math.abs(env.H(x + c * run, z + s * run) - foot) > 1.2;

  /** Water and ice of today */
  function weather(fall, site) {
    const game = globalThis.__game;
    const now = new Date(moment(game) + 324e5);
    const day = Math.floor((now - Date.UTC(now.getUTCFullYear(), 0, 1)) / 864e5);
    const key = fall.id + day;
    if (frost.key !== key) frost = { key, share: frozen(...fall.at, site.top, day, fall.steady) };
    const sky = game.weather;
    U.uFwIce.value = frost.share;
    U.uFwFlow.value = flow(fall.steady, day, Math.min(1, sky?.rain || 0));
    here.spot.flow = 40 * U.uFwFlow.value * (1 - frost.share) + .1;
    U.uFrRopes.value = fall.climb && !/storm|rain/.test(sky?.mode || '') ? ropes(frost.share, game.hour ?? 12, now.getUTCDay(), CLIMBS) : 0;
    Object.assign(stats, { frozen: +frost.share.toFixed(2), flow: +U.uFwFlow.value.toFixed(2), ropes: U.uFrRopes.value });
  }

  return {
    stats,
    tick(px, pz, light) {
      if (light) U.uFwFill.value.copy(light);
      let best = null;
      for (const p of places) {
        const d = Math.hypot(p.x - px, p.z - pz);
        const nearer = d - p.fall.h * 2; // a tall one counts from further away
        if (d < SEEN && !(best && best.nearer < nearer)) best = { nearer, p };
      }
      if (here && (here.fall !== best?.p.fall || moved(here.site))) drop();
      if (!best) return;
      here ||= show(best.p);
      if (here) weather(here.fall, here.site);
    },
    dispose: drop,
  };
}
