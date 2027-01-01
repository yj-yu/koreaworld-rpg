// 신림역 타임스트림 (옛 포도몰), 신림로 330.
// OSM way 468665993 (OpenStreetMap contributors, ODbL 1.0), 15층, 66m.
// 전경 https://blog.naver.com/kkaarraa/223133539159
// 야간 조명 https://blog.naver.com/jaeyeong_1000/223312303463
// 입구 https://blog.naver.com/dalbodeure_bydanmi/222580302263
// 게임의 기존 외곽선에 맞춰 사진 속 유리 곡면과 대각 루버를 근사한다.
// 위성 사진 (Esri World Imagery, 2026-12-23 눈으로만 대조): 남측과 남동측도 엇갈린 흰 패널 면이고,
// 옥상에는 곡면을 따라 도는 흰 초승달 모양 이중 난간벽과 살, 안쪽 황토색 바닥, 남동쪽 설비가 보인다.
// 옥상 높이, 설비 크기, 동측 창 배치는 추정. 도시 메시 옥상 가운데의 10m 상자(높이 3m)는 설비실이 감싼다.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';
const raw = readFileSync('public/chunks/c_-9_18.bin');
const { buildings } = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const lat=37.483863245, lon=126.930176549;
const o = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const ox = (lon-o.lon)*o.kx, oz = (o.lat-lat)*o.kz;
const target = buildings.find(b => Math.abs(b.h-66.1)<.1 && b.pts.every((v,i) => Math.abs(v-(i%2?oz:ox))<32));
if (!target) throw new Error('Times Stream footprint changed');
const p = target.pts, doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
const silver='#dfdcd2', mullion='#34434d';
let along=0;
const buckets = [[], []];
for (let i=0; i<p.length; i+=2) {
  const j = (i+2)%p.length, x = p[i]-ox, z = p[i+1]-oz;
  const dx = p[j]-p[i], dz = p[j+1]-p[i+1], w = Math.hypot(dx,dz);
  if (w<1) continue;
  const u=dx/w, v=dz/w;
  const rect = (l,r,b,t,d,hex,lit=0,rise=0) => {
    const pt = (a,y) => [x+u*a+v*d,y,z+v*a-u*d];
    buckets[lit].push([[pt(l,b),pt(l,t),pt(r,t+rise),pt(r,b+rise)], [v,0,-u], new Color(hex).toArray()]);
  };
  // 앞면만 두면 가까이서 종이처럼 보인다. 옆면과 위아래 면이 있는 돌출재.
  const quad = (pts,n,hex,lit=0) => buckets[lit].push([pts,n,new Color(hex).toArray()]);
  const at = (a,y,d) => [x+u*a+v*d,y,z+v*a-u*d];
  const fin = (l,r,b,t,d,hex,side=hex) => {
    rect(l,r,b,t,d,hex);
    quad([at(l,b,.1),at(l,t,.1),at(l,t,d),at(l,b,d)],[-u,0,-v],side);
    quad([at(r,b,d),at(r,t,d),at(r,t,.1),at(r,b,.1)],[u,0,v],side);
  };
  // 이웃 면과 만나는 모서리를 이등분선에서 자른다 (볼록하면 늘이고 오목하면 줄인다).
  const bevel = (from,to) => {
    const e=p[from+2]===undefined?0:from+2, g=(to+2)%p.length;
    const a=[p[e]-p[from],p[e+1]-p[from+1]], b=[p[g]-p[to],p[g+1]-p[to+1]];
    if(Math.hypot(...a)<1||Math.hypot(...b)<1) return 0;
    return Math.max(-1,Math.min(1,Math.tan(Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1])/2)));
  };
  const b0=bevel((i+p.length-2)%p.length,i), b1=bevel(i,j);
  const ledge = (l,r,b,t,d,hex,under='#5d6266',lid=false) => {
    const L=-b0*d, R=w+b1*d, m=-b0*.1, q=w+b1*.1;
    rect(L,R,b,t,d,hex);
    if (under) quad([at(m,b,.1),at(L,b,d),at(R,b,d),at(q,b,.1)],[0,-1,0],under);
    if (lid) quad([at(L,t,d),at(m,t,.1),at(q,t,.1),at(R,t,d)],[0,1,0],hex);
  };
  const base=4.65, stride=4.43, top=base+13*stride;

  // 동측 이웃 건물 쪽. 금속 패널 줄눈, 층마다 띠창과 설비 그릴.
  if (i<10) {
    rect(-.04,w+.04,base,62.3,.12,'#a6a39d');
    const cols=Math.max(1,Math.round(w/2.6)), step=w/cols;
    for(let f=0;f<13;f++) {
      const y=base+f*stride;
      if (w>6) {
        for(let a=0;a<cols;a+=4) rect(a*step+.1,Math.min(cols,a+4)*step-.1,y+1.2,y+3.3,.15,['#3c525e','#46606c','#354954'][(a+f*3)%3]);
        const a=(f*3+i)%cols;
        rect(a*step+.3,(a+1)*step-.3,y+1.5,y+3.1,.17,'#6a6e70');
      }
      ledge(0,w,y+stride-.2,y+stride,.24,'#bab7af');
    }
    for(let a=0;w>6 && a<=cols;a++) {
      const m=Math.min(w-.35,Math.max(.35,a*step));
      rect(m-.35,m+.35,base,62.3,.19,'#a6a39d');
      rect(m-.03,m+.03,base,62.3,.21,'#85837e');
    }
    continue;
  }

  const curve=i>=32 && i<=42, edge=i===32 || i===34;
  const n=Math.max(1,Math.round(w/(curve?1.22:2.5))), pitch=w/n;
  // 층과 칸마다 비치는 하늘이 조금씩 다른 유리.
  const tones=curve ? ['#5d7b89','#6a8996','#547180','#62818f'] : ['#3f6671','#4a7480','#38596a','#456d7c'];
  for(let f=0;f<13;f++) {
    const y=base+f*stride, step=curve?1:Math.max(1,Math.ceil(n/3));
    for(let a=0;a<n;a+=curve?n:step) {
      const r=curve?n:Math.min(n,a+step);
      rect(a*pitch-(a?0:.05),r*pitch+(r===n?.05:0),y,y+stride,.12,tones[(i*3+f*5+a)%4]);
    }
    if(!curve) rect(-.03,w+.03,y+stride-.95,y+stride-.2,.135,'#2e4854'); // 천장 속 어두운 띠
  }
  for(let a=0;a<n;a++) {
    const l=a*pitch;
    if (curve && a%3===0) fin(l,l+.07,base,top,.24,mullion,'#54646e');
    else rect(l,l+.067,base,top,.16,mullion);
  }
  for(let f=0;f<13;f++) {
    const y=base+f*stride;
    if (curve) {
      ledge(-.04,w+.04,y,y+.16,.25,mullion,null);
    } else {
      ledge(-.04,w+.04,y,y+.36,.34,silver);
      for(let a=0;a<n;a++) {
        const l=a*pitch, shift=(f*2+a)%5;
        if(f===0) { // 2층 간판이 붙는 층은 판을 유리와 거의 같은 면에 둔다.
          if(shift<2) rect(l+.05,l+pitch*(shift?.62:.98),y+.36,y+stride,.125,silver);
          continue;
        }
        // 층마다 자리가 바뀌는 흰 패널과 그 옆 좁은 환기창.
        if(shift===0) {
          const r=Math.min(w-.02,l+pitch*1.62);
          fin(l+.05,r,y+.36,y+stride,.32,(a+f)%2?'#d5d2c8':silver,'#a9a79f');
          if(l+pitch<r-.2) rect(l+pitch-.02,l+pitch+.03,y+.36,y+stride,.335,'#8f8d86');
        }
        if(shift===1 && a===0) fin(.02,pitch*.62,y+.36,y+stride,.32,silver,'#a9a79f');
        else if(shift===3) rect(l+pitch*.6,l+pitch-.04,y+.4,y+stride,.18,'#254857');
      }
    }
    if(curve && f<12) {
      // 누적 호 길이로 이웃 패널의 대각선을 이어 준다.
      const phase=-along/6.05;
      const y0=y+stride*(phase-Math.floor(phase));
      const rise=-stride*w/6.05;
      for(const slat of [0,2,3]) {
        const y1=y0+slat*.37;
        if(y1+rise<base || y1+.18>top) continue;
        rect(-.06,w+.06,y1,y1+.15,.36,slat===3?'#e8edf3':'#405263',+(slat===3),rise);
      }
    }
  }
  ledge(-.05,w+.05,top-.12,top+.1,.42,silver,'#5d6266',true);
  // 상가 위 차양과 간판 띠. 1층 가게 앞면과 간판은 게임이 그리므로 4.6m 위로만 둔다.
  ledge(-.05,w+.05,base,base+.34,1.05,'#4a545b','#8d8f8c',true);
  const out=1.07;
  rect(-b0*out,w+b1*out,base+.06,base+.13,out,'#f3d8ad',1);
  if(curve) along+=w;
  if(edge||i===42) fin(.02,.34,base,top,.42,silver,'#a9a79f');
}

// 옥상. 남향 앞면이 아니라 하늘에서 확인한 배치.
const roof=target.h;
const face=(pts,n,hex)=>{
  const [a,b,c]=pts, e=[0,1,2].map(k=>b[k]-a[k]), g=[0,1,2].map(k=>c[k]-a[k]);
  const s=n[0]*(e[1]*g[2]-e[2]*g[1])+n[1]*(e[2]*g[0]-e[0]*g[2])+n[2]*(e[0]*g[1]-e[1]*g[0]);
  const len=Math.hypot(...n), q=pts.length===3?[...pts,pts[2]]:pts;
  buckets[0].push([s<0?[...q].reverse():q,n.map(t=>t/len),new Color(hex).toArray()]);
};
const block=(cx,cz,w,d,y,h,hex,lid,turn=0)=>{
  const c=Math.cos(turn), s=Math.sin(turn), p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>
    [cx+a*w/2*c-b*d/2*s, cz+a*w/2*s+b*d/2*c]);
  for(let k=0;k<4;k++) {
    const [a,b]=p[k], [e,f]=p[(k+1)%4];
    face([[a,y,b],[e,y,f],[e,h,f],[a,h,b]],[(a+e)/2-cx,0,(b+f)/2-cz],hex);
  }
  face(p.map(([a,b])=>[a,h,b]),[0,1,0],lid);
};
// 외곽 난간벽.
const ring=[];
for(let i=0;i<p.length;i+=2) {
  const q=[p[i]-ox,p[i+1]-oz], last=ring.at(-1);
  if(!last||Math.hypot(q[0]-last[0],q[1]-last[1])>1) ring.push(q);
}
const inner=ring.map(([x,z],i)=>{
  const [a,b]=ring.at(i-1), [c,d]=ring[(i+1)%ring.length];
  const m=Math.hypot(x-a,z-b), n=Math.hypot(c-x,d-z), n1=[-(z-b)/m,(x-a)/m], n2=[-(d-z)/n,(c-x)/n];
  const k=.4/Math.max(.35,1+n1[0]*n2[0]+n1[1]*n2[1]);
  return [x+(n1[0]+n2[0])*k,z+(n1[1]+n2[1])*k];
});
ring.forEach(([a,b],i)=>{
  const j=(i+1)%ring.length, [c,d]=ring[j], [e,f]=inner[i], [g,h]=inner[j], n=[d-b,0,a-c], t=roof+1.15;
  face([[a,roof,b],[c,roof,d],[c,t,d],[a,t,b]],n,'#c9c6bc');
  face([[e,roof,f],[g,roof,h],[g,t,h],[e,t,f]],[-n[0],0,-n[2]],'#b3b0a7');
  face([[a,t,b],[c,t,d],[g,t,h],[e,t,f]],[0,1,0],silver);
});
// 초승달 난간벽. 바깥 벽과 안 벽 사이를 살이 잇는다.
const CX=3.2, CZ=-2.6, R=17.2, start=1.62, stop=6.15, segs=22;
const spot=(k,r)=>{const a=start+(stop-start)*k/segs;return [CX+r*Math.cos(a),CZ+r*Math.sin(a)];};
const width=k=>.5+1.55*Math.sin(Math.PI*k/segs); // 양 끝이 가늘다
for(let k=0;k<segs;k++) {
  const [a,b]=spot(k,R), [c,d]=spot(k+1,R), [e,f]=spot(k,R-width(k)), [g,h]=spot(k+1,R-width(k+1));
  const n=[(a+c)/2-CX,0,(b+d)/2-CZ], back=[-n[0],0,-n[2]], t=roof+4.4;
  face([[a,roof,b],[c,roof,d],[c,t,d],[a,t,b]],n,k%2?'#dedbd2':'#d8d5cb');
  face([[e,roof,f],[g,roof,h],[g,t,h],[e,t,f]],back,'#cbc7bb');
  face([[a,t,b],[c,t,d],[g,t,h],[e,t,f]],[0,1,0],k%2?'#e4e1d8':'#c4c0b5');
  // 난간벽 위로 올라온 얇은 테.
  face([[a,t,b],[c,t,d],[c,t+.5,d],[a,t+.5,b]],n,'#eceae2');
  face([[a,t,b],[c,t,d],[c,t+.5,d],[a,t+.5,b]],back,'#c9c6bc');
}
for(const k of [0,segs]) {
  const [a,b]=spot(k,R), [c,d]=spot(k,R-width(k)), q=spot(k?segs-1:1,R);
  face([[a,roof,b],[c,roof,d],[c,roof+4.4,d],[a,roof+4.4,b]],[a-q[0],0,b-q[1]],silver);
}
// 안쪽 바닥은 황토색 포장.
for(let k=0;k<segs;k++) {
  const [a,b]=spot(k,R-width(k)), [c,d]=spot(k+1,R-width(k+1));
  face([[a,roof+.12,b],[c,roof+.12,d],[CX,roof+.12,CZ]],[0,1,0],'#a89a80');
}
// 설비실과 승강기탑, 남동쪽 냉각탑, 배관.
block(0,0,10.7,10.7,roof,roof+3.7,'#b9b6ad','#a5a198');
block(1.6,1.2,5.2,6.4,roof+3.7,roof+6.2,'#c8c5bb','#aeaaa0');
for(const [cx,cz,w,d] of [[0,5.36,8.4,.1],[5.36,0,.1,8.4],[-5.36,0,.1,8.4],[0,-5.36,8.4,.1]]) {
  block(cx,cz,w,d,roof+.9,roof+3,'#5d6264','#5d6264');
}
for(let k=0;k<5;k++) {
  const cx=16.6-k*1.35, cz=2.6+k*3.75, h=roof+2.7+.3*(k%2);
  block(cx,cz,4.1,3.1,roof+.25,h,'#8c9192','#c7c8c4',.35);
  for(const s of [-1,1]) {
    const x0=cx+s*1*Math.cos(.35), z0=cz+s*1*Math.sin(.35);
    const o8=Array.from({length:8},(_,m)=>[x0+.78*Math.cos(m*Math.PI/4),z0+.78*Math.sin(m*Math.PI/4)]);
    o8.forEach(([a,b],m)=>{const [c,d]=o8[(m+1)%8];
      face([[a,h,b],[c,h,d],[c,h+.35,d],[a,h+.35,b]],[a+c-2*x0,0,b+d-2*z0],'#d5d6d2');
      if(m%2===0) face([[a,h+.35,b],[c,h+.35,d],[o8[(m+2)%8][0],h+.35,o8[(m+2)%8][1]],[x0,h+.35,z0]],[0,1,0],'#34393b');});
  }
}
block(1.5,18.6,17,3.2,roof,roof+2.9,'#d2cfc6','#bdbab0',-.09);

block(23.4,-9.5,4.6,9,roof,roof+2.6,'#c8c5bb','#aeaaa0',-.04);
for(const [lit,faces] of buckets.entries()) {
  const pos=[],norm=[],color=[],idx=[];
  for(const [pts,n,c] of faces) {
    const k=pos.length/3;
    for(const q of pts){pos.push(...q);norm.push(...n);color.push(...c)}
    idx.push(k,k+1,k+2);
    if(pts[2]!==pts[3]&&pts[0]!==pts[1]) idx.push(k,k+2,k+3);
    else if(pts[0]===pts[1]) idx.splice(-3,3,k,k+2,k+3);
  }
  const attr=(array,type='VEC3')=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
  const mat=doc.createMaterial().setRoughnessFactor(.48).setMetallicFactor(.14);
  if(lit) mat.setEmissiveFactor([.55,.58,.62]);
  const prim=doc.createPrimitive().setMaterial(mat).setIndices(attr(new Uint16Array(idx),'SCALAR'));
  for(const [k,a] of Object.entries({POSITION:pos,NORMAL:norm,COLOR_0:color}))prim.setAttribute(k,attr(new Float32Array(a)));
  scene.addChild(doc.createNode(lit?'TimesStream_strip_glow':'TimesStream_panel').setMesh(doc.createMesh().addPrimitive(prim)));
}
const tmp=mkdtempSync(join(tmpdir(),'timestream-'));
try {
  const file=join(tmp,'raw.glb');
  await new NodeIO().write(file,doc);
  execFileSync('node_modules/.bin/gltf-transform',['meshopt',file,process.argv[2] ?? 'public/models/heroes/timestream.glb','--level','medium']);
} finally { rmSync(tmp,{recursive:true,force:true}); }
