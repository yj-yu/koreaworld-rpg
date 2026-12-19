import { Mabs, Msin, Mcos, Msqrt } from './math.js';
import * as THREE from '../three-ns.js';
import { getTrafficMeta } from '../props/streetlights.js';
import { segProj } from '../streamer.js';

// [BLDG-B] seoul-signal.glb Structure carries a fixed road-name blade '서울대로 / SEOUL-DAERO' (scripts/blender/gen_seoul_signal.py,
// 1.92 x 0.54 m at x 1.62, y 5.26) inside the box of the dynamic plate (traffic-road-signs 1.96 x 0.57 x 0.096 m), so it only showed
// where a plate is hidden: regional heads with no OSM name (gpu-a shots-1213-x, Gwangju Sangmu facing 90 degrees). Its triangles (all
// three corners inside that box) are dropped from the index; the clamps and hanger straps above stay. Returns the count dropped
export function stripSignBlade(geo) {
  const P = geo?.attributes?.position, I = geo?.index;
  if (!P || !I) return 0;
  const inBox = i => Mabs(P.getX(i) - 1.62) <= 0.99 && Mabs(P.getY(i) - 5.26) <= 0.29 && Mabs(P.getZ(i)) <= 0.06;
  const keep = [];
  for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!(inBox(a) && inBox(b) && inBox(c))) keep.push(a, b, c); }
  const n = (I.count - keep.length) / 3;
  if (n) geo.setIndex(keep);
  return n;
}

export function pickRoadSignIdx(x, z, yaw, signs = getTrafficMeta().roadSigns) {
  if (!signs?.length) return 0;
  const hasYaw = Number.isFinite(yaw), ax = hasYaw ? Mcos(yaw) : 0, az = hasYaw ? -Msin(yaw) : 0;
  let best = 0, bestS = Infinity;
  for (let i = 0; i < signs.length; i++) {
    const r = signs[i];
    for (let j = 2; j + 3 < r.length; j += 2) {
      const p = segProj(x, z, r[j], r[j + 1], r[j + 2], r[j + 3]), d = Msqrt(p[3]);
      let sc = d;
      if (hasYaw && d < 120 && p[4] > 1) sc -= Mabs((r[j + 2] - r[j]) * ax + (r[j + 3] - r[j + 1]) * az) / Msqrt(p[4]) * 45 * (1 - d / 120);
      if (sc < bestS) { bestS = sc; best = i; }
    }
  }
  return best;
}

// 교차로 도로명판 아틀라스(2048x2048, 512x128 칸 64개). 칸 내용은 지금 보이는 신호등 머리의 실제 도로명으로 바꿔 그립니다.
const RS_FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
export function drawRoadSignCell(ctx, i, ko, en, nums) {
  const ox = (i & 3) * 512, oy = (i >> 2) * 128;
  ctx.fillStyle = '#004C97';
  ctx.fillRect(ox, oy, 512, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(ox + 8, oy + 8, 496, 112, 8); else ctx.rect(ox + 8, oy + 8, 496, 112);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // nums === false: 교차로명판(화살표,번호 없음, 이름만 크게)
  if (nums !== false) for (const s of [-1, 1]) {
    const tip = ox + (s < 0 ? 22 : 490), mid = tip - s * 22, end = tip - s * 44;
    ctx.beginPath();
    ctx.moveTo(tip, oy + 64); ctx.lineTo(mid, oy + 46); ctx.lineTo(mid, oy + 56);
    ctx.lineTo(end, oy + 56); ctx.lineTo(end, oy + 72); ctx.lineTo(mid, oy + 72); ctx.lineTo(mid, oy + 82);
    ctx.closePath(); ctx.fill();
  }
  let tx0 = ox + (nums === false ? 26 : 70), tx1 = ox + (nums === false ? 486 : 442);
  if (nums) {
    ctx.font = `700 30px ${RS_FONT}`;
    ctx.fillText(String(nums[0]), ox + 92, oy + 64, 52);
    ctx.fillText(String(nums[1]), ox + 420, oy + 64, 52);
    tx0 = ox + 124; tx1 = ox + 388;
  }
  const cx = (tx0 + tx1) / 2, w = tx1 - tx0;
  ctx.font = `800 ${ko.length > 7 ? 40 : 50}px ${RS_FONT}`;
  ctx.fillText(ko, cx, en ? oy + 50 : oy + 66, w);
  if (!en) return;
  ctx.fillStyle = '#eef5ff';
  ctx.font = '700 25px "Noto Sans","Inter",Arial,sans-serif';
  ctx.fillText(en, cx, oy + 96, w);
}

// 아틀라스는 GPU에만 둔다(2048x2048 캔버스 16 MB를 들고 있지 않음, iOS에서는 캔버스도 GPU 메모리를 따로 잡는다).
// 칸은 512x128 작은 캔버스에 같은 좌표계(정수 평행이동)로 그려 그 자리에 올리므로 칸 안 픽셀은 큰 캔버스에 그리던 때와 같다.
export function buildRoadSignAtlas(signs) {
  if (typeof document === 'undefined') return new THREE.CanvasTexture({ width: 1, height: 1 });
  const t = Object.assign(new THREE.DataTexture(null, 2048, 2048, THREE.RGBAFormat), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  t.source.dataReady = false; t.needsUpdate = true;
  const q = t.userData.q = new Map();
  for (let i = 0; i < 64; i++) q.set(i, i < signs.length ? [signs[i][0], signs[i][1], null] : null);
  return t;
}
