// All shapes in one small texture. The mesh itself has only numbered corners; one instance shows either one animal of up to 144 triangles, two of up to 72
// or four of up to 36, so near and far animals, fences and coops share a single draw. Row 0 of the shapes is empty, for a place that nobody takes.
import { coatNumbers } from './coats.js';
import { HEAD, NECK } from './loft.js';
import { KINDS, KIND_NAMES } from './species.js';

export const CORNERS = 432; // of an instance: 144 triangles
export const FAR = 4; // far animals in an instance

/** Animals in an instance for a number of triangles */
export function shareOf(tris) {
  if (tris > CORNERS / 3) throw new Error(`${tris} triangles are too many for one animal`);
  return tris > CORNERS / 6 ? 1 : tris > CORNERS / 12 ? 2 : FAR;
}

const rows = [{ kind: '', tris: 0, share: FAR, corners: [] }];
const row = (kind, near) => 1 + 2 * KIND_NAMES.indexOf(kind) + (near ? 1 : 0);

// Keep only occupied texels between visits. Build them during the usual
// preparation slices so the first visible herd needs just two copies per row.
const packed = [];
function pack(corners) {
  const positions = new Float32Array(corners.length * 4);
  const normals = new Float32Array(positions.length);
  for (let j = 0; j < corners.length; j++) {
    const c = corners[j], i = j * 4;
    positions[i] = c.p[0];
    positions[i + 1] = c.p[1];
    positions[i + 2] = c.p[2];
    positions[i + 3] = c.part;
    normals[i] = c.n[0];
    normals[i + 1] = c.n[1];
    normals[i + 2] = c.n[2];
    normals[i + 3] = c.colour;
  }
  packed.push(positions, normals);
}

// Inspection tools can still ask for original double-precision geometry.
// In play, slot selection needs only the triangle count and sharing ratio.
function descriptor(kind, near, tris) {
  return {
    kind, tris, share: shareOf(tris),
    get corners() { return KINDS[kind][near ? 'near' : 'far'](); },
  };
}

/** Makes the shapes bit by bit: a step for each, so that the first herd does not hold up a frame */
export function* prepare() {
  while (rows.length < 1 + 2 * KIND_NAMES.length) {
    const near = rows.length % 2 === 0;
    const kind = KIND_NAMES[(rows.length - 1) >> 1];
    const corners = KINDS[kind][near ? 'near' : 'far']();
    const tris = corners.length / 3;
    const info = descriptor(kind, near, tris);
    pack(corners);
    rows.push(info);
    yield;
    if (near) {
      graze(kind, corners);
      yield;
    }
  }
}

/** { rows: [{ kind, tris, share, corners }], row(kind, near) } */
export function shapes() {
  if (rows.length < 1 + 2 * KIND_NAMES.length) for (const _ of prepare());
  return { rows, row };
}

/**
 * The texture: two lines of texels for a shape (place and part, then normal and colour), then a line with the numbers of the kinds and one with the coats.
 * These two are too many for the uniforms a phone allows
 */
export function shapeTexels() {
  shapes();
  const height = rows.length * 2 + 2;
  const data = new Float32Array(CORNERS * height * 4);
  // The first two lines stay blank for the empty slot.
  packed.forEach((line, i) => data.set(line, (i + 2) * CORNERS * 4));
  data.set(kindNumbers(), rows.length * 2 * CORNERS * 4);
  data.set(coatNumbers(), (rows.length * 2 + 1) * CORNERS * 4);
  return { data, width: CORNERS, height };
}

/** [y, z] turned nose down by an angle about a joint */
const nod = ([y, z], [jy, jz], a) => [
  jy + (y - jy) * Math.cos(a) - (z - jz) * Math.sin(a),
  jz + (y - jy) * Math.sin(a) + (z - jz) * Math.cos(a),
];

const solved = new Map();
/** How far neck and head have to turn until the mouth is just over the ground: { neck, head } in radians */
export function graze(kind, corners) {
  if (solved.has(kind)) return solved.get(kind);
  const K = KINDS[kind];
  const out = { neck: 0, head: 0 };
  if (K.joints.neck) {
    const shape = corners || K.near();
    const mouth = shape.filter(c => c.part === HEAD || c.part === NECK);
    const lowest = a => Math.min(...mouth.map(c => {
      let p = [c.p[1], c.p[2]];
      if (c.part === HEAD) p = nod(p, K.joints.head, a * K.bend);
      return nod(nod(p, K.joints.neck, a), [K.hip, 0], K.pitch)[0];
    }));
    const target = .03 * K.hip;
    let a = 0;
    // a dog and a cat only lower their heads
    const most = K.bow ?? (K.wag || kind === 'cat' ? .5 : 2);
    for (const step of [.1, .01]) while (a + step <= most && lowest(a + step) > target) a += step;
    Object.assign(out, { neck: a, head: a * K.bend, mouth: lowest(a) });
  }
  solved.set(kind, out);
  return out;
}

export const NUMBERS = 5; // texels of a kind
/** What the shader has to know of the kinds, NUMBERS texels for each */
export function kindNumbers() {
  return KIND_NAMES.flatMap(kind => {
    const K = KINDS[kind];
    const { neck = [0, 0], head = [0, 0], tail = [0, 0] } = K.joints;
    const down = graze(kind);
    return [
      ...neck, ...head,
      ...tail, K.hip, K.drop,
      down.neck, down.head, K.stride, K.speed,
      K.cycle, K.notice, ...K.flee,
      K.wag, K.rise, K.peck, K.pitch,
    ];
  });
}
