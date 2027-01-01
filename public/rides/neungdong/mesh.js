// Common centimetre grid. Keep the fixed site out of the bone and light
// arrays. Only a different paint, sign coordinate or joint splits a vertex.
import { solids } from '../regional/parts.js';
import { prepare } from '../prepare.js';
import { give } from '../../lib/aside.js';
const linear = (x) => Math.round(255 * ((x / 255 + 0.055) / 1.055) ** 2.4);
const lut = Array.from({ length: 256 }, (_, i) => linear(i));
export const X = 9300,
  Z = 1700,
  Y = 30;
const W = 512,
  H = 144,
  cols = 5,
  cell = 100,
  row = 22;
function corner(i, u, v) {
  return [3 + (i % cols) * cell + u * (cell - 3), 2 + Math.floor(i / cols) * row + v * (row - 2)];
}
export function kit(animated = false) {
  const pos = [],
    rgb = [],
    uv = [],
    index = [],
    parts = [],
    signs = [],
    points = new Map();
  const vertex = (color, p, st) => {
    const x = Math.round(p[0] * 100),
      y = Math.round(p[1] * 100),
      z = Math.round(p[2] * 100);
    const key = ((x + 32768) * 65536 + (y + 32768)) * 65536 + z + 32768;
    let paint = points.get(color);
    if (!paint) points.set(color, (paint = new Map()));
    if (!st && paint.has(key)) return paint.get(key);
    const id = pos.length / 3;
    if (!st) paint.set(key, id);
    pos.push(x, y, z);
    rgb.push(lut[color >> 16], lut[(color >> 8) & 255], lut[color & 255]);
    if (!animated) uv.push(...(st || [509, 141]));
    return id;
  };
  const face = (color, a, b, c, d, st) => {
    const u = vertex(color, a, st?.[0]),
      v = vertex(color, b, st?.[1]),
      w = vertex(color, c, st?.[2]);
    index.push(u, v, w);
    if (d) index.push(u, w, vertex(color, d, st?.[3]));
  };
  const part = (name) => {
    points.clear();
    if (parts.length) parts.at(-1).verts[1] = pos.length / 3;
    parts.push({ name, verts: [pos.length / 3, 0] });
  };
  // Centre, width, height and bearing of the readable face (+Z at yaw 0).
  function sign(name, x, y, z, w, h, yaw = 0) {
    let i = signs.indexOf(name);
    if (i < 0) i = signs.push(name) - 1;
    const p = (u, v) => [x + u * w * Math.cos(yaw), y + v * h, z - u * w * Math.sin(yaw)];
    face(0xffffff, p(-0.5, -0.5), p(0.5, -0.5), p(0.5, 0.5), p(-0.5, 0.5), [
      corner(i, 0, 1),
      corner(i, 1, 1),
      corner(i, 1, 0),
      corner(i, 0, 0),
    ]);
  }
  function pack(walls) {
    const n = pos.length / 3;
    if (n > 65535 || signs.length > 30 || pos.some((x) => !Number.isFinite(x) || Math.abs(x) > 32767))
      throw Error('Site geometry out of bounds: ' + n);
    const order = new Uint16Array(index);
    if (animated) {
      parts.at(-1).verts[1] = n;
      const p = new Int16Array(n * 4),
        color = new Uint8Array(n * 4),
        normal = new Int8Array(n * 4);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < 3; j++) {
          p[i * 4 + j] = pos[i * 3 + j];
          color[i * 4 + j] = rgb[i * 3 + j];
        }
        normal[i * 4 + 1] = 127;
        color[i * 4 + 3] = 255;
      }
      return prepare({ head: { n, parts }, pos: p, normal, color, index: order });
    }
    const a = new Int16Array(pos),
      b = new Uint8Array(rgb),
      c = new Uint16Array(uv.map((v, i) => Math.round((v * 65535) / (i % 2 ? H : W))));
    return give({ pos: a, rgb: b, uv: c, index: order, signs, walls }, [a.buffer, b.buffer, c.buffer, order.buffer]);
  }
  return { part, sign, face, ...solids(face), pack };
}

function atlas(T, signs) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px sans-serif';
  signs.forEach((name, i) => {
    const [x, y] = corner(i, 0, 0);
    ctx.fillStyle = name === '매표소' ? '#ae252b' : '#034555';
    ctx.fillRect(x - 1, y - 1, cell - 1, row);
    ctx.fillStyle = '#fff8d3';
    ctx.fillText(name, x + 48, y + 11, 92);
  });
  for (let i = 0; i < 16; i++) ctx.clearRect(6 + 12 * i, 133, 9, 11);
  const tex = new T.CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = T.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = T.LinearFilter;
  return tex;
}
export function makeSite(T, data) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(data.pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(data.rgb, 3, true));
  geo.setAttribute('uv', new T.BufferAttribute(data.uv, 2, true));
  geo.setIndex(new T.BufferAttribute(data.index, 1));
  const map = typeof document === 'undefined' ? null : atlas(T, data.signs);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    alphaTest: 0.5,
    flatShading: true,
    side: T.DoubleSide,
    roughness: 0.81,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'neungdong-midway';
  mesh.scale.setScalar(0.01);
  mesh.position.set(X, Y, Z);
  mesh.receiveShadow = mesh.castShadow = true;
  mesh.updateMatrixWorld();
  mesh.matrixAutoUpdate = false;
  return {
    mesh,
    dispose() {
      mesh.removeFromParent();
      mat.dispose();
      map?.dispose();
      geo.dispose();
    },
  };
}
