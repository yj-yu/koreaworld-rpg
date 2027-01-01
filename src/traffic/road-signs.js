// 20차: 이름판 떼기, 고르기, 칸 그리기는 public/traffic-ext/sign-wheel.js (번들 밖)
import * as THREE from '../three-ns.js';

// 아틀라스는 GPU에만 둔다(2048x2048 캔버스 16 MB를 들고 있지 않음, iOS에서는 캔버스도 GPU 메모리를 따로 잡는다).
// 칸은 512x128 작은 캔버스에 같은 좌표계(정수 평행이동)로 그려 그 자리에 올리므로 칸 안 픽셀은 큰 캔버스에 그리던 때와 같다.
export function buildRoadSignAtlas() {
  if (typeof document === 'undefined') return new THREE.CanvasTexture({ width: 1, height: 1 });
  const t = Object.assign(new THREE.DataTexture(null, 2048, 2048, THREE.RGBAFormat), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  t.source.dataReady = false; t.needsUpdate = true;
  const q = t.userData.q = new Map();
  for (let i = 0; i < 64; i++) q.set(i, null); // plain blue until a name is written: a plate never shows a road of another district
  return t;
}
