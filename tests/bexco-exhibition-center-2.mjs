import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {Box3,Matrix4,Vector3} from 'three';
import {terracePads} from '../src/korea-stream.js';
import {sampleTri} from '../src/streamer.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

// The car park keeps its old rows. A five metre stripe takes its height
// from the higher end, so a dip at both ends can bury the middle.
function checkParking(){
  const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
  const n=105,h=new Float32Array(n*n).fill(5),cover=new Uint8Array(h.length);
  // Heights at the corners of the bays beside the two loading ramps.
  h.set([4.6,5],30*n+43);
  h.set([4.7,5.1],31*n+43);
  h[32*n+46]=5.5;
  h.set([5.3,5.6,5.5],33*n+45);
  h.set([5.3,5.5],34*n+45);
  h.set([5.2,5.1],40*n+48);
  h.set([5.5,5.1],41*n+48);
  h.set([6.2,6],42*n+46);
  h.set([6.3,6],43*n+46);
  h[44*n+46]=6;
  terracePads(190,266,h,cover,new Uint8Array(h.length),pads);
  const centres=[[418.763,279.516],[436.755,311.943],[439.018,310.88],
    [463.976,387.542],[441.498,410.252],[443.761,409.189]];
  for(const [a,b] of centres){
    const ground=(t,s=0)=>sampleTri(h,n,n,-20,-20,10,
      a-2.1256*t+4.5257*s,b-4.5257*t-2.1256*s,cover);
    const top=Math.max(ground(-.5),ground(.5))+.03+.01;
    for(const side of [-.01,0,.01])for(let i=-50;i<=50;i++)
      assert.ok(top>ground(i/100,side),`buried parking stripe at ${a},${b}`);
  }
}
checkParking();

const x=190337,z=266367,ry=-146.3*Math.PI/180;
await checkCivic({
  id:'bexco-exhibition-center-2',x,z,ry,h:36.417,dem:5,hidden:[15],connection:'civic-busan-bexco',
  entry:[-17*Math.cos(ry)+27*Math.sin(ry),-17*Math.sin(ry)-27*Math.cos(ry)],
  clearance:.45,pathClearance:.45,meshClearance:.005,
  // The gallery crosses APEC-ro at an angle. Bound the eight
  // spans that reach the road. Their soffit rises to the far side.
  overpass:(u,v,y)=>u>=-126&&u<=-77&&v>=72&&v<=117&&
    y>=10.9+.06*Math.max(0,-90.6-u),
  check({wall,walk,roof}){
    wall(-29.4,47.48,1.7,false);
    wall(-29.4,47.48,8.8,true);
    wall(1,47,1.51,false);
    wall(.917,35,1.523,true);
    for(const u of [-10.284,.917,12.118])for(const d of [-2.391,-.797,.797,2.391])
      walk([[u+d,35.983,.343],[u+d,55.398,.343]]);
    for(const v of [7.756,9.35,10.944,12.538])
      walk([[104.363,v,.343],[107.93,v,.343]]);
    // The filled beds leave room to walk on both sides of the row.
    for(const v of [52.171,55.419])
      walk([[-27.89,v,.343],[17.443,v,.343]]);
    for(const u of [-19.893,-4.688,6.542,55.126,65.816,76.506,87.196]){
      wall(u,53.794,1.904,true);
      wall(u,55.419,1.904,false);
      wall(u,52.171,1.904,false);
    }
    // Rise by 14 treads on each flight. The horizontal rests are
    // longer than one tread and must not become part of the slope.
    for(const v of [50.971,52.685,54.394]){
      const steps=[[22.366,48.066,7.149],[22.366,v,7.149]];
      const drop=(7.149-.343)/42;
      for(let i=0;i<42;i++){
        const u=26.284+i*.381+Math.floor(i/14)*1.614;
        if(i&&i%14===0)steps.push([u-1.46,v,7.149-i*drop]);
        steps.push([u+.1905,v,7.149-i*drop]);
      }
      steps.push([45.706,v,.343],[47.684,v,.343]);
      walk(steps);
    }
    for(const u of [55.126,65.816,76.506,87.196])
      for(const a of [u-2.714,u+2.714])
        walk([[a,50.388,.343],[a,55.517,.343]]);
    if(!roof)return;
    roof(9.2,-3.75,36.163,.04);
    roof(-72.681,-26.718,32.7,.061);
    roof(101,20.31,34.689,.012);
    // All four small trees sit under the terrace, midway between
    // the posts. From the balcony no crown can project into the floor.
    for(const u of [55.126,65.816,76.506,87.196]){
      for(const v of [53.3,53.8,54.3])roof(u,v,7.149,.012,9);
      wall(u-2.714,54.661,.812,false);
      wall(u+2.714,54.661,.812,false);
      wall(u,53.794,5.745,false);
    }
    roof(-68.1,13.4752,34.215,.031);
    for(const u of [-10.284,.917,12.118])roof(u,40,.361,.004,.6);
    roof(22.319,49.743,7.149,.012,8);
    roof(105.175,10.147,5.384,.012,6.3);
  },
});

// The new gallery projects into the original OSM outline of Hall 1.
// Check the actual end wall, its projecting floor bands and mullions at
// each of the three relative heights sampled from the terrain tiles.
async function verifyJoint(){
  const read=name=>JSON.parse(readFileSync('public/'+name+'.json'));
  const {origin:o}=read('chunks/manifest');
  const {heroLandmarks}=read('data/world-static'),{meta}=read('data/landmarks-meta');
  const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
  async function faces(id){
    const entry=heroLandmarks.find(h=>h.id===id),m=meta.find(h=>h.id===id);
    const offset=new Matrix4().makeRotationY(m.ry).setPosition(
      (entry.lon-o.lon)*o.kx-x,m.yOff??0,(o.lat-entry.lat)*o.kz-z);
    const root=(await io.readBinary(readFileSync('public/'+m.glb))).getRoot();
    const mesh=[];
    for(const node of root.listNodes()){
      const M=offset.clone().multiply(new Matrix4().fromArray(node.getWorldMatrix()));
      for(const part of node.getMesh()?.listPrimitives()??[]){
        assert.equal(part.getMode(),4);
        const v=part.getAttribute('POSITION'),index=part.getIndices()?.getArray();
        const points=Array.from({length:v.getCount()},(_,i)=>new Vector3(...v.getElement(i,[])).applyMatrix4(M));
        for(let i=0;i<(index?.length??points.length);i+=3){
          const p=[0,1,2].map(j=>points[index?.[i+j]??i+j]);
          mesh.push({p,box:new Box3().setFromPoints(p)});
        }
      }
    }
    return mesh;
  }
  function axes(p){
    const e=p.map((q,i)=>p[(i+1)%3].clone().sub(q));
    const n=e[0].clone().cross(e[1]);
    return {e,normals:[n,...e.map(d=>n.clone().cross(d))]};
  }
  // A separating projection proves a gap. The in-plane normals
  // include pairs of coplanar triangles at the expansion joint.
  function separate(p,q){
    const a=axes(p),b=axes(q);
    const cross=a.e.flatMap(u=>b.e.map(v=>u.clone().cross(v)));
    let best=-Infinity;
    for(const d of [...a.normals,...b.normals,...cross]){
      if(d.lengthSq()<1e-16)continue;
      d.normalize();
      const A=p.map(v=>v.dot(d)),B=q.map(v=>v.dot(d));
      best=Math.max(best,Math.min(...A)-Math.max(...B),Math.min(...B)-Math.max(...A));
    }
    return best;
  }
  const a=await faces('bexco-exhibition-center-2'),b=await faces('civic-busan-bexco');
  const extent=new Box3();
  for(const t of a)extent.union(t.box);
  extent.expandByScalar(.3);
  for(const dy of [2.5,3.61849,14.05566]){
    const delta=new Vector3(0,dy,0);
    const wall=b.filter(t=>extent.intersectsBox(t.box.clone().translate(delta))).map(t=>({
      p:t.p.map(v=>v.clone().add(delta)),box:t.box.clone().translate(delta).expandByScalar(.3),
    }));
    let gap=Infinity;
    for(const t of a)for(const other of wall){
      if(t.box.intersectsBox(other.box))gap=Math.min(gap,separate(t.p,other.p));
    }
    assert.ok(gap>.035&&gap<.1,'gallery joint at '+dy+' m, separation '+gap);
  }
}
await verifyJoint();
