// Changwon Jungang station: long flat roofed hall beside the tracks. Aerial views (viewed only) show a flat pale roof
// with three sunk plant wells, a round skylight unit, a lower front bay on the south half and a long
// entrance canopy on the north half. The Blender source lists the photo references.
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
import {ID, angle, plan} from './jungang-site.mjs';
import { addBox, createLeveled, exportLeveled, addStrut, slab, edge, lathe, GLASS, GLOW } from '../leveled-kit.mjs';
import { curtain, panels, fin, plant } from './modern.mjs';
import { wind, turn } from './giwa.mjs';

const WHITE = 0xd2d2cd, GREY = 0x9ba2a5, FRAME = 0xb9c0c2, STONE = 0xaeaaa1, PALE = 0xc1c1ba;
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Local +z faces the town, +x runs south-east along the tracks. */
function buildJungang(L) {
  const { b, d } = L, low = -9, H = 14, X0 = -41.3, X1 = 34.2, ZB = -9.8, lit = (c, r) => r < 3 && (c * 5 + r * 3) % 7 < 2;
  const glass = (p, q, y0, y1, o = {}) => { const e = edge(p, q, 1); e.quad(b, 0, e.len, low, y0, .02, STONE); curtain(L, e, 0, e.len, y0, y1, { step: 1.8, rows: 5, glass: 0x7b949e, frame: FRAME, depth: 0, major: 4, lit, ...o }); fin(b, e, 0, e.len, y1, H + .8, 0, .35, WHITE); return e; };
  // Preserve the original stepped plan and roofs. The town-facing
  // cladding and the returns around the KTX vestibule come from Blender.
  glass([X1, .4], [29.2, .4], .5, 12.4, { lit: null });
  { const e = edge([-1, 8.6], [-1, 2.2], 1); panels(L, e, 0, e.len, .5, H + .8, WHITE, { w: 2.1, h: 1.2 }); e.quad(b, 0, e.len, low, .5, .02, STONE); }
  { const e = edge([29.2, .4], [29.2, 8.6], 1); e.quad(b, 0, e.len, low, .5, .02, STONE); curtain(L, e, 0, e.len, .5, 12.4, { step: 2, rows: 5, glass: 0x7b949e, frame: FRAME, depth: 0 }); fin(b, e, 0, e.len, 12.4, H + .8, 0, .35, WHITE); }
  for (const [p, q] of [[[X0, 2.2], [X0, ZB]], [[X1, ZB], [X1, .4]]]) { const e = edge(p, q, 1); e.quad(b, 0, e.len, low, .5, .02, STONE); panels(L, e, 0, e.len, .5, H + .8, WHITE, { w: 2.4, h: 1.2 }); e.quad(b, 3, e.len - 3, 5, 11, .04, 0x67808a, GLASS); for (let i = 1; i < 4; i++) fin(d, e, 3 + i * (e.len - 6) / 4 - .05, 3 + i * (e.len - 6) / 4 + .05, 5, 11, .04, .14, FRAME); fin(b, e, 2.8, e.len - 2.8, 11, 11.25, .02, .4, GREY); }
  { const e = edge([X0, ZB], [X1, ZB], 1); e.quad(b, 0, e.len, low, .5, .02, STONE); panels(L, e, 0, e.len, .5, H + .8, WHITE, { w: 3.6, h: 1.17 }); for (let i = 0; i < 14; i++) { const s = 3.5 + i * 5.2; e.quad(b, s - 1.9, s + 1.9, 9.3, 12.2, .05, i % 4 === 1 ? 0x82959b : 0x67808a, i % 4 === 1 ? GLOW : GLASS); fin(d, e, s - .05, s + .05, 9.3, 12.2, .05, .13, FRAME); fin(b, e, s - 2.1, s + 2.1, 12.2, 12.4, .02, .4, GREY); } }
  // Flat roof with a parapet and three plant wells.
  const wells = [[X0 + .9, -22, -8.9, -.6], [-5, 13, -7.8, 1.6], [15.5, X1 - .8, -8.9, -.3]], out = [[X0, ZB], [X1, ZB], [X1, .4], [29.2, .4], [29.2, 8.6], [-1, 8.6], [-1, 2.2], [X0, 2.2]], W = 11.6;
  slab(b, out, H, PALE, { holes: wells.map(w => rect(...w)) });
  out.forEach((p, i) => { const e = edge(p, out[(i + 1) % 8], 1); e.bar(b, 0, e.len, H, H + .8, -.35, .02, WHITE); e.quad(b, 0, e.len, H, H + .8, -.35, WHITE); });
  wells.forEach(([x0, x1, z0, z1], n) => { slab(b, rect(x0, x1, z0, z1), W, 0x9d8b6a); rect(x0, x1, z0, z1).forEach((p, i, r) => { const e = edge(p, r[(i + 1) % 4], -1); e.quad(b, 0, e.len, W, H, 0, 0xaeb0aa); e.bar(b, 0, e.len, H, H + .45, -.3, 0, WHITE); }); const c = (x0 + x1) / 2, m = (z0 + z1) / 2; for (let i = 0; i < 4; i++) plant(L, n ? x0 + 2.6 : x1 - 2 - i * 2.4, n ? z0 + 1.6 + i * 2 : m + (i % 2) * 2 - 1, W, n ? 2.8 : 1.7, 1.5, 1.4, 0xbfc1bc); for (let k = 1; k < 8; k++) addBox(d, x0 + (x1 - x0) * k / 8 - .04, x0 + (x1 - x0) * k / 8 + .04, W, W + .05, z0, z1, 0x877655); addStrut(d, [c, W + .2, z0], [c, W + .2, z1], .12, GREY); });
  // Round skylight unit between the wells.
  lathe(b, -15.4, -3.9, [[4.5, H], [4.5, H + .9], [4.1, H + 1]], WHITE, { sides: 28 }); lathe(b, -15.4, -3.9, [[4.1, H + 1], [3.1, H + 1.7], [1.6, H + 2.1], [0, H + 2.2]], 0x6d8583, { sides: 28, bucket: GLASS }); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); addStrut(i % 2 ? d : b, [-15.4 + c * 4.1, H + 1.04, -3.9 + s * 4.1], [-15.4 + c * 1.6, H + 2.14, -3.9 + s * 1.6], .06, FRAME); }

  // Lower glazed link along the tracks under a green tinted roof, stair head at its south end.
  { const Z = -15, e = edge([-39.5, Z], [16, Z], 1); e.quad(b, 0, e.len, low, 4, .02, WHITE); curtain(L, e, 0, e.len, 4, 7.6, { step: 2.4, rows: 2, glass: 0x7b949e, frame: FRAME, depth: 0, major: 3 }); b.pushQuad(0, [-39.8, 7.7, Z - .4], [16.3, 7.7, Z - .4], [16.3, 8.8, ZB], [-39.8, 8.8, ZB], 0x6e8a82, [0, 1, -.2]); addBox(b, -39.8, 16.3, 7.55, 7.95, Z - .5, Z - .3, WHITE); for (const [x, k] of [[-39.5, -1], [16, 1]]) b.pushQuad(0, [x, low, Z], [x, 7.7, Z], [x, 8.7, ZB], [x, low, ZB], WHITE, [k, 0, 0]); for (let i = 1; i < 23; i++) d.pushQuad(0, [-39.5 + i * 2.42, 7.78, Z - .4], [-39.4 + i * 2.42, 7.78, Z - .4], [-39.4 + i * 2.42, 8.86, ZB], [-39.5 + i * 2.42, 8.86, ZB], 0x587069, [0, 1, -.2]); addBox(b, 5, 10, 7.6, 10.4, Z - .2, ZB, WHITE); }
  details(L);
  turn(L, angle);
}

function details({b,d}) {
  const dir = mkdtempSync(join(tmpdir(), 'jungang-'));
  try {
    const source = fileURLToPath(new URL('../../blender/changwon_jungang.py', import.meta.url));
    const input = join(dir,'plan.json'), output = join(dir,'triangles.json');
    writeFileSync(input,JSON.stringify(plan));
    execFileSync('blender', ['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',source,'--',input,output], {stdio:['ignore','inherit','inherit']});
    for (const [near,finish,colour,...points] of JSON.parse(readFileSync(output,'utf8'))) {
      if (!(near ? d : b).pushTri(finish,...points,colour)) throw Error('Invalid Jungang triangle '+JSON.stringify(points));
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
    [[22,42,56],[28,47,58],[40,54,58],[46,67,72],[60,85,81],[82,98,91]],
    [[12,29,31],[20,37,42],[26,48,53],[33,58,63],[37,68,76]]
  ];
  const rows=[[0,0,0],[17,26,31],[255,224,174],[130,159,168],[62,69,73]];
  const trim=key(plan.trim), lanes=new Map(), bounds=[[.1,4.91],[.1,3.23],[4.38,12.42],[.12,14.65]];
  Object.values(plan.glass).forEach((colours,k)=>colours.forEach((c,j)=>{
    lanes.set(key(c),[rows.length,...bounds[k]]);
    rows.push(tint[k][j]);
  }));
  // Centre the original 48-row ramp without resampling it. Repeat the
  // border texels into the padding and map every tint to its original lane.
  const height=64, samples=48, pad=(height-samples)/2, width=32;
  const finish=new PNG({width,height:1}), night=new PNG({width,height});
  for(let x=0;x<width;x++) {
    const k=x<3 ? x : x===3 ? 2 : x===4 ? 0 : 1;
    finish.data.set(old.data.subarray(4*k,4*k+4),4*x);
    for(let j=0;j<height;j++) {
      const f=Math.max(0,Math.min(1,(j-pad)/(samples-1)));
      const light=x<5 ? 1 : x<11 ? .45+.52*Math.sin(Math.PI*f)+.18*Math.exp(-(((f-.72)/.05)**2)):
        .62+.38*Math.sin(Math.PI*f);
      night.data.set([...rows[Math.min(x,rows.length-1)].map(v=>Math.min(255,Math.round(v*light))),255],4*(j*width+x));
    }
  }
  const uv=prim.getAttribute('TEXCOORD_0'), colour=prim.getAttribute('COLOR_0'), pos=prim.getAttribute('POSITION');
  const used=new Uint8Array(uv.getCount());
  for(let i=0;i<uv.getCount();i++){
    let x=Math.floor(uv.getElement(i,[])[0]*3), v=.5;
    const c=colour.getElement(i,[]).map(n=>Math.round(255*n));
    const lane=x===1&&lanes.get(c.join());
    if(lane) {
      const [k,low,high]=lane;
      x=k; v=Math.max(.012,Math.min(.988,(pos.getElement(i,[])[1]-low)/(high-low)));
    } else if(x===2 && c[0]<212) x=3;
    else if (x===0 && c.join()===trim) x=4;
    used[i]=x;
    uv.setElement(i,[(x+.5)/width,(pad+samples*v)/height]);
  }
  const idx=prim.getIndices().getArray();
  for(let i=0;i<idx.length;i+=3) {
    const [a,b,c]=idx.subarray(i,i+3);
    if(used[a]!==used[b] || used[b]!==used[c]) throw Error('Mixed Jungang light classes');
  }
  lamp.setImage(new Uint8Array(PNG.sync.write(night)));
  rough.setImage(new Uint8Array(PNG.sync.write(finish)));
  mat.getEmissiveTextureInfo().setMagFilter(9729).setMinFilter(9729);
}

export async function jungang() {
  const model=createLeveled({emissive:[1,.94,.83],matte:{rough:.72,metal:.09}});
  buildJungang(model);
  wind(model);
  const dir=mkdtempSync(join(tmpdir(), 'jungang-glb-'));
  try {
    const raw=await exportLeveled(model,ID,{root:dir,file:'hall.glb'});
    const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
    const doc=await io.read(join(dir,'hall.glb'));
    const ranges=doc.getRoot().listNodes().map(node=>{
      const n=node.getMesh().listPrimitives()[0].getIndices().getCount();
      return [node.getExtras().standardCount || n,n];
    });
    if(!oneDraw(doc))throw Error('Missing separate Jungang finishes');
    const [node]=doc.getRoot().listNodes(), [prim]=node.getMesh().listPrimitives();
    const indices=prim.getIndices().getArray(), sorted=new Uint32Array(indices.length);
    let offset=0, base=0, detail=raw.standard*3;
    for(const [n,total] of ranges) {
      sorted.set(indices.subarray(offset,offset+n),base);
      sorted.set(indices.subarray(offset+n,offset+total),detail);
      offset+=total; base+=n; detail+=total-n;
    }
    if(base!==raw.standard*3 || detail!==indices.length) throw Error('Unexpected Jungang ranges');
    prim.getIndices().setArray(sorted);
    nightWash(prim);
    node.setExtras({standardCount:base,detailWithin:236,everyDevice:true});
    await doc.transform(prune({keepAttributes:true,keepExtras:true}),weld(),quantize({
      quantizePosition:16, quantizeNormal:8, quantizeColor:8, quantizeTexcoord:12 }));
    if(prim.getIndices().getCount()!==sorted.length) throw Error('Jungang detail boundary moved');
    const file='models/heroes/'+ID+'.glb';
    const packed=watermarkGlbBuffer(await io.writeBinary(doc),file);
    writeFileSync(join('public',file),packed.buffer);
    return {...raw,drawCalls:1,bytes:packed.bytes};
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}
