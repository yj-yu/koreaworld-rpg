// 20차: 이름판 떼기, 고르기, 칸 그리기는 public/traffic-ext/sign-wheel.js (번들 밖)
import * as THREE from '../three-ns.js';

// The 4 by 16 street sign cells keep their coordinates and UVs. On a small device
// the sheet starts at 1024 square, avoiding 16 MiB including mipmaps before packing.
export function buildRoadSignAtlas(lowSpec = false) {
  if (typeof document === 'undefined') return new THREE.CanvasTexture({ width: 1, height: 1 });
  const side = lowSpec ? 1024 : 2048;
  const t = Object.assign(new THREE.DataTexture(null, side, side, THREE.RGBAFormat), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  t.source.dataReady = false; t.needsUpdate = true;
  const q = t.userData.q = new Map();
  for (let i = 0; i < 64; i++) q.set(i, null); // plain blue until a name is written: a plate never shows a road of another district
  return t;
}

// The lettering, borders, numbers and arrows are all drawn in the original 512 by 128 units.
// A tile has its own canvas. The upload places it in the right row in both renderers.
export function paintRoadTile(ctx, value, draw) {
  const scale = ctx.canvas.width / 512;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (value) draw(ctx, 0, value[0], value[1], value[2]);
  else { ctx.fillStyle = '#004C97'; ctx.fillRect(0, 0, 512, 128); }
}
