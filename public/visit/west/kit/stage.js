// The one mesh of a place in the west: everything that stands still and everything that moves, in one draw call. Each moving piece hangs on a bone of
// its own (stiff, as the guards of public/visit/guards.js), so that a frame writes a few matrices and never a vertex.
//   stage.still(build)          shapes in the world: build(S), S from public/visit/kit.js with S.board() and S.lamp()
//   stage.piece(name, build)    shapes round the origin of the piece; put(name, x, y, z, yaw, tip, roll, size) places them, hide(name) takes them away
import { solids } from '../../market-table.js';
import { rockOf } from './rock.js';
import { shareCorners } from './corners.js';

const LAMP = [-.5, 1, -.5, 1];          // a uv no picture has: this face gives light at night. Plain faces have -1

export function createStage(K, name, sheet = null) {
  const { THREE } = K, S = K.shapes(), pieces = new Map(), uNight = { value: 0 }, walls = []; let mesh = null, bones = null, skeleton = null, dirty = false, free = null;
  S.board = (key, x, y, z, w, h, turn = {}) => S.add(new THREE.PlaneGeometry(w, h), 0xffffff, x, y, z, { ...turn, uv: sheet.uv(key) });
  S.Box = THREE.BoxGeometry; S.Rock = rockOf(THREE); S.Rod = THREE.CylinderGeometry; S.Ball = THREE.SphereGeometry; S.Sheet = THREE.PlaneGeometry; S.Disc = THREE.CircleGeometry; S.Hoop = THREE.TorusGeometry;
  /** a box standing on y without its underside; run: one piece of a row along x, its ends touch the next */
  S.slab = (hex, x, y, z, w, h, d, run = false) => { const box = new THREE.BoxGeometry(w, h, d); box.setIndex([...box.index.array].filter((_, i) => { const side = i / 6 | 0; return side !== 3 && !(run && side < 2); })); return S.add(box, hex, x, y + h / 2, z); };
  S.lamp = (geometry, x, y, z, hex = 0xffd9a0) => S.add(geometry, hex, x, y, z, { uv: LAMP });

  const pos = new THREE.Vector3(), size = new THREE.Vector3(), turn = new THREE.Quaternion(), euler = new THREE.Euler(), M = new THREE.Matrix4();
  const slot = key => { const p = pieces.get(key); if (!p) throw new Error(`${name}: no piece ${key}`); return p.bone * 16; };

  const stage = {
    get mesh() { return mesh; }, get triangles() { return S.triangles; }, pieces,
    still(build) { build(S); return stage; },
    piece(key, build) { const from = S.triangles * 3; S.at(stage.x, stage.y, stage.z); build(S); pieces.set(key, { bone: pieces.size + 1, from, to: S.triangles * 3 }); return stage; },
    /** where the place is: pieces are drawn here before they are moved, so that big map coordinates do not make them tremble */
    centre(x, y, z) { Object.assign(stage, { x, y, z }); return stage; },
    /** an obstacle: a box w wide and d deep round x, z, turned by yaw, up to top. Set low for open space below a beam */
    wall(x, z, w, d, top, yaw = 0, { low, walkableRoof } = {}) {
      const c = Math.cos(yaw), s = Math.sin(yaw), P = [[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([a, b]) => [x + (c * a + s * b) / 2, z + (c * b - s * a) / 2]), X = P.filter((_, i) => !(i & 1)), Z = P.filter((_, i) => i & 1);
      walls.push({ pts: new Float32Array(P), x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top, low, walkableRoof }); return stage;
    },
    finish({ shadow = true } = {}) {
      stage.count = S.triangles; const plain = S.mesh('visit-' + name, { map: sheet?.map || null }), geo = plain.geometry, at = geo.attributes.position, n = at.count, o = plain.position;
      const index = new Uint8Array(n * 4), weight = new Uint8Array(n * 4); for (let i = 0; i < n; i++) weight[i * 4] = 255;
      for (const p of pieces.values()) for (let i = p.from; i < p.to; i++) { index[i * 4] = p.bone; at.setXYZ(i, at.getX(i) + o.x - stage.x, at.getY(i) + o.y - stage.y, at.getZ(i) + o.z - stage.z); }
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true));
      const uv = geo.attributes.uv; if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Int16Array(uv.array.map(v => Math.round(v * 32767))), 2, true));
      shareCorners(THREE, geo); const mat = plain.material; mat.side = THREE.DoubleSide; dress(mat, !!sheet);
      const list = Array.from({ length: pieces.size + 1 }, () => new THREE.Object3D()); skeleton = new THREE.Skeleton(list, list.map(() => new THREE.Matrix4())); skeleton.boneMatrices.fill(0);
      skeleton.computeBoneTexture(); skeleton.update = () => {}; bones = skeleton.boneMatrices; new THREE.Matrix4().toArray(bones, 0);
      mesh = new THREE.SkinnedMesh(geo, mat); mesh.name = plain.name; mesh.position.copy(o); mesh.bindMode = 'detached'; mesh.bind(skeleton, new THREE.Matrix4()); mesh.raycast = () => {};
      mesh.boundingSphere = geo.boundingSphere.clone(); mesh.boundingSphere.radius += 12; geo.boundingSphere = mesh.boundingSphere.clone(); mesh.castShadow = shadow; mesh.receiveShadow = true;
      free = solids(walls); K.show(mesh); skeleton.boneTexture.needsUpdate = true; return mesh;
    },
    put(key, x, y, z, yaw = 0, tip = 0, roll = 0, scale = 1) {
      const o = mesh.position; if (scale.length) size.set(...scale); else size.setScalar(scale);
      M.compose(pos.set(x - o.x, y - o.y, z - o.z), turn.setFromEuler(euler.set(tip, yaw, roll, 'YXZ')), size).toArray(bones, slot(key)); dirty = true;
    },
    /** the same with a direction in which the z axis of the piece points */
    aim(key, x, y, z, dx, dy, dz, scale = 1) {
      const o = mesh.position; turn.setFromUnitVectors(size.set(0, 0, 1), pos.set(dx, dy, dz).normalize()); size.setScalar(scale); M.compose(pos.set(x - o.x, y - o.y, z - o.z), turn, size).toArray(bones, slot(key)); dirty = true;
    },
    hide(key) { const i = slot(key); if (bones[i + 15]) { bones.fill(0, i, i + 16); dirty = true; } },
    step(night) { if (!mesh) return; uNight.value = night; if (dirty) { skeleton.boneTexture.needsUpdate = true; dirty = false; } },
    dispose() { free?.(); if (mesh) K.drop(mesh); skeleton?.dispose(); mesh = null; },
  };

  function dress(mat, pictured) {
    if (!pictured) return;
    mat.onBeforeCompile = s => {
      s.uniforms.uNight = uNight; s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader
        .replace('#include <map_fragment>', 'if(vMapUv.x>=-.1)diffuseColor*=texture2D(map,vMapUv);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vMapUv.x>-.6&&vMapUv.x<-.4)totalEmissiveRadiance+=diffuseColor.rgb*(.25+3.2*uNight);else if(vMapUv.x>=-.1)totalEmissiveRadiance+=diffuseColor.rgb*uNight*.14;');
    };
    mat.customProgramCacheKey = () => 'visit-west';
  }
  return stage;
}
