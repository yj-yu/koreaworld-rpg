// No-smoking floor marks at Seoul subway exits. Since 2016 the pavement within 10 m of every Seoul subway exit is a no-smoking zone
//   (Seoul ordinance, fines from September 2016; Seoul Metropolitan Government press releases), and most exits carry a round sign
//   painted or stuck on the paving in front of the stairs. The mark here is generic (a crossed cigarette, 금연구역, 지하철 출입구 10m
//   이내), about 1 m across, 1.8 m in front of the stair mouth; the real marks differ by district, size and wear, and not every exit
//   still has one, so the design, size, spot and the 85 % share are estimates.
//   Where: in front of the street canopies the subway system draws (its glass mesh: instance matrices, mouth toward model -z), only on
//   pavement (collider sidewalk). Drawing: one instanced plane with a canvas texture (+1 draw call within R m), slightly worn.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player by itself.
import { uploadTransforms } from '../npc/instance-uploads.js';
const R = 100, MAX = 160, AHEAD = 4.7, SIZE = 1.05, SHARE = .85;
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// mark spot in front of a canopy at (x, z) whose model -z (the stair mouth) points along (-sin yaw, -cos yaw): [x, z]
export const markAt = (x, z, yaw, ahead = AHEAD) => [x - Math.sin(yaw) * ahead, z - Math.cos(yaw) * ahead];
// a step to the side where the yellow guide strip (2.35 m behind the paving edge) runs under the spot. edge(x, z) -> metres or null off the paving
export const offStrip = ([x, z], yaw, edge) => {
  const free = (a, b) => { const d = edge(a, b); return d != null && Math.abs(d - 2.35) > .7; };
  if (edge(x, z) == null || free(x, z)) return [x, z];
  for (const d of [1.05, -1.05]) { const a = x + Math.cos(yaw) * d, b = z - Math.sin(yaw) * d; if (free(a, b) && edge(a, b) > .7) return [a, b]; }
  return [x, z];
};
// does this exit get a mark (stable per spot)
export const hasMark = (x, z) => hash(Math.round(x * 4), Math.round(z * 4)) < SHARE;

export function drawMark(cv) {
  cv.width = 256; cv.height = 256; const g = cv.getContext('2d'); if (!g) return false;
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = '#f4f2ec'; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#c8241c'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.stroke();
  // cigarette with smoke, crossed out
  g.fillStyle = '#3a3a3a'; g.fillRect(62, 84, 112, 18); g.fillStyle = '#d68a2b'; g.fillRect(174, 84, 22, 18);
  g.strokeStyle = '#6b6b6b'; g.lineWidth = 4; g.beginPath(); g.moveTo(66, 80); g.bezierCurveTo(56, 64, 76, 56, 66, 40); g.stroke();
  g.strokeStyle = '#c8241c'; g.lineWidth = 12; g.beginPath(); g.moveTo(58, 52); g.lineTo(198, 132); g.stroke();
  g.fillStyle = '#c8241c'; g.font = '900 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('금연구역', 128, 160, 180);
  g.fillStyle = '#333333'; g.font = '700 18px sans-serif'; g.fillText('지하철 출입구 10m 이내', 128, 196, 170);
  // wear: scuffed patches where feet pass, worn more at the bottom edge
  for (let i = 0; i < 140; i++) {
    const a = Math.sin(i * 12.9898) * 43758.5453, r = a - Math.floor(a), b = Math.sin(i * 78.233) * 43758.5453, s = b - Math.floor(b);
    g.fillStyle = `rgba(120,116,108,${.18 + .3 * s})`; g.fillRect(20 + r * 216, 20 + s * 216 * (.5 + .5 * s), 3 + 9 * r, 2 + 5 * s);
  }
  return true;
}

export function createExitNoSmoke({ THREE }, scene) {
  const G = () => globalThis.__game, o3 = new THREE.Object3D(), M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  let mesh = null, tex = null, key = '', dead = 0, glass = null;
  const ensure = () => {
    if (mesh) return true;
    const cv = document.createElement('canvas'); if (!drawMark(cv)) return false;
    tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(SIZE, SIZE); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .05, roughness: .8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
    // the street light that the road and paving take after dark (streamer.setGroundFill, as prop-wear.js): without it the mark was a black disc
    mat.onBeforeCompile = sh => {
      const none = new THREE.Color(0); sh.uniforms.uStreetFill = { get value() { return G()?.streamer?.mats?.road?.emissive ?? none; } };
      sh.fragmentShader = 'uniform vec3 uStreetFill;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uStreetFill * min(diffuseColor.rgb / .17, vec3(1.));');
    };
    mat.customProgramCacheKey = () => 'exit-nosmoke-fill';
    mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.name = 'exit-nosmoke'; mesh.count = 0; mesh.receiveShadow = true;
    return true;
  };
  // the subway canopy glass: the instanced mesh whose geometry carries aRoof and whose material is see-through
  const findGlass = () => { if (glass?.parent) return glass; glass = null; scene.traverse(o => { if (!glass && o.isInstancedMesh && o.geometry?.attributes?.aRoof && o.material?.transparent) glass = o; }); return glass; };
  function rebuild(px, pz) {
    const g = G(), coll = g?.streamer?.collider, gl = findGlass();
    if (!coll?.sidewalkAt || !gl || !ensure()) return false;
    gl.updateMatrixWorld();
    let n = 0;
    for (let i = 0; i < gl.count && n < MAX; i++) {
      gl.getMatrixAt(i, M); M.premultiply(gl.matrixWorld); M.decompose(p, q, s);
      if (!s.x || (p.x - px) ** 2 + (p.z - pz) ** 2 > R * R || !hasMark(p.x, p.z)) continue;
      const yaw = e.setFromQuaternion(q, 'YXZ').y, ahead = markAt(p.x, p.z, yaw, AHEAD * Math.abs(s.z || 1));
      const [x, z] = offStrip(ahead, yaw, (x, z) => coll.sidewalkAt(x, z) > -1e8 ? coll.walkEdge?.(x, z) ?? null : null), y = coll.sidewalkAt(x, z);
      if (!(y > -1e8) || Math.abs(y - p.y) > 1.2) continue;
      o3.position.set(x, y + .015, z); o3.rotation.set(0, yaw + Math.PI + (hash(i, 7) - .5) * .12, 0); o3.updateMatrix();
      mesh.setMatrixAt(n++, o3.matrix);
    }
    mesh.count = n;
    if (n) uploadTransforms(mesh, n);
    mesh.computeBoundingSphere();
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    return true;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos;
    if (!P) return;
    const gl = findGlass(), k = Math.round(P.x / 40) + ',' + Math.round(P.z / 40) + ',' + (gl?.count | 0) + ',' + (gl?.instanceMatrix?.version | 0);
    if (k === key) return;
    key = rebuild(P.x, P.z) ? k : '';
  }, 1000);
  return {
    get count() { return mesh?.count || 0; },
    dispose() { dead = 1; clearInterval(tick); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } tex?.dispose(); },
  };
}
