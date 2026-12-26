// 서울 밖 작은 기차역의 역사를 가까이 갔을 때 꾸민다(번들 밖, sign-extras.js가 부름). 가장 가까운 역 하나만, 그리기 1번이다.
//   data 역 목록, house 모양, sign 이름판, mesh 도구. 자료와 추정은 scripts/bake-small-stations.mjs 머리말에.
import { loadStations } from './data.js';
import { buildHouse } from './house.js';
import { paintSign, SIZE } from './sign.js';
export const SHOW = 650, KEEP = 750, EVERY = 600;

/** 가장 가까운 꾸밀 역 번호. 이미 보이는 역은 KEEP까지 둔다 */
export function nearestHouse(stations, x, z, now = -1) {
  let best = -1, bd = SHOW; stations.forEach((s, i) => { if (!s.house) return; const d = Math.hypot(s.x - x, s.z - z) - (i === now ? KEEP - SHOW : 0); if (d < bd) { bd = d; best = i; } }); return best;
}
export function createSmallStations({ THREE }, scene, heightAt, { load = loadStations, canvas = () => Object.assign(document.createElement('canvas'), { width: SIZE[0], height: SIZE[1] }), pos = () => globalThis.__game?.st?.pos } = {}) {
  let stations = null, dead = false, mesh = null, ctx = null, tex = null, now = -1, base = NaN, timer = 0; const stats = { shown: '', triangles: 0 };
  const ground = (x, z) => { const h = heightAt(x, z); return Number.isFinite(h) ? h : 0; }, floor = P => { let y = Infinity; for (let i = 0; i < P.length; i += 2) y = Math.min(y, ground(P[i], P[i + 1])); return y; };
  function make() {
    const c = canvas(); ctx = c.getContext('2d'); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: .72, metalness: .05 })); mesh.name = 'small-station'; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
  }
  function show(i, y) {
    const s = stations[i], g = buildHouse(s, y, ground), G = new THREE.BufferGeometry(); if (!mesh) make();
    G.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2)); G.setIndex(g.ix); G.computeVertexNormals(); G.computeBoundingSphere();
    mesh.geometry.dispose(); mesh.geometry = G; mesh.visible = true; if (now !== i) { paintSign(ctx, s.name, s.en); tex.needsUpdate = true; } now = i; base = y; stats.shown = s.name; stats.triangles = g.ix.length / 3;
  }
  function tick() {
    const p = pos(); if (dead || !stations || !p) return; const i = nearestHouse(stations, p.x, p.z, now);
    if (i < 0) { if (mesh) mesh.visible = false; now = -1; stats.shown = ''; return; }
    // 땅은 나중에 자세해진다: 바닥이 달라지면 다시 놓는다
    const y = floor(stations[i].house.P); if (i !== now || Math.abs(y - base) > .05) show(i, y);
  }
  const ready = load().then(s => { stations = s; if (!dead) { tick(); timer = setInterval(tick, EVERY); } });
  return { stats, tick, ready, get mesh() { return mesh; }, dispose() { dead = true; clearInterval(timer); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); tex.dispose(); mesh = null; } } };
}
