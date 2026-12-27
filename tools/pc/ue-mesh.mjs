// One mesh encoder for live workers and editor imports. Loading terrain
// must not pull in offline art generators or the full editor pipeline.
import { Matrix3, Matrix4, Vector3 } from 'three';

const stride = 14;
export const toUE = (x, y, z) => [-z * 100 || 0, x * 100, y * 100];

// Preserve the glTF winding through conversion and mirrored transforms.
// On double-sided sheets, correct only flat faces that point decisively
// away from their authored light direction. Smooth and one-sided edges
// can intentionally have opposing corner normals and keep their indices.
function alignSheets(data, nv) {
  const first = 16 + nv * stride * 4;
  const at = i => 16 + data.readUInt32LE(i) * stride * 4;
  const read = (v,i) => v.set(data.readFloatLE(i), data.readFloatLE(i+4), data.readFloatLE(i+8));
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), n = new Vector3();
  for (let i = first; i < data.length; i += 12) {
    const x = at(i), y = at(i+4), z = at(i+8);
    read(n,x+12);
    if (!n.lengthSq() || read(b,y+12).distanceToSquared(n) > 1e-10 ||
        read(c,z+12).distanceToSquared(n) > 1e-10) continue;
    read(a,x);
    const normal = read(c,z).sub(a).cross(read(b,y).sub(a)).normalize();
    if (normal.dot(n) >= -.75) continue;
    const index = data.readUInt32LE(i+4);
    data.writeUInt32LE(data.readUInt32LE(i+8),i+4);
    data.writeUInt32LE(index,i+8);
  }
}

export function encodeMesh(node, primitive, textures = false, coords = null, alpha = false) {
  const p = primitive.getAttribute('POSITION'), normals = primitive.getAttribute('NORMAL');
  const color = primitive.getAttribute('COLOR_0'), uv = primitive.getAttribute('TEXCOORD_0');
  const tags = primitive.getAttribute('TEXCOORD_1'), indices = primitive.getIndices();
  const mat = primitive.getMaterial(), factor = mat?.getBaseColorFactor() ?? [1, 1, 1, 1];
  if (primitive.getMode() !== 4 || primitive.listTargets().length || node.getSkin() ||
      (mat && ((!alpha && mat.getAlphaMode() !== 'OPAQUE') || mat.listExtensions().some(e =>
        !['KHR_materials_emissive_strength', 'KHR_materials_specular', 'KHR_materials_ior'].includes(e.extensionName)) ||
        (!textures && (mat.getNormalTexture() || mat.getEmissiveTexture() || mat.getOcclusionTexture() ||
        mat.getBaseColorTexture() || mat.getMetallicRoughnessTexture())))))
    throw Error('use an authored UE asset for unsupported textures, transparent, animated or non-triangle content: ' + node.getName());
  const transform = new Matrix4().fromArray(node.getWorldMatrix());
  const normalMatrix = new Matrix3().getNormalMatrix(transform);
  const nv = p.getCount(), ni = indices?.getCount() ?? nv;
  if (!nv || !ni || ni % 3 || !transform.determinant()) throw Error('invalid topology or transform');
  const data = Buffer.alloc(16 + 4 * (nv * stride + ni));
  data.write('KWM1');
  data.writeUInt32LE(nv, 4);
  data.writeUInt32LE(ni, 8);
  data.writeUInt32LE(stride, 12);
  let at = 16;
  const write = v => {
    if (!Number.isFinite(Math.fround(v))) throw Error('invalid mesh channel');
    data.writeFloatLE(v, at);
    at += 4;
  };
  const v = new Vector3(), scratch = [], tmp = [0, 0], base = [1, 1, 1, 1];
  const channels = coords ? [coords.channels[0],coords.channels[1]] : [uv,tags];
  for (let i = 0; i < nv; i++) {
    v.fromArray(p.getElement(i, scratch)).applyMatrix4(transform);
    write(-v.z * 100); write(v.x * 100); write(v.y * 100);
    if (normals) v.fromArray(normals.getElement(i, scratch)).applyNormalMatrix(normalMatrix);
    else v.set(0, 0, 0);
    write(-v.z); write(v.x); write(v.y);
    for (const attr of channels) {
      if (attr) attr.getElement(i, tmp);
      write(attr ? tmp[0] : 0); write(attr ? tmp[1] : 0);
    }
    if (color) color.getElement(i, base);
    for (let k = 0; k < 4; k++) write(factor[k] * (base[k] ?? 1));
  }
  const flipped = transform.determinant() < 0;
  for (let i = 0; i < ni; i++) {
    const n = flipped && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i;
    const index = indices?.getScalar(n) ?? n;
    if (!Number.isInteger(index) || index < 0 || index >= nv) throw Error('index outside mesh');
    data.writeUInt32LE(index, at);
    at += 4;
  }
  if (normals && mat?.getDoubleSided()) alignSheets(data,nv);
  return data;
}
