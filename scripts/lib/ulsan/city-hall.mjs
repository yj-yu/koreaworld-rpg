// Ulsan City Hall, main building. Outline and 47.5 m from OpenStreetMap (ODbL). Read off an aerial
// view (viewed only): two high blocks on one base, the west one with a white roof round an open
// plant court, the east one glazed with a gridded glass roof, a lower planted gap between them, a low
// south strip, and open concrete frames at the east end and before the entrance. Estimated: which
// parts reach full height, floors, facades, colours, doors, frame heights.
// SE frontage, fins, blue central glazing and sunshade observed in
// https://commons.wikimedia.org/wiki/File:Ulsan_New_City_Hall.jpg
// (viewed only). Door recession, stairs, bay spacing and night light estimated.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {prune,weld,quantize} from '@gltf-transform/functions';
import {PNG} from 'pngjs';
import {oneDraw} from '../one-draw.mjs';
import {watermarkGlbBuffer} from '../glb-watermark.mjs';
import {exportLeveled} from '../leveled-kit.mjs';
import {ID, plan, local, world as at, cityHallCatalog} from './city-hall-site.mjs';
import { slab, walls, edge, tube, ribbon, ringWall, prism, grow, roof, panels, curtain, plant, GLASS } from '../r7-a8/blocks.mjs';

const STONE = 0xc6c0b2, STONE2 = 0xa59d90, WHITE = 0xd6d5cf, GL = 0x486a80, GL2 = 0x3f627b, GARDEN = 0x6f7a55, RED = 0x8c4a44;
// Outline axes: u runs along the front, v to the south. Taken from the OSM outline.
const U = [plan.c, -plan.s];
const box = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], P3 = (u, y, v) => { const [x, z] = at(u, v); return [x, y, z]; };
export const BASE = box(-25.7, 35.6, -13.4, 21.8), WEST = box(-25.7, -1.6, -13.4, 13), EAST = box(9, 35.6, -13.4, 15), H = 47.5, HE = 44.6, P = 12.6;

export function cityHall(L) {
  const { b, d } = L, F0 = .6;
  ringWall(b, grow(BASE, .35), -4, F0, STONE2); slab(b, grow(BASE, .35), F0, 0xaaa69b);
  // Low south strip, three floors, with a planted roof edge.
  const strip = [at(-25.7, 13), at(-1.6, 13), at(9, 13), at(9, 15), at(35.6, 15), at(35.6, 21.8), at(-25.7, 21.8)];
  walls(strip, (e, i) => { if (i !== 6) return; curtain(L, e, F0, P, { floors: 3, bay: 4.4, band: 1, pier: .8, out: .4, hex: STONE, glass: GL, lit: .14, fine: 3 }); });
  roof(L, strip, P, { h: 1, cap: WHITE, hex: 0xc6c5bd });
  for (const [u, v, l] of [[-19, 18.6, 8], [-8, 18.6, 8], [16, 19, 9], [28, 19, 9]]) { prism(b, box(u - l / 2, u + l / 2, v - 1.1, v + 1.1), P, P + .7, STONE2, { top: GARDEN }); }
  // West block: stone piers, twelve floors, white flat roof round a sunk court.
  walls(WEST, (e, i) => { if (i === 2) return; const s = F0, n = 12; if (i === 1) { panels(L, e, H - 9, H, { hex: STONE, w: 4, h: 4 }); e.quad(b, 0, e.len, F0, H - 9, 0, GL2, GLASS); return; }
    curtain(L, e, s, H, { floors: n, bay: i % 2 ? 4.4 : 4, band: 1.35, pier: .85, out: .42, hex: STONE, glass: GL, lit: .12, top: 2.4 }); for (const q of [0, e.len - 2.4]) panels(L, e, s, H, { hex: STONE, s0: q, s1: q + 2.4, w: 2.4, h: 3.9, o: .44, foot: false }); });
  { const hole = box(-18.8, -8.4, -5.4, 4.6), inner = grow(WEST, -.5); ringWall(b, WEST, H, H + 1.2, WHITE); ringWall(b, inner.slice().reverse(), H + .6, H + 1.2, WHITE); slab(b, WEST, H + 1.2, WHITE, { holes: [inner] }); slab(b, inner, H + .6, 0xd2d0c8, { holes: [hole] }); slab(b, hole, H - 3.2, 0x8d8b84); walls(hole, e => { e.quad(b, 0, e.len, H - 3.2, H + 1.3, 0, 0xb5b2a9); for (let y = H - 2.8; y < H + .8; y += .4) e.quad(d, 0, e.len, y, y + .12, -.02, 0x8a8880); });
    for (const [u, v, w, l, h] of [[-16.6, -2.6, 3, 3.4, 2.6], [-12.2, -2.8, 3.6, 2.6, 2], [-15.8, 2, 4, 2.6, 2.2], [-10.8, 1.6, 2.4, 3.6, 2.8]]) plant(L, at, u, v, w, l, H - 3.2, h); const [x, z] = at(-3.4, -11); tube(b, [[x, H + .6, z], [x, H + 9, z]], t => .14 - .09 * t, 0xb5b8b8, { sides: 5 });
    for (let k = 1; k < 6; k++) { const u = -25.7 + k * 4; for (const v of [[-12.8, -5.4], [4.6, 12.4]]) ribbon(d, [P3(u, H + .62, v[0]), P3(u, H + .62, v[1])], .05, 0xa3a198, { across: [U[0], 0, U[1]] }); } }
  // Preserve the surveyed roof and the two rear walls.
  walls(EAST, (e, i) => {
    if (i === 1 || i === 2) return;
    curtain(L, e, F0, HE, { floors: 11, bay: 2.7, band: .42, pier: .14, out: .2,
      hex: 0xc3cbcd, glass: GL2, lit: .12, fine: 2, top: 1.1 });
  });
  { const top = v => HE + 1.6 - (v + 13.4) * .035, a = grow(EAST, 0); void a; b.pushQuad(GLASS, P3(9, top(-13.4), -13.4), P3(35.6, top(-13.4), -13.4), P3(35.6, top(15), 15), P3(9, top(15), 15), 0x2f4757, [0, 1, 0]); walls(EAST, (e, i) => { const v = [[-13.4, -13.4], [-13.4, 15], [15, 15], [15, -13.4]][i]; b.pushQuad(0, e.p(0, HE), e.p(0, top(v[0]) + .3), e.p(e.len, top(v[1]) + .3), e.p(e.len, HE), WHITE); });
    for (let k = 1; k < 13; k++) { const u = 9 + 26.6 * k / 13; for (const o of [0]) b.pushQuad(0, P3(u - .12, top(-13.4) + .14, -13.4 + o), P3(u + .12, top(-13.4) + .14, -13.4), P3(u + .12, top(15) + .14, 15), P3(u - .12, top(15) + .14, 15), 0x9fb0b6, [0, 1, 0]); } for (let k = 1; k < 13; k++) { const v = -13.4 + 28.4 * k / 13; b.pushQuad(0, P3(9, top(v) + .16, v - .12), P3(35.6, top(v) + .16, v - .12), P3(35.6, top(v) + .16, v + .12), P3(9, top(v) + .16, v + .12), 0x9fb0b6, [0, 1, 0]); } }
  // Gap between the blocks: glazed atrium front, planted terrace, red curved wall.
  { const y = 36; const g = box(-1.6, 9, -11.5, 10), n = edge(g[0], g[1], 1); curtain(L, n, F0, y, { floors: 6, bay: 2.65, band: .35, pier: .16, out: .2, hex: 0xc3cbcd, glass: 0x55788d, lit: .25 }); roof(L, g, y, { h: 1, cap: WHITE, hex: GARDEN }); const [cx, cz] = at(3.6, -1); let q = null; for (let i = 0; i <= 10; i++) { const a = -.4 + i * .29, r = [cx + Math.cos(a) * 4.2, cz + Math.sin(a) * 4.2]; if (q) for (const [m, h] of [[0, RED]]) b.pushQuad(m, [q[0], y, q[1]], [q[0], y + 2.6, q[1]], [r[0], y + 2.6, r[1]], [r[0], y, r[1]], h); q = r; } prism(b, box(1, 6, -9.6, -6), y, y + 3, WHITE); }
  details(L);
}

function details({b,d}) {
  const dir = mkdtempSync(join(tmpdir(), 'ulsan-hall-'));
  try {
    const source = fileURLToPath(new URL('../../blender/ulsan_city_hall.py', import.meta.url));
    const input = join(dir,'plan.json'), output = join(dir,'triangles.json');
    writeFileSync(input,JSON.stringify(plan));
    execFileSync('blender', ['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',source,'--',input,output], {stdio:['ignore','inherit','inherit']});
    for (const [near,finish,colour,...points] of JSON.parse(readFileSync(output,'utf8'))) {
      if (!(near ? d : b).pushTri(finish,...points,colour)) throw Error('Invalid Ulsan hall triangle '+JSON.stringify(points));
    }
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}

// A single atlas carries the original finishes and the glass tints.
// UV x selects a finish. UV y is height, so night spill stops at the
// transom and steel frame instead of illuminating the whole building.
function nightWash(prim) {
  const mat=prim.getMaterial(), rough=mat.getMetallicRoughnessTexture(), lamp=mat.getEmissiveTexture();
  const old=PNG.sync.read(Buffer.from(rough.getImage()));
  const toLinear=v=>Math.round(255*(v<11?v/(255*12.92):((v/255+.055)/1.055)**2.4));
  const key=c=>[16,8,0].map(j=>toLinear((c>>j)&255)).join();
  const tint=[
    [[30,36,40],[54,53,46],[86,74,58]],                          // entrance hall
    [[103,86,66],[151,116,83],[177,141,102]],                     // doors
    [[14,31,47],[13,34,55],[18,39,56],[24,42,61],[27,54,71],[39,62,77],[50,74,87]],
    [[12,29,31],[20,37,42],[26,48,53],[33,58,63],[37,68,76]],
    [[15,27,39],[23,36,52],[36,50,67],[45,59,73],[59,75,86]],
    [[92,85,69],[115,101,77],[154,132,97]]                      // occupied bays
  ];
  const rows=[[0,0,0],[17,26,31],[255,224,174],[146,159,164],[62,69,73]];
  const trim=key(plan.trim), lanes=new Map(), bounds=[[.61,4.31],[.61,3.19],[12.6,50.35],[.65,12.6],[13.4,47],[4,48]];
  Object.values(plan.glass).forEach((colours,k)=>colours.forEach((c,j)=>{
    lanes.set(key(c),[rows.length,...bounds[k]]);
    rows.push(tint[k][j]);
  }));
  // Warm light from the three doorways and ceiling strips on the
  // four stone treads. The doormats and metal joints stay dark.
  const floor=new Set([0xbab7ad,0xbcb7a9].map(key));
  const paving=rows.length, side=128-paving;
  const width=paving+side, height=64, finish=new PNG({width,height:1}), night=new PNG({width,height});
  const pool=(u,v,a,b,r,t)=>Math.exp(-(((u-a)/r)**2+((v-b)/t)**2));
  const spill=(u,v)=>{
    let light=0;
    for(const x of [7,13,19])light+=.9*pool(u,v,x,22.2,2,3.1);
    for(const x of [6.5,11.45,14.55,19.5])for(const z of [25.3,30.8])
      light+=.46*pool(u,v,x,z,2.08,2.36);
    return [10+59*light,13+47*light,19+32*light].map(Math.round);
  };
  for(let x=0;x<width;x++) {
    const k=x<3 ? x : x===3 ? 2 : x===4 || x>=paving ? 0 : 1;
    finish.data.set(old.data.subarray(4*k,4*k+4),4*x);
    for(let j=0;j<height;j++) {
      const f=j/(height-1);
      if(x>=paving){
        const pixel=spill(1+24*(x-paving)/(side-1),21.82+12.38*f);
        night.data.set([...pixel,255],4*(j*width+x));
        continue;
      }
      const light=x<5 ? 1 : x<11 ? .32+.65*Math.sin(Math.PI*f)+.2*Math.exp(-(((f-.72)/.05)**2)):
        .62+.38*Math.sin(Math.PI*f);
      night.data.set([...rows[x].map(v=>Math.min(255,Math.round(v*light))),255],4*(j*width+x));
    }
  }
  const uv=prim.getAttribute('TEXCOORD_0'), colour=prim.getAttribute('COLOR_0'), pos=prim.getAttribute('POSITION');
  const used=new Uint8Array(uv.getCount());
  for(let i=0;i<uv.getCount();i++){
    let x=Math.floor(uv.getElement(i,[])[0]*3), v=.5;
    const c=colour.getElement(i,[]).map(n=>Math.round(255*n));
    const lane=x===1&&lanes.get(c.join());
    if(x===0&&floor.has(c.join())){
      const [dx,,dz]=pos.getElement(i,[]),[u,z]=local(dx,dz);
      uv.setElement(i,[(paving+.5+(side-1)*(u-1)/24)/width,(.5+(height-1)*(z-21.82)/12.38)/height]);
      used[i]=paving;
      continue;
    }
    if(lane) {
      const [k,low,high]=lane;
      x=k; v=Math.max(.012,Math.min(.988,(pos.getElement(i,[])[1]-low)/(high-low)));
    } else if(x===2 && c[0]<212) x=3;
    else if (x===0 && c.join()===trim) x=4;
    used[i]=x;
    uv.setElement(i,[(x+.5)/width,v]);
  }
  const idx=prim.getIndices().getArray();
  for(let i=0;i<idx.length;i+=3) {
    const [a,b,c]=idx.subarray(i,i+3);
    if(used[a]!==used[b] || used[b]!==used[c]) throw Error('Mixed Ulsan hall light classes');
  }
  lamp.setImage(new Uint8Array(PNG.sync.write(night)));
  rough.setImage(new Uint8Array(PNG.sync.write(finish)));
  mat.getEmissiveTextureInfo().setMagFilter(9729).setMinFilter(9729);
}

export async function writeCityHall(model) {
  const dir=mkdtempSync(join(tmpdir(), 'ulsan-hall-glb-'));
  try {
    const raw=await exportLeveled(model,ID,{root:dir,file:'hall.glb'});
    const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
    const doc=await io.read(join(dir,'hall.glb'));
    const ranges=doc.getRoot().listNodes().map(node=>{
      const n=node.getMesh().listPrimitives()[0].getIndices().getCount();
      return [node.getExtras().standardCount || n,n];
    });
    if(ranges.length!==3 || !oneDraw(doc))throw Error('Missing separate Ulsan hall finishes');
    const [node]=doc.getRoot().listNodes(), [prim]=node.getMesh().listPrimitives();
    const indices=prim.getIndices().getArray(), sorted=new Uint32Array(indices.length);
    let offset=0, base=0, detail=raw.standard*3;
    for(const [n,total] of ranges) {
      sorted.set(indices.subarray(offset,offset+n),base);
      sorted.set(indices.subarray(offset+n,offset+total),detail);
      offset+=total; base+=n; detail+=total-n;
    }
    if(base!==raw.standard*3 || detail!==indices.length) throw Error('Unexpected Ulsan hall ranges');
    prim.getIndices().setArray(sorted);
    nightWash(prim);
    node.setExtras({standardCount:base,detailWithin:222,everyDevice:true});
    await doc.transform(prune({keepAttributes:true,keepExtras:true}),weld(),quantize({
      quantizePosition:16, quantizeNormal:8, quantizeColor:8, quantizeTexcoord:12 }));
    if(prim.getIndices().getCount()!==sorted.length) throw Error('Ulsan hall detail boundary moved');
    const file='models/heroes/'+ID+'.glb';
    const packed=watermarkGlbBuffer(await io.writeBinary(doc),file);
    const catalog=join('public','data','landmarks-meta.json');
    const before=readFileSync(catalog,'utf8'), after=cityHallCatalog(before);
    writeFileSync(join('public',file),packed.buffer);
    if(after!==before) writeFileSync(catalog,after);
    return {...raw,drawCalls:1,bytes:packed.bytes};
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}
