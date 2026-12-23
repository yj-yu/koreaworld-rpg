// 명동역과 을지로입구역 주요 건물 외장 (명동 밀리오레, 하나은행 본점).
// 명동 밀리오레: 서울 중구 퇴계로 115 (충무로1가 24-1), 명동역 5, 6번 출구 앞, 지상 17층, 청크 높이 78.0m.
// 하나은행 본점: 서울 중구 을지로 35 (을지로1가 101-1), 을지로입구역 1, 2번 출구 앞, 지상 26층, 청크 높이 110.0m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_1_1.bin, public/chunks/c_0_0.bin).
// 층별 높이, 패널 색, 야간 조명, 창 분할은 공개 건축 정보(층수, 곡면 커튼월, 남측 세로 핀 외관)에 맞춘 추정(approxFacade, approxDims).
// 위성 사진 (Esri World Imagery, 2026-12-23 눈으로만 대조): 남측 저층부는 작은 네모 창이 줄지은 흰 벽,
// 그 위 화단 턱, 층마다 옅은 수평 띠가 도는 회녹색 객실부, 동측 원통 위의 뚫린 강재 고리와 가로 보,
// 서쪽 옥상의 흰 판 두 줄이 보인다. 창 크기, 띠 깊이, 고리 높이, 옥상 설비 높이는 추정.
// 도시 메시 옥상 가운데의 5.6m 상자(높이 3m)는 승강기탑이 감싼다.
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import { readFileSync, writeFileSync } from 'node:fs';
import gltfpack from 'gltfpack';
import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
import { hanaFacade } from './lib/hana-facade.mjs';
import { hotelSkin } from './lib/myeongdong-hotel.mjs';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

function loadBuildings(chunkPath) {
  const raw = readFileSync(chunkPath);
  return decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)).buildings;
}

function signedArea(pts) {
  let a = 0;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const x0 = pts[2 * i], z0 = pts[2 * i + 1];
    const x1 = pts[2 * ((i + 1) % n)], z1 = pts[2 * ((i + 1) % n) + 1];
    a += (x0 * z1 - x1 * z0) / 2;
  }
  return a;
}

function getRing(b) {
  const n = b.pts.length / 2;
  const pts = Array.from({ length: n }, (_, i) => [b.pts[2 * i], b.pts[2 * i + 1]]);
  if (signedArea(b.pts) < 0) pts.reverse();
  const ox = pts.reduce((s, q) => s + q[0], 0) / n;
  const oz = pts.reduce((s, q) => s + q[1], 0) / n;
  return { pts, ox, oz };
}

async function exportFacade(buckets,skin,id) {
  const bank = id === 'hana-bank-hq';
  const label = bank ? 'HanaBankHq' : 'MiglioreMyeongdong';
  const doc = new Document(), scene = doc.createScene(), buffer = doc.createBuffer();
  const png = await sharp(skin.rgb,{raw:{width:skin.side,height:skin.side,channels:3}})
    .png({palette:true,colours:96,dither:0,compressionLevel:9}).toBuffer();
  const atlas = doc.createTexture(bank ? 'Hana windows' : 'Migliore windows').setImage(png).setMimeType('image/png');
  const attr = (type,a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
  for (const [lit,faces] of buckets.entries()) {
    const pos=[], norm=[], color=[], idx=[], day=[], night=[];
    for (const [corners,n,ink,uv] of faces) {
      const k = pos.length/3;
      for (let j=0;j<4;j++) {
        pos.push(...corners[j]);
        norm.push(...(Array.isArray(n[0]) ? n[j] : n));
        for (const v of ink) color.push(Math.round(255*v));
        if (uv) {
          day.push(...uv[0][j]);
          night.push(...uv[1][j]);
        }
      }
      idx.push(k,k+1,k+2,k,k+2,k+3);
    }
    const name = label + (lit ? '_glow' : '_panel');
    const mat = doc.createMaterial(name).setRoughnessFactor(lit ? .45 : .66).setMetallicFactor(lit ? .11 : .22);
    if (bank && lit) mat.setRoughnessFactor(.33).setMetallicFactor(.27);
    const prim = doc.createPrimitive()
      .setAttribute('POSITION',attr('VEC3',new Float32Array(pos)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(norm)))
      .setAttribute('COLOR_0',attr('VEC3',new Uint8Array(color)).setNormalized(true))
      .setIndices(attr('SCALAR',new Uint16Array(idx))).setMaterial(mat);
    if (lit) {
      mat.setBaseColorTexture(atlas).setEmissiveTexture(atlas).setEmissiveFactor([1,1,1]);
      mat.getEmissiveTextureInfo().setTexCoord(1);
      prim.setAttribute('TEXCOORD_0',attr('VEC2',new Float32Array(day)));
      prim.setAttribute('TEXCOORD_1',attr('VEC2',new Float32Array(night)));
    }
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const source = await new NodeIO().writeBinary(doc);
  await gltfpack.pack(['-i','facade.glb','-o',id+'.glb','-cc','-km','-vp','16','-vt','14','-vn','8'], {
    read: () => source,
    write: (file,data) => writeFileSync((process.env.OUT_DIR || 'public/models/heroes')+'/'+file,data)
  });
}

// 1. 명동 밀리오레 (명동역 5, 6번 출구 앞, 17층, 78.0m, 동측 반원형 곡면 코너 + 저층 상가 포디엄)
// 옥상. 도시 메시의 지붕면 높이에서 시작하고 양 끝 높이만 어림했다.
function hotelRoof(pts,out,tint,y) {
  const face = (q,n,hex) => {
    const e=[0,1,2].map(k=>q[1][k]-q[0][k]), g=[0,1,2].map(k=>q[2][k]-q[0][k]), len=Math.hypot(...n);
    const s=n[0]*(e[1]*g[2]-e[2]*g[1])+n[1]*(e[2]*g[0]-e[0]*g[2])+n[2]*(e[0]*g[1]-e[1]*g[0]);
    out.push([s<0?[...q].reverse():q,n.map(t=>t/len),tint(hex)]);
  };
  const wall = ([a,b],[c,d],lo,hi,n,hex) => face([[a,lo,b],[c,lo,d],[c,hi,d],[a,hi,b]],n,hex);
  // 난간벽.
  const ring=pts.filter((q,i)=>{const p=pts.at(i-1);return Math.hypot(q[0]-p[0],q[1]-p[1])>1.7;});
  const inner=ring.map(([x,z],i)=>{
    const [a,b]=ring.at(i-1), [c,d]=ring[(i+1)%ring.length];
    const m=Math.hypot(x-a,z-b), n=Math.hypot(c-x,d-z), n1=[-(z-b)/m,(x-a)/m], n2=[-(d-z)/n,(c-x)/n];
    const k=.4/Math.max(.4,1+n1[0]*n2[0]+n1[1]*n2[1]);
    return [x+(n1[0]+n2[0])*k,z+(n1[1]+n2[1])*k];
  });
  ring.forEach((a,i)=>{
    const j=(i+1)%ring.length, b=ring[j], n=[b[1]-a[1],0,a[0]-b[0]], t=y+1.2;
    wall(a,b,y-.35,t,n,'#cdd1d1');
    wall(inner[i],inner[j],y,t,n.map(v=>-v),'#aeb2b1');
    face([[a[0],t,a[1]],[b[0],t,b[1]],[inner[j][0],t,inner[j][1]],[inner[i][0],t,inner[i][1]]],[0,1,0],'#e2e4e1');
  });
  // 건물 긴 축을 따른 상자.
  const U=[.995,-.0985], V=[.0985,.995];
  const at=(s,t)=>[s*U[0]+t*V[0],s*U[1]+t*V[1]];
  const box=(s,t,w,d,lo,hi,hex,lid=hex)=>{
    const q=[at(s-w/2,t-d/2),at(s+w/2,t-d/2),at(s+w/2,t+d/2),at(s-w/2,t+d/2)];
    [[-V[0],-V[1]],U,V,[-U[0],-U[1]]].forEach((n,k)=>wall(q[k],q[(k+1)%4],lo,hi,[n[0],0,n[1]],hex));
    if(lid) face(q.map(([a,b])=>[a,hi,b]),[0,1,0],lid);
  };
  // 서쪽 옥상의 흰 판 두 줄. 짙은 틀 위에 살짝 기운 판을 얹는다.
  const n=9, pitch=4.05, first=-46.2;
  for (const [t0,t1,h0,h1] of [[-3.6,1.9,2.6,3.5],[2.6,8.1,3.5,2.6]]) {
    const s0=first-.3, s1=first+n*pitch+.1, a=at(s0,t0), b=at(s1,t0), c=at(s1,t1), d=at(s0,t1);
    wall(a,b,y,y+h0,[-V[0],0,-V[1]],'#6d7678');
    wall(d,c,y,y+h1,[V[0],0,V[1]],'#6d7678');
    for (const [p,q,k] of [[a,d,-1],[b,c,1]])
      face([[p[0],y,p[1]],[q[0],y,q[1]],[q[0],y+h1,q[1]],[p[0],y+h0,p[1]]],[k*U[0],0,k*U[1]],'#7c8587');
    face([[a[0],y+h0,a[1]],[b[0],y+h0,b[1]],[c[0],y+h1,c[1]],[d[0],y+h1,d[1]]],[0,1,0],'#4f585b');
    for (let k=0;k<n;k++) {
      const l=first+k*pitch, r=l+pitch-.4, q=[at(l,t0+.25),at(r,t0+.25),at(r,t1-.25),at(l,t1-.25)];
      face(q.map(([x,z],m)=>[x,y+.12+(m<2?h0:h1),z]),[0,1,0],k%3===1?'#dfe0da':'#e9e9e3');
      for (const [m,tt,hh,g] of [[0,t0,h0,-1],[1,t1,h1,1]])
        wall(at(l+.3,tt+g*.05),at(r-.3,tt+g*.05),y+.5,y+hh-.35,[g*V[0],0,g*V[1]],m?'#8e9799':'#939c9e');
    }
  }
  // 승강기탑과 설비.
  box(-.9,.6,9.6,8.4,y,y+4.2,'#c9cdcc','#b2b6b4');
  box(-.9,.6,10.2,9,y+3.9,y+4.4,'#8b9496','#bfc3c0');
  box(-.9,4.85,6.4,.1,y+1,y+3.2,'#5b6466');
  box(-.9,-3.65,6.4,.1,y+1,y+3.2,'#5b6466');
  for (let k=0;k<3;k++) box(-8.2,-3+k*3.5,2.6,2.5,y,y+2+.3*(k%2),'#a9afaf','#c6cac7');
  // 원통 위 강재 고리. 바깥 테 네 줄, 기둥, 넓은 윗면, 안쪽 테, 가로 보.
  const cx=10.1, cz=-.25, R=7.7, r=5.5, seg=28, hi=y+7.2;
  const spot=(k,q)=>{const a=k*2*Math.PI/seg;return [cx+q*Math.cos(a),cz+q*Math.sin(a)];};
  for (let k=0;k<seg;k++) {
    const m=spot(k+.5,1), o=[m[0]-cx,0,m[1]-cz], back=o.map(v=>-v);
    const a=spot(k,R), b=spot(k+1,R), c=spot(k,r), d=spot(k+1,r);
    const flat=(p,q,s,t,h,up,hex)=>face([p,q,s,t].map(([x,z])=>[x,h,z]),[0,up,0],hex);
    for (const [lo,h] of [[1.7,.3],[3.4,.3],[5.1,.3]]) {
      wall(a,b,y+lo,y+lo+h,o,'#d5d9d8');
      wall(a,b,y+lo,y+lo+h,back,'#9ba3a4');
    }
    wall(a,b,hi-.75,hi,o,'#e4e6e3');
    wall(c,d,hi-.75,hi,back,'#c4c8c6');
    // 윗면은 살과 틈이 번갈아 보인다.
    flat(a,b,d,c,hi,1,k%2?'#d9dbd6':'#a9afae');
    flat(a,b,d,c,hi-.75,-1,'#8a9394');
    // 바깥으로 기운 가새.
    const f=spot(k+.07,R), g=spot(k+1.07,R);
    face([[a[0],y,a[1]],[f[0],y,f[1]],[g[0],hi-.75,g[1]],[b[0],hi-.75,b[1]]],o,'#c3c9c9');
    face([[a[0],y,a[1]],[f[0],y,f[1]],[g[0],hi-.75,g[1]],[b[0],hi-.75,b[1]]],back,'#8f9899');
    if (k%4===0) {
      const e=spot(k+.12,r);
      wall(c,e,y,hi-.75,o,'#b9bfbf'); wall(c,e,y,hi-.75,back,'#9ba3a4');
    }
  }
  for (const [w,d] of [[2*r+.4,.45],[.45,2*r+.4]]) {
    const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[cx+a*w/2,cz+b*d/2]);
    [[0,-1],[1,0],[0,1],[-1,0]].forEach(([nx,nz],k)=>wall(q[k],q[(k+1)%4],hi-.7,hi-.2,[nx,0,nz],'#d5d9d8'));
    face(q.map(([a,b])=>[a,hi-.2,b]),[0,1,0],'#eceeea');
  }
}

async function buildMiglioreMyeongdong() {
  const buildings = loadBuildings('public/chunks/c_1_1.bin');
  const target = buildings.find(b => Math.abs(b.h - 78.0) < 0.2 && b.pts.length === 52);
  if (!target) throw new Error('Migliore Myeongdong footprint changed');
  const { pts, ox, oz } = getRing(target);
  // Radiused corner between the hotel and the pedestrian street. The
  // original footprint already describes the arc. Extend its panel layout
  // across both street elevations, keeping shops and rooftop signs free.
  const skin = hotelSkin();
  const base = 4.82, podiumTop = 24, floors = 14;
  const top = podiumTop + floors*3.6;
  const silver = '#c4cbd0', light = '#dbe1e3', mullion = '#495867', trim = '#70828d';
  const buckets = [[], []];
  const colors = new Map();
  function tint(hex) {
    if (!colors.has(hex)) colors.set(hex,new Color(hex).toArray());
    return colors.get(hex);
  }

  for (let i=0;i<pts.length;i++) {
    const [ax,az] = pts[i], [bx,bz] = pts[(i+1)%pts.length];
    const dx = bx-ax, dz = bz-az, w = Math.hypot(dx,dz);
    if (w<.3) continue;
    const u = dx/w, v = dz/w, normal = [v,0,-u];
    const pt = (a,y,d) => [ax-ox+u*a+v*d,y,az-oz+v*a-u*d];
    const rect = (l,r,b,t,d,hex,uv) => {
      if (!(l<r && b<t)) return;
      buckets[+!!uv].push([[pt(l,b,d),pt(l,t,d),pt(r,t,d),pt(r,b,d)],normal,tint(hex),uv]);
    };
    function lip(y,h,d,ink,ends=true) {
      rect(-.045,w+.045,y,y+h,d,ink);
      const apron = (height,back) => [pt(0,height,back),pt(w,height,back),pt(w,height,d),pt(0,height,d)];
      buckets[0].push([apron(y,.105).reverse(),[0,-1,0],tint(mullion)]);
      if (ends) buckets[0].push([apron(y+h,.105),[0,1,0],tint(light)]);
    }

    // 앞면에 두께를 주는 부재. 아래면은 길에서, 윗면은 하늘에서 보인다.
    const band = (l,r,b,t,d,hex,over=false) => {
      rect(l,r,b,t,d,hex);
      buckets[0].push([[pt(l,b,d),pt(r,b,d),pt(r,b,.1),pt(l,b,.1)],[0,-1,0],tint(mullion)]);
      if (over) buckets[0].push([[pt(l,t,.1),pt(r,t,.1),pt(r,t,d),pt(l,t,d)],[0,1,0],tint(light)]);
    };
    const pier = (l,r,b,t,d,hex,side=trim) => {
      rect(l,r,b,t,d,hex);
      buckets[0].push([[pt(l,b,.1),pt(l,t,.1),pt(l,t,d),pt(l,b,d)],[-u,0,-v],tint(side)]);
      buckets[0].push([[pt(r,b,d),pt(r,t,d),pt(r,t,.1),pt(r,b,.1)],[u,0,v],tint(side)]);
    };
    const curve = i>=6 && i<=21;
    const main = i===0 || i===3 || i===23 || i===24;
    const reach = curve ? .27 : .21;
    rect(-.04,w+.04,base,top+.45,.116,curve?trim:silver);
    if (curve) {
      // Thin spandrels and glazing follow each chord. Alternating the
      // illuminated rooms keeps the view across the junction asymmetric.
      rect(-.03,w+.03,podiumTop+.15,top,.17,'#fcfeff',skin.coords('curve',0,1,0,1,i%3===0));
      rect(-.025,w+.025,base+.61,podiumTop-.19,.186,'#e4ecf4',skin.coords('retail',i%4,4));
      rect(0,.054,base+.49,top+.20,.25,mullion);
      rect(.06,.126,base+.5,top+.26,.26,light);
      // 원통을 감는 층별 테와 세로 살.
      for (let f=1;f<floors;f++) band(-.05,w+.05,podiumTop+f*3.6-.2,podiumTop+f*3.6+.2,.46,light);
      if (w>1.2) pier(w/2-.05,w/2+.05,podiumTop+.2,top-.1,.33,silver);
      for (let j=1;j<3;j++) {
        const y = base+.54 + j*(podiumTop-base-.71)/3;
        rect(-.044,w+.044,y-.11,y+.15,.227,silver);
      }
      if (i===6 || i===13 || i===21) {
        rect(.133,.32,base+.51,top+.33,.298,silver);
        rect(.233,.27,base+.51,top+.33,.307,light);
      }
    } else if (main || w>4) {
      // Use four rooms per panel, with an independent set of lit rooms
      // above the midpoint. Keep the horizontal line of sills continuous.
      const spans = Math.max(1,Math.round(w/12.8));
      const width = w/spans;
      for (let j=0;j<spans;j++) {
        const l = j*width, r = l+width;
        const rooms = width<8 ? 2 : 1;
        const sheen = ['#f4f4f1','#e2eef7','#fffcff'][(i+j)%3];
        for (let k=0;k<2;k++) {
          const low = podiumTop+k*25.2;
          rect(l+.07,r-.07,low,low+25.2,.168,sheen,skin.coords('rooms',k%rooms,rooms,0,1,(i+j+k)%2));
        }
        rect(l+.075,r-.075,base+.61,podiumTop-.25,.18,sheen,
          skin.coords('retail',j%rooms,rooms,0,1,(i+j)%2));
        pier(l-.01,l+.16,podiumTop,top,.36,light);
      }
      if (main) {
        // 객실부의 옅은 층 띠, 저층부의 네모 창이 난 흰 벽.
        for (let k=1;k<floors;k++) band(-.04,w+.04,podiumTop+3.6*k-.24,podiumTop+3.6*k+.3,.3,silver);
        const rows = 4, low = base+.56, rise = (podiumTop-.22-low)/rows, open = 1.75;
        const bays = Math.round(w/2.35), step = w/bays;
        for (let k=0;k<rows;k++) {
          const b = k ? low+k*rise-(rise-open)/2 : low;
          band(-.05,w+.05,b,low+k*rise+(rise-open)/2,.52,'#e6e4dc',true);
        }
        rect(-.05,w+.05,podiumTop-.22-(rise-open)/2,podiumTop-.2,.52,'#e6e4dc');
        for (let q=0;q<=bays;q++) {
          const x = Math.min(w-.42,Math.max(.42,q*step));
          // 벽 띠 앞면이 가리는 옆면은 창 높이에만 둔다.
          for (let k=0;k<rows;k++) {
            const b = low+k*rise+(rise-open)/2, t = b+open;
            pier(x-.45,x+.45,b,t,.515,'#e6e4dc','#a5a59f');
          }
        }
        for (let k=0;k<rows;k++) {
          const y = low+k*rise+rise/2;
          rect(0,w,y+.28,y+.34,.21,mullion);
        }
        for (let q=1;q<bays;q++) rect(q*step-.02,q*step+.02,low,podiumTop-.2,.535,'#b9b7af');
        for (let k=1;k<rows;k++) rect(0,w,low+k*rise-.03,low+k*rise+.02,.53,'#b9b7af');
        // 상가 출입구 위 깊은 차양. 문은 게임이 그리는 1층 가게 앞면에 있다.
        if (i===23) for (const c of [w*.5,w-6]) {
          const l=c-(c===w*.5?6:3.2), r=c+(c===w*.5?6:3.2);
          band(l,r,base+.06,base+.62,1.9,'#525c61',true);
          pier(l,l+.12,base+.06,base+.62,1.9,'#525c61');
          pier(r-.12,r,base+.06,base+.62,1.9,'#525c61');
          rect(l+.1,r-.1,base+.12,base+.2,1.93,'#e9ecea');
        }
        // 저층부 옥상 화단 턱.
        band(-.05,w+.05,podiumTop+.1,podiumTop+.75,.95,'#d8d6cd');
        buckets[0].push([[pt(0,podiumTop+.75,.1),pt(w,podiumTop+.75,.1),pt(w,podiumTop+.75,.95),pt(0,podiumTop+.75,.95)],[0,1,0],tint('#5f7048')]);
        for (let q=0;q*3.4+1.2<w-2;q++) rect(q*3.4+1.2,q*3.4+3.6,podiumTop+.7,podiumTop+1.25+.3*(q%3)/2,.7,q%2?'#5b6d45':'#6a7a50');
      }
    }
    // A metal fascia and return at the shop line. The deepest edge starts
    // above the existing ground-floor shop strip and station stairs.
    lip(base,.3,.53,silver);
    rect(-.04,w+.04,base+.31,base+.56,.22,trim);
    lip(podiumTop-.22,.38,reach+.103,light);
    lip(top-.12,.47,reach+.053,silver);
    rect(-.04,w+.04,top-.31,top-.128,reach,mullion);
  }

  hotelRoof(pts.map(([x,z])=>[x-ox,z-oz]),buckets[0],tint,target.h+.35);
  await exportFacade(buckets,skin,'migliore-myeongdong');
}

// 2. 하나은행 본점 (을지로입구역 1, 2번 출구 앞). Keep the census footprint,
// retail bays, roof and sign layer in the ordinary street mesh.
async function buildHanaBankHq() {
  const buildings = loadBuildings('public/chunks/c_0_0.bin');
  const target = buildings.find(b => Math.abs(b.h - 110.0) < 0.2 && b.pts.length === 26);
  if (!target) throw new Error('Hana Bank HQ footprint changed');
  const { buckets, skin } = hanaFacade(getRing(target));
  await exportFacade(buckets,skin,'hana-bank-hq');
}

if (!process.argv.includes('--hana')) await buildMiglioreMyeongdong();
if (!process.argv.includes('--migliore')) await buildHanaBankHq();
