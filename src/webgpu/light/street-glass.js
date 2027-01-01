// What today's renderer gets from public/app-ext/skyline-light.js, here on computers at High and above:
//   the photographed brick, stone and concrete of walls and the measured day sky. No draws, about 100 MB before packing
//   the street mirrored in upright glass: four views around the player, one of them drawn now and then
// skyline-light.js decides when a view is due and how the strip of four fades. This file draws the views.
//
// A view goes into a corner of the world picture, just before that is wiped and drawn. Three tells shaders, pipelines and
// object entries apart by the kind of target, so everything built for the world serves here too, and no target is added.
import { ACESFilmicToneMapping, LinearFilter, NoBlending, NormalBlending, NodeMaterial, QuadMesh, RenderTarget, Vector2, Vector4 } from 'three/webgpu';
import { Fn, float, sRGBTransferOETF, texture, toneMapping, toneMappingExposure, uniform, uv, vec2, vec4 } from 'three/tsl';

const WITH = new Set(['top', 'high']);

// copy: a view out of the world picture into its quarter of a strip, as screen colours, which the glass shaders expect.
// blend: one strip over another. The shaders of the game count rows from below, so strips lie upside down.
export function createStrips(renderer) {
  const quad = new QuadMesh(), was = new Vector4(), size = new Vector2();
  const part = uniform(new Vector2(1, 1)), weight = uniform(1), halfTexel = uniform(new Vector2());
  const material = (fragment, blending) => { const m = new NodeMaterial(); m.depthTest = m.depthWrite = false; m.blending = blending; m.transparent = blending === NormalBlending; m.fragmentNode = fragment; return m; };
  let copy = null, from = null, blend = null, strip = null;
  const draw = (m, target) => {
    const before = renderer.getRenderTarget(), outputs = renderer.getMRT(), clear = renderer.autoClear;
    renderer.setMRT(null); renderer.setRenderTarget(target); renderer.autoClear = false;
    quad.material = m;
    try { quad.render(renderer); } finally { renderer.setRenderTarget(before); renderer.setMRT(outputs); renderer.autoClear = clear; }
  };
  return {
    target(width, height) {
      const t = new RenderTarget(width, height, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
      t.texture.name = 'light.street'; t.scissorTest = true;
      return t;
    },
    // Draws the scene with view into size x size texels of the world picture and copies them. False when that has no room yet.
    face(scene, view, world, targets, contextNode, strips, at, texels) {
      const target = world.renderTarget;
      if (target.width < texels || target.height < texels) return false;
      const before = [renderer.getRenderTarget(), renderer.getMRT(), renderer.contextNode, renderer.autoClear];
      was.copy(target.viewport);
      target.viewport.set(0, 0, texels, texels);
      renderer.setRenderTarget(target); renderer.setMRT(targets); renderer.autoClear = true;
      if (contextNode) renderer.contextNode = contextNode;
      try { renderer.render(scene, view); }
      finally { target.viewport.copy(was); renderer.setRenderTarget(before[0]); renderer.setMRT(before[1]); renderer.contextNode = before[2]; renderer.autoClear = before[3]; }
      const picture = world.getTexture('output');
      if (!copy) {
        from = texture(picture);
        copy = material(Fn(() => {
          const light = from.sample(vec2(uv().x, uv().y.oneMinus()).mul(part)).level(0).rgb;
          return vec4(sRGBTransferOETF(toneMapping(ACESFilmicToneMapping, toneMappingExposure, light).clamp(0, 1)), float(1));
        })(), NoBlending);
      }
      from.value = picture;
      part.value.copy(size.set(texels / target.width, texels / target.height));
      strips.viewport.set(at * texels, 0, texels, texels); strips.scissor.copy(strips.viewport);
      draw(copy, strips);
      return true;
    },
    blend(source, target, share) {
      if (!blend) {
        strip = texture(source.texture);
        // four taps half a texel aside, each view for itself: see the same pass in skyline-light.js
        const h = halfTexel, side = uv().x.mul(4).floor().mul(.25), a = uv().sub(h), b = uv().add(h);
        const x0 = a.x.max(side.add(h.x)), x1 = b.x.min(side.add(.25).sub(h.x)), tap = (x, y) => strip.sample(vec2(x, y)).level(0).rgb;
        blend = material(vec4(tap(x0, a.y).add(tap(x1, b.y)).add(tap(x0, b.y)).add(tap(x1, a.y)).mul(.25), weight), NormalBlending);
      }
      halfTexel.value.set(.5 / source.width, .5 / source.height);
      strip.value = source.texture; weight.value = share;
      target.viewport.set(0, 0, target.width, target.height); target.scissor.copy(target.viewport);
      draw(blend, target);
    },
    dispose() { copy?.dispose(); blend?.dispose(); },
  };
}

// chain(): the world pass of the street and what it is drawn with, or null before the first picture.
export function createStreetGlass(city, handheld, chain = () => null, fetchModule = () => import(/* @vite-ignore */ new URL('app-ext/skyline-light.js', document.baseURI).href)) {
  const { THREE, renderer, camera, cityLight } = city;
  // The wall shader reads the reflected street from the slot of the old brick once the scans are there. Until the first strip is
  // complete it stays unread, but a slot can not be empty.
  const none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  none.needsUpdate = true;
  let light = null, strips = null, wanted = false, loading = null;
  const settle = m => {
    if (wanted === !!light) return;
    if (wanted) {
      strips = createStrips(renderer);
      const paint = {
        none, target: strips.target, blend: strips.blend,
        face(view, target, at, texels) { const c = chain(); return !!c && strips.face(city.scene, view, c.world, c.targets, c.context(), target, at, texels); },
      };
      light = m.createCityLight(THREE, renderer, camera, { ...city, paint });
    } else { light.dispose(); strips.dispose(); light = strips = null; }
  };
  return {
    // Call when the tier changes.
    follow(tier) {
      wanted = !handheld && WITH.has(tier);
      if (wanted === !!light) return;
      loading ??= fetchModule();
      loading.then(settle).catch(e => { loading = null; console.warn('City light', e); });
    },
    // Call before the street is drawn.
    update() { light?.update(); },
  };
}
