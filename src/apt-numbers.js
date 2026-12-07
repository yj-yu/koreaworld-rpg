// [B13] 아파트 측벽 동 번호 'NNN동' — 절차적 추정(실제 동 번호 아님: 건물 위치 해시로 101~120)
// 대상: collider 건물 중 옥상 − 지반 30m 이상, 가장 긴 변 축 길이 ≥ 폭 × 2(판상형)·폭 8~25m
// 위치: 측벽(긴 축과 거의 직각인 10m 이상 변 — 판상형에선 사실상 양끝 측벽) 옥상 3.5m 아래 중앙, 벽에서 0.08m 앞. 앞 3m가 그 높이보다 높은 다른 건물 안이면 생략
// 글자: 런타임 캔버스 아틀라스 1장(0~9·동). 인스턴스 = 글자 1개, 글자는 per-instance morph로 11개 사각형 중 하나만 펼침 — 커스텀 셰이더 없음
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStreetProps, pip, hash } from './street-props.js';

const G = 11;
export function placeNumbers({ own, bAt, heightAt }) {
  const out = [];
  for (const b of own) {
    if (b.tank || b.bx !== undefined || b.top - heightAt(b.x0, b.z0) < 30) continue;
    const P = b.pts, n = P.length / 2, E = [];
    let L = 0, u, s = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = [P[i * 2], P[i * 2 + 1], P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]]; e[4] = Math.hypot(e[2], e[3]); s += e[0] * e[3] - e[1] * e[2]; E.push(e); if (e[4] > L) { L = e[4]; u = e; } }
    const ux = u[2] / L, uz = u[3] / L, pa = E.map(e => e[0] * ux + e[1] * uz), pw = E.map(e => e[1] * ux - e[0] * uz), lo = Math.min(...pa), hi = Math.max(...pa), W = Math.max(...pw) - Math.min(...pw);
    if (hi - lo < 2 * W || W < 8 || W > 25) continue;
    const num = 101 + (hash(b.x0, b.z0) * 20 | 0), y = b.top - 4.8;
    for (const [x0, z0, dx, dz, l] of E) {
      const mx = x0 + dx / 2, mz = z0 + dz / 2, sg = s < 0 ? -1 : 1, nx = dz / l * sg, nz = -dx / l * sg;
      if (l < 10 || Math.abs(dx * ux + dz * uz) > 0.35 * l || bAt(mx + nx * 3, mz + nz * 3).some(o => o !== b && o.top > y && pip(mx + nx * 3, mz + nz * 3, o.pts))) continue;
      [...String(num), 10].forEach((g, k, D) => { const o = (k - D.length / 2 + 0.5) * 1.7; out.push({ x: mx + nx * 0.08 + nz * o, y, z: mz + nz * 0.08 - nx * o, yaw: Math.atan2(nx, nz), g: +g }); });
    }
  }
  return out;
}

export function createAptNumbers({ scene, heightAt, streamer, coll, isLowSpec }) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = 64 * G; cv.height = 96;
  c.fillStyle = '#fff'; c.font = 'bold 84px sans-serif';
  for (let k = 0; k < G; k++) c.fillText(k < 10 ? k : '동', 64 * k + 8, 82, 48); // 칸(64px) 안 8~56px로 폭 제한('동'도 칸을 넘지 않게)
  const tex = new THREE.CanvasTexture(cv); // 흰 글자라 색공간 무관
  // 11개 글자 사각형(uv = 아틀라스 k칸) 병합 → 위치는 원점으로 접고 morph k가 k번 사각형만 펼침
  const geo = mergeGeometries([...Array(G)].map((_, k) => { const g = new THREE.PlaneGeometry(1.7, 2.6), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, (k + u.getX(i)) / G); return g; }));
  const p = geo.attributes.position;
  geo.morphAttributes.position = [...Array(G)].map((_, k) => new THREE.BufferAttribute(p.array.map((v, i) => (i / 12 | 0) === k ? v : 0), 3));
  p.array.fill(0); geo.morphTargetsRelative = true;
  const m = new THREE.Matrix4(), mo = { morphTargetInfluences: Array(G).fill(0) };
  const props = createStreetProps({
    scene, streamer, coll, isLowSpec, name: 'apt-numbers', geometry: geo, material: new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, color: 0x33415c }),
    maxCount: 800, radius: [700, 350], move: 120, target: 'coll',
    compute: ({ coll: own, bAt }) => placeNumbers({ own, bAt, heightAt }),
    write: (q, i, mesh) => { mesh.setMatrixAt(i, m.makeRotationY(q.yaw).setPosition(q.x, q.y, q.z)); mo.morphTargetInfluences.fill(0)[q.g] = 1; mesh.setMorphAt(i, mo); },
  });
  props.mesh.count = 800; props.mesh.setMorphAt(0, mo); props.mesh.count = 0;
  return { mesh: props.mesh, update: props.update, get items() { return props.items; }, dispose: () => { props.dispose(); tex.dispose(); } };
}
