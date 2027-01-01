// Recessed windows on the existing Namdaemun-ro hotel. Use this shell only
// at close range. The streamed model keeps all collisions, shops and roof.
// Street references:
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro_and_Aloft_Seoul_Myeongdong_by_night.jpg
// https://www.marriott.com/en-us/hotels/selmo-aloft-seoul-myeongdong/photos/
// The Overture polygon confirms the corner and approximate height (88 m).
// Replacing the outline itself would cover three neighbouring parcels.
// Bay counts on hidden returns, dimensions, colours and light levels are
// estimates. The amber lighting follows the street photo.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, lstatSync, existsSync, realpathSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';
import { Color, ShapeUtils, Vector2, Vector3 } from 'three';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';
import { hotelWindows } from './lib/aloft-windows.mjs';

const id='aloft-myeongdong', name='알로프트 서울 명동';
const path='models/heroes/'+id+'.glb';
const read=p=>readFileSync('public/'+p);
const {abs,hypot,round}=Math;
const bays=[0,1,0,0,0,0,0,0,1,2,0,3,4,1,1,2,1,2];
export function frontage(){
  const tile=decodeChunk(read('chunks/c_0_0.bin'));
  const matches=tile.buildings.filter(b=>b.pts.length===2*bays.length && b.k===3 &&
    abs(b.h-87.8)<.02 && hypot(b.pts[0]-346.4,b.pts[1]-456.8)<.02);
  assert.equal(matches.length,1,'review hotel parcel');
  const [{pts,h}]=matches,n=pts.length/2;
  const ring=Array.from({length:n},(_,i)=>[pts[2*i],pts[2*i+1]]);
  const [x,z]=[0,1].map(j=>ring.reduce((s,p)=>s+p[j],0)/n);
  const edges=ring.map(([u,v],i)=>{
    const [a,b]=ring[(i+1)%n], w=hypot(a-u,b-v);
    return {i,u:u-x,v:v-z,w,dx:(a-u)/w,dz:(b-v)/w,count:bays[i]};
  });
  const dem=heightAt(x,z);
  return {x,z,dem,h:+h.toFixed(1),edges};
}

// Simple lowercase lettering in the two photographed positions. The north
// approach is visible in the street photograph and the south end in the
// hotel gallery. No emblem or campaign design is embedded in the model.
function hotelName(face,p,i,w,coords){
  const oval=(a,b)=>Array.from({length:16},(_,n)=>{
    const t=n*Math.PI/8;
    return [.336+a*Math.cos(t),.339+b*Math.sin(t)];
  });
  const glyphs=[
    // a
    [[ [.464,0],[.647,0],[.647,.47],[.597,.607],[.456,.693],[.225,.693],
      [.045,.621],[.105,.482],[.253,.546],[.394,.546],[.463,.49],[.463,.424],
      [.254,.424],[.096,.38],[.017,.286],[.017,.139],[.09,.028],[.215,-.013],
      [.35,-.013],[.464,.066] ],
     [[.462,.299],[.462,.202],[.35,.133],[.245,.133],[.184,.179],[.184,.243],[.251,.292]]],
    [[[0,0],[.18,0],[.18,.99],[0,.99]]],
    [oval(.336,.355),oval(.158,.2).reverse()],
    // f
    [[[.098,0],[.279,0],[.279,.539],[.467,.539],[.467,.683],[.279,.683],
      [.279,.774],[.328,.842],[.492,.842],[.492,.988],[.279,.988],
      [.152,.915],[.098,.794],[.098,.683],[0,.683],[0,.539],[.098,.539]]],
    // t
    [[[.234,0],[.448,0],[.448,.151],[.329,.151],[.28,.2],[.28,.539],
      [.448,.539],[.448,.683],[.28,.683],[.28,.881],[.098,.811],
      [.098,.683],[0,.683],[0,.539],[.098,.539],[.098,.159],[.143,.062]]],
  ];
  const size=i===17?1.32:1.5,centre=i===17?w*.455:w*.5;
  const width=g=>Math.max(...g[0].map(v=>v[0]));
  const gap=.082,total=size*(glyphs.reduce((a,g)=>a+width(g),0)+4*gap);
  let pen=centre+total/2;
  const light=coords('letters');
  for(const rings of glyphs){
    const vertices=rings.flat();
    const [outline,...holes]=rings.map(r=>r.map(([a,b])=>new Vector2(a,b)));
    const at=([a,b],d)=>p(pen-a*size,85.83+(b-.5)*size,d);
    for(const tri of ShapeUtils.triangulateShape(outline,holes))
      face(tri.map(n=>at(vertices[n],.527)),light);
    for(const ring of rings)for(let j=0;j<ring.length;j++){
      const a=ring[j],b=ring[(j+1)%ring.length];
      face([at(a,.339),at(b,.339),at(b,.527),at(a,.527)],0xa6b4c4);
    }
    pen-=size*(width(rings)+gap);
  }
}

export async function makeHotel(site){
  const {image,coords}=await hotelWindows();
  const {edges,h}=site;
  const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene();
  doc.getRoot().setDefaultScene(scene);
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  const atlas=doc.createTexture('Hotel interior light').setMimeType('image/png').setImage(image);
  const scale=320;
  const batch=(label,rough,metal)=>({
    name:id+'-'+label,
    mat:doc.createMaterial(label).setRoughnessFactor(rough).setMetallicFactor(metal),
    lookup:new Map(),pos:[],norm:[],cols:[],day:[],night:[],idx:[],
  });
  const stone=batch('limestone',.68,.04), glass=batch('bays',.388,.115);
  glass.mat.setExtras({receiveShadow:true}).setBaseColorTexture(atlas).setEmissiveTexture(atlas).setEmissiveFactor([1,1,1]);
  glass.mat.getEmissiveTextureInfo().setTexCoord(1);
  const tints=new Map();
  function face(points,paint){
    const b=Array.isArray(paint)?glass:stone;
    const [a,u,v]=points.map(p=>new Vector3(...p));
    const normal=u.sub(a).cross(v.sub(a)).normalize();
    assert.ok(normal.lengthSq()>.99);
    const dir=normal.toArray().map(v=>round(v*127));
    const ids=points.map((p,j)=>{
      const xyz=p.map(v=>round(v*scale));
      const uv=b===glass ? paint[j] : null;
      const key=xyz.join()+'|'+dir.join()+'|'+(uv?uv.join():paint);
      if(b.lookup.has(key)) return b.lookup.get(key);
      const k=b.pos.length/3;
      b.lookup.set(key,k);
      b.pos.push(...xyz);
      b.norm.push(...dir);
      if(uv){
        b.day.push(round(uv[0]*65535),round(uv[1]*65535));
        b.night.push(round((uv[0]+.5)*65535),round(uv[1]*65535));
      }else{
        if(!tints.has(paint))tints.set(paint,new Color(paint).toArray().map(c=>round(255*c)));
        b.cols.push(...tints.get(paint));
      }
      return k;
    });
    assert.equal(new Set(ids).size,points.length);
    b.idx.push(ids[0],ids[1],ids[2]);
    if(ids.length===4)b.idx.push(ids[0],ids[2],ids[3]);
  }

  // Only five centimetres separate the south return and the next block.
  // Keep the existing inset wall up to the neighbouring eaves, at 7.41 m.
  const partyWall=7.86;
  const ivory=0xc8bcb0, ash=0xbeb2a5, joint=0x796e64;
  const lining=0x443b36, sill=0x998878, bronze=0x52453c;
  const podium=21.32, crown=79.36, floors=15;
  const pitch=(crown-podium)/floors;
  const point=(i,y,d)=>{
    const n=edges.length,a=edges[(i+n-1)%n],b=edges[i%n];
    const t=d/(1+a.dx*b.dx+a.dz*b.dz);
    return [b.u+(a.dz+b.dz)*t,y,b.v-(a.dx+b.dx)*t];
  };
  for(const {i,w,count} of edges){
    // The same mitre, evaluated at both depths, closes the curved corner
    // without adding an opaque copy of the building underneath.
    function p(t,y,d){
      const a=point(i,y,d),b=point(i+1,y,d),f=t/w;
      return [a[0]+f*(b[0]-a[0]),y,a[2]+f*(b[2]-a[2])];
    }
    function panel(l,r,b,t,d,c){
      face([p(l,b,d),p(l,t,d),p(r,t,d),p(r,b,d)],c);
    }
    function band(b,t,d,c){panel(0,w,b,t,d,c);}
    function ledge(l,r,y,back,front,c){
      face([p(l,y,back),p(r,y,back),p(r,y,front),p(l,y,front)],c);
    }
    function jamb(x,b,t,back,front,c){
      face([p(x,b,back),p(x,t,back),p(x,t,front),p(x,b,front)],c);
    }
    function cornice(y,t,d,c,inner=.19){
      ledge(0,w,y,d,inner,bronze);
      band(y,t,d,c);
      ledge(0,w,t,inner,d,ash);
    }
    const front=i>=11||i===9;
    const depth=.283;

    if(!count || !front){
      // The narrow light stone service riser stays below the existing roof.
      // Avoid extending the hotel cornices across the adjoining stair shafts.
      const base=i===8 ? partyWall : 4.92;
      band(base,h-.04,.086,i===5||i===8?0xaa9b90:ash);
      if(w>1.5){
        for(let j=1;j<23;j++)band(4.94+j*3.56,4.986+j*3.56,.106,0x998c81);
        for(let x=.95;x<w-.1;x+=2.1)panel(x-.026,x+.026,base,h-.14,.11,joint);
        band(h-.46,h-.1,.125,ivory);
      }
      if(!count)continue;
      for(let j=0;j<floors;j++){
        const y=podium+j*pitch;
        panel(w*.44,w*.57,y+1.1,y+2.7,.139,coords('pane'+((j*7+i)%16)));
      }
      continue;
    }

    const unit=w/count;
    // A continuous wash goes behind the first row of openings. Cut out
    // the original apertures instead of overlaying an illuminated strip.
    const sections=[[4.86,podium,2],[podium,podium+pitch,0]];
    for(let j=1;j<floors;j+=3)
      sections.push([podium+j*pitch,Math.min(crown,podium+(j+3)*pitch),2]);
    sections.push([crown,crown+pitch,0],[crown+pitch,h,2]);
    for(let j=0;j<count;j++){
      const l=j*unit,r=l+unit,centre=(l+r)/2;
      const half=unit*(i===9||i===11 ? .228 : .307);
      const a=centre-half,b=centre+half;
      const base=(i===9||i===11)&&j===0 ? partyWall : 4.86;
      function cladding(x0,x1,y,Y){
        for(const [lo,hi,k] of sections){
          const f=Math.max(y,lo),g=Math.min(Y,hi);
          if(g-f<.005)continue;
          const uv=coords('graze'+k,(r-x0)/unit,(r-x1)/unit,(hi-f)/(hi-lo),(hi-g)/(hi-lo));
          panel(x0,x1,f,g,lo>=crown?depth+.035:depth,uv);
        }
      }
      cladding(l,a,base,h-.035);
      cladding(b,r,base,h-.035);
      jamb(a,base,crown,depth,.063,lining);
      jamb(b,base,crown,.063,depth,joint);
      jamb(a,crown,h-.06,depth+.035,.063,lining);
      jamb(b,crown,h-.06,.063,depth+.035,joint);
      function window(y,Y,key,d=depth){
        ledge(a,b,y,.062,d,sill);
        panel(a,b,y,Y,.064,coords(key));
        ledge(a,b,Y,d,.062,lining);
      }
      // Keep the top and two bottom rows visually connected even from the
      // opposite pavement. Light comes from individual occupied rooms.
      let prev=podium;
      for(let k=0;k<floors;k++){
        const y=podium+.74+pitch*k,Y=y+2.18;
        const seed=(i*31+j*29+k*17+k*k*7+j*k*3+7)%101;
        const pane=seed<27?seed%5:seed<38?5+seed%2:7+seed%9;
        cladding(a,b,prev,y);
        window(y,Y,'pane'+pane);
        if(k<2)panel(a,b,y-.084,y,depth+.014,
          k===0?coords('lip'):coords('graze0',.38,.62,.65,.61));
        prev=Y;
      }
      cladding(a,b,prev,crown);
      cladding(a,b,crown,crown+1.84);
      const hall=i===17 || i===15 ? (j===1?0:3) : i===11?1:(i+j*3+1)%4;
      window(crown+1.84,crown+4.95,'hall'+hall,depth+.035);
      panel(a,b,crown+1.753,crown+1.84,depth+.052,coords('lip'));
      panel(a,b,crown+4.95,crown+5.045,depth+.052,coords('lip'));
      cladding(a,b,crown+4.95,h-.035);
      // Lower double-height windows, amber reveals and the entrance lintel.
      prev=base;
      for(const [y,Y,k] of [[Math.max(5.52,base+.14),9.31,0],[10.48,14.69,1],[16.17,19.84,2]]){
        cladding(a,b,prev,y);
        const lower=k===2 && i>14 ? 3 : (i+j*3+k)%4;
        window(y,Y,'hall'+lower);
        prev=Y;
      }
      cladding(a,b,prev,podium);
      // Split uplights flank the two lower rows over the entrance.
      if(i===12 || (i===15 && j===1) || i===13){
        const span=a-l,axis=l===0?span/2:l;
        const width=l===0?span*.45:span*.92;
        for(const [lo,hi] of [[5.28,9.815],[10.035,14.91]]){
          panel(axis-width,axis+width,lo,hi,depth+.017,coords('graze3'));
          panel(axis-.052,axis+.052,lo,hi-.42,depth+.039,coords('cove'));
          panel(axis-.11,axis+.11,lo-.065,lo+.025,.447,bronze);
          ledge(axis-.11,axis+.11,lo+.025,.306,.447,coords('soffit'));
          ledge(axis-.11,axis+.11,lo-.065,.447,.306,joint);
        }
      }
      panel(a,b,podium+2.92,podium+2.99,depth+.014,coords('lip'));
    }

    // Three thin, continuous warm outlines. The glow is baked into the
    // adjoining surfaces and falls away above each lower ledge.
    cornice(podium-.33,podium,.43,coords('rim'));
    cornice(crown-.25,crown,.47,coords('rim'));
    const signed=i===17 || i===11;
    band(crown+5.045,h-.57,depth+.06,coords(signed?'halo':'graze1'));
    cornice(h-.57,h-.31,.49,coords('rim'));
    band(h-.31,h-.043,depth+.057,ivory);
    band(h-.21,h-.135,depth+.065,coords('lip'));
    if(signed)hotelName(face,p,i,w,coords);
    // Shopfronts below 4.8 m are part of the original street. Project only
    // their canopies, leaving the doors and approach paths untouched.
    if(i===12||i===15){
      const outer=i===12?1.04:.81,n=Math.max(3,round(w/1.38));
      cornice(4.89,5.23,outer,bronze);
      band(4.943,5.027,outer+.018,coords('cove'));
      band(5.087,5.217,outer+.009,sill);
      jamb(0,4.89,5.23,.19,outer,bronze);
      jamb(w,4.89,5.23,outer,.19,bronze);
      for(let k=0;k<n;k++){
        const l=w*k/n,r=w*(k+1)/n,x=(l+r)/2,y=(outer+.21)/2;
        ledge(l+.013,r-.013,4.877,outer-.065,.21,coords('under'));
        ledge(x-.118,x+.118,4.861,y+.098,y-.098,coords('soffit'));
      }
    }
  }

  for(const b of [stone,glass]){
    assert.ok(b.pos.every(v=>abs(v)<32768) && b.pos.length/3<65536);
    const attr=(values,type='VEC3')=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(values);
    const prim=doc.createPrimitive().setMaterial(b.mat)
      .setIndices(attr(new Uint16Array(b.idx),'SCALAR'))
      .setAttribute('POSITION',attr(new Int16Array(b.pos)))
      .setAttribute('NORMAL',attr(new Int8Array(b.norm)).setNormalized(true));
    if(b===glass){
      for(const [idx,uv] of [b.day,b.night].entries()){
        assert.equal(uv.length,b.pos.length*2/3);
        prim.setAttribute('TEXCOORD_'+idx,attr(new Uint16Array(uv),'VEC2').setNormalized(true));
      }
    }else prim.setAttribute('COLOR_0',attr(new Uint8Array(b.cols)).setNormalized(true));
    scene.addChild(doc.createNode(b.name).setScale([1/scale,1/scale,1/scale])
      .setMesh(doc.createMesh(b.name).addPrimitive(prim)));
  }
  await MeshoptEncoder.ready;
  const io=new NodeIO().registerExtensions([KHRMeshQuantization,EXTMeshoptCompression])
    .registerDependencies({'meshopt.encoder':MeshoptEncoder});
  const result=watermarkGlbBuffer(await io.writeBinary(doc),path);
  assert.ok(result.tris<6200 && result.bytes<144*1024);
  return result;
}


async function install(){
  const anchor=frontage();
  const {x,z,dem,h}=anchor;
  const hotel=await makeHotel(anchor);
  const o=JSON.parse(read('chunks/manifest.json')).origin;
  const definition={
    id, name, gu:'중구', inline:true,
    lat:+(o.lat-z/o.kz).toFixed(11), lon:+(o.lon+x/o.kx).toFixed(11),
    ry:0, h, r:23, near:680, pre:170, ev:380, far:false,
    approxDims:true, approxFacade:true, emissiveNight:1.32, glb:path, coll:[],
  };
  const updates=new Map([[path,Buffer.from(hotel.buffer)]]);
  function edit(file,change){
    const source=read(file).toString();
    const content=JSON.parse(source);
    const encode=()=>JSON.stringify(content,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
      source.startsWith('{\n')?2:undefined).replaceAll('"__NEG_ZERO__"','-0')+(source.endsWith('\n')?'\n':'');
    assert.equal(encode(),source,'refusing to reformat '+file);
    change(content);
    updates.set(file,Buffer.from(encode()));
  }
  edit('data/landmarks-meta.json',data=>{
    const prior=data.meta.filter(m=>m.id===id || m.glb===path || m.name===name);
    assert.ok(!prior.length || prior.length===1 && prior[0].id===id && prior[0].glb===path);
    if(prior.length) Object.assign(prior[0],definition);
    else data.meta.push(definition);
  });
  edit('data/world-static.json',data=>{
    assert.ok(!data.heroLandmarks.some(m=>m.id===id || m.name===name));
    data.landmarkDemY[id]=+dem.toFixed(5);
  });
  const dict='i18n/en.json', en=read(dict).toString(), english='Aloft Seoul Myeongdong';
  const text=JSON.parse(en)[name] ? en :
    en.replace(/\n}(\n?)$/, ',\n  '+JSON.stringify(name)+': '+JSON.stringify(english)+'\n}$1');
  assert.equal(JSON.parse(text)[name],english);
  updates.set(dict,Buffer.from(text));
  const changed=[...updates].filter(([p,b])=>!existsSync(resolve('public',p))||!b.equals(read(p)));
  if(process.argv.includes('--check')){
    assert.deepEqual(changed.map(([p])=>p),[],'rebuild the hotel');
  }else if(process.argv.includes('--write')){
    for(const [p] of changed){
      const file=resolve('public',p);
      assert.equal(realpathSync(dirname(file)),dirname(file),'need a private directory for '+p);
      if(!existsSync(file) && p===path) continue;
      const stat=lstatSync(file);
      assert.ok(realpathSync(file)===file && stat.isFile() && stat.nlink===1,'need a private copy of '+p);
    }
    for(const [p,b] of changed) writeFileSync(resolve('public',p),b);
  }
  console.log(english,{x,z,dem,h,bytes:hotel.buffer.length,tris:hotel.tris,changed:changed.map(([p])=>p)});
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) await install();
