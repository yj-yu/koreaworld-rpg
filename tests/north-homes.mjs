// Exercise the real chunk worker, including a KR build after a KP trip.
import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { bindings } from '../public/app-ext/north-film.js';
import { encodeChunk, packRoofFlags, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

let result;
globalThis.self = { postMessage(m) { result=m; } };
await import('../src/chunk-worker.js');
await self.onmessage({data:{ type:'init', grid:{x0:0,z0:0,nx:2,nz:2,cell:500},
  tables:WORKER_TABLES, roofPalette:ROOF_PALETTE }});
const walls = new URL('../public/app-ext/north-homes.js', import.meta.url).href;
const rectangle = [19,24,35,24,35,32,19,32];
const ell = [19,24,35,24,35,32,29,32,29,28,19,28];
async function build(local, shape=0, idx=8, pts=rectangle, k=2, h=5, lod='near', homes=walls) {
  const flags = packRoofFlags(0,idx+16*shape);
  const buffer=encodeChunk(Math.floor(pts[0]/500),Math.floor(pts[1]/500),[{pts,k,h,flags,hEst:1}],[]);
  result=null;
  await self.onmessage({data:{type:'build',lod,buffer,walls:local ? homes : undefined}});
  assert.equal(result?.type,'built',result?.message);
  for (const mesh of [result.wall,result.det].filter(Boolean)) {
    for (const a of [mesh.pos,mesh.norm,mesh.uv,mesh.col,mesh.detail]) assert(a.every(Number.isFinite));
    assert.equal(mesh.pos.length/3,mesh.uv.length/2);
    assert(mesh.idx.every(i=>i*3<mesh.pos.length));
    assert.equal(mesh.idx.length%3,0);
  }
  return result;
}
const before=await build(false);
for (const pts of [rectangle,ell,[35,32,35,24,19,24,19,32]]) {
  for (const type of [0,1,2,3]) {
    const m=await build(true,type,8,pts);
    assert.equal(m.shop,null);
    assert.equal(m.coll.length,1);
    const b=m.coll[0];
    assert.ok(Math.abs(b.top-5)<.001);
    assert.equal(b.proceduralFacade,type===1?2:type===2?4:0);
    if (type) {
      assert.ok(b.ridge[4]>.5 && Math.abs(b.ridge[5]-4)<.01);
      assert.equal(b.ridge[6]>0,type===2);
      assert.equal(b.ridge[7],type===3);
    } else assert(!b.ridge);
    assert.equal(m.wall.detail.includes(-10000),type===2);
    const mid=await build(true,type,8,pts,2,5,'mid');
    assert.deepEqual(mid.wall.pos,m.wall.pos,'same roofs and facades through LOD change');
    assert(!mid.det && !mid.coll);
    if (pts===ell) {
      const {pos,idx}=m.wall;
      for (let j=0;j<idx.length;j+=3) {
        const avg=d=>(pos[3*idx[j]+d]+pos[3*idx[j+1]+d]+pos[3*idx[j+2]+d])/3;
        assert(!(avg(0)<28.98 && avg(2)>28.02),'re-entrant corner must stay clear');
      }
    }
  }
}
// Both ends of a hipped tile roof lift at the corners. Its middle
// course has a steeper pitch near the ridge than it has at the eaves.
for(const idx of [8,15]) {
  const {wall}=await build(true,2,idx);
  const tile=[];
  for(let i=0;i<wall.detail.length;i++)if(wall.detail[i]===-10000){
    const [x,y,z]=wall.pos.subarray(i*3,i*3+3);
    assert.ok(wall.norm[i*3+1]>0,'inverted tiles');
    tile.push({x,y,z});
  }
  for (const sign of [-1,1]) {
    const end=tile.filter(v=>(v.z-28)*sign>4);
    const mid=end.find(v=>v.x===27);
    assert.ok(mid && end.some(v=>v.x<20 && v.y>mid.y+.1) && end.some(v=>v.x>34 && v.y>mid.y+.1));
    const course=tile.find(v=>v.x===27 && (v.z-28)*sign>1 && (v.z-28)*sign<4);
    assert.ok(course.y<5+(mid.y-5)*(course.z-28)/(mid.z-28)-.05);
  }
}
const rotated=[30,19,42.8,28.6,38,35,25.2,25.4];
const tilted=await build(true,2,15,rotated);
const distant=await build(true,2,15,rotated,2,5,'mid');
assert.deepEqual(tilted.wall,distant.wall);
assert.ok(tilted.wall.detail.includes(-10000));
assert.ok(!distant.det && !distant.coll);

// Angled roofs at two Float32 grid spacings. Reusing a rod's side
// normals once flipped two cuts at the end of a mast stay.
for(const [pts,tv]of [
  [[308642.7,-240417.3,308653.5,-240419.2,308654.5,-240413.9,308643.7,-240412],true],
  [[258101,-579963,258110.6,-579960.2,258108.7,-579953.7,258099.1,-579956.5],false],
]){
  const home=(finish,h,lod='near')=>build(true,2,finish,pts,2,h,lod);
  const roof=h=>home(6,h);
  const near=await roof(5),mid=await home(6,5,'mid');
  assert.deepEqual(near.wall,mid.wall);
  assert.equal(near.coll.length,1);
  assert.ok(!mid.det&&!mid.coll);
  const top=m=>Math.max(...m.det.pos.filter((_,i)=>i%3===1));
  assert.ok(top(near)>6.14);
  assert.equal(top(near)>7,tv);
  assert.ok(top(await home(8,5))<6,'keep the traditional tile roof');
  assert.ok(top(await roof(7.5))<8.5,'keep the taller building');
  const {pos,idx,norm}=near.det;
  const point=i=>new T.Vector3().fromArray(pos,i*3);
  for(let j=0;j<idx.length;j+=3){
    const p=point(idx[j]),b=point(idx[j+1]),c=point(idx[j+2]);
    if(Math.max(p.y,b.y,c.y)<=5.7)continue;
    const n=b.sub(p).cross(c.sub(p));
    for(let k=0;k<3;k++)assert.ok(n.dot(new T.Vector3().fromArray(norm,3*idx[j+k]))>1e-6);
  }
}

// Check the four folded hips on a shared ridge. In the northeast
// Float32 positions can be more than six centimetres apart.
for(const pts of [
  [282053.5,-566478.5,282069.1,-566483.3,282071.3,-566476,282055.7,-566471.2],
  [-121847.2,-231431.6,-121836.3,-231418.9,-121843.1,-231413,-121854,-231425.8],
]){
  const house=(color,lod='near')=>build(true,2,color,pts,2,5.5,lod);
  const {wall,det,coll}=await house(7),mid=await house(7,'mid');
  assert.deepEqual(wall,mid.wall);
  assert.ok(!mid.det&&!mid.coll);
  const tips=d=>d.pos.filter((v,i)=>i%3===1&&Math.abs(v-5.718)<.001).length;
  assert.equal(tips(det),2);
  assert.equal(tips((await house(8)).det),0,'keep the dark tile');
  const plain=await house(6);
  assert.equal(tips(plain.det),0);
  assert.equal(coll.length,1);
  assert.equal(det.idx.length-plain.det.idx.length,38*3);
  assert.equal(det.pos.length-plain.det.pos.length,20*3);
  const {pos,idx,norm}=det;
  const p=i=>new T.Vector3().fromArray(pos,i*3);
  for(let j=0;j<idx.length;j+=3){
    const a=p(idx[j]),b=p(idx[j+1]),c=p(idx[j+2]);
    if(Math.max(a.y,b.y,c.y)<5.5)continue;
    const n=b.sub(a).cross(c.sub(a));
    for(let i=j;i<j+3;i++)assert.ok(n.dot(new T.Vector3().fromArray(norm,3*idx[i]))>1e-6);
  }
}

// One and two earthen jars on oblique gables. Exercise the
// coarsest Float32 spacing in the north and a different bearing.
for(const [pts,shape,h,count]of [
  [[308701.728222,-612854.899817,308709.335791,-612840.918527,
    308703.029931,-612837.487351,308695.422362,-612851.468641],1,5.078,1],
  [[308628.18388,-612829.049092,308635.7255,-612821.972955,
    308632.200639,-612818.216222,308624.659019,-612825.292359],1,5.078,2],
  [[-208324.113056,-560264.85263,-208318.669059,-560247.879023,
    -208326.165733,-560245.474591,-208331.609731,-560262.448199],2,4.552,2]
]){
  const {wall,coll,det}=await build(true,shape,7,pts,2,h);
  const mid=await build(true,shape,7,pts,2,h,'mid');
  assert.equal(coll.length,1);
  assert.deepEqual(wall,mid.wall);
  assert.ok(!mid.coll&&!mid.det);
  const {pos,detail,idx,norm}=det;
  const low=i=>detail[i]===7000&&pos[i*3+1]<1;
  const jars=detail.reduce((n,_,i)=>n+Number(low(i)),0);
  assert.equal(jars,count*121);
  const first=detail.findIndex((_,i)=>low(i));
  assert.ok(pos[3*first+1]<0&&pos[3*(first+120)+1]>.49);
  let triangles=0;
  const at=(a,i)=>new T.Vector3().fromArray(a,3*i);
  for(let i=0;i<idx.length;i+=3){
    const p=idx[i],q=idx[i+1],r=idx[i+2];
    if(!low(p))continue;
    assert.ok(low(q)&&low(r));
    const a=at(pos,p),n=at(pos,q).sub(a).cross(at(pos,r).sub(a));
    for(const v of [p,q,r])assert.ok(n.dot(at(norm,v))>1e-6);
    triangles++;
  }
  assert.equal(triangles,count*230);
  const tall=(await build(true,shape,7,pts,2,12)).det;
  assert.ok(!tall.detail.some((v,i)=>v===7000&&tall.pos[3*i+1]<1));
}

// A mapped home in Sariwon, above the front windows. Send the
// hanger location separately from the clickable and solid walls.
{
  const pts=[-107868.203125,-104582.703125,-107851.5,-104588.1015625,
    -107850.1015625,-104583.703125,-107866.796875,-104578.3984375];
  const {coll,det}=await build(true,2,7,pts);
  const rails=structuredClone(coll).cornRails;
  assert.equal(coll.length,1);
  assert.equal(rails?.length,1);
  const [{x,y,z,nx,nz,width}]=rails;
  assert.ok(Math.abs(x+107855.11)<.03&&Math.abs(z+104582.11)<.03);
  assert.ok(Math.abs(Math.hypot(nx,nz)-1)<1e-6&&nz>.92);
  assert.ok(y>2.3&&y<4&&width>1.6&&width<=2.11);
  // Frame, shallow fixed light and bent pull. Count one doorway
  // and check its winding independently of the window shader.
  let doors=0;
  const {pos,norm,idx,detail}=det;
  for(let j=0;j<idx.length;j+=3){
    const k=idx[j];
    // The ridge flashing uses the same finish, well above the door.
    if(detail[k]!==5000||pos[3*k+1]>=y-.56)continue;
    const along=(pos[3*k]-x)*nz-(pos[3*k+2]-z)*nx;
    assert.ok(Math.abs(along+3.5)<.71);
    const a=new T.Vector3().fromArray(pos,k*3);
    const b=new T.Vector3().fromArray(pos,idx[j+1]*3).sub(a);
    const c=new T.Vector3().fromArray(pos,idx[j+2]*3).sub(a);
    assert.ok(b.cross(c).dot(new T.Vector3().fromArray(norm,k*3))>1e-6);
    doors++;
  }
  assert.equal(doors,42);
  for(const local of [false,true]){
    for(const [shape,k,h] of [[0,2,5],[3,2,5],[2,6,5],[2,2,9]]){
      assert(!(await build(local,shape,7,pts,k,h)).coll.cornRails);
    }
  }
  assert(!(await build(false,2,7,pts)).coll.cornRails);
  assert(!(await build(true,2,7,pts,2,5,'mid')).coll);
}
// A long livestock building has a high ventilation band and a
// single door in each end. It must never acquire office windows.
const byre=[18,18,69,18,69,27,18,27];
for(const pts of [byre,[18,27,69,27,69,18,18,18],rotated]){
  const m=await build(true,1,7,pts,6,4.5),mid=await build(true,1,7,pts,6,4.5,'mid');
  const [c]=m.coll;
  assert.equal(c.win,0);
  assert.equal(c.top,4.5);
  assert.equal(m.shop,null);
  assert.deepEqual(m.wall,mid.wall);
  assert.ok(!mid.det && !mid.coll);
  assert(m.det.idx.length/3<460);
  if(pts===rotated)continue;
  const windows=new Set(),doors=new Set(),foot=new Set(),corners=[];
  for(let i=0;i<m.det.pos.length;i+=3){
    const [x,y,z]=m.det.pos.subarray(i,i+3);
    if(z<18 && Math.abs(y-.47)<.001)foot.add(x.toFixed(3));
    if(Math.abs(x-17.921)<.001 && Math.abs(z-17.921)<.001)corners.push(y);
    if(z<17.87 && y>2 && y<2.3)windows.add(Math.round(x*100));
    if(y>.75 && y<1 && (x<17.7 || x>69.3))doors.add(Math.sign(x-43));
  }
  assert.equal(foot.size,8,'sample the grade along each 51 m plinth');
  assert.equal(corners.length,4,'both corner strips meet');
  assert.equal(windows.size,18,'nine flared sills along the row');
  assert.equal(doors.size,2,'both gable ends have a bolt');
}
assert.ok((await build(true,1,7,byre,6,8)).coll[0].win>0,'ordinary workshop retains its windows');

// Three-storey slab. The stairwell and door share an axis between
// two short balcony stacks, leaving windows clear at both ends.
const row=await build(true,1,6,[21,14,57,14,57,24,21,24],1,10.6);
assert.ok(row.wall.detail.includes(7000));
function frontAt(z) {
  const xs=new Set();
  for(let i=0;i<row.det.pos.length;i+=3)
    if(Math.abs(row.det.pos[i+2]-z)<.001)xs.add(row.det.pos[i]);
  return [...xs].sort((a,b)=>a-b);
}
assert.deepEqual(frontAt(24.87),[24,30,48,54]);
const cores=frontAt(24.058),door=frontAt(24.1);
assert.equal(cores.length,4);
assert.ok(cores[0]>30 && cores[3]<48);
assert.ok(Math.abs(door[0]+door[1]-cores[0]-cores[1])<.01);
const slab=await build(true,0,3,rectangle,1,28);
assert.ok(slab.det.idx.length>120 && slab.coll[0].win>20);
// Kaesong sills and a gallery, a Chongjin block, then a synthetic
// northeast block. At that easting a narrow rail once lost a triangle.
for(const [pts,h,finish,limit]of [
  [[-37666.6015625,-44410.6015625,-37647.19921875,-44404.69921875,-37644.6015625,-44413,-37664,-44418.8984375],16,7,206],
  [[-37280,-44940.5,-37278.5,-44933.1015625,-37261.19921875,-44936.3984375,-37262.69921875,-44943.80078125],27.5,7,210],
  [[247116.296875,-467833,247106.796875,-467829.90625,247109.59375,-467822.5,247119.09375,-467825.59375],26.5,9,204],
  [[299571,-560233,299583.3,-560245.1,299590,-560238.3,299577.7,-560226.2],18,6,180]
]){
  const near=await build(true,0,finish,pts,1,h);
  const mid=await build(true,0,finish,pts,1,h,'mid');
  assert.deepEqual(mid.wall,near.wall);
  assert.ok(!mid.det&&!mid.coll);
  const {pos,norm,detail,idx}=near.det;
  assert.ok(idx.length<=3*limit);
  const start=detail.indexOf(7000);
  assert.ok(start>=0);
  const point=i=>new T.Vector3().fromArray(pos,3*i);
  const face=new T.Vector3().fromArray(norm,3*start);
  assert.ok(face.y>.3&&face.z>.32);
  const top=point(start+1),low=point(start+2);
  assert.ok(top.y-low.y>.5&&low.z>top.z+.16);
  let count=0;
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i];
    if(detail[a]!==7000)continue;
    const p=point(a),b=point(idx[i+1]).sub(p),c=point(idx[i+2]).sub(p);
    assert.ok(b.cross(c).dot(new T.Vector3().fromArray(norm,3*a))>1e-5);
    count++;
  }
  assert.equal(count,48,'one panel, two brackets and no collapsed rim');
}
// A continuous concrete gallery, two short stacks, and an east-facing
// block near the edge of the map. Keep the original number of windows
// and the old detail ceiling (triangles and vertices, including the pots).
for(const [x,z,w,rows,east,limit,stacks,kind] of [
  [19,24,36,4,false,154,2,'plain'],
  [19,24,18,8,false,168,1,'plant'],
  [-225000,-501123,18,8,true,168,1,'cloth'],
  [-225000,-501123,48,15,false,414,1,'plant'],
]){
  const pts=east?[x,z,x,z+w,x+9,z+w,x+9,z]:[x,z,x+w,z,x+w,z+9,x,z+9];
  const h=3*rows,near=await build(true,0,3,pts,1,h);
  const mid=await build(true,0,3,pts,1,h,'mid');
  assert.deepEqual(mid.wall,near.wall);
  assert(!mid.det && !mid.coll);
  assert.equal(near.coll[0].win,2*rows*w/3);
  assert.equal(near.coll[0].top,h);
  const {pos,idx,detail,col,norm}=near.det;
  assert(idx.length<=3*limit && pos.length<=6*limit);
  const depth=i=>pos[i*3+(east?0:2)]-(east?x:z)-9;
  let leaf=false,hem=false;
  const sills=new Map();
  for(let i=0;i<detail.length;i++){
    if(detail[i]!==5000)continue;
    const y=pos[3*i+1],d=depth(i);
    assert(y>2.8&&y<h&&d>.39&&d<1);
    if(d>.90)hem=true;
    if(col[3*i+1]>col[3*i]*1.19&&col[3*i+2]<col[3*i+1]*.7)leaf=true;
    const floor=Math.round((y+.13)/3);
    if(Math.abs(y+.13-3*floor)<.001)
      sills.set(floor,(sills.get(floor)||0)+1);
  }
  for(let i=1;i<rows;i++)assert.equal(sills.get(i),stacks*2);
  assert.equal(hem,kind==='cloth');
  assert.equal(leaf,kind==='plant');
  // No zero-area or back-facing triangles after Float32 projection.
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<idx.length;i+=3){
    const v=idx[i];
    a.fromArray(pos,3*v);
    b.fromArray(pos,idx[i+1]*3).sub(a);
    c.fromArray(pos,idx[i+2]*3).sub(a);
    assert(b.cross(c).dot(a.fromArray(norm,3*v))>1e-5);
  }
}
// Hoeryong, Hamhung, Migok. The projected door and the front of
// the hood must remain separate even with 6.25 cm Float32 steps.
// Keep the previous near geometry allowance and the same roof hull.
for(const [pts,h,shape,finish,limit]of [
  [[245904,-539198.625,245917,-539207.125,245920.203125,-539202.1875,245907.203125,-539193.6875],4,2,7,76],
  [[48534.30078125,-260311.796875,48542.8984375,-260317.703125,48546,-260313.296875,48537.30078125,-260307.40625],4,1,5,80],
  [[-109115.6015625,-101602.5,-109103.1015625,-101602.1015625,-109103.296875,-101595.1015625,-109115.796875,-101595.5],5,2,7,56],
]){
  const near=await build(true,shape,finish,pts,2,h);
  const mid=await build(true,shape,finish,pts,2,h,'mid');
  assert.deepEqual(near.wall,mid.wall);
  assert.ok(!mid.det&&!mid.coll&&near.coll.length===1);
  const {pos,idx,detail,norm}=near.det;
  assert.ok(pos.length<=6*limit+6&&idx.length<=3*limit);
  const start=detail.findIndex((v,i)=>v===5000&&norm[i*3+1]===1&&
    norm[i*3+4]===1&&norm[i*3+43]===-1);
  assert.ok(start>=0,'two roof panels over a closed soffit');
  const point=j=>new T.Vector3().fromArray(pos,(start+j)*3);
  const face=new T.Vector3().fromArray(norm,(start+18)*3);
  const depth=(a,b)=>point(a).sub(point(b)).dot(face);
  for(const [a,b]of [[21,18],[22,19],[23,20],[4,24],[10,24],[28,24],[31,24]]){
    assert.ok(depth(a,b)>.012,'the inset, panes and grip clear the backing');
  }
  assert.ok(point(14).y-point(26).y>.04);
  assert.ok(depth(0,1)>1&&Math.abs(depth(14,15))<.061);
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i]-start;
    if(a<0||a>=32)continue;
    const p=point(a),u=point(idx[i+1]-start).sub(p),v=point(idx[i+2]-start).sub(p);
    const n=new T.Vector3().fromArray(norm,idx[i]*3);
    assert.ok(u.cross(v).dot(n)>1e-5,'outward face on porch');
  }
}
// Actual projected corners from Hyesan, Hamhung and Chongjin. Exercise
// both pitched shapes and the Float32 spacing at the northern edge.
for(const [pts,h,shape,finish,tank] of [
  [[106357.8984375,-425741.59375,106367.703125,-425746.8125,106370.796875,-425740.8125,106361.1015625,-425735.59375],5,1,4,false],
  [[48343.19921875,-260151.796875,48353.19921875,-260158.796875,48357.8984375,-260152.203125,48347.8984375,-260145.203125],4,2,7,false],
  [[250428.09375,-468216.5,250440.203125,-468214.59375,250439.296875,-468208.6875,250427.203125,-468210.59375],5,1,6,true],
]){
  const near=await build(true,shape,finish,pts,2,h);
  const far=await build(true,shape,finish,pts,2,h,'mid');
  assert.deepEqual(near.wall,far.wall);
  assert.equal(near.coll.length,1);
  const {ridge,top}=near.coll[0];
  const [a,b,c,d,rise,run]=ridge;
  const span=Math.hypot(c-a,d-b),ax=(c-a)/span,az=(d-b)/span;
  const {detail,pos,col,idx}=near.det;
  let lowest=Infinity,highest=-Infinity,red=0,dark=0;
  for(let j=0;j<detail.length;j++)if(detail[j]===7000){
    const x=pos[3*j]-a,y=pos[3*j+1],z=pos[3*j+2]-b;
    const depth=ax*z-az*x,along=ax*x+az*z;
    assert(depth>0 && depth<run+.02 && along>0 && along<span);
    const above=y-top+rise*depth/run;
    lowest=Math.min(lowest,above);
    highest=Math.max(highest,above);
    if(col[j*3]>2*col[j*3+2])red++;
    if(col[j*3+2]>1.65*col[j*3])dark++;
  }
  assert(dark>=8 && lowest>=-.105 && lowest<.03,'mounts meet the pitch');
  assert.equal(red>8,tank);
  assert(tank ? highest>1 && highest<2.1 : highest>.13 && highest<.41);
  assert(idx.length/3<242);
  const tiled=await build(true,2,8,pts,2,h);
  assert(!tiled.det.detail.includes(7000),'no collectors on tile hips');
}

// Ends of houses in Haeju, Kaesong, Chongjin and Hoeryong. The last
// two are far enough north that adjacent Float32 samples can be 6 cm
// apart. Check placement on a single short wall after packing.
for(const [pts,h,roof,finish] of [
  [[-113867.8984375,-51618.8984375,-113858.796875,-51610.30078125,-113861.703125,-51607.30078125,-113870.703125,-51615.8984375],4.5,1,5],
  [[-37358.19921875,-45799.3984375,-37347.19921875,-45797.6015625,-37346.5,-45801.69921875,-37357.5,-45803.6015625],4,2,8],
  [[248088.09375,-469974.3125,248097.296875,-469981.90625,248101.09375,-469977.3125,248091.796875,-469969.6875],5.5,1,6],
  [[244651.90625,-541170.3125,244659.09375,-541164.125,244655.796875,-541160.1875,244648.59375,-541166.5],4,2,8]
]){
  const near=await build(true,roof,finish,pts,2,h);
  const mid=await build(true,roof,finish,pts,2,h,'mid');
  assert.deepEqual(near.wall,mid.wall);
  assert(!mid.det&&!mid.coll);
  assert.equal(near.coll.length,1);
  assert.deepEqual([...near.coll[0].pts],pts);
  const {detail,pos,idx}=near.det,ends=[];
  for(let i=0;i<detail.length;i++){
    if(detail[i]===7000&&pos[i*3+1]<1.7)ends.push(i);
  }
  assert(ends.length>125&&ends.length<360,'stacked wood');
  const length=Math.hypot(pts[2]-pts[0],pts[3]-pts[1]);
  const along=ends.map(i=>((pos[3*i]-pts[0])*(pts[2]-pts[0])+
    (pos[3*i+2]-pts[1])*(pts[3]-pts[1]))/length);
  assert(along.every(a=>Math.abs(a)<.53)||along.every(a=>Math.abs(a-length)<.53));
  const tops=ends.map(i=>pos[3*i+1]);
  assert(Math.min(...tops)<0&&Math.max(...tops)<1.11);
  const first=ends[0],last=ends.at(-1);
  assert.equal(last-first+1,ends.length);
  let faces=0;
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i];
    if(a<first||a>last)continue;
    const b=idx[i+1],c=idx[i+2];
    assert(b>=first&&b<=last&&c>=first&&c<=last);
    const point=k=>new T.Vector3().fromArray(pos,k*3);
    const v=point(b).sub(point(a)).cross(point(c).sub(point(a)));
    assert(v.lengthSq()>1e-8);
    assert(v.dot(new T.Vector3().fromArray(near.det.norm,3*a))>0);
    faces++;
  }
  assert(faces>=80&&faces<=184);
}

const shed=await build(true,1,6,rectangle,6,6);
assert.equal(shed.coll[0].proceduralFacade,2);
// Only the mapped 3.5 m utility arches carry tied plastic film. A
// warehouse at the same height and a large barrel vault keep their roofs.
for (const [shape,k,h] of [[1,6,3.5],[3,6,14],[3,2,3.5]]) {
  const {coll}=await build(true,shape,8,rectangle,k,h);
  assert(!coll.covers);
}
const cases=[rectangle,rotated,[19,24,48,24,50,25,49,30,21,32,18,31]];
const field=new T.Scene(),film=bindings(T,field);
for (const pts of cases) {
  const near=await build(true,3,8,pts,6,3.5);
  const mid=await build(true,3,8,pts,6,3.5,'mid');
  assert.deepEqual(mid.wall,near.wall);
  assert(!mid.coll && !mid.det);
  const group=structuredClone(near.coll);
  assert.equal(group.length,1);
  assert.equal(group.covers.length,1);
  const cover=group.covers[0], row=group[cover.index];
  assert.equal(row.win,0);
  assert.equal(row.ridge[7],true);
  assert.equal(row.top,3.5);
  assert(cover.panels.some(n=>n<0));
  assert.equal(cover.panels.reduce((n,k)=>n+Math.abs(k)*3,0),cover.points.length);
  assert.deepEqual(cover.points,near.wall.pos);
  assert(near.det && near.det.idx.length>=60,'door, braces and rolled skirt');
  // Project the roof triangles back onto the map. Neither the slant
  // nor the extra outline corners should leave a hole or a double layer.
  const {pos,idx,norm}=near.wall;
  const cross=(a,b,c,d)=>a*d-b*c;
  let roof=0,area=0;
  for(let i=0;i<pts.length;i+=2){
    const j=(i+2)%pts.length;
    area+=cross(pts[i],pts[i+1],pts[j],pts[j+1]);
  }
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    if(Math.min(pos[a+1],pos[b+1],pos[c+1])<0)continue;
    roof+=Math.abs(cross(pos[b]-pos[a],pos[b+2]-pos[a+2],pos[c]-pos[a],pos[c+2]-pos[a+2]));
  }
  assert(Math.abs(roof-Math.abs(area))<.002);
  for(let j=1;j<norm.length;j+=3)assert(norm[j]>.45,'film must not get the masonry finish');
  const rows=[{row,cover}];
  film.show({rows,radius:116});
  const mesh=field.getObjectByName('KP greenhouse bindings');
  const {position,cloth}=mesh.geometry.attributes;
  assert.deepEqual(position.array,cover.points);
  assert.equal(position.count,cloth.count);
  assert(cloth.array.every(Number.isFinite));
  assert(mesh.geometry.index.array.every(i=>i<position.count));
  assert(!mesh.material.depthWrite && mesh.material.forceSinglePass);
  film.show({rows,radius:66});
  assert.equal(field.children.length,1);
  assert.equal(field.children[0],mesh);
  assert.equal(mesh.material.uniforms.uRadius.value,66);
}
// The broad production houses on the two east coast farms have
// their short arches joined at the gutters. The corners are skew.
const barns=[
  [233631.7,-442698.9,233795.8,-442573.1,233829.4,-442611.9,233665.3,-442737.7],
  [47819.2,-246712.8,47867.1,-246692.4,47949.9,-246874.1,47902,-246894.5],
];
for(const pts of barns){
  const {wall,det,coll}=await build(true,3,8,pts,6,3.5);
  const mid=await build(true,3,8,pts,6,3.5,'mid');
  assert.deepEqual(mid.wall,wall);
  assert(!mid.coll && !mid.det);
  assert.equal(coll.length,25);
  assert.equal(coll.covers.length,25);
  assert(det.idx.length>0 && det.idx.length+wall.idx.length<=3*1250);
  const xyz=(points,i)=>points.slice(i,i+3).join(',');
  const shell=new Set();
  for(let j=0;j<wall.pos.length;j+=3){
    shell.add(xyz(wall.pos,j));
    assert(wall.norm[j+1]>.45);
  }
  let triangles=0;
  const rows=coll.covers.map((cover,i)=>{
    const row=coll[i],{pts,ridge}=row;
    assert.equal(cover.index,i);
    assert.equal(ridge[7],true);
    assert(ridge[5]>3.8 && ridge[5]<4.4);
    assert.equal(row.top,3.5);
    if(i){
      const prev=coll[i-1].pts;
      assert.deepEqual(pts.slice(0,2),prev.slice(2,4));
      assert.deepEqual(pts.slice(6),prev.slice(4,6));
    }
    assert.equal(cover.panels.reduce((n,k)=>n+Math.abs(k)*3,0),cover.points.length);
    for(let j=0;j<cover.points.length;j+=3)assert(shell.has(xyz(cover.points,j)));
    triangles+=cover.panels.reduce((n,k)=>n+Math.abs(k)-2,0);
    return {row,cover};
  });
  assert.equal(3*triangles,wall.idx.length);
  film.show({rows,radius:116});
  const g=field.children[0].geometry;
  assert.equal(g.index.count,wall.idx.length);
  assert(g.attributes.cloth.array.every(Number.isFinite));
}
// A narrow tunnel inside the farm and a large shed elsewhere keep
// their original, single outline.
for(const pts of [
  [47819,-246713,47829,-246709,47912,-246891,47902,-246894],
  [1,1,206,1,206,53,1,53],
]){
  const {coll}=await build(true,3,8,pts,6,3.5);
  assert.equal(coll.length,1);
  assert.equal(coll.covers.length,1);
}
// The room at the road end is an independent mapped footprint. A
// narrow utility shed in another county keeps its old finish.
for (const pts of [
  [234287.844,-442369.938,234293.406,-442365.5,234301.938,-442374.953,234296.375,-442379.391],
  [233635.05,-442717.95,233640.98,-442713.28,233648.91,-442722.17,233642.97,-442726.86],
  [47979.02,-246863.89,47990.55,-246859.23,47993.09,-246865.14,47981.56,-246869.8],
]){
  const {wall,det,coll}=await build(true,1,14,pts,6,3.5);
  assert.equal(coll.length,1);
  assert.equal(coll[0].win,0);
  assert.equal(coll[0].top,3.5);
  assert(!coll.covers);
  assert(det.idx.length>600 && det.idx.length<750);
  // At street height the long front used to clip across the workroom
  // entrance. Limit the horizontal span of the wall faces, below the eaves.
  for(let i=0;i<wall.idx.length;i+=3){
    const tri=wall.idx.slice(i,i+3);
    if(!tri.some(j=>wall.pos[3*j+1]<.1))continue;
    for(let k=0;k<3;k++){
      const j=3*tri[k],q=3*tri[(k+1)%3];
      assert.ok(Math.hypot(wall.pos[j]-wall.pos[q],wall.pos[j+2]-wall.pos[q+2])<2.26);
    }
  }
  const mid=await build(true,1,14,pts,6,3.5,'mid');
  assert.deepEqual(mid.wall,wall);
  assert(!mid.det && !mid.coll);
}
assert((await build(true,1,14,rectangle,6,3.5)).coll[0].win>0);
const m=field.children[0];
let releases=0;
for(const resource of [m.geometry,m.material])resource.addEventListener('dispose',()=>releases++);
film.dispose();
assert.equal(releases,2);
assert.equal(field.children.length,0);
// Haeju Hotel and the partial storey at the glazed end. Use the
// worker's decoded corners to fit the short flight of front steps.
{
  const path=new URL('../public/app-ext/north-haeju-hotel.js',import.meta.url).href;
  const pts=[-112141,-52683.3984375,-112126.5,-52679,
    -112107.1015625,-52741.80078125,-112121.6015625,-52746.19921875];
  const near=await build(true,0,7,pts,3,18,'near',path);
  const mid=await build(true,0,7,pts,3,18,'mid',path);
  assert.deepEqual(mid.wall,near.wall);
  assert(!mid.coll&&!mid.det);
  assert.equal(near.coll.length,1);
  const [hotel]=near.coll;
  assert.deepEqual(Array.from(hotel.pts),pts);
  assert.equal(hotel.win,175);
  assert.equal(hotel.top,18);
  assert.equal(hotel.proceduralFacade,0);
  assert.equal(near.wall.detail.filter(v=>v===7020).length,175*4);
  const volume=near.wall.pos;
  let highest=-Infinity;
  for(let j=1;j<volume.length;j+=3)highest=Math.max(highest,volume[j]);
  assert.ok(Math.abs(highest-18)<.032);
  for(const [p,h]of [[pts.map((x,i)=>i%2?x:x+132),18],[pts,13]]){
    assert.deepEqual(await build(true,0,7,p,3,h,'near',path),
      await build(true,0,7,p,3,h));
  }
  // All close trim lives on the local steps. Only the volume and the
  // 175 panes stay resident with the nearby park (see north-kiosks).
  const tris=near.wall.idx.length/3;
  let bytes=0;
  for(const buf of Object.values(near.wall))if(buf?.byteLength)bytes+=buf.byteLength;
  assert.ok(!near.det?.idx.length);
  assert.ok(tris<=1200&&bytes<=127000);
  console.log('[PASS] Haeju Hotel,',tris,'triangles,',bytes,'bytes');
}

// The two widths of east wing along the waterfront lane south of
// Rajin. Keep the lit panes fixed while loading the individual eaves.
{
  const path=new URL('../public/app-ext/north-rajin-homes.js',import.meta.url).href;
  for(const pts of [
    [294306.6875,-514194.59375,294318.8125,-514190.40625,294319.1875,-514191.59375,294322.6875,-514190.40625,294324.5,-514195,294321.09375,-514196.09375,294321.8125,-514197.90625,294309.6875,-514202.09375],
    [294456,-514133.1875,294468.09375,-514129,294468.59375,-514130.1875,294472.6875,-514128.8125,294474.5,-514133.3125,294470.40625,-514134.6875,294471.09375,-514136.5,294459.09375,-514140.6875],
  ]){
    const near=await build(true,2,8,pts,2,5,'near',path);
    const mid=await build(true,2,8,pts,2,5,'mid',path);
    assert.deepEqual(mid.wall,near.wall);
    assert(!mid.det&&!mid.coll);
    assert.equal(near.coll.length,1);
    const row=near.coll[0];
    assert.deepEqual(Array.from(row.pts),pts);
    assert.equal(row.win,13);
    assert.equal(row.proceduralFacade,4);
    assert.ok(row.ridge?.[5]>3.9&&row.ridge[5]<4.2);
    assert.equal(near.wall.detail.filter(d=>d===7020).length,4*13);
    assert.ok(near.det.idx.length+near.wall.idx.length<3*1680);
    const other=pts.map((v,i)=>i%2?v:v-201);
    for(const [p,h] of [[other,5],[pts,8.5]]){
      assert.deepEqual(await build(true,2,8,p,2,h,'near',path),
        await build(true,2,8,p,2,h));
    }
  }
}

// A plain roof, the red porch next door and an unrelated outline
// are sent to the same village worker. Keep window locations stable.
{
  const path=new URL('../public/app-ext/north-ryonpho.js',import.meta.url).href;
  for(const [pts,roof,colour,h] of [
    [[48794.859375,-248012.265625,48794.96875,-248003.6875,48811.078125,-248003.859375,48810.96875,-248012.453125],0,14,6],
    [[48832.984375,-248011.390625,48833.09375,-248002.78125,48849.28125,-248002.96875,48849.1875,-248011.578125],1,6,6.5],
  ]){
    const near=await build(true,roof,colour,pts,2,h,'near',path);
    const mid=await build(true,roof,colour,pts,2,h,'mid',path);
    assert.deepEqual(mid.wall,near.wall);
    assert(!mid.det && !mid.coll);
    assert.equal(near.coll.length,1);
    assert.equal(near.coll[0].win,10);
    assert.ok(near.det.idx.length+near.wall.idx.length<3*1200);
    const p=pts.map((n,j)=>j%2?n:n+152);
    assert.deepEqual(await build(true,roof,colour,p,2,h,'near',path),
      await build(true,roof,colour,p,2,h));
  }
}
// Both render distances use the same main shell. Test a packed
// footprint and its neighbour in the same worker to catch leakage.
{
  const lane=new URL('../public/app-ext/north-jungphyong.js',import.meta.url).href;
  const p=[232724,-443524.40625,232724.796875,-443512.421875,
    232744.328125,-443513.5625,232743.515625,-443525.8125,
    232736.75,-443525.40625,232736.625,-443527.421875,
    232730.515625,-443527.0625,232730.671875,-443524.78125];
  const {wall,det,coll}=await build(true,1,1,p,2,9,'near',lane);
  assert.equal(coll.length,1);
  assert.equal(coll[0].win,14);
  const mid=await build(true,1,1,p,2,9,'mid',lane);
  assert.deepEqual(mid.wall,wall);
  assert(!mid.det && !mid.coll);
  const neighbor=p.map((v,j)=>j%2?v:v+105);
  for(const pts of [neighbor,rectangle]){
    assert.deepEqual(await build(true,1,1,pts,2,9,'near',lane),await build(true,1,1,pts,2,9));
  }
  assert.ok(det.idx.length+wall.idx.length<3*1710);
}
// A crown and a pair of long ribs on the tall apartment building
// on Chongbong Street. Their shape must survive the detail switch.
{
  const street=new URL('../public/app-ext/north-samjiyon.js',import.meta.url).href;
  const p=[118475.671875,-469729.234375,118492.90625,-469726.484375,
    118497.28125,-469750.5625,118480.046875,-469753.3125];
  const near=await build(true,0,14,p,1,46.5,'near',street);
  const mid=await build(true,0,14,p,1,46.5,'mid',street);
  assert.deepEqual(mid.wall,near.wall);
  assert.ok(!mid.det && !mid.coll);
  assert.equal(near.coll[0].win,336);
  assert.equal(near.coll[0].top,46.5);
  const ribs=[new Set(),new Set()];
  for(let i=0;i<mid.wall.pos.length;i+=3){
    const [x,y,z]=mid.wall.pos.subarray(i,i+3);
    const a=(x-118486.48)*.984+(z+469739.9)*.179;
    if(Math.abs(a)>9.47 && y>5 && y<44)ribs[+(a>0)].add(y);
  }
  for(const levels of ribs)assert.ok(levels.size>20);
  assert.ok(near.wall.idx.length+near.det.idx.length<3*3200);
  // A dining room sits under the ten-storey block in the same cell.
  // Its lettering can disappear with distance but its wall may not.
  const cafe=[
    118434.953125,-469706.421875,118440.421875,-469705.59375,118439.53125,-469700.5625,
    118451.265625,-469698.765625,118452.140625,-469703.8125,118457.796875,-469702.9375,
    118460.296875,-469717.203125,118452.671875,-469718.359375,118453.25,-469721.71875,
    118445.46875,-469722.90625,118444.890625,-469719.5625,118437.4375,-469720.6875,
  ];
  const low=await build(true,0,6,cafe,1,31,'mid',street);
  const full=await build(true,0,6,cafe,1,31,'near',street);
  assert.deepEqual(full.wall,low.wall);
  assert.equal(full.coll[0].win,288);
  const copy=structuredClone(full.coll);
  const [edge,width]=copy.frontages.get(copy[0].pts);
  assert.equal(edge,8);
  assert.ok(width>2.63 && width<3.56);
  const south=[
    118431.5625,-469598.671875,118434.34375,-469598.21875,118433.8125,-469595.390625,
    118447.453125,-469593.171875,118447.984375,-469595.96875,118455.84375,-469594.703125,
    118458.75,-469610.359375,118450.90625,-469611.640625,118451.4375,-469614.484375,
    118437.78125,-469616.71875,118437.25,-469613.875,118434.46875,-469614.328125,
  ];
  const tower=await build(true,0,7,south,1,40.5,'near',street);
  assert.equal(tower.coll[0].win,288);
  assert.deepEqual(tower.wall,(await build(true,0,7,south,1,40.5,'mid',street)).wall);
  assert.ok(!tower.coll.frontages);
  let tris=0,bytes=0;
  for(const {wall,det} of [near,tower,full])for(const mesh of [wall,det]){
    tris+=mesh.idx.length/3;
    for(const field of Object.values(mesh))bytes+=field.byteLength||0;
  }
  assert.ok(tris<10700 && bytes<1170000);
  // The corner building, one of the four-storey houses and the low
  // restaurant each use a different roof and retain the mapped perimeter.
  const octagon=[
    118384.515625,-469706.078125,118387.359375,-469701.53125,118392.796875,-469700.203125,
    118397.640625,-469702.859375,118399.0625,-469707.953125,118396.21875,-469712.5,
    118390.78125,-469713.84375,118385.9375,-469711.171875,
  ];
  const flats=[
    118517.546875,-469682.515625,118521.453125,-469682,118521.296875,-469680.9375,
    118534.484375,-469679.21875,118534.640625,-469680.296875,118538.078125,-469679.859375,
    118540.578125,-469696.796875,118537.140625,-469697.234375,118537.28125,-469698.1875,
    118524.09375,-469699.890625,118523.96875,-469698.953125,118520.046875,-469699.453125,
  ];
  const meal=[
    118544.96875,-469688.21875,118550.390625,-469687.546875,118550.203125,-469686.203125,
    118560.90625,-469684.875,118561.09375,-469686.203125,118566.671875,-469685.515625,
    118568.140625,-469695.734375,118562.546875,-469696.421875,118562.90625,-469698.921875,
    118552.203125,-469700.25,118551.84375,-469697.765625,118546.421875,-469698.453125,
  ];
  for(const [outline,kind,h,count,roof] of [[octagon,2,6.5,16,1],[flats,0,12.5,81,2],[meal,2,6.5,23,1]]){
    const close=await build(true,roof,6,outline,kind,h,'near',street);
    const far=await build(true,roof,6,outline,kind,h,'mid',street);
    assert.deepEqual(close.wall,far.wall);
    assert.ok(!far.det && !far.coll);
    const home=close.coll[0];
    assert.equal(home.win,count);
    assert.equal(home.top,h);
    const original=await build(true,roof,6,outline,kind,h);
    assert.deepEqual(home.pts,original.coll[0].pts);
    assert.ok(home.ridge[4]>1 && home.ridge[4]<1.8 && home.ridge[6]>4);
    assert.ok(close.wall.idx.length+close.det.idx.length<3*2360);
    if(outline===meal)assert.equal(close.coll.frontages.get(home.pts)[0],8);
    else assert.ok(!close.coll.frontages);
  }
  for(const [p1,h] of [[p,31],[p.map((a,i)=>i%2?a:a-50),46.5]]){
    assert.deepEqual(await build(true,0,14,p1,1,h,'near',street),await build(true,0,14,p1,1,h));
  }
}
assert.deepEqual(await build(false),before,'regional worker must not alter the Seoul build');
delete globalThis.self;
console.log('[PASS] Regional homes, roof profiles, courtyard, slabs, LOD continuity and KR round trip');
