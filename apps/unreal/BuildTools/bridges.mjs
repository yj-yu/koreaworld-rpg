// Run from the checkout with node apps/unreal/BuildTools/bridges.mjs.
// Compare the KWM cut to the actual web batches, including rails that
// depart from the approximate crossing axis. No editor or live game.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from '../../../scripts/lib/cxx.mjs';
import { createHash } from 'node:crypto';
import { python } from '../../../scripts/lib/python.mjs';
import { hanRevision } from '../../../tools/pc/world/han-inputs.mjs';
import { Raycaster,Vector3 } from 'three';
import { HAN_BRIDGE_PROFILES,offsetAt } from '../../../src/han-geo.js';
import { H } from '../../../src/hanriver.js';
import { encodeMesh } from '../../../tools/pc/ue-mesh.mjs';
import { stageHan } from '../../../tools/pc/world/han-stage.mjs';
import { source } from '../../../tools/pc/world/han-scene.mjs';

const encoded=new Map();
async function capture(id,tier,entry,category,input,doc) {
  assert.equal(tier,'base');
  assert.equal(category,'prop');
  const parts=[];
  for (const node of doc.getRoot().listNodes()) for (const p of node.getMesh().listPrimitives()) {
    const bytes=encodeMesh(node,p),vertices=bytes.readUInt32LE(4),indices=bytes.readUInt32LE(8);
    const part={sourceNode:node.getName(),vertices,indices};
    encoded.set(part,{
      points:new Float32Array(bytes.buffer,bytes.byteOffset+16,14*vertices),
      faces:new Uint32Array(bytes.buffer,bytes.byteOffset+16+56*vertices,indices),
    });
    parts.push(part);
  }
  return {tier,parts,sourceHash:entry.sha256};
}

const {groups,river}=await stageHan(undefined,{get(){}},capture);
const paint=hanRevision();
const edges=new Map(),tiles=new Map(),names=new Set();
let count=0;
for (const {id,display:[tx,tz,x,y,z],variants} of groups) {
  assert.ok(!names.has(id));
  names.add(id);
  assert.deepEqual([x,y,z],[-50000,50000,0]);
  for (const part of variants[0].parts) {
    const name=part.sourceNode,tag=[tx,tz,name].join();
    assert.equal(part.han,true);
    assert.equal(part.hanSource,paint);
    assert.ok(!tiles.has(tag));
    const payload=encoded.get(part),{points:p,faces}=payload;
    tiles.set(tag,payload);
    for (let i=0;i<p.length;i+=14) {
      assert.ok(Math.abs(p[i])<=50000 && Math.abs(p[i+1])<=50000);
      assert.ok(Math.abs(1-Math.hypot(p[i+3],p[i+4],p[i+5]))<.0001);
      const east=1000*(tx+.5)+p[i+1]*.01,south=1000*(tz+.5)-p[i]*.01;
      if (name==='han-water') {
        assert.ok(Math.abs(p[i+2]-100*river.level)<.01);
        assert.ok(Math.abs(p[i+8]-east)<.002 && Math.abs(p[i+9]-south)<.002);
      } else {
        assert.ok(Math.abs(p[i+9]-river.level)<.0001);
        if (name==='han-bridge-steel')
          assert.ok(Math.abs(p[i+6]-east)<.002 && Math.abs(p[i+7]-p[i+2]*.01)<.001 && Math.abs(p[i+8]-south)<.002);
      }
      // Reconstruct exact coordinates after the last 32-bit conversion.
      for (let axis=0;axis<2;axis++) {
        const end=p[i+axis];
        if (Math.abs(end)!==50000) continue;
        const key=[name,axis,p[i]-(tz+.5)*1e5,p[i+1]+(tx+.5)*1e5,p[i+2]].join();
        edges.set(key,(edges.get(key)??0)|(end>0?1:2));
      }
    }
    for (let i=0;i<faces.length;i+=3) {
      const a=14*faces[i],b=14*faces[i+1],c=14*faces[i+2];
      const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2];
      const r=p[c]-p[a],s=p[c+1]-p[a+1],t=p[c+2]-p[a+2];
      const nx=v*t-w*s,ny=w*r-u*t,nz=u*s-v*r;
      // KWM uses north, east and up, so a front face has the opposite sign.
      assert.ok(nx*p[a+3]+ny*p[a+4]+nz*p[a+5]<0,'Invalid winding in '+id);
      count++;
    }
  }
}
assert.ok(edges.size>0);
for (const [point,sides] of edges) assert.equal(sides,3,'Open river seam '+point);

// Downward ray in browser metres against an indexed tile in UE centimetres.
function surface(x,z,name) {
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const {points:p,faces}=tiles.get([tx,tz,name].join());
  const north=-(z-(tz+.5)*1000)*100,east=(x-(tx+.5)*1000)*100;
  let top=-Infinity;
  for (let i=0;i<faces.length;i+=3) {
    const a=14*faces[i],b=14*faces[i+1],c=14*faces[i+2];
    const x0=p[a],y0=p[a+1],ux=p[b]-x0,uy=p[b+1]-y0,vx=p[c]-x0,vy=p[c+1]-y0;
    const area=ux*vy-uy*vx;
    if (area>=0) continue;
    const u=((north-x0)*vy-(east-y0)*vx)/area,v=(ux*(east-y0)-uy*(north-x0))/area;
    if (u>=0 && v>=0 && u+v<=1) top=Math.max(top,(1-u-v)*p[a+2]+u*p[b+2]+v*p[c+2]);
  }
  return top*.01;
}

const original=source(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
// Compare the actual template after the game's onBeforeCompile hook
// with the bodies supplied to the editor translation. Include Mapo data.
function checkShows() {
  const {lamps,jets,revision}=river.shows;
  assert.equal(revision,paint);
  const rows=[];
  let lines=0;
  function record(x,z,n,m,text) {
    const bytes=Buffer.from(text,'base64'),head=Buffer.alloc(20);
    [x,z,n,m,bytes.length].forEach((v,i)=>head.writeInt32LE(v,4*i));
    rows.push(head,bytes);
    return bytes;
  }
  const originals=new Map();
  const lights=original.group.getObjectByName('han-bridge-lights').geometry;
  const {position,axis,color,uv}=lights.attributes;
  for (let i=0;i<position.count;i+=4) {
    const key=[...position.array.subarray(3*i,3*i+6),...axis.array.subarray(3*i,3*i+3),
      -uv.getX(i),...color.array.subarray(3*i,3*i+3)].join();
    originals.set(key,(originals.get(key)??0)+1);
  }
  for (const [x,z,text] of lamps) {
    const b=record(x,z,0,0,text);
    for (let i=0;i<b.length;i+=44) {
      const key=[...Array.from({length:10},(_,k)=>b.readFloatLE(i+4*k)),...b.subarray(i+40,i+43)].join();
      assert.ok(originals.get(key)>0);
      originals.set(key,originals.get(key)-1);
      ++lines;
    }
  }
  assert.equal(lines*6,lights.index.count);
  const source=original.group.getObjectByName('banpo-rainbow-fountain').geometry;
  const [x,z,n,m,text]=jets;
  const b=record(x,z,n,m,text);
  assert.equal(12*n*m,source.index.count);
  for (let i=0;i<2*(n+1);++i) {
    const base=i*(m+1);
    for (const [k,v] of [source.attributes.position.getX(base),source.attributes.position.getY(base),
      source.attributes.position.getZ(base),source.attributes.aO.getX(base),source.attributes.aO.getY(base)].entries())
      assert.equal(b.readFloatLE(i*20+4*k),v);
  }
  if (!process.argv.includes('--native') && !process.argv.includes('--sanitize')) return;
  const dir=mkdtempSync(join(tmpdir(),'koop-han-'));
  try {
    const src=fileURLToPath(new URL('han-shows.cpp',import.meta.url));
    const exe=join(dir,'check'+(process.platform==='win32'?'.exe':''));
    const file=join(dir,'rows.bin');
    writeFileSync(file,Buffer.concat(rows));
    const flags=process.argv.includes('--sanitize')?
      ['-O1','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer']:['-O3'];
    compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,src,'-o',exe],{stdio:'inherit'});
    execFileSync(exe,[file],{stdio:'inherit'});
  } finally {rmSync(dir,{recursive:true,force:true});}
}

function checkPaint() {
  const digest=text=>createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex');
  const expected=JSON.parse(execFileSync(python,['-B','-c',`
import hashlib, json, re
import prepare, shaders
deck, steel = shaders.han_layers(shaders.HEADER)
stamp = lambda s: hashlib.sha256(s.encode()).hexdigest()
data = shaders.han_code(shaders.HEADER)
water = data[6]
normal = 'vec3(g.x*.16,1.,g.y*.16)'
assert water.count(normal) == 1
wind = water.replace(normal, 'vec3(g.x*.16*uWave,1.,g.y*.16*uWave)')
adapted = shaders.han_sources(shaders.HEADER)
assert 'Waves.rainSlope(' in adapted['HanCurrent']
assert 'mul(Waves.vn(mul(R,RoadTag)' in adapted['HanCurrent']
assert 'g.x*.16f*uWave,1.f,g.y*.16f*uWave' in adapted['HanCurrent']
assert 'repeatAt(' in adapted['HanWaves'] and 'texelFetch' not in adapted['HanWaves']
jet = data[4].split("const jetMat", 1)[1]
source = [re.search(key + r"Shader:\\s*\\x60([^\\x60]+)\\x60", jet)[1] for key in ("vertex", "fragment")]
print(json.dumps([prepare.han_revision(), stamp(deck), stamp(steel), stamp('uniform float uWave;\\n'+wind),
                  *map(stamp, data[7:9]), *map(stamp, source)]))
`],{cwd:new URL('.',import.meta.url),encoding:'utf8'}));
  const deck=original.group.getObjectByName('han-bridge-decks');
  const steel=original.group.children.find(m=>m.isMesh && !m.name);
  const result=[deck,steel].map(mesh=>{
    const input='#include <color_fragment>#include <roughnessmap_fragment>';
    const s={vertexShader:'#include <begin_vertex>',fragmentShader:input,uniforms:{}};
    mesh.material.onBeforeCompile(s);
    const paint=s.fragmentShader.split('#include <color_fragment>\n')[1];
    assert.equal(s.uniforms.riverLevel.value,river.level);
    return digest(paint.replace('#include <roughnessmap_fragment>\n',''));
  });
  const riverShader=original.group.getObjectByName('han-water').material.fragmentShader;
  const show=['han-bridge-lights','banpo-rainbow-fountain'].flatMap(name=>{
    const {vertexShader,fragmentShader}=original.group.getObjectByName(name).material;
    return [digest(vertexShader),digest(fragmentShader)];
  });
  assert.deepEqual([paint,...result,digest(riverShader),...show],expected);
}
let worst=0;
function compare(x,z,name) {
  ray.ray.origin.set(x,500,z);
  const hit=ray.intersectObject(original.group.getObjectByName(name))[0];
  assert.ok(hit,'No reference at '+[x,z]);
  const error=Math.abs(surface(x,z,name)-hit.point.y);
  assert.ok(error<.001,'Over 1 mm away from '+[name,x,z]);
  worst=Math.max(worst,error);
}
try {
  assert.equal(original.waterY,river.level);
  checkPaint();
  checkShows();
  assert.equal(original.bridgeCount,river.bridges);
  for (const [i,b] of HAN_BRIDGE_PROFILES.entries()) {
    const lines=H.railSpans?.[i];
    if (lines) {
      for (const path of lines) {
        const k=Math.floor(path.length/2),[x,z]=path[k-1],[X,Z]=path[k];
        compare(x+(X-x)*.453,z+(Z-z)*.453,'han-bridge-decks');
      }
    } else {
      const d=b.decks[0],s=.5*(d.sa+d.sb),l=offsetAt(b.curve,s)+.13*b.w;
      compare(b.x1+b.ux*s-b.uz*l,b.z1+b.uz*s+b.ux*l,'han-bridge-decks');
    }
  }
  compare(1300,6364,'han-water'); // Seorae inlet in tests/han-reflections.mjs
} finally {original.dispose();}
console.log('[PASS] Han crossings',{bridges:river.bridges,triangles:count,seams:edges.size,maxErrorMM:1000*worst});
