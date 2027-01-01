// Offline only. The registered museum frame, drum, wings, roof sculpture and
// three pergolas still come from onggi.mjs. Reuse its single matte draw.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { hexToLinear } from '../heritage-park-kit.mjs';

export const museumId = 'ulsan-onggi-museum';
export const shelters = [[212, 612, -.80], [302, 581, -.48], [385, 552, -.24]];
export const seatFrame = (px, pz, base) => (s, t, y = 0) => [
  (px - 500) * .12 - 1.2 + .934 * s + .357 * t,
  y + base,
  (pz - 500) * .12 + 13.8 - .357 * s + .934 * t,
];

// Two tiny nearest-filtered strips keep the night colour and roughness off
// the stone. Each face has one palette entry, including its shared vertices.
// Match parity at the drum's 40 shared seams. Adjacent angular sectors use
// opposite directions on one repeating clay strip, avoiding split vertices
// or another texture coordinate. Only the drum gets a brick pattern.
function firedClay() {
  const img = new PNG({ width: 128, height: 256 });
  img.data.fill(255);
  for (let y = 0; y < 256; y++) {
    const course = Math.floor(y / 3);
    for (let x = 64; x < 128; x++) {
      const xx = x + (course % 2) * 5;
      const piece = Math.floor(xx / 10);
      const tone = (piece * 13 + course * 23 + piece * course * 7) % 19;
      const L = (y % 3 && xx % 10 ? 252 : 217) - tone;
      img.data.set([L, L-3, L-4, 255], (y * 128 + x) * 4);
    }
  }
  return img;
}

function finish(doc) {
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const mat = prim.getMaterial(), color = prim.getAttribute('COLOR_0');
  const lamp = new PNG({ width: 16, height: 1 }), rough = new PNG({ width: 16, height: 1 });
  const index = new Map(), rgbKey = rgb => rgb.map(n => Math.round(n * 255)).join();
  [
    [[0, 0, 0], 196, 6, []],
    [[38, 46, 54], 76, 30, [0x42565b, 0x506468]],
    [[80, 73, 63], 87, 25, [0x50696d, 0x566b70, 0x596f73]],
    [[105, 96, 86], 105, 19, [0x678286, 0x5d7378]],
    [[151, 119, 84], 67, 26, [0x596d6a]],
    [[246, 214, 154], 123, 4, [0xffecca, 0x79938f]],
    [[23, 18, 10], 104, 121, [0xaf9475, 0xbcc4bc]],
    [[0, 0, 0], 84, 20, [0x7a3b2a, 0x9b4c33, 0xa0522f, 0x9c532f, 0xbb784d]],
  ].forEach(([light, r, m, colors], i) => {
    lamp.data.set([...light, 255], i * 4);
    rough.data.set([255, r, m, 255], i * 4);
    for (const hex of colors) index.set(rgbKey(hexToLinear(hex)), i);
  });
  for (let i = 8; i < 16; i++) {
    lamp.data.set([0,0,0,255], i*4);
    rough.data.set([255,216,0,255], i*4);
  }
  const clay = new Set([0xb06e4c, 0xb5724c, 0xba754e, 0xc07d54, 0xc68158, 0xca875d]
    .map(hex => rgbKey(hexToLinear(hex))));
  const uv = new Uint16Array(color.getCount() * 2);
  const pos = prim.getAttribute('POSITION'), step = doc.getRoot().listNodes()[0].getScale()[1];
  for (let i = 0; i < color.getCount(); ++i) {
    const key = rgbKey(color.getElement(i, []));
    if (clay.has(key)) {
      const [x, y, z] = pos.getElement(i, []);
      const odd = Math.round(Math.atan2(z,x) * 20 / Math.PI) & 1;
      uv.set([odd ? 64900 : 34900, Math.round(65535*(y*step + 3.01)/22.62)], 2*i);
    } else {
      uv.set([(index.get(key) ?? 0)*4096+2048, 32768], 2*i);
    }
  }
  prim.setAttribute('TEXCOORD_0', doc.createAccessor().setBuffer(doc.getRoot().listBuffers()[0])
    .setType('VEC2').setNormalized(true).setArray(uv));
  const strip = img => doc.createTexture().setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(img)));
  mat.setBaseColorTexture(strip(firedClay())).setEmissiveTexture(strip(lamp)).setEmissiveFactor([1, 1, 1])
    .setMetallicRoughnessTexture(strip(rough)).setRoughnessFactor(1).setMetallicFactor(1);
  for (const info of [mat.getEmissiveTextureInfo(), mat.getMetallicRoughnessTextureInfo()]) {
    info.setMinFilter(9728).setMagFilter(9728);
  }
}

export function museumSite(at) {
  const point = ([x, , z]) => [+x.toFixed(3), +z.toFixed(3)];
  const rect = (frame, l, r, a, b) => [[l,a],[r,a],[r,b],[l,b]].map(([u,v]) => point(frame(u,v)));
  const ring = (u, v, r, n = 8) => Array.from({ length: n }, (_, i) =>
    point(at(u + r * Math.cos(i * 2 * Math.PI / n), v + r * Math.sin(i * 2 * Math.PI / n))));
  const coll = [
    // Include the frame and the hinged leaves' protruding pull handles.
    { pts: [...rect(at, -11.55, 15, 1.4, 5.55).slice(0,3),
      ...[[ -7.41, 5.55 ], [ -7.41, 5.7 ], [ -11.55, 5.7 ]].map(p => point(at(...p)))], h: 4.7 },
    { pts: rect(at, -34.6, -19.55, -3.8, 1.4), h: 5.2 },
    { pts: ring(-17.6, 7.4, 1.45, 12), h: 3.7 },
    ...[-30, -22, -13.5, -5].map(u => ({ pts: ring(u, 8.8, .51), h: 5 })),
    ...[-39.5, -36.9, -34.3].map(u => ({ pts: rect(at, u-.09, u+.09, 14.51, 14.69), h: 13 })),
  ];
  for (const site of shelters) {
    const frame = seatFrame(...site);
    for (const s of [-2.9, 2.9]) for (const t of [-1.5, 1.5]) {
      coll.push({ pts: rect(frame, s-.12, s+.12, t-.12, t+.12), h: 2.9 + site[2] });
    }
    coll.push({ pts: rect(frame, -2.4, 2.4, .7, 1.2), h: .48 + site[2] });
    // Leave the camera lift below the lowest continuous roof rail.
    coll.push({ pts: rect(frame, -3.7, 3.7, -2.2, 2.2), low: 2.77 + site[2], h: 3.24 + site[2] });
  }
  // Walk below the roof. Bound the descending gallery in sections so
  // that the orbit camera hits its underside before the mesh.
  for (const [a, b, low, high] of [
    [-34.6, -15, 4.86, 11.37], [-15, -7.5, 4.73, 11.37],
    [-7.5, 0, 4.29, 10.94], [0, 7.5, 3.85, 10.50], [7.5, 42.6, 3.42, 10.07],
  ]) {
    coll.push({ pts: rect(at, a, b, 5.4, 9.6), low, h: high });
  }
  // Terrain follows the actual entry instead of the high, inland drum.
  // Invert the original, slightly rounded [u,v] basis to recover dv.
  const [x, , z] = at(-9.5, 6.55), dy = (.055 - .16) / 2.45 / (.369**2 + .930**2);
  return {
    groundOffset: [...point(at(-9.5, 6.6)), 0],
    walkSlope: true,
    emissiveNight: .86,
    viewColl: Array.from({ length: 4 + coll.length }, (_, i) => i),
    plat: [
      { pts: rect(at, -11.28, -7.72, 5.38, 6.55), h: .16, slope: [.16, 0, 0] },
      { pts: rect(at, -11.28, -7.72, 6.55, 9), h: .16, slope: [.16, .369*dy, -z, -.930*dy, -x] },
    ],
    coll,
  };
}

function register(at) {
  const file = 'public/data/landmarks-meta.json', raw = readFileSync(file, 'utf8');
  const rows = JSON.parse(raw).meta.filter(e => e.id === museumId);
  if (rows.length !== 1) throw new Error('Expected exactly one museum row');
  const row = rows[0], before = JSON.stringify(row), site = museumSite(at);
  if (!raw.includes(before)) throw new Error('Unexpected landmarks-meta formatting');
  // Keep the four established footprints of the drum and wings.
  site.coll = [...row.coll.slice(0, 4), ...site.coll];
  if (row.coll.length !== 5 && JSON.stringify(row.coll) !== JSON.stringify(site.coll))
    throw new Error('Review new museum collision geometry before replacing it');
  const after = JSON.stringify({ ...row, ...site });
  if (before !== after) writeFileSync(file, raw.replace(before, after));
}

export function addPortico(levels, at) {
  const temp = mkdtempSync(join(tmpdir(), 'onggi-'));
  try {
    const out = join(temp, 'arcade.json');
    const script = fileURLToPath(new URL('../../blender/ulsan_onggi.py', import.meta.url));
    execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
      '--python-exit-code', '1', '-P', script, '--', out], { stdio: ['ignore', 'inherit', 'inherit'] });
    for (const [detail, rgb, a, b, c] of JSON.parse(readFileSync(out, 'utf8'))) {
      // The original u-v-height frame changes handedness.
      if (!(detail ? levels.d : levels.b).pushTri(0, at(...a), at(...c), at(...b), rgb))
        throw new Error('Invalid museum face');
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  levels.everyDevice = true;
  levels.fineMargin = 130;
  levels.finish = finish;
  levels.register = () => register(at);
}
