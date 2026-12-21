// 주요 지방 KTX 역사 랜드마크 2종 (부산역 KTX 역사, 대전역 철도기관사옥).
// 부산역 KTX 역사: 부산 동구 중앙대로 206, 높이 약 28m (물결형 아치 지붕, 전면 유리 대합실 커튼월, 광장 캐노피).
// 대전역 철도기관사옥: 대전 동구 중앙로 240, 지상 28층, 높이 약 150m (쌍둥이 곡면 유리 타워, 저층부, 크라운).
// 외벽 패널 분할, 아치 곡률, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color, Vector3 } from 'three';

function triNormal(a, b, c) {
  const ab = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const ac = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const n = ab.cross(ac);
  const len = n.length();
  return len > 1e-6 ? [n.x / len, n.y / len, n.z / len] : [0, 1, 0];
}

async function exportBuckets(buckets, names, emissive, outPath, prefix, matOpts = {}) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c] of faces) {
      const k = pos.length / 3;
      const fn = n || triNormal(pts[0], pts[1], pts[2]);
      for (const q of pts) {
        pos.push(...q);
        norm.push(...fn);
        color.push(...c);
      }
      if (pts.length === 3) {
        idx.push(k, k + 1, k + 2);
      } else {
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial(names[lit])
      .setRoughnessFactor(lit ? 0.34 : (matOpts.rough ?? 0.38))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.28))
      .setDoubleSided(true);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      prim.setAttribute(k, attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const tmp = mkdtempSync(join(tmpdir(), prefix));
  try {
    const file = join(tmp, 'raw.glb');
    await new NodeIO().write(file, doc);
    execFileSync('node_modules/.bin/gltf-transform', ['meshopt', file, outPath, '--level', 'medium']);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function addBox(buckets, x0, x1, y0, y1, z0, z1, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[lit].push([[a, b, d, e], null, c]);
  q([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]); // +Z
  q([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0]); // -Z
  q([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]); // +X
  q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]); // -X
  q([x0, y1, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1]); // +Y
}

// Busan. The west arc and east bridge follow OSM way 165346389 in
// station-halls.json, rotated into the rail frame. Section heights,
// roof profile and the steps are estimated from File:Busan Station.jpg
// (English Wikipedia) and Commons Korea-Busan Station, exterior to north-07.
async function buildBusanStationKtx() {
  const buckets = [[], []];
  const quad=(a,b,c,d,hex,lit=0)=>buckets[lit].push([[a,b,c,d],null,new Color(hex).toArray()]);
  const box=(...args)=>addBox(buckets,...args);
  // Single visible face of a recessed fitting, flush with its backing.
  const west=(x,l,h,a,b,col,lit=0)=>quad([x,l,a],[x,h,a],[x,h,b],[x,l,b],col,lit);
  const top=(l,r,h,a,b,col)=>quad([l,h,a],[r,h,a],[r,h,b],[l,h,b],col);
  const front=z=>-79+.002*(z-18)**2;
  const roof=z=>28-.00062*(z-30)**2;
  const zinc='#adb8c1',steel='#617481',glass='#32637b',stone='#a7a49e';
  // The main hall is on the west bank of the tracks. The concourse and
  // east exit span the tracks with no ground-level walls in the rail bed.
  box(-22,61,11,20,-40,42,glass);
  box(-22,61,19.8,20.55,-40,42,zinc);
  quad([-22,11,-40],[61,11,-40],[61,11,42],[-22,11,42],steel);
  box(60,87,11,16.6,10,19,glass);
  box(60,87,16.6,17,9.6,19.4,zinc);
  quad([60,11,10],[87,11,10],[87,11,19],[60,11,19],steel);
  for(let i=0;i<4;i++){
    const a=-37+i*20;
    box(-21,60,20.55,21.1,a,a+4.9,'#879ba7');
    top(-20,59,21.12,a+.3,a+4.6,'#537185');
    west(61.12,12.6,13,a,a+10,'#aacddd',1);
  }
  for(const z of [-44,116]){
    const x=front(z),h=roof(z);
    quad([x,-4,z],[-21,-4,z],[-21,h,z],[x,h,z],glass);
    box(x,-21,-4,7.15,z-.15,z+.15,stone);
    for(let j=0;j<2;j++)box(-45+j*10,-38+j*10,h,h+.86,z===116?106:-43,z===116?114:-35,steel);
  }
  for(let i=0;i<32;i++){
    const a=-44+i*5,b=a+5,x=front(a),y=front(b),h=roof(a),k=roof(b);
    function strip(offset,lo,hi,col,lit=0,follow=false){
      const u=follow?h:0,v=follow?k:0;
      quad([x+offset,u+lo,a],[x+offset,u+hi,a],[y+offset,v+hi,b],[y+offset,v+lo,b],col,lit);
    }
    function deck(left,right,height,col,follow=false){
      const u=height+(follow?h:0),v=height+(follow?k:0);
      quad([x+left,u,a],[right,u,a],[right,v,b],[y+left,v,b],col);
    }
    // Tapering roof edge, ventilating clerestory, folded blue cornice.
    deck(-3.5,-20.8,0,'#adb6bc',true);
    deck(-3.5,-20.8,-.62,'#394957',true);
    strip(-3.5,-.63,0,zinc,0,true);
    strip(-3.53,-.49,-.38,'#c8dcfb',1,true);
    strip(.28,-4.55,-.61,'#244050',0,true);
    strip(-.64,-4.7,-4.02,'#154877',0,true);
    strip(-.66,-4.8,-4.7,zinc,0,true);
    quad([x,7,a],[x,h-4.38,a],[y,k-4.38,b],[y,7,b],glass);
    strip(0,-4,7,stone);
    strip(-.21,6.75,7.32,steel);
    quad([-21,-4,a],[-21,h,a],[-21,k,b],[-21,-4,b],i<17?steel:glass);
    // Paired V braces over the glass line and projecting sunshades.
    for(const sign of [-1,1]){
      const z=a+2.5+sign*1.55,p=front(z)-.3;
      quad([p,h-4.06,z-.14],[p,h-4.06,z+.14],
        [x-1.64,h-.6,a+2.65],[x-1.64,h-.6,a+2.35],zinc);
    }
    if(i%2===0){
      west(x-.24,7.1,h-4.63,a-.085,a+.085,'#95aab4');
      top(-44,-24,h+.08,a,a+.15,'#808e96');
    }
    if(i>1 && i<30){
      const end=front(a)-6.1,next=front(b)-6.1;
      quad([x,7.1,a],[end,7.1,a],[next,7.1,b],[y,7.1,b],stone);
      strip(-6.1,-4,6.93,'#797b7a');
      strip(-6.13,6.92,7.21,zinc);
      strip(-6.09,7.21,8.25,'#50717c');
      if(i===2 || i===29){
        const z=i===2?a:b,u=front(z);
        quad([u,-4,z],[u,7.1,z],[u-6.1,7.1,z],[u-6.1,-4,z],stone);
      }
      strip(-6.15,8.25,8.35,steel);
      if(i%3!==0)strip(-6.18,4.9,5.16,'#ffd293',1);
    }
  }
  // Two entrance banks, framed sliding doors, LED blades and black soffits.
  for(const z of [-5,59]){
    const x=front(z);
    box(x-6.6,x+3,10.62,11.18,z-16,z+16,'#253640');
    west(x-6.62,10.7,10.82,z-15.9,z+15.9,'#fff1d2',1);
    box(x-2.6,x+2,7.13,10.6,z-14,z+14,'#214053');
    for(let j=-3;j<=3;j++){
      const p=z+j*4;
      west(x-2.7,7.18,10.54,p-.06,p+.06,zinc);
      west(x-2.75,9.99,10.21,p-1.89,p+1.89,'#f6d697',1);
    }
  }
  // Landscaped stair flights stop on either side of the west exit axis.
  for(const z of [-20,48]){
    const x=front(z)-5.4;
    for(let j=0;j<24;j++){
      const t=x-.29*j;
      west(t-.29,6.85-.27*j,7.12-.27*j,z-5,z+5,'#8b8d89');
      top(t-.29,t,7.12-.27*j,z-5,z+5,j%2?'#b3b1a8':'#c5c3bc');
    }
    west(x-6.96,-3,.64,z-5,z+5,stone);
    for(const sign of [-1,1]){
      const p=z+sign*5.18;
      for(let j=0;j<=4;j++){
        const t=x-j*1.74,h=7.97-j*1.62;
        quad([t,h,p],[t+.09,h,p],[t+.09,h-1.16,p],[t,h-1.16,p],steel);
      }
      quad([x,7.97,p],[x,8.1,p],[x-7,1.62,p],[x-7,1.49,p],steel);
      for(let j=0;j<5;j++){
        const t=x-1.4*j,q=z+sign*7.4;
        west(t-1.4,j===4?-.5:5.88-j*1.22,7.1-j*1.22,q-1.94,q+1.94,stone);
        top(t-1.4,t,7.1-j*1.22,q-1.94,q+1.94,stone);
        const edge=q+sign*1.94;
        quad([t,0,edge],[t,7.1-j*1.22,edge],[t-1.4,7.1-j*1.22,edge],[t-1.4,0,edge],stone);
        const bush=7.48-j*1.22;
        west(t-1.38,bush-.38,bush,q-1.89,q+1.89,'#425b35');
        top(t-1.38,t-.16,bush,q-1.89,q+1.89,'#637b47');
      }
    }
  }
  box(-85.5,-79,-3,22.25,27,32,'#28323a');
  west(-85.64,3.4,21.97,27.2,31.8,'#1b232e');
  const out='public/models/heroes/busan-station-ktx.glb';
  await exportBuckets(buckets,['BusanStationKtx_panel','BusanStationKtx_glow'],
    [.56,.56,.56],out,'busan-station-ktx-',{rough:.32,metal:.21});
  const {markHeritageGlb}=await import('./lib/heritage-watermark.mjs');
  console.log('Busan station',markHeritageGlb('busan-station-ktx',out),buckets.map(b=>b.length*2));
}

// Railway headquarters. Roof 136 m, structure 150 m and 28 storeys:
// https://ko.wikipedia.org/wiki/철도기관_공동사옥
// Commons Korea_Railroad_Corporation.jpg and Q20919_Daejeon_Station_A01.jpg.
// The eastern plant core and two blade fins rise past the curved blue glazing.
async function buildDaejeonKorailTowers() {
  const buckets = [[], []];
  const face = (pts, hex, lit = 0) => buckets[lit].push([pts,null,new Color(hex).toArray()]);
  const box = (...args) => addBox(buckets,...args);
  const steel = 0xb6c6d0, slate = 0x3d586b;
  const section = [[-11,-20],[-7,-16],[-5,-10],[-4,-4],[-4,4],[-5,10],[-7,16],[-11,20],
    [6,20],[13,14],[15,0],[13,-14],[6,-20]];
  // The convex west facade faces the station square.
  for (const side of [-1,1]) {
    const cz=side*67; // OSM 470130745 and 470130746, estimated centre spacing
    const point = (i,y,extra=0) => {
      const [x,z]=section[i%section.length];
      const u=x<0 ? -19-(11+x)*.6 : x;
      return [u*(1+extra), y, cz+z*(1+extra)];
    };
    // Continuous panes. The material resolves the 28 storeys in local metres.
    for(let i=0;i<section.length;i++){
      const tone=i<7?0x407493:0x37607c;
      face([point(i,0),point(i+1,0),point(i+1,136),point(i,136)],tone);
      for(let j=4;j<28;j+=4){
        const y=j*136/28;
        face([point(i,y-.42,.004),point(i+1,y-.42,.004),point(i+1,y,.004),point(i,y,.004)],steel);
      }
    }
    for(let i=0;i<section.length;i++){
      face([point(i,136),point(i+1,136),[0,136,cz]],slate);
      face([point(i,0),point(i+1,0),point(i+1,-6),point(i,-6)],slate);
      if(i<8){
        face([point(i,135.3,.01),point(i+1,135.3,.01),point(i+1,136,.01),point(i,136,.01)],0xfff9e3,1);
      }
    }
    for(const s of [-1,1]){
      const z=cz+s*18.6;
      box(-14,-10,-5,150,z-1.05,z+1.05,slate);
      box(-14.16,-13.94,8,149.6,z-.17,z+.17,steel);
      box(-14.15,-10,149.55,150,z-1.08,z+1.08,0xebf5ff,1);
      box(6.2,10.2,-4,144,z-1.4,z+1.4,steel);
    }
    box(-7,12,136,141,cz-13,cz+13,slate);
    for(let j=-3;j<=3;j++)box(-7.5,12.5,141,141.8,cz+j*3.5-.55,cz+j*3.5+.55,steel);
    // Curved screen conceals mechanical equipment.
    for(let i=0;i<12;i++){
      const screen=(k,y)=>[-8-3*Math.sin(Math.PI*k/12),y,cz-15+k*2.5];
      const h=k=>141+5*Math.sin(Math.PI*k/12);
      face([screen(i,136),screen(i+1,136),screen(i+1,h(i+1)),screen(i,h(i))],steel);
    }
  }
  box(-17,15,-6,12,-49,49,0x466679);
  for(let j=0;j<3;j++)box(-19,16,4*j+3.4,4*j+4,-49,49,steel);
  for(let i=-6;i<=6;i++)box(-17.4,-17,0,11.5,i*7.8-.16,i*7.8+.16,steel);
  box(-22,-16,4.4,5.1,-10,10,steel);
  box(-22.1,-22,4.5,4.9,-9.8,9.8,0xf4ca88,1);
  const out='public/models/heroes/daejeon-korail-towers.glb';
  await exportBuckets(buckets,['DaejeonKorailTowers_panel','DaejeonKorailTowers_glow'],
    [.54,.47,.31],out,'daejeon-korail-towers-',{ rough:.29, metal:.26 });
  const {markHeritageGlb}=await import('./lib/heritage-watermark.mjs');
  console.log('Daejeon towers',markHeritageGlb('daejeon-korail-towers',out));
}

if (!process.argv.includes('--daejeon-only')) await buildBusanStationKtx();
if (!process.argv.includes('--busan-only')) await buildDaejeonKorailTowers();
