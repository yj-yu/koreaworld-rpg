// Stickers and bills on streetlight poles. Seoul lamp posts carry a layer of small stuck-on bills (loan and moving-service stickers,
//   flyers), scraped-off paper and tape left after district crews clear them, and the odd "no bills" notice. They sit at hand height,
//   between the foot collar and the first band (0.85 to 1.65 m), wrapped around the post.
//   Which poles carry what (about 45 % of posts, one to three pieces each), the designs and heights are estimates. All text is made up
//   and generic: no brand, business name or phone number.
//   Where: on the streetlight posts the game places (__game.streetlights.lamps), on the shaft of the lamp model (app-ext/road-models.js
//   lampRadius), and not over its service hatch, which stands out from the shaft on the pavement side. Drawing: one instanced curved strip with a small canvas atlas (+1 draw call within R m).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player by itself.
import { uploadTransforms } from '../npc/instance-uploads.js';
import { lampRadius } from '../app-ext/road-models.js';
import { wearProp } from '../app-ext/prop-wear.js';
const R = 160, MAX = 900, CELLS = 8, P_POLE = .45;
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const postR = lampRadius;
const ARC = 1.5, CLEAR = 1.4; // a bill spans 1.5 rad (13 cm on the shaft); its middle stays 1.4 rad from the middle of the hatch
// lamp yaw -> where a bill goes for its share u (0..1) of the free part of the shaft; the hatch is on the model's -X side
export const billAngle = (yaw, u) => yaw - Math.PI / 2 + CLEAR + u * (Math.PI * 2 - 2 * CLEAR);
// pieces on one post: [cell, y (centre), height, width (m), angle around the post]
export function piecesOf(seed) {
  const r = k => hash(seed, 500 + k);
  if (r(0) >= P_POLE) return [];
  const n = 1 + Math.floor(r(1) * 3), out = [];
  for (let i = 0; i < n; i++) {
    const cell = Math.floor(r(2 + i) * CELLS), h = cell === 7 ? .08 : .12 + r(5 + i) * .1;
    out.push([cell, .85 + h / 2 + r(8 + i) * (.8 - h), h, cell === 7 ? .05 : .09 + r(11 + i) * .06, r(14 + i) * Math.PI * 2]);
  }
  return out;
}

export function drawStickerAtlas(cv) { const steps = stickerSteps(cv); for (let s = steps.next(); !s.done; s = steps.next()) if (s.value === false) return false; return true; }
// One cell at a time: the first Korean words drawn in a canvas made one frame wait 65 ms (cloud profile, Gangnam).
export function* stickerSteps(cv) {
  cv.width = 512; cv.height = 256; const g = cv.getContext('2d'); if (!g) return yield false;
  g.clearRect(0, 0, 512, 256);
  const T = (s, px, wt, col, x, y, w = 110) => { g.fillStyle = col; g.font = `${wt} ${px}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, w); };
  const lines = (x, y0, y1, col) => { g.fillStyle = col; for (let y = y0; y < y1; y += 9) g.fillRect(x + 14, y, 70 + (y * 37 % 30), 4); };
  for (let k = 0; k < CELLS; k++) {
    g.save(); g.translate((k % 4) * 128, Math.floor(k / 4) * 128);
    if (k === 0) { g.fillStyle = '#f5d000'; g.fillRect(4, 4, 120, 120); T('급전', 34, '900', '#c4121a', 64, 40); T('당일 상담', 20, '800', '#1a1a1a', 64, 78); lines(0, 96, 118, '#333'); }
    else if (k === 1) { g.fillStyle = '#ffffff'; g.fillRect(4, 4, 120, 120); g.fillStyle = '#1f8a3a'; g.fillRect(4, 4, 120, 36); T('이삿짐', 28, '900', '#ffffff', 64, 23); T('용달 화물', 22, '800', '#1f8a3a', 64, 62); lines(0, 80, 118, '#555'); }
    else if (k === 2) { g.fillStyle = '#f1ece0'; g.beginPath(); g.moveTo(4, 4); g.lineTo(124, 4); g.lineTo(124, 70); for (let x = 124; x > 4; x -= 12) g.lineTo(x, 60 + (x * 13 % 30)); g.closePath(); g.fill(); T('원룸 임대', 22, '800', '#b22222', 64, 26); lines(0, 44, 60, '#666'); }
    else if (k === 3) { g.fillStyle = 'rgba(232,226,212,.75)'; for (let i = 0; i < 9; i++) g.fillRect(8 + (i * 29 % 100), 10 + (i * 47 % 100), 16 + (i * 7 % 18), 10 + (i * 11 % 14)); g.fillStyle = 'rgba(140,132,112,.5)'; g.fillRect(20, 50, 80, 20); }
    else if (k === 4) { g.fillStyle = '#ffffff'; g.fillRect(4, 4, 120, 120); g.strokeStyle = '#c8241c'; g.lineWidth = 6; g.strokeRect(10, 10, 108, 108); T('불법 광고물', 20, '900', '#c8241c', 64, 44); T('부착 금지', 24, '900', '#c8241c', 64, 78); }
    else if (k === 5) { g.fillStyle = '#ff6fa0'; g.fillRect(4, 4, 120, 120); T('OPEN', 34, '900', '#ffffff', 64, 42); T('오픈 이벤트', 18, '800', '#ffffff', 64, 80); }
    else if (k === 6) { g.fillStyle = '#e9f1ff'; g.fillRect(4, 4, 120, 120); g.fillStyle = '#2050a8'; g.fillRect(4, 90, 120, 34); T('과외', 36, '900', '#2050a8', 64, 46); T('수학 영어', 18, '800', '#ffffff', 64, 107); }
    else { g.fillStyle = 'rgba(205,200,182,.85)'; g.fillRect(14, 20, 100, 88); g.fillStyle = 'rgba(160,150,120,.6)'; g.fillRect(14, 20, 100, 10); }
    // dirt and fading on everything
    g.fillStyle = 'rgba(110,104,92,.18)'; g.fillRect(0, 84, 128, 44);
    g.restore();
    if (k < CELLS - 1) yield true;
  }
}

export function createPoleStickers({ THREE }, scene) {
  const G = () => globalThis.__game, o3 = new THREE.Object3D(), col = new THREE.Color();
  let mesh = null, tex = null, key = '', dead = 0, drawing = null, atlas = null, drawn = false;
  const ensure = () => {
    if (mesh) return true;
    if (!drawing) { // one cell a frame; the next look after the last one makes the mesh
      const steps = drawing = stickerSteps(atlas = document.createElement('canvas'));
      const go = () => { if (dead || drawing !== steps) return; const s = steps.next(); if (s.value === false) drawing = null; else if (s.done) drawn = true; else requestAnimationFrame(go); };
      go();
    }
    if (!drawn) return false;
    const cv = atlas;
    tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    // unit strip: radius 1, height 1, an ARC wide strip centred on +z; the instance scales x/z by the post
    //   radius and y by the piece height, and turns it to its angle. Instance colour r picks the atlas cell.
    const geo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true, -ARC / 2, ARC);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .1, roughness: .78, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    mat.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING_COLOR\nfloat pc=floor(instanceColor.r*8.+.5);vMapUv=(vec2(mod(pc,4.),1.-floor(pc/4.))+uv)/vec2(4.,2.);\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '');
    };
    mat.customProgramCacheKey = () => 'pole-stickers-v1';
    wearProp(mat, { plain: true, foot: false, rust: false, amount: .7 }); // and the street light after dark: they were black on a lit post
    mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.name = 'pole-stickers'; mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true;
    mesh.setColorAt(0, col.setRGB(0, 0, 0));
    return true;
  };
  function rebuild(px, pz) {
    const lamps = G()?.streetlights?.lamps;
    if (!lamps?.length || !ensure()) return false;
    let n = 0;
    for (const p of lamps) {
      if ((p.x - px) ** 2 + (p.z - pz) ** 2 > R * R || !Number.isFinite(p.y)) continue;
      let layer = 0;
      for (const [cell, y, h, , a] of piecesOf(Math.round(p.x * 10) * 7919 + Math.round(p.z * 10))) {
        if (n >= MAX) break;
        const r = postR(y) + .003 + layer++ * .0015;
        o3.position.set(p.x, p.y + y, p.z); o3.rotation.set(0, billAngle(p.yaw, a / (Math.PI * 2)), 0); o3.scale.set(r, h, r); o3.updateMatrix();
        mesh.setMatrixAt(n, o3.matrix); mesh.setColorAt(n++, col.setRGB(cell / CELLS, 0, 0));
      }
    }
    mesh.count = n;
    if (n) uploadTransforms(mesh, n);
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    return true;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos;
    if (!P) return;
    const k = Math.round(P.x / 40) + ',' + Math.round(P.z / 40) + ',' + (g.streetlights?.version | 0);
    if (k === key) return;
    key = rebuild(P.x, P.z) ? k : '';
  }, 1000);
  return {
    get count() { return mesh?.count || 0; },
    dispose() { dead = 1; clearInterval(tick); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } tex?.dispose(); },
  };
}
