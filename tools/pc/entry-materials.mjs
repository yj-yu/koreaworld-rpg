// Offline finishes for the illustrative entrance. Each map describes a
// periodic patch in metres, shared by all instances and both PC importers.
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { inspect } from './catalog.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const id = 'models/villa-stair-entry';
const size = 512;
const byte = x => Math.round(Math.max(0, Math.min(1, x)) * 255);

// Periodic value noise. Independent bands represent firing variation, coarse
// aggregate and fine grains. Edge samples also wrap in the height gradients.
function noise(frequency, seed) {
  const random = new Float32Array(frequency ** 2);
  for (let i = 0; i < random.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    random[i] = seed / 2 ** 31 - 1;
  }
  const at = (x, y) => random[x % frequency + (y % frequency) * frequency];
  const smooth = n => n * n * (3 - 2 * n);
  const mix = (a, b, t) => a + t * (b - a);
  return (u, v) => {
    const x = u * frequency, y = v * frequency, i = Math.floor(x), j = Math.floor(y);
    const a = smooth(x - i), b = smooth(y - j);
    return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b);
  };
}

async function surface(doc, kind) {
  const clay = kind === 'Fired clay', metal = kind === 'Steel';
  const salt = clay ? 7238 : metal ? 916 : 10101;
  const wide = noise(8, salt), mottling = noise(52, salt + 50);
  const speckle = noise(183, salt + 104), sand = noise(size, salt + 382);
  const relief = new Float32Array(size * size);
  const rgb = Buffer.alloc(3 * size * size), normals = Buffer.alloc(rgb.length), orm = Buffer.alloc(rgb.length);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const a = wide(u, v), b = mottling(u, v), c = speckle(u, v), grain = sand(u, v);
    const k = x + y * size, i = k * 3;
    let tint, rough, cavity;
    if (clay) {
      const pore = Math.max(0, c * .65 - grain * .42 - .42);
      const comb = speckle(.5 + .08 * Math.sin(2 * Math.PI * u), v);
      tint = .83 + .07 * a + .083 * b + .07 * c + .059 * grain - .45 * pore;
      relief[k] = b * .64 + comb * .15 + c * .28 + grain * .21 - 1.9 * pore;
      cavity = 1 - pore * .72;
      rough = .87 + grain * .07 + c * .06;
    } else if (metal) {
      const brushed = sand(.4 + .004 * Math.sin(2 * Math.PI * u), v);
      tint = .89 + brushed * .065 + .028 * b;
      rough = .78 + .15 * brushed + .06 * grain;
      relief[k] = brushed * .08 + grain * .018;
      cavity = 1;
    } else {
      const mineral = .6 * c + .4 * grain + .15 * b;
      const fleck = mineral > .4 ? .16 : mineral < -.4 ? -.23 : 0;
      tint = .8 + .06 * a + .069 * b + .167 * mineral + fleck;
      rough = .86 - fleck * .4 + .059 * grain;
      relief[k] = b * .35 + c * .18 + grain * .21 + fleck * .58;
      cavity = .96 + Math.min(0, mineral * .16);
    }
    rgb[i] = byte(tint);
    rgb[i + 1] = byte(tint + (clay ? -.02 : .01) * b);
    rgb[i + 2] = byte(tint + (clay ? -.04 : -.02) * b);
    orm[i] = byte(cavity);
    orm[i + 1] = byte(rough);
    orm[i + 2] = 255;
  }
  const at = (x, y) => relief[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * .5;
    const dy = (at(x, y + 1) - at(x, y - 1)) * .5;
    const n = Math.hypot(dx, dy, 1), i = (y * size + x) * 3;
    normals[i] = byte(.5 + .5 * dx / n);
    normals[i + 1] = byte(.5 + .5 * dy / n);
    normals[i + 2] = byte(.5 + .5 / n);
  }
  async function texture(role, bytes) {
    const image = await sharp(bytes, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
    return doc.createTexture(kind + ' / ' + role).setImage(image).setMimeType('image/png');
  }
  return { albedo: await texture('albedo', rgb), orm: await texture('ORM', orm), normal: await texture('normal', normals) };
}

async function finish() {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const master = resolve(root, 'out/pc-staging/masters', id + '.glb');
  const input = readFileSync(master);
  const doc = await io.readBinary(input), model = doc.getRoot();
  const source = await inspect(input);
  const maps = new Map();
  if (model.listTextures().length || !model.listNodes().some(n => n.getExtras().assetId === id))
    throw Error('run villa-entry.py for the untextured KO-OP master');
  for (const mesh of model.listMeshes()) for (const p of mesh.listPrimitives()) {
    const mat = p.getMaterial(), name = mat.getName();
    const kind = name.startsWith('Fired clay') ? 'Fired clay' :
      /granite|Basalt|Mortar/.test(name) ? 'Granite' : /steel|Bronze/.test(name) ? 'Steel' : '';
    if (!kind) continue;
    if (!maps.has(kind)) maps.set(kind, await surface(doc, kind));
    const tex = maps.get(kind);
    mat.setBaseColorTexture(tex.albedo).setNormalTexture(tex.normal).setNormalScale(.82)
      .setMetallicRoughnessTexture(tex.orm).setOcclusionTexture(tex.orm).setOcclusionStrength(.72);
    // The Blender master splits hard edges. Project in the face's own plane
    // so the same scale holds around jambs, on top surfaces and on bevels.
    const pos = p.getAttribute('POSITION'), normal = p.getAttribute('NORMAL');
    const coords = new Float32Array(2 * pos.getCount());
    const scale = kind === 'Fired clay' ? .33 : kind === 'Steel' ? .24 : .44;
    for (let i = 0; i < pos.getCount(); i++) {
      const [x, y, z] = pos.getElement(i, []), [a, b, c] = normal.getElement(i, []);
      const abs = [Math.abs(a), Math.abs(b), Math.abs(c)];
      const axis = abs.indexOf(Math.max(...abs));
      coords[i*2] = (axis === 0 ? -Math.sign(a) * z : axis === 1 ? x : Math.sign(c) * x) / scale;
      coords[i*2+1] = (axis === 1 ? Math.sign(b) * z : -y) / scale;
    }
    p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(coords).setBuffer(model.listBuffers()[0]));
  }
  const bytes = await io.writeBinary(doc), result = await inspect(bytes);
  if (maps.size !== 3 || JSON.stringify(source.bounds) !== JSON.stringify(result.bounds) || source.triangles !== result.triangles)
    throw Error('unexpected change to master geometry');
  const output = resolve(root, 'out/pc/ultra', id + '.glb');
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output + '.tmp', bytes);
  renameSync(output + '.tmp', output);
  console.log('Entrance', result.triangles, 'triangles,', model.listTextures().length, 'maps,', bytes.length, 'bytes');
}
await finish();
