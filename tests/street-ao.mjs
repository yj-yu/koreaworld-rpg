// The contact pass shares the game's renderer, camera and frame counters.
import '../scripts/patches/screen-light.mjs';
import './skyline-light.mjs';
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createStreetAO, crispFor, directDepthAxis } from '../public/app-ext/street-ao.js';

const camera = new THREE.PerspectiveCamera(65, 16 / 9, .3, 24000);
let bound = null, complete = true, checks = 0;
const gl = {
  FRAMEBUFFER_COMPLETE: 1,
  getInternalformatParameter() { return [4,2]; },
  checkFramebufferStatus() { checks++; return complete ? 1 : 0; },
};
const frames = [];
const renderer = {
  domElement: { width: 1201, height: 675 },
  outputColorSpace: THREE.SRGBColorSpace,
  info: { autoReset: true },
  getContext: () => gl,
  setRenderTarget(t) { bound = t; },
  getRenderTarget: () => bound,
  render(mesh) {
    assert.equal(this.info.autoReset, false);
    assert.equal(mesh.material.depthWrite, false);
    frames.push([bound, mesh.material, mesh.geometry]);
  },
};
const effect = createStreetAO(THREE, renderer, camera);
let draws = 0, target;
function draw() {
  draws++;
  target = bound;
  assert.ok(target.depthTexture.isDepthTexture);
  if (target.isXRRenderTarget) assert.equal(target.texture.colorSpace, renderer.outputColorSpace);
  assert.equal(target.width, renderer.domElement.width);
}
assert.equal(effect.render(draw), true);
assert.equal(draws, 1);
assert.equal(frames.length, 2);
const [[half, ao, geometry], [output, resolve]] = frames;
assert.equal(output, null);
assert.deepEqual([half.width, half.height], [601, 338]);
assert.equal(ao.uniforms.sceneDepth.value, target.depthTexture);
assert.equal(resolve.uniforms.obscurance.value, half.texture);
assert.equal(resolve.uniforms.image.value, target.texture);
assert.equal(half.textures.length, 1);
assert.equal(resolve.uniforms.reflections, undefined);
// Verify the display-space curve on the no-float path too. Preserve order
// throughout the toe and shoulder, leaving room above the brightest sky.
const grade = resolve.fragmentShader;
assert.ok(grade.includes('gl_FragColor = vec4(printGrade('));
const curve = grade.slice(grade.indexOf('float mid='), grade.indexOf('float shadow='));
const value = new Function('y','smoothstep',curve.replaceAll('float ','const ')+'return value;');
const smooth = (a,b,v) => {
  const t = Math.max(0,Math.min(1,(v-a)/(b-a)));
  return t*t*(3-2*t);
};
let last = value(0,smooth);
assert.ok(last >= 0 && last < .03);
for(let i=1;i<=255;i++){
  const v = value(i/255,smooth);
  assert.ok(v > last && v < 1);
  last = v;
}
assert.ok(last > .95);
// Compare the shader integral to the original trigonometric formula,
// including grazing angles and both signs of the projected normal.
const fn = ao.fragmentShader.match(/float arc\(float c,[^{]+{([^}]+)}/)[1];
const arc = new Function('c','nx','nz', 'const {max,acos,sqrt}=Math;'+fn.replace('float s2','const s2'));
const clear = new Function('nz','x','side','theta', 'return '+ao.fragmentShader.match(/float clearArc=([^;]+);/)[1]);
for(const nz of [.0001,.01,.25,.97,1]){
  for(let nx=-1;nx<=1;nx+=.0625){
    const theta=Math.acos(-nx/Math.hypot(nx,nz));
    for(const side of [0,1]){
      const x=side===0?nx:-nx,base=-x/Math.hypot(x,nz);
      for(const c of [base,(base+1)/2,1]){
        const h=Math.acos(c),s=Math.sin(h);
        const ref=.5*(nz*s*s+x*(h-s*Math.cos(h)));
        assert.ok(Math.abs(arc(c,x,nz)-ref)<1e-8);
        if(base===c)assert.ok(Math.abs(clear(nz,x,side,theta)-ref)<1e-8);
      }
    }
  }
}
// Contact is a per-direction bound. More depth samples on a bearing
// cannot produce a darker seam or push total obscurance beyond one.
assert.ok(ao.fragmentShader.includes('nearest=max(nearest,closeHit*exposure)'));
const tightAO = new Function('ao','tight','fade', 'return ao+' +
  ao.fragmentShader.match(/ao\+=([^;]*tight[^;]*);/)[1].replace(/^\./,'0.'));
for (const a of [0,.25,.7,1]) {
  assert.equal(tightAO(a,0,1),a);
  assert.equal(tightAO(a,1,0),a);
  assert.ok(tightAO(a,1,1) >= a && tightAO(a,1,1) <= 1);
}
assert.match(ao.fragmentShader, /openArc\+=clearArc/);
assert.match(ao.fragmentShader, /visibility.*arc\(clamp\(horizon/);
assert.equal(bound, null);
assert.equal(renderer.info.autoReset, true);
camera.near = .1;
camera.fov = 45;
camera.updateProjectionMatrix();
effect.render(draw);
assert.equal(checks, 2);
assert.equal(ao.uniforms.clipPlanes.value.x, .1);
assert.equal(ao.uniforms.projection.value.x, camera.projectionMatrix.elements[0]);
renderer.domElement.width = 800;
effect.render(draw);
assert.equal(half.width, 400);
assert.throws(() => effect.render(() => { throw Error('scene failed'); }), /scene failed/);
assert.equal(bound, null);
assert.equal(renderer.info.autoReset, true);

complete = false;
renderer.domElement.height++;
assert.equal(effect.render(draw), false);
assert.equal(draws, 3);
assert.equal(bound, null);
assert.equal(renderer.info.autoReset, true);
const resources = new Set([target, half, ao, resolve, geometry]);
for (const obj of resources) obj.addEventListener('dispose', () => resources.delete(obj));
effect.dispose();
assert.equal(resources.size, 0);
console.log('[PASS] Street AO draws once, resolves at full size and releases its targets');

// Floating-point targets keep RGB return, occlusion and reflections in one pass.
complete = true;
renderer.extensions = { has: name => name === 'EXT_color_buffer_float' };
const trace = { value: 0 };
const lit = createStreetAO(THREE, renderer, camera, trace);
frames.length = 0;
assert.equal(lit.render(() => {
  assert.equal(trace.value, 1);
  draw();
}), true);
assert.equal(trace.value, 0);
assert.equal(frames.length,2);
const [[bounceTarget,gather],[,apply]] = frames;
assert.equal(bounceTarget.texture.type, THREE.HalfFloatType);
assert.equal(gather.uniforms.image.value,target.texture);
assert.equal(gather.defines.COLOR_BOUNCE,1);
// The full-size depth lookup uses the sampler to clamp the outer taps.
// Keep the selected texel identical for fractional footprints and screen edges.
const depth = apply.uniforms.sceneDepth.value;
assert.equal(depth.minFilter, THREE.NearestFilter);
assert.equal(depth.magFilter, THREE.NearestFilter);
assert.equal(depth.wrapS, THREE.ClampToEdgeWrapping);
assert.equal(depth.wrapT, THREE.ClampToEdgeWrapping);
const f32 = Math.fround;
assert.ok(directDepthAxis(3456,1120) && directDepthAxis(2234,724));
assert.equal(directDepthAxis(3839,1200),false);
assert.equal(directDepthAxis(8192,2048),false);
for (const [width, cells] of [[1,1], [1201,601], [2560,1200], [1440,675], [3839,1200], [3456,1120], [2234,724], [3840,1200], [2160,675]]) {
  const step = f32(1 / width);
  for (let i = -2; i <= cells + 1; i++) {
    const pixel = Math.floor(f32(f32((i + .5) * width) / cells));
    const uv = f32((pixel + .5) * step);
    const clamp = x => Math.min(width - 1, Math.max(0, x));
    assert.equal(clamp(Math.floor(uv * width)), clamp(pixel));
    if (directDepthAxis(width,cells)) {
      const direct = f32(f32((i + .5) / cells) + 2 ** -23);
      assert.equal(clamp(Math.floor(f32(direct * width))), clamp(pixel));
    }
  }
}
assert.equal(apply.defines.COLOR_BOUNCE,1);
assert.equal(ao.defines.COLOR_BOUNCE,undefined);
assert.equal(bounceTarget.textures.length, 2);
assert.equal(apply.uniforms.reflections.value, bounceTarget.textures[1]);
assert.throws(() => lit.render(() => { throw Error('draw failed'); }), /draw failed/);
assert.equal(trace.value, 0);
assert.equal(bound, null);
assert.equal(renderer.info.autoReset, true);
// An explicit cinematic switch updates both passes without another
// world draw. Three glow levels are released on the way back to High.
frames.length = 0;
const normalDraws = draws;
assert.ok(lit.render(draw, true));
assert.equal(draws, normalDraws + 1);
assert.equal(frames.length, 7);
const historyA=frames[5][0], present=frames[6][1];
assert.equal(frames[6][0],null);
assert.equal(present.uniforms.source.value,historyA.texture);
assert.equal(apply.uniforms.historyWeight.value,0);
assert.equal(apply.defines.TEMPORAL,1);
assert.equal(present.toneMapped,true);
assert.equal(target.texture.internalFormat, 'RGBA16F');
assert.equal(target.texture.type, THREE.HalfFloatType);
assert.equal(target.isXRRenderTarget, false);
assert.equal(target.samples,4);
assert.equal(apply.toneMapped,true);
assert.equal(gather.defines.SCENE_HDR,1);
assert.equal(apply.defines.SCENE_HDR,1);
assert.equal(apply.uniforms.sceneDepth.value,target.depthTexture);
const [[meterTarget,meter]] = frames;
assert.equal(meterTarget.width,1);
assert.equal(meterTarget.texture.format,THREE.RedFormat);
assert.equal(meter.uniforms.dt.value,0);
assert.equal(apply.uniforms.adaptation.value,meterTarget.texture);
assert.notEqual(meter.uniforms.history.value,meterTarget.texture);
assert.equal(gather.defines.CINEMATIC, 1);
assert.equal(apply.defines.CINEMATIC, 1);
assert.equal(apply.defines.DIRECT_DEPTH, 1);
assert.deepEqual(gather.uniforms.gatherSize.value.toArray(), [450,381]);
const glow = frames.slice(1,4).map(([rt]) => rt);
assert.deepEqual(glow.map(rt=>rt.width), [200,100,50]);
assert.deepEqual(apply.uniforms.glow.value, glow.map(rt=>rt.texture));
assert.ok(glow.every(rt=>rt.texture.type===THREE.HalfFloatType));
const filter = frames[1][1];
// The quarter-size glow pass must read the active HDR depth buffer,
// including after a resize. Sky visibility reuses alpha, never an extra pass.
assert.equal(filter.uniforms.sceneDepth.value,target.depthTexture);
assert.equal(filter.uniforms.clipPlanes.value,apply.uniforms.clipPlanes.value);
assert.equal(filter.uniforms.sunScreen.value,apply.uniforms.sunScreen.value);
assert.match(filter.fragmentShader,/if\(!extract \|\| sunScreen.z<=0\.\)return 0\.;/);
assert.match(apply.fragmentShader,/aerialLight\(z,nearGlow.a\)/);
assert.doesNotMatch(apply.fragmentShader,/vUv\+ray\*\(t\*t\)/);
frames.length=0;
assert.ok(lit.render(draw,true));
assert.equal(meter.uniforms.history.value,meterTarget.texture);
assert.notEqual(frames[0][0],meterTarget);
assert.equal(apply.uniforms.historyWeight.value,1);
assert.equal(apply.uniforms.previousFrame.value,historyA.texture);
assert.notEqual(historyA,frames[5][0]);
const pending = new Set([historyA,frames[5][0],present,...glow,filter,meter,meterTarget,frames[0][0],target]);
for (const item of pending) item.addEventListener('dispose',()=>pending.delete(item));
frames.length = 0;
assert.ok(lit.render(draw, false));
assert.equal(frames.length, 2);
assert.equal(gather.defines.CINEMATIC, undefined);
assert.equal(apply.defines.DIRECT_DEPTH, undefined);
assert.equal(apply.uniforms.glow, undefined);
assert.equal(pending.size, 0);
assert.ok(target.isXRRenderTarget);
assert.equal(apply.toneMapped,false);
assert.equal(apply.uniforms.adaptation,undefined);
assert.equal(apply.defines.SCENE_HDR,undefined);
assert.equal(bounceTarget.width, 400);
lit.dispose();
console.log('[PASS] Screen reflections share depth and restrict alpha tags to the scene draw');

// Some GPUs expose floating point textures but no multisampled RGBA16F.
// Others reject only the large scene attachment. Both keep LDR cinematic.
for (const advertised of [false,true]) {
  const fallback=createStreetAO(THREE,renderer,camera,trace);
  gl.getInternalformatParameter=()=>advertised?[4]:[];
  gl.checkFramebufferStatus=()=>bound.texture.internalFormat==='RGBA16F'?0:1;
  frames.length=0;
  const count=draws;
  assert.ok(fallback.render(()=>{assert.equal(trace.value,1);draw();},true));
  assert.equal(draws,count+1);
  assert.equal(frames.length,5);
  assert.equal(target.texture.internalFormat,'RGBA8');
  assert.equal(frames.at(-1)[1].defines.SCENE_HDR,undefined);
  assert.equal(bound,null);
  fallback.dispose();
}
console.log('[PASS] HDR metering history, display fallback and resource disposal');

// The world stays visible during driver linking. Switching away during
// warm-up must cancel the transition without losing the compiled programs.
{
  const lake={uLakeClip:{value:new THREE.Matrix4()},uLakeFrame:{},uLakeValid:{}};
  const city = { lake,
    scene:new THREE.Scene(), env:{cutaway:true, quality:'cinematic'},
    cityLight:{uBlock:{},uBlockMix:{},uCladding:{}}, loadPbr:async()=>null, ticks:[24,32,49], restMs:0,
  };
  let linked=false, compiles=0, polls=0, discovered=0, secondLinked=false;
  gl.checkFramebufferStatus=()=>1;
  gl.getInternalformatParameter=()=>[4,2];
  renderer.info.programs=[];
  renderer.extensions.has=()=>true;
  renderer.compile=(scene,cam)=>{
    assert.equal(scene,city.scene);
    assert.equal(cam,camera);
    assert.equal(bound.width,1);
    assert.ok(!bound.isXRRenderTarget);
    compiles++;
    renderer.info.programs.push(
      { isReady(){ polls++; return linked; }, getUniforms(){ assert.ok(secondLinked); discovered++; } },
      { isReady:()=>secondLinked, getUniforms(){ discovered++; } },
      { isReady(){ assert.fail('released program queried'); } },
    );
  };
  const world=createStreetAO(THREE,renderer,camera,trace,city);
  const frame=(cinematic,expected,valid=0,indoor=false)=>{
    const before=draws;
    assert.ok(world.render(()=>{
      assert.equal(trace.value,expected);
      if(expected===2){
        assert.equal(lake.uLakeValid.value,valid);
        assert.ok(lake.uLakeFrame.value.isTexture);
        assert.notEqual(lake.uLakeFrame.value,bound.texture);
      }
      draw();
    },cinematic,indoor));
    assert.ok(!lake.uLakeValid.value && !lake.uLakeFrame.value);
    assert.equal(draws,before+1);
    assert.equal(trace.value,0);
    assert.equal(bound,null);
  };
  frame(true,1);
  assert.equal(polls,0);
  frame(true,1);
  assert.equal(polls,1);
  assert.equal(discovered,0);
  linked=true;
  city.env.quality='ultra';
  frame(false,1);
  const gather=frames.at(-2)[1];
  assert.equal(gather.uniforms.gatherSize.value.x,Math.ceil(renderer.domElement.width*.55));
  assert.equal(gather.defines.TEMPORAL,undefined);
  city.env.quality='high';
  frame(false,1);
  assert.equal(gather.uniforms.gatherSize.value.x,400);
  frame(true,1);
  assert.equal(discovered,0, 'wait for the whole batch before reading uniforms');
  renderer.info.programs.pop();
  secondLinked=true;
  frame(true,2);
  assert.equal(polls,2, 'the first linked program is never polled again');
  assert.equal(gather.defines.TEMPORAL,1);
  frame(true,2,1);
  camera.position.z+=100;
  frame(true,2,0);
  // Never reproject the street or its sun onto the underground layer.
  frame(true,2,0,true);
  assert.equal(frames.at(-2)[1].uniforms.sunScreen.value.z,0);
  frame(true,2,1,true);
  frame(true,2,0,false);
  assert.equal(compiles,1);
  assert.equal(discovered,2);
  // Resize the same camera across the temporal pass's sample-count limit.
  const mirror=city.scene.userData.mirror;
  assert.ok(mirror.ready && mirror.texture && mirror.depth);
  function resize(width,height,samples) {
    Object.assign(renderer.domElement,{width,height});
    assert.ok(world.render(()=>{
      assert.equal(bound.samples,samples);
      assert.equal(mirror.ready,false);
      assert.equal(mirror.target,null);
      assert.equal(mirror.texture,null);
      assert.equal(mirror.depth,null);
      draw();
    },true));
    assert.equal(mirror.ready,samples>0);
  }
  resize(2000,1500,4);
  resize(2001,1500,0);
  resize(960,540,4);
  resize(3840,2160,0);
  resize(960,540,4);
  assert.equal(mirror.texture,target.texture);
  assert.equal(mirror.depth,target.depthTexture);
  world.dispose();
}
console.log('[PASS] Cinematic shader warm-up keeps drawing and respects mode changes');

// Restore asymmetric projections even after a failed draw. Never use the
// old image on a camera cut or resize, or if either history buffer fails.
{
  const temporal=createStreetAO(THREE,renderer,camera,trace);
  const fresh=()=>{
    frames.length=0;
    assert.ok(temporal.render(()=>{camera.updateMatrixWorld(); draw();},true));
    assert.equal(frames[1][1].uniforms.sceneDepth.value,target.depthTexture);
    return frames[5][1];
  };
  const projection=camera.projectionMatrix.clone(), inverse=camera.projectionMatrixInverse.clone();
  assert.throws(()=>temporal.render(()=>{
    assert.notDeepEqual(camera.projectionMatrix.elements,projection.elements);
    throw Error('interrupted');
  },true),/interrupted/);
  assert.deepEqual(camera.projectionMatrix.elements,projection.elements);
  assert.deepEqual(camera.projectionMatrixInverse.elements,inverse.elements);
  assert.equal(fresh().uniforms.historyWeight.value,0);
  assert.equal(fresh().uniforms.stationary.value,true);
  camera.position.x+=.08;
  const uniforms=fresh().uniforms;
  assert.equal(uniforms.historyWeight.value,1);
  assert.equal(uniforms.stationary.value,false);
  const motion=uniforms.clipToPrevious.value.elements;
  // A rightward move puts the centre ray to the right in the prior view.
  assert.ok(Math.abs(motion[12]+motion[8]-.08*projection.elements[0]/camera.far)<1e-10);
  camera.position.x+=80;
  assert.equal(fresh().uniforms.historyWeight.value,0);
  assert.equal(fresh().uniforms.historyWeight.value,1);
  renderer.domElement.width++;
  assert.equal(fresh().uniforms.historyWeight.value,0);
  const check=gl.checkFramebufferStatus;
  gl.checkFramebufferStatus=()=>bound.width===renderer.domElement.width && !bound.depthBuffer ? 0 : 1;
  renderer.domElement.width++;
  assert.equal(fresh().defines.TEMPORAL,undefined);
  assert.equal(frames.length,6);
  assert.equal(frames.at(-1)[0],null);
  assert.equal(trace.value,0);
  gl.checkFramebufferStatus=check;
  renderer.domElement.width=3840;
  renderer.domElement.height=2160;
  assert.equal(fresh().defines.TEMPORAL,1);
  assert.equal(frames.length,7);
  assert.equal(target.samples,0);
  assert.equal(fresh().uniforms.historyWeight.value,1);
  renderer.domElement.width=4096;
  assert.equal(fresh().defines.TEMPORAL,undefined);
  assert.equal(target.samples,4);
  assert.equal(frames.length,6);
  temporal.dispose();
}
console.log('[PASS] Temporal reprojection, history rejection, draw recovery and memory cap');

// renderer.viewScale shrinks the world targets, not the canvas, and asks the driver only about sizes it has not accepted yet.
{
  renderer.domElement.width = 1280; renderer.domElement.height = 720;
  const effect = createStreetAO(THREE, renderer, camera);
  assert.equal(effect.render(() => {}), true);
  assert.equal(renderer.worldPass, true);
  let size; const see = () => { size = [bound.width, bound.height]; };
  let asked = 0;
  const status = gl.checkFramebufferStatus;
  gl.checkFramebufferStatus = () => { asked++; return 1; };
  for (const [k, w, h] of [[.88, 1126, 633], [.7744, 991, 557], [.6, 768, 432], [1, 1280, 720]]) {
    renderer.viewScale = k;
    assert.equal(effect.render(see), true);
    assert.deepEqual(size, [w, h]);
    assert.deepEqual([renderer.domElement.width, renderer.domElement.height], [1280, 720]);
    assert.equal(frames.at(-1)[0], null, 'the last pass fills the canvas');
    // The enlarging pass gives the lost contrast back, by the size the world was drawn at in this very frame.
    assert.equal(frames.at(-1)[1].uniforms.crisp.value, crispFor(k), 'contrast for a world at ' + k);
  }
  assert.equal(frames.at(-1)[1].uniforms.crisp.value, 0, 'none at full size: the picture is what it always was');
  assert.equal(asked, 0, 'a size inside an accepted one is not asked again');
  renderer.domElement.width = 1400;
  assert.equal(effect.render(see), true);
  assert.ok(asked > 0, 'a larger one is');
  gl.checkFramebufferStatus = status;
  effect.dispose();
  assert.equal(renderer.worldPass, false);
}
// How much: nothing at full size, rising as the world shrinks, and no more than the whole difference to the neighbours.
{
  assert.equal(crispFor(1), 0); assert.equal(crispFor(1.2), 0);
  assert.ok(crispFor(.88) > .2 && crispFor(.88) < crispFor(.77) && crispFor(.77) < crispFor(.68));
  assert.equal(crispFor(.6), 1); assert.equal(crispFor(.4), 1);
  globalThis.__koopCrisp = 0; assert.equal(crispFor(.7), 0, 'a comparison can switch it off'); assert.equal(crispFor(1), 0);
  delete globalThis.__koopCrisp;
  // The pass itself: the four neighbours of the world picture, the step added, and the result held within what they show.
  const file = (await import('node:fs')).readFileSync(new URL('../public/app-ext/street-ao.js', import.meta.url), 'utf8');
  const block = file.slice(file.indexOf('  if(crisp>0.){'), file.indexOf('vec3 sourceLight=sceneLight(color.rgb);'));
  assert.match(block, /vec2 px=1\.\/vec2\(textureSize\(image,0\)\);/, 'one texel of the world picture, not of the canvas');
  assert.equal(block.split('textureLod(image,').length, 5, 'four more looks, only while the world is smaller');
  assert.match(block, /color\.rgb=clamp\(color\.rgb\+\(color\.rgb-\(n\+s\+e\+w\)\*\.25\)\*crisp,lo,hi\);/);
  assert.match(block, /vec3 lo=min\(color\.rgb,min\(min\(n,s\),min\(e,w\)\)\), hi=max\(color\.rgb,max\(max\(n,s\),max\(e,w\)\)\);/, 'no halo: never beyond the neighbours');
  // The same arithmetic on numbers: a soft edge gets steeper, a flat field and a single bright dot stay as they are.
  const sharpen = (c, n, s, e, w, k) => Math.min(Math.max(c, n, s, e, w), Math.max(Math.min(c, n, s, e, w), c + (c - (n + s + e + w) / 4) * k));
  assert.equal(sharpen(.5, .5, .5, .5, .5, 1), .5);
  assert.ok(sharpen(.6, .6, .6, .8, .4, 1) === .6 && sharpen(.7, .7, .7, .8, .4, 1) > .7 && sharpen(.5, .5, .5, .8, .4, 1) < .5, 'the two sides of an edge move apart');
  assert.equal(sharpen(1, .2, .2, .2, .2, 1), 1, 'already the brightest of the five');
  assert.ok(sharpen(.7, .7, .7, .8, .4, 1) <= .8 && sharpen(.45, .5, .5, .8, .4, 1) >= .4);
}
console.log('[PASS] A smaller world picture keeps the canvas');

// A slow computer gets a smaller picture while the street capture may read the depth before the target is bound.
// The depth texture must have the new size by then, otherwise it keeps storage of the old size and the picture stays black.
{
  renderer.domElement.width = 1280; renderer.domElement.height = 720;
  const slow = createStreetAO(THREE, renderer, camera);
  assert.equal(slow.render(draw), true);
  const depth = target.depthTexture, bind = renderer.setRenderTarget;
  for (const [w, h] of [[1126, 633], [991, 557], [1280, 720]]) {
    renderer.domElement.width = w; renderer.domElement.height = h;
    const before = depth.version;
    let first = true;
    renderer.setRenderTarget = function (t) {
      if (first) assert.deepEqual([depth.image.width, depth.image.height, depth.version > before], [w, h, true]);
      first = false;
      bind.call(this, t);
    };
    assert.equal(slow.render(draw), true);
  }
  renderer.setRenderTarget = bind;
  slow.dispose();
}
console.log('[PASS] The depth texture follows a new resolution before anything can read it');
