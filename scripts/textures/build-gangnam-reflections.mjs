// Bake four orthographic elevations looking out from the Gangnam intersection.
// The reflection shader projects onto these facades, not onto the ground below.
// Run: node scripts/textures/build-gangnam-reflections.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Vector3 } from 'three';
import sharp from 'sharp';
import { bakeStreetLight } from './street-irradiance.mjs';

const data = path => JSON.parse(readFileSync('public/' + path));
const { meta } = data('data/landmarks-meta.json');
const { landmarkDemY } = data('data/world-static.json');
const { origin } = data('chunks/manifest.json');
const centre = meta.find(site => site.id === 'gangnam-crossing');
const width = 1024, height = 256, verticalScale = 1.5; // 1024 m by 170.67 m per side
const size = width * height * 4;
const image = Buffer.alloc(size, 244), depth = new Float32Array(size).fill(Infinity);

// Coordinates are in the crossing's local axes. Each strip covers one
// outward half street. Reject geometry behind the camera and across alleys.
function triangle(a, b, c, band, map) {
  const side = band < 2 ? 0 : 2, along = 2 - side, sign = band % 2 ? -1 : 1;
  const ax = a[along], ay = a[1], bx = b[along], by = b[1], cx = c[along], cy = c[1];
  const det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(det) < 1e-6) return;
  const x0 = Math.max(0, Math.ceil(Math.min(ax,bx,cx) - .5));
  const x1 = Math.min(width - 1, Math.floor(Math.max(ax,bx,cx) - .5));
  const y0 = Math.max(0, Math.ceil(Math.min(ay,by,cy) - .5));
  const y1 = Math.min(height - 1, Math.floor(Math.max(ay,by,cy) - .5));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const u = ((x+.5-ax)*(cy-ay) - (y+.5-ay)*(cx-ax)) / det;
    const v = ((y+.5-ay)*(bx-ax) - (x+.5-ax)*(by-ay)) / det;
    const w = 1-u-v;
    if (Math.min(u,v,w) < -1e-6) continue;
    const d = sign * (w*a[side] + u*b[side] + v*c[side] - width/2);
    const i = (band*height+y)*width+x;
    if (d < 14 || d > 100 || d >= depth[i]) continue;
    depth[i] = d;
    let tone = 118;
    if (map) {
      const s = w*a[3] + u*b[3] + v*c[3], t = w*a[4] + u*b[4] + v*c[4];
      const col = Math.floor((s-Math.floor(s))*map.info.width);
      const row = Math.floor((t-Math.floor(t))*map.info.height);
      tone = map.data[row*map.info.width+col];
    }
    image[i] = Math.round((26 + .68*tone + Math.min(16,d*.195))/8)*8;
  }
}

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const rotation = new Matrix4().makeRotationY(-centre.ry);
const point = new Vector3();
let count = 0;
for (const site of meta) {
  if (!site.glb || site.id.endsWith('street')) continue;
  const x = (site.lon-centre.lon)*origin.kx, z = (centre.lat-site.lat)*origin.kz;
  if (!Number.isFinite(x+z) || Math.hypot(x,z) > 500) continue;
  const base = landmarkDemY[site.id] + (site.yOff || 0) - landmarkDemY[centre.id];
  if (!Number.isFinite(base)) throw Error(site.id);
  const scale = site.scale || 1;
  const world = rotation.clone().multiply(new Matrix4().makeTranslation(x,base,z))
    .multiply(new Matrix4().makeRotationY(site.ry || 0)).scale(new Vector3(scale,scale,scale));
  const doc = await io.read('public/' + site.glb);
  const maps = new Map();
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const matrix = world.clone().multiply(new Matrix4().fromArray(node.getWorldMatrix()));
    for (const primitive of node.getMesh().listPrimitives()) {
      const mat = primitive.getMaterial(), tex = mat?.getBaseColorTexture();
      const position = primitive.getAttribute('POSITION'), uv = primitive.getAttribute('TEXCOORD_0');
      const transform = mat?.getBaseColorTextureInfo()?.getExtension('KHR_texture_transform');
      if (transform?.getRotation()) throw Error('Rotated UVs in ' + site.id);
      const [su,sv] = transform?.getScale() || [1,1], [du,dv] = transform?.getOffset() || [0,0];
      if (tex && uv && !maps.has(tex)) {
        maps.set(tex,await sharp(tex.getImage()).removeAlpha().greyscale().raw().toBuffer({resolveWithObject:true}));
      }
      const vertices = Array.from({length:position.getCount()}, (_, i) => {
        point.fromArray(position.getElement(i,[])).applyMatrix4(matrix);
        const [s,t] = uv?.getElement(i,[]) || [0,0];
        return [width/2+point.x,height-16-point.y*verticalScale,width/2+point.z,s*su+du,t*sv+dv];
      });
      const ids = primitive.getIndices().getArray();
      for (let i=0; i<ids.length; i+=3) {
        for (let band=0; band<4; band++) triangle(vertices[ids[i]],vertices[ids[i+1]],vertices[ids[i+2]],band,maps.get(tex));
      }
    }
  }
  count++;
}
const atlas = await sharp(image,{raw:{width,height:4*height,channels:1}})
  .webp({quality:78,effort:6}).toBuffer();
writeFileSync('public/textures/gangnam_frontage.webp',atlas);
console.log('Gangnam reflected facades',count,'sites,',atlas.length,'bytes');

// Three height slices in the RGB channels, sampled in linear space.
const light = bakeStreetLight(depth,image,width,height,verticalScale);
const probes = await sharp(light.atlas,{raw:{width:light.size,height:light.size,channels:3}})
  .blur(1.35).webp({lossless:true,effort:6}).toBuffer();
writeFileSync('public/textures/gangnam_irradiance.webp',probes);
console.log('Gangnam daylight probes',probes.length,'bytes');
