import assert from 'node:assert/strict';
import { kit } from '../public/app-ext/interior-kit.js';
import { rowMarker, floorGuides, bridgeSign } from '../public/airports/cabin-wayfinding.js';
import { exits, cabinShape, cabinMesh, cabinInterior, flightDeckLeaf, monitors } from '../public/airports/cabin.js';
import { flightDeck } from '../public/airports/flight-deck.js';
import * as T from 'three';

// Both mounts flip cabin z. A label read from the nose therefore needs its
// leftmost digit at smaller cabin x, and the reverse applies from the tail.
// Probe the centres of the two zero strokes and the vertical bar of the one.
for(const side of [-1,1]) {
  const signs=[];
  rowMarker({face(a,b,c,d,color,normal){
    signs.push({corners:[a,b,c,d],color,normal});
  }},side,0,10,'economy');
  for(const facing of [-1,1]) {
    const faces=signs.filter(f=>f.normal[2]===facing);
    const center=faces[0].corners.reduce((sum,p)=>sum+p[0],0)/4;
    const lit=faces.filter(f=>f.color===0xfff8e9);
    const horizontal=lit.filter(f=>Math.abs(f.corners[1][0]-f.corners[0][0])>.02);
    assert.equal(horizontal.length,2);
    const position=f=>(center-f.corners.reduce((sum,p)=>sum+p[0],0)/4)*facing;
    assert.ok(horizontal.every(f=>position(f)>0),'zero should be on the right');
    const one=lit.filter(f=>position(f)<0);
    assert.equal(one.length,1,'one should be on the left');
    const ys=one[0].corners.map(p=>p[1]);
    assert.ok(Math.max(...ys)-Math.min(...ys)>.08,'one spans both segments');
  }
}

const marks=[];
floorGuides({face(a,b,c,d,color,normal){
  assert.ok(normal[1]>0);
  marks.push({x:(a[0]+b[0])/2,z:(a[2]+d[2])/2});
}},exits);
for(const z of exits)for(const side of [-1,1]) {
  const path=marks.filter(p=>p.x*side>.5 && Math.abs(p.z-z)<.3);
  assert.equal(path.length,2);
  assert.ok(path.some(p=>p.z<z) && path.some(p=>p.z>z),'guide each side of the cross aisle');
}

// When looking forward, a left turn is positive cabin x.
for(const z of [.5,...monitors]) {
  const door=z===.5, wings=[];
  bridgeSign({face(a,b,c,d,color,normal){
    assert.equal(normal[2],1);
    assert.ok(a[2]>z+(door?.0225:.035),'sign clears its housing');
    const x=(a[0]+d[0])/2, y=(a[1]+d[1])/2;
    if(Math.abs(x)>(door?.104:.24) && color===0xf6fff9){
      wings.push([(b[0]+c[0])/2-x,(b[1]+c[1])/2-y]);
    }
  }},z,door);
  assert.equal(wings.length,6);
  assert.ok(wings.every(([x,y])=>door?x>0:y>0));
}

// A seat section follows a partial or full writable page. Rebase
// indices in either build order and keep the next shape independent.
for(const [triples,Source,shift] of [
  [1,Float32Array], [4095,Float32Array], [8192,Uint16Array,65535], [4096,Uint32Array,-32]
]){
  const {pos,idx}=kit(undefined,{paged:true,normals:false});
  const target=shift===undefined?pos:idx, Output=shift===undefined?Float32Array:Uint32Array;
  const source=Source.from({length:triples*3+6},(_,i)=>shift===undefined?i/7:i+32).subarray(3,-3);
  const start=triples===4096?4096*3:3, expected=new Output(start+source.length+6);
  for(let i=0;i<start;i+=3){
    target.push(i,i+1,i+2);
    expected.set([i,i+1,i+2],i);
  }
  if(shift===undefined)target.append(source);
  else target.append(source,shift);
  for(let i=0;i<source.length;i++)expected[start+i]=source[i]+(shift??0);
  target.push(4,5,6,7,8,9);
  expected.set([4,5,6,7,8,9],source.length+start);
  assert.equal(target.length,expected.length);
  for(let i=0;i<expected.length;i++)assert.equal(target.at(i),expected[i]);
  const result=target.finish(Output), second=target.finish(Output);
  source.fill(0);
  assert.deepEqual(result,expected);
  result.fill(0);
  assert.deepEqual(second,expected,'finished bytes are independent');
}

// At 20 m the two sides of this thin bevel round to the same Float32 Z.
// Decide winding and bake the tube caps before rounding their coordinates.
{
  const [plain,paged]=[false,true].map(paged=>{
    const k=kit(([x,y,z])=>[x,y,z-20],{paged,normals:false});
    k.soft(0,0,0,1,1,1,.125,0xffffff,([x,y,z])=>[x,y,20+z*1e-6]);
    k.tube([[0,0,20.1],[0,1,20.1]],.02,0xffffff,4);
    return k.geometry(T);
  });
  assert.deepEqual(paged.index.array,plain.index.array);
  for(const key of ['position','color'])assert.deepEqual(paged.attributes[key].array,plain.attributes[key].array);
  const colors=paged.attributes.color.array;
  assert.deepEqual(colors.slice(-24),colors.slice(-48,-24),'both caps match their rim shading');
  plain.dispose();
  paged.dispose();
}

// Baked shading uses the normals while emitting each vertex. Omitting
// their storage must preserve the winding, including warped seats.
// Starting a flight directly can build the airborne geometry first.
const reverse=await import('../public/airports/cabin.js?air-first');
reverse.cabinShape(T,true);
for(const airborne of [false,true]){
  const {geometry,displays}=cabinShape(T,airborne);
  const other=reverse.cabinShape(T,airborne);
  assert.deepEqual(other.displays,displays);
  assert.deepEqual(other.geometry.index.array,geometry.index.array);
  for(const key of ['position','color'])assert.deepEqual(other.geometry.attributes[key].array,geometry.attributes[key].array);
  const bytes=Object.values(geometry.attributes).reduce((sum,a)=>sum+a.array.byteLength,geometry.index.array.byteLength);
  const mesh=cabinMesh(T,airborne);
  assert.equal(mesh.geometry,geometry);
  assert.ok(mesh.material.isMeshBasicMaterial && mesh.material.vertexColors && !mesh.material.envMap);
  assert.equal(geometry.getAttribute('normal'),undefined);
  assert.equal(geometry.attributes.position.count,geometry.attributes.color.count);
  const expected=[];
  const reference=cabinInterior(undefined,{airborne,screen:(q,name)=>expected.push([q,name])}).geometry(T);
  assert.deepEqual(displays,expected);
  assert.equal(reference.attributes.normal.count,reference.attributes.position.count);
  for(const key of ['position','color'])assert.deepEqual(geometry.attributes[key].array,reference.attributes[key].array);
  assert.deepEqual(geometry.index.array,reference.index.array);
  reference.dispose();
  mesh.material.dispose();
  assert.ok(bytes<=(airborne?1578804:1572408),`cabin buffer grew to ${bytes}`);
  const signs=displays.filter(([,name])=>name==='exit').map(([q])=>q);
  assert.equal(signs.length,airborne?6:0);
  if(!airborne)continue;
  for(const z of exits){
    const [[wide]]=displays.filter(([q,name])=>name==='wide' && Math.abs(q[0][2]-z)<.05);
    for(const side of [-1,1]){
      const sign=signs.find(q=>Math.abs(q[0][2]-z-side*.037)<.001);
      assert.ok(sign,'exit placard outside each monitor face');
      if(side===1)assert.ok(Math.min(...sign.map(p=>p[0]))>Math.max(...wide.map(p=>p[0])));
    }
  }
}
const door=flightDeckLeaf().geometry(T);
assert.equal(door.getAttribute('normal'),undefined);
door.dispose();
const deck=flightDeck(T);
const shell=deck.getObjectByName('flight-deck');
assert.ok(shell.material.isMeshBasicMaterial && !shell.material.envMap);
assert.equal(shell.geometry.getAttribute('normal'),undefined);
shell.geometry.dispose();
shell.material.dispose();
console.log('[PASS] Row markers, aisle strips, bridge turns and visible in-flight exits within cabin buffer budget');
