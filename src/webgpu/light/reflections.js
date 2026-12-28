// Mirror images of the picture on wet roads and glass, cheap enough for every tier:
//   mask     each surface writes how much of a mirror it is, with its normal and roughness, in four bytes
//   trace    one ray for every second pixel of a smaller picture, the other half in the next frame, only where the mask
//            asks for it. A rough film scatters its rays, which draws lamps out into the long streaks of a wet street
//   gather   the rays around a pixel and of the last frames together, moved along with the mirror image instead of the surface
//   mix      back to full resolution, held apart by depth. The mask itself is never blurred
// Rays that leave the picture or end behind something keep the sky and street that the material already shows.
import { HalfFloatType, LinearFilter, Matrix4, RenderTarget, Vector2 } from 'three/webgpu';
import { Break, Fn, If, Loop, abs, cos, cross, exp, exp2, float, floor, fract, ivec2, log2, luminance, max, min, mix, normalView, normalize, output, positionViewDirection, reflect, roughness, select, sin, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { QuadPass } from './quad-pass.js';
import { mirrored } from '../ports/mirror.js';

// Two corners of ten bits for the normal, four bits of roughness, eight of mask. Eight bits a corner would move a
// mirror image by a dozen pixels from one step to the next.
const packed = Fn(([n, rough, mask]) => {
  const flat = n.xy.div(abs(n.x).add(abs(n.y)).add(abs(n.z))).toVar();
  const side = select(flat.greaterThanEqual(0), vec2(1), vec2(-1));
  const corner = floor(select(n.z.lessThan(0), abs(flat.yx).oneMinus().mul(side), flat).mul(.5).add(.5).clamp(0, 1).mul(1023).add(.5)).toVar();
  const high = floor(corner.div(4)).toVar(), low = corner.sub(high.mul(4));
  return vec4(vec3(high, low.x.add(low.y.mul(4)).add(floor(rough.clamp(0, 1).mul(15).add(.5)).mul(16))).div(255), mask);
});
const normalOf = Fn(([s]) => {
  const b = floor(s.mul(255).add(.5)).toVar(), low = b.z.mod(16).toVar();
  const at = b.xy.mul(4).add(vec2(low.mod(4), floor(low.div(4)))).div(1023).mul(2).sub(1).toVar();
  const n = vec3(at, abs(at.x).add(abs(at.y)).oneMinus()).toVar(), t = n.z.negate().max(0);
  n.xy.addAssign(select(n.xy.greaterThanEqual(0), vec2(t.negate()), vec2(t)));
  return normalize(n);
});
const roughOf = s => floor(floor(s.z.mul(255).add(.5)).div(16)).div(15);

// Roads, walls, shops and water say in the alpha of an opaque pixel how much they mirror (see ports/mirror.js: mirrored).
// For all others it follows from roughness and angle. Clear layers write nothing, so what is behind them stays:
// with the blending of the material, zero adds nothing and hides nothing.
export const surfaceOutput = Fn((_, builder) => {
  const { material } = builder; // the one of the game, not its node version
  if (material.transparent) return vec4(0);
  if (!(material.isMeshStandardMaterial || material.isMeshStandardNodeMaterial) || material.fragmentNode) return vec4(.5, .5, 0, 0);
  const n = normalize(normalView).toVar();
  if (mirrored.has(material)) return packed(n, roughness, output.a.oneMinus().clamp(0, 1));
  const fresnel = n.dot(positionViewDirection).clamp(0, 1).oneMinus().pow(5).mul(.96).add(.04);
  return packed(n, roughness, fresnel.mul(roughness.oneMinus().smoothstep(.55, .9)));
})();

const FAR = 125; // metres a ray may travel. Beyond, it takes what the picture shows in its direction: sky and far city
const TAME = .1; // how much a bright ray gives way to its dark neighbours. More is calmer, and dims lamps
// A weaker mirror is not worth a ray, and images fade in above it. At Gangnam this spares three of five rays on a dry
// day and one of five in rain, against a limit of .02.
const LEAST = .055;

// The trace writes half of the columns: in each row the even or the odd pixels, packed side by side.
class Trace extends QuadPass {
  constructor(name, scenePass, fragment, scale, wanted) { super(name, scenePass, fragment, scale); this.wanted = wanted; }
  updateBefore(frame) { if (this.wanted()) super.updateBefore(frame); }
  sizeOf(from) { return [Math.ceil(smaller(from.width, this.scale) / 2), smaller(from.height, this.scale)]; }
}
const smaller = (n, scale) => Math.max(1, Math.round(n * scale));

class Gather extends QuadPass {
  constructor(name, scenePass, make, scale, wanted) {
    super(name, scenePass, null, scale);
    this.wanted = wanted;
    this.history = new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
    this.history.texture.name = name + '.before';
    this.fresh = uniform(1);
    this.fragment = make(texture(this.history.texture), this.fresh);
  }
  updateBefore(frame) {
    // What it remembers from before a break is out of date.
    if (!this.wanted()) { this.fresh.value = 1; return; }
    const [w, h] = this.sizeOf(this.scenePass.renderTarget);
    if (this.history.width !== w || this.history.height !== h) { this.history.setSize(w, h); this.fresh.value = 1; }
    super.updateBefore(frame);
    frame.renderer.copyTextureToTexture(this.renderTarget.texture, this.history.texture);
    this.fresh.value = 0;
  }
  dispose() { super.dispose(); this.history.dispose(); }
}

export function createReflections(scenePass, camera, { steps, scale }) {
  const depth = scenePass.getTextureNode('depth'), surface = scenePass.getTextureNode('surface'), image = scenePass.getTextureNode();
  const projection = uniform(camera.projectionMatrix), phase = uniform(new Vector2()), toLast = uniform(new Matrix4()), strength = uniform(1), room = uniform(1), odd = uniform(0);
  const power = strength.mul(room), wanted = () => strength.value * room.value > LEAST;
  const now = new Matrix4(), last = new Matrix4();
  let known = false;
  const grow = ((FAR + .31) / .49) ** (1 / steps); // the last step ends there
  const near = scenePass._cameraNear, far = scenePass._cameraFar;
  const metres = d => near.mul(far).div(far.sub(far.sub(near).mul(d)));
  const distanceAt = at => metres(depth.sample(at).r);
  const lens = vec2(projection.element(0).x, projection.element(1).y);
  const toScreen = q => vec2(q.x, q.y.negate()).mul(lens).div(q.z.negate()).mul(.5).add(.5);
  const viewRay = at => vec3(vec2(at.x.mul(2).sub(1), at.y.mul(-2).add(1)).div(lens), -1);
  // The pixel of the full picture that a pixel of the small one stands for.
  const full = vec2(depth.size()), spotOf = (cell, small) => floor(cell.add(.5).div(small).mul(full)).clamp(vec2(0), full.sub(1));

  const trace = Fn(() => {
    const small = floor(full.mul(scale).add(.5)).max(1).toVar(), half = floor(uv().mul(vec2(small.x.div(2).ceil(), small.y))).toVar();
    const cell = vec2(half.x.mul(2).add(half.y.add(odd).mod(2)).min(small.x.sub(1)), half.y).toVar(), spot = spotOf(cell, small).toVar();
    const s = surface.load(ivec2(spot)).toVar(), z = metres(depth.load(ivec2(spot)).r).toVar();
    // Alpha below zero: no mirror here. Zero: a mirror that saw nothing in the picture.
    const out = vec4(0, 0, 0, -1).toVar();
    If(s.w.mul(power).greaterThan(LEAST).and(z.lessThan(160)), () => {
      out.a.assign(0);
      const p = viewRay(spot.add(.5).div(full)).mul(z).toVar(), n = normalOf(s).toVar(), eye = normalize(p).negate().toVar();
      const noise = fract(phase.x.add(fract(cell.dot(vec2(.06711056, .00583715))).mul(52.982919))).toVar();
      const other = fract(phase.y.add(fract(cell.dot(vec2(.00583715, .06711056)).add(.37)).mul(52.982919))).toVar();
      // One facet of the rough surface as this eye sees it (Heitz 2018, visible normals of GGX). The widest fifth of the
      // rays is left out: they are rare, bright and flicker.
      const wide = roughOf(s).pow(2).toVar();
      const side = normalize(select(abs(n.z).lessThan(.9), cross(vec3(0, 0, 1), n), cross(vec3(1, 0, 0), n))).toVar(), up = cross(n, side).toVar();
      const seen = vec3(eye.dot(side).mul(wide), eye.dot(up).mul(wide), eye.dot(n).max(.001)).normalize().toVar();
      const wayLength = seen.x.mul(seen.x).add(seen.y.mul(seen.y)).toVar();
      const t1 = select(wayLength.greaterThan(1e-7), vec3(seen.y.negate(), seen.x, 0).div(wayLength.max(1e-7).sqrt()), vec3(1, 0, 0)).toVar(), t2 = cross(seen, t1);
      const r = noise.mul(.8).sqrt().toVar(), turn = other.mul(Math.PI * 2).toVar();
      const a = r.mul(cos(turn)).toVar(), lean = seen.z.add(1).mul(.5);
      const b = mix(a.mul(a).oneMinus().max(0).sqrt(), r.mul(sin(turn)), lean).toVar();
      const h = t1.mul(a).add(t2.mul(b)).add(seen.mul(a.mul(a).add(b.mul(b)).oneMinus().max(0).sqrt()));
      const facet = normalize(side.mul(h.x.mul(wide)).add(up.mul(h.y.mul(wide))).add(n.mul(h.z.max(.0001))));
      const way = reflect(eye.negate(), facet).toVar();
      // A ray into the ground meets the next grain and leaves flat.
      way.assign(normalize(way.add(n.mul(way.dot(n).sub(.005).min(0).mul(-2)))));

      // How sure in sixteen steps, and the way travelled in sixty four, as one whole number.
      const code = (sure, metres) => floor(sure.mul(15).add(noise)).min(15).mul(64).add(floor(log2(metres.add(1)).div(7).clamp(0, 1).mul(63)));
      const start = p.add(n.mul(z.mul(.0018).add(.034))).toVar();
      const before = float(0).toVar(), travel = z.mul(.005).add(.13).mul(noise.mul(.5).add(.75)).toVar();
      const found = float(0).toVar(), inside = float(1).toVar(), lo = float(0).toVar(), hi = float(0).toVar();
      Loop(steps, () => {
        const q = start.add(way.mul(travel)).toVar();
        If(q.z.greaterThanEqual(near.negate()), () => { inside.assign(0); Break(); });
        If(travel.greaterThan(FAR), () => { Break(); });
        const at = toScreen(q).toVar();
        If(max(abs(at.x.sub(.5)), abs(at.y.sub(.5))).greaterThan(.499), () => { inside.assign(0); Break(); });
        const gap = q.z.negate().sub(distanceAt(at)).toVar();
        // Deeper than this step could have gone: the ray passes behind a pole or a person and goes on.
        If(gap.greaterThanEqual(0).and(gap.lessThan(travel.sub(before).mul(abs(way.z)).add(q.z.mul(-.008)).add(.3))), () => {
          found.assign(1); lo.assign(before); hi.assign(travel);
          Break();
        });
        before.assign(travel);
        travel.assign(travel.mul(grow).add(.31 * (grow - 1)));
      });
      If(found.greaterThan(.5), () => {
        Loop(5, () => {
          const mid = lo.add(hi).mul(.5).toVar(), m = start.add(way.mul(mid)).toVar();
          If(m.z.negate().lessThan(distanceAt(toScreen(m))), () => { lo.assign(mid); }).Else(() => { hi.assign(mid); });
        });
        const q = start.add(way.mul(hi)).toVar(), hit = toScreen(q).toVar();
        const gap = q.z.negate().sub(distanceAt(hit)), width = q.z.mul(-.008).add(.095).add(hi.mul(.013));
        const edge = min(hit.x, hit.y, hit.x.oneMinus(), hit.y.oneMinus());
        const sure = edge.smoothstep(0, .085).mul(gap.div(width).smoothstep(.2, 1).oneMinus())
          .mul(hi.smoothstep(.06, .24));
        out.assign(vec4(image.sample(hit).rgb.min(24), code(sure, hi)));
      }).ElseIf(inside.greaterThan(.5).and(way.z.lessThan(-.001)), () => {
        const sky = toScreen(way).toVar(), edge = min(sky.x, sky.y, sky.x.oneMinus(), sky.y.oneMinus()).toVar();
        If(edge.greaterThan(0).and(distanceAt(sky).greaterThan(FAR * .6)), () => {
          out.assign(vec4(image.sample(sky).rgb.min(24), code(edge.smoothstep(0, .085), float(FAR))));
        });
      });
    });
    return out;
  })();
  const traced = new Trace('light.reflections', scenePass, trace, scale, wanted);

  const gathered = new Gather('light.reflections.kept', scenePass, (history, fresh) => Fn(() => {
    const rays = traced.getTextureNode(), small = floor(full.mul(scale).add(.5)).max(1).toVar(), cell = floor(uv().mul(small)).toVar();
    const spot = spotOf(cell, small).toVar(), s = surface.load(ivec2(spot)).toVar(), z = metres(depth.load(ivec2(spot)).r).toVar(), out = vec4(0, 0, 0, -1).toVar();
    If(s.w.mul(power).greaterThan(LEAST).and(z.lessThan(160)), () => {
      const rough = roughOf(s).toVar();
      // 1 where this frame sent a ray from this very pixel. Then its rays lie on the diagonals, otherwise beside it.
      const own = cell.x.add(cell.y).add(odd).mod(2).oneMinus().toVar();
      // A clear puddle keeps its own ray, a rough film shares with its neighbours.
      const sharp = mix(float(2.2), .22, rough.smoothstep(.1, .5)).toVar();
      const sum = vec4(0).toVar(), weight = float(0).toVar(), m1 = vec4(0).toVar(), m2 = vec4(0).toVar(), count = float(0).toVar(), travel = float(0).toVar(), sure = float(0).toVar();
      for (const [x, y, beside] of [[0, 0, null], [-1, -1, [-1, 0]], [1, -1, [0, -1]], [-1, 1, [0, 1]], [1, 1, [1, 0]]]) {
        const tap = (beside ? cell.add(mix(vec2(...beside), vec2(x, y), own)) : cell).toVar();
        const t = rays.load(ivec2(floor(tap.x.div(2)), tap.y)).toVar();
        const inside = tap.greaterThanEqual(0).all().and(tap.lessThan(small).all());
        const there = t.a.greaterThan(-.5).and(inside).select(beside ? float(1) : own, float(0)).toVar(), code = t.a.max(0).toVar();
        const c = floor(code.div(64)).div(15).toVar(), v = vec4(t.rgb.mul(c), c).toVar();
        // Lamps are thousands of times brighter than the road. One ray that found one must not light a whole patch.
        const w = exp(sharp.mul(beside ? own.add(1).negate() : 0)).mul(there).div(luminance(t.rgb).mul(TAME).add(1)).toVar();
        sum.addAssign(v.mul(w)); weight.addAssign(w);
        const tame = v.div(luminance(v.rgb).mul(TAME).add(1)).toVar();
        m1.addAssign(tame.mul(there)); m2.addAssign(tame.mul(tame).mul(there)); count.addAssign(there);
        travel.addAssign(exp2(code.mod(64).div(63).mul(7)).sub(1).mul(c)); sure.addAssign(c);
      }
      const fresco = sum.div(weight.max(1e-5)).toVar();
      // The image in a mirror lies behind it, as far as the ray went. That point tells where it was a frame ago.
      const eye = viewRay(spot.add(.5).div(full)).toVar();
      const behind = eye.mul(z).add(normalize(eye).mul(travel.div(sure.max(.001)).mul(rough.smoothstep(.2, .6).oneMinus())));
      const clip = toLast.mul(vec4(behind, 1)).toVar(), was = clip.xy.div(clip.w).mul(vec2(.5, -.5)).add(.5).toVar();
      const inside = was.greaterThan(0).all().and(was.lessThan(1).all()).and(clip.w.greaterThan(0)).and(fresh.lessThan(.5));
      const past = history.sample(was).toVar();
      const mean = m1.div(count.max(1)).toVar(), spread = m2.div(count.max(1)).sub(mean.mul(mean)).max(0).sqrt().mul(1.4).add(.004);
      const tame = v => v.div(luminance(v.rgb).mul(TAME).add(1)), wild = v => v.div(luminance(v.rgb).mul(TAME).oneMinus().max(.02));
      // No ray near it this time, at the rim of a mirror: what it knew stays.
      const none = count.lessThan(.5), kept = none.select(tame(past), clampBetween(tame(past).toVar(), mean.sub(spread), mean.add(spread)));
      // A clear mirror has little noise to average, so what moves in it may be replaced quickly.
      // Neighbours alone say less than a ray of its own.
      const share = inside.and(past.a.greaterThanEqual(0)).select(mix(float(.3), .09, rough.smoothstep(.05, .25)).mul(mix(.5, 1, own)).mul(count.min(1)), float(1)).toVar();
      out.assign(wild(mix(kept, tame(fresco), share)).max(0));
    });
    return out;
  })(), scale, wanted);

  const mixed = Fn(() => {
    const at = uv().toVar(), c = image.sample(at).toVar(), mask = surface.sample(at).w.toVar();
    If(mask.mul(power).greaterThan(LEAST), () => {
      const kept = gathered.getTextureNode(), small = vec2(kept.size()).toVar(), z = distanceAt(at).toVar();
      const p = at.mul(small).sub(.5).toVar(), cell = floor(p).toVar(), f = fract(p).toVar();
      const sum = vec4(0).toVar(), weight = float(0).toVar();
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const tap = cell.add(vec2(x, y)).clamp(vec2(0), small.sub(1)).toVar(), t = kept.load(ivec2(tap)).toVar();
        const other = metres(depth.load(ivec2(spotOf(tap, small))).r);
        const w = (x ? f.x : f.x.oneMinus()).mul(y ? f.y : f.y.oneMinus()).add(.01)
          .mul(exp2(abs(other.sub(z)).div(z.mul(.02).add(.05)).negate())).mul(t.a.greaterThan(-.5).select(float(1), float(0))).toVar();
        sum.addAssign(t.mul(w)); weight.addAssign(w);
      }
      sum.divAssign(weight.max(1e-4));
      const sure = sum.a.clamp(0, 1).mul(weight.mul(20).min(1)).toVar();
      c.rgb.assign(mix(c.rgb, sum.rgb.div(sum.a.max(.001)), sure.mul(mask).mul(mask.smoothstep(LEAST, LEAST * 1.6)).mul(room).mul(.92)));
    });
    return c;
  })();
  const pass = new QuadPass('light.reflected', scenePass, mixed);
  return {
    texture: pass.getTextureNode(), traced, gathered,
    strength, // 0 skips the work, to compare pictures and speed
    room, // the same for a device that cannot hold its rhythm, faded by the pipeline
    // Before each picture, while the camera stands without its jitter.
    next() {
      // Two numbers that fill a square evenly, frame after frame.
      // A pixel has its turn every second frame, so a pair of frames shares them.
      odd.value = 1 - odd.value;
      if (odd.value) phase.value.set((phase.value.x + .754877666) % 1, (phase.value.y + .569840291) % 1);
      now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      toLast.value.copy(known ? last : now).multiply(camera.matrixWorld);
      last.copy(now); known = true;
    },
    dispose() { traced.dispose(); gathered.dispose(); pass.dispose(); },
  };
}
const clampBetween = (v, low, high) => min(max(v, low), high);
