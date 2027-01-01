// The living street behind the glass of a shop. A room is a small set of its own that always opens towards +z. When the game
// draws it, the real city is drawn first, seen from the same eyes as if the room stood behind its own shop front, and the room
// goes over it with its windows open. So cars and people pass, signs stay sharp and near things shift against far ones.
// Only the part of the picture that the windows cover is drawn, and nothing at all when no window is in sight.
const { sin, cos, min, max, floor, ceil, sign, hypot } = Math;
export const SILL = .3;          // m before the wall: what the building itself hangs on its front stays behind this line
export const TALL = 2.9;          // m, top of the highest opening of a front

// Room space to street space: (x, z) of the front's middle in both, the floor in both, and the heading of the wall.
export function carry(front, out, heading) {
  const s = sin(heading), c = cos(heading);
  return (x, y, z) => { const a = x - front.x, b = z - front.z; return [out.x + a * c + b * s, y - front.y + out.y, out.z - a * s + b * c]; };
}
// Part of the picture, in pixels from the lower left, that a flat front covers: [x, y, w, h], or null when it is out of sight.
// m: view-projection (column-major), corners: the four corners in world space, in order round the front.
export function cover(m, corners, w, h) {
  const p = corners.map(([x, y, z]) => [0, 1, 3].map(r => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12])), e = .02;
  let x0 = 1, x1 = -1, y0 = 1, y1 = -1; const add = (x, y, q) => { x0 = min(x0, x / q); x1 = max(x1, x / q); y0 = min(y0, y / q); y1 = max(y1, y / q); };
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]; if (a[2] > e) add(...a);
    if (a[2] > e !== b[2] > e) { const t = (e - a[2]) / (b[2] - a[2]); add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, e); }
  });
  x0 = max(0, floor((max(-1, x0) + 1) / 2 * w)); x1 = min(w, ceil((min(1, x1) + 1) / 2 * w)); y0 = max(0, floor((max(-1, y0) + 1) / 2 * h)); y1 = min(h, ceil((min(1, y1) + 1) / 2 * h));
  return x1 - x0 > 1 && y1 - y0 > 1 ? [x0, y0, x1 - x0, y1 - y0] : null;
}
// Narrows a projection (column-major, changed in place) to that part of a w x h picture.
export function narrow(p, [x, y, a, b], w, h) {
  const sx = w / a, sy = h / b, ox = (w - 2 * x - a) / a, oy = (h - 2 * y - b) / b;
  for (let c = 0; c < 16; c += 4) { p[c] = p[c] * sx + p[c + 3] * ox; p[c + 1] = p[c + 1] * sy + p[c + 3] * oy; }
  return p;
}
// Lays the near plane of a perspective projection on a plane given in view space (nx, ny, nz, d; the eye on its negative side),
// after Lengyel. Everything between the eye and the front, the building of the shop included, is left out.
export function nearOn(p, [a, b, c, d]) {
  const q = [(sign(a) + p[8]) / p[0], (sign(b) + p[9]) / p[5], -1, (1 + p[10]) / p[14]], k = 2 / (a * q[0] + b * q[1] + c * q[2] + d * q[3]);
  p[2] = a * k; p[6] = b * k; p[10] = c * k + 1; p[14] = d * k; return p;
}

// bright(): how much lighter the street looks to an eye that is used to the room.
// front: { x, y, z } middle of the front in the room's world place, at floor height. out: the same spot before the real wall.
export function createStreetLive({ THREE, renderer, camera, person, room, front, out, heading, layer, mask, bright = () => 1, scene = null }) {
  const at = carry(front, out, heading), spin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading);
  const n = new THREE.Vector3(sin(heading), 0, cos(heading)), W = room.W / 2, corners = [[-W, 0], [W, 0], [W, TALL], [-W, TALL]].map(([x, y]) => at(front.x + x, front.y + y, front.z));
  const kept = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, proj = new THREE.Matrix4(), inverse = new THREE.Matrix4(), view = new THREE.Matrix4(), v = new THREE.Vector3(), box = { copy(b) { this.x = b.x; this.y = b.y; this.w = b.z; this.h = b.w; return this; } }, inside = 1 << layer;
  let outdoors = false, drawing = false;
  function toStreet() {
    if (outdoors) return; outdoors = true;
    kept.p.copy(camera.position); kept.q.copy(camera.quaternion);
    camera.position.set(...at(kept.p.x, kept.p.y, kept.p.z)); camera.quaternion.premultiply(spin); camera.layers.mask = mask; camera.updateMatrixWorld();
  }
  function toRoom() {
    if (!outdoors) return; outdoors = false;
    camera.position.copy(kept.p); camera.quaternion.copy(kept.q); camera.layers.mask = inside; camera.updateMatrixWorld();
  }
  function street(draw) {
    const d = v.copy(camera.position).sub(kept.w ||= new THREE.Vector3(out.x, out.y, out.z)).dot(n); if (d > -.02) return false;
    const target = renderer.getRenderTarget(), ratio = target ? 1 : renderer.getPixelRatio();
    if (target) box.copy(target.viewport); else renderer.getViewport(box);
    const x = box.x * ratio, y = box.y * ratio, w = box.w * ratio, h = box.h * ratio; view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const part = cover(view.elements, corners, w, h); if (!part) return false;
    proj.copy(camera.projectionMatrix); inverse.copy(camera.projectionMatrixInverse);
    const e = narrow(camera.projectionMatrix.elements, part, w, h), m = v.copy(n).transformDirection(camera.matrixWorldInverse);
    nearOn(e, [m.x, m.y, m.z, d]); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const port = (a, b, c, f) => { if (target) { target.viewport.set(a, b, c, f); renderer.setRenderTarget(target); } else renderer.setViewport(a / ratio, b / ratio, c / ratio, f / ratio); };
    const body = person(), seen = body?.visible, shine = renderer.toneMappingExposure, crowd = scene && live.people, home = crowd?.group.parent; if (body) body.visible = false;
    // The people of street and room share one group (people/levels.js). It moves over for this picture: those of the street stand right, those of the room are out of sight.
    if (crowd) { scene.add(crowd.group); crowd.group.position.z += crowd.away; crowd.group.updateMatrixWorld(); crowd.lit(true); }
    drawing = true; renderer.toneMappingExposure = shine * bright(); port(x + part[0], y + part[1], part[2], part[3]);
    try { draw(); } finally {
      drawing = false; renderer.toneMappingExposure = shine; port(x, y, w, h); if (body) body.visible = seen;
      if (crowd) { home?.add(crowd.group); crowd.group.position.z -= crowd.away; crowd.group.updateMatrixWorld(); crowd.lit(false); }
      camera.projectionMatrix.copy(proj); camera.projectionMatrixInverse.copy(inverse);
    }
    return true;
  }
  const live = {
    people: null, toStreet, toRoom, get outdoors() { return outdoors; }, get drawing() { return drawing; },
    // The game is about to look at the street again. fresh: it has just placed its camera anew, in the room.
    seen(fresh) { if (fresh) outdoors = false; toStreet(); },
    // One picture: city() draws the street, indoors() the room.
    render(city, indoors) {
      toStreet(); let open = false;
      try { open = street(city); } finally { toRoom(); }
      if (!open) return indoors();
      const clears = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth();
      try { indoors(); } finally { renderer.autoClear = clears; }
    },
  };
  return live;
}
