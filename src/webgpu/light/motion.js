// Where each pixel was in the last frame. Three's own velocity assumes that the vertex position comes from the
// geometry. Many game materials move it in positionNode or vertexNode, so this asks for less: the surface keeps
// its place in its own space and the object matrix carries the motion. Instanced movers use their last matrix.
import { Matrix4 } from 'three/webgpu';
import { Fn, positionLocal, positionPrevious, uniform, varying, vec2, vec4 } from 'three/tsl';

export function createMotion() {
  let frame = 0, camera = null;
  const projection = new Matrix4(), lastProjection = new Matrix4(), lastView = new Matrix4(), view = new Matrix4();
  const known = new WeakMap(), a = new Matrix4(), b = new Matrix4();
  const track = object => {
    let d = known.get(object);
    if (!d) known.set(object, d = { frame: -1, now: new Matrix4(), last: new Matrix4() });
    if (d.frame !== frame) {
      // An object that was not drawn last frame has no history. Treat it as still.
      d.last.copy(d.frame === frame - 1 ? d.now : object.matrixWorld);
      d.now.copy(object.matrixWorld);
      d.frame = frame;
    }
    return d;
  };
  // Products are made here in double precision. In the shader, coordinates 20 km from the
  // origin round differently for each matrix and a still picture would seem to creep.
  const nowMV = uniform(a).onObjectUpdate(({ object }) => a.multiplyMatrices(view, track(object).now));
  const lastMV = uniform(b).onObjectUpdate(({ object }) => b.multiplyMatrices(lastView, track(object).last));
  const nowP = uniform(projection), lastP = uniform(lastProjection);
  // For a vertexNode only the clip position is known. Undo the jittered camera, then apply the last one.
  const back = new Matrix4(), steady = new Matrix4(), inverse = new Matrix4();
  const reproject = uniform(back).onRenderUpdate(({ camera: c }) => back.copy(lastProjection).multiply(lastView)
    .multiply(inverse.copy(view).invert()).multiply(b.copy(c.projectionMatrix).invert()));
  const unjitter = uniform(steady).onRenderUpdate(({ camera: c }) => steady.multiplyMatrices(projection, inverse.copy(c.projectionMatrix).invert()));

  const clips = builder => {
    const m = builder.material;
    if (m.vertexNode) {
      const clip = varying(vec4(builder.context.clipSpace));
      return [unjitter.mul(clip), reproject.mul(clip)];
    }
    // positionPrevious is only right when nothing after the instancing step moved the vertex.
    const own = builder.needsPreviousData() && !m.positionNode;
    return [nowP.mul(nowMV.mul(vec4(positionLocal, 1))), lastP.mul(lastMV.mul(vec4(own ? positionPrevious : positionLocal, 1)))];
  };
  return {
    // Screen motion in clip units, the form TAAUNode reads.
    node: Fn((_, builder) => {
      const [now, last] = clips(builder);
      // A surface that was behind the last camera has no place in that picture. A point off screen says so.
      return last.w.greaterThan(1e-4).and(now.w.greaterThan(1e-4)).select(vec2(now.xy.div(now.w.max(1e-4)).sub(last.xy.div(last.w.max(1e-4)))), vec2(4));
    })(),
    // The clip position in the last frame. w is the distance in front of that camera.
    lastClip: Fn((_, builder) => clips(builder)[1])(),
    begin(cam) {
      cam.updateMatrixWorld();
      const cut = camera !== cam;
      lastProjection.copy(cut ? cam.projectionMatrix : projection);
      lastView.copy(cut ? cam.matrixWorldInverse : view);
      projection.copy(cam.projectionMatrix);
      view.copy(cam.matrixWorldInverse);
      camera = cam; frame++;
    },
  };
}
