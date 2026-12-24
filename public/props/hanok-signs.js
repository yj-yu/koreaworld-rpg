// Name boards of the shops in the Gyeongju hanok lanes (Hwangnidan-gil and Gyochon): a plaque over each front and a leaning board beside its door,
// one instanced mesh, one picture. hanok-lanes.js hands over the fronts it placed and loads this file only when there are some. The words say what
// is sold, not who sells it: no real shop is named, and which front gets which word is a guess from the kind of place on the map.
export const WORDS = [
  ['한복 대여', '기념품', '소품 가게', '작은 책방', '흑백 사진', '도자기 공방'],
  ['찻집', '커피', '디저트', '전통차', '빵 굽는 집', '팥빙수'],
  ['손칼국수', '한정식', '비빔밥', '떡갈비', '순두부', '밥집'],
];
export const COLS = 3, ROWS = 6, MAX = 160;
const STYLE = [['#3a2618', '#f0e4c8'], ['#e9e0cc', '#2a211a'], ['#24332c', '#efe6cf'], ['#5a3a22', '#fff4dc'], ['#d8c8a4', '#4a1f16'], ['#1f2226', '#e8dcc0']];
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
/** Two boards for every front: { x, y, z, yaw, tilt, w, h, cell } */
export function boards(placed) {
  const out = [];
  for (const it of placed) {
    if (it.sg === undefined || out.length + 2 > MAX) continue;
    const kind = it.sg % 3, row = Math.floor(hash(Math.round(it.x * 5), Math.round(it.z * 5)) * ROWS) % ROWS, cell = row * COLS + kind, nx = it.nx, nz = it.nz, yaw = Math.atan2(nx, nz);
    out.push({ x: it.x + nx * .045, y: it.y, z: it.z + nz * .045, yaw, tilt: 0, w: it.s[2], h: it.s[1], cell });
    const sd = hash(row, Math.round(it.x)) < .5 ? -1 : 1, a = sd * (it.s[2] * .5 + .35);
    out.push({ x: it.x + nx * .75 + nz * a, y: it.g + .42, z: it.z + nz * .75 - nx * a, yaw, tilt: -.2, w: .98, h: .42, cell });
  }
  return out;
}
export function create(o, THREE) {
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 512; const c = cv.getContext('2d'), W = cv.width / COLS, H = cv.height / ROWS;
  for (let k = 0; k < COLS; k++) for (let r = 0; r < ROWS; r++) {
    const [bg, fg] = STYLE[(r + k * 2) % STYLE.length], x = k * W, y = r * H; c.fillStyle = bg; c.fillRect(x, y, W, H);
    c.globalAlpha = .12; for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#000' : '#fff'; c.fillRect(x, y + H * hash(i, r + k * 9), W, 1 + 2 * hash(r, i)); } c.globalAlpha = 1;
    c.strokeStyle = fg; c.lineWidth = 3; c.globalAlpha = .55; c.strokeRect(x + 8, y + 8, W - 16, H - 16); c.globalAlpha = 1;
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const t = WORDS[k][r]; let s = 54; do { c.font = `700 ${s}px "Nanum Myeongjo","Noto Serif KR","Apple SD Gothic Neo","Noto Sans KR",serif`; s -= 3; } while (c.measureText(t).width > W - 48 && s > 20);
    c.fillText(t, x + W / 2, y + H / 2 + 3);
  }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = 'srgb'; map.anisotropy = 4;
  const mat = new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0, side: THREE.DoubleSide }), geo = new THREE.PlaneGeometry(1, 1), cell = Object.assign(new THREE.BufferAttribute(new Float32Array(MAX), 1), { isInstancedBufferAttribute: true, meshPerAttribute: 1 }); // the bundle hands over few classes
  geo.setAttribute('cell', cell);
  const shift = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell;').replace('#include <uv_vertex>', `#include <uv_vertex>\n{vec2 q=vec2((uv.x+mod(cell,${COLS}.))/${COLS}.,1.-(floor(cell/${COLS}.+.01)+1.-uv.y)/${ROWS}.);vMapUv=q;vEmissiveMapUv=q;}`); };
  mat.onBeforeCompile = shift; mat.customProgramCacheKey = () => 'hanok-signs';
  const mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.name = 'hanok-signs'; mesh.count = 0; mesh.receiveShadow = true; o.scene.add(mesh);
  const M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  return {
    mesh,
    set(placed) { const B = boards(placed); mesh.count = B.length; B.forEach((b, i) => { mesh.setMatrixAt(i, M.compose(V.set(b.x, b.y, b.z), Q.setFromAxisAngle(UP, b.yaw).multiply(T.setFromAxisAngle(RX, b.tilt)), S.set(b.w, b.h, 1))); cell.setX(i, b.cell); }); mesh.instanceMatrix.needsUpdate = cell.needsUpdate = true; if (B.length) mesh.computeBoundingSphere(); mesh.visible = B.length > 0; },
    glow(g) { mat.emissiveIntensity = .55 * g; },
    dispose() { o.scene.remove(mesh); mesh.dispose(); geo.dispose(); mat.dispose(); map.dispose(); },
  };
}
