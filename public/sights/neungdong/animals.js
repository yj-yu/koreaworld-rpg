// The baker writes bind-pose vertices in metres with two bone influences.
// All residents use one geometry and one palette, including contact shadows.
import { finish } from './finish.js';
import { outside, track } from './plan.js';

const { sin, cos, PI, abs, max } = Math;
const footprints = {
  elephant: [1.18, 2],
  bear: [0.52, 0.96],
  fox: [0.21, 0.52],
  pony: [0.48, 0.97],
  alpaca: [0.39, 0.81],
  meerkat: [0.38, 0.51],
  kangaroo: [0.46, 0.74],
};

function decode(buffer) {
  const data = new DataView(buffer),
    header = data.getUint32(0, true);
  const files = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, header)));
  let offset = 4 + header;
  const models = {};
  for (const [key, [bones, n, faces]] of Object.entries(files)) {
    const first = offset;
    offset += n * 15;
    models[key] = { bones, n, faces, first, indices: offset };
    offset += faces * 6;
  }
  if (offset !== buffer.byteLength) throw Error('Incomplete zoo mesh');
  return { data, models };
}

function actor(pen, index, joints) {
  const { kind } = pen,
    { body: root, head, tail, neck, shade } = joints;
  const swim = kind === 'seal' || kind === 'otter',
    hang = kind === 'gibbon',
    stand = kind === 'meerkat';
  const scale = (stand ? 0.244 : kind === 'otter' ? 0.493 : kind === 'kangaroo' ? 0.89 : 1) * (index === 1 ? 0.91 : 1);
  const limbs = Object.keys(joints)
    .filter((k) => /^(front|rear)/.test(k))
    .map((k) => [joints[k], joints['shin' + k], k.startsWith('front'), k.endsWith('-1')]);
  return {
    pen,
    root,
    pose(t) {
      const phase = t + index * 2.4 + (pen.x % 7);
      const path = track(pen, index, t);
      const [x, z] = pen.at(
        stand || hang ? (index - (pen.count - 1) / 2) * 1.17 : path.u,
        hang ? (index - 0.5) * pen.b * 0.51 : stand ? 0 : path.v,
      );
      const step = path.travel * (kind === 'elephant' ? 2.8 : kind === 'fox' ? 8 : 4.4);
      const hop = kind === 'kangaroo' ? abs(sin(step)) * 0.29 * path.speed : 0;
      root.scale.setScalar(scale);
      root.position.set(x, pen.level(x, z) + (swim ? -0.047 + 0.025 * sin(phase * 2) : hang ? 3.45 - 0.945 * scale : hop), z);
      const yaw = pen.yaw + (hang ? 0 : stand ? 0.34 * sin(phase * 0.73) : path.angle);
      root.rotation.set(
        swim ? 0.077 * sin(phase * 2) : -Math.atan(sin(yaw) * pen.dx + cos(yaw) * pen.dz),
        yaw,
        Math.atan(cos(yaw) * pen.dx - sin(yaw) * pen.dz),
        'YXZ',
      );
      if (shade) shade.position.y = (0.017 - hop) / scale;
      for (const [leg, shin, front, left] of limbs) {
        const gait = step + (left ? PI : 0) + (front ? 0 : PI * 0.79);
        leg.rotation.x = hang
          ? 0.49 * sin(phase * 2 + (left ? PI : 0))
          : (kind === 'elephant' ? 0.14 : 0.249) * path.speed * sin(gait);
        if (shin) shin.rotation.x = (front ? 1 : -1) * max(0, cos(gait)) ** 2 * path.speed * (kind === 'elephant' ? 0.117 : 0.32);
      }
      head.rotation.y = (stand ? 0.68 : 0.245) * sin(phase * 1.03);
      head.rotation.x = 0.079 * sin(phase * 1.38);
      if (neck) neck.rotation.x = (kind === 'pony' || kind === 'alpaca' ? 1.12 : 0.26) * max(0, sin(phase * 0.49)) ** 3;
      if (tail) tail.rotation.y = (swim ? 0.47 : 0.25) * sin(phase * 2.45);
      for (const side of [-1, 1]) {
        const ear = joints['ear' + side];
        if (ear) ear.rotation.y = side * (0.07 + 0.33 * max(0, sin(phase * 2 + side * 0.28)) ** 3);
      }
      if (kind === 'elephant')
        for (let i = 0; i < 4; i++) {
          const part = joints['trunk' + i];
          part.rotation.x = 0.095 * sin(phase * 1.24 - i * 0.64) - (0.07 + 0.165 * i) * max(0, sin(phase * 0.63)) ** 3;
          part.rotation.z = 0.092 * sin(phase * 1.02 - i * 0.44);
        }
    },
  };
}

export function animals(T, pens, buffer, pose = actor) {
  const indoor = pose !== actor;
  const { data, models } = decode(buffer);
  let n = 0,
    count = 0;
  for (const { kind, count: copies } of pens) {
    n += copies * (models[kind].n + (footprints[kind] ? 17 : 0));
    count += copies * (models[kind].faces + (footprints[kind] ? 16 : 0));
  }
  const positions = new Int16Array(n * 3),
    normals = new Int8Array(n * 4),
    colours = new Uint8Array(n * 4);
  const ids = new Uint8Array(n * 4),
    weights = new Uint8Array(n * 4),
    indices = new Uint16Array(count * 3);
  // Decode quantised positions once per joint, including when Three
  // projects vertices on the CPU. The bind matrix must stay explicit
  // or bind() will recalculate and lose these bind-pose translations.
  const unpack = new T.Matrix4().makeScale(1 / 9000, 1 / 9000, 1 / 9000);
  const nodes = [],
    inverse = [],
    herd = [];
  let vertex = 0,
    corner = 0;
  for (const pen of pens)
    for (let index = 0; index < pen.count; index++) {
      const { kind } = pen,
        model = models[kind],
        base = nodes.length,
        joints = {};
      function add(key, parent, x, y, z) {
        const pivot = (joints[key] = new T.Object3D());
        if (parent) {
          const [, a, b, c] = model.bones[parent];
          pivot.position.set(x - a, y - b, z - c);
          joints[parent].add(pivot);
        }
        nodes.push(pivot);
        inverse.push(new T.Matrix4().makeTranslation(-x, -y, -z).multiply(unpack));
      }
      for (const [key, [parent, x, y, z]] of Object.entries(model.bones)) add(key, parent, x, y, z);
      const material = kind === 'elephant' ? 3 : kind === 'seal' ? 2 : kind === 'alpaca' ? 4 : 1;
      for (let i = 0; i < model.faces * 3; i++) indices[corner++] = vertex + data.getUint16(model.indices + i * 2, true);
      const tone = kind === 'alpaca' && index === 0 ? 1.27 : kind === 'pony' && index === 1 ? 0.66 : 1;
      for (let i = 0; i < model.n; i++, vertex++) {
        const o = model.first + i * 15,
          k = vertex * 4;
        for (let j = 0; j < 3; j++) {
          positions[vertex * 3 + j] = data.getInt16(o + j * 2, true);
          normals[k + j] = data.getInt8(o + 6 + j);
          colours[k + j] = Math.round(255 * Math.min(1, (tone * data.getUint8(o + 9 + j)) / 255) ** 2.2);
        }
        colours[k + 3] = material;
        ids[k] = base + data.getUint8(o + 12);
        ids[k + 1] = base + data.getUint8(o + 13);
        weights[k + 1] = data.getUint8(o + 14);
        weights[k] = 255 - weights[k + 1];
      }
      if (footprints[kind]) {
        const [w, d] = footprints[kind],
          centre = vertex;
        const grass = ['pony', 'alpaca', 'kangaroo'].includes(kind);
        add('shade', 'body', 0, 0, 0);
        for (let i = 0; i <= 16; i++, vertex++) {
          if (i) {
            const a = (i * PI) / 8;
            positions.set([9000 * w * sin(a), 0, 9000 * d * cos(a)], vertex * 3);
            indices.set([centre, vertex, centre + 1 + (i % 16)], corner);
            corner += 3;
          }
          normals[vertex * 4 + 1] = 127;
          colours.set(grass ? [74, 102, 22] : [152, 109, 55], vertex * 4);
          colours[vertex * 4 + 3] = i ? 20 : 10;
          ids[vertex * 4] = nodes.length - 1;
          weights[vertex * 4] = 255;
        }
      }
      herd.push(pose(pen, index, joints));
    }
  if (nodes.length > 256 || vertex > 65535) throw Error('Zoo buffer overflow');
  const g = new T.BufferGeometry();
  const attr = (name, values, size, norm = false) => g.setAttribute(name, new T.BufferAttribute(values, size, norm));
  attr('position', positions, 3);
  attr('normal', normals, 4, true);
  attr('color', colours, 4, true);
  attr('skinIndex', ids, 4);
  attr('skinWeight', weights, 4, true);
  g.setIndex(new T.BufferAttribute(indices, 1));
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  finish(m, true);
  const mesh = new T.SkinnedMesh(g, m);
  mesh.name = 'sight-neungdong-animals';
  mesh.bindMode = 'detached';
  mesh.bind(new T.Skeleton(nodes, inverse), new T.Matrix4());
  mesh.boundingSphere = g.boundingSphere = indoor
    ? new T.Sphere(new T.Vector3(0, 3, -8), 32)
    : new T.Sphere(new T.Vector3(9200, 32, 2020), 165);
  mesh.receiveShadow = true;
  return {
    mesh,
    herd,
    update(t, hour, temp) {
      mesh.visible = false;
      for (const a of herd) {
        if (indoor || outside(a.pen, hour, temp)) {
          a.pose(t);
          mesh.visible = true;
        } else a.root.scale.setScalar(0);
        a.root.updateMatrixWorld(true);
      }
    },
    dispose() {
      mesh.skeleton.dispose();
      g.dispose();
      m.dispose();
    },
  };
}
