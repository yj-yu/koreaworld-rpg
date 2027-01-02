// The shipped JSON is part of the renderer. Exercise it with the actual
// bridge profiles, including the low graphics path and the legacy fallback.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Mesh, BufferGeometry, Vector3, AdditiveBlending, Raycaster, PerspectiveCamera, OrthographicCamera, Frustum, Matrix4 } from 'three';
import { tSeoulNight, fountainOn, setHanRiverData, setHanWaterShader } from '../src/hanriver.js';
import { buildHanRiverSystem } from '../src/han-river-build.js';
import { createSwim } from '../public/swim/swim.js';
import { BRIDGES } from '../public/nature/banpo.js';
import { decodeTerrainTile, fineHeight } from '../src/chunk-format.js';
import { sampleTri, decodeSurfaceTile, buildTerrainTileMesh } from '../src/streamer.js';
import { bridgeStone } from '../public/props-ext/sign-extras.js';
import { HAN_BRIDGE_PROFILES, deckYAt, offsetAt, hanDecks } from '../src/han-geo.js';
import { pierStations, mapoPiers } from '../public/app-ext/han-parts.js';
import { mapoEdge } from '../src/mapo-section.js';
import { mapoPath } from '../public/app-ext/mapo-bridge.js';
import { hanWater, range, island } from '../scripts/patches/han-water.mjs';
import { lakeRipples, ripples, riverRipples } from '../scripts/patches/water-ripples.mjs';
import { waveLake } from '../src/tree-wind.js';

const json = f => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
const {origin} = json('chunks/manifest.json');
const {hanWater:shader, lake, terrain:groundShaders} = json('data/streamer-shaders.json');
for(const [key,fresh] of Object.entries(hanWater())) assert.equal(JSON.stringify(shader[key]),JSON.stringify(fresh));
// Rebaking the shared waves must leave the local bridge, ice and
// atmospheric depth injections intact, including on a second pass.
assert.equal(lakeRipples(lake[1]), lake[1]);
assert.ok(waveLake(lake[1]).includes('uWave*(1.-ic)'));
assert.ok(!shader.f.includes('phaseLong') && lake[1].includes('phaseLong'));
for(const [code,waves] of [[shader.f,riverRipples],[lake[1],ripples]]) {
  assert.equal(code.split(waves).length,2);
  assert.equal(code.split('windRipples(vW.xz,').length,2);
  assert.equal(code.split('waterGlint(nh,').length,2);
  assert.ok(code.includes('fwidth(vW.xz)'));
}
const raw=json('data/han-river.json');
setHanRiverData(raw);
setHanWaterShader(shader);
// The name stones rest on each parapet even on a rising, turning or
// flared deck. The opening of a slip road must stay clear.
{
  const geo = hanDecks();
  assert.equal(geo.names, raw.bridges);
  let count = 0;
  for (const [i, b] of geo.profiles.entries()) {
    if (/철교$/.test(geo.names[i][0])) continue;
    const d = b.decks[0];
    for (const dir of [1, -1]) for (const sg of [1, -1]) {
      const q = bridgeStone(geo, b, sg, dir);
      assert.ok(q, 'missing stone ' + [i, dir, sg]);
      assert.ok(Math.abs(Math.hypot(q.ux,q.uz)-1)<1e-6);
      const {s} = q, gaps = d.exits?.[+(sg > 0)] || [];
      assert.ok(Math.abs(deckYAt(d,s)-q.y)<.01);
      for (let k=0;k<gaps.length;k+=2) assert.ok(s+1.7<gaps[k] || s-1.7>gaps[k+1]);
      for(const t of [-1.6,0,1.6]) {
        const x = q.x + q.ux*t - b.x1, z = q.z + q.uz*t - b.z1;
        const a = b.ux*x + b.uz*z, l = b.ux*z - b.uz*x - offsetAt(b.curve,a);
        const h = d.mapo ? mapoEdge(a,sg,true)-.15 : geo.slabHalf(d,a,sg)-.25;
        assert.ok(Math.abs(sg*l-h)<.1,'name missed rail '+[i,dir,sg,t,a,l,h]);
      }
      count++;
    }
  }
  assert.equal(count,92);
  const b=geo.profiles[7];
  // Surveyed B2 501 midpoints and the two carriageway pairs at the joins.
  for(const [s,l] of [[-92,-.05],[0,-.45],[220,-.65],[470,-.85],[640,-1.05],[810,-1.13],[890,-.945]])
    assert.ok(Math.abs(offsetAt(b.curve,s)-l)<.12,'Seogang median '+s);
}

// The pier reflections of the water stand at the piers of the bridges, to a metre.
for (const [i,row] of raw.packed.entries()) {
  const line=shader.f.split('\n').find(l=>l.includes('{c=') && l.includes('abs(o.x-('+row[2].toFixed(2)+'))'));
  if (!line) { assert.ok([1,6,10,11,13,18,20].includes(i),'no pier reflections '+i); continue; }
  const at=[...line.matchAll(/c=([-\d.]+)\+([\d.]+)\*clamp\(.*?,0\.,(\d+)\.\);/g)].flatMap(([,a,d,n])=>Array.from({length:+n+1},(_,k)=>+a+d*k));
  const real=pierStations(i,{sa:row[11],sb:row[12]});
  for (const s of at) assert.ok(real.some(p=>Math.abs(p-s)<=1),'reflection without a pier '+i+' '+s);
  for (const s of real) if (s>row[6] && s<row[7]) assert.ok(at.some(p=>Math.abs(p-s)<=1),'pier without a reflection '+i+' '+s);
}
// Test both bridge buffers in the game camera and a light camera. Check
// the rejected triangles directly, independently of the run boxes. A
// skipped triangle must be wholly outside at least one clipping plane.
function bridgeViews(multi) {
  const renderer = { isWebGLRenderer: true, extensions: { has: k => multi && k === 'WEBGL_multi_draw' } };
  const scene = new Scene(), river = buildHanRiverSystem(scene, origin, 3.55, renderer);
  const parts = river.group.children.filter(m => m.receiveShadow && m.geometry.index);
  assert.equal(parts.length, 2);
  const cam = new PerspectiveCamera(65, 844/390, .2, 24000);
  cam.position.set(-4404, 9.5, 3994);
  const light = new OrthographicCamera(-500,500,500,-500,1,3000);
  light.position.set(-2240, 550, 5250);
  light.lookAt(-1840, 1, 5370);
  const frustum = new Frustum(), vp = new Matrix4(), p = new Vector3();
  let count = 0, freed = 0;
  river.nearAt(cam.position.x,cam.position.z);
  const near = river.group.getObjectByName('han-bridge-near');
  const shade = river.group.getObjectByName('han-deck-shadow');
  const g = shade.geometry, deck = river.group.getObjectByName('han-bridge-decks').geometry;
  assert.ok(shade.castShadow && shade.userData.still && shade.userData.farShadow);
  assert.equal(shade.layers.mask, (1<<29)|(1<<28));
  assert.ok(g.attributes.position.count<g.index.count/3);
  assert.notEqual(g.attributes.position,deck.attributes.position);
  assert.ok(g.attributes.position.array.byteLength + g.index.array.byteLength <= 64*1024);
  assert.ok(!cam.layers.test(shade.layers) && g.index.array.byteLength<=40*1024);
  assert.ok(!shade.material.colorWrite && !shade.material.depthWrite);
  shade.updateMatrixWorld();
  let released = 0;
  shade.material.addEventListener('dispose',()=>released++);
  parts.push(near,shade);
  let detail = 0;
  for (const m of parts) {
    const packed = multi && m !== near && m !== shade;
    const g = m.geometry, ix = g.index.array, pos = g.attributes.position;
    assert.equal(!!m.isBatchedMesh, packed);
    if (packed) for (const a of [m._matricesTexture, m._indirectTexture]) a.addEventListener('dispose', () => freed++);
    for (let view = m===shade ? 12 : 0; view <= 12; view++) {
      const shadow = view === 12, eye = shadow ? light : cam;
      if (!shadow) cam.rotation.y = view * Math.PI/6;
      eye.updateMatrixWorld();
      if (shadow) m.onBeforeShadow(renderer, null, cam, light);
      else m.onBeforeRender(renderer, scene, cam);
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).multiply(m.matrixWorld));
      let i = 0;
      function skip(to) {
        for (; i < to; i += 3) {
          const a = ix[i], b = ix[i+1], c = ix[i+2];
          let outside = false;
          for (const plane of frustum.planes) {
            if (plane.distanceToPoint(p.fromBufferAttribute(pos, a)) < 0 &&
                plane.distanceToPoint(p.fromBufferAttribute(pos, b)) < 0 &&
                plane.distanceToPoint(p.fromBufferAttribute(pos, c)) < 0) { outside = true; break; }
          }
          if (!outside) assert.fail('missing bridge face at '+i+' in view '+view);
        }
      }
      for (let j = 0; j < (packed ? m._multiDrawCount : 1); j++) {
        const start = packed ? m._multiDrawStarts[j]/ix.BYTES_PER_ELEMENT : g.drawRange.start;
        const n = packed ? m._multiDrawCounts[j] : g.drawRange.count;
        assert.ok(start >= i && !(start % 6) && !(n % 6) && start+n <= ix.length);
        skip(start);
        i += n;
        if (!shadow) {
          if (m === near) detail += n;
          else count += n/3;
        }
      }
      skip(ix.length);
      if (shadow) m.onAfterShadow(renderer, null, cam, light);
      else m.onAfterRender(renderer, scene, cam);
      assert.deepEqual(g.drawRange, { start: 0, count: Infinity });
      if (packed) {
        assert.equal(m._multiDrawCount, 1);
        assert.equal(m._multiDrawStarts[0], 0);
        assert.equal(m._multiDrawCounts[0], ix.length);
      }
    }
  }
  assert.ok(detail > 0 && detail < near.geometry.index.count*12*.8, 'offscreen railing spans should be omitted');
  // A stationary sun must see the same strips as the player turns.
  const pass = x => {
    light.position.set(x,450,6720);
    light.lookAt(x,0,6740);
    light.updateMatrixWorld();
    shade.onBeforeShadow(renderer, null, cam, light);
    const range={...g.drawRange};
    shade.onAfterShadow(renderer, null, cam, light);
    assert.equal(g.drawRange.count,Infinity);
    return range;
  };
  const local=pass(220);
  assert.ok(local.count>0 && local.count<g.index.count/2);
  for (const yaw of [0,.01,Math.PI,5]) {
    cam.rotation.y=yaw;
    cam.updateMatrixWorld();
    assert.deepEqual(pass(220),local);
  }
  assert.equal(pass(28000).count,0);
  const external = parts[0].onAfterShadow = () => {};
  river.dispose();
  assert.equal(freed, multi ? 4 : 0);
  assert.equal(released,1);
  assert.ok(g.attributes.position && deck.attributes.position);
  assert.equal(parts[0].onAfterShadow, external);
  for (const m of parts) {
    assert.equal(m.onBeforeRender, Object.getPrototypeOf(m).onBeforeRender);
    assert(!m.isBatchedMesh && !m._matricesTexture && !m._indirectTexture && !m._multiDrawCounts && !m._multiDrawStarts);
  }
  return count;
}
const simple = bridgeViews(false), batched = bridgeViews(true);
assert.ok(batched > 0 && batched < simple, 'fewer bridge triangles in the park');

const scene=new Scene(), eye=new Vector3(), han=buildHanRiverSystem(scene,origin,undefined,undefined,eye);
const water=han.group.getObjectByName('han-water');
const {material,geometry}=water, {uniforms:u}=material;
assert.equal(material.fog,true);
assert.ok(u.fogColor.value.isColor && u.fogNear && u.fogFar);
assert.match(material.vertexShader, /#include <fog_vertex>/);
assert.match(material.fragmentShader, /#include <fog_fragment>/);
const {lightMesh:light, fountainMesh:fountain,litBridgeCount:n}=han;
// Banpo uses both rows of 190 nozzles in one pass, including the impact spray.
assert.equal(fountain.geometry.index.count / 3, 380 * 12 * 2);
assert.equal(fountain.material.uniforms.uW.value, han.waterY);
assert.equal(fountain.material.forceSinglePass, true);
assert.equal(fountain.material.depthWrite, false);
assert.equal(n,material.defines.NB);
assert.equal(n,24);
assert.equal(u.uA.value.length,n*4);
assert.equal(u.uB.value.length,n*4);
assert.equal(u.uP.value.length,n*3);
assert.match(material.fragmentShader,/\.16\*uWave/);
assert.equal((material.fragmentShader.match(/skyline\(col,/g)||[]).length,7);
assert.equal(light.material.uniforms.uF,u.uF);
// Without a renderer (tests, WebGPU port) the river keeps its painted reflections.
assert.ok(!('RIVER_MIRROR' in material.defines) && !u.uMirror);
{
  // Low settings copy the frame, higher ones read the last resolved frame. Never both, never from high up.
  const s=new Scene(), log=[];let target=null;
  const r={extensions:{has:()=>false},capabilities:{},getRenderTarget:()=>target,getDrawingBufferSize:v=>v.set(320,180),copyFramebufferToTexture:t=>log.push(t)};
  let m;
  try{ m=buildHanRiverSystem(s,origin,3.55,r).group.getObjectByName('han-water'); }
  catch(e){ assert.fail('mirror setup '+e.message); }
  const cam=new PerspectiveCamera(60,16/9,.3,24e3), info=m.material.uniforms.uMirrorInfo.value, draw=()=>m.onBeforeRender(r,s,cam);
  assert.equal(m.material.defines.RIVER_MIRROR,1);
  cam.position.y=6; draw(); draw();
  assert.equal(log.length,2); assert.equal(log[0],log[1]);
  assert.deepEqual(info.toArray(),[1,0,0,3.55]);
  // At Seorae vU can be negative. When looking along the bank the
  // screen copy and the shallow depth fallback use both banks.\n  // The estimated distance must converge from either side.
  const fragment=m.material.fragmentShader;
  assert.ok(fragment.includes('if(uMirrorInfo.y<.5||depthFit<1.)facing=mix(path/2600.,facing,S(0.,.12,abs(across)));'));
  assert.ok(fragment.includes('float travel=path/facing;'));
  const {uMirror,uMirrorDepth}=m.material.uniforms;
  function unbound() {
    draw();
    assert.equal(info.x,0);
    assert.equal(uMirror.value,null);
    assert.equal(uMirrorDepth.value,null);
  }
  target={samples:4,texture:{},depthTexture:{}}; unbound(); assert.equal(log.length,2);
  const mirror=s.userData.mirror={ready:true,camera:cam,target,texture:target.texture,depth:target.depthTexture,linear:true,vp:cam.projectionMatrix};
  function reflected() {
    draw();
    assert.deepEqual(info.toArray(),[1,1,1,3.55]);
    assert.equal(uMirror.value,target.texture);
    assert.equal(uMirrorDepth.value,target.depthTexture);
    assert.equal(log.length,2);
  }
  reflected();
  target.samples=0; unbound(); // stale ready flag on a reused target
  target.samples=4; reflected();
  // WebGPU draws the world without samples and hands over the finished picture of the last frame.
  target.samples=0; mirror.resolved=true; reflected();
  mirror.ready=false; unbound();
  target.samples=4; delete mirror.resolved;
  mirror.ready=true; reflected();
  cam.position.y=600; unbound();
  // The release build must not strip the copy: phones would get a black river.
  assert.ok(!/RENDERER_DROP = .*copyFramebufferToTexture/.test(readFileSync(new URL('../scripts/vite-three-lean.mjs',import.meta.url),'utf8')));
}
// Check the rendered Hannam pier caps, not only the generated GLSL.
{
  const concrete=han.group.children.find(m=>m.material.customProgramCacheKey()==='cast-concrete');
  const pass={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  concrete.material.onBeforeCompile(pass);
  assert.equal(pass.uniforms.riverClock,u.uF);
  assert.equal(pass.uniforms.riverLevel.value,han.waterY);
  const {position:p,normal:n,uv}=concrete.geometry.attributes;
  // The roadway is painted in metres by the shader. A picture stretched over 30 m of deck blurs every line.
  assert.equal(concrete.material.map,null);
  assert.match(pass.fragmentShader,/vCast\.z<-\.5/);
  assert.ok(!/\bhalf\b/.test(pass.fragmentShader),'a reserved word of GLSL ES');
  const c=concrete.geometry.attributes.color, kinds=new Set();
  // Each channel uses a different origin. Check the complete Mapo spans,
  // including the tapered approaches, while checking all procedural decks.
  let bedEnd=HAN_BRIDGE_PROFILES[12].decks[0].sA;
  const mapo=HAN_BRIDGE_PROFILES[8];
  // Packed axes are rounded, so their inverse uses the squared length.
  const axis2=mapo.ux**2+mapo.uz**2;
  const end=Array.from({length:2},()=>[null,null,-120,mapoPath.start,mapoPath.start]);
  for(let i=0;i<p.count;i++) if(uv.getX(i)>128) {
    const ch=Math.round(uv.getX(i)/256);
    if (ch===5) {
      const b=HAN_BRIDGE_PROFILES[12], d=b.decks[0];
      const s=uv.getY(i), l=uv.getX(i)-256*ch;
      assert.ok(Math.abs(Math.abs(l)-4.4)<.002);
      assert.ok(Math.abs(p.getY(i)-deckYAt(d,s)-.85)<.002);
      const off=l+offsetAt(b.curve,s);
      assert.ok(Math.abs(p.getX(i)-b.x1-b.ux*s+b.uz*off)<.002);
      assert.ok(Math.abs(p.getZ(i)-b.z1-b.uz*s-b.ux*off)<.002);
      if(!(i%4)) {
        assert.equal(s,bedEnd);
        bedEnd=uv.getY(i+1);
        assert.ok(bedEnd>s && uv.getY(i+2)===bedEnd && uv.getY(i+3)===s);
      }
      continue;
    }
    if(ch>1){
      const s=uv.getY(i), x=p.getX(i)-mapo.x1, z=p.getZ(i)-mapo.z1;
      const t=(x*mapo.ux+z*mapo.uz)/axis2, l=(z*mapo.ux-x*mapo.uz)/axis2-offsetAt(mapo.curve,s);
      const side=Math.sign(l), road=mapoPath.road(s), across=uv.getX(i)-256*ch;
      const expected=ch===2?l:ch===3?Math.abs(l)-road:l-side*(road+mapoPath.centre);
      const y=deckYAt(mapo.decks[0],s)+(ch===2?0:ch===3?mapoPath.walk:mapoPath.cycle);
      assert.ok(ch<=4 && Math.abs(t-s)<.002 && Math.abs(p.getY(i)-y)<.001 && Math.abs(across-expected)<.002,'surveyed UV in metres');
      const right=i%4===1 || i%4===2, outer=right===(side>0);
      const limit=mapoEdge(s,side,true);
      const path=outer?Math.min(limit-.27,road+3.27):road+1.19;
      const check=ch===2?mapoEdge(s,side,outer):ch===3?(outer?limit:road):path;
      assert.ok(Math.abs(Math.abs(l)-check)<.002 && (ch!==4 || Math.abs(l)<limit-.255));
      assert.equal(ch,Math.round(uv.getX(i-i%4)/256));
      if(!(i%4)){
        const strips=end[+(side>0)], next=uv.getY(i+2);
        assert.equal(s,strips[ch]);
        assert.ok(next>s && next-s<=5);
        assert.equal(uv.getY(i+1),s);
        assert.equal(uv.getY(i+3),next);
        strips[ch]=next;
      }
      continue;
    }
    const w=Math.round(c.getY(i)*255)*2.56+Math.round(c.getZ(i)*255)/100, k=Math.round(c.getX(i)*255);
    // Kinds 5 to 8 lie side by side on the deck of Gangdong Bridge, measured from their own yellow line.
    assert.ok(k<=9 && w>=7 && w<=60 && ((k>4 && k<9) || Math.abs(Math.abs(uv.getX(i)-256)-w/2)<.006),'deck edge '+[k,w,uv.getX(i)]);
    kinds.add(k);
  }
  assert.equal(bedEnd,HAN_BRIDGE_PROFILES[12].decks[0].sB);
  for(const sides of end) assert.deepEqual(sides.slice(2),[1448,1448,1448]);
  // Mapo uses two measured deck meshes instead of the procedural kind 3.
  assert.deepEqual([...kinds].sort(),[0,1,2,4,5,6,7,8,9]);
  const bridge=HAN_BRIDGE_PROFILES[14], deck=bridge.decks[0];
  const station=536, cx=bridge.x1+station*bridge.ux, cz=bridge.z1+station*bridge.uz;
  let cap=0;
  for(let i=0;i<p.count;i++){
    if(Math.hypot(p.getX(i)-cx,p.getZ(i)-cz)>32 || n.getY(i)<.99) continue;
    if(Math.abs(p.getY(i)-han.waterY-1.8)<.001) {
      assert.equal(uv.getX(i),0,'missing horizontal concrete tag');
      cap++;
    }
  }
  assert.equal(cap,12); // The lid of one oblong caisson, three quads.
  // Rounded piers carry smooth, unit length normals.
  let smooth=0;
  for(let i=0;i<p.count;i++){
    if(Math.hypot(p.getX(i)-cx,p.getZ(i)-cz)>32) continue;
    const l=Math.hypot(n.getX(i),n.getY(i),n.getZ(i));
    assert.ok(Math.abs(l-1)<1e-4,'unnormalised '+l);
    if(uv.getX(i)<0 && uv.getY(i)<1 && Math.abs(n.getY(i))<.01) smooth++;
  }
  assert.ok(smooth>=100,'the Hannam pier is square again: '+smooth);
  assert.ok(uv.array.every(Number.isFinite) && p.array.every(Number.isFinite));
  // No flat soffit: from below, the slab, a girder and a cross beam sit at different heights.
  const near=han.group.getObjectByName('han-bridge-near');
  assert.equal(near.visible,false);
  // Even the first render list needs the details. Moving a second
  // camera during a pass must not dispose the main camera's geometry.
  eye.set(cx,20,cz);
  han.update(1,null,'noon');
  const collected=near.geometry, other=new PerspectiveCamera();
  other.position.set(-3661,20,9000);other.updateMatrixWorld();
  concrete.onBeforeRender(null,scene,other,concrete.geometry,concrete.material);
  concrete.onAfterRender(null,scene,other,concrete.geometry,concrete.material);
  assert.equal(near.geometry,collected);
  assert.ok(near.visible && near.material===concrete.material);
  const tris=near.geometry.index.count/3;
  assert.ok(tris>5000 && tris<40000,'near parts '+tris);
  assert.ok(near.geometry.attributes.position.array.every(Number.isFinite));
  const heights=new Set(), up=new Raycaster(new Vector3(),new Vector3(0,1,0));
  for(let s=600;s<612;s+=.25) for(let l=-16;l<=16;l+=2) {
    up.ray.origin.set(bridge.x1+bridge.ux*s-bridge.uz*l,han.waterY+1,bridge.z1+bridge.uz*s+bridge.ux*l);
    const hit=up.intersectObjects([concrete,near],false)[0];
    assert.ok(hit,'hole in the soffit');
    // Nothing hangs below the old underside, so clearances are unchanged.
    assert.ok(hit.point.y>deckYAt(deck,s)-deck.t-.01,'low part '+hit.point.y);
    heights.add(Math.round((deckYAt(deck,s)-hit.point.y)*4)/4);
  }
  assert.ok(heights.size>=3,'flat soffit '+[...heights]);
  // Mapo uses its own measured deck and groups the thin posts by station.
  // Probe the rendered surface, independently of collision and the railing batch.
  // A continuous slab under the median would still pass a count of nearby posts.
  const down = new Raycaster(new Vector3(), new Vector3(0,-1,0), 0, 2);
  for (const s of [302.5, 677.5, 1022.5]) {
    const centre = offsetAt(mapo.curve,s), grade = deckYAt(mapo.decks[0],s);
    const surface = lateral => {
      const t = centre + lateral;
      down.ray.origin.set(mapo.x1 + s*mapo.ux - t*mapo.uz, grade + 1,
                          mapo.z1 + s*mapo.uz + t*mapo.ux);
      return down.intersectObject(concrete,false)[0];
    };
    for (const lane of [-12,12]) {
      const hit = surface(lane);
      assert.ok(hit && Math.abs(hit.point.y-grade)<.06, 'Mapo deck at '+[s,lane]);
    }
    assert.equal(surface(0),undefined,'Mapo open median at '+s);
  }
  // The cast finish wraps the shaft beneath the cap, at the same stations
  // as the collision-free fittings. Do not tag the warning stripes.
  const wet=mapoPiers.stations.find(s=>mapoPiers.wet(s) && s>=500);
  for(const side of [-1,1]){
    const t=offsetAt(mapo.curve,wet)+mapoPiers.centre(mapoEdge,wet,side);
    const col=new Raycaster(new Vector3(mapo.x1+mapo.ux*(wet-3)-t*mapo.uz,han.waterY+4,
      mapo.z1+mapo.uz*(wet-3)+t*mapo.ux),new Vector3(mapo.ux,0,mapo.uz),0,3);
    const face=col.intersectObject(concrete,false)[0];
    assert.ok(face && face.uv.x<0 && face.uv.y> -2 && face.uv.y<= -1,'bare Mapo shaft');
  }
  for(const s of [300,675,1020]){
    const x=mapo.x1+s*mapo.ux,z=mapo.z1+s*mapo.uz;
    han.nearAt(x,z);
    assert.ok(near.visible && near.geometry.index.count/3<40000);
    const a=near.geometry.attributes.position;
    let posts=0;
    for(let j=0;j<a.count;j++)if(Math.hypot(a.getX(j)-x,a.getZ(j)-z)<35)posts++;
    assert.ok(posts>100,'Mapo near railing posts at '+s);
  }
  const steel=han.group.children.find(m=>m.material.customProgramCacheKey()==='painted-steel');
  for(const mesh of [concrete,steel,near,light]) {
    const {color,position}=mesh.geometry.attributes;
    assert.ok(color.normalized && color.array instanceof Uint8Array);
    assert.equal(color.count,position.count);
  }
  // The Seogang arch spans the two road halves on the north side of
  // Bamseom. Its crown straddles the surveyed median. Drive down the A2
  // lane centres and walk down both paths without hitting a steel rib.
  {
    const b = HAN_BRIDGE_PROFILES[7];
    const p=steel.geometry.getAttribute('position'), indices=steel.geometry.index.array;
    const nearby=[];
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i], x=p.getX(a)-b.x1, z=p.getZ(a)-b.z1;
      const s=x*b.ux+z*b.uz, l=z*b.ux-x*b.uz;
      if(s>=940 && s<=1110 && Math.abs(l)<20) nearby.push(a,indices[i+1],indices[i+2]);
    }
    const geo=new BufferGeometry().setAttribute('position',p).setIndex(nearby);
    const arch=new Mesh(geo,steel.material);
    const cast = (s,l,top,depth) => {
      const p = new Vector3(b.x1+b.ux*s-b.uz*l,top,b.z1+b.uz*s+b.ux*l);
      return new Raycaster(p,new Vector3(0,-1,0),0,depth).intersectObject(arch,false)[0];
    };
    for(const g of [-1,1]){
      const peak=cast(1024,-1.26+2*g,60,4);
      assert.ok(peak && Math.abs(peak.point.y-58.92)<.04,'arch centred over the median');
      for (const s of [949.25,1098.75]) assert.ok(cast(s,-1.2+16.2*g,27,4),'arch springing');
    }
    for(let s=950;s<=1099;s+=5){
      for(const l of [-10.9,-7.4,-4,1.54,5,8.45]) assert.ok(!cast(s,l,28.8,4.6),'steel over a lane at '+s);
      for(const l of [-14,11.9]) assert.ok(!cast(s,l,26.5,2.2),'steel in a walkway at '+s);
    }
    geo.dispose();
    const cx=b.x1+b.ux*1024,cz=b.z1+b.uz*1024;
    han.nearAt(cx,cz);
    const caster=han.group.getObjectByName('han-deck-shadow');
    const casts=()=>han.group.children.filter(o=>o.castShadow && o.layers.mask===((1<<29)|(1<<28)));
    assert.deepEqual(casts().map(o=>o.name),[caster.name],'one draw for the arch and banks per light');
    const g=caster.geometry, verts=g.attributes.position;
    const probe=new Mesh(g,caster.material);
    probe.position.copy(caster.position);
    probe.updateMatrixWorld();
    caster.updateMatrixWorld();
    const light=new OrthographicCamera(-95,95,95,-95,.1,220);
    const shadowAt=(x,z)=>{
      light.position.set(x,150,z);
      light.lookAt(x,0,z);
      light.updateMatrixWorld();
      caster.onBeforeShadow(null,null,null,light);
      const range={...g.drawRange};
      caster.onAfterShadow();
      return range;
    };
    const span=shadowAt(cx,cz);
    assert.ok(span.count>=416*3 && span.count<g.index.count/2);
    const point=new Vector3();
    for (let i=span.start; i<span.start+span.count; i++)
      assert.ok(g.boundingSphere.containsPoint(point.fromBufferAttribute(verts,g.index.array[i])));
    for (const side of [-1,1]) {
      const at=-1.26+2*side;
      const eye=new Vector3(cx-b.uz*at,60,cz+b.ux*at);
      const hit=new Raycaster(eye,new Vector3(0,-1,0),0,4).intersectObject(probe,false)[0];
      assert.ok(hit && Math.abs(hit.point.y-58.8)<.04,'crown shadow just inside the visible steel');
      assert.ok(3*hit.faceIndex>=span.start && 3*hit.faceIndex<span.start+span.count);
    }
    assert.equal(shadowAt(1e6,1e6).count,0);
    han.nearAt(1e6,1e6);
    han.nearAt(cx,cz);
    assert.equal(casts().length,1);
    assert.equal(caster.geometry,g);
    assert.deepEqual(shadowAt(cx,cz),span);
  }
  // Both lookouts sit on lifts at the south end. The rail is cut
  // across exactly the walking link, not across the whole lay-by.
  {
    const b = HAN_BRIDGE_PROFILES[12], d = b.decks[0];
    const p = (s,l,h) => {
      l += offsetAt(b.curve,s);
      return new Vector3(b.x1+b.ux*s-b.uz*l, deckYAt(d,s)+h, b.z1+b.uz*s+b.ux*l);
    };
    const at = s => { const a=p(s,0,2); han.nearAt(a.x,a.z); };
    // The two Line 4 tracks share a single bed. Two coincident top
    // faces at the same depth used to fight each other in oblique views.
    for (const k of [61,370,778,1015]) for (const l of [-2.1,.07,2.4]) {
      const hits = new Raycaster(p(k,l,1.2),new Vector3(0,-1,0),0,.6).intersectObject(concrete,false);
      assert.equal(hits.length,1,'one track bed at '+[k,l]);
      assert.ok(Math.abs(hits[0].point.y-deckYAt(d,k)-.85)<.01);
    }
    at(40);
    const local = near.geometry;
    for (const [i,e] of [-1,1].entries()) {
      const {edge,cafe:[s,l]} = d.bays[i];
      const y = deckYAt(d,s), rim = offsetAt(edge,s);
      const cast = (mesh,l,h=18) => new Raycaster(p(s,e*l,h),new Vector3(0,-1,0),0,26).intersectObject(mesh,false)[0]?.point.y;
      assert.ok(Math.abs(cast(concrete,l+1)-y-10.25)<.02, 'glazed roof');
      // A4 puts the west landing under the projecting roof.
      for (let k=rim+.1;k<l-6;k+=.2)
        assert.ok(Math.abs(cast(concrete,k,1.7)-y)<.02, 'continuous walkway floor');
      assert.ok(Math.abs(cast(concrete,rim-1)-y)<.02, 'pavement');
      const shade=han.group.getObjectByName('han-deck-shadow');
      // The shadow caster is deliberately invisible to gameplay rays.
      const probe=new Mesh(shade.geometry,shade.material);
      probe.position.copy(shade.position);
      probe.updateMatrixWorld();
      for (const [k,h] of [[l+1,18],[rim+3,1.7],[rim-1,1.7]])
        assert.ok(Math.abs(cast(probe,k,h)+.32-cast(concrete,k,h))<.02,'shadow of the lift roof, footbridge and deck');
      const floor = (i ? 11.6 : 11.98)-y;
      const door = new Raycaster(p(s+.5,e*(l-7),floor+1),new Vector3(-b.uz*e,0,b.ux*e),0,1.2);
      assert.ok(door.intersectObject(near,false).length,'ground-level lift door');
      const rail = k => new Raycaster(p(k,e*(offsetAt(edge,k)-1),.32),new Vector3(-b.uz*e,0,b.ux*e),0,1.2).intersectObject(concrete,false);
      assert.ok(!rail(s).length && rail(s-3).length && rail(s+3).length);
    }
    at(440); assert.equal(near.geometry,local);
    at(515);
    const riverOnly = near.geometry;
    assert.notEqual(riverOnly,local);
    at(440); assert.equal(near.geometry,riverOnly);
    at(380); assert.notEqual(near.geometry,riverOnly);
  }
  // Away from the river the extra batch is not drawn. The triangle total stays bounded.
  eye.set(-3661,20,9000);
  han.update(2,null,'noon');
  assert.equal(near.visible,false);
  assert.equal(near.geometry.index,null,'release the railing batch after leaving');
  let total=0;
  han.group.children.forEach(m=>total+=(m.geometry.index?.count||0)/3);
  assert.ok(total+40000<355000,'bridge triangles '+total);
  console.log('Hannam near parts',tris,'all bridges',total,'soffit levels',heights.size);
  // Looking to either side of Mapo from Yeouido used to submit its entire
  // deck (over 130k triangles) even though the bridge was outside the view.
  const camera=new PerspectiveCamera(65,844/390,.3,24e3), point=new Vector3();
  // The station order differs from the construction order. Every quad
  // must still appear exactly once and keep its original winding.
  const g=concrete.geometry, indices=g.index.array, seen=new Uint8Array(g.attributes.position.count/4);
  assert.equal(indices.length,seen.length*6);
  for(let i=0;i<indices.length;i+=6) {
    const j=indices[i];
    if(j%4 || j>=seen.length*4 || seen[j/4]++ || indices[i+1]!==j+1 || indices[i+2]!==j+2 ||
        indices[i+3]!==j || indices[i+4]!==j+2 || indices[i+5]!==j+3) assert.fail('deck quad '+i);
  }
  for(const angle of [30,240,0,'north','south']) {
    const onDeck=typeof angle==='string';
    if(onDeck) {
      // Looking along either carriageway used to submit all of Mapo.
      const dir=angle==='north'?1:-1;
      const x=mapo.x1+675*mapo.ux,z=mapo.z1+675*mapo.uz;
      camera.position.set(x,22,z);
      camera.lookAt(x+dir*300*mapo.ux,20,z+dir*300*mapo.uz);
    } else {
      camera.position.set(-4659,18.19,4504.57);
      camera.rotation.set(8*Math.PI/180,angle*Math.PI/180,0,'YXZ');
    }
    camera.updateMatrixWorld();
    const view=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const mesh of [concrete,steel]) {
      const g=mesh.geometry, attr=g.attributes.position;
      mesh.onBeforeRender(null,scene,camera,g,mesh.material);
      const {start,count}=g.drawRange;
      if(mesh===concrete && angle) assert.ok(count>0 && count/3<(onDeck?125e3:65e3),'culled Mapo at '+angle);
      // A skipped quad must lie entirely beyond one plane. This also
      // checks the first and last indices when the view turns back.
      for(let i=0;i<g.index.count;i+=6) if(i<start || i>=start+count) {
        const j=g.index.getX(i);
        let outside=false;
        for(const plane of view.planes) {
          let k=0;
          while(k<4 && plane.distanceToPoint(point.fromBufferAttribute(attr,j+k))<0) k++;
          if(k===4) { outside=true; break; }
        }
        if(!outside) assert.fail('missing bridge quad '+j+' at '+angle);
      }
      mesh.onAfterRender(null,scene,camera,g,mesh.material);
      assert.deepEqual(g.drawRange,{start:0,count:Infinity},'a ray after drawing must see the full bridge');
    }
  }
}
assert.ok(light.material.forceSinglePass && !light.material.depthWrite);
assert.equal(light.material.blending,AdditiveBlending);
// The old ribbon ended in the water between the park and Gavit. Cast
// into the inlet from above, including the shared edge and both sides of it.
const site=json('data/world-static.json').heroLandmarks.find(m=>m.id==='sebit');
const cx=(site.lon-origin.lon)*origin.kx, cz=(origin.lat-site.lat)*origin.kz;
const probe=new Raycaster(new Vector3(),new Vector3(0,-1,0));
for (const [x,z] of [[45,89],[20,101],[5,109],[-16,118],[30,64],[15,60]]) {
  probe.ray.origin.set(cx+x,50,cz+z);
  const hits=probe.intersectObject(water);
  assert.equal(hits.length,1,'overlap or missing Banpo water '+[x,z]);
  assert.ok(Math.abs(hits[0].point.y-han.waterY)<.001);
  assert.ok(hits[0].uv.x>-.052,'bank fade reaches the park approach');
}
assert.equal((shader.f.match(/shine\+=walkway\(/g)||[]).length,5);
assert.equal((shader.f.match(/sevit\(shine,nearest,/g)||[]).length,3);
// The Seorae channel extends beyond the river ribbon. Test both the
// rendered surface and the water a swimmer finds under each footbridge.
{
  // The distant canopy used to raise the bed past the river level.
  // Keep the whole ribbon in the protected area, even at its tips.
  const crown = groundShaders[5];
  assert.ok(crown.includes('edge=abs(ground.xz-vec2(2000.,1000.))-vec2(21500.,6500.);'));
  assert.ok(crown.includes('dry=max((ground.y-4.)*.25,max(edge.x,edge.y)*.001);'));
  assert.ok(crown.includes('7.*wood*smoothstep(0.,1.,dry)*smoothstep(480.,860.,distance(ground,cameraPosition))'));
  const p = water.geometry.attributes.position;
  for (let v = 0; v < p.count; v++) {
    assert.ok(Math.abs(p.getX(v) - 2000) < 21500 && Math.abs(p.getZ(v) - 1000) < 6500 && p.getY(v) < 4);
  }
  // A downward ray at the Han alone misses the independent stream
  // mesh. No local stream may draw another level over this inlet.
  const tiles = [];
  for (const i of [0, 1]) {
    const buf = readFileSync(new URL('../public/chunks/height_' + i + '_6.bin', import.meta.url));
    const tile = decodeSurfaceTile(buf);
    tiles.push(tile);
    const { lake, col, pos, idx } = await buildTerrainTileMesh(buf, true, true, null, tile);
    // A dry cover code did not stop the 40 m water filter turning the
    // actual mesh blue. Inspect vertices from drawn triangles.
    const [x, z] = i ? [1280, 6340] : [790, 6600];
    const k = idx.find(v => pos[3 * v] === x && pos[3 * v + 2] === z);
    assert(k != null && pos[k * 3 + 1] > han.waterY + .45);
    assert(col[k * 3 + 1] > 1.5 * col[k * 3 + 2], 'blue grass on the bank at ' + [x, z]);
    // The aerial view from (1064, 476, 6557) used to show a bar
    // across the east channel even though the bed was submerged.
    if (i === 1) {
      const v = idx.find(v => pos[v * 3] === 1300 && pos[v * 3 + 2] === 6364);
      assert.ok(v != null && pos[v * 3 + 1] < han.waterY, 'east channel bed');
      probe.ray.origin.set(1300, 476, 6364);
      assert.equal(probe.intersectObject(water).length, 1);
    }
    if (!lake) continue;
    for (let k = 0; k < lake.pos.length; k += 3) {
      const x = lake.pos[k], z = lake.pos[k + 2];
      assert(!han.inletAt(x, z), 'second stream surface at ' + [x, z]);
    }
  }
  const tile = x => tiles[Math.floor(x / 1000)];
  const heightAt = (x, z) => fineHeight(tile(x), x, z);
  const coverAt = (x, z) => {
    const t = tile(x);
    return t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)];
  };
  const G = { hanRiver: han, heightAt, coverAt, st: { pos: new Vector3(), mode: 'walk' } };
  const swim = createSwim({ G, THREE: { Raycaster, Vector3 }, toast() {} });
  const at = (x, z) => {
    probe.ray.origin.set(x, 50, z);
    const hits = probe.intersectObject(water);
    assert.equal(hits.length, 1, 'gap or double water at ' + [x, z]);
    assert.ok(Math.abs(hits[0].point.y - han.waterY) < .001);
    assert.ok(hits[0].uv.x > -.066, 'water fades before the bank at ' + [x, z]);
    assert.ok(heightAt(x, z) < han.waterY - .1, 'dry channel at ' + [x, z]);
    assert.equal(swim.waterAt(x, z)?.han, true);
  };
  for (const [a, b, c, d] of BRIDGES) {
    const x = (a + c) / 2, z = (b + d) / 2;
    at(x, z);
    assert.equal(swim.query(x, z)?.S, han.waterY);
    assert.equal(swim.query(a, b), null);
    assert.equal(swim.query(c, d), null);
  }
  for (const [x, z] of [[844, 6629], [885, 6621], [962, 6615], [1068, 6580],
    [1158, 6543], [1210, 6490], [1304, 6370]]) at(x, z);
  // A dry loop at each end used to pick up water from the wider mask.
  for (const [x, z] of [[780, 6580], [790, 6600], [1160, 6560], [1300, 6340], [1290, 6350]]) {
    assert(heightAt(x, z) > han.waterY + .45);
    assert.equal(coverAt(x, z), 2, 'water colour on the path at ' + [x, z]);
    assert.equal(swim.query(x, z), null);
  }
  // The coarse water mask reaches up onto the grass. Do not fall
  // through to the generic swim rule on either dry bank.
  for (const [x, z] of [[839, 6619], [1160, 6561], [1219, 6429]]) {
    assert(heightAt(x, z) > han.waterY);
    assert(!swim.waterAt(x, z)?.deep, 'dry bank at ' + [x, z]);
    assert.equal(swim.query(x, z), null);
  }
  swim.dispose();
}
const {axis,uv,position}=light.geometry.attributes;
const triangles=light.geometry.index.count/3;
// The surveyed decks (src/han-survey.js) bend where the flat ones ran straight, so their light sweeps have more pieces. So has the measured curve of Mapo Bridge.
assert.ok(triangles<10700 && triangles===position.count/2);
assert.equal(axis.count,position.count);
assert.equal(uv.count,position.count);
const vec=(a,i)=>new Vector3().fromBufferAttribute(a,i);
for(let i=0;i<position.count;i+=4) {
  const p=vec(position,i), q=vec(position,i+1), d=q.clone().sub(p);
  assert.ok(d.length()>.003, 'zero length light '+i);
  assert.ok(vec(position,i+2).equals(q) && vec(position,i+3).equals(p));
  for(let j=i;j<i+4;j++) {
    assert.ok(d.distanceTo(vec(axis,j))<.003,'ribbon tangent '+j);
    assert.ok(Math.sign(uv.getX(j))===(j-i<2?-1:1) && Math.abs(uv.getX(j))<=1.61);
  }
}
// Bands may reorder the index but never the ribbons or the endpoints
// shared with the reflection uniforms. Check rejection against the actual
// shader distances, independently of the builder's bounds.
{
  const g=light.geometry, indices=g.index.array, seen=new Uint8Array(position.count/4);
  for (let i=0;i<indices.length;i+=6) {
    const j=indices[i];
    assert.equal(j%4,0);
    assert.equal(seen[j/4]++,0);
    assert.deepEqual(Array.from(indices.subarray(i,i+6)),[j,j+1,j+2,j,j+2,j+3]);
  }
  const view=new Matrix4(), point=new Vector3(), cam=new PerspectiveCamera();
  const check=eye=>{
    eye.updateMatrixWorld();
    view.multiplyMatrices(eye.matrixWorldInverse,light.matrixWorld);
    light.onBeforeRender(null,scene,eye);
    const {start,count}=g.drawRange;
    assert.equal(start%6,0);
    assert.equal(count%6,0);
    assert.ok(start+count<=indices.length);
    for (let i=0;i<indices.length;i+=6) {
      if (i>=start && i<start+count) continue;
      const j=indices[i], reach=Math.abs(uv.getX(j))<.02 ? 3100 : 4900;
      for (let k=j;k<=j+1;k++) {
        assert.ok(point.fromBufferAttribute(position,k).applyMatrix4(view).length()>=reach,'lost light at '+k);
      }
    }
    light.onAfterRender();
    assert.equal(g.drawRange.start,0);
    assert.equal(g.drawRange.count,Infinity);
    return [start,count];
  };
  for (const x of [-14200,-4300,227,11050,19200]) {
    cam.position.set(x,45,6200);
    const range=check(cam);
    cam.rotation.y+=Math.PI;
    assert.deepEqual(check(cam),range,'turning must not change the light range');
    assert.ok(range[1]<indices.length*.7);
    if (x===227) assert.ok(range[1]>0);
  }
  light.matrixWorld.makeScale(.4,2,.7).setPosition(3200,20,-500);
  const ortho=new OrthographicCamera();
  ortho.position.set(2600,50,3000);
  check(ortho);
  light.matrixWorld.identity();
  cam.position.set(0,50,-20000);
  assert.deepEqual(check(cam),[0,0]);
  light.onBeforeRender(null,scene,{isArrayCamera:true});
  assert.equal(g.drawRange.count,Infinity);
  light.onAfterRender();
}
// The same coordinates drive both distant lamp quads and reflected rays.
// WebGL2 has at least 224 fragment uniform vectors. Reserve 16 for the
// palette, sun, camera, wind, texture and time in addition to the crossings.
assert.equal(u.tSeoulNight,tSeoulNight);
assert.ok(shader.shore.length+3*n+16<=224);
assert.equal(u.uRows.value.length,shader.shore.length*4);
const banks=new Set();
let lampRows=0;
for(let i=0;i<position.count;i+=4) {
  if(Math.abs(uv.getX(i))>=.02) continue;
  const a=vec(position,i),b=vec(position,i+1);
  assert.deepEqual([a.toArray(),b.toArray()],shader.shore[lampRows]);
  assert.deepEqual(u.uRows.value.slice(4*lampRows,4*lampRows+4),[a.x,a.z,b.x,b.z]);
  const metres=Math.hypot(b.x-a.x,b.z-a.z);
  assert.ok(metres>=80 && metres<=720);
  assert.ok(a.y>=12 && b.y>=12 && a.y<=38 && b.y<=38);
  for(const [x,z] of [[-4350,3260],[1606,5625],[8515,4782]]) {
    if(Math.abs(a.x-x)<600) banks.add(x+','+Math.sign(a.z-z));
  }
  lampRows++;
}
assert.equal(lampRows,shader.shore.length);
assert.equal(banks.size,6,'both banks at Yeouido, Banpo and Ttukseom');
for(const low of [false,true]) {
  for(const [tod,k] of [['night',1],['sunset',.55],['noon',0]]) {
    han.update(43.25,null,tod,low);
    assert.equal(light.visible,k>0);
    // 분수는 가동 철(3월 15일 ~ 10월 31일)에만 켜진다. 게임 시각이 없는 여기서는 철 안이면 예전처럼 해 질 녘과 밤 (tests/banpo-fountain-season.mjs)
    assert.equal(fountain.visible,fountainOn(Date.now(),undefined,false)<0 && k>0 && !low);
    assert.equal(u.uBanpo.value.z, Number(fountain.visible), 'only show the fountain reflection while the jets are visible');
    assert.ok(u.uBanpo.value.y > u.uBanpo.value.x, 'the jet span follows increasing deck stations');
    assert.equal(fountain.material.uniforms.uN.value, tod === 'sunset' ? .6 : k);
    assert.equal(fountain.material.uniforms.uT.value, 43.25);
    assert.equal(u.uF.value.z,k);
    assert.equal(u.uF.value.x,43.25);
  }
}

// The sky probe can be replaced between frames. A dry sky must not
// inherit the previous rain mask, including on the low graphics path.
const sky = { isPMREMTexture: true, isCubeTexture: true };
scene.environment = sky;
han.update(2, null, 'noon', false, { wet: .65, cloudO: .81 });
assert.equal(u.uRiverSky.value, sky);
assert.deepEqual(u.uRiverLight.value.toArray(), [1, .65, .81]);
const sunlight = u.uF.value.y;
scene.environment = { ...sky };
han.update(3, null, 'noon', true, { wet: .52 }, .7);
assert.equal(u.uRiverSky.value, scene.environment);
assert.deepEqual(u.uRiverLight.value.toArray(), [1, 0, .52]);
assert.ok(u.uF.value.y < sunlight);
scene.environment = null;
han.update(4, null, 'noon');
assert.equal(u.uRiverSky.value, null);
assert.deepEqual(u.uRiverLight.value.toArray(), [0, 0, 0]);
assert.equal(u.uF.value.y, sunlight);

// The three-candidate fragment loop must cover every span that could
// contribute to a reflection. vIndex is linear over each water triangle.
// Clip each triangle by the supporting planes of a capsule surrounding
// the bridge. The values at the clipped vertices bound the whole subset.
const spans=Array.from({length:n},(_,i)=>{
  const [x,z,ux,uz]=u.uA.value.slice(i*4,i*4+4);
  const [a,b,w,h]=u.uB.value.slice(i*4,i*4+4);
  assert.ok(Math.abs(Math.hypot(ux,uz)-1)<1e-5 && b>a && w && Math.abs(h)>1);
  return {x,z,ux,uz,a,b,w,h,mid:x+ux*(a+b)*.5};
});
// Two lamps on each side of each arch, 20 metres from the springings.
const seong=spans.find(s=>Math.abs(s.x-raw.packed[raw.bridges.findIndex(b=>b[0]==='성산대교')][2])<.01);
assert.ok(seong && shader.f.includes('abs(o.x-('+seong.x.toFixed(2)+'))'));
const spots=[];
for(let i=0;i<position.count;i+=4) {
  const p=vec(position,i), q=vec(position,i+1);
  if(Math.abs(q.y-p.y-.46)>.002 || Math.abs(p.x-seong.x)>600) continue;
  const x=p.x-seong.x, z=p.z-seong.z;
  const s=x*seong.ux+z*seong.uz;
  const side=z*seong.ux-x*seong.uz;
  if(s>=seong.a && s<=seong.b+45 && Math.abs(side)<seong.w+1) spots.push({s,side});
}
assert.equal(spots.length,28);
for(let s=124;s<900;s+=120) {
  for(const delta of [20,100]) for(const sign of [-1,1])
    assert.ok(spots.some(p=>Math.abs(p.s-s-delta)<.05 && Math.sign(p.side)===sign));
}
assert.equal(spans.filter(r=>r.h<0).length,1);
assert.equal(spans.filter(r=>r.w<0).length,1);
// Isolated pin lights used to disappear at an oblique angle, even in
// clear view. The brightest two crossings can reach nearly a kilometre
// without exceeding the three-bridge neighbourhood.
assert.ok(range.standard>=580 && range.bright>=950);
for (const p of spans.filter(s=>s.w<0 || s.h<0)) {
  const ramp=p.w<0?'당산철교':'반포대교';
  assert.equal(raw.bridges[raw.packed.findIndex(e=>Math.abs(e[2]-p.x)<.01)][0],ramp);
}
const deck=spans.find(s=>Math.abs(s.x-raw.packed[raw.bridges.findIndex(b=>b[0]==='한강대교')][2])<.01);
assert.ok(deck && shader.f.includes('abs(o.x-('+deck.x.toFixed(2)+'))'));
const dem=new Map();
function terrain(s,u) {
  const x=deck.x+s*deck.ux-u*deck.uz, z=deck.z+s*deck.uz+u*deck.ux;
  const name='height_'+Math.floor(x/1000)+'_'+Math.floor(z/1000)+'.bin';
  if(!dem.has(name))dem.set(name,decodeTerrainTile(readFileSync(new URL('../public/chunks/'+name,import.meta.url))));
  const t=dem.get(name);
  return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
}
// Sample the clear channels as well as the sheltered part of the western
// shore. The soft transition is an estimate, not a measured shore line.
for(const u of [-210,-140,-70,0,70,140,210]) {
  const centre=island.centre+island.skew*u;
  const r=island.a*Math.sqrt(1-((u-island.lateral)/island.b)**2);
  for (const shift of [-.5,0,.5]) assert.ok(terrain(centre+shift*r,u)>5);
  for (const shift of [-1.8,1.8]) assert.ok(terrain(centre+shift*r,u)<4);
}
const pts=geometry.attributes.position;
function vertex(i) {
  const x=pts.getX(i), z=pts.getZ(i);
  let idx=0;
  for(let j=1;j<n;j++) if(Math.abs(x-spans[j].mid)<Math.abs(x-spans[idx].mid))idx=j;
  return [x,z,idx];
}
function clip(points,dist) {
  const out=[];
  for(let i=0;i<points.length;i++) {
    const a=points[i], b=points[(i+1)%points.length], da=dist(a), db=dist(b);
    if(da>=0)out.push(a);
    if((da>=0)!==(db>=0))out.push(a.map((k,j)=>k+(b[j]-k)*da/(da-db)));
  }
  return out;
}
const v=Array.from({length:pts.count},(_,i)=>vertex(i)), index=geometry.index.array;
let regions=0, worst=0;
for(let k=0;k<n;k++) {
  const {x,z,ux,uz,a,b,w,h:height}=spans[k];
  const reach=w<0 || height<0 ? range.bright : range.standard;
  const planes=Array.from({length:16},(_,j)=>{
    const angle=j*Math.PI/8, dx=Math.cos(angle), dz=Math.sin(angle);
    const dot=ux*dx+uz*dz;
    const h=Math.max((a-16)*dot,(b+16)*dot)+Math.abs(w)+reach;
    return ([px,pz])=>h-(px-x)*dx-(pz-z)*dz;
  });
  let hits=0;
  for(let j=0;j<index.length;j+=3) {
    let poly=[v[index[j]],v[index[j+1]],v[index[j+2]]];
    for(const plane of planes) {
      poly=clip(poly,plane);
      if(!poly.length)break;
    }
    if(!poly.length)continue;
    hits++;
    for(const [px,pz,value] of poly) {
      const i=Math.min(Math.max(0,Math.round(value)-1),n-3);
      worst=Math.max(worst,Math.abs(k-value));
      assert.ok(k>=i && k<i+3, 'reflection dropped '+[k,px,pz,value]);
    }
  }
  assert.ok(hits);
  regions+=hits;
}
// Detail is rebuilt on approach. No discarded array is shared with the
// concrete, the other bridges or the next copy of the same railings.
{
  const near=han.group.getObjectByName('han-bridge-near');
  const b=HAN_BRIDGE_PROFILES[8],x=b.x1+675*b.ux,z=b.z1+675*b.uz;
  han.nearAt(x,z);
  const first=near.geometry,events=[],prior=globalThis.__koopRest;
  function watch(g){
    assert(near.visible);
    if(ArrayBuffer.prototype.transfer)for(const a of [...Object.values(g.attributes),g.index]){
      assert.equal(a.array.byteLength,a.array.buffer.byteLength);
    }
    g.addEventListener('dispose',()=>events.push(['dispose',g]));
  }
  const fixed=han.group.getObjectByName('han-deck-shadow').geometry;
  let released=0;
  fixed.addEventListener('dispose',()=>released++);
  watch(first);
  try {
    globalThis.__koopRest={discard(g){ events.push(['discard',g]); }};
    han.nearAt(x,z);
    assert.equal(events.length,0);
    han.nearAt(1e6,1e6);
    assert(!near.visible);
    assert.deepEqual(events,[['discard',first],['dispose',first]]);
    assert.equal(released,0);
    han.nearAt(x,z);
    const second=near.geometry;
    watch(second);
    assert.equal(han.group.getObjectByName('han-deck-shadow').geometry,fixed);
    assert.notEqual(first,second);
    assert.deepEqual(second.attributes.position.array,first.attributes.position.array);
    han.dispose();
    assert.equal(light.onBeforeRender,Object.getPrototypeOf(light).onBeforeRender);
    assert.equal(light.onAfterRender,Object.getPrototypeOf(light).onAfterRender);
    han.nearAt(x,z);
    han.dispose();
    assert(!near.visible);
    assert.deepEqual(events.slice(2),[['discard',second],['dispose',second]]);
    assert.equal(released,1);
  } finally {
    if(prior===undefined)delete globalThis.__koopRest;
    else globalThis.__koopRest=prior;
  }
}
assert.equal(scene.children.length,0);
// A lost context invalidates the cached corners. Restore the exact target
// or fall back to procedural noise when a float attachment fails.
{
  assert.equal(material.defines.RIVER_LATTICE,undefined);
  const canvas=new EventTarget(), previous={};
  let bound=previous, complete=true, draws=0, released=0;
  const renderer={
    domElement:canvas, extensions:{has:key=>key==='EXT_color_buffer_float'},
    getRenderTarget:()=>bound, setRenderTarget:t=>{bound=t;},
    getContext:()=>({FRAMEBUFFER_COMPLETE:1, checkFramebufferStatus:()=>+complete}),
    render(mesh) {
      assert.equal(mesh.material.fragmentShader,shader.lattice);
      assert.deepEqual([bound.width,bound.height],[289,289]);
      if(!draws) bound.addEventListener('dispose',()=>released++);
      draws++;
    },
  };
  const cached=buildHanRiverSystem(scene,origin,3.55,renderer);
  const m=cached.group.getObjectByName('han-water').material;
  assert.equal(m.defines.RIVER_LATTICE,1);
  assert.equal(bound,previous);
  for(let i=0;i<5;i++)cached.update(i,null,'noon');
  assert.equal(draws,1);
  const restore=()=>canvas.dispatchEvent(new Event('webglcontextrestored'));
  restore();
  assert.equal(draws,2);
  complete=false;
  restore();
  assert.equal(m.defines.RIVER_LATTICE,undefined);
  assert.equal(bound,previous);
  assert.ok(released);
  complete=true;
  restore();
  assert.equal(m.defines.RIVER_LATTICE,1);
  const before=released;
  cached.dispose();
  assert.equal(released,before+1);
  restore();
  assert.equal(draws,3);
}
setHanWaterShader({ff:shader.ff});
const fallback=buildHanRiverSystem(scene,origin);
fallback.update(5,null,'night',true);
assert.equal(fallback.lightMesh.visible,false);
fallback.update(5,null,'night',false);
assert.ok(fallback.lightMesh.visible && fallback.lightMesh.material.isMeshBasicMaterial);
assert.ok(triangles*3 < fallback.lightMesh.geometry.index.count/3);
assert.equal(fallback.lightMesh.onBeforeRender,Object.getPrototypeOf(fallback.lightMesh).onBeforeRender);
fallback.dispose();
console.log('Han deck lighting and reflection coverage',{n,triangles,regions,worst});
