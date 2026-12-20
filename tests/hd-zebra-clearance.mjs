// node tests/hd-zebra-clearance.mjs
// Reproduce road-shader interpolation on live triangles. The white paint
// of a zebra is opaque, so test the gaps where the shader discards pixels.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyHdPaint } from '../public/traffic-ext/hd-paint.js';
import { forkEdges } from '../public/structs/road-paint.js';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { decodeChunk, encodeChunk, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { getWorkerBridges, setHanBridgePacked } from '../src/han-geo.js';

function sample({idx,pos,detail,uv,col},x,z,accept=d=>d>=10,layers) {
  let top;
  for (let j=0;j<idx.length;j+=3) {
    const a=idx[j],b=idx[j+1],c=idx[j+2],code=detail[a];
    if (!accept(code)) continue;
    const dx=x-pos[3*a],dz=z-pos[3*a+2];
    const bx=pos[3*b]-pos[3*a],bz=pos[3*b+2]-pos[3*a+2];
    const cx=pos[3*c]-pos[3*a],cz=pos[3*c+2]-pos[3*a+2],det=bx*cz-bz*cx;
    const q=(dx*cz-dz*cx)/det,r=(bx*dz-bz*dx)/det;
    if (!(q>=-1e-6 && r>=-1e-6 && q+r<=1.000001)) continue;
    const read=fn=>fn(a)*(1-q-r)+fn(b)*q+fn(c)*r;
    const y=read(i=>pos[3*i+1]);
    if (!layers && top && top.y>=y) continue;
    const u=read(i=>uv[2*i]),v=read(i=>uv[2*i+1]),hw=read(i=>col[3*i])*30;
    const clearance=Math.min(read(i=>(col[3*i+2]>>8&255)-128),read(i=>(col[3*i+2]>>16)-64));
    const hit={y,code,u,v,hw,clearance,ink:read(i=>col[3*i+2]),fork:read(i=>(col[3*i+2]>>6)&3),j:24*read(i=>col[3*i+1])-6};
    layers?.push(hit);
    if (!top || y>top.y) top=hit;
  }
  return top;
}

// A real two-way road has a centre vertex and a three-metre maximum
// longitudinal step. Put the whole crossing between two rows.
function mesh(...strips) {
  const pos=[],col=[],uv=[],detail=[],idx=[];
  for (const {arm=false,bend=false,deck=false,start=-10.5,end=10.5,step=3} of strips) {
    const count=Math.ceil((end-start)/step);
    for (let i=0;i<=count;i++) {
      const v=start+(end-start)*i/count,n=detail.length;
      for (const u of [7,0,-7]) {
        const x=u+(bend ? .02*v*v : 0);
        pos.push(arm?v:x,deck?6:0,arm?x:v);
        uv.push(u/5,v/5);
        col.push(.15,1,.1);
        detail.push(1120+(deck?8:0));
      }
      if (i) for (const a of [n-3,n-2]) idx.push(a,a+3,a+1,a+3,a+4,a+1);
    }
  }
  return {pos:Float32Array.from(pos),col:Float32Array.from(col),uv:Float32Array.from(uv),
    detail:Float32Array.from(detail),idx:Uint32Array.from(idx),norm:new Float32Array(pos.length)};
}
const zebra=[0,0,0,1,7,1.2];
for (const bend of [false,true]) {
  const road=mesh({bend},{arm:true});
  const attrs=structuredClone(road), n=road.detail.length;
  const stats=applyHdPaint(road,{crossings:[zebra,[0,0,0,-1,7,1.2]]});
  assert.equal(stats.crossings,1);
  for (const a of ['pos','norm','idx','uv','detail'])
    assert.deepEqual(road[a].slice(0,attrs[a].length),attrs[a]);
  for (let i=n/2;i<n;i++) assert.equal(road.col[3*i+2],attrs.col[3*i+2],'keep the side street');
  for (const x of [-3.25,-.145,.145,3.25]) {
    for (const z of [-1.19,0,1.19]) assert.ok(sample(road,x,z).clearance>=0,'clear the whole zebra');
    for (const z of [-2,2]) assert.ok(sample(road,x,z).clearance<-.5,'restore lines on either approach');
  }
}

// Paired B2 centres and real double dividers beyond a nearby stop bar.
const signs={stops:[[1,3.3,6,3.3]],lanes:[
  [0,-9,0,9,501,121],[0,9,0,-9,501,121],
  [3.25,4,3.25,9,503,221],[3.25,9,3.25,4,503,221]
]};
const baseline=mesh({}), road=mesh({}), size=road.detail.length;
applyHdPaint(baseline,signs);
const actual=applyHdPaint(road,{...signs,crossings:[zebra]});
assert.equal(actual.stops,1);
assert.equal(actual.lanes,2);
for (let i=0;i<size;i++) assert.equal(road.col[3*i+2]&255,baseline.col[3*i+2]&255,'keep style and divider bits');
for (const [x,z] of [[3,3.3],[3.105,7],[3.395,7]]) {
  assert.ok(sample(road,x,z,d=>d===3));
  assert.ok(sample(road,x,z).clearance<-.5);
}
assert.equal(sample(road,3.25,7,d=>d===3),undefined,'no fill between double lines');

// The test ribbon's positive U points east, so traffic is heading north.
// Clip the estimated divider after the bar only if a real zebra lies
// ahead. Drawing the bar from right to left must give the same cutoff.
for (const [code,z,reverse,clear] of [[1121,3.3,false,true],[1121,3.3,true,true],
    [1121,-3.3,false,false],[1121,6.1,false,false],[1120,3.3,false,false],[1123,3.3,false,false]]) {
  const m=mesh({}),u=reverse?-5:5;
  m.detail.fill(code);
  const {stops}=applyHdPaint(m,{crossings:[zebra],stops:[[-u,z,u,z]]});
  assert.equal(stops,1);
  assert.ok(sample(m,0,z+.3).clearance<-.5,'keep the upstream divider');
  assert.equal(sample(m,0,z-.8).clearance>=0,clear);
}

const split=mesh({end:-.25},{start:.25});
assert.equal(applyHdPaint(split,{crossings:[zebra]}).crossings,1);
assert.equal(sample(split,0,0,d=>d===2),undefined,'no floating paint between disconnected faces');
for (const z of [-.7,.7]) assert.ok(sample(split,.145,z).clearance>=0);

// No HD data, insufficient coverage, an elevated road, or a separate Han
// bridge must not leave a suppression mark from a rejected crossing.
const bridge={x0:-8,x1b:8,z0:-15,z1b:15,x1:0,z1:0,ux:0,uz:1,w:10,sA:-15,sB:15};
for (const [m,hd,deck,bridges] of [
  [mesh({}),null],[mesh({step:.01}),{crossings:[[0,0,0,1,10,10]]}],[mesh({}),{crossings:[[11,0,0,1,7,1.2]]}],
  [mesh({},{deck:true}),{crossings:[zebra]},size],
  [mesh({}),{crossings:[zebra]},size,[bridge]]
]) {
  const copy=structuredClone(m);
  assert.equal(applyHdPaint(m,hd,deck,bridges).crossings,0);
  assert.deepEqual(m,copy);
}
console.log('[PASS] Curves, side streets, split faces, stop bars, paired lines, bridges and missing HD data');

// The first 3.6 m of a generated approach carry the zebra, the rest
// carries stop bars and arrows. A measured crossing may hit only the tail.
function approach(m,len=8,height=.022) {
  const pos=[],col=[],uv=[],detail=[],idx=[];
  for (let i=0;i<=3;i++) {
    const v=len*i/3,n=m.detail.length+detail.length;
    for(const u of [-7,0,7]) {
      pos.push(u,height,v);
      uv.push(u,v);
      col.push(7/30,0,1);
      detail.push(2);
    }
    if(i) for(const a of [n-3,n-2]) idx.push(a,a+3,a+1,a+3,a+4,a+1);
  }
  for(const [k,a] of Object.entries({pos,col,uv,detail,idx,norm:new Float32Array(pos.length)}))
    m[k]=m[k].constructor.from([...m[k],...a]);
  return m;
}
for(const [m,crossing,replaced] of [
  [approach(mesh({})),[0,8.1,0,-1,7,1.4],1],
  [approach(mesh({})),[0,10.2,0,1,7,1.4],0], // outside the approach
  [approach(mesh({})),[0,-8.1,0,1,7,1.4],0], // opposite arm
  [approach(mesh({})),[0,8.1,0,1,3,1.4],0], // only some lanes
  [approach(mesh({}),3.6),[0,8.1,0,1,7,1.4],0], // independent mid-block marking
  [approach(mesh({}),8,6),[0,8.1,0,1,7,1.4],0], // different elevation
  [approach(mesh({end:8},{start:8.2})),[0,8.1,0,1,7,1.4],0] // no live pedestrian centre
]) {
  const stats=applyHdPaint(m,{crossings:[crossing]});
  assert.equal(stats.crossings,1);
  assert.equal(stats.replaced,replaced);
  assert.equal(!!sample(m,0,1.8,d=>d===2),!replaced);
}

// A partial survey does not retire the old crossing. The incoming
// lanes are on positive U here. Do not mute traffic on the other side,
// above the survey, or where the area check rejected its triangles.
for (const [x,y,w,tail] of [[3,0,5,false],[-3,0,5,true],[3,6,5,true],[8,0,7,true]]) {
  const m=approach(mesh({}),8,y+.022);
  const {replaced}=applyHdPaint(m,{crossings:[[x,8,0,1,w,1.4]]});
  assert.equal(replaced,0);
  assert.ok(sample(m,0,1.8,d=>d===2));
  const layers=[];
  sample(m,2,7.7,d=>d===2,layers);
  assert.equal(layers.find(b=>b.v>7).ink>=.5,tail);
}

// Match only two same-direction ground arms. Preserve a reversed fork,
// unrelated/parallel roads and bridges. No normals, faces or UV edits.
function facing(other={}, reverse=false) {
  const edges=forkEdges(),pos=[],col=[];
  for (const [a,r] of [[0,{}],[.52,other]]) {
    const q=r.a??a,pts=[[0,0],[30*Math.cos(q),30*Math.sin(q)]];
    if(reverse!==!!r.flip)pts.reverse();
    edges.add({length:11},{c:1,o:true,w:9,pts,...r},pos.length/3);
    for(let j=0;j<=10;j++) for(let i=0;i<3;i++) {
      const s=(reverse!==!!r.flip?10-j:j)*3;
      pos.push(Math.cos(q)*s,1,Math.sin(q)*s);
      col.push(.1,1,0);
    }
  }
  edges.apply({pos,col});
  return col.filter((_,i)=>i%3===2);
}
for(const reverse of [false,true]) {
  const a=facing({},reverse);
  for(const arm of [0,1]) {
    const i=33*arm+(reverse?30:0)+1, step=(arm===+reverse?-1:1);
    assert.equal(a[i+step],192);
    assert.equal(a[i-step],0);
    assert.equal(a[i],0);
  }
}
for(const r of [{flip:true},{b:true},{u:1},{a:0},{a:Math.PI/2},{t:true},{w:4},{o:false}])
  assert.ok(facing(r).every(v=>!v));

const url=name=>new URL('../public/'+name,import.meta.url);
const json=name=>JSON.parse(fs.readFileSync(url(name),'utf8'));
const ab=name=>new Uint8Array(fs.readFileSync(url(name))).buffer;
const shaders=json('data/streamer-shaders.json'), frag=shaders.road[1][1];
assert.ok(shaders.misc.gl[4].includes('vec4 vRdDash') && shaders.road[0][1].includes('vec4 vRdDash'));
assert.ok(shaders.misc.gl[5].includes('mod(floor(color.b/256.),256.)-128.,floor(color.b/65536.)-64.'));
assert.ok(frag.includes('min(vRdDash.z,vRdDash.w)') && frag.includes('if(isOne<.5||isBus>.5)yF*=laneKeep'));
assert.ok(frag.includes('dashF*=laneKeep') && frag.includes('blueLine*=laneKeep') && !frag.includes('edgeF*=laneKeep'));

// Both approach directions share a centred 96 cm lattice. A full white
// band is 46.08 cm wide. Keep 52 cm clear at each edge. Round the number
// of pitches in the available span, biasing ties by 5 mm per side so
// centimetre-quantised widths stay on the same parity in Float32.
assert.ok(frag.includes('abs(ac)<hw-.52){float zf=abs(fract(abs(ac)/.96+.5*floor((hw-.275)/.48))-.5);'));
assert.ok(frag.includes('1.-S(.24-aa,.24+aa,zf)') && frag.includes('if(pnt<.48)discard;'));
const phase=(u,w)=>{
  const f=Math.abs(u)/.96+.5*Math.floor((w-.275)/.48);
  return Math.abs(f-Math.floor(f)-.5);
};
for(let cm=100;cm<=2550;cm++) {
  const w=cm/100, hw=Math.fround(Math.fround(w/30)*30), n=Math.round((2*w-1.04)/.96+1e-6);
  const last=.48*(n-1), limit=hw-.52;
  // The maximum AA width and the .48 discard threshold can grow an
  // edge by under 3 mm. Neither outer band nor its neighbour is clipped.
  assert.ok(last+.2304+.003<limit && limit<last+.96-.2304-.003);
  for(const delta of [-1e-5,0,1e-5]) for(const dir of [-1,1]) {
    assert.ok(phase(dir*last,hw+delta)<1e-6,'outer band centred');
    assert.ok(phase(dir*(last-.48),hw+delta)>.499,'gap centred');
  }
}

// The shell pool and low-quality near geometry both upload Float32 colors.
// At the maximum tag the half-unit rounding in the vertex shader must
// preserve every old centre style, divider and dash flag.
for (let flags=0;flags<256;flags++) {
  const packed=Math.fround((127<<16)|(255<<8)|flags);
  for (let bit=2;bit<256;bit*=2)
    assert.equal(Math.floor(Math.fround(packed+.5)/bit)%2,Number(!!(flags&bit)));
}

// Both quality settings stream the same near-tile road attributes.
const manifest=json('chunks/manifest.json'),river=json('data/han-river.json');
setHanBridgePacked(river.packed,river.rail);
let msg;
globalThis.self={postMessage:m=>{msg=m}};
globalThis.fetch=async u=>new Response(fs.readFileSync(new URL(u)));
await import('../src/chunk-worker.js');
await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,
  overview:decodeTerrainOverview(ab(manifest.terrain.overview)),hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE,structs:ab('data/road-structures.bin'),sm:url('structs/road-structs.js').href}});
assert.equal(msg.type,'ready');
async function near(tx,tz,buffer) {
  const chunk=(i,j)=>ab('chunks/'+manifest.chunks[i+','+j].file);
  const nbBufs=[],hd=await hdChunk({tx,tz});
  for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) if (i||j) nbBufs.push(chunk(tx+i,tz+j));
  self.onmessage({data:{type:'build',lod:'near',buffer:buffer??chunk(tx,tz),nbBufs,hd,
    demBuf:ab('chunks/height_'+(tx>>1)+'_'+(tz>>1)+'.bin')}});
  assert.equal(msg.type,'built',msg.message);
  return msg.road;
}
function gap(m,x,z,type,covered=false) {
  const base=sample(m,x,z),bar=sample(m,x,z,d=>d===2);
  assert.ok(bar && bar.v>.05 && bar.v<3.55 && Math.abs(bar.y-base.y-.022)<.001);
  const zf=phase(bar.u,bar.hw);
  assert.ok(Math.abs(bar.u)<bar.hw-.52 && (covered ? zf<.16 : zf>.32),
    type+' sample '+(covered ? 'within' : 'between')+' the white bands');
  const other=sample(m,x,z,d=>d>=3&&d<=5);
  assert.ok(!other || other.y<base.y || (other.code===4 && other.v%8>3),'no second painted surface');
  const ac=base.u*5;
  if (type==='yellow') {
    assert.equal(base.code,1760+3/32);
    assert.ok(base.j>4.75 && Math.abs(ac-(covered ? .145 : -.145))<.04);
  } else if (type==='bus' && !covered) {
    assert.equal(base.code,1219+4/32);
    assert.ok(base.j>5.05 && Math.abs(ac+3.55+.12)<.035);
  } else if (type==='median') {
    // A divided bus corridor has two one-way ribbons whose left edges
    // form a median. Leave ordinary one-way and curbside markings alone.
    assert.equal(base.code,1219+4/32);
    assert.ok(base.j>4.75 && Math.abs(ac+7.6-.52)<.02);
  } else {
    assert.equal(base.code,1235+4/32);
    assert.ok(base.j>5.95 && base.j<11.5);
    if (type==='white') assert.ok(Math.abs(ac)<.035);
    else assert.ok(Math.abs(ac+3.6+.12)<.035);
  }
  assert.ok(base.clearance>=0,type+' marking under the crossing');
}
// Jongno 3-ga, 37.57026, 126.99195, looking northeast into the junction.
const jongno=await near(2,-1);
// The previous gap probes now land inside full white bands. Keep those
// checks on the base road and separately verify three unobscured gaps.
gap(jongno,1265.602,-446.6415,'white',true);
gap(jongno,1231.2489,-435.304,'bus',true);
gap(jongno,1226.8749,-437.1493,'median',true);
gap(jongno,1266.4295,-434.553,'white');
gap(jongno,1226.6849,-440.544,'bus');
gap(jongno,1231.1699,-437.5389,'median');
for(const [x,z] of [[1226.9,-436.7],[1231.1,-438.1],[1262.2,-440.7],[1265.9,-441.4]]) {
  const stripe=sample(jongno,x,z,d=>d===2);
  assert.ok(stripe && Math.abs(stripe.v-1.8)<.01,'retain both measured bands on each side');
}
for(const [x,z] of [[1239.34,-432.32],[1238.42,-445.06],[1235.89,-432]]) {
  assert.equal(sample(jongno,x,z,d=>d===2),undefined,'retire duplicate approaches including stop bars');
}
assert.ok(sample(jongno,1247.7,-457.1,d=>d===2),'retain the unrelated northern arm');
// West of Seoul National University Station, 37.48237, 126.95082.
const snu=await near(-5,18);
gap(snu,-2396.7159,9336.2489,'yellow',true);
gap(snu,-2398.3633,9335.745,'yellow');
assert.ok(sample(snu,-2370,9339.5).clearance<-.5,'keep the centre line along the next straight');
// South of the default camera an 8 m road forks from a 9.9 m carriageway.
// Its through kerb line crossed the branch for 13.9 m. Sample every 10 cm
// along that paint, including the uncovered kerb beyond the split.
assert.ok(frag.includes('ow<.5||vRdDash.x+2.*vRdDash.y<1.25'));
const [vx,vz]=[1.7,-23.5], length=Math.hypot(vx,vz);
for(let k=0;k<=178;k++) {
  const x=-2228.5+(vx*k/10-vz*4.48)/length,z=9505.3+(vz*k/10+vx*4.48)/length;
  const kerb=sample(snu,x,z,d=>d===801),branch=sample(snu,x,z,d=>d===641);
  assert.ok(kerb && Math.abs(kerb.u*5-4.48)<.015 && kerb.j>1.3);
  if (branch && Math.abs(branch.u*5)<3.48)
    assert.ok(kerb.fork>=1.25,'kerb crosses the outgoing carriageway');
  if (k>=161) assert.ok(kerb.fork<1.25,'kerb must resume outside the branch');
}
for(const u of [-4.48,-1.5,1.5]) {
  const x=-2228.5+(vx*8-vz*u)/length,z=9505.3+(vz*8+vx*u)/length;
  const keep=sample(snu,x,z,d=>d===801);
  assert.ok(keep.fork<1.25 && keep.j>5.95,'do not open the opposite kerb or through lanes');
}

// A skewed measured stop line on the outgoing arm. Before the fix
// its synthetic divider continued another 1.5 m beyond the stop bar.
assert.ok(sample(snu,-2219.82,9492.58,d=>d===3),'retain the measured stop');
assert.ok(sample(snu,-2220.05,9492.91,d=>d===641).clearance<-.5);
for(const [x,z] of [[-2219.60,9492.25],[-2219.26,9491.75],[-2218.81,9491.09]]) {
  const p=sample(snu,x,z,d=>d===641);
  assert.ok(Math.abs(p.u)<.01 && p.j>5.95 && p.clearance>=0,'divider beyond the stop bar');
}

// The default mobile camera at 37.481169, 126.952919 looks past two
// adjacent measured crossings. A generated stop bar and arrow used to
// fill the gaps in both. Keep the independent pedestrian pad and the
// non-overlapping bar to the west. Check the interpolated shader gate.
for(const [x,z,v] of [[-2212.505,9472.102,10.5],[-2207.764,9474.276,5.3],[-2247.368,9460.896,8.5]]) {
  const layers=[];
  sample(snu,x,z,d=>d===2,layers);
  const bar=layers.find(p=>p.v<3.6), tail=layers.find(p=>p.v>5);
  assert.ok(bar && tail && phase(bar.u,bar.hw)>.3 && Math.abs(bar.y-tail.y)<.02,'same-level zebra gap');
  assert.ok(Math.abs(tail.v-v)<.01 && tail.ink<.5,'generated stop or arrow in a measured gap');
}
for(const [x,z] of [[-2205.691,9478.771],[-2242.151,9466.63]])
  assert.ok(Math.abs(sample(snu,x,z,d=>d===2).v-1.8)<.01,'keep the separate zebra');
for(const [x,z] of [[-2244.436,9462.24],[-2201.302,9442.13]])
  assert.ok(sample(snu,x,z,d=>d===2).ink>=.5,'keep the clear stop bar and unrelated approach');
console.log('[PASS] Actual Jongno white and blue stripes and Seoul Natl Univ station double yellow');

// Sadang. The B3 survey has two adjacent crossings at each outer
// approach and none inside the junction. Sample near triangles on both
// sides of the chunk seam, even if they were built independently.
const strips=[await near(0,19),await near(0,20)];
for (const [x,z,ux,uz,w] of [
  [326.7,9954.3,-.044,.999,18.3],[326.3,9950,-.043,.999,18.2],
  [324.1,10002.3,.055,-.998,17.2],[324.7,10006.7,.054,-.999,16.5]
]) {
  let ink=0;
  for (let i=-84;i<=84;i++) {
    const t=i*.1,layers=[];
    for (const road of strips) sample(road,x+t*uz,z-t*ux,d=>d===2,layers);
    const a=layers[0];
    assert.ok(a && Math.abs(a.hw-w)<.01 && Math.abs(a.v-1.8)<.02,'measured zebra missing at '+[x,z,t]);
    const d=phase(a.u,a.hw);
    for (const b of layers) {
      assert.ok(Math.abs(d-phase(b.u,b.hw))<.001,'another active pad under the measured stripe');
    }
    ink+=d<.24;
  }
  assert.ok(ink>=70 && ink<=92,'keep the white stripes and clear gaps at '+z);
}
for (const [x,z,r] of [[312.74,9978.875,.02766],[332.68,9981.02,.06289]]) {
  for (let i=-84;i<=84;i++) for (const road of strips)
    assert.equal(sample(road,x+i*.1*Math.cos(r),z+i*.1*Math.sin(r),d=>d===2),
      undefined,'spurious crossing inside Sadang '+[x,z,i]);
}
console.log('[PASS] Sadang measured crossings and clear junction under the flyover');

// Recreate the two original short links to keep the mirrored phase
// regression. Directions, lengths and widths are from the previous bake.
const original=decodeChunk(ab('chunks/c_0_19.bin'));
for (const [x,z,u,v,w] of [[313.1,9965.9,312.4,9991.2,19],[331.9,9993.4,333.5,9968,19.4]]) {
  const links=original.roads.filter(r=>r.c===1 && r.flags===6 && Math.hypot(r.pts[0]-x,r.pts[1]-z)<.05);
  assert.equal(links.length,1);
  Object.assign(links[0],{pts:[x,z,u,v],w});
}
const sadang=await near(0,19,encodeChunk(0,19,original.buildings,original.roads));
sadang.idx=sadang.idx.filter(i=>sadang.detail[i]===2);
assert.equal(sadang.idx.length%3,0);
for(const [x,z,w,r] of [[312.74,9978.875,9.5,.02766],[332.68,9981.02,9.7,.06289]]) {
  let ink=0;
  for(let i=1;i<=84;i++) {
    const layers=[], t=i*.1;
    const a=sample(sadang,x+t*Math.cos(r),z+t*Math.sin(r),d=>d===2,layers);
    assert.ok(a && Math.abs(a.hw-w)<.01 && a.v>.05 && a.v<3.55);
    const d=phase(a.u,a.hw);
    ink+=d<.24;
    for(const b of layers) if (Math.abs(a.y-b.y)<.002) {
      assert.ok(Math.abs(d-phase(b.u,b.hw))<.001,'opposite approaches disagree');
      assert.equal(d<.24,phase(b.u,b.hw)<.24,'white stripe fills a gap');
    }
  }
  assert.ok(ink>=35 && ink<=46,'retain the gaps between full stripes');
}
console.log('[PASS] Sadang opposing approaches share the same zebra phase');
