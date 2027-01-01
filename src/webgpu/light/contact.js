// The last hand's breadth of a sun shadow. A shadow box has texels of 1 to 6 cm and is pushed off the surface, so
// light creeps in under soles, tyres, bollards and kerbs. This walks a short way from each pixel towards the sun through
// the depth of the picture and stops at the first thing in between. It only ever takes sunlight away, so a place the
// box has already darkened does not get darker.
//
// It shares the picture and the look-up of ambient-occlusion.js: worked out from the depth of this frame, read by the
// surfaces of the next one.
import { Vector3 } from 'three/webgpu';
import { Break, Fn, If, Loop, cross, float, fract, uniform, uv, vec2, vec3 } from 'three/tsl';

const REACH = .42; // metres
export function createContact(scenePass, camera, steps) {
  const depth = scenePass.getTextureNode('depth'), near = scenePass._cameraNear, far = scenePass._cameraFar;
  const projection = uniform(camera.projectionMatrix), toSun = uniform(new Vector3(0, 1, 0)), strength = uniform(0), turn = uniform(0);
  const metres = d => near.mul(far).div(far.sub(far.sub(near).mul(d)));
  const lens = vec2(projection.element(0).x, projection.element(1).y), to = new Vector3();
  const point = (at, z) => vec3(vec2(at.x.mul(2).sub(1), at.y.mul(-2).add(1)).div(lens), -1).mul(z);
  // Step along the surface to the neighbour on one side or the other, whichever lies closer in depth: the other may be behind an edge.
  const along = (at, z, p, x, y) => {
    const by = vec2(x, y).div(vec2(depth.size())), a = metres(depth.sample(at.add(by)).r).toVar(), b = metres(depth.sample(at.sub(by)).r).toVar();
    return a.sub(z).abs().lessThan(b.sub(z).abs()).select(point(at.add(by), a).sub(p), p.sub(point(at.sub(by), b))).toVar();
  };
  return {
    strength,
    // Sunlight left at this pixel, 1 is all of it. z is its distance in metres.
    shade: Fn(([z]) => {
      const left = float(1).toVar();
      If(strength.greaterThan(0).and(z.lessThan(45)), () => {
        const at = uv().toVar(), p = point(at, z).toVar();
        // A side turned away from the sun, such as a ceiling, is behind itself on the way there: that would only be noise.
        const size = vec2(depth.size()), mid = at.mul(size).floor().add(.5).div(size).toVar(), own = metres(depth.sample(mid).r).toVar(), here = point(mid, own).toVar();
        const face = cross(along(mid, own, here, 0, 1), along(mid, own, here, 1, 0)).normalize().toVar();
        If(face.dot(toSun).greaterThan(-.15), () => {
          // One pixel of ground covers more of the street the farther it is.
          const slack = z.mul(z).mul(.0005).add(z.mul(.0012)).add(.006).toVar();
          const reach = z.mul(.012).add(REACH).toVar();
          const cell = at.mul(vec2(depth.size())).floor();
          const noise = fract(turn.add(fract(cell.dot(vec2(.06711056, .00583715))).mul(52.982919))).toVar();
          Loop(steps, ({ i }) => {
            // Closer steps near the ground, where a sole hides only a little.
            const part = float(i).add(noise).add(.35).div(steps).toVar(), way = part.mul(part).mul(.6).add(part.mul(.4)).mul(reach);
            const q = p.add(toSun.mul(way)).toVar();
            const s = vec2(q.x, q.y.negate()).mul(lens).div(q.z.negate()).mul(.5).add(.5).toVar();
            If(s.sub(.5).abs().greaterThan(.5).any(), () => { Break(); });
            const gap = q.z.negate().sub(metres(depth.sample(s).r)).toVar();
            If(gap.greaterThan(slack).and(gap.lessThan(slack.add(.22))), () => {
              left.assign(part.smoothstep(.45, 1));
              Break();
            });
          });
        });
        left.assign(left.oneMinus().mul(z.smoothstep(25, 45).oneMinus()).mul(strength).oneMinus());
      });
      return left;
    }),
    aim(sun) {
      turn.value = (turn.value + .618033989) % 1;
      const lit = sun?.castShadow && sun.visible && sun.intensity > .05;
      strength.value = lit ? sun.shadow.intensity : 0;
      if (lit) toSun.value.setFromMatrixPosition(sun.matrixWorld).sub(to.setFromMatrixPosition(sun.target.matrixWorld)).normalize().transformDirection(camera.matrixWorldInverse);
    },
  };
}
