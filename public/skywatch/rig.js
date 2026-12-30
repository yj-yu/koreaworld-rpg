// The live domes of one observatory in one mesh: five bones for each, a single draw call. The mesh stands on the first dome.
import { puppet, shapes } from '../visit/rig.js';
import { SLIDE, aside, buildBox, buildDome } from './dome.js';
import { buildTelescope, sizeOf } from './telescope.js';

const { PI, cos, sin, hypot, max } = Math;
const BONES = 5; // house, shutter, floor, mount, tube

/** Where a point of the model lies in the world. entry: the landmark in the game { x, y, z, ry, yOff } */
export function spot(entry, [ax, ay, az]) {
  const [c, s] = [cos(entry.ry || 0), sin(entry.ry || 0)];
  return [entry.x + ax * c + az * s, entry.y + (entry.yOff || 0) + ay, entry.z - ax * s + az * c];
}

export function* buildRig(THREE, site, entry, night) {
  const T = shapes(THREE);
  const skin = parseInt(site.skin.slice(1), 16);
  for (let i = 0; i < site.domes.length; i++) {
    const d = site.domes[i];
    const b = i * BONES;
    yield* (d.box ? buildBox : buildDome)(THREE, T, [b, b + 1], d, skin);
    yield* buildTelescope(THREE, T, [b + 2, b + 3, b + 4], d);
    T.lit = .55;
    const w = d.box ? d.box[0] - .4 : d.r * .93;
    for (let k = 0; k < 4; k++) T.box(b + 2, 0xc02818, w * cos((k + .5) * PI / 2), .25, w * sin((k + .5) * PI / 2), .12, .08, .12); // red lamps along the wall
    T.lit = 0;
  }
  yield;
  const [x, y, z] = spot(entry, site.domes[0].at);
  const at = site.domes.map(d => { const p = spot(entry, d.at); return [p[0] - x, p[1] - y, p[2] - z]; });
  const reach = max(...site.domes.map((d, i) => hypot(...at[i]) + (d.box ? 14 : d.r * 2)));
  const count = site.domes.length * BONES;
  const p = puppet(THREE, T, count, { name: 'skywatch-dome', x, y, z, reach, night, roughness: .55 });
  return {
    mesh: p.mesh, at, sizes: site.domes.map(sizeOf),
    /** the model of the house may be seated anew when finer ground comes in */
    seat() { p.mesh.position.set(...spot(entry, site.domes[0].at)); },
    pose(i, m) {
      const d = site.domes[i];
      const [px, py, pz] = at[i];
      const b = i * BONES;
      const axis = this.sizes[i].axis;
      p.put(b, px, py, pz, m.dome);
      if (d.box) { const s = -aside(d) * m.open; p.put(b + 1, px + cos(m.dome) * s, py, pz - sin(m.dome) * s, m.dome); }
      else p.put(b + 1, px, py, pz, m.dome, -SLIDE * m.open);
      p.put(b + 2, px, py, pz);
      p.put(b + 3, px, py, pz, m.mount);
      p.put(b + 4, px, py + axis, pz, m.mount, -m.alt);
      p.flush();
    },
    dispose() {
      p.mesh.removeFromParent();
      p.mesh.geometry.dispose();
      p.mat.dispose();
      p.free();
    },
  };
}
