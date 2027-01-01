// The real street behind the glass of a shop. One picture is taken at the door, looking outwards, while the screen is
// covered; indoors it stands on a curved wall and a strip of pavement outside the front, so it moves with the eye.
// aim(shot, copy) turns the game camera for one drawn frame and calls copy() right after that frame (see doorway.js).
const { PI, sin, cos, tan, atan, hypot, abs, min, max, round } = Math;
export const EYE = 1.6, OUT = .35, R = 5.5, PITCH = .1;
const EDGE = 88 * PI / 180, COLS = 44, GROUND = [.01, .5, 1, 1.6, 2.3, 3.1, 4.2, R], RISE = 13, TOP = 7;

// Which pictures cover the view: one on a wide screen, two side by side on an upright phone.
export function shotsFor(aspect) {
  const wide = aspect > 1.05, fov = wide ? 90 : 96, half = atan(tan(fov * PI / 360) * aspect);
  return { fov, half, turns: wide ? [0] : [-half * .97, half * .97] };
}
// Fold an angle that lies beyond the picture back into it, so the edges repeat instead of smearing.
export function fold(b, half) {
  const w = 4 * half; b = ((b + half) % w + w) % w;
  return b <= 2 * half ? b - half : 3 * half - b;
}
// Position and picture coordinates of the wall outside. Room space: the front wall is at z = depth / 2, the street at +z.
export function shell(depth, { fov, half, turns, rise = 0 }) {
  const pos = [], uv = [], index = [], n = turns.length, tv = tan(fov * PI / 360), th = tan(half), rows = GROUND.length + RISE;
  const z0 = depth / 2 + OUT, cols = COLS / n;
  turns.forEach((turn, k) => {
    const a0 = -EDGE + 2 * EDGE * k / n, a1 = -EDGE + 2 * EDGE * (k + 1) / n, first = pos.length / 3;
    for (let i = 0; i <= cols; i++) {
      const az = a0 + (a1 - a0) * i / cols, b = fold(az - turn, half * .995);
      for (let j = 0; j < rows; j++) {
        // Keep the pavement at street level when looking down from upstairs.
        const r = j < GROUND.length ? GROUND[j] : R;
        const y = (j < GROUND.length ? 0 : (TOP + rise) * ((j - GROUND.length + 1) / RISE) ** 1.3) - rise, h = y - EYE;
        pos.push(-sin(az) * r, y - .03, z0 + cos(az) * r);
        const f = r * cos(b), deep = max(1e-3, f * cos(PITCH) - h * sin(PITCH)), up = f * sin(PITCH) + h * cos(PITCH);
        uv.push((k + min(.997, max(.003, .5 + .5 * r * sin(b) / (deep * th)))) / n, min(.997, max(.003, .5 + .5 * up / (deep * tv))));
        if (i < cols && j < rows - 1) { const q = first + i * rows + j; index.push(q, q + 1, q + rows, q + 1, q + rows + 1, q + rows); }
      }
    }
  });
  return { pos, uv, index };
}
// A failed copy is one flat colour, black or see-through.
export function blank(px) {
  let lo = 255, hi = 0;
  for (let i = 0; i < px.length; i += 4) { const v = px[i + 3] ? max(px[i], px[i + 1], px[i + 2]) : 0; lo = min(lo, v); hi = max(hi, v); }
  return hi < 7 || hi - lo < 3;
}
// The fronts baked for cafes and restaurants bring a painted street of their own. Take it away from this room's copy.
export function clearStreet(geo, z) {
  const p = geo?.attributes?.position, i = geo?.index; if (!p || !i) return 0;
  const left = [];
  for (let k = 0; k < i.count; k += 3) { const a = i.getX(k), b = i.getX(k + 1), c = i.getX(k + 2); if (max(p.getZ(a), p.getZ(b), p.getZ(c)) <= z) left.push(a, b, c); }
  if (left.length < i.count) geo.setIndex(left);
  return (i.count - left.length) / 3;
}
// Opens the glass of a room towards whatever stands outside. false: it has none.
export function openGlass(r) {
  if (r.openFront) return r.openFront(true) !== false;
  if (r.kind !== 'cafe' && r.kind !== 'rest') return false;
  const tidy = o => { if (o?.name === 'shopfront' && !o.isInstancedMesh) clearStreet(o.geometry, r.D / 2 + .3); };
  r.group.children.forEach(tidy); r.group.addEventListener?.('childadded', e => tidy(e.child));          // its mesh can arrive later
  return true;
}
const clockGap = (a, b) => { const d = abs(a - b) % 24; return min(d, 24 - d); };
// Daylight at an hour, 0 to 1
export const lightAt = h => max(0, min(1, 6.25 - abs(h - 12.5)));

export function createStreetView({ THREE, LAYER, renderer, aim, warm, doc = document }) {
  let sheet = null, plan = null, canvas = null, texture = null, material = null, taken = NaN, sky = '', busy = false, room = null;
  const make = (w, h) => Object.assign(doc.createElement('canvas'), { width: w, height: h });

  async function shoot(at, live) {
    const el = renderer?.domElement; if (!el?.width || !aim) return false;
    const p = shotsFor(el.width / el.height), n = p.turns.length, w = n > 1 ? 384 : 896, h = min(896, round(w * el.height / el.width));
    const next = make(w * n, h), c = next.getContext('2d', { alpha: false }), probe = make(12, 8), q = probe.getContext('2d', { willReadFrequently: true });
    if (!c || !q) return false;
    c.imageSmoothingQuality = 'medium';
    for (let i = 0; i < n; i++) {
      let good = false;
      // The picture looks right for a positive turn, the room looks along -x there: the same way round.
      const done = await aim({ yaw: at.yaw - p.turns[i], pitch: PITCH, fov: p.fov, eye: at.eye, live }, () => {
        c.drawImage(el, i * w, 0, w, h);
        q.drawImage(next, i * w, 0, w, h, 0, 0, 12, 8); good = !blank(q.getImageData(0, 0, 12, 8).data);
      });
      if (!done || !good) return false;
    }
    sheet = next; plan = p; plan.rise = at.rise; return true;
  }
  return {
    get ready() { return !!sheet; }, get canvas() { return sheet; }, get mesh() { return room; },
    // at: { eye: [x, y, z] of the window floor, rise above the street, yaw: heading of the street }. false: keep the plain panes.
    async capture(at, hour, weather = '') {
      sheet = null;
      try { if (!await shoot(at)) return false; } catch (e) { console.warn('[street view]', e); sheet = null; return false; }
      taken = hour; sky = weather; return true;
    },
    // Hangs the picture outside the front of a room. The room owns mesh, material and texture from here on.
    attach(r) {
      if (!sheet || !r?.group) return false;
      if (!openGlass(r)) return false;
      const s = shell(r.D, plan), geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2)); geo.setIndex(s.index);
      texture = new THREE.CanvasTexture(canvas = sheet); texture.colorSpace = THREE.SRGBColorSpace; texture.generateMipmaps = false; texture.minFilter = texture.magFilter = THREE.LinearFilter;
      material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false, fog: false });
      const mesh = new THREE.Mesh(geo, material); mesh.name = 'street-view'; mesh.layers.set(LAYER); mesh.renderOrder = -1;
      r.group.add(mesh); mesh.updateMatrixWorld(true); room = mesh;
      return true;
    },
    // Later in the day the street has another light. Take the picture again, or shade the old one where that is not possible.
    // warm() readies the shaders of the new light first, or that one frame would hold the game up.
    async keep(at, hour, weather = '', mask) {
      if (!room || busy || !(clockGap(hour, taken) > 2.5 || abs(lightAt(hour) - lightAt(taken)) > .3 || weather !== sky)) return false;
      busy = true;
      try {
        const old = sheet, was = taken, mine = room; taken = hour; sky = weather;
        let ok = !renderer.isWebGPURenderer;
        if (ok && warm) { await warm(); if (mine !== room) return false; }
        ok = ok && await shoot(at, { mask }).catch(() => false);
        if (mine !== room) return false;
        if (ok && sheet.width === canvas.width && sheet.height === canvas.height) { canvas.getContext('2d').drawImage(sheet, 0, 0); sheet = canvas; texture.needsUpdate = true; material.color.set('#ffffff'); }
        else { sheet = old; const k = min(1, (.14 + .86 * lightAt(hour)) / (.14 + .86 * lightAt(was))); material.color.multiplyScalar(k); }
        return ok;
      } finally { busy = false; }
    },
    drop() { sheet = canvas = texture = material = room = null; taken = NaN; },
  };
}
