// The made snow of the runs: one sheet of packed white that lies on the ground round the player and shows only where a run is mapped.
//   The natural snow of the weather lies thin and in patches under the trees; a resort covers its runs from November whatever the sky does.
//   One mesh, one small picture. The sheet stands on the lattice of the ground itself (10 m, cut along the same diagonal), so it lies on
//   every triangle of it and moving it on never makes the snow crawl. The heights are read a few rows at a time and the buffers are
//   kept: nothing is allocated after the start.
//   ESTIMATES: the width of a run (they are mapped as lines), the colour of the snow, that every run is covered.
export const CELL = 10, HALF = 36, WIDE = 46, LIFT = .05, PIC = 256, MOVE = 80;

/** runs: [{ pts }], pads: [[x, z, r]] of packed snow round the stations */
export function createSnow({ THREE, G, show, drop }, runs, pads = []) {
  const n = 2 * HALF + 1, size = 2 * HALF * CELL, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), high = new Float32Array(n * n), idx = new Uint16Array((n - 1) * (n - 1) * 6);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    pos[3 * k] = (i - HALF) * CELL; pos[3 * k + 2] = (j - HALF) * CELL; nor[3 * k + 1] = 1; uv[2 * k] = i / (n - 1); uv[2 * k + 1] = 1 - j / (n - 1);
  }
  const geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(nor, 3);
  geo.setAttribute('position', P); geo.setAttribute('normal', N); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const I = new THREE.BufferAttribute(idx, 1); geo.setIndex(I);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), size);
  const cv = document.createElement('canvas'); cv.width = cv.height = PIC; const g = cv.getContext('2d'), map = new THREE.CanvasTexture(cv); map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: .93, metalness: 0, envMapIntensity: .5, alphaMap: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'ski-snow'; mesh.receiveShadow = true; mesh.visible = false; mesh.raycast = () => {}; mesh.renderOrder = -1; show(mesh);
  let cx = NaN, cz = NaN, job = null, again = 0, rounds = 0, dead = false;
  // which runs come near the square at all
  const boxes = runs.map(r => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < r.pts.length; i += 2) { x0 = Math.min(x0, r.pts[i]); x1 = Math.max(x1, r.pts[i]); z0 = Math.min(z0, r.pts[i + 1]); z1 = Math.max(z1, r.pts[i + 1]); } return [x0, x1, z0, z1]; });
  function paint(ox, oz) {
    const k = PIC / size, h = size / 2 + WIDE; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, PIC, PIC);
    g.strokeStyle = g.shadowColor = '#fff'; g.lineWidth = WIDE * k * .78; g.shadowBlur = WIDE * k * .3; g.lineCap = g.lineJoin = 'round'; let any = false;
    runs.forEach((r, i) => {
      const b = boxes[i]; if (b[0] > ox + h || b[1] < ox - h || b[2] > oz + h || b[3] < oz - h) return; any = true;
      g.beginPath(); for (let q = 0; q < r.pts.length; q += 2) { const x = (r.pts[q] - ox + size / 2) * k, y = (r.pts[q + 1] - oz + size / 2) * k; if (q) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    });
    g.fillStyle = '#fff'; for (const [x, z, r] of pads) { if (Math.abs(x - ox) > h || Math.abs(z - oz) > h) continue; any = true; g.beginPath(); g.arc((x - ox + size / 2) * k, (z - oz + size / 2) * k, r * k, 0, 7); g.fill(); }
    // towards the rim the sheet thins out into the snow of the weather
    g.shadowBlur = 0; g.globalCompositeOperation = 'destination-in'; const f = g.createRadialGradient(PIC / 2, PIC / 2, PIC * .36, PIC / 2, PIC / 2, PIC * .5); f.addColorStop(0, '#fff'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, PIC, PIC);
    map.needsUpdate = true; return any;
  }
  function* read(ox, oz, fresh) {
    const at = G().heightAt; if (fresh && !paint(ox, oz)) { mesh.visible = false; cx = ox; cz = oz; return; }
    for (let j = 0, k = 0; j < n; j++) { for (let i = 0; i < n; i++, k++) high[k] = at(ox + (i - HALF) * CELL, oz + (j - HALF) * CELL); if (j % 3 === 2) yield; }
    const y0 = high[HALF * n + HALF]; let moved = fresh, q = 0;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
      const y = high[k] - y0 + LIFT; if (Math.abs(pos[3 * k + 1] - y) > .02) moved = true; pos[3 * k + 1] = y;
      const sx = (high[k + (i < n - 1 ? 1 : 0)] - high[k - (i ? 1 : 0)]) / ((i && i < n - 1 ? 2 : 1) * CELL), sz = (high[k + (j < n - 1 ? n : 0)] - high[k - (j ? n : 0)]) / ((j && j < n - 1 ? 2 : 1) * CELL), l = Math.hypot(sx, 1, sz);
      nor[3 * k] = -sx / l; nor[3 * k + 1] = 1 / l; nor[3 * k + 2] = -sz / l;
      if (i === n - 1 || j === n - 1) continue;
      // the ground cuts each square along one of its diagonals: the one whose middle is the height read there
      const mid = at(ox + (i - HALF + .5) * CELL, oz + (j - HALF + .5) * CELL), a = high[k], b = high[k + 1], c = high[k + n], d = high[k + n + 1];
      if (Math.abs((a + d) / 2 - mid) <= Math.abs((b + c) / 2 - mid)) { idx[q++] = k; idx[q++] = k + n; idx[q++] = k + n + 1; idx[q++] = k; idx[q++] = k + n + 1; idx[q++] = k + 1; }
      else { idx[q++] = k; idx[q++] = k + n; idx[q++] = k + 1; idx[q++] = k + 1; idx[q++] = k + n; idx[q++] = k + n + 1; }
    }
    if (moved) { P.needsUpdate = N.needsUpdate = I.needsUpdate = true; mesh.position.set(ox, y0, oz); mesh.updateMatrixWorld(); }
    cx = ox; cz = oz; mesh.visible = true; return moved;
  }
  return {
    mesh,
    /** each frame with the place of the player: a millisecond of work at most */
    step(dt, p) {
      if (dead) return;
      if (!job) {
        const ox = Math.round(p.x / CELL) * CELL, oz = Math.round(p.z / CELL) * CELL;
        if (!(Math.hypot(ox - cx, oz - cz) < MOVE)) { job = read(ox, oz, true); rounds = 4; again = 0; }
        // the fine ground arrives after the coarse one: look again a few times, then rest until the player moves on
        else if (rounds > 0 && mesh.visible && (again += dt) > 3) { again = 0; rounds--; job = read(cx, cz, false); }
      }
      if (job) { const end = performance.now() + 1; let r; do r = job.next(); while (!r.done && performance.now() < end); if (r.done) job = null; }
    },
    get busy() { return !!job; },
    dispose() { if (dead) return; dead = true; job = null; drop(mesh); map.dispose(); cv.width = cv.height = 0; },
  };
}
