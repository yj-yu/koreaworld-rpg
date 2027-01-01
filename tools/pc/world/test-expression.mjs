// Read through an independent glTF loader so both morph names and the
// animation sampler must survive a real binary round trip. Then try every
// face adjustment on its own.
import assert from 'node:assert/strict';
import { AnimationMixer,Matrix3,Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { collection } from '../../../public/avatar/collection.js';
import { lookFrom } from '../../../public/people/wardrobe.js';
import { fitPerson,kit } from './person.mjs';
import { applySculpt,checkSculpt,features,shapes } from './portrait.mjs';
import { channels,expression,weights } from './expression.mjs';
import { portraitFile,readPortrait } from './portrait-file.mjs';
import { display } from './fitting.mjs';
import { encodePerson } from './wear.mjs';

const zero=weights();
for (const t of [-Infinity,-1,NaN,Infinity,0,18,36]) assert.deepEqual(expression(t),zero);
assert.deepEqual(weights(1,2),[0,1,1,0,0]);
assert.deepEqual(weights(.5,-2),[1,0,-1,0,0]);
const load=async bytes=>new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const {label,...base}=collection[1],look=lookFrom(base,{});
const clear=scene=>scene.traverse(m=>{if (m.isMesh) {m.geometry.dispose();m.material.dispose();}});

// Decode the native outfit alongside the exported preview. Rigid parts are
// head-local, while garment samples are world cm. Both must be one person.
{
  const person=await fitPerson(look,'full');
  try {
    const {out}=encodePerson(person,17,3,'full');
    const [b,bi,h,hi]=[12,16,20,24].map(o=>out.readUInt32LE(o));
    const {scene,animations}=await load(await display(person));
    assert.equal(animations.length,0);
    const parts=[];
    scene.traverse(m=>{if(m.isMesh) {assert.ok(!m.morphTargetDictionary);parts.push(m);}});
    assert.equal(parts.length,person.rigid.length+person.body.length);
    const head=person.pose('idle',0).clone(),transform=new Matrix3().getNormalMatrix(head);
    let at=32+4*(b+bi+h+hi),position=0,normal=0,total=0;
    const vector=new Vector3(),actual=new Vector3();
    const read=v=>{
      v.set(out.readFloatLE(at+4),out.readFloatLE(at+8),-out.readFloatLE(at));
      at+=12;
      return v;
    };
    for (const [i,l] of [...person.rigid,...person.body].entries()) {
      if (l===person.body[0]) {
        assert.equal(total,h);
        at+=16*(48+b*24)+48;
      }
      const attrs=parts[i].geometry.attributes;
      assert.equal(attrs.position.count,l.colours.length/3);
      for (let j=0;j<attrs.position.count;j++) {
        read(vector).multiplyScalar(.01);
        if (l.rigid) vector.applyMatrix4(head);
        position=Math.max(position,vector.distanceTo(actual.fromBufferAttribute(attrs.position,j)));
        read(vector);
        if (l.rigid) vector.applyNormalMatrix(transform);
        normal=Math.max(normal,vector.distanceTo(actual.fromBufferAttribute(attrs.normal,j)));
        total++;
      }
    }
    assert.equal(total,b+h);
    assert.ok(position<.000002 && normal<.0001,JSON.stringify({position,normal}));
    clear(scene);
    console.log('[PASS] Native and preview vertices, max mm and normal error',total,position*1000,normal);
  } finally {person.dispose();}
}

{
  const person=await fitPerson(applySculpt(look,{eye:.28,tilt:-.25,smile:.23}),'mini');
  try {
    const {scene,animations}=await load(await display(person,true));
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
        for(let i=0;i<a.count;i++) for(let j=0;j<3;j++) assert.ok(Math.abs(a.getComponent(i,j))<.032);
      }
      layers.push(m);
    });
    assert.equal(layers.length,clip.tracks.length);
    assert.ok(layers.length>=4);
    let error=0,closed=0;
    const activity=new Set();
    for(let i=0;i<=18*60;i++) {
      const seconds=i/60,expected=expression(seconds),[half,shut]=expected;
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
    mixer.stopAllAction();mixer.uncacheRoot(scene);clear(scene);
  } finally {person.dispose();}
}

// Each adjustment moves something a viewer can see, in both directions, and
// names only features that the face packs really hold.
{
  const pack=await (await kit()).parts.people.pack('faces');
  for (const [key,move] of Object.entries(shapes)) {
    assert.ok(features.some(f=>f[0]===key));
    for (const name of Object.keys(move)) for (const sign of '+-') assert.ok(pack.a[`feature.${name}${sign}`],name+sign);
  }
  const before=JSON.stringify(look),plain=await head(look),extremes={};
  assert.deepEqual(applySculpt(look),look);
  for (const [i,[key]] of features.entries()) {
    const step=i%2?-1:1,edited=key==='freckles'?1:step;
    const now=await head(applySculpt(look,{[key]:edited}));
    assert.ok(now.every(Number.isFinite),key);
    assert.ok(now.length!==plain.length || now.some((x,j)=>Math.abs(x-plain[j])>1e-4),key+' must change the face');
    extremes[key]=step;
  }
  assert.equal(JSON.stringify(look),before,'the look of the citizen was changed');
  for (const sign of [1,-1]) assert.ok((await head(applySculpt(look,Object.fromEntries(features.map(([k])=>[k,sign]))))).every(Number.isFinite));
  assert.deepEqual(readPortrait(portraitFile(extremes)),extremes);
  const old={jaw:-.37,arch:.1,eye:.18,smile:.53,tint:.17};
  assert.deepEqual(readPortrait(portraitFile(old)),old);
  assert.throws(()=>portraitFile({future:0}));
  assert.throws(()=>checkSculpt({jaw:1.1}),/adjustment/);
  console.log('[PASS] Individual adjustments on the realistic face',features.length);
}
async function head(who) {
  const {head}=await fitPerson(who,'crowd');
  return head.flatMap(l=>[...l.position,...l.colours]);
}
