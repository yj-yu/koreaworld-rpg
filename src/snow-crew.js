import { snowBanks } from './snow-banks.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Local visual estimates. Fit a ten metre pass to the actual pavement, away from crossings.
const length = 10;
function lampInWay(lamps, { x, z, u, v }) {
  return lamps?.some(l => {
    const dx = l.x - x, dz = l.z - z;
    return Math.abs(dx * u + dz * v) < 5.6 && Math.abs(dx * v - dz * u) < .75;
  });
}
function crossesEntrance(streamer, mouths, { x, z, u, v }) {
  if (!mouths) return false;
  for (let j = -5; j <= 5; j++)
    if (streamer.blocksEntrance(x + j * u, z + j * v, mouths)) return true;
  return false;
}
function findPasses(streamer, p, paths, lamps, mouths) {
  const c = streamer.collider;
  const nearby = [];
  for (const s of streamer.roadSegsAround(p.x, p.z, 54, 6)) {
    const l = Math.hypot(s.bx - s.ax, s.bz - s.az);
    if (l < length + 2) continue;
    const u = (s.bx - s.ax) / l, v = (s.bz - s.az) / l;
    const mid = T.MathUtils.clamp((p.x - s.ax) * u + (p.z - s.az) * v, 6, l - 6);
    for (const side of [1, -1]) {
      const w = s.w / 2 + 1.1;
      const x = s.ax + mid * u - side * v * w, z = s.az + mid * v + side * u * w;
      nearby.push({ x, z, u: side * u, v: side * v, d: Math.hypot(x - p.x, z - p.z) });
    }
  }
  let budget = 24;
  for (const a of nearby.sort((a, b) => a.d - b.d)) {
    if (a.d > 54 || paths.length === 3 || !budget) break;
    if (paths.some(b => Math.hypot(b.x - a.x, b.z - a.z) < 12)) continue;
    budget--;
    const { u, v } = a;
    for (const offset of [.65, 0, 1.35, -.55]) {
      const x = a.x - v * offset, z = a.z + u * offset;
      if (lampInWay(lamps, { x, z, u, v }) || crossesEntrance(streamer, mouths, { x, z, u, v })) continue;
      const heights = [];
      for (let j = -5; j <= 5; j++) {
        const X = x + j * u, Z = z + j * v, y = c.sidewalkAt(X, Z);
        if (!(Math.abs(y - p.y) < 12) || Math.abs(y - heights.at(-1)) > .2 ||
            Math.abs(c.sidewalkAt(X + .42 * v, Z - .42 * u) - y) > .15 ||
            Math.abs(c.sidewalkAt(X - .42 * v, Z + .42 * u) - y) > .15 ||
            c.hits({ x: X, z: Z, y }, .46)) break;
        heights.push(y);
      }
      if (heights.length !== 11) continue;
      paths.push({ x, z, u, v, heights, time: paths.length * 3.7, repeat: false });
      break;
    }
  }
}

export function createCrew(scene, streamer, makeWorker) {
  const paths = [], mask = streamer.snowPaths;
  const part = new T.Object3D(), root = new T.Object3D(), color = new T.Color();
  let mesh, banks, count, lampVersion, exits, scan = 0;
  function box(tint, x, y, z, w, h, d, pitch = 0) {
    part.position.set(x, y, z);
    part.rotation.set(pitch, 0, 0);
    part.scale.set(w, h, d);
    part.updateMatrix();
    part.matrix.premultiply(root.matrix);
    mesh.setMatrixAt(count, part.matrix);
    mesh.setColorAt(count++, color.setHex(tint));
  }
  function recruit(a) {
    const needed = () => paths.includes(a);
    const id = 'snow:' + Math.round(a.x) + ':' + Math.round(a.z);
    a.pending = true;
    makeWorker(id, needed).then(actor => {
      if (!actor || !needed()) return actor?.dispose();
      a.actor = actor;
      actor.obj.visible = false;
      scene.add(actor.obj);
    }).catch(e => console.warn('[snow crew]', e)).finally(() => {
      a.pending = false;
      a.retry = 5;
    });
  }
  function shovel(reach, lift) {
    box(0x161d27, 0, 1.03 + lift, reach - .48, .58, .043, .043);
    box(0x909da6, 0, .575 + lift, reach - .24, .042, 1.03, .042, -.485);
    box(0xbe221c, 0, .145 + lift, reach, .85, .28, .065, -.35);
    box(0x667888, 0, .03 + lift, reach + .07, .87, .045, .12);
  }
  function worker(a, i, dt, weather) {
    // Slow steps, then lift the blade and turn. Fresh flakes soften the previous pass.
    if (!a.actor) {
      if (!a.pending && (a.retry = (a.retry || 0) - dt) <= 0) recruit(a);
      return;
    }
    const falling = weather.mode === 'snow';
    a.time = Math.min(a.time, 20) + dt;
    if (a.time >= 20 && falling) {
      a.time %= 20;
      a.u *= -1;
      a.v *= -1;
      a.heights.reverse();
      a.reverse = !a.reverse;
      a.repeat = true;
    }
    const { x, z, u, v, heights, time } = a;
    const turn = T.MathUtils.smoothstep(time, 18, 20);
    const travel = Math.min(1, time / 18) * 8.2;
    const step = travel * Math.PI / .38;
    const reach = .9 + .055 * Math.sin(step * 2);
    const front = Math.min(length, .9 + travel + reach + .08);
    const k = i * 8;
    mask[k] = x - 5 * u; mask[k + 1] = z - 5 * v;
    mask[k + 2] = u; mask[k + 3] = v;
    mask[k + 4] = front; mask[k + 5] = a.repeat ? 1 - .6 * Math.min(1, time / 18) : 0;
    mask[k + 6] = length; mask[k + 7] = heights[5];
    banks.draw(a, front, turn, weather.lying);
    a.actor.obj.visible = falling || time < 20;
    if (!a.actor.obj.visible) return;
    const at = .9 + travel, j = Math.floor(at);
    const floor = T.MathUtils.lerp(heights[j], heights[j + 1], at - j);
    root.position.set(x + (at - 5) * u, floor, z + (at - 5) * v);
    root.rotation.y = Math.atan2(u, v) + Math.PI * turn;
    root.updateMatrix();
    const lift = .21 * turn + (heights[j + 1] - heights[j]) * reach * (1 - turn);
    const handY = 1.03 + lift, handZ = reach - .48;
    a.actor.obj.position.copy(root.position);
    a.actor.obj.quaternion.copy(root.quaternion);
    if (!a.actor.push(dt, handY, handZ, turn)) return;
    shovel(reach, lift);
  }
  // The last three strips belong to the player. Keep the cleared pavement
  // after putting the shovel away, until it snows over or leaves the area.
  let passes = [];
  function player(tool, weather) {
    if (tool?.held) {
      root.position.copy(tool.pos);
      root.rotation.y = tool.yaw;
      root.updateMatrix();
      shovel(tool.reach, tool.lift);
    }
    for (let i = 0; i < passes.length; i++) {
      const a = passes[i];
      mask.set([a.ax, a.az, a.u, a.v, a.front, 0, a.front, a.heights[0]], 24 + i * 8);
      banks.draw(a, a.front, a === tool?.pushing ? 0 : 1, weather.lying);
    }
  }
  function release() {
    mask.fill(0);
    for (const a of paths) a.actor?.dispose();
    paths.length = 0;
    if (!mesh) return;
    banks.dispose();
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.dispose();
    mesh = null;
  }
  return {
    update(dt, p, weather, lights) {
      const pins = scene.userData.mxSeoul?.();
      const mouths = pins !== exits ? streamer.entrancesNear(p.x, p.z, 80) : null;
      exits = pins;
      for (let i = paths.length - 1; i >= 0; i--) {
        const a = paths[i];
        if (Math.hypot(p.x - a.x, p.z - a.z, p.y - a.heights[5]) > 74 ||
            crossesEntrance(streamer, mouths, a) ||
            (lampVersion !== lights?.version && lampInWay(lights?.lamps, a))) {
          a.actor?.dispose();
          paths.splice(i, 1);
          scan = 0;
        }
      }
      lampVersion = lights?.version;
      if (paths.length < 3 && (scan -= dt) <= 0) {
        findPasses(streamer, p, paths, lights?.lamps, streamer.entrancesNear?.(p.x, p.z, 60));
        scan = 2;
      }
      const tool = scene.userData.snowShovel;
      if (tool) {
        if (!tool.passes) tool.passes = passes;
        passes = tool.passes;
      }
      for (let i = passes.length - 1; i >= 0; i--) {
        const a = passes[i];
        if (weather.mode === 'snow') a.age += dt;
        if (a.age > 60 || Math.hypot(a.x - p.x, a.z - p.z) > 74) passes.splice(i, 1);
      }
      if (!paths.length && !tool?.held && !passes.length) return release();
      if (!mesh) {
        mesh = new T.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, .24), new T.MeshStandardMaterial(), 16);
        mesh.name = 'Snow crew';
        mesh.frustumCulled = false;
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
        banks = snowBanks(scene);
      }
      count = 0;
      mask.fill(0);
      banks.begin();
      paths.forEach((a, i) => worker(a, i, dt, weather));
      player(tool, weather);
      banks.finish();
      mesh.count = count;
      mesh.visible = count > 0;
      if (count) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
    dispose() { passes.length = 0; release(); }
  };
}
