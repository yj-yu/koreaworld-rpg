// Optional metalwork on the actual glass islands in the source GLB.
// No second building, floor plan, placement, texture or ID list.
import { createHash } from 'node:crypto';
import { Document,getBounds,NodeIO } from '@gltf-transform/core';
import { Color,Vector3,Matrix4 } from 'three';
import { PNG } from 'pngjs';
import { windowPanels } from './landmark-panes.mjs';
import { dressEntrance,entranceHardware } from './tower-art.mjs';
import { readModel } from '../gltf.mjs';
import { headerEnd } from '../hero-images.mjs';

// Each sloping shoulder has its own normal. All mullions and sills in a
// tower share a single material and mesh, even on facades with many floors.
function rails(bounds) {
  const points=[],normals=[],colors=[],indices=[];
  function face(a,b,c,d,shade,tint) {
    const start=points.length/3;
    const normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    for (const p of [a,b,c,d]) {
      points.push(...p.toArray());
      normals.push(...normal.toArray());
      if (tint) colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
      else colors.push(.51*shade,.57*shade,.61*shade);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function rail(a,b,front,half,depth,tint,ledge=false) {
    const side=b.clone().sub(a).normalize().cross(front);
    // Keep even corner highlights inside the original bounding box.
    for (const p of [a,b]) for (const k of [0,1,2]) {
      const n=front.getComponent(k),v=p.getComponent(k),margin=Math.abs(side.getComponent(k))*half;
      if (v-margin<bounds.min[k] || v+margin>bounds.max[k]) return;
      if (Math.abs(n)>1e-7)
        depth=Math.min(depth,((n>0?bounds.max[k]-v:v-bounds.min[k])-margin)/Math.abs(n));
    }
    if (depth<(tint ? .022 : .012)) return;
    const edge=(p,t,h)=>p.clone().addScaledVector(side,half*t).addScaledVector(front,h);
    // The ledge runs left to right. Give the sloping cap a rolled lip
    // above a recessed drip, with fewer faces than a vertical post.
    const profile=ledge ? [[-1,0,.15],[-.94,.012,.27],[-.55,.016,.48],[-.52,depth-.005,.86],
      [-.32,depth,1],[.71,depth,.92],[1,0]] :
      tint ? [[-1,0,.047],[-.98,.011,.083],[-.8,.013,.37],[-.79,depth-.005,.82],
      [-.65,depth,1],[.65,depth,.82],[.79,depth-.005,.37],[.8,.013,.083],[.98,.011,.047],[1,0]] :
      [[-1,0,.48],[-.72,depth,1],[.72,depth,.48],[1,0]];
    for (let i=0;i+1<profile.length;i++) {
      const l=profile[i],r=profile[i+1];
      face(edge(a,...l),edge(a,...r),edge(b,...r),edge(b,...l),l[2],tint);
    }
  }
  function append(doc) {
    if (!indices.length) return false;
    const buffer=doc.getRoot().listBuffers()[0];
    const attribute=(type,data)=>doc.createAccessor().setType(type).setBuffer(buffer).setArray(data);
    const name='Window frames (estimated)';
    const mesh=doc.createMesh(name).addPrimitive(doc.createPrimitive()
      .setMaterial(doc.createMaterial(name).setRoughnessFactor(.33).setMetallicFactor(.64))
      .setAttribute('POSITION',attribute('VEC3',Float32Array.from(points)))
      .setAttribute('NORMAL',attribute('VEC3',Float32Array.from(normals)))
      .setAttribute('COLOR_0',attribute('VEC3',Float32Array.from(colors)))
      .setIndices(attribute('SCALAR',Uint32Array.from(indices))));
    doc.getRoot().listScenes()[0].addChild(doc.createNode(name).setMesh(mesh));
    return true;
  }
  return {rail,face,append};
}

// Some kits already have fins, columns and deep spandrels. Index those
// faces once in horizontal cells. A conservative interval test in wall
// space drops concealed strips, including rails hidden by a sloping panel.
function blockers(scene,ledges=false) {
  const cells=new Map();
  const cell=v=>Math.floor(v/6);
  scene.traverse(node=>{
    const transform=new Matrix4().fromArray(node.getWorldMatrix());
    for (const prim of node.getMesh()?.listPrimitives()??[]) {
      const pos=prim.getAttribute('POSITION'),idx=prim.getIndices();
      if (prim.getMode()!==4) continue;
      const vertices=Array.from({length:pos.getCount()},(_,i)=>
        new Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(transform));
      const at=i=>vertices[idx?idx.getScalar(i):i];
      for (let j=0;j<(idx?.getCount()??vertices.length);j+=3) {
        const a=at(j),b=at(j+1),c=at(j+2);
        const lo=Math.min(a.y,b.y,c.y),hi=Math.max(a.y,b.y,c.y);
        if (!ledges && hi-lo<.004) continue;
        const face={a,b,c,lo,hi};
        const left=cell(Math.min(a.x,b.x,c.x)-.65),right=cell(Math.max(a.x,b.x,c.x)+.65);
        const back=cell(Math.min(a.z,b.z,c.z)-.65),front=cell(Math.max(a.z,b.z,c.z)+.65);
        for (let x=left;x<=right;x++) for (let z=back;z<=front;z++) {
          const key=x+','+z;
          if (!cells.has(key)) cells.set(key,[]);
          cells.get(key).push(face);
        }
      }
    }
  });
  if (ledges) return (plan,rail)=>visibleSills(plan.panel,plan.lines,cells,cell,rail);
  return (start,finish,n,draw)=>{
    const hidden=[];
    const along=p=>(p.x-start.x)*n.z-(p.z-start.z)*n.x;
    const depth=p=>(p.x-start.x)*n.x+(p.z-start.z)*n.z;
    for (const {a,b,c,lo,hi} of cells.get(cell(start.x)+','+cell(start.z))??[]) {
      if (lo>=finish.y || hi<=start.y) continue;
      const l=along(a),m=along(b),r=along(c);
      if (Math.min(l,m,r)>.05 || Math.max(l,m,r)<-.05) continue;
      const u=depth(a),v=depth(b),w=depth(c);
      if (Math.max(u,v,w)<.004 || Math.min(u,v,w)>.6) continue;
      const flush=Math.max(u,v,w)-Math.min(u,v,w)<.003 && Math.abs(u-.045)<.003;
      hidden.push([lo-.006,hi+.006,flush]);
    }
    // A vertical mullion can continue behind a short projecting sill
    // without a separate set of vertices per floor. Keep any flush face
    // cut out to avoid two metals fighting at the exact same depth.
    let from=start.y+.012;
    hidden.sort((a,b)=>a[0]-b[0]);
    for (let i=0;i<hidden.length;i++) {
      let [l,r,flush]=hidden[i];
      while (i+1<hidden.length && hidden[i+1][0]<=r) {
        const next=hidden[++i];
        r=Math.max(next[1],r);
        flush||=next[2];
      }
      if (!flush && r-l<1.25 && l>from+.35 && r<finish.y-.35) continue;
      if (l-from>.35) draw(from,l);
      from=Math.max(from,r);
    }
    if (finish.y-.012-from>.35) draw(from,finish.y-.012);
  };
}

function decorate(panel,rail,exposed) {
  const {origin,across,up,front,bays,levels,grid}=panel;
  const at=(x,y)=>origin.clone().addScaledVector(across,x).addScaledVector(up,y);
  if (grid.kind==='residential') {
    for (let col=0;col<bays;col++) {
      const x=(col*4+.5)/(bays*4);
      rail(at(x,0),at(x,1),front,.039,.052);
    }
    for (let row=0;row<levels;row++) {
      const y=Math.max(.064/up.y,(row*grid.pitch+(grid.band-1)/2)/(grid.pitch*levels-1));
      rail(at(0,y),at(1,y),front,.062,.082);
    }
    return;
  }
  // The office kit insets its UVs half a texel at both ends. Place a
  // narrow cap on the painted separator, never on the building corners.
  for (let col=1;col<bays;col++) {
    const x=grid.kind==='civic'?col*8/(bays*8-1):(col*8+.5)/(bays*8);
    const a=at(x,0),b=at(x,1);
    exposed(a,b,front,(lo,hi)=>rail(a.clone().setY(lo),b.clone().setY(hi),front,.032,.045));
  }
}

// Some civic buildings pack a daylight drawing and its night version
// side by side. Both UV sets belong to the source. Read complete painted
// sash lines from the pair without repurposing either UV channel.
function sashPattern(image,left,top,w,h) {
  const {width,data}=image;
  const read=(x,y)=>data.readUIntBE(4*((top+y)*width+left+x),3);
  const half=width/2;
  const colour=read(0,0),lamps=read(half,0);
  const rgb=[colour>>16,(colour>>8)&255,colour&255];
  if (Math.max(...rgb)-Math.min(...rgb)>16 || Math.min(...rgb)<122) return;
  const frame=(x,y)=>read(x,y)===colour && read(x+half,y)===lamps;
  function lines(n,m,hit) {
    const found=[];
    for (let i=0;i<n;i++) {
      let j=0;
      while (j<m && hit(i,j)) j++;
      if (j!==m) continue;
      if (found.at(-1)?.end===i) found.at(-1).end++;
      else found.push({start:i,end:i+1});
    }
    if (found.length<2 || found[0].start!==0 || found.at(-1).end!==n ||
        found.some(line=>line.end-line.start>.11*n)) return [];
    return found.map(line=>1-(line.start+line.end)*.5/n).reverse();
  }
  const rows=lines(h,w,(i,j)=>frame(j,i));
  if (rows.length!==3 || rows[1]<.28 || rows[1]>.47) return;
  const bars=lines(w,h,frame);
  if (!bars.length || bars.length>4 || bars.some((u,i)=>Math.abs(u+bars.at(-1-i)-1)>.025)) return;
  return {bars,rows,colour};
}

export function pairedWindows(node,prim) {
  const mat=prim.getMaterial(),standard=node.getExtras().standardCount;
  const day=mat?.getBaseColorTexture();
  if (mat?.getName()!=='windows' || !Number.isSafeInteger(standard) || standard<=0 ||
      standard%3 || day?.getMimeType()!=='image/png' || day!==mat.getEmissiveTexture() ||
      mat.getBaseColorTextureInfo().getTexCoord()!==0 || mat.getEmissiveTextureInfo().getTexCoord()!==1 ||
      mat.getAlphaMode()!=='OPAQUE' || prim.getMode()!==4) return [];
  const p=prim.getAttribute('POSITION'),uv=prim.getAttribute('TEXCOORD_0'),night=prim.getAttribute('TEXCOORD_1');
  const ix=prim.getIndices(),[width,height]=day.getSize();
  if (!p || !uv || !night || !ix || standard>ix.getCount() || width!==1024 || height!==1024) return [];
  const transform=new Matrix4().fromArray(node.getWorldMatrix());
  const point=i=>new Vector3().fromArray(p.getElement(i,[])).applyMatrix4(transform);
  const pixel=i=>{
    const [u,v]=uv.getElement(i,[]),[x,y]=night.getElement(i,[]);
    const s=Math.round(u*width),t=Math.round(v*height);
    if (Math.abs(s-u*width)>.02 || Math.abs(t-v*height)>.02 ||
        Math.abs(s+width*.5-x*width)>.02 || Math.abs(t-y*height)>.02) return;
    return [s,t];
  };
  let image;
  const panels=[],known=new Map();
  // Only inspect the standard range. The original close range contains
  // sill caps, balcony guards and reveal walls that already have depth.
  for (let j=0;j+5<standard;j+=3) {
    const a=ix.getScalar(j),b=ix.getScalar(j+1),c=ix.getScalar(j+2),d=ix.getScalar(j+5);
    if (ix.getScalar(j+3)!==a || ix.getScalar(j+4)!==c) continue;
    const A=pixel(a),C=pixel(c);
    if (!A || !C) continue;
    const [right,bottom]=A,[left,top]=C,w=right-left,h=bottom-top;
    if (w<16 || w>96 || h<32 || h>96 || left<0 || top<0 || right>width/2 || bottom>height) continue;
    const B=pixel(b),D=pixel(d);
    if (B?.[0]!==right || B[1]!==top || D?.[0]!==left || D[1]!==bottom) continue;
    const key=[left,top,w,h].join('/');
    if (!known.has(key)) {
      image??=PNG.sync.read(Buffer.from(day.getImage()));
      known.set(key,sashPattern(image,left,top,w,h));
    }
    const pattern=known.get(key);
    if (!pattern) continue;
    const origin=point(a),up=point(b).sub(origin),across=point(d).sub(origin);
    if (!(up.y>1.5 && up.y<3.4 && Math.hypot(up.x,up.z)<.012 &&
        Math.abs(across.y)<.012 && across.length()>1 && across.length()<6 &&
        point(c).distanceTo(origin.clone().add(up).add(across))<.015)) continue;
    const front=up.clone().cross(across).normalize();
    panels.push({origin,up,across,front,pattern,start:j});
    j+=3;
  }
  return panels;
}

// Fit the metal return, glazing gasket and front lip to the actual
// painted strips. Separate the cross rail at every stile. The source
// keeps its balcony guards, sill caps and daylight and emissive UVs.
function fitSash({origin,up,across,front,pattern},rail) {
  const W=across.length(),H=up.length(),tint=new Color(pattern.colour);
  const at=(x,y)=>origin.clone().addScaledVector(across,x/W).addScaledVector(up,y/H);
  const bars=pattern.bars.map(x=>Math.min(W-.046,Math.max(.046,x*W)));
  const rows=pattern.rows.map(y=>Math.min(H-.05,Math.max(.05,y*H)));
  for (const [i,x] of bars.entries()) {
    const edge=i===0 || i===bars.length-1;
    rail(at(x,rows[0]+.028),at(x,rows[2]-.028),front,edge ? .042 : .052,.066,tint);
  }
  for (const i of [0,2]) rail(at(.014,rows[i]),at(W-.014,rows[i]),front,.045,.081,tint);
  for (let i=0;i+1<bars.length;i++) {
    const l=bars[i]+.03,r=bars[i+1]-.03;
    if (r-l>.13) rail(at(l,rows[1]),at(r,rows[1]),front,.027,.047,tint);
  }
}

function leveledMaps(node,prim) {
  const count=node.getExtras().standardCount,mat=prim.getMaterial();
  const day=mat?.getBaseColorTexture(),mask=mat?.getEmissiveTexture();
  if (!mat || !prim.getIndices() || !Number.isSafeInteger(count) || count<=0 || count%3 || count>prim.getIndices().getCount() ||
      mat.getName()!==node.getName() || day?.getSize().join('/')!=='256/256' ||
      mask?.getSize().join('/')!=='128/256') return;
  const panels=windowPanels(node,prim).filter(p=>p.grid.kind==='leveled' && p.start+6<=count && p.levels>=2);
  if (!panels.length) return;
  const uv=prim.getAttribute('TEXCOORD_0');
  const image=PNG.sync.read(Buffer.from(day.getImage())),night=PNG.sync.read(Buffer.from(mask.getImage()));
  const rgb=(x,y)=>image.data.readUIntBE(4*(y*image.width+x),3);
  const glow=(x,y)=>night.data.readUIntBE(4*(y*night.width+Math.floor(x/2)),3);
  return {uv,panels,rgb,glow};
}

// Clip occupied spans in the plane of this particular wall. Include
// sloped returns, piers and the tops and undersides of balcony slabs.
function visibleSills(panel,lines,index,cell,rail) {
  const {origin,up,across,front}=panel,axis=across.clone().normalize();
  const end=origin.clone().add(across),span=across.length(),faces=new Set();
  // Millimetre rounding of the source corners can skew the two axes.
  // Use the dual basis for clipping and the original basis for extrusion.
  const height=up.length(),rise=up.clone().normalize();
  const skew=axis.dot(rise),factor=1/(1-skew*skew);
  const range=k=>[cell(Math.min(origin[k],end[k])-.75),cell(Math.max(origin[k],end[k])+.75)];
  const [a,b]=range('x'),[c,d]=range('z');
  for (let x=a;x<=b;x++) for (let z=c;z<=d;z++) {
    for (const f of index.get(x+','+z)??[]) if (f.hi>=origin.y && f.lo<=origin.y+up.y) faces.add(f);
  }
  const local=p=>{
    const delta=p.clone().sub(origin);
    const x=axis.dot(delta),y=rise.dot(delta);
    return new Vector3((x-skew*y)*factor,(y-skew*x)*factor,front.dot(delta));
  };
  function clip(shape,key,edge,sign) {
    const next=[];
    let p=shape.at(-1);
    for (const q of shape) {
      const hit=(q[key]-edge)*sign>=0;
      if (hit!==((p[key]-edge)*sign>=0))
        next.push(p.clone().lerp(q,(edge-p[key])/(q[key]-p[key])));
      if (hit) next.push(q);
      p=q;
    }
    return next;
  }
  for (const f of faces) {
    const shape=clip(clip([local(f.a),local(f.b),local(f.c)],'z',.004,1),'z',1.15,-1);
    if (!shape.length) continue;
    for (const {y,half,hidden,at} of lines) {
      const centre=at*height;
      if (y+half+.025<f.lo || y-half-.025>f.hi) continue;
      const strip=clip(clip(shape,'y',centre-half,1),'y',centre+half,-1);
      if (!strip.length) continue;
      const positions=strip.map(v=>v.x);
      hidden.push([Math.min(...positions)-.008,Math.max(...positions)+.008]);
    }
  }
  for (const {at:row,half,depth,tint,hidden} of lines) {
    const at=x=>origin.clone().addScaledVector(up,row).addScaledVector(axis,x);
    let cursor=.014;
    const stop=span-.014;
    hidden.push([stop,stop]);
    for (const [lo,hi] of hidden.sort((l,r)=>l[0]-r[0])) {
      const to=Math.min(lo,stop);
      if (to>cursor+.32) rail(at(cursor),at(to),front,half,depth,tint,true);
      cursor=Math.max(hi,cursor);
      if (cursor>=stop) break;
    }
  }
}

// Some glazed walls have no painted verticals. On those, keep only
// ledges that are continuous in both the day image and its half-width
// night mask. Use the actual UV endpoints, including half-pixel offsets.
export function paintedSills(node,prim,info=leveledMaps(node,prim)) {
  if (!info) return [];
  const {uv,panels,rgb,glow}=info,plans=[];
  for (const panel of panels) {
    const {grid,indices,origin,up,levels}=panel;
    const {width,height,pitch,band,rail}=grid;
    const [u,v]=uv.getElement(indices[0],[]),[s,t]=uv.getElement(indices[2],[]);
    const from=Math.round(u*width),to=Math.round(s*width),base=(1-v)*height;
    if (to-from<4 || Math.abs(from-u*width)>.01 || Math.abs(to-s*width)>.01) continue;
    const lines=[],low=Math.round(base/pitch);
    for (const offset of rail ? [0,rail] : [0]) {
      const ink=rgb(from,height-1-offset),lamp=glow(from,height-1-offset);
      const half=offset ? .032 : .052,depth=offset ? .047 : .068;
      // Sample the complete span of the separator at every storey.
      for (let j=low;j<low+levels;j++) {
        const k=j*pitch+offset;
        const at=(k+(offset ? .5 : band*.5)-base)/((v-t)*height);
        if (Math.min(at,1-at)*up.y<half+.01) continue;
        const row=height-1-k;
        let solid=true,pane=false;
        for (let x=from;x<to;x++) {
          if (rgb(x,row)!==ink || glow(x,row)!==lamp) { solid=false; break; }
          pane||=rgb(x,row-band)!==ink;
        }
        if (solid && pane) lines.push({y:origin.y+at*up.y,half,depth,tint:new Color(ink),hidden:[],k,at});
      }
    }
    if (lines.length) plans.push({panel,lines});
  }
  return plans;
}

// The leveled kit packs two vertical runs onto the same sheet. A
// standard opening can span just one run or begin several floors up.
// The close range already carries ledges, piers and roof metalwork.
// Lift a separator only when the same solid strip is painted all the
// way up the actual opening with different glass on either side.
export function paintedBars(node,prim,info=leveledMaps(node,prim)) {
  if (!info) return [];
  const {panels,uv,rgb,glow}=info,bars=[];
  for (const {start,grid,indices,origin,up,across,front,levels} of panels) {
    const {height,width,stride,pitch,band}=grid;
    const [u,v]=uv.getElement(indices[0],[]),right=uv.getElement(indices[2],[])[0]*width;
    const left=u*width,first=Math.round((1-v)*height/pitch);
    for (let x=stride*Math.ceil((left+1)/stride);x+2<right;x+=stride) {
      const at=(x+.5-left)/(right-left),length=across.length();
      if (Math.min(at,1-at)*length<.13 || x<1) continue;
      const ink=rgb(x,height-1-first*pitch-band);
      const floor=glow(x,height-1-first*pitch);
      let frame=true;
      for (let row=first;frame && row<first+levels;row++) {
        const bottom=height-1-row*pitch;
        if (glow(x,bottom)!==floor || glow(x+2,bottom)!==floor) { frame=false; break; }
        for (let k=band;k<pitch-1;k++) {
          const y=bottom-k;
          if (rgb(x,y)!==ink || rgb(x-1,y)===ink || rgb(x+2,y)===ink) { frame=false; break; }
        }
      }
      if (!frame) continue;
      const a=origin.clone().addScaledVector(across,at);
      bars.push({a,b:a.clone().add(up),front,tint:new Color(ink),start,at,x});
    }
  }
  return bars;
}

export async function landmarkDetail(id,bytes) {
  if (!id.startsWith('models/heroes/')) return;
  const b=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const head=b.subarray(20,headerEnd(b,b.length)),name=id.slice(id.lastIndexOf('/')+1)+'_water';
  // Cheap negative path for the rest of the national catalogue.
  const sash=id.slice(id.lastIndexOf('/')+1)+'-windows';
  const dual=head.includes(sash) && head.includes('standardCount') && head.includes('TEXCOORD_1');
  const jamsil=id==='models/heroes/lotte-tower' && ['Curtain','Structure','Crown'].every(p=>head.includes('Jamsil_'+p));
  if ((!jamsil && !dual && !head.includes(name)) || !head.includes('emissiveTexture') || head.includes('"uri"')) return;
  const doc=await readModel(b,id),root=doc.getRoot(),[scene]=root.listScenes();
  const allowed=['KHR_mesh_quantization'];
  if (jamsil) allowed.push('EXT_meshopt_compression','KHR_materials_emissive_strength');
  if (root.listExtensionsUsed().some(ext=>!allowed.includes(ext.extensionName)) || root.listScenes().length!==1 || root.listAnimations().length) return;
  const bounds=getBounds(scene),frames=rails(bounds);
  if (jamsil) for (const panel of entranceHardware(root)) dressEntrance(panel,frames);
  let exposed,ledges;
  for (const node of root.listNodes()) for (const prim of node.getMesh()?.listPrimitives()??[]) {
    const mat=prim.getMaterial();
    if (dual && node.getName()===sash)
      for (const piece of pairedWindows(node,prim)) fitSash(piece,frames.rail);
    if (mat?.getName()!==name) continue;
    if (node.getExtras().standardCount!==undefined) {
      const sheet=leveledMaps(node,prim);
      if (!sheet) continue;
      const posts=paintedBars(node,prim,sheet);
      if (!posts.length) for (const plan of paintedSills(node,prim,sheet)) {
        ledges??=blockers(scene,true);
        ledges(plan,frames.rail);
      }
      for (const {a,b,front,tint} of posts) {
        exposed??=blockers(scene);
        exposed(a,b,front,(lo,hi)=>frames.rail(a.clone().setY(lo),b.clone().setY(hi),front,.032,.045,tint));
      }
      continue;
    }
    for (const panel of windowPanels(node,prim)) {
      if (panel.grid.kind!=='residential') exposed??=blockers(scene);
      decorate(panel,frames.rail,exposed);
    }
  }
  // Encode only the extra mesh. The complete tier references the original
  // parts in World.json, including their exact daylight and evening maps.
  const addition=new Document(),target=addition.createScene();
  addition.createBuffer();
  if (!frames.append(addition)) return;
  const check=getBounds(target);
  if (check.min.some((v,i)=>!(v>=bounds.min[i])) || check.max.some((v,i)=>!(v<=bounds.max[i])))
    throw Error('Window frames changed the source bounds');
  const glb=await new NodeIO().writeBinary(addition);
  return {glb,entry:{sha256:createHash('sha256').update(b).update(glb).digest('hex'),license:'CC-BY-SA-4.0',
    credit:'KO-OP (yj-yu/koreaworld-rpg), estimated frames on the original facade'}};
}
