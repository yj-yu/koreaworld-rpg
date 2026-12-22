// Outdoor tables in front of convenience stores (편의점 파라솔): plastic tables, chairs and a parasol on the pavement or forecourt in
//   front of a neighbourhood convenience store, where people sit with a drink or instant noodles. One of the most familiar Seoul street
//   scenes in the warm months; many stores leave them out all year.
//   Who: the real shops of the chunk (streamer.shopsAt) whose name is a convenience store (chain names or 편의점); about 55 % of them
//   (hash per store, an estimate). Parasols are plain (no chain print), colours from four common plain colours.
//   Where: the street face of the building that holds the shop point (shop-ac.js frontFace), sets 2.6 m apart along the face around the
//   shop point, only where 0.7 to 3.8 m in front of the wall is free ground (a walking strip stays) and not at a crossing landing (no road, building or baked solid furniture); 1 to 3 sets
//   by how many fit. In heavy rain or snow the parasols are folded (closed canopy).
//   Drawing: one instanced mesh (vertex colours; the instance colour tints only the canopy), +1 draw call within R.
//   Tables are solid (collider extra). Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { hash, isBldg, pip } from './alley-life.js';
import { atPorch, frontFace, trackShopFurniture } from './shop-ac.js';
const R = 180, MAX = 240;
export const isConv = name => /^(CU(?![A-Za-z])|GS25|GS 25|세븐일레븐|7-?ELEVEN|이마트24|emart24|미니스톱|씨스페이스|스토리웨이)|편의점/i.test(String(name || '').trim());
const lin = c => c.map(v => v ** 2.2);
export const CANOPY = [lin([.16, .45, .3]), lin([.16, .32, .62]), lin([.72, .16, .14]), lin([.9, .9, .88])];
function furnitureGeometry(THREE) {
  const P = [], C = [], I = [], T = [];
  const add = (g, x, y, z, c, ry = 0, tint = 0) => { const n = g.index ? g.toNonIndexed() : g; if (ry) n.rotateY(ry); n.translate(x, y, z); const p = n.attributes.position.array, o = P.length / 3; for (let i = 0; i < p.length; i++) P.push(p[i]); for (let i = 0; i < p.length / 3; i++) { C.push(...c); T.push(tint); I.push(o + i); } if (n !== g) g.dispose(); n.dispose(); };
  const B = (w, h, d, x, y, z, c, ry) => add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, c, ry);
  const tab = lin([.93, .93, .9]), leg = lin([.85, .85, .83]), chair = lin([.9, .9, .88]), pole = lin([.75, .75, .74]), base = lin([.25, .25, .27]);
  // table 0.8 m square, 0.72 m high, four legs; parasol pole through the middle on a weighted base
  B(.8, .04, .8, 0, .7, 0, tab);
  for (const a of [-.35, .35]) for (const b of [-.35, .35]) B(.04, .7, .04, a, 0, b, leg);
  B(.4, .08, .4, 0, 0, 0, base);
  add(new THREE.CylinderGeometry(.022, .022, 2.3, 6), 0, 1.15, 0, pole);
  // four stacking chairs, backs out
  for (let k = 0; k < 4; k++) {
    const ry = k * Math.PI / 2, s = Math.sin(ry), c = Math.cos(ry), d = .62;
    B(.44, .04, .42, s * d, .42, c * d, chair, ry);
    B(.44, .42, .04, s * (d + .2), .46, c * (d + .2), chair, ry);
    for (const a of [-.19, .19]) for (const b of [-.18, .18]) B(.035, .42, .035, s * (d + b) + c * a, 0, c * (d + b) - s * a, chair, ry);
  }
  // canopy: an eight sided low cone 2.2 m across, rim at 2.05 m, both sides drawn (two cones, one turned inside out); the only part
  //   tinted by the instance colour (aTint 1); folded in the shader into a slim 1 m sleeve (uFold)
  const cone = new THREE.CylinderGeometry(.04, 1.1, .38, 8, 1, true);
  add(cone.clone(), 0, 2.24, 0, [1, 1, 1], 0, 1);
  const inner = cone.clone(); inner.scale(-1, 1, 1); add(inner, 0, 2.235, 0, [1, 1, 1], 0, 1); cone.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aTint', new THREE.Float32BufferAttribute(T, 1));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

export function createConvTables({ THREE }, scene) {
  const o3 = new THREE.Object3D(), col = new THREE.Color();
  let furn = null;
  const uFold = { value: 0 };
  function place(g, own, rows) {
    const coll = g.streamer.collider;
    const out = [], why = scene.userData.convTables ||= { stores: 0, noFace: 0, noRoom: 0, sets: 0 };
    const free = (x, z) => coll.kindAt(x, z) !== 1 && !coll.hits?.({ x, z }, .05) && g.coverAt?.(x, z) !== 3, isRoad = (x, z) => coll.kindAt(x, z) === 1;
    const yAt = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 ? y : g.heightAt(x, z); };
    for (const s of rows) {
      const [x, z, , , name] = s;
      if (!isConv(name)) continue;
      const seed = Math.round(x * 10) * 7919 + Math.round(z * 10);
      if (hash(seed, 81) >= .55) continue;
      if (coll.warmAt && coll.warmAt(x, z, .4) === false) return null;
      const b = own.find(o => isBldg(o) && x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
      if (!b) continue;
      const f = frontFace(b.pts, x, z, free, isRoad);
      why.stores++;
      if (!f) { why.noFace++; continue; }
      const [ax, az, ux, uz, nx, nz, t0, L] = f, c = Math.floor(hash(seed, 82) * 4);
      let n = 0;
      for (const dt of [0, 2.6, -2.6, 5.2, -5.2]) {
        if (n >= 3) break;
        const t = t0 + dt;
        if (t < 1 || t > L - 1) continue;
        const cx = ax + ux * t + nx * 1.9, cz = az + uz * t + nz * 1.9;
        if (atPorch(b, cx, cz, 1.1)) continue; // include the open parasol
        // set centre 1.9 m out; the band 0.7 to 3.05 m out, 1.8 m wide, must be free ground
        let ok = true;
        for (let e = .7; e <= 3.05 && ok; e += .45) for (const a of [-.9, 0, .9]) { const px = ax + ux * (t + a) + nx * e, pz = az + uz * (t + a) + nz * e; if (!free(px, pz)) { ok = false; break; } }
        // and a walking strip left beyond it (free at 3.8 m), not over a crossing landing (zebra paint on the road within 4 m out)
        for (const a of [-.9, .9]) { const px = ax + ux * (t + a) + nx * 3.8, pz = az + uz * (t + a) + nz * 3.8; if (!free(px, pz)) ok = false; }
        for (let e = 3.4; e <= 8 && ok; e += .8) { const px = ax + ux * t + nx * e, pz = az + uz * t + nz * e; if (coll.kindAt(px, pz) === 1 && coll.sidewalkAt(px, pz, 2) > -1e8) ok = false; }
        if (!ok) continue;
        const y = yAt(cx, cz);
        if (Math.abs(yAt(cx + nx, cz + nz) - y) > .25 || out.some(q => (q[0] - cx) ** 2 + (q[2] - cz) ** 2 < 5)) continue;
        const r = .42, pts = new Float32Array([cx - r, cz - r, cx + r, cz - r, cx + r, cz + r, cx - r, cz + r]);
        out.push([cx, y, cz, Math.atan2(nx, nz) + (hash(seed, 83 + n) - .5) * .3, c, { pts, x0: cx - r, z0: cz - r, x1: cx + r, z1: cz + r, top: y + .74, convTable: 1 }]);
        n++; why.sets++;
      }
      if (!n) why.noRoom++;
    }
    return out;
  }
  function draw(visible) {
    if (!furn) {
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      mat.onBeforeCompile = sh => {
        sh.uniforms.uFold = uFold;
        sh.vertexShader = 'attribute float aTint;\nuniform float uFold;\n' + sh.vertexShader
          .replace('#include <color_vertex>', 'vColor = vec4(1.0);\n#ifdef USE_COLOR\nvColor.rgb *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= mix(vec3(1.), instanceColor.rgb, aTint);\n#endif')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fk = uFold * aTint;\ntransformed.xz *= mix(1., .1, fk);\ntransformed.y = mix(transformed.y, 2.43 - (2.43 - transformed.y) * 2.6, fk);');
      };
      mat.customProgramCacheKey = () => 'conv-tables-tint';
      furn = new THREE.InstancedMesh(furnitureGeometry(THREE), mat, MAX); furn.name = 'conv-tables'; furn.frustumCulled = false; furn.castShadow = true;
      furn.setColorAt(0, col.set(1, 1, 1));
    }
    let n = 0;
    for (const [x, y, z, yaw, c] of visible) {
      o3.position.set(x, y - .01, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
      furn.setMatrixAt(n, o3.matrix); furn.setColorAt(n++, col.setRGB(...CANOPY[c]));
    }
    furn.count = n;
    if (n) {
      for (const a of [furn.instanceMatrix, furn.instanceColor]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
      if (!furn.parent) scene.add(furn);
    } else furn.removeFromParent();
  }
  return trackShopFurniture({
    radius: R, max: MAX, place, draw,
    onTick(g) {
      uFold.value = /rain|snow|storm|shower/i.test(String(g.weather?.mode || '')) ? 1 : 0;
    },
    dispose() {
      if (!furn) return;
      furn.removeFromParent(); furn.geometry.dispose(); furn.material.dispose(); furn.dispose?.();
    },
  });
}
