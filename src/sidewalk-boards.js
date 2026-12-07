// [B11] 상가 앞 보도 A형 입간판 — 절차적 추정(실측 아님: 상호·문자 없음, 실제 위치 데이터 없음)
// 상가 띠 면(T53 결과, projecting-signs facesFromShop) 중 해시 30%: 면 위 해시 지점, 벽에서 1.1m 앞 보도에 길 쪽을 보게 세움
// 생략: 간판 바닥 네 모서리(±0.3·±0.25m)·중심이 차도(c≤5) 노면 + 0.3m 안 · 어느 건물 안 · 지형 미로딩. 색 = 그 면 상가 띠 색(instanceColor)
// 공용 street-props(target 'shop') · 판정 보조는 alley-pots segD 재사용. InstancedMesh 1개, Lambert, 셰이더 0
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStreetProps, pip, hash, gridIndex } from './street-props.js';
import { facesFromShop } from './projecting-signs.js';
import { segD } from './alley-pots.js';

export function placeBoards({ faces, roads, bAt, heightAt, hasTerrain }) {
  const S = [];
  for (const r of roads) if (r.c <= 5 && !r.bridge) for (let i = 1; i < r.pts.length; i++) S.push([...r.pts[i - 1], ...r.pts[i], r.w / 2 + 0.3]);
  const rAt = gridIndex(S, s => [Math.min(s[0], s[2]) - s[4], Math.min(s[1], s[3]) - s[4], Math.max(s[0], s[2]) + s[4], Math.max(s[1], s[3]) + s[4]]);
  const out = [];
  for (const f of faces) {
    const h = hash(f.ax + f.bx * 3, f.az + f.bz * 3);
    if (h > 0.3) continue;
    const t = 0.2 + h * 2, x = f.ax + (f.bx - f.ax) * t + f.nx * 1.1, z = f.az + (f.bz - f.az) * t + f.nz * 1.1;
    if ([[-.3, -.25], [.3, -.25], [-.3, .25], [.3, .25], [0, 0]].some(([o, w]) => { const px = x - f.nz * o + f.nx * w, pz = z + f.nx * o + f.nz * w; return rAt(px, pz).some(s => segD(px, pz, ...s) < s[4]) || bAt(px, pz).some(b => pip(px, pz, b.pts)); }) || !hasTerrain(x, z)) continue;
    out.push({ x, y: heightAt(x, z), z, yaw: Math.atan2(f.nx, f.nz), col: f.col });
  }
  return out;
}

export function createSidewalkBoards({ scene, heightAt, streamer, coll, isLowSpec }) {
  const panel = s => new THREE.BoxGeometry(0.5, 0.85, 0.03).rotateX(-s * 0.2).translate(0, 0.42, s * 0.08); // A형: 앞뒤 판 위에서 맞닿음
  const g = mergeGeometries([panel(1), panel(-1)].map(p => p.deleteAttribute('uv') && p.toNonIndexed()));
  const m = new THREE.Matrix4(), c = new THREE.Color();
  const props = createStreetProps({
    scene, streamer, coll, isLowSpec, name: 'sidewalk-boards', geometry: g, material: new THREE.MeshLambertMaterial(),
    maxCount: 1200, radius: [260, 160], move: 80, target: 'shop',
    compute: ({ roads, bAt, shop }) => placeBoards({ faces: facesFromShop(shop), roads, bAt, heightAt, hasTerrain: streamer.hasTerrainAt }),
    write: (p, i, mesh) => { mesh.setMatrixAt(i, m.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)); mesh.setColorAt(i, c.setRGB(...p.col)); },
  });
  props.mesh.setColorAt(0, c); // instanceColor 버퍼 maxCount로 미리 할당
  return { mesh: props.mesh, update: props.update, get boards() { return props.items; }, dispose: () => props.dispose() };
}
