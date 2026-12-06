// 범용 근접 스트리밍 특화 구역 로더 (gwanak-rpg SNU · 향후 seoultech-rpg · UOS-rpg · knsu-rpg · 랜드마크 GLB 공용)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt, assetUrl } from './streamer.js';

export function zoneFootprints(zone) {
  const out = [];
  for (const a of zone.b || []) {
    const h = a[0], name = a[1], n = (a.length - 2) / 2;
    const pts = new Float32Array(n * 2);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, cx = 0, cz = 0;
    for (let i = 0; i < n; i++) {
      const x = a[2 + i * 2], z = a[3 + i * 2];
      pts[i * 2] = x; pts[i * 2 + 1] = z;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
      cx += x; cz += z;
    }
    out.push({ pts, x0, z0, x1, z1, top: heightAt(cx / n, cz / n) + h + 1, name });
  }
  return out;
}

const alphaOf = new WeakMap();
function hasAlpha(img) {
  if (alphaOf.has(img)) return alphaOf.get(img);
  let r = false;
  try {
    const c = document.createElement('canvas'), w = Math.min(64, img.width), h = Math.min(64, img.height);
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 128) clear++;
    r = clear > d.length / 4 * 0.02;
  } catch (e) { /* ignore */ }
  alphaOf.set(img, r); return r;
}
function fixCutout(m) {
  const img = m.map?.image;
  if (!img || m.transparent || m.alphaTest > 0) return;
  if (hasAlpha(img)) { m.alphaTest = 0.5; m.side = 2; m.needsUpdate = true; }
}

const leafMat = new THREE.MeshStandardMaterial({ color: 0x3d5c2c, roughness: 1, flatShading: true });
function cardToTree(o) {
  o.geometry.computeBoundingBox();
  const b = o.geometry.boundingBox;
  const w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z, 0.5), h = Math.max(b.max.y - b.min.y, 0.5);
  const geo = new THREE.IcosahedronGeometry(0.5, 0);
  geo.scale(w * 0.9, h * 0.85, w * 0.9);
  geo.translate((b.min.x + b.max.x) / 2, b.min.y + h * 0.55, (b.min.z + b.max.z) / 2);
  o.geometry = geo; o.material = leafMat;
  o.castShadow = true; o.receiveShadow = true;
}

function toFloat(geo, m) {
  const g = new THREE.BufferGeometry();
  for (const k of Object.keys(geo.attributes)) {
    const a = geo.getAttribute(k), n = a.count, s = a.itemSize, arr = new Float32Array(n * s);
    for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) arr[i * s + c] = a.getComponent(i, c);
    g.setAttribute(k, new THREE.BufferAttribute(arr, s));
  }
  if (geo.index) g.setIndex(Array.from(geo.index.array));
  else {
    const idx = new Uint32Array(g.attributes.position.count);
    for (let i = 0; i < idx.length; i++) idx[i] = i;
    g.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  g.applyMatrix4(m);
  if (m.determinant() < 0) {
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  }
  return g;
}

function mergeByMaterial(sc) {
  sc.updateMatrixWorld(true);
  const groups = new Map(), drop = [];
  sc.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || Array.isArray(o.material)) return;
    for (let p = o.parent; p; p = p.parent) if (!p.visible) return;
    const geo = o.geometry; if (!geo.attributes.position) return;
    geo.computeBoundingSphere();
    const c = geo.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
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
  sc.updateMatrixWorld(true);
  const keep = new THREE.Group(); keep.add(sc); keep.add(out);
  return { node: keep, made, merged: drop.filter(o => o.userData.merged).length };
}

export function createZoneManager(scene, zones, onStatus) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const entries = (zones || []).map(z => {
    const root = new THREE.Group();
    root.name = 'zone-' + z.id;
    root.position.set(z.ox || 0, z.dy || 0, z.oz || 0);
    root.scale.set(z.sx || 1, 1, z.sz || 1);
    scene.add(root);
    const poly = z.poly || [];
    let cx = z.ox || 0, cz = z.oz || 0;
    if (poly.length >= 2) {
      cx = 0; cz = 0;
      for (let i = 0; i < poly.length; i += 2) { cx += poly[i]; cz += poly[i + 1]; }
      cx /= poly.length / 2; cz /= poly.length / 2;
    }
    return {
      cfg: z, root, center: new THREE.Vector3(cx, 0, cz),
      radius: z.loadRadius || 2500, started: false, loaded: 0,
    };
  });

  async function loadZone(e) {
    e.started = true;
    const files = e.cfg.files || [];
    if (!files.length) return;
    onStatus?.(e.cfg, 0, files.length);
    for (const f of files) {
      try {
        const g = await loader.loadAsync(assetUrl((e.cfg.dir || e.cfg.id) + '/' + f));
        for (const sc of g.scenes) {
          sc.traverse(o => {
            if (!o.isMesh) return;
            if (/quest-navigation/.test(o.name)) { o.visible = false; return; }
            const m0 = Array.isArray(o.material) ? o.material[0] : o.material;
            if (o.isInstancedMesh && m0.alphaTest > 0 && !m0.map && o.geometry.attributes.position.count <= 8) { cardToTree(o); return; }
            o.castShadow = true; o.receiveShadow = true;
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of ms) if (m.map) { m.map.anisotropy = 4; fixCutout(m); }
          });
          const r = mergeByMaterial(sc);
          e.root.add(r.node);
        }
      } catch (err) {
        console.warn('zone', e.cfg.id, f, err);
      }
      onStatus?.(e.cfg, ++e.loaded, files.length);
    }
  }

  return {
    entries,
    update(pos) {
      for (const e of entries) {
        if (!e.started && Math.hypot(pos.x - e.center.x, pos.z - e.center.z) < e.radius) {
          loadZone(e);
        }
      }
    },
    get(id) { return entries.find(e => e.cfg.id === id); },
  };
}
