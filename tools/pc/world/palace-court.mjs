// The low-poly steps extend beyond the survey cut. Reuse the web approach
// and garden rectangles, fitting only their stonework to the final slope.
import * as T from 'three';
import { placeHeritage,heritageSites } from '../../../src/landmarks/palace-detail.js';
import { stageHall,hallStep,releaseHall } from '../../../public/palaces/hall.js';
import { palaceGarden } from './landmarks.mjs';
import { stoneBatch } from './palace-paving.mjs';

const mm=x=>Math.round(x*1000)/1000;
const {ry,beds,porS}=palaceGarden;
const local=n=>new T.Matrix4().makeRotationY(-ry).multiply(new T.Matrix4().fromArray(n.getWorldMatrix()));

// Read the foot of the measured flight, including its two endpoints.
// Leave every KHS vertex alone. The garden blocks tuck under its nose.
function toe(survey) {
  let far=-Infinity,left=Infinity,right=-Infinity;
  const p=new T.Vector3(),v=[],faces=[];
  survey.getRoot().listScenes()[0].traverse(n=>{
    for (const prim of n.getMesh()?.listPrimitives()??[]) {
      if (prim.getMaterial()?.getName()!=='MI_SJJ_Stair01a') continue;
      const attr=prim.getAttribute('POSITION'),pose=local(n);
      // Face pairs on the walking line. Ignore narrow bevels, the
      // underside, and the returns on the other three facades.
      const raw=prim.getIndices().getArray();
      const a=new T.Vector3(),b=new T.Vector3();
      for (let i=0;i<raw.length;i+=3) {
        a.fromArray(attr.getElement(raw[i],v)).applyMatrix4(pose);
        if (Math.abs(a.x)>2 || a.z<porS[2] || a.y<.05) continue;
        b.fromArray(attr.getElement(raw[i+1],v)).applyMatrix4(pose);
        p.fromArray(attr.getElement(raw[i+2],v)).applyMatrix4(pose);
        const top=Math.max(a.y,b.y,p.y),nose=Math.max(a.z,b.z,p.z),run=nose-Math.min(a.z,b.z,p.z);
        if (Math.min(a.x,b.x,p.x)>.05 || Math.max(a.x,b.x,p.x)<.05 ||
            top-Math.min(a.y,b.y,p.y)>.0015 || run<.21 || run>.42) continue;
        const tread=faces.find(r=>Math.abs(r.top-top)<.005);
        if (tread) tread.nose=Math.max(tread.nose,nose);
        else faces.push({nose,top});
      }
      for (let i=0;i<attr.getCount();++i) {
        p.fromArray(attr.getElement(i,v)).applyMatrix4(pose);
        if (Math.abs(p.y)>.001 || p.z<porS[3]) continue;
        far=Math.max(far,p.z);
        left=Math.min(left,p.x);
        right=Math.max(right,p.x);
      }
    }
  });
  if (!(Number.isFinite(far) && left<0 && right>0 && right-left<22)) throw Error('Missing survey tread');
  // Centimetres, in the seated garden frame. These samples affect
  // only the rendered walker. Never feed them back into hallStep.
  faces.sort((a,b)=>a.nose-b.nose);
  const flight=faces.map(({nose,top})=>[mm(nose*100),mm(top*100)]);
  if (flight.length<4 || flight.length>32 || Math.abs(faces.at(-1).nose-far)>.025 ||
      faces.some(({nose,top},i)=>i && !(nose>faces[i-1].nose+.21 && nose<faces[i-1].nose+.42 &&
        top<faces[i-1].top-.08 && top>faces[i-1].top-.24))) throw Error('Incomplete measured stair');
  return {far,left,right,flight};
}

export function detachCourt(doc,survey) {
  const low=Math.min(...beds.map(b=>b[0]))-1,high=Math.max(...beds.map(b=>b[1]))+1;
  const rows=new Map(),work=[];
  let removed=0;
  const p=new T.Vector3(),point=[];
  doc.getRoot().listScenes()[0].traverse(n=>{
    for (const prim of n.getMesh()?.listPrimitives()??[]) {
      if (prim.getMaterial()?.getName()!=='stone') continue;
      const attr=prim.getAttribute('POSITION'),pose=local(n),rgb=prim.getAttribute('COLOR_0');
      const indices=prim.getIndices(),raw=indices.getArray(),keep=[];
      for (let i=0;i<raw.length;i+=3) {
        const q=[];
        for (const j of raw.subarray(i,i+3)) {
          p.fromArray(attr.getElement(j,point)).applyMatrix4(pose);
          if (p.x<=low || p.x>=high || p.z<porS[3]) break;
          q.push([mm(p.x),mm(p.z),mm(p.y)]);
        }
        if (q.length!==3) { keep.push(raw[i],raw[i+1],raw[i+2]); continue; }
        ++removed;
        const xs=q.map(r=>r[0]),zs=q.map(r=>r[1]);
        const x=Math.min(...xs),z=Math.min(...zs),w=mm(Math.max(...xs)-x),d=mm(Math.max(...zs)-z);
        if (!w || !d) continue;
        // Quads in the source share one diagonal. Do not infer a missing
        // piece or remove a new ornament if the browser changes its layout.
        const key=[x,z,w,d].join();
        if (!rows.has(key)) rows.set(key,{x,z,w,d,faces:[],col:rgb.getElement(raw[i],[]).slice(0,3)});
        const row=rows.get(key);
        row.faces.push(q);
      }
      if (keep.length!==raw.length) work.push({prim,indices,raw,keep});
    }
  });
  const first=toe(survey),steps=[],kerbs=[],path=[],sides=[];
  for (const block of rows.values()) {
    const {x,z,w,d,faces}=block;
    const corners=new Set(faces.flat().map(([a,b])=>[a,b].join()));
    if (corners.size!==4 || faces.length!==2) throw Error('Irregular court top');
    if (w>.5 && w<1 && d>1) sides.push(block);
    else if (w>first.right-first.left-2 && d<1) steps.push(block);
    else if (w>1 && d>1 && x<0 && x+w>0) path.push(block);
    else if (Math.min(w,d)<.5 && Math.max(w,d)>5) kerbs.push(block);
    else throw Error('Unknown garden stone '+[x,z,w,d]);
  }
  const order=(a,b)=>a.z-b.z;
  path.sort(order);steps.sort(order);sides.sort((a,b)=>a.x-b.x);
  if (steps.length<2 || steps.length>15 || sides.length!==2 || kerbs.length!==beds.length*4 || !path.length ||
      // The web cut leaves one riser face on each rail and no back on the first step.
      removed!==10*(kerbs.length+steps.length)-2+12*sides.length+2*path.length ||
      !(first.far<steps[0].z && path[0].z>first.far+1 && path[0].z<first.far+8))
    throw Error('Incomplete palace landing');
  if (!work.length || work.some(row=>!row.keep.length)) throw Error('Missing museum stone');
  for (const {prim,indices,raw,keep} of work) {
    prim.setIndices(indices.clone().setArray(new raw.constructor(keep)));
  }
  return {removed,first,steps,kerbs,path,sides};
}

// Use the web hall on a placement-only frame to sample its actual return
// to terrain. Clamp the landing under the measured first riser. No render
// geometry is passed to the walker and no game state survives this cook.
export function courtGeometry({court,grade}) {
  const {first,steps,kerbs,path,sides}=court,tiles=[];
  const model=new T.Group();
  const frame=placeHeritage(T,model,heritageSites.seokjojeon[0]);
  frame.rotation.y=0;
  stageHall('seokjojeon',model);
  const probe=new T.Vector3();
  function landing(x,z) {
    const ground=grade(x,z);
    probe.set(0,0,z);
    const y=hallStep(probe,0,z,0,{vy:0},()=>ground);
    return Math.max(ground+.022,Math.min(0,y??ground+.022));
  }
  const corners=[[0,0],[0,1],[1,1],[1,0]];
  function area(x,z,w,d,nx,nz,surface,base,colour,gain,offset=false) {
    if (!(w>.1 && d>.1 && nx>0 && nz>0 && nx*nz<4096)) throw Error('Invalid court block');
    const dx=w/nx,dz=d/nz;
    for (let j=0;j<nz;++j) for (let i=0;i<nx;++i) {
      const bed=corners.map(([u,v])=>{
        // Alternate the long joints. In particular keep the centre
        // of the walking lane on stone, clear of the recessed mortar.
        const stagger=offset && i+u>0 && i+u<nx ? (j%2 ? .25 : -.25) : 0;
        const a=x+dx*(i+u+stagger),b=z+dz*(j+v);
        return [a,surface(a,b)-.024,b,a,b];
      });
      const q=bed.map(([a,y,b],k)=>[a+(.5-corners[k][0])*.009,y+.024,b+(.5-corners[k][1])*.009]);
      const tone=gain*(.93+.065*Math.sin(tiles.length*76+7)+.021*Math.cos(tiles.length*109));
      const vein=.034*Math.sin(tiles.length*39);
      const tint=colour.map((c,k)=>c*tone*(1+(k-1)*vein));
      tiles.push([q,tint,Math.min(...bed.map(p=>p[1]))-base,bed]);
    }
  }
  try {
    const width=first.right-first.left,from=first.far-.036,to=path[0].z;
    area(first.left,from,width,to-from,Math.round(width/.95),Math.round((to-from)/.58),
      landing,.58,steps[0].col,.71,true);
    for (const {x,z,w,d,col} of path) {
      // Retain each source seam. The original flat grid can be several
      // centimetres above the final tile. Seat the slabs on that tile.
      area(x,z,w,d,Math.max(3,Math.round(w/.76)),Math.round(d/.59),
        (a,b)=>b===to?landing(a,b):grade(a,b)+.022,.18,col,.8,true);
    }
    for (let k=0;k<2;++k) {
      const {w,d,col}=sides[k],near=k?first.right:first.left-w;
      area(near,to-d,w,d,1,Math.round(d/.82),
        (a,b)=>landing(a,b)+.28+.26*(to-b)/d,.78,col,.89);
    }
    // Let each long border run through the corner. Shorten the
    // perpendicular return at both ends, avoiding coplanar box tops.
    for (const block of kerbs) {
      const {x,z,w,d,col}=block;
      const horizontal=w>d;
      const match=(a,b)=>Math.abs(a-b)<.001;
      const ends=kerbs.filter(p=>horizontal ?
        p.d>p.w && (match(p.z,z+d/2)||match(p.z+p.d,z+d/2)) && (match(p.x+p.w/2,x)||match(p.x+p.w/2,x+w)) :
        p.w>p.d && (match(p.x,x+w/2)||match(p.x+p.w,x+w/2)) && (match(p.z+p.d/2,z)||match(p.z+p.d/2,z+d)));
      if (ends.length!==2) throw Error('Incomplete bed return');
      const extra=horizontal?ends[0].w:0,trim=horizontal?0:ends[0].d,dx=w+extra,dz=d-trim;
      area(x-extra/2,z+trim/2,dx,dz,horizontal?Math.round(dx/.82):1,horizontal?1:Math.round(dz/.82),
        (a,b)=>grade(a,b)+.18,.48,col,.95);
    }
  } finally { releaseHall(frame); }
  const batch=stoneBatch(tiles.length,true);
  for (const tile of tiles) batch.stone(...tile);
  return batch.finish();
}
