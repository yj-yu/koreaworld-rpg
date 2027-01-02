// glTF static PBR input for the Unreal editor. Decode here, keep the cooker
// independent of image codecs, external paths and the JavaScript runtime.
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { packInput } from './editor-input.mjs';
import { writeChanged } from './mesh-cache.mjs';
import { join } from 'node:path';
import sharp from 'sharp';

const roles = [
  ['albedo', 'BaseColor', 0], ['glow', 'Emissive', 0], ['normal', 'Normal', 2],
  ['orm', 'MetallicRoughness', 1], ['ao', 'Occlusion', 1],
];
const wrap = [10497, 33071, 33648]; // repeat, clamp, mirror
const digest = data => createHash('sha256').update(data).digest('hex');
const limit = 8192;

// Apply KHR_texture_transform in the same order as the game. The decoder
// reads normalized accessors in their original range, then moves tangent
// space to UV0. Do not modify a shared accessor, sampler or material.
export function surfaceCoordinates(primitive) {
  const mat = primitive.getMaterial(), channels = [], bindings = {};
  if (!mat) return null;
  for (const [slot,field] of [...roles].sort(([a],[b]) => +(b === 'normal') - +(a === 'normal'))) {
    const info = mat['get' + field + 'TextureInfo']();
    if (!info) continue;
    if (info.listExtensions().some(x => x.extensionName !== 'KHR_texture_transform'))
      throw Error('Unsupported texture transform');
    const tx = info.getExtension('KHR_texture_transform');
    const src = tx?.getTexCoord() ?? info.getTexCoord();
    const attr = primitive.getAttribute('TEXCOORD_' + src);
    if (!attr || attr.getType() !== 'VEC2') throw Error('Missing TEXCOORD_' + src);
    const [u,v] = tx?.getOffset() ?? [0,0], [a,b] = tx?.getScale() ?? [1,1];
    const rotation = tx?.getRotation() ?? 0;
    if (![u,v,a,b,rotation].every(Number.isFinite)) throw Error('Invalid UV transform');
    const key = [src,u,v,a,b,rotation].join('/');
    let channel = channels.findIndex(t => t.key === key);
    if (channel < 0) {
      if (channels.length === 2) throw Error('More than two independent UV sets');
      const c = Math.cos(rotation), s = Math.sin(rotation);
      channel = channels.length;
      channels.push({ key, getElement(i,tmp) {
        attr.getElement(i,tmp);
        const x = a*tmp[0], y = b*tmp[1];
        tmp[0] = u + c*x - s*y;
        tmp[1] = v + s*x + c*y;
        return tmp;
      } });
    }
    bindings[slot] = channel;
  }
  return channels.length ? { channels, bindings } : null;
}

export async function encodeTexture(image, mode, wrapS, wrapT, flipY=false) {
  if (![0, 1, 2].includes(mode)) throw Error('invalid texture encoding');
  return encode(image,mode,wrapS,wrapT,flipY);
}

// Only the registered street painter can request a monochrome atlas.
// Keep the public model texture modes and their validation unchanged.
export async function encodeStreetMask(image,wrapS,wrapT) {
  return encode(image,3,wrapS,wrapT,false);
}

async function encode(image,mode,wrapS,wrapT,flipY) {
  if (!wrap.includes(wrapS) || !wrap.includes(wrapT))
    throw Error('invalid texture encoding');
  const decoder = sharp(image, { limitInputPixels: limit * limit, failOn: 'warning', ignoreIcc: mode !== 0 });
  const meta = await decoder.metadata();
  if (!['png', 'jpeg', 'webp'].includes(meta.format) || meta.pages > 1 ||
      !meta.width || !meta.height || meta.width > limit || meta.height > limit)
    throw Error('expected a single PNG, JPEG or WebP image, up to 8192 per side');
  // The lettering sheet contains linear coverage, with constant white
  // RGB. Keep exactly one byte per texel from the browser's paint pass.
  const mask=mode===3;
  if (mask && (meta.format!=='png' || !meta.hasAlpha || meta.width!==4096 || ![4096,8192].includes(meta.height) ||
               wrapS!==33071 || wrapT!==33071 || flipY)) throw Error('Invalid street mask');
  const pixels=mask ? decoder.extractChannel('alpha') : decoder.flip(flipY).toColourspace('srgb').ensureAlpha();
  const { data, info } = await pixels.raw().toBuffer({ resolveWithObject: true });
  if (info.channels !== (mask ? 1 : 4) || info.width !== meta.width || info.height !== meta.height)
    throw Error('unsupported texture channels');
  const header = Buffer.alloc(24);
  header.write('KWT1');
  [info.width, info.height, mode, wrap.indexOf(wrapS), wrap.indexOf(wrapT)]
    .forEach((n, i) => header.writeUInt32LE(n, 4 + i * 4));
  if (mask) return Buffer.concat([header,data]);
  // UE expects BGRA8. glTF tangent normals use +Y, DirectX uses -Y.
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    data[i] = data[i + 2];
    data[i + 2] = r;
    if (mode === 2) data[i + 1] = 255 - data[i + 1];
  }
  return Buffer.concat([header, data]);
}

export function storeTexture(root,bytes) {
  const hash = digest(bytes), name = 'T_1_' + hash.slice(0, 24);
  mkdirSync(join(root, 'Textures'), { recursive: true });
  writeChanged(join(root, 'Textures', name + '.kwt'), packInput(bytes));
  return { hash, name };
}

export function surfaceKey(maps) {
  const signature = roles.map(([slot]) => maps[slot] ? maps[slot].hash + '/' + maps[slot].uv : '').join('|');
  return digest(signature).slice(0, 24);
}

export function texturePack(root) {
  const cache = new Map();
  async function store(texture, mode, info) {
    if (!texture.getImage()) throw Error('missing embedded texture');
    const s = info.getWrapS(), t = info.getWrapT();
    const image = texture.getImage();
    const key = [digest(image), mode, s, t].join('/');
    if (!cache.has(key)) {
      const bytes = mode===3 ? await encodeStreetMask(image,s,t) : await encodeTexture(image, mode, s, t);
      cache.set(key, storeTexture(root,bytes));
    }
    return cache.get(key);
  }
  return async (primitive, coords, lettering=false) => {
    const mat = primitive.getMaterial(), maps = {};
    if (!mat) return {};
    for (const [slot, field, mode] of roles) {
      const texture = mat['get' + field + 'Texture']();
      if (!texture) continue;
      const info = mat['get' + field + 'TextureInfo']();
      const uv = coords ? coords.bindings[slot] : info.getTexCoord();
      if (![0, 1].includes(uv) || (!coords && (!primitive.getAttribute('TEXCOORD_' + uv) || info.listExtensions().length)))
        throw Error('bake texture transforms into TEXCOORD_0 or TEXCOORD_1 first');
      if (slot === 'normal' && uv !== 0) throw Error('tangent normal maps need TEXCOORD_0');
      if (lettering && (slot!=='albedo' || uv!==0)) throw Error('Unexpected lettering map');
      maps[slot] = { ...await store(texture, lettering ? 3 : mode, info), uv };
    }
    if (!Object.keys(maps).length) return {};
    const normalScale = mat.getNormalScale(), occlusion = mat.getOcclusionStrength();
    if (!Number.isFinite(normalScale) || !(occlusion >= 0 && occlusion <= 1)) throw Error('invalid PBR scales');
    return { maps, surfaceKey: surfaceKey(maps), normalScale, occlusion };
  };
}
