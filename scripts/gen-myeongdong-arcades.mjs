// Seoul Myeongdong 8-gil. Match the actual near parcels and their ground
// heights. This is cladding only. The shop shader, opening hours, signs,
// collision, navigation, ground and far silhouette stay in charge.
// See docs/ASSETS.md for the photographic references and estimates.
// Run from the repository root with node scripts/gen-myeongdong-arcades.mjs --write
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';
import { Color } from 'three';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';
import { displayAtlas, tiles } from './myeongdong-displays.mjs';

const { min, max, abs, round, hypot, sin, cos } = Math;
const data = key => 'public/data/'+key+'.json';
const read = f => fs.readFileSync(f);
const parse = f => JSON.parse(read(f));
const origin = parse('public/chunks/manifest.json').origin;
const terrain = decodeTerrainTile(read('public/chunks/height_0_0.bin'));
const at = (x,z) => sampleTri(terrain.heights,terrain.n,terrain.n,terrain.x0,terrain.z0,terrain.cell,x,z,terrain.cover);
const X=600, Z=455, Y=at(X,Z), id='myeongdong-arcades';
const meta = {
  id, name:'명동8길 상가 외벽', gu:'중구', inline:true,
  lat:origin.lat-Z/origin.kz, lon:origin.lon+X/origin.kx,
  h:17.4, r:134, near:352, pre:180, ev:380, far:false,
  approxDims:true, approxFacade:true, emissiveNight:1.56,
  glb:'models/heroes/'+id+'.glb', coll:[],
};
const blocks = [0,1].map(z=>decodeChunk(read('public/chunks/c_1_'+z+'.bin')).buildings);
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.getRoot().setDefaultScene(scene);
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true);
const tex=doc.createTexture('Display bays').setMimeType('image/jpeg').setImage(await displayAtlas());
function batch(name,rough,metal,em) {
  const mat=doc.createMaterial(name).setRoughnessFactor(rough).setMetallicFactor(metal);
  if(em) {
    mat.setBaseColorTexture(tex).setEmissiveTexture(tex).setEmissiveFactor(em);
  }
  return {name,mat,pos:[],norm:[],col:[],uv:[],idx:[],lookup:new Map()};
}
const skin=batch('Anodized trim',.53,.32);
// The shop light reflected in dark metal is very faint at night.
// The landmark controller turns off that contribution in daylight.
skin.mat.setEmissiveFactor([.0065,.0054,.0046]).setExtras({receiveShadow:true});
// Metal, planting and etched panels cast shadows. Thin luminous windows
// stay out of the shadow pass since the opaque base wall is 6 cm behind.
const display=batch('Shop glass',.31,.03,[.92,.92,.87]);
const ivy=batch('Planted and etched screens',.86,0,[.18,.23,.15]);
ivy.mat.setExtras({receiveShadow:true});
const colours={
  ebony:[0x232523,0xc6a26a,0x13171b],
  slate:[0x393f48,0xa1b0c7,0x1d252f],
  cream:[0xe3d9c6,0xc3985c,0x766550],
  blush:[0xd0aca3,0xf0d7b8,0x714c3b],
  bronze:[0x85644b,0xe6b879,0x39291f],
  pine:[0x25473a,0xe6c381,0x151f1b],
  ink:[0x172e41,0x96b7cc,0x0c1a2b],
};
// Use different profiles for adjacent shops. No new shop identity is assigned.
// Add ground glass only to shopless walls at two of the junctions.
// z tile, building index, edge, matching footprint (decimetres), finish,
// detail variant and room choices. The optional last value reserves level 2 signs.
const edges = [
  [1,70,1,[6040,5836,5986,5848],'slate','return','coffee'],
  [1,70,9,[6075,5843,6044,5848],'slate','return','beauty'],
  [1,70,7,[6123,5835,6077,5847],'ebony','reveal','shoes'],
  [1,70,6,[6075,5564,6123,5835],'pine','garden','coffee'],
  [1,70,5,[5929,5593,6075,5564],'pine','corner','beauty cosmetics'],
  [1,66,1,[5996,5472,5927,5486],'cream','arc','cosmetics'],
  [1,66,0,[5978,5368,5996,5472],'blush','box','beauty cosmetics',1],
  [1,66,4,[5968,5308,5978,5368],'slate','reveal','bags',1],
  [1,503,2,[6025,5081,6042,5160],'ebony','box','fashion bags'],
  [1,503,1,[5973,5055,6025,5081],'ebony','box','shoes'],
  [1,139,1,[6177,5108,6168,5064],'pine','reveal','beauty',1],
  [1,140,3,[6188,5167,6182,5124],'cream','arc','cosmetics',1],
  [1,142,4,[6200,5225,6189,5169],'bronze','slats','',1],
  [0,351,2,[5996,4909,5950,4919],'slate','reveal','shoes'],
  [0,351,1,[5981,4812,5996,4909],'ink','box','shoes fashion'],
  [0,200,0,[6171,4932,6136,4907],'bronze','slats',''],
  [0,200,1,[6136,4907,6108,4714],'ebony','reveal','fashion shoes cosmetics'],
  [0,203,0,[6100,4684,6092,4633],'cream','arc','beauty'],
  [0,255,3,[5932,4408,5803,4428],'slate','return','beauty coffee bags'],
  [0,255,2,[5920,4331,5932,4408],'ink','reveal','shoes fashion'],
  [0,251,7,[5918,4255,5929,4318],'cream','arc','cosmetics'],
  [0,251,6,[5879,4232,5918,4255],'cream','reveal','beauty'],
  [0,195,3,[6082,4512,6035,4221],'ebony','mall','coffee bags fashion shoes coffee'],
  [0,195,4,[6035,4221,6177,4193],'ebony','mall','beauty fashion'],
  [0,244,3,[5894,4131,5866,4170],'bronze','box','bags',1],
  [0,244,4,[5866,4170,5807,4178],'bronze','reveal','coffee'],
  [0,214,0,[6032,4134,5996,4111],'slate','slats',''],
  [0,214,2,[5995,4106,5990,4063],'slate','box','fashion'],
  [0,243,2,[5865,3973,5888,4100],'cream','low',''],
  [0,207,2,[5972,3992,5958,3928],'ink','low',''],
  [0,208,6,[5958,3928,5937,3809],'ebony','box','fashion bags'],
  [0,209,2,[5937,3809,5925,3740],'bronze','reveal','coffee'],
  [0,224,3,[5882,3573,5867,3484],'ink','box','fashion shoes'],
  [0,240,3,[5789,3543,5802,3608],'ebony','slats',''],
  [0,231,2,[5753,3341,5762,3394],'ebony','reveal','cosmetics'],
  [0,225,3,[5864,3476,5841,3350],'cream','box','shoes bags'],
];

const C = new Color();
const scale=240;

const minus=(a,b)=>a.map((v,i)=>v-b[i]);
function normal(a,b,c) {
  const [x,y,z]=minus(b,a),[u,v,w]=minus(c,a);
  const n=[y*w-z*v,z*u-x*w,x*v-y*u];
  return n.map(t=>t/hypot(...n));
}
function vertex(batch,pos,n,col,uv){
  const P=pos.map(v=>round(v*scale)), N=n.map(v=>round(v*127));
  const c=C.setHex(col).toArray().map(v=>round(255*v));
  const t=uv?.map(v=>round(65535*v/512))||[];
  const key=[...P,...N,...c,...t].join(',');
  let i=batch.lookup.get(key);
  if(i===undefined){
    i=batch.pos.length/3;batch.lookup.set(key,i);
    batch.pos.push(...P);batch.norm.push(...N);batch.col.push(...c);batch.uv.push(...t);
  }
  return i;
}

function decorate([chunk,index,edge,match,finish,type,program,reserved]) {
  const {pts,k,h}=blocks[chunk][index];
  assert.equal(k,3);
  const a=edge*2,b=(a+2)%pts.length;
  const [x,z,ex,ez]=[pts[a],pts[a+1],pts[b],pts[b+1]];
  assert.deepEqual([x,z,ex,ez].map(v=>round(v*10)),match);
  const W=hypot(x-ex,z-ez), ux=(x-ex)/W, uz=(z-ez)/W;
  const nx=-uz,nz=ux;
  const y0=at((x+ex)*.5,(z+ez)*.5);
  const loc=([u,v,d])=>[ex+ux*u+nx*d-X,y0+v-Y,ez+uz*u+nz*d-Z];
  const [main,edgeTone,dark]=colours[finish];
  const rooms=program?program.split(' '):[];
  const cold=finish==='ink'||finish==='slate';
  const bulb=cold?'cool':'spot',line=cold?'ivory':'amber';
  function face(p,color,material=skin,uv=null) {
    const points=p.map(loc);
    const n=normal(...points);
    const idx=points.map((v,i)=>vertex(material,v,n,Array.isArray(color)?color[i]:color,uv?.[i]));
    material.idx.push(idx[0],idx[1],idx[2]);
    if(p.length===4)material.idx.push(idx[2],idx[3],idx[0]);
  }
  const uv=(tile,u,v)=>{
    const [l,t,w,h]=tiles[tile];return [l+3+u*(w-6),t+3+v*(h-6)];
  };
  function panel(l,r,bot,top,d,c,tile=null,tex=[0,0,1,1]) {
    const [a,b,f,g]=tex;
    face([[l,bot,d],[r,bot,d],[r,top,d],[l,top,d]],c,tile?display:skin,
      tile&&[[a,g],[f,g],[f,b],[a,b]].map(t=>uv(tile,...t)));
  }
  // Shallow aluminium returns. Use the actual face winding for every
  // side. A closed back would be hidden behind the original wall.
  function cornice(l,r,y,height,d,c,shade=dark) {
    panel(l,r,y,y+height,d,c);
    face([[l,y,0],[r,y,0],[r,y,d],[l,y,d]],shade);
    face([[l,y+height,d],[r,y+height,d],[r,y+height,0],[l,y+height,0]],main);
    face([[l,y,0],[l,y,d],[l,y+height,d],[l,y+height,0]],shade);
    face([[r,y,d],[r,y,0],[r,y+height,0],[r,y+height,d]],shade);
  }
  function post(l,r,y,top,d,c) {
    panel(l,r,y,top,d,c);
    face([[l,y,0],[l,y,d],[l,top,d],[l,top,0]],dark);
    face([[r,y,d],[r,y,0],[r,top,0],[r,top,d]],dark);
  }
  const grade=(u,d)=>at(ex+ux*u+nx*d,ez+uz*u+nz*d)-y0;
  function canopy(l,r,y,d) {
    // On uphill corners the existing flat sign band leaves too little
    // clearance. End the canopy earlier, keeping lamps above head height.
    const clear=u=>max(...[0,d*.5,d+.02].map(t=>grade(u,t)))<y-2.66;
    while(l<r&&!clear(l))l+=.20;
    while(r>l&&!clear(r))r-=.20;
    assert.ok(r-l>2);
    for(let u=l;u<=r;u+=.25)assert.ok(clear(u));
    const w=r-l, lights=max(2,round(w/(type==='mall'?1.19:1.46)));
    cornice(l,r,y,.17,d,main);
    panel(l,r,y+.012,y+.039,d+.012,edgeTone);
    if(type==='box'||type==='mall'||type==='arc'||type==='return'){
      panel(l+.05,r-.05,y+.056,y+.079,d+.015,0xffffff,line,[.12,.4,.89,.6]);
    }
    for(let j=0;j<lights;j++) {
      const x=l+(j+.5)*w/lights, a=min(.43,.4*w/lights);
      face([[x-a,y-.016,.035],[x+a,y-.016,.035],[x+a,y-.016,d-.03],[x-a,y-.016,d-.03]],
        0xffffff,display,[[0,0],[1,0],[1,1],[0,1]].map(t=>uv(bulb,...t)));
    }
  }
  function room(l,r,y,top,tile,j) {
    const w=r-l, h=top-y;
    // Crop toward the merchandise in narrow bays or below level-two signs.
    const a=w/h/(170/136),u=max(0,(1-1.12*a)*.5),v=max(0,1-1.16/a);
    panel(l,r,y,top,.058,0xffffff,tile,[j%2?1-u:u,v*.66,j%2?u:1-u,1-v*.34]);
    const count=max(2,round(w/1.75));
    for(let p=1;p<count;p++) {
      const x=l+w*p/count;
      panel(x-.025,x+.025,y,top,.088,dark);
      panel(x-.026,x-.012,y,top,.092,edgeTone);
    }
    if(type==='return'&&index===255&&y<1){
      const c=(l+r)/2;
      panel(l,r,y+.025,y+.08,.103,dark);
      panel(l,r,y+2.12,y+2.17,.101,dark);
      for(const d of [-1,1]){
        const x=c+d*.95;
        post(x-.028,x+.028,y,y+2.12,.102,main);
        const handle=c+d*.112;
        panel(handle-.028,handle+.028,y+.72,y+1.34,.124,dark);
        panel(handle-.013,handle+.018,y+.73,y+1.36,.138,edgeTone);
      }
    } else panel(l,r,y+.13*h,y+.13*h+.038,.085,dark);
    if(type==='box'||type==='mall'||type==='return'){
      panel(l,r,top-.22*h,top-.22*h+.034,.08,dark);
    }
    if(type==='arc') {
      const arch=(u,d)=>[l+u*w,top-h*(.40-.38*Math.sqrt(max(0,1-(2*u-1)**2))),d];
      for(let j=0;j<16;j++){
        const a=arch(j/16,.106),b=arch((j+1)/16,.106);
        face([a,b,[b[0],top,.106],[a[0],top,.106]],main);
        face([[a[0],a[1]-.072,.11],[b[0],b[1]-.072,.11],b,a],edgeTone);
      }
    }
  }
  function bays(l,r,bot,top,tiles,cuts=null) {
    const frame=type==='mall'?.36:type==='arc'?.29:.18;
    const w=(r-l)/tiles.length;
    panel(l,r,bot,top,.042,dark);
    for(let i=0;i<tiles.length;i++) {
      const a=cuts?cuts[i]:l+w*i,b=cuts?cuts[i+1]:a+w;
      room(a+frame,b-frame,bot+.06,top-.075,tiles[i],i);
      if(i)post(a-frame+.03,a+frame-.03,bot,top,.116,main);
    }
    for(const x of [l,r-frame]) post(x,x+frame,bot,top,.115,main);
    panel(l,r,bot,bot+.057,.13,edgeTone);
  }
  const low=.09,high=W-.09,tall=type==='return'&&index===70;
  // M-PLAZA facing Myeongdong 8-gil. Folded diagonal screens, dark
  // reveals and a lit edge turn the glazed entry into a taller cut-out.
  function mallScreen() {
    const y=8.56,top=16.20,split=12.34;
    const w=(high-low)/5;
    const metal=0x6e7073;
    panel(low,high,y,top,.042,0x14191f);
    for(let i=0;i<5;i++){
      const u=low+i*w,l=u+.27,r=u+w-.27,port=i===1||i===3;
      post(u+.07,u+.19,y,top,.248,metal);
      panel(u+.073,u+.111,y,top,.26,0xd1d2cc);
      for(const [lo,hi] of [[y,split-.08],[split+.08,top-.06]]){
        if(port&&lo===y){
          panel(l,r,lo,hi,.132,0x747476);
          panel(l+.44,r-.44,lo+.06,hi-.55,.14,0x495260);
          panel(l+.44,r-.44,hi-.55,hi-.27,.14,0x171b1f);
          post(l+.18,l+.29,4.39,hi,.165,0x393d40);
          post(r-.29,r-.18,4.39,hi,.165,0x393d40);
          for(const x of [l+.20,r-.24])panel(x,x+.042,4.42,hi-.06,.182,0xffffff,'amber',[.45,.41,.55,.59]);
          panel(l+.20,r-.20,hi-.12,hi-.074,.185,0xffffff,'amber',[.1,.44,.9,.6]);
          continue;
        }
        face([[l,lo,.094],[r,lo,.094],[r,hi,.094],[l,hi,.094]],0xffffff,ivy,
          [[0,1],[1,1],[1,0],[0,0]].map(t=>uv('etched',...t)));
        for(const x of [l,(l+r)*.5,r-.041])panel(x,x+.041,lo,hi,.152,dark);
        panel(l,r,(lo+hi)*.5-.024,(lo+hi)*.5+.024,.155,dark);
      }
    }
    cornice(low,high,top,.23,.31,0x1e2528);
    panel(low+.07,high-.07,top+.008,top+.045,.324,metal);
  }
  // Ground displays only where the worker has no shop room. Keep its
  // active doors, shutter, glazed lettering and all named fasciae clear.
  if(type==='return'){
    if(index===255){
      // The three ground signs share one address. The renderer spreads
      // their centres to 2.64, 6.09 and 9.74 m along the mapped wall.
      const cuts=[1.10,4.17,8.01,11.48];
      bays(cuts[0],cuts[3],.12,2.945,rooms,cuts);
      for(const [a,b] of [[low,cuts[0]],[cuts[3],high]]){
        post(a,b,-.29,2.95,.084,dark);
        for(let x=a+.07;x<b-.06;x+=.112){
          panel(x,x+.055,-.27,2.94,.113,main);
          panel(x,x+.013,-.26,2.94,.122,edgeTone);
        }
      }
    } else {
      // There is no sign band above these two south-facing windows.
      // Continue the glass to the high lintel at the corner.
      bays(low,high,.12,4.12,[edge===1?'fashion':'bags']);
      panel(low,high,3.124,3.176,.126,edgeTone);
    }
    panel(low,high,-.31,.17,.09,dark);
    if(!tall)panel(low,high,3.1,4.18,.045,main);
  } else if(![231,240,243,244,251,255].includes(index)){
    // Leave the narrow mapped pedestrian spurs entirely open below the
    // canopy. Elsewhere the shallow reveals extend to each local grade.
    for(const x of [low,high-.13]){
      const y=min(0,grade(x+.06,.12)-.07);
      // The turns at #503 meet a two-way footpath at this corner.
      const d=index===503&&edge===2&&x===low?.041:.117;
      post(x,x+.13,y,2.946,d,main);
      panel(x+.047,x+.079,y+.11,2.91,d+.015,edgeTone);
    }
    const n=Math.ceil((high-low)/1.5);
    for(let i=0;i<n;i++){
      const l=low+i*(high-low)/n,r=low+(i+1)*(high-low)/n;
      const bottom=min(grade(l,.055),grade(r,.055))-.08;
      if(bottom<-.095)panel(l,r,bottom,.045,.055,dark);
    }
  }
  canopy(low,high,tall?4.16:2.955,type==='mall'?.56:type==='box'?.505:.405);
  if(type==='low')return;
  // Sign band y+3.36..4.12 remains entirely clear.
  if(!tall)cornice(low,high,4.215,.133,.225,type==='mall'?edgeTone:main);
  // Projecting signs start 12 cm out from the wall. Keep the return
  // above their tips, even on the taller corner storefronts.
  const top=reserved?6.25:type==='mall'?8.36:type==='box'||index===255?8.23:7.84;
  assert.ok(top+.3<h);
  let l=low,r=high;
  if(type==='garden')r=6.17;
  if(type==='corner')l=4.42;
  if(type==='slats') {
    const bays=max(1,round((r-l)/2.35)), w=(r-l)/bays;
    for(let i=0;i<bays;i++)panel(l+i*w,l+(i+1)*w,4.36,top,.035,dark,'cove');
    const horizontal=finish==='bronze', span=horizontal?top-4.36:r-l;
    const n=round(span/.18);
    for(let k=0;k<n;k++){
      if(horizontal){
        const y=4.36+span*k/n;
        panel(l,r,y,y+.087,.092,main);
        panel(l,r,y+.079,y+.102,.112,edgeTone);
      } else {
        const x=l+span*k/n;
        panel(x,x+.08,4.36,top,.092,main);
        panel(x+.075,x+.095,4.36,top,.112,edgeTone);
      }
    }
  } else {
    const choices=type==='return'&&index===255?['fashion','shoes']:rooms;
    // The east wall by the footpath shares its first sign band. The
    // southern tenant can move upstairs when all shops have loaded.
    // Only lower the southern bay, away from the neighbouring blade.
    if(!chunk && index===351 && edge===1){
      const mid=(l+r)/2-.38;
      bays(l,mid,4.34,6.25,[choices[0]]);
      cornice(l,mid,6.25,.168,.264,main);
      l=mid;
      bays(l,r,4.34,top,[choices[1]]);
    } else bays(l,r,4.34,top,choices);
  }
  cornice(l,r,top,.168,.264,main);
  if(type==='mall'&&edge===3)mallScreen();
  if(!reserved && type!=='slats'){
    panel(l+.04,r-.04,top-.105,top-.069,.13,0xffffff,line,[.09,.32,.91,.66]);
  }
  // The two adjacent parcels are merged into #70. Only use the 2026
  // Overture Nature Republic overlap, not the unrelated southern return.
  if(type==='garden'||type==='corner'){
    const left=type==='garden'?r+.018:low, right=type==='garden'?high:l-.018;
    const w=right-left, cols=type==='garden'?4:1, rows=2, bands=cols*6, runs=rows*5;
    // The procedural air-conditioners on upper floors reach 37 cm.
    // Fit a deeper planting cassette in front of the original structure.
    // Recess only the two existing projecting sign mounts. Distances are
    // along the east wall from its south end (planChunkSigns).
    const mounts=type==='garden'?[6.276,15.666]:[];
    const columns=Array.from({length:bands+1},(_,i)=>left+i*w/bands);
    for(const x of mounts)for(const t of [-.65,-.14,.14,.65]){
      if(x+t>left+.015&&x+t<right-.015)columns.push(x+t);
    }
    columns.sort((a,b)=>a-b);
    const sample=(u,j)=>{
      const v=4.355+12.6*j/runs;
      const t=.5+.215*sin(u*2.81+v*.31)+.155*cos(1.43*v-u)+.1*sin(u+v*2.76);
      const band=v<7.5 && mounts.some(m=>abs(u-m)<.15);
      const d=band?.048+t*.036:.444+t*.11;
      return [u,v,d];
    };
    const leafUV=(u,j)=>{
      const fold=t=>abs((t%2)-1);
      return uv('leaf',fold((u-left)*cols/w),fold(j*rows/runs));
    };
    for(let i=0;i+1<columns.length;i++)for(let j=0;j<runs;j++){
      const l=columns[i],r=columns[i+1],points=[[l,j],[r,j],[r,j+1],[l,j+1]];
      const colors=points.map(([a,b])=>{
        const v=.865+.135*cos(a*.94+b*.15)*cos(b*.72);
        return round(255*v)*0x010101;
      });
      face(points.map(p=>sample(...p)), colors,ivy,points.map(t=>leafUV(...t)));
      // Dark, closed returns prevent sky slivers at oblique angles.
      if(!i)face([[l,4.355+12.6*j/runs,0],sample(l,j),sample(l,j+1),[l,4.355+12.6*(j+1)/runs,0]],dark);
      if(i===columns.length-2)face([sample(r,j),[r,4.355+12.6*j/runs,0],[r,4.355+12.6*(j+1)/runs,0],sample(r,j+1)],dark);
      if(!j)face([[l,4.355,0],[r,4.355,0],sample(r,0),sample(l,0)],dark);
    }
    cornice(left,right,16.955,.12,.565,dark);
    panel(left,right,4.348,4.373,.565,0xffffff,'amber',[.1,.44,.9,.6]);
  }
}
for(const spec of edges)decorate(spec);
for(const batch of [skin,display,ivy]) {
  const {name,mat,pos,norm,col,uv,idx}=batch;
  assert.ok(pos.length/3<65536 && pos.every(v=>abs(v)<32768));
  const acc=(type,value)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(value);
  const p=doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION',acc('VEC3',new Int16Array(pos)))
    .setAttribute('NORMAL',acc('VEC3',new Int8Array(norm)).setNormalized(true))
    .setAttribute('COLOR_0',acc('VEC3',new Uint8Array(col)).setNormalized(true))
    .setIndices(acc('SCALAR',new Uint16Array(idx)));
  if(uv.length) p.setAttribute('TEXCOORD_0',acc('VEC2',new Uint16Array(uv)).setNormalized(true));
  scene.addChild(doc.createNode(name).setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh(name).addPrimitive(p)));
}
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([KHRMeshQuantization,EXTMeshoptCompression])
  .registerDependencies({'meshopt.encoder':MeshoptEncoder});
const marked=watermarkGlbBuffer(await io.writeBinary(doc),meta.glb);
assert.ok(marked.bytes<245760 && marked.tris<8500);
const site=data('landmarks-meta'), world=data('world-static');
const source=read(site).toString(), ws=parse(world), current=JSON.parse(source).meta;
const same=current.filter(m=>m.id===id);
assert.ok(same.length<=1);
if(same.length)assert.deepEqual(same[0],meta);
const next=same.length?source:source.replace('],"ashlar":',','+JSON.stringify(meta)+'],"ashlar":');
assert.ok(JSON.parse(next).meta.some(m=>m.id===id));
if(Object.hasOwn(ws.landmarkDemY,id))assert.equal(ws.landmarkDemY[id],Y);
ws.landmarkDemY[id]=Y;
console.log(id,edges.length,'edges',marked.bytes,'B',marked.tris,'triangles',marked.matchedBits,'watermark bits');
if(process.argv.includes('--write')){
  fs.writeFileSync('public/'+meta.glb,marked.buffer);
  if(next!==source)fs.writeFileSync(site,next);
  fs.writeFileSync(world,JSON.stringify(ws,null,2)+'\n');
}
