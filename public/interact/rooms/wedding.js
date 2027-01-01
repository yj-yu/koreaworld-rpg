import { spot } from './shop-bits.js';
import { random } from '../room-kit.js';

// A cutaway reception hall. The aisle runs towards negative Z. Seat
// numbers wind around each table; the aisle is mirrored on the right.
const { PI, sin, cos } = Math;
export function hallSeats(seats) {
  if (!Array.isArray(seats) || seats.length !== 8) throw new RangeError('Eight chairs required');
  return seats.map((id, i) => {
    const table = i < 4 ? -1 : 1;
    const local = i % 4;
    const dx = (local === 0 || local === 3 ? -1 : 1) * table * .82;
    const dz = local < 2 ? -.82 : .82;
    return { id, index: i, x: table * 2.14 + dx, z: .95 + dz, yaw: Math.atan2(-dx, -dz) };
  });
}

// The preview owns its buffers and material. Batch repeated motifs by
// shape so that the number of guests never changes the draw count.
function workshop(T) {
  const group = new T.Group();
  const batches = new Map();
  const matrix = new T.Matrix4();
  const direction = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  const rotation = new T.Quaternion();
  const material = new T.MeshStandardMaterial({ roughness: .76 });
  function piece(shape, x, y, z, sx, sy, sz, color, yaw = 0) {
    if (!batches.has(shape)) batches.set(shape, []);
    if (typeof yaw === 'number') rotation.setFromAxisAngle(up, yaw);
    matrix.compose(new T.Vector3(x, y, z), rotation, new T.Vector3(sx, sy, sz));
    batches.get(shape).push({ matrix: matrix.clone(), color: new T.Color(color) });
  }
  const box = (...args) => piece('box', ...args);
  const oval = (...args) => piece('oval', ...args);
  const drum = (x, y, z, radius, height, color) => piece('drum', x, y, z, radius, height, radius, color);
  function stem(a, b, radius, color) {
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const height = direction.length();
    if (!height) return;
    rotation.setFromUnitVectors(up, direction.normalize());
    piece('rod', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
      radius, height, radius, color, null);
  }
  function finish() {
    const factories = {
      box: () => new T.BoxGeometry(),
      oval: () => new T.SphereGeometry(1, 10, 7),
      drum: () => new T.CylinderGeometry(1, 1, 1, 32),
      rod: () => new T.CylinderGeometry(1, 1, 1, 6),
    };
    for (const [name, entries] of batches) {
      const mesh = new T.InstancedMesh(factories[name](), material, entries.length);
      mesh.name = 'reception-' + name;
      entries.forEach((entry, index) => {
        mesh.setMatrixAt(index, entry.matrix);
        mesh.setColorAt(index, entry.color);
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    batches.clear();
    return {
      group,
      release() {
        if (!group.children.length) return;
        for (const mesh of group.children) {
          mesh.dispose();
          mesh.geometry.dispose();
        }
        group.clear();
        material.dispose();
      },
    };
  }
  return { box, oval, drum, stem, finish };
}

const gold = '#c49854', ivory = '#fff3dd', oak = '#795039', spruce = '#214e48';
const flowers = ['#f0a4a2', '#fff5dc', '#ad4251', '#ffc7ba'];
const coats = ['#486780', '#994b5a', '#27443f', '#a27951', '#57506e', '#2c3f53', '#7c3659', '#4e7869'];
const skins = ['#dca67c', '#efbe97', '#c18b65', '#efc29f'];

function bouquet(K, rng, x, y, z, scale) {
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const length = Math.sqrt(i / 9) * scale;
    const u = x + length * sin(angle), v = z + length * cos(angle);
    const top = y + scale * (1.1 - i / 20 + rng() * .25);
    K.stem([x, y, z], [u, top, v], .008, '#426945');
    K.oval(u, top, v, scale * .39, scale * .36, scale * .39, flowers[i % 4]);
    if (i > 3) K.oval(u, top - scale * .34, v, scale * .31, scale * .23, scale * .69, '#467557', angle);
  }
}

function furniture(K, rng, side) {
  const x = 2.14 * side, z = .95;
  K.drum(x, .025, z, 1.62, .024, '#ab8064');
  K.drum(x, .04, z, 1.56, .012, '#cfac82');
  K.drum(x, .42, z, .22, .76, oak);
  K.drum(x, .69, z, .9, .16, '#d6b896');
  K.drum(x, .77, z, .92, .05, ivory);
  K.drum(x, .9, z, .095, .21, spruce);
  bouquet(K, rng, x, .98, z, .16);
  for (const a of [-1, 1]) {
    K.drum(x + a * .34, .918, z, .028, .25, gold);
    K.oval(x + a * .34, 1.067, z, .02, .05, .02, '#ffe692');
  }
}

function chair(K, seat) {
  const { x, z, yaw } = seat;
  const world = spot(x, z, yaw);
  function box(dx, y, dz, w, h, depth, color) {
    const [a, b] = world(dx, dz);
    K.box(a, y, b, w, h, depth, color, yaw);
  }
  for (const u of [-.2, .2]) {
    for (const v of [-.2, .2]) box(u, .25, v, .04, .44, .04, oak);
    box(u, .72, -.22, .045, .62, .04, oak);
  }
  box(0, .49, 0, .5, .09, .48, '#937153');
  box(0, .86, -.22, .44, .23, .06, spruce);
  box(0, .88, -.26, .46, .045, .01, gold);
  const [px, pz] = world(0, .53);
  K.drum(px, .808, pz, .155, .021, gold);
  K.drum(px, .822, pz, .14, .018, ivory);
  box(0, .839, .53, .11, .02, .17, seat.id == null ? '#b3a795' : '#903e55');
  if (seat.id == null) return;
  const [gx, gz] = world(.23, .63);
  K.drum(gx, .862, gz, .04, .125, '#cecbd0');
}

function guest(K, seat, person, standing = false) {
  const { x, z, yaw, id } = seat;
  const world = spot(x, z, yaw);
  const coat = standing ? (id ? '#fbe8cb' : '#24374b') : coats[id % coats.length];
  const skin = skins[id % skins.length];
  const hair = person.elderly ? '#aca49d' : '#372729';
  const hip = standing ? 1.02 : .57;
  const at = (u, y, v) => {
    const [a, b] = world(u, v);
    return [a, y, b];
  };
  for (const s of [-1, 1]) {
    const knee = at(s * .1, standing ? .62 : .53, standing ? 0 : .37);
    const foot = at(s * .1, standing ? .27 : .13, standing ? 0 : .41);
    K.stem(at(s * .095, hip, 0), knee, .084, '#383847');
    K.stem(knee, foot, .061, '#383847');
    K.oval(foot[0], foot[1] - .028, foot[2] + .027, .078, .054, .13, '#292230', yaw);
  }
  if (standing && id === 1) {
    K.oval(...at(0, .67, 0), .32, .51, .27, coat, yaw);
    K.drum(x, .315, z, .34, .205, coat);
    K.drum(x, .262, z, .345, .035, gold);
  }
  K.oval(...at(0, hip + .22, 0), .214, .33, .139, coat, yaw);
  K.oval(...at(0, hip + .39, 0), .246, .13, .14, coat, yaw);
  K.stem(at(0, hip + .42, 0), at(0, hip + .57, 0), .072, skin);
  for (const s of [-1, 1]) {
    const elbow = at(s * .235, hip + .14, .08);
    const hand = at(s * .13, hip + .205, standing ? .235 : .33);
    K.stem(at(s * .185, hip + .412, 0), elbow, .073, coat);
    K.stem(elbow, hand, .06, coat);
    K.oval(...hand, .054, .043, .06, skin, yaw);
  }
  K.oval(...at(0, hip + .645, .012), .14, .174, .136, skin, yaw);
  K.oval(...at(0, hip + .717, -.017), .152, .133, .145, hair, yaw);
  K.oval(...at(0, hip + .636, -.08), .14, .114, .087, hair, yaw);
  if (id % 3 === 1) {
    K.oval(...at(0, hip + .75, -.144), .097, .1, .09, hair, yaw);
    K.oval(...at(.113, hip + .762, -.084), .04, .035, .04, '#e6af98');
  }
  if (standing) {
    K.oval(...at(0, hip + .422, .141), .075, .038, .016, id ? '#be785c' : '#121929', yaw);
    K.oval(...at(.102, hip + .453, .117), .021, .024, .016, ivory, yaw);
  }
  for (const s of [-1, 1]) K.oval(...at(s * .05, hip + .652, .137), .012, .013, .012, '#33261e', yaw);
  K.oval(...at(0, hip + .59, .138), .026, .007, .006, '#a8544d', yaw);
  if (person.family || standing) K.oval(...at(-.1, hip + .399, .121), .028, .035, .03, '#ef8791');
}

function stage(K, rng) {
  K.box(0, .09, -2.44, 6, .18, 2.25, '#996b4d');
  K.box(0, .19, -2.44, 6, .04, 2.25, ivory);
  K.box(0, .062, -1.18, 2.7, .124, .29, '#e2c5a0');
  K.box(0, 1.73, -3.58, 8.6, 3.46, .16, spruce);
  for (let i = -12; i <= 12; i++) K.box(i * .34, 1.73, -3.47, .025, 3.46, .042, '#456e60');
  for (const s of [-1, 1]) {
    K.box(s * 1.43, 1.04, -2.93, .055, 1.68, .055, gold);
    for (const offset of [0, .48]) {
      K.box(s * (2.34 + offset), .66 - offset / 2, -2.36, .33, .93 - offset, .33, '#e7ceae');
      bouquet(K, rng, s * (2.34 + offset), 1.12 - offset, -2.36, .29);
    }
    for (let i = 0; i < 7; i++) {
      const x = s * (3.15 + .16 * i);
      K.drum(x, 1.8, -3.22 + .07 * (i % 2), .12, 3.31, i % 2 ? '#d59c8d' : '#ecc0aa');
    }
  }
  const arc = t => [1.43 * cos(t), 1.88 + 1.43 * sin(t), -2.93];
  for (let i = 0; i < 24; i++) {
    K.stem(arc(PI * i / 24), arc(PI * (i + 1) / 24), .043, gold);
    const [x, y, z] = arc(PI * i / 24);
    if (i % 4 === 0) bouquet(K, rng, x, y - .155, z + .08, .17);
  }
  for (let i = 0; i < 36; i++) {
    const [x, y, z] = arc((i + .5) * PI / 36);
    K.oval(x, y, z, .065, .093, .08, i % 2 ? '#709567' : '#42725c', i * .71);
  }
  for (const s of [-1, 1]) {
    for (const y of [.34, .47, .63]) {
      K.drum(1.43 * s, y, -2.93, .095, .06, gold);
    }
    for (let i = 0; i < 5; i++) {
      const x = s * (1.68 + .31 * i), y = 2.7 - .24 * cos(i * 2.4);
      K.stem([x, 3.41, -3.26], [x, y, -3.26], .009, gold);
      K.oval(x, y, -3.26, .065, .098, .065, '#fff1b4');
    }
    for (let j = 0; j < 5; j++) {
      const a = j * .28 - .56;
      K.stem([s * 3.53, .5, -1.99], [s * (3.53 + a * .65), 1.36 - a * a, -1.99], .015, '#386841');
      K.oval(s * (3.53 + a * .65), 1.33 - a * a, -1.99, .13, .32, .155, j % 2 ? '#67905e' : '#43775b');
    }
    K.drum(s * 3.53, .32, -1.99, .26, .64, '#bc845f');
    K.drum(s * 3.53, .605, -1.99, .275, .06, gold);
  }
  for (let i = 0; i < 2; i++) guest(K, { id: i, x: i ? .36 : -.36, z: -2.3, yaw: i ? -.23 : .23 }, {}, true);
  bouquet(K, rng, .26, 1.17, -2.05, .12);
}

export function makeHall(T, guests, seats) {
  const K = workshop(T);
  const rng = random(813);
  const chairs = hallSeats(seats);
  K.box(0, -.135, 0, 8.6, .25, 7.3, '#784e40');
  for (let i = -10; i <= 10; i++) {
    K.box(i * .406, -.024, 0, .4, .048, 7.21, i % 2 ? '#d0a076' : '#c69773');
  }
  K.box(0, .007, 1.17, 1.37, .012, 4.84, '#953854');
  for (const s of [-1, 1]) {
    K.box(.61 * s, .017, 1.17, .022, .008, 4.84, gold);
    furniture(K, rng, s);
    for (let i = 0; i < 5; i++) {
      const x = s * .76, z = i * 1.03 - .95;
      K.drum(x, .21, z, .049, .4, ivory);
      K.oval(x, .44, z, .022, .052, .022, '#ffb03b');
    }
  }
  stage(K, rng);
  for (const seat of chairs) {
    chair(K, seat);
    if (seat.id != null) guest(K, seat, guests[seat.id]);
  }
  return { ...K.finish(), chairs };
}
