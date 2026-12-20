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
    const mat = doc.createMaterial(prefix.startsWith('daejeon-') ? names[lit] : '')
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

// 1. 부산역 KTX 역사 (물결형 아치 지붕 + 광장 전면 유리 커튼월 + 야간 캐노피)
async function buildBusanStationKtx() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const halfZ = 48.0; // 총 길이 96m
  const halfX = 17.0; // 총 깊이 34m
  const wallH = 19.5;
  const roofH = z => {
    const u = z / halfZ; // -1 .. 1
    // 부산역의 상징인 중앙 아치와 양쪽 물결 곡선 지붕 (19.5m ~ 28.0m)
    return 20.5 + 7.5 * Math.cos(u * Math.PI * 0.5) + 1.4 * Math.cos(u * Math.PI * 2.0) * (1 - Math.abs(u) * 0.4);
  };

  // 1) 본체 대합실 유리 커튼월 및 측면 석재 기단
  addBox(buckets, -halfX, halfX, 0, 4.2, -halfZ, halfZ, '#bfc6ce', 0);
  addBox(buckets, -halfX + 0.4, halfX - 0.4, 4.2, wallH, -halfZ + 0.4, halfZ - 0.4, '#346883', 0);

  // 광장 쪽(-X) 및 승강장 쪽(+X) 유리 커튼월 수직 멀리온과 야간 대합실 불빛
  const bays = 16;
  const dz = (halfZ * 2) / bays;
  for (let i = 0; i <= bays; i++) {
    const z = -halfZ + i * dz;
    const h = roofH(z);
    // 수직 은색 철골 기둥 (양쪽 입면)
    addBox(buckets, -halfX - 0.35, -halfX + 0.35, 0, h - 0.5, z - 0.3, z + 0.3, '#dce3ea', 0);
    addBox(buckets, halfX - 0.35, halfX + 0.35, 0, h - 0.5, z - 0.3, z + 0.3, '#c8d0d8', 0);

    if (i < bays) {
      const z0 = z + 0.45, z1 = z + dz - 0.45;
      const hm = roofH((z0 + z1) * 0.5);
      // 대합실 상부 밝은 야간 실내 조명 창
      const litMain = i >= 3 && i <= 12;
      pushQuad([-halfX - 0.1, 5.2, z0], [-halfX - 0.1, 14.5, z0], [-halfX - 0.1, 14.5, z1], [-halfX - 0.1, 5.2, z1], litMain ? '#f2dfb8' : '#3d7490', litMain ? 1 : 0);
      pushQuad([halfX + 0.1, 5.2, z1], [halfX + 0.1, 13.5, z1], [halfX + 0.1, 13.5, z0], [halfX + 0.1, 5.2, z0], (i % 2 === 0) ? '#ead7b0' : '#315e76', (i % 2 === 0) ? 1 : 0);
      // 아치 아래 삼각 상부 채광 유리
      pushQuad([-halfX - 0.05, 15.0, z0], [-halfX - 0.05, hm - 1.2, z0], [-halfX - 0.05, hm - 1.2, z1], [-halfX - 0.05, 15.0, z1], '#467f9c', 0);
    }
  }

  // 2) 물결형 대형 철골 아치 지붕 (길이 102m, 폭 42m 돌출 처마)
  const rHalfX = halfX + 4.5;
  const segs = 16;
  const rDz = ((halfZ + 3.0) * 2) / segs;
  for (let i = 0; i < segs; i++) {
    const z0 = -(halfZ + 3.0) + i * rDz;
    const z1 = z0 + rDz;
    const y0 = roofH(Math.max(-halfZ, Math.min(halfZ, z0)));
    const y1 = roofH(Math.max(-halfZ, Math.min(halfZ, z1)));
    const shade = i % 2 === 0 ? '#e3e9ef' : '#d5dde5';
    // 지붕 상면
    pushQuad([-rHalfX, y0, z0], [-rHalfX, y1, z1], [rHalfX, y1, z1], [rHalfX, y0, z0], shade, 0);
    // 광장 쪽(-X) 처마 테두리와 야간 은은한 라인 조명
    pushQuad([-rHalfX, y0 - 1.1, z0], [-rHalfX, y0, z0], [-rHalfX, y1, z1], [-rHalfX, y1 - 1.1, z1], '#c2ccd6', 0);
    pushQuad([-rHalfX - 0.08, y0 - 0.9, z0], [-rHalfX - 0.08, y0 - 0.45, z0], [-rHalfX - 0.08, y1 - 0.45, z1], [-rHalfX - 0.08, y1 - 0.9, z1], '#d9eefc', 1);
    // 승강장 쪽(+X) 처마 테두리
    pushQuad([rHalfX, y1 - 1.1, z1], [rHalfX, y1, z1], [rHalfX, y0, z0], [rHalfX, y0 - 1.1, z0], '#b8c3cd', 0);
  }

  // 3) 부산역 광장 전면 2층 데크 캐노피 (-X 돌출)
  addBox(buckets, -halfX - 8.5, -halfX, 6.2, 7.6, -34.0, 34.0, '#d8dfe6', 0);
  pushQuad([-halfX - 8.6, 6.4, -33.5], [-halfX - 8.6, 7.1, -33.5], [-halfX - 8.6, 7.1, 33.5], [-halfX - 8.6, 6.4, 33.5], '#f5e2ba', 1);
  // 캐노피 지지 기둥 5개
  for (let k = -2; k <= 2; k++) {
    const cz = k * 14.0;
    addBox(buckets, -halfX - 7.8, -halfX - 6.6, 0, 6.2, cz - 0.55, cz + 0.55, '#aeb8c2', 0);
  }

  await exportBuckets(
    buckets,
    ['BusanStationKtx_panel', 'BusanStationKtx_glow'],
    [0.64, 0.62, 0.54],
    'public/models/heroes/busan-station-ktx.glb',
    'busan-station-ktx-',
    { rough: 0.36, metal: 0.32 }
  );
  console.log('Generated public/models/heroes/busan-station-ktx.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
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
await buildDaejeonKorailTowers();
