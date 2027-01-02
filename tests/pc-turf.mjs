// Original grass prototypes and collision filters, one native placement
// implementation. --visit checks live and inspection KWRs in isolation.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {inflateSync} from 'node:zlib';
import {NodeIO} from '@gltf-transform/core';
import {PerspectiveCamera,Quaternion,Vector3} from 'three';
import {ChunkCollider,fillGridIdx} from '../src/streamer.js';
import {encodeChunk} from '../src/chunk-format.js';
import {groundcover,groundcoverGroups,tileGround} from '../tools/pc/world/groundcover.mjs';
import {turfMask,turfBytes,turfSide,turfStep,publishTurf} from '../tools/pc/world/turf.mjs';
import {parkLawn} from '../tools/pc/world/park-lawn.mjs';

const path=name=>fileURLToPath(new URL(name,import.meta.url));
const temp=mkdtempSync(join(tmpdir(),'koop-turf-')),tool=join(temp,'turf');
const opts=new Set(process.argv.slice(2));
const plain={tx:0,tz:0,manifest:{},coll:new ChunkCollider(),roads:[],blocked:()=>false,
  heightAt:()=>0,coverAt:()=>2,avoid:[]};
const raw=text=>{
  const bytes=inflateSync(Buffer.from(text,'base64'),{maxOutputLength:turfBytes});
  assert.equal(bytes.length,turfBytes);
  return bytes;
};
const cell=(bytes,x,z)=>{
  const k=Math.floor(z/turfStep)*turfSide+Math.floor(x/turfStep);
  return bytes[k>>2]>>(k%4*2)&3;
};

async function clearance() {
  const empty={neighbour:()=>null};
  const pack=async field=>raw(await publishTurf(field,0,0,empty));
  const s=tileGround(plain);
  assert.deepEqual(s.cover,groundcover(plain));
  assert.deepEqual(s.turf,tileGround(plain).turf);
  assert.equal(tileGround(plain,false).turf,undefined);
  for (const c of [0,3,4,6,8,9,10,11,13,14,15,16,32,34])
    assert.equal(turfMask({...plain,coverAt:()=>c}),undefined);
  for (const c of [1,12]) {
    const field={...plain,coverAt:()=>c};
    assert.equal(turfMask(field),undefined);
    const packed=await pack(turfMask(field,{tufts:[{x:327,z:21}]}));
    assert.equal(cell(packed,327,21),1);
    assert.equal(cell(packed,331,21),0);
  }
  const pages=[{road:{pos:[10,0,10,710,1,710,710,1,714],idx:[0,1,2]}}];
  const test={...plain,pages,coverAt:(x,z)=>x<105?3:z>711?5:2,
    roads:[{pts:[[100,196],[970,196]],c:9,w:4}],
    avoid:[{x:820,z:440,r:5.5}],blocked:(x,z,r)=>x<220+r && z<140+r};
  const packed=await pack(turfMask(test));
  assert.equal(turfBytes,15625);
  assert.equal(cell(packed,358,358),0);
  assert.equal(cell(packed,530,290),2); // within the road AABB but clear
  assert.equal(cell(packed,830,730),2);
  for (let i=0;i<turfSide;i++) for (let j=0;j<turfSide;j++) {
    const x=i*turfStep+2,z=j*turfStep+2;
    if (!cell(packed,x,z)) continue;
    assert(x>106 && (x>=222 || z>=142));
    assert(Math.abs(z-196)>=4 || x>970);
    assert(Math.hypot(820-x,440-z)>=7.5);
    if (x<710) assert(z<x-4 || z>x+4);
  }
  assert.equal(turfMask({...plain,heightAt:(x,z)=>x+z}),undefined);
  const ring=new Set();
  const source={neighbour:(i,j)=>{
    assert(i>=-1 && i<=2 && j>=-1 && j<=2 && (i<0 || i>1 || j<0 || j>1));
    ring.add(i+','+j);
    if (i===-1 && !j) return encodeChunk(-1,0,[],[{c:3,w:12,flags:0,pts:[-10,62,80,62]}]);
  }};
  const lake={pos:[100,10,100,180,11,100,100,12,140],idx:[0,1,2]};
  assert.equal(await publishTurf(undefined,0,0,source,lake),undefined);
  assert(!ring.size);
  const original=await pack(s.turf.slice());
  const margin=raw(await publishTurf(s.turf,0,0,source,lake));
  assert.equal(ring.size,12);
  assert.equal(cell(margin,66,62),0);
  assert.equal(cell(margin,66,90),cell(original,66,90));
  assert.equal(cell(margin,110,110),0);
  assert.equal(cell(margin,166,134),cell(original,166,134));
  console.log('[PASS] Legacy placements unchanged, land classes, bare ground, woods, shoreline, paths, slopes, stops and diagonal paving');
}

function fixture() {
  const nv=101*101,ni=6*100*100,b=Buffer.alloc(16+56*nv+ni*4);
  b.write('KWM1');b.writeUInt32LE(nv,4);b.writeUInt32LE(ni,8);b.writeUInt32LE(14,12);
  for (let i=0;i<nv;i++) {
    const x=i%101,z=Math.floor(i/101),p=16+i*56;
    b.writeFloatLE(-z*1000,p);b.writeFloatLE(x*1000,p+4);
    b.writeFloatLE(100*(.5*x+Math.sin(z*.22)*4+.55*((x+z)%2)),p+8);
  }
  const idx=new Uint32Array(ni);
  fillGridIdx(idx,100,100,(x,z)=>(x+z)%2===0);
  for (let j=0;j<ni;j++) b.writeUInt32LE(idx[j],16+56*nv+4*j);
  return b;
}

function native(mesh,mask,[tx,tz],[x,,z],park) {
  const argv=[tx,tz,Math.round(x/turfStep)*turfStep,Math.round(z/turfStep)*turfStep].map(String);
  if(park) argv.push('park');
  const result=spawnSync(tool,argv,{input:Buffer.concat(park?[mask,park,mesh]:[mask,mesh]),maxBuffer:4*1024*1024});
  if (result.status===2 || result.status===3) return;
  assert.equal(result.status,0,result.stderr.toString());
  const [summary,...rows]=result.stdout.toString().trim().split('\n').map(l=>l.split(' ').map(Number));
  assert.equal(summary[0],rows.length);assert(rows.length<=1524+(park?1188:0));
  return {rows,us:summary[1],bytes:summary[2]};
}

async function shapes() {
  const models={};
  await groundcoverGroups(async(id,tier,entry,category,bytes)=>{
    const doc=await new NodeIO().readBinary(bytes);
    const geom=doc.getRoot().listMeshes()[0].listPrimitives()[0];
    const p=geom.getAttribute('POSITION').getArray();
    const long=+(id==='nature/hill-grass');
    const indices=geom.getIndices().getArray();
    assert.equal(indices.length,long?117:108);
    const vertices=[];
    for (let i=0;i<p.length;i+=3) vertices.push(new Vector3(-p[i+2],p[i],p[i+1]));
    const uv=geom.getAttribute('TEXCOORD_0').getArray();
    assert.equal(uv.length,vertices.length*2);
    models[long]={vertices,indices,uv};
    return {tier};
  });
  return models;
}

function terrainAt(mesh) {
  const offset=16+mesh.readUInt32LE(4)*56,h=i=>mesh.readFloatLE(24+56*i)/100;
  return (x,z)=>{
    const i=Math.floor(x/10),j=Math.floor(z/10),a=j*101+i;
    const u=x/10-i,v=z/10-j;
    const A=h(a),B=h(a+1),C=h(a+101),D=h(a+102);
    if (mesh.readUInt32LE(offset+24*(j*100+i)+8)===a+102)
      return u>v?A*(1-u)+B*(u-v)+D*v:A*(1-v)+C*(v-u)+D*u;
    return u+v<=1?A*(1-u-v)+B*u+C*v:D*(u+v-1)+B*(1-v)+C*(1-u);
  };
}

function verify(models,mesh,mask,output,view) {
  const H=terrainAt(mesh),up=new Vector3(0,0,1);
  const pos=new Vector3(),direction=new Vector3(),rot=new Quaternion(),tilt=new Quaternion();
  let tested=0,roots=0,tris=0,inView=0,short=0,inside=0,projected=0;
  const smooth=(a,b,x)=>{
    const f=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return f*f*(3-2*f);
  };
  let cam;
  if (view) {
    cam=new PerspectiveCamera(view.verticalFov,view.aspect,.1,2000);
    cam.position.fromArray(view.position);cam.quaternion.fromArray(view.quaternion);cam.updateMatrixWorld();
  }
  for (const [x,z,y,dx,dz,angle,span,tall,limit,phase,kind,long] of output.rows) {
    assert.equal(cell(mask,x,z),kind);
    assert(phase>=0 && phase<6.284);
    if (kind===2) assert.equal(long,0);
    assert(Math.abs(dx)+Math.abs(dz)<=.5801 && H(x,z)-y>-.0001);
    tilt.setFromUnitVectors(up,direction.set(dz,-dx,1).normalize());
    rot.setFromAxisAngle(up,angle).premultiply(tilt);
    const {vertices,indices,uv}=models[long],screen=[];
    let above=0;
    for (const [i,p] of vertices.entries()) {
      pos.set(p.x*span,p.y*span,p.z*tall).applyQuaternion(rot);
      const X=x+pos.y,Z=z-pos.x,lift=y+pos.z-H(X,Z);
      if (p.z<0) {
        roots++;
        assert(lift<.0001,'floating root '+lift);
      } else if (lift>.005) above++;
      assert.equal(Math.floor(X/turfStep),Math.floor(x/turfStep),'crossed east cell');
      assert.equal(Math.floor(Z/turfStep),Math.floor(z/turfStep),'crossed south cell');
      if (cam) {
        // Still frame, dry weather. Sum the projected area of whole
        // blades above ground before occlusion, as a draw cost estimate.
        const d=Math.hypot(X-cam.position.x,Z-cam.position.z);
        const show=smooth(4.8,6.4,d)*(1-smooth(.7*limit,limit,d));
        const h=Math.max(0,p.z*tall);
        const sway=show*uv[i*2]*(.0055+.084*h)*Math.sin(phase+(135*X-270*Z)*Math.PI/500);
        const top=y+pos.z-(1-show)*(h+.04);
        const east=X+.52*sway,south=Z-.82*sway;
        assert.equal(Math.floor(east/turfStep),Math.floor(x/turfStep),'wind entered another cell');
        assert.equal(Math.floor(south/turfStep),Math.floor(z/turfStep),'wind entered another cell');
        const point=new Vector3(east,top,south).project(cam);
        point.visible=top>H(east,south);
        screen.push(point);
      }
      tested++;
    }
    assert(above,'buried source clump');
    if (cam) {
      for (let i=0;i<indices.length;i+=3) {
        const a=screen[indices[i]],b=screen[indices[i+1]],c=screen[indices[i+2]];
        if ((!a.visible && !b.visible && !c.visible) || [a,b,c].some(p=>Math.abs(p.z)>1) ||
            ['x','y'].some(k=>Math.max(a[k],b[k],c[k])< -1 || Math.min(a[k],b[k],c[k])>1)) continue;
        projected+=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/8;
      }
      const d=Math.hypot(x-cam.position.x,z-cam.position.z);
      if (d>=limit || d<=4.8) continue;
      inside++;
      const p=pos.set(x,y+.1,z).project(cam);
      if (p.z>1 || p.z< -1 || Math.abs(p.x)>1 || Math.abs(p.y)>1) continue;
      inView++;if (!long) short++;
    }
    tris+=indices.length/3;
  }
  assert(tris<=1524*39);
  return {tested,roots,tris,inside,inView,short,projectedPct:Math.round(projected*100000)/1000};
}

function checkNative(models) {
  const mesh=fixture(),mask=Buffer.alloc(turfBytes,255);
  const result=native(mesh,mask,[5,-11],[500,5,500]);
  const flat=Buffer.from(mesh);
  for (let i=0;i<10201;i++) flat.writeFloatLE(0,24+i*56);
  assert.equal(native(flat,mask,[5,-11],[500,5,500]).rows.length,1524);
  // The alternating ridges on this fixture remove 133 unsuitable sites.
  assert.equal(result.rows.length,1391);
  assert(result.bytes<70000);
  const stats=verify(models,mesh,mask,result);
  assert(stats.roots>40000);
  const damaged=Buffer.from(mesh);
  damaged.writeUInt32LE(32,16+10201*56+8);
  assert.equal(native(damaged,mask,[5,-11],[500,5,500]),undefined);
  const other=Buffer.from(mesh);
  other.writeFloatLE(-100000,16);
  assert.equal(native(other,mask,[5,-11],[500,5,500]),undefined);
  assert.equal(native(mesh,mask.subarray(1),[5,-11],[500,5,500]),undefined);
  assert.equal(native(mesh,mask,[5,-11],[-60,5,500]).rows.length,0);
  console.log('[PASS] Two source GLBs, diagonal terrain, moving density bands, shared corners,',
    stats.roots,'grounded roots,',result.bytes,'bytes per active source field');
}

const parkAt=(mask,x,z)=>{
  const k=Math.floor(x)+1000*Math.floor(z);
  return !!((mask[k>>3]>>(k&7))&1);
};
function lawn(models,mesh,text,tile,eye) {
  const bytes=inflateSync(Buffer.from(text,'base64'),{maxOutputLength:125000});
  assert.equal(bytes.length,125000);
  const field=Buffer.alloc(turfBytes),H=terrainAt(mesh),up=new Vector3(0,0,1);
  const {rows,us}=native(mesh,field,tile,eye,bytes);
  assert.ok(rows.length>0 && rows.length<=1188);
  assert.deepEqual(native(mesh,field,tile,eye).rows,[]);
  assert.deepEqual(native(mesh,field,tile,eye,bytes).rows,rows);
  let roots=0,close=0;
  for(const [x,z,y,dx,dz,angle,span,tall,limit,,kind,long] of rows) {
    assert.equal(kind,4);assert.equal(long,0);
    assert(parkAt(bytes,x,z) && y<=H(x,z)+.0401 && y>=H(x,z)+.0219);
    const rot=new Quaternion().setFromAxisAngle(up,angle).premultiply(
      new Quaternion().setFromUnitVectors(up,new Vector3(dz,-dx,1).normalize()));
    for(const p of models[0].vertices) {
      const q=new Vector3(p.x*span,p.y*span,p.z*tall).applyQuaternion(rot);
      const u=x+q.y,v=z-q.x;
      if(p.z<0) {
        assert(y+q.z<=H(u,v)+.0401);
        roots++;
      }
      for(const d of [-.022,.022]) {
        assert.equal(Math.floor(u+d),Math.floor(x));
        assert.equal(Math.floor(v+d),Math.floor(z));
      }
    }
    if(Math.hypot(x-eye[0],z-eye[2])<Math.min(limit,4.8)) close++;
  }
  assert.ok(close>0);
  console.log('[PASS] Park grass',tile,{rows:rows.length,close,roots,us,base64:text.length});
  return bytes;
}
function checkLawn(models) {
  const runs=[{x0:480,x1:520,z0:480,z1:520}],clear=[{x:502,z:501,r:1}];
  const road={pos:Float32Array.of(495,0,482,495,0,520,497,0,520),idx:Uint32Array.of(0,1,2)};
  const options={tx:0,tz:0,runs,clear,paving:[{road,local:true}],
    street:[{asset:'models/park-bench',location:[-49000,50400,1]}]};
  const text=parkLawn(options);
  assert.equal(parkLawn({...options,runs:[]}),undefined);
  assert.equal(parkLawn(options),text);
  const bytes=lawn(models,fixture(),text,[0,0],[500,5,500]);
  assert.ok(!parkAt(bytes,496,516) && parkAt(bytes,498,516));
  assert.ok(!parkAt(bytes,502,501) && !parkAt(bytes,504,490));
  assert.ok(!parkAt(bytes,520,495) && parkAt(bytes,519,495));
}

function parkSamples(models,dir) {
  for(const [tx,tz,x,z] of [[27,106,723,746],[207,224,268,602],[180,275,418,927]]) {
    const file=join(dir,tx+'_'+tz),{layout}=JSON.parse(readFileSync(file+'.json'));
    const parts=sections(readFileSync(file+'.kwr'));
    const {mesh}=parts.find(({kind,mesh:q})=>kind===0 && q.readFloatLE(16)===0 && q.readFloatLE(20)===0);
    lawn(models,mesh,layout.parkLawn,[tx,tz],[x,0,z]);
  }
}

function sections(bytes) {
  assert.equal(bytes.toString('ascii',0,4),'KWR1');
  let p=16;
  const out=[];
  for (let i=0;i<bytes.readUInt32LE(12);i++) {
    const kind=bytes.readUInt32LE(p),len=bytes.readUInt32LE(p+4),mesh=bytes.subarray(p+8,p+8+len);
    p+=8+len;
    assert.equal(mesh.toString('ascii',0,4),'KWM1');
    if (kind<=2) out.push({kind,mesh});
  }
  assert.equal(p,bytes.length);
  return out;
}

// Independently project the actual packaged road and water triangles
// onto all allowed planting cells. No reliance on the worker's face list.
function verifyFootprints(parts,mask) {
  const xs=[],zs=[],r=1.98;
  let checked=0;
  for (const {kind,mesh} of parts) {
    if (!kind) continue;
    const at=16+56*mesh.readUInt32LE(4),n=mesh.readUInt32LE(8);
    for (let k=0;k<n;k+=3) {
      for (let q=0;q<3;q++) {
        const off=16+56*mesh.readUInt32LE(at+(k+q)*4);
        xs[q]=mesh.readFloatLE(off+4)/100;
        zs[q]=-mesh.readFloatLE(off)/100;
      }
      const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
      if (x0>1000 || x1<0 || z0>1000 || z1<0) continue;
      checked++;
      for (let z=Math.max(2,4*Math.floor(z0/4)+2);z<=Math.min(z1+r,998);z+=4)
        for (let x=Math.max(2,4*Math.floor(x0/4)+2);x<=Math.min(x1+r,998);x+=4) {
          if (x+r<x0 || z+r<z0 || !cell(mask,x,z)) continue;
          const apart=xs.some((a,i)=>{
            const b=(i+1)%3,u=xs[b]-a,v=zs[b]-zs[i],pad=r*(Math.abs(u)+Math.abs(v));
            const d=xs.map((e,j)=>u*(zs[j]-z)-v*(e-x));
            return Math.min(...d)>pad || Math.max(...d)< -pad;
          });
          assert(apart,'surface '+kind+' occupies grass cell '+x+','+z);
        }
    }
  }
  assert(checked>0);
  return checked;
}

async function visit(models) {
  const {buildRegion,liveRegions}=await import('../tools/pc/world/region.mjs');
  const dir=join(temp,'visit'),queue=liveRegions(),utc=Date.parse('2026-09-12T14:00:00+09:00');
  const survey=process.argv.find(a=>a.startsWith('--survey='));
  const cameras=survey?JSON.parse(readFileSync(join(survey.slice(9),'Index.json'))).views:[];
  const current=(tx,tz)=>JSON.parse(readFileSync(join(dir,tx+'_'+tz+'.json'))).layout;
  try {
    for (const [place,tx,tz,x,z] of [['ulsan',210,244,179,909],['gyeongbuk',197,192,745,185]]) {
      const view=cameras.find(v=>v.place===place)?.camera;
      const where=view?.position??[x,0,z];
      const {inputs}=await buildRegion(tx,tz,dir,true,null,utc);
      assert(inputs.includes('tools/pc/world/turf.mjs'));
      const layout=current(tx,tz),mask=raw(layout.turf);
      const parts=sections(readFileSync(join(dir,tx+'_'+tz+'.kwr')));
      const checked=verifyFootprints(parts,mask);
      const land=parts.filter(({kind})=>kind===0);
      assert.equal(land.length,9);
      const {mesh}=land.find(({mesh:q})=>q.readFloatLE(16)===0 && q.readFloatLE(20)===0);
      const plan=native(mesh,mask,[tx,tz],where);
      assert(plan?.rows.length>0);
      const stats=verify(models,mesh,mask,plan,view);
      const fallback=layout.instances.filter(row=>['nature/lawn','nature/hill-grass'].includes(row.asset));
      assert(fallback.length && fallback.length<=4096);
      console.log('[PASS]',place,{grid:layout.turf.length,ms:plan.us/1000,instances:plan.rows.length,checked,...stats});
      await queue.build(0,0,dir,utc);
      await queue.build(tx,tz,dir,utc);
      assert.equal(current(tx,tz).turf,layout.turf);
    }
  } finally {await queue.stop();}
}

try {
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O2','-Wall','-Wextra','-Wshadow','-Werror',
    ...opts.has('--sanitize')?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[],
    '-I',path('../apps/unreal/Source/KOOPWorld/Public'),path('./pc-turf.cpp'),'-o',tool],{stdio:'inherit'});
  execFileSync(tool,[],{stdio:'inherit'});
  await clearance();
  const models=await shapes();
  checkNative(models);
  checkLawn(models);
  for(const flag of opts) if(flag.startsWith('--parks=')) parkSamples(models,flag.slice(8));
  if (opts.has('--visit')) await visit(models);
} finally {rmSync(temp,{recursive:true,force:true});}
