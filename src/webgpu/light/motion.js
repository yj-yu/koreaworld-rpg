// Where each pixel was in the last frame. Three's own velocity assumes that the vertex position comes from the
// geometry. Many game materials move it in positionNode or vertexNode, so this starts from the drawn point as the
// camera sees it. The camera part is the same for the whole picture, and only things that move add their own.
//
// Three refreshes the values of one object only when that object changed. A value that is different for each object
// would keep the camera of an older frame, so anything still must need no value of its own.
import { BlendMode, CustomBlending, Matrix4, MaxEquation, NoBlending, OneFactor, Vector4 } from 'three/webgpu';
import { Fn, instanceIndex, positionView, renderGroup, uniform, uniformArray, varying, vec2, vec4 } from 'three/tsl';
import { followsObject } from '../still.js';

// Traffic is drawn as many copies of a few models. Copies change their place in the list from frame to frame.
const MOST = 128, movers = /^(traffic-(?!light|road)|scooter|seoul-cyclists)/;
export const isMover = o => o.isInstancedMesh === true && o.instanceMatrix.count <= MOST && movers.test(o.name);
const HERE = .3 ** 2; // square metres. Nothing else stands this close, so the search ends here
const NEAR = 4; // metres. Nothing on the street goes further in a frame, so a longer step is a new thing or a jump

// How far back each copy was in the last frame, in metres. Their meshes stand unturned in the world.
export function copySteps(d, matrices, count) {
  const { places, last, steps } = d;
  for (let i = 0; i < count; i++) {
    const x = matrices[i * 16 + 12], y = matrices[i * 16 + 13], z = matrices[i * 16 + 14];
    let best = NEAR * NEAR, from = -1;
    for (let k = 0; k < d.count && best > HERE; k++) {
      const j = (i + k) % d.count, dx = last[j * 3] - x, dy = last[j * 3 + 1] - y, dz = last[j * 3 + 2] - z, l = dx * dx + dy * dy + dz * dz;
      if (l < best) { best = l; from = j; }
    }
    if (from < 0) steps[i].set(0, 0, 0, 0); else steps[i].set(last[from * 3] - x, last[from * 3 + 1] - y, last[from * 3 + 2] - z, 0);
    places[i * 3] = x; places[i * 3 + 1] = y; places[i * 3 + 2] = z;
  }
  d.places = last; d.last = places; d.count = count;
}

// Every material writes its motion over what is there. One with keepsMotion leaves the larger of the two, so where it writes less
// than any motion the thing behind it keeps its own.
// Three has one blend for all materials of a target and reads it while it makes the pipeline of an object, so it is set for each.
export const motionBlend = Object.assign(new BlendMode(NoBlending), { blendSrc: OneFactor, blendDst: OneFactor, blendEquation: MaxEquation });
export function watchBlend(backend) {
  const make = backend.createRenderPipeline;
  backend.createRenderPipeline = function (object, promises) {
    motionBlend.blending = object.material.keepsMotion ? CustomBlending : NoBlending;
    try { return make.call(this, object, promises); } finally { motionBlend.blending = NoBlending; }
  };
}

export function createMotion() {
  let frame = 0, camera = null;
  const projection = new Matrix4(), lastProjection = new Matrix4(), lastView = new Matrix4(), view = new Matrix4(), inverse = new Matrix4();
  const known = new WeakMap(), copies = new WeakMap(), moving = new Set();
  const still = new Matrix4(), step = new Matrix4(), before = new Matrix4();
  // Products are made here in double precision. In the shader, coordinates 20 km from the
  // origin round differently for each matrix and a still picture would seem to creep.
  // From where the camera sees a point of this object now to where the same camera would have seen it a frame ago.
  const own = followsObject(uniform(step)).onObjectUpdate(({ object }) => {
    let d = known.get(object);
    if (!d) known.set(object, d = { frame, now: object.matrixWorld.clone(), last: object.matrixWorld.clone() });
    if (d.frame !== frame) {
      d.last.copy(d.now); d.now.copy(object.matrixWorld); d.frame = frame;
      const a = d.last.elements, b = d.now.elements;
      d.moves = !d.last.equals(d.now) && Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) < NEAR * 3 && d.now.determinant() !== 0;
      if (d.moves) moving.add(object); else moving.delete(object);
    }
    return d.moves ? step.copy(d.now).invert().premultiply(d.last).multiply(inverse).premultiply(view) : step.copy(still);
  });
  const nowP = uniform(projection).setGroup(renderGroup), toLast = uniform(before).setGroup(renderGroup), turn = uniform(view).setGroup(renderGroup);
  // A new chain must give the same shader text as the one before (ORDER in scripts/vite-webgpu.mjs).
  [nowP, toLast, turn].forEach((n, i) => { n.place = -9 + i; });
  const steps = uniformArray(Array.from({ length: MOST }, () => new Vector4()), 'vec4');
  // Only the copies that are drawn are filled in here and sent by quick.js.
  steps.koopUsed = MOST * 4;
  steps.updateBuffer = () => { const { array, value, koopUsed } = steps; for (let i = 0; i < koopUsed; i += 4) array[i / 4].toArray(value, i); };
  steps.onObjectUpdate(({ object }) => {
    let d = copies.get(object);
    if (!d) copies.set(object, d = { frame: -1, count: 0, places: new Float32Array(MOST * 3), last: new Float32Array(MOST * 3), steps: Array.from({ length: MOST }, () => new Vector4()) });
    const count = Math.min(MOST, object.count);
    if (d.frame !== frame) {
      // Not drawn in the last frame: these copies have no history.
      if (d.frame !== frame - 1) d.count = 0;
      copySteps(d, object.instanceMatrix.array, count); d.frame = frame;
    }
    steps.array = d.steps; steps.koopUsed = count * 4;
  });

  // One value for both readers below. Cars have no room for a second one, see varyings.js.
  const stepOf = varying(steps.element(instanceIndex).xyz).setInterpolation('flat');
  const clips = builder => {
    const seen = vec4(positionView, 1);
    let was = own.mul(seen);
    if (isMover(builder.object)) was = was.add(turn.mul(vec4(stepOf, 0)));
    return [nowP.mul(seen), toLast.mul(was)];
  };
  return {
    // Screen motion in clip units, the form TAAUNode reads.
    node: Fn((_, builder) => {
      const [now, last] = clips(builder);
      // A surface that was behind the last camera has no place in that picture. A point off screen says so.
      // Neither has a leaf in the air or a car lamp, which the GPU moves by itself: its material says where.
      const free = builder.material.airborneNode, kept = last.w.greaterThan(1e-4).and(now.w.greaterThan(1e-4));
      return (free ? kept.and(free.lessThan(.5)) : kept).select(vec2(now.xy.div(now.w.max(1e-4)).sub(last.xy.div(last.w.max(1e-4)))), vec2(4));
    })(),
    // The clip position in the last frame. w is the distance in front of that camera.
    lastClip: Fn((_, builder) => clips(builder)[1])(),
    // Three skips an object that did not change. One that has just stopped has to be told once more.
    wants: object => moving.has(object) || isMover(object),
    begin(cam) {
      cam.updateMatrixWorld();
      const cut = camera !== cam;
      lastProjection.copy(cut ? cam.projectionMatrix : projection);
      lastView.copy(cut ? cam.matrixWorldInverse : view);
      projection.copy(cam.projectionMatrix);
      view.copy(cam.matrixWorldInverse); inverse.copy(view).invert();
      before.multiplyMatrices(lastProjection, lastView).multiply(inverse);
      camera = cam; frame++;
    },
  };
}
