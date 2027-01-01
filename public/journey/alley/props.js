import { nightMarket } from './dusk.js';

// Model kit for the fictional alley. Keep boxes, tubes and soft shapes in
// separate instance batches. Each batch owns its own matrices and colours.
export function kit(T) {
  const group = new T.Group();
  const transform = new T.Object3D();
  const temp = new T.Color();
  const parts = { box: [], tube: [], ball: [] };
  const unit = new T.Vector3(0, 1, 0);
  const material = new T.MeshStandardMaterial({ roughness: .9, metalness: .02 });
  const made = [];
  function add(shape, color, x, y, z, w, h, d, angle = 0) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    if (typeof angle === 'number') transform.rotation.set(0, angle, 0);
    else transform.quaternion.copy(angle);
    transform.updateMatrix();
    parts[shape].push([transform.matrix.clone(), color]);
  }
  function box(color, x, y, z, w, h, d, angle) {
    add('box', color, x, y + h / 2, z, w, h, d, angle);
  }
  function ball(color, x, y, z, w, h = w, d = w) {
    add('ball', color, x, y, z, w, h, d);
  }
  function pipe(color, r, a, b) {
    const delta = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = delta.length();
    if (len < .00001) return;
    const q = new T.Quaternion().setFromUnitVectors(unit, delta.normalize());
    add('tube', color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, len, r, q);
  }
  function finish() {
    const geometry = {
      box: () => new T.BoxGeometry(1, 1, 1),
      tube: () => new T.CylinderGeometry(1, 1, 1, 8),
      ball: () => new T.SphereGeometry(.5, 8, 6),
    };
    for (const [kind, rows] of Object.entries(parts)) {
      if (!rows.length) continue;
      const mesh = new T.InstancedMesh(geometry[kind](), material, rows.length);
      for (const [i, [matrix, color]] of rows.entries()) {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, temp.setHex(color));
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      made.push(mesh);
      rows.length = 0;
    }
    return group;
  }
  function dispose() {
    group.removeFromParent();
    for (const mesh of made) {
      mesh.dispose();
      mesh.geometry.dispose();
    }
    material.dispose();
  }
  return { box, ball, pipe, finish, dispose, group };
}

const charcoal = 0x34434a, cream = 0xffedce, slate = 0x65818a, orange = 0xdb784a;
const wood = 0xb56f47, oak = 0xdb9c62, steel = 0x839c9d;

function car(m, { x, z, y, w, d }) {
  // A cutaway of the front end. The flat bonnet is the landing surface.
  m.box(0x3f7383, x, .24, z, w, y - .28, d);
  m.box(0x6295a1, x, y - .04, z, w, .04, d);
  m.box(charcoal, x, .25, z + d / 2, w * .86, .13, .08);
  for (const side of [-1, 1]) {
    m.pipe(0x29313b, .29, [x + side * (w / 2 - .13), .29, z], [x + side * (w / 2 + .035), .29, z]);
    m.pipe(steel, .16, [x + side * w / 2, .29, z], [x + side * (w / 2 + .04), .29, z]);
    m.box(cream, x + side * w * .35, .52, z + d / 2, .36, .16, .06);
    m.box(0xea8853, x + side * w * .44, .53, z + d / 2 + .04, .06, .12, .025);
  }
  for (const y0 of [.5, .57, .64]) m.box(charcoal, x, y0, z + d / 2, .64, .045, .04);
  m.box(cream, x, .32, z + d / 2 + .06, .39, .13, .02);
}

function unit(m, { x, z, y, w, d }) {
  const base = y - .61;
  m.box(0xe3ded0, x, base, z, w, .61, d);
  const front = z + d / 2;
  m.pipe(charcoal, .246, [x - .13, y - .3, front], [x - .13, y - .3, front + .018]);
  m.pipe(steel, .061, [x - .13, y - .3, front], [x - .13, y - .3, front + .047]);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 4;
    const dx = Math.cos(angle) * .245, dy = Math.sin(angle) * .245;
    m.pipe(0xd8d7cb, .009,
      [x - .13 - dx, y - .3 - dy, front + .025], [x - .13 + dx, y - .3 + dy, front + .025]);
  }
  for (let i = 0; i < 5; i++) m.box(steel, x + .32, y - .45 + i * .06, front, .19, .025, .02);
  for (const side of [-1, 1]) m.box(slate, x + side * .38, 0, z, .09, base, d * .8);
  m.box(steel, x, base - .07, z, w, .07, d);
}

function brick(m, p) {
  const along = p.w >= p.d;
  const rows = Math.ceil(p.y / .19);
  const thickness = p.y / rows;
  m.box(cream, p.x, 0, p.z, p.w - .02, p.y, p.d - .02);
  const length = along ? p.w : p.d;
  for (let j = 0; j < rows; j++) {
    let current = 0;
    while (current < length - .02) {
      const size = Math.min(length - current, current === 0 && j % 2 ? .22 : .44);
      const offset = current + size / 2 - length / 2;
      m.box(j % 3 === 1 ? 0xba644a : 0xc27653, p.x + (along ? offset : 0), j * thickness,
        p.z + (along ? 0 : offset), along ? size - .014 : p.w, thickness - .012, along ? p.d : size - .014);
      current += size;
    }
  }
  m.box(0xdecab0, p.x, p.y - .065, p.z, p.w + .06, .065, p.d + .06);
}

function landing(m, p) {
  const { x, z, y, w, d, kind } = p;
  if (kind === 'car') return car(m, p);
  if (kind === 'unit') return unit(m, p);
  if (kind === 'wall') return brick(m, p);
  if (kind === 'yard') {
    const n = Math.ceil(w / .54);
    for (let i = 0; i < n; i++) {
      m.box(i % 2 ? 0xbcb7a7 : 0xccc3ae, x - w / 2 + (i + .5) * w / n, -.06, z, w / n - .015, .06, d);
    }
    if (p.id === 'drain') {
      m.box(slate, x, 0, z, .5, .013, .31);
      for (let i = -3; i <= 3; i++) m.box(charcoal, x + i * .062, .013, z, .026, .01, .24);
    }
    return;
  }
  if (kind === 'mat') {
    m.box(0xd1b294, x, 0, z, w, y - .12, d);
    m.box(0x675b56, x, y - .18, z, w + .04, .07, d + .04);
    m.box(0xdd927a, x, y - .11, z, w, .11, d);
    for (const side of [-1, 1]) m.box(cream, x + side * (w * .5 - .2), y, z, .08, .006, d);
    return;
  }
  if (kind === 'crate' || kind === 'stool') {
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      m.box(wood, x + i * (w / 2 - .08), 0, z + j * (d / 2 - .08), .09, y, .09);
    }
    if (kind === 'crate') {
      for (let i = 0; i < 3; i++) {
        for (const s of [-1, 1]) m.box(wood, x, i * y / 3, z + s * (d / 2 - .025), w, y / 4, .045);
      }
    }
    m.box(oak, x, y - .075, z, w, .075, d);
  }
}

function planter(m, x, z, h) {
  m.pipe(0xae5940, .24, [x, 0, z], [x, .34, z]);
  m.pipe(orange, .27, [x, .29, z], [x, .39, z]);
  m.pipe(wood, .055, [x, .37, z], [x, h, z]);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    m.ball(i % 2 ? 0x628653 : 0x8ca760, x + Math.cos(a) * .23, h - i * .086, z + Math.sin(a) * .23, .51, .5, .52);
  }
}

function facade(m, x, color, h, accent) {
  const z = -4.18;
  m.box(color, x, 0, z - .62, 3.62, h, 1.24);
  m.box(charcoal, x, h, z - .62, 3.71, .12, 1.34);
  m.box(0x897663, x, 0, z, 3.6, .26, .08);
  for (const dx of [-1.12, 0, 1.12]) {
    m.box(cream, x + dx, .91, z + .04, .94, 1.2, .05);
    m.box(0x49747c, x + dx, 1, z + .09, .8, 1, .05);
    m.box(0x91b4b6, x + dx, 1.42, z + .12, .8, .58, .01);
    m.box(cream, x + dx, 1, z + .14, .04, 1, .02);
    m.box(cream, x + dx, .86, z + .1, 1.04, .09, .24);
  }
  for (let i = 0; i < 14; i++) {
    m.box(i % 2 ? accent : cream, x + (i - 6.5) * .24, 2.18, z + .26, .24, .16, .56);
  }
  m.pipe(steel, .055, [x + 1.72, .1, z + .08], [x + 1.72, h, z + .08]);
}

export function backdrop(T, block) {
  const m = kit(T);
  m.box(0x897f73, 0, -.36, 0, 11.7, .295, 8.03);
  m.box(0x686362, 0, -.64, 0, 11.76, .31, 8.1);
  for (let i = -5; i <= 5; i++) {
    m.box(0xb6aba0, i, -.14, 3.79, .98, .16, .22);
    m.box(0x8a8072, i, -.02, -3.86, .98, .06, .26);
  }
  const accent = block.accent ?? { laundry: 0x397b7b, greenhouse: 0x538152, rooftop: 0xb95643 }[block.sourceId ?? block.id];
  facade(m, -3.7, 0xd9a47c, 3.16, accent);
  facade(m, 0, 0xf0d39e, 3.72, accent);
  facade(m, 3.7, 0xc78c6f, 3.42, accent);
  for (const x of [-5.26, 5.26]) {
    planter(m, x, 2.76, 1.35);
    planter(m, x, -2.34, 1.74);
    if ((block.sourceId ?? block.id) === 'greenhouse') {
      for (let i = -1; i < 3; i++) planter(m, x, i * .77, .95 + Math.abs(i) * .21);
    }
  }
  for (const pad of block.pads) {
    // The ground is below the tiling. Contact shadows sit between
    // pavement and foundation and do not need another render pass.
    m.box(0x5d514b, pad.x + .09, -.208, pad.z - .08, pad.w + .16, .009, pad.d + .18);
    landing(m, pad);
  }
  if (block.kitten) nightMarket(m, block);
  for (const b of block.barriers) {
    if (b.kind === 'fence') {
      for (let i = 0; i < 8; i++) m.box(slate, b.x, 0, b.z + (i - 3.5) * b.d / 8, b.w, b.y, b.d / 13);
      for (const y of [.18, b.y - .23]) m.box(charcoal, b.x, y, b.z, b.w, .08, b.d);
    } else {
      // Open slats let the player see the landing underneath the rain cover.
      for (let i = 0; i < 7; i++) m.box(i % 2 ? cream : accent,
        b.x + (i - 3) * b.w / 7, b.base, b.z, b.w / 15, b.y - b.base, b.d);
      m.box(accent, b.x, b.base, b.z - b.d / 2, b.w, b.y - b.base, .045);
    }
  }
  m.finish();
  return m;
}
