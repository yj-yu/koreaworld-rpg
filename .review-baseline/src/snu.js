// 서울대 관악캠퍼스: gwanak-rpg에서 내보낸 에셋(public/snu/*.glb)을 실제 자리에 놓는다
// 캠퍼스에서 2.5 km 안으로 들어오면 그때부터 받는다 (첫 화면 무게를 늘리지 않게)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt } from './world.js';

export function snuFootprints(snu) {
  // 충돌·이름표용 건물 바닥 (city 좌표)
  const out = [];
  for (const a of snu.b) {
    const h = a[0], name = a[1], n = (a.length - 2) / 2;
    const pts = new Float32Array(n * 2); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { const x = a[2 + i * 2], z = a[3 + i * 2]; pts[i * 2] = x; pts[i * 2 + 1] = z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); cx += x; cz += z; }
    out.push({ pts, x0, z0, x1, z1, top: heightAt(cx / n, cz / n) + h + 1, name });
  }
  return out;
}

// 나무·풀 카드: 내보낼 때 잘라 내기(alphaTest)가 빠졌다. 그림에 투명한 곳이 있으면 다시 켠다
const alphaOf = new WeakMap();
function hasAlpha(img) {
  if (alphaOf.has(img)) return alphaOf.get(img);
  let r = false;
  try {
    const c = document.createElement('canvas'), w = Math.min(64, img.width), h = Math.min(64, img.height);
    c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data;
    let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 128) clear++;
    r = clear > d.length / 4 * 0.02;
  } catch (e) { /* 못 읽으면 그대로 */ }
  alphaOf.set(img, r); return r;
}
function fixCutout(m) {
  const img = m.map.image;
  if (!img || m.transparent || m.alphaTest > 0) return;
  if (hasAlpha(img)) { m.alphaTest = 0.5; m.side = 2; m.needsUpdate = true; }
}

const leafMat = new THREE.MeshStandardMaterial({ color: 0x3d5c2c, roughness: 1, flatShading: true });
function cardToTree(o) {
  o.geometry.computeBoundingBox();
  const b = o.geometry.boundingBox, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z, 0.5), h = Math.max(b.max.y - b.min.y, 0.5);
  const geo = new THREE.IcosahedronGeometry(0.5, 0);
  geo.scale(w * 0.9, h * 0.85, w * 0.9);
  geo.translate((b.min.x + b.max.x) / 2, b.min.y + h * 0.55, (b.min.z + b.max.z) / 2);
  o.geometry = geo; o.material = leafMat;
  o.castShadow = true; o.receiveShadow = true;
}

// 같은 재질의 메쉬를 150 m 칸마다 하나로 합친다 (캠퍼스 메쉬 3,200여 개 → 그리기 호출 수백 번)
function toFloat(geo, m) {
  const g = new THREE.BufferGeometry();
  for (const k of Object.keys(geo.attributes)) {
    const a = geo.getAttribute(k), n = a.count, s = a.itemSize, arr = new Float32Array(n * s);
    for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) arr[i * s + c] = a.getComponent(i, c);
    g.setAttribute(k, new THREE.BufferAttribute(arr, s));
  }
  if (geo.index) g.setIndex(Array.from(geo.index.array));
  else { const idx = new Uint32Array(g.attributes.position.count); for (let i = 0; i < idx.length; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
  g.applyMatrix4(m);
  if (m.determinant() < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  return g;
}
function mergeByMaterial(sc) {
  sc.updateMatrixWorld(true);
  const groups = new Map(), drop = [];
  sc.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || Array.isArray(o.material)) return;
    for (let p = o.parent; p; p = p.parent) if (!p.visible) return;
    const geo = o.geometry; if (!geo.attributes.position) return;
    geo.computeBoundingSphere(); const c = geo.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
    const sig = Object.keys(geo.attributes).sort().map(k => k + geo.getAttribute(k).itemSize).join(',');
    const key = o.material.uuid + '|' + sig + '|' + Math.floor(c.x / 150) + ',' + Math.floor(c.z / 150);
    let gr = groups.get(key); if (!gr) groups.set(key, gr = { mat: o.material, items: [] });
    gr.items.push(o); drop.push(o);
  });
  const out = new THREE.Group(); let made = 0;
  for (const { mat, items } of groups.values()) {
    if (items.length === 1) continue;
    const merged = mergeGeometries(items.map(o => toFloat(o.geometry, o.matrixWorld)));
    if (!merged) continue;
    merged.computeBoundingSphere();
    const m = new THREE.Mesh(merged, mat); m.castShadow = m.receiveShadow = true; out.add(m); made++;
    for (const o of items) o.userData.merged = true;
  }
  for (const o of drop) if (o.userData.merged) o.parent.remove(o);
  // 남은 빈 그룹은 그대로 둔다 (변환만 있는 노드)
  sc.updateMatrixWorld(true);
  const keep = new THREE.Group(); keep.add(sc); keep.add(out);
  // 부모가 없을 때 구운 matrixWorld라 sc 자신의 변환까지 들어 있다: out은 그대로 둔다
  return { node: keep, made, merged: drop.filter(o => o.userData.merged).length };
}

export function makeSnu(scene, snu, onProgress) {
  const root = new THREE.Group();
  root.name = 'snu';
  root.position.set(snu.ox, snu.dy, snu.oz);
  root.scale.set(snu.sx, 1, snu.sz);
  scene.add(root);
  let poly = snu.poly, cx = 0, cz = 0;
  for (let i = 0; i < poly.length; i += 2) { cx += poly[i]; cz += poly[i + 1]; }
  cx /= poly.length / 2; cz /= poly.length / 2;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let started = false, loaded = 0;
  async function start() {
    started = true;
    const q = new URLSearchParams(location.search), only = q.get('snuonly'), lim = +(q.get('snu') ?? snu.files.length);
    const files = only != null ? [snu.files[+only]] : snu.files.slice(0, lim); // 시험용: ?snu=N 앞 N개만, ?snuonly=i 하나만
    for (const f of files) {
      try {
        const g = await loader.loadAsync('snu/' + f);
        // 여러 파일을 합친 GLB라 장면이 여럿이다: 전부 붙인다
        for (const sc of g.scenes) {
          sc.traverse(o => {
            if (!o.isMesh) return;
            // 게임 안내용 표시는 빼고, 그림을 잃은 나무 카드는 같은 자리·크기의 입체 나무로
            if (/quest-navigation/.test(o.name)) { o.visible = false; return; }
            const m0 = Array.isArray(o.material) ? o.material[0] : o.material;
            if (o.isInstancedMesh && m0.alphaTest > 0 && !m0.map && o.geometry.attributes.position.count <= 8) { cardToTree(o); return; }
            o.castShadow = true; o.receiveShadow = true;
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of ms) if (m.map) { m.map.anisotropy = 4; fixCutout(m); }
          });
          const r = mergeByMaterial(sc);
          console.log('snu merge', r.merged, 'meshes →', r.made);
          root.add(r.node);
        }
      } catch (e) { console.warn('snu', f, e); }
      onProgress?.(++loaded, files.length); console.log('snu loaded', f, performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) + 'MB' : '');
    }
  }
  return {
    root, center: new THREE.Vector3(cx, 0, cz),
    update(pos) { if (!started && Math.hypot(pos.x - cx, pos.z - cz) < 2500) start(); },
    get loaded() { return loaded; },
  };
}
