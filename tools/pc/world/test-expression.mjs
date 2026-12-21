// Read through an independent glTF loader so both morph names and the
// animation sampler must survive a real binary round trip.
import assert from 'node:assert/strict';
import { AnimationMixer,BufferGeometry,DataTexture,Float32BufferAttribute,
  Matrix3,Mesh,MeshStandardMaterial,Object3D,Vector3 } from 'three';
import { neckline } from './collar.mjs';
import { weave } from './locks.mjs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { collection } from '../../../public/avatar/collection.js';
import { atelier } from './atelier.mjs';
import { faceRig,features,fitPortrait } from './portrait.mjs';
import { channels,expression,weights } from './expression.mjs';
import { portraitFile,readPortrait } from './portrait-file.mjs';
import { display,sections,sample } from './fitting.mjs';
import { encodeOutfit } from './wear.mjs';
import { hasMotion } from './expressive-outfit.mjs';

// Decode the actual native outfit alongside the exported preview. The first
// idle frame uses the same bone transforms as the fitting room. Rigid
// attachments are head-local, while animated garment samples are world cm.
async function compareOutfit(base,studio) {
  const model=await studio.dress(base);
  try {
    model.pose('idle',0);
    const {out}=encodeOutfit(model,17,3);
    const b=out.readUInt32LE(12),bi=out.readUInt32LE(16);
    const h=out.readUInt32LE(20),hi=out.readUInt32LE(24);
    model.pose('idle',0);
    const layers=sections(model.obj,'full');
    const hem=layers.filter(l=>l.trim);
    assert.equal(hem.length,2);
    const lining=hem.find(l=>l.trim.sides);
    assert.ok(lining.trim.loop.length>=16);
    const rigid=layers.filter(l=>l.rigid).sort((x,y)=>Number(hasMotion(y))-Number(hasMotion(x)));
    const body=layers.filter(l=>!l.rigid);
    assert.ok(rigid.some(l=>l.name==='strands'));
    const bytes=await display(model.obj,'full',true);
    const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
    const parts=[];
    scene.traverse(m=>{if(m.isMesh) parts.push(m);});
    assert.equal(parts.length,layers.length);
    let at=32+4*(b+bi+h+hi);
    const read=v=>{
      v.set(out.readFloatLE(at+4),out.readFloatLE(at+8),-out.readFloatLE(at));
      at+=12;
      return v;
    };
    const vector=new Vector3(),actual=new Vector3(),head=model.fittings.head.matrixWorld;
    const transform=new Matrix3().getNormalMatrix(head);
    let position=0,normal=0,total=0;
    for(const l of [...rigid,...body]) {
      if (l===body[0]) {
        assert.equal(total,h);
        at+=16*(48+b*24)+48;
      }
      const attrs=parts[layers.indexOf(l)].geometry.attributes;
      for(let i=0;i<attrs.position.count;i++) {
        read(vector).multiplyScalar(.01);
        if (l.rigid) vector.applyMatrix4(head);
        position=Math.max(position,vector.distanceTo(actual.fromBufferAttribute(attrs.position,i)));
        read(vector);
        if (l.rigid) vector.applyNormalMatrix(transform);
        normal=Math.max(normal,vector.distanceTo(actual.fromBufferAttribute(attrs.normal,i)));
        total++;
      }
    }
    assert.equal(total,b+h);
    assert.ok(position<.000001 && normal<.00001,JSON.stringify({position,normal}));
    let seam=0;
    for(const clip of ['idle','walk','run']) for(let i=0;i<16;i++) {
      model.pose(clip,i/16);
      const [left,right]=hem.map(l=>{
        const p=sample(l);
        assert.equal(p.length,l.colours.length);
        assert.ok(p.every(Number.isFinite));
        return l.trim.loop.map(id=>new Vector3().fromArray(p,id*3));
      });
      for(let j=0;j<left.length;j++) {
        assert.ok(left[j].distanceTo(right[j])<.000001);
        seam++;
      }
    }
    for(const m of parts) { m.geometry.dispose();m.material.dispose(); }
    console.log('[PASS] Native and preview vertices, max mm, normal error and collar pairs',total,position*1000,normal,seam);
  } finally {model.dispose();}
}

// A single strand crosses a shared edge between two triangles. A tip may
// grow only at its lower open end, not at the joint or the upper edge.
{
  const ribbon=new BufferGeometry();
  const a=.1/720,b=1.9/720;
  ribbon.setAttribute('position',new Float32BufferAttribute([
    -.01,-.06,0, -.01,-.14,0, .01,-.14,0, .01,-.06,0],3));
  ribbon.setAttribute('uv',new Float32BufferAttribute([a,0,a,1,b,1,b,0],2));
  ribbon.setIndex([0,1,2,0,2,3]);
  ribbon.computeVertexNormals();
  const map=new DataTexture(new Uint8Array([128,128,128,255]),1,1);
  const mesh=new Mesh(ribbon,new MeshStandardMaterial({map}));
  const strands=weave(mesh,'full'),geo=strands.geometry;
  const {position,normal,color}=geo.attributes;
  assert.equal(position.count,14);
  assert.equal(geo.index.count,36);
  const p=i=>new Vector3().fromBufferAttribute(position,i);
  const ys=Array.from({length:position.count},(_,i)=>position.getY(i));
  assert.ok(Math.max(...ys)<-.059 && Math.min(...ys)<-.144 && Math.min(...ys)>-.169);
  assert.ok(p(12).distanceTo(p(13))<.06*p(0).distanceTo(p(1)));
  for(const attr of [normal,color,position]) assert.ok(attr.array.every(Number.isFinite));
  const second=weave(mesh,'full');
  assert.deepEqual(second.geometry.attributes.position.array,position.array);
  for (const m of [strands,second,mesh]) {m.geometry.dispose(); m.material.dispose();}
  map.dispose();
}
// The local face and skinned body use the same shading field even after
// translation, a large turn and uniform changes in character height.
{
  const anchor=new Object3D();
  anchor.rotation.set(.19,-.65,.02);
  anchor.scale.setScalar(1.08);
  anchor.position.set(.07,1.7,.02);
  anchor.updateMatrixWorld(true);
  const source=new BufferGeometry();
  source.setAttribute('position',new Float32BufferAttribute([.02,-.151,-.066, .03,.021,.007],3));
  source.setAttribute('normal',new Float32BufferAttribute([.6,0,.8, 0,1,0],3));
  const world=source.clone().applyMatrix4(anchor.matrixWorld);
  neckline(world,anchor);
  neckline(source);
  const n=source.getAttribute('normal');
  assert.ok(n.getY(0)>.15);
  assert.equal(n.getY(1),1);
  source.applyMatrix4(anchor.matrixWorld);
  const m=world.getAttribute('normal');
  assert.ok(n.array.every((v,i)=>Math.abs(v-m.array[i])<.00002));
  source.dispose(); world.dispose();
}
console.log('[PASS] Tapered open endpoints and matching neck shading under head motion');

const zero=weights();
for (const t of [-Infinity,-1,NaN,Infinity,0,18,36]) assert.deepEqual(expression(t),zero);
assert.deepEqual(weights(1,2),[0,1,1,0,0]);
assert.deepEqual(weights(.5,-2),[1,0,-1,0,0]);
const studio=await atelier();
try {
  const {label,...base}=collection[1];
  await compareOutfit(base,studio);
  const model=await studio.dress(base);
  try {
    model.pose('idle',0);
    const portrait=fitPortrait(model,{eye:.28,tilt:-.25,smile:.23},'full',true);
    assert.ok(portrait);
    // The editor and the packer must use the very same landmark controls.
    // Exercise each adjustment in isolation on a rig made by the web wardrobe.
    const rig=values=>faceRig(portrait.bind,values,'draft');
    const neutral=rig({});
    const extremes={};
    for (const [key] of features) {
      const adjusted=rig({[key]:1});
      assert.deepEqual(adjusted.position,neutral.position,key);
      let different=false;
      for (const m of adjusted.children) {
        const rest=neutral.getObjectByName(m.name);
        for (const k of ['position','color','normal']) {
          const a=m.geometry.attributes[k].array,b=rest.geometry.attributes[k].array;
          if (a.length!==b.length) different=true;
          for (let j=0;j<a.length;j++) {
            if (!Number.isFinite(a[j])) assert.fail('Nonfinite '+key+' '+m.name+' '+k);
            if (Math.abs(a[j]-b[j])>1e-6) different=true;
          }
        }
        m.geometry.dispose();
        m.material.dispose();
      }
      assert.ok(different,key+' must change the fitted model');
      extremes[key]=1;
    }
    assert.deepEqual(readPortrait(portraitFile(extremes)),extremes);
    const old={jaw:-.37,arch:.1,eye:.18,smile:.53,tint:.17};
    assert.deepEqual(readPortrait(portraitFile(old)),old);
    assert.throws(()=>portraitFile({future:0}));
    for (const m of neutral.children) {m.geometry.dispose();m.material.dispose();}
    console.log('[PASS] Individual adjustments on the same head anchor',features.length);
    const load=async live=>{
      const bytes=await display(portrait.mesh,'full',live);
      return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    };
    const still=await load(false);
    assert.equal(still.animations.length,0);
    still.scene.traverse(m=>assert.ok(!m.morphTargetDictionary));
    const {scene,animations}=await load(true);
    assert.equal(animations.length,1);
    const [clip]=animations;
    assert.equal(clip.duration,18);
    const mixer=new AnimationMixer(scene);
    mixer.clipAction(clip).play();
    const layers=[];
    scene.traverse(m=>{
      if(!m.morphTargetDictionary) return;
      assert.ok(m.geometry.morphTargetsRelative);
      assert.equal(m.geometry.morphAttributes.position.length,m.geometry.morphAttributes.normal.length);
      for(const a of m.geometry.morphAttributes.position) {
        assert.equal(a.count,m.geometry.attributes.position.count);
        // The loader can interleave positions and normals in one array.
        for(let i=0;i<a.count;i++) for(let j=0;j<3;j++)
          assert.ok(Math.abs(a.getComponent(i,j))<.032);
      }
      layers.push(m);
    });
    assert.equal(layers.length,clip.tracks.length);
    assert.ok(layers.length>=5);
    let error=0,closed=0;
    const activity=new Set();
    for(let i=0;i<=18*60;i++) {
      const seconds=i/60,expected=expression(seconds);
      const [half,shut]=expected;
      assert.ok(half>=0 && shut>=0 && half+shut<=1.00001);
      if(shut>.99) closed++;
      mixer.setTime(seconds);
      for(const m of layers) for(const [name,j] of Object.entries(m.morphTargetDictionary)) {
        const value=m.morphTargetInfluences[j];
        if(Math.abs(value)>.1) activity.add(name);
        error=Math.max(error,Math.abs(value-expected[channels.indexOf(name)]));
      }
    }
    assert.deepEqual(activity,new Set(channels));
    assert.ok(error<.00008 && closed>=6 && closed<30);
    console.log('[PASS] still and animated GLB, 1081 samples,',layers.length,'tracks, maximum weight error',error);
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
  } finally {model.dispose();}
} finally {studio.dispose();}
