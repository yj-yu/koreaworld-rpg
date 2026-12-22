// Mirror images of the picture on wet roads and glass. Same ray as public/app-ext/street-ao.js: metres, growing steps,
// six halvings at the first crossing. The surface buffer says which pixels are smooth enough to need one.
import { Break, Fn, If, Loop, abs, float, fract, max, min, mix, normalize, reflect, roughness, normalView, screenCoordinate, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { QuadPass } from './quad-pass.js';

// View normal and smoothness. Only standard and physical materials know their roughness.
export const surfaceOutput = Fn((_, builder) => {
  const lit = builder.material.isMeshStandardNodeMaterial && !builder.material.fragmentNode;
  if (!lit) return vec4(.5, .5, 1, 0);
  return vec4(normalView.mul(.5).add(.5), roughness.oneMinus());
})();

export function createReflections(scenePass, camera, steps) {
  const depth = scenePass.getTextureNode('depth'), surface = scenePass.getTextureNode('surface'), image = scenePass.getTextureNode();
  const projection = uniform(camera.projectionMatrix), phase = uniform(0);
  const near = scenePass._cameraNear, far = scenePass._cameraFar;
  const distanceAt = at => near.mul(far).div(far.sub(far.sub(near).mul(depth.sample(at).r)));
  const lens = vec2(projection.element(0).x, projection.element(1).y);
  const toScreen = q => vec2(q.x, q.y.negate()).mul(lens).div(q.z.negate()).mul(.5).add(.5);
  const viewRay = at => vec3(vec2(at.x.mul(2).sub(1), at.y.mul(-2).add(1)).div(lens), -1);
  const share = Fn(() => {
    const s = surface.sample(uv());
    const at = uv(), z = distanceAt(at);
    const eye = normalize(viewRay(at)).negate();
    const n = normalize(s.xyz.mul(2).sub(1));
    const fresnel = n.dot(eye).clamp(0, 1).oneMinus().pow(5).mul(.96).add(.04);
    // Street materials that are not wet or glazed sit below a smoothness of about a half.
    return fresnel.mul(s.w.smoothstep(.55, .9)).mul(z.smoothstep(90, 160).oneMinus());
  });
  const trace = Fn(() => {
    const at = uv().toVar(), out = vec4(0).toVar(), amount = share().toVar();
    If(amount.greaterThan(.012), () => {
      const z = distanceAt(at);
      const p = viewRay(at).mul(z).toVar();
      const n = normalize(surface.sample(at).xyz.mul(2).sub(1)).toVar();
      const direction = reflect(normalize(p), n).toVar();
      const start = p.add(n.mul(p.z.mul(-.0018).add(.034))).toVar();
      const noise = fract(phase.add(fract(screenCoordinate.dot(vec2(.06711056, .00583715))).mul(52.982)));
      const last = float(0).toVar(), travel = p.z.mul(-.005).add(.13).mul(noise.mul(.16).add(.92)).toVar();
      const hit = vec2(0).toVar(), found = float(0).toVar(), lo = float(0).toVar(), hi = float(0).toVar();
      Loop(steps, () => {
        const q = start.add(direction.mul(travel)).toVar();
        If(q.z.greaterThanEqual(near.negate()).or(travel.greaterThan(125)), () => { Break(); });
        const s = toScreen(q).toVar();
        If(max(abs(s.x.sub(.5)), abs(s.y.sub(.5))).greaterThan(.499), () => { Break(); });
        If(q.z.negate().greaterThanEqual(distanceAt(s)), () => {
          found.assign(1); lo.assign(last); hi.assign(travel);
          Break();
        });
        last.assign(travel);
        travel.assign(travel.mul(1.24).add(.075));
      });
      If(found.greaterThan(.5), () => {
        Loop(6, () => {
          const mid = lo.add(hi).mul(.5).toVar(), m = start.add(direction.mul(mid)).toVar();
          If(m.z.negate().lessThan(distanceAt(toScreen(m))), () => { lo.assign(mid); }).Else(() => { hi.assign(mid); });
        });
        const q = start.add(direction.mul(hi)).toVar();
        hit.assign(toScreen(q));
        const gap = q.z.negate().sub(distanceAt(hit)), width = q.z.mul(-.008).add(.095).add(hi.mul(.013));
        const edge = min(hit.x, hit.y, hit.x.oneMinus(), hit.y.oneMinus());
        // Fade near the border of the picture, and for rays that ran behind a silhouette.
        const sure = edge.smoothstep(0, .085).mul(gap.div(width).smoothstep(.2, 1).oneMinus())
          .mul(hi.smoothstep(.12, .48)).mul(hi.smoothstep(62, 125).oneMinus());
        out.assign(vec4(image.sample(hit).rgb.min(32), sure.mul(amount)));
      });
    });
    return out;
  })();
  const traced = new QuadPass('light.reflections', scenePass, trace);
  const mixed = Fn(() => {
    const c = image.sample(uv()), r = traced.getTextureNode().sample(uv());
    return vec4(mix(c.rgb, r.rgb, r.a), c.a);
  })();
  const pass = new QuadPass('light.reflected', scenePass, mixed);
  return {
    texture: pass.getTextureNode(),
    next() { phase.value = (phase.value + .618033989) % 1; },
    dispose() { traced.dispose(); pass.dispose(); },
  };
}
