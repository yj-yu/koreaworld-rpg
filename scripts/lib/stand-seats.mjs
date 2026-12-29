// A single repeat tile for an entire bowl. UVs count groups of four chairs
// across each bay and four rows uphill. Seat and aisle counts are estimates.
import { PNG } from 'pngjs';
import { Vector3 } from 'three';
import { hexToLinear } from './heritage-park-kit.mjs';

function upholstery() {
  const image = new PNG({ width: 128, height: 128 });
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const u = (x % 32 - 15.5) / 16, v = y % 32;
    const shade = ((x >> 5) * 5 + (y >> 5) * 3) % 7;
    // Dark tread, folded seat, moulded back and a sunlit rolled rim.
    let l = v < 4 ? 85 : 121;
    if (Math.abs(u) < .88 && v >= 6 && v < 29) {
      l = v < 11 ? 191 + (v - 6) * 10 : v < 15 ? 138 : 219 - u * u * 33;
      if (v >= 25 - 2 * u * u) l = v < 28 - 2 * u * u ? 255 : 134;
      if (Math.abs(u) > .76) l = v > 12 ? 159 : 112;
    }
    const value = Math.round(l - shade * 3);
    image.data.set([value, value, value, 255], (y * 128 + x) * 4);
  }
  return PNG.sync.write(image);
}

export function stands(L) {
  const pos = [], normal = [], uv = [], rgb = [], idx = [];
  L.finish = doc => {
    const scale = doc.getRoot().listNodes()[0].getScale();
    const buffer = doc.getRoot().listBuffers()[0];
    const attr = (type, values) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(values);
    const map = doc.createTexture('Seat relief').setImage(upholstery()).setMimeType('image/png');
    const mat = doc.createMaterial('Stand seats').setBaseColorTexture(map).setMetallicFactor(0)
      .setRoughnessFactor(.8).setDoubleSided(true);
    const primitive = doc.createPrimitive().setMaterial(mat)
      .setIndices(attr('SCALAR', new Uint16Array(idx)))
      .setAttribute('POSITION', attr('VEC3', Int16Array.from(pos, (v, i) => Math.round(v / scale[i % 3]))))
      .setAttribute('NORMAL', attr('VEC3', new Float32Array(normal)))
      .setAttribute('COLOR_0', attr('VEC3', new Uint8Array(rgb)).setNormalized(true))
      .setAttribute('TEXCOORD_0', attr('VEC2', new Float32Array(uv)));
    const mesh = doc.createMesh('Seating bowl').addPrimitive(primitive);
    doc.getRoot().listScenes()[0].addChild(doc.createNode('Seats').setScale(scale).setMesh(mesh));
  };
  // Keep block edges aligned even on the long, trapezoidal side stands.
  const panel = (low, high, rows, color) => {
    for (let i = 0; i < low.length; i++) {
      const j = (i + 1) % low.length;
      const [a, b, c, d] = [low[i], low[j], high[j], high[i]].map(p => new Vector3(...p));
      const width = (a.distanceTo(b) + c.distanceTo(d)) / 2;
      const chairs = Math.round(width / .51);
      const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      const start = pos.length / 3;
      const tint = hexToLinear(color(i)).map(v => Math.round(v * 255));
      for (const p of [a, b, c, d]) {
        pos.push(...p.toArray());
        normal.push(...n.toArray().map(v => n.y < 0 ? -v : v));
        rgb.push(...tint);
      }
      uv.push(0, 0, chairs / 4, 0, chairs / 4, rows / 4, 0, rows / 4);
      for (const k of n.y < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) idx.push(start + k);
    }
  };
  // The crowd samples groups of six people on a common level. The
  // landing is a visible part of each bank and supports the back row.
  return (low, high, rows, color, aisle) => {
    const landing = high.map(([x, y, z], i) => [
      x + .43 * (low[i][0] - x), y, z + .43 * (low[i][2] - z),
    ]);
    panel(low, landing, rows - 2, color);
    panel(landing, high, 2, color);
    for (let i = 0; i < low.length; i += 2) {
      const side = (r, j) => {
        const a = new Vector3(...r[i]), b = new Vector3(...r[(i + j + r.length) % r.length]);
        return a.lerp(b, .64 / a.distanceTo(b)).add(new Vector3(0, .08, 0)).toArray();
      };
      for (const [p, q] of [[low, landing], [landing, high]]) {
        L.d.pushQuad(0, side(p, -1), side(p, 1), side(q, 1), side(q, -1), aisle, [0, 1, 0]);
      }
    }
  };
}
