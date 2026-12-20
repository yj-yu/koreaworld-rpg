// glTF static PBR input for the Unreal editor. Decode here, keep the cooker
// independent of image codecs, external paths and the JavaScript runtime.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const roles = [
  ['albedo', 'BaseColor', 0], ['glow', 'Emissive', 0], ['normal', 'Normal', 2],
  ['orm', 'MetallicRoughness', 1], ['ao', 'Occlusion', 1],
];
const wrap = [10497, 33071, 33648]; // repeat, clamp, mirror
const digest = data => createHash('sha256').update(data).digest('hex');
const limit = 8192;

export async function encodeTexture(image, mode, wrapS, wrapT) {
  if (![0, 1, 2].includes(mode) || !wrap.includes(wrapS) || !wrap.includes(wrapT))
    throw Error('invalid texture encoding');
  const decoder = sharp(image, { limitInputPixels: limit * limit, failOn: 'warning', ignoreIcc: mode !== 0 });
  const meta = await decoder.metadata();
  if (!['png', 'jpeg', 'webp'].includes(meta.format) || meta.pages > 1 ||
      !meta.width || !meta.height || meta.width > limit || meta.height > limit)
    throw Error('expected a single PNG, JPEG or WebP image, up to 8192 per side');
  const { data, info } = await decoder.toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.channels !== 4 || info.width !== meta.width || info.height !== meta.height)
    throw Error('unsupported texture channels');
  const header = Buffer.alloc(24);
  header.write('KWT1');
  [info.width, info.height, mode, wrap.indexOf(wrapS), wrap.indexOf(wrapT)]
    .forEach((n, i) => header.writeUInt32LE(n, 4 + i * 4));
  // UE expects BGRA8. glTF tangent normals use +Y, DirectX uses -Y.
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    data[i] = data[i + 2];
    data[i + 2] = r;
    if (mode === 2) data[i + 1] = 255 - data[i + 1];
  }
  return Buffer.concat([header, data]);
}

export function texturePack(root) {
  const cache = new Map();
  async function store(texture, mode, info) {
    if (!texture.getImage()) throw Error('missing embedded texture');
    const s = info.getWrapS(), t = info.getWrapT();
    const image = texture.getImage();
    const key = [digest(image), mode, s, t].join('/');
    if (!cache.has(key)) {
      const bytes = await encodeTexture(image, mode, s, t);
      const hash = digest(bytes), name = 'T_1_' + hash.slice(0, 24);
      mkdirSync(join(root, 'Textures'), { recursive: true });
      writeFileSync(join(root, 'Textures', name + '.kwt'), bytes);
      cache.set(key, { hash, name });
    }
    return cache.get(key);
  }
  return async primitive => {
    const mat = primitive.getMaterial(), maps = {};
    if (!mat) return {};
    for (const [slot, field, mode] of roles) {
      const texture = mat['get' + field + 'Texture']();
      if (!texture) continue;
      const info = mat['get' + field + 'TextureInfo']();
      const uv = info.getTexCoord();
      if (![0, 1].includes(uv) || !primitive.getAttribute('TEXCOORD_' + uv) || info.listExtensions().length)
        throw Error('bake texture transforms into TEXCOORD_0 or TEXCOORD_1 first');
      if (slot === 'normal' && uv !== 0) throw Error('tangent normal maps need TEXCOORD_0');
      maps[slot] = { ...await store(texture, mode, info), uv };
    }
    if (!Object.keys(maps).length) return {};
    const normalScale = mat.getNormalScale(), occlusion = mat.getOcclusionStrength();
    if (!Number.isFinite(normalScale) || !(occlusion >= 0 && occlusion <= 1)) throw Error('invalid PBR scales');
    const signature = roles.map(([slot]) => maps[slot] ? maps[slot].hash + '/' + maps[slot].uv : '').join('|');
    return { maps, surfaceKey: digest(signature).slice(0, 24), normalScale, occlusion };
  };
}
