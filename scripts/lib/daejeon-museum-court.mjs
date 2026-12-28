import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {PNG} from 'pngjs';
import {BESPOKE_DIR} from './bespoke-sites.mjs';
import {outward} from './modern-kit.mjs';
import {createLeveled,exportLeveled,hexToLinear} from './leveled-kit.mjs';
import {markHeritageGlb} from './heritage-watermark.mjs';

const root=path.resolve(import.meta.dirname,'../..');


// A raised court, an approach from the south-west and return steps on
// the east. Author the deck and the collision planes in the same frame.
const id='daejeon-museum-of-art';
const height=2.24, round=x=>+x.toFixed(4);
const stepX=[16.9,23.5], stepZ=24.5, steps=13, rise=.156, tread=.4;
const pier=Array.from({length:6},(_,i)=>round(13.6+3.3*i));
const sections=Array.from({length:12},(_,i)=>{
  const a=i<11 ? .8-.068*i : 0;
  return {a,h:round(.09+(height-.09)*Math.min(1,i/10))};
});
function arc({a},r){
  return [round(5-r*Math.sin(a)),round(81-r*Math.cos(a))];
}
const lane=sections.map(q=>[arc(q,58),arc(q,45),q.h]);
// Feather the foot of the approach into the park. At the handrail toe
// the coarse tile sits 10 cm below the entrance datum and the DEM rises.
const lip=[arc({a:.868},58),arc({a:.868},45),-.14];
const crown=lane.at(-2)[0];
const landing=[[-2.4,18],[30.95,18],[30.95,24.5],[14.7,24.5],
  [14.7,36],[5,36],[5,23],crown,[-2.4,crown[1]]];
const plan={lane,lip,landing,sections,stepX,stepZ,steps,rise,tread,height,pier};

function access(base) {
  const [l,r]=stepX, last=round(stepZ+steps*tread);
  const plat=[{pts:landing,slope:[height,0,0]},
    {pts:[[l,stepZ],[r,stepZ],[r,last],[l,last]],slope:[
      round(height-steps*rise),-round(rise/tread),-last,0,0,rise]}];
  function triangle([x,z],b,c,lo,hi) {
    // Interpolate along the normal to the level edge. Each wedge has
    // two gradients, one per triangle of the final walkable mesh.
    const dx=b[0]-x, dz=b[1]-z;
    const t=(hi-lo)/(dx*(c[1]-z)-dz*(c[0]-x));
    const mx=-dz*t, mz=dx*t;
    plat.push({pts:[[x,z],b,c],slope:[lo-mx*x-mz*z,mz,0,mx].map(v=>+v.toFixed(7))});
  }
  const strips=[lip,...lane];
  for(let i=1;i<strips.length;i++){
    const [a,b,h]=strips[i-1], [c,d,k]=strips[i];
    triangle(a,b,c,h,k);
    triangle(c,d,b,k,h);
  }
  const coll=[...base,
    // Front face, suspended porch, raised banner frame and stone supports.
    [2.05,13.72,18.16,18.36,5.72],
    [2.05,13.72,18,23.28,6.05,null,5.53],
    ...pier.map(x=>[x,round(x+.95),23.2,24.15,12.3]),
    [13.6,31.05,23.2,24.15,11.65,null,10.4],
    [20.53,25.42,18,22.19,5.98,null,5.48],
    [17.85,26.8,23.93,24.27,11.2,null,4.87],
    // The gallery lift, the rear stair block, side bench, flags and pines.
    [5.4,13,-34.6,-31.2,15.6],[-18,-13.5,-16.2,-8,9],
    [25.6,29,18.35,19.04,3.11],[-42,-38.6,34.2,34.86,.93],
    [-22.35,-8.1,18.4,22.46,5.4],[-35.93,-28.83,30.15,31.94,.79],[-2.43,-2.05,19.1,23.5,3.29],
    ...[-34.5,-32.25,-30].map(x=>[x-.075,x+.075,31.15,31.3,10.4]),
    [4.94,14.7,35.54,36.05,3.29],[14.25,14.7,24.5,36.05,3.29],
    [14.25,16.9,24.25,24.55,3.29],[23.5,30.95,24.25,24.55,3.29],
    [30.55,30.95,18,24.55,3.29],
    ...[16.94,20.675,23.46].map(x=>[round(x-.07),round(x+.07),24.47,29.79,3.22]),
  ];
  // Three short arcs per rail keep their upper bounds close to the deck.
  for(const [l,r,end] of [[57.58,58,10],[45,45.48,11],[51.48,51.64,9]]){
    for(const [a,b] of [[0,3],[3,6],[6,end]]){
      const s=sections.slice(a,b+1);
      coll.push({pts:[...s.map(p=>arc(p,l)),...s.reverse().map(p=>arc(p,r))],h:round(sections[b].h+1.06)});
    }
  }
  // Looking uphill with a very low pitch used to put the camera inside
  // the upper riser. Only the camera needs the solid stone below the feet.
  const viewWalls=[[l,r,18,stepZ,-1,height],
    [l,r,stepZ,stepZ+tread,-1,round(height-rise)]];
  return {groundOffset:[3.855165,17.2792,0],walkSlope:true,plat,coll,viewWalls,
    viewColl:coll.flatMap((_,i)=>i<coll.length-3?[i]:[])};
}

// Per-strip roughness and metal; lower and upper emission in sRGB. The
// last two columns keep the interior light and the reflected sky distinct.
const palette = [
  [.85,.03,0x000000,0x000000], // stone
  [.26,.12,0x101a24,0x263541], // gallery
  [.29,.14,0x5c4637,0xa6805e], // smaller windows on the old wings
  [.31,.56,0x010306,0x10131a], // aluminium
  [.26,.19,0x372920,0xffca86], // warm lobby
  [.38,.19,0x223042,0xb47b4d], // canopy
  [.42,.23,0x000000,0x6c6050], // fabric
  [.51,.13,0xfad398,0xffefcd], // lamps
  [.85,.02,0x000000,0xa16d48], // pools and stone wash
  [.76,.04,0x0d1219,0x363836], // shaded granite
  [.72,.02,0x070808,0x40382b], // planting
  [.25,.13,0x14212c,0x495b66], // reflection
  [.86,.01,0x000000,0x806042], // stair nosing
  [.31,.16,0x1a2529,0x94745d], // vision band
  [.43,.24,0x070909,0x5d777c], // aluminium close to lamps
  [.26,.16,0x2c251e,0xfde0bb], // upper light
];
function texture(doc,light) {
  const image = new PNG({width:palette.length*4,height:32});
  for(let y=0;y<32;y++) for(let x=0;x<image.width;x++){
    const [r,m,a,b]=palette[x>>2];
    const rgb=light?[16,8,0].map(k=>{
      const u=a>>k&255, v=b>>k&255;
      return Math.round(u+(v-u)*y/31);
    }):[255,Math.round(r*255),Math.round(m*255)];
    image.data.set([...rgb,255],(y*image.width+x)*4);
  }
  return doc.createTexture().setMimeType('image/png').setImage(PNG.sync.write(image));
}
function bakeCourt(wave) {
  const work=fs.mkdtempSync(path.join(os.tmpdir(),'daejeon-dma-'));
  try {
    const script=path.join(root,'scripts/blender/gen_hero_daejeon_museum_of_art.py');
    const source=path.join(work,'plan.json'), output=path.join(work,'surfaces.json');
    fs.writeFileSync(source,JSON.stringify({...plan,wave}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',script,'--',source,output],{stdio:'inherit'});
    return JSON.parse(fs.readFileSync(output,'utf8'));
  } finally { fs.rmSync(work,{recursive:true,force:true}); }
}


// Preserve the existing wing geometry and hand-drawn Korean characters.
// Index each (colour, coating, light) before the shared welder merges vertices.
// Resolve those indices into the final RGB and UV only in the export hook.
async function pack(raw,wave) {
  const {b,d}=createLeveled({flat:'all'});
  const colors=[], lookup=new Map();
  function index(rgb,kind,v) {
    const c=rgb.map(x=>Math.round(x*255));
    const key=[...c,Math.round(255*(kind+.5)/palette.length),Math.round(255*(.5+31*v)/32)];
    const tag=key.join(',');
    if (!lookup.has(tag)) lookup.set(tag,colors.push(key)-1);
    const n=lookup.get(tag);
    return [n&255,(n>>8)&255,n>>16].map(v=>v/255);
  }
  function emit({p,n,i,c,kind,shade,fine},original=false) {
    const vertices=new Map();
    for (let j=0;j<i.length;j+=3) {
      const tri=i.slice(j,j+3);
      let detail=fine;
      if (original) {
        const ext=[0,1,2].map(k=>{
          const t=tri.map(v=>p[3*v+k]);
          return Math.max(...t)-Math.min(...t);
        }).sort((a,b)=>a-b);
        // Keep the original raised name in the distance version too.
        const sign=tri.every(a=>p[a*3]<-5 && p[a*3+1]>=9.1 && p[a*3+1]<=11 &&
          p[a*3+2]>=7.99 && p[a*3+2]<=8.25);
        detail=!sign && (ext[2]<1.58 || ext[1]<.4);
      }
      const dst=(detail?d:b).buckets[0];
      for(const a of tri){
        const key=a*2+Number(detail);
        if(!vertices.has(key)){
          const rgb=original?c.slice(a*3,a*3+3):hexToLinear('#'+c[a]);
          vertices.set(key,dst.pos.length/3);
          dst.pos.push(...p.slice(a*3,a*3+3));
          dst.norm.push(...n.slice(a*3,a*3+3));
          dst.color.push(...index(rgb,kind,shade?.[a]??.47));
        }
        dst.idx.push(vertices.get(key));
      }
    }
  }
  raw.buckets.forEach(({pos,norm,idx,color},kind)=>emit({p:pos,n:norm,i:idx,c:color,kind},true));
  for (const layer of bakeCourt(wave)) emit(layer);
  function finish(doc) {
    const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0];
    const attr=prim.getAttribute('COLOR_0'), rgb=attr.getArray();
    const uv=new Uint8Array(attr.getCount()*2);
    for(let j=0,k=0;k<rgb.length;j+=2,k+=3){
      const [r,g,b,u,v]=colors[rgb[k]+256*rgb[k+1]+65536*rgb[k+2]];
      rgb[k]=r; rgb[k+1]=g; rgb[k+2]=b;
      uv[j]=u; uv[j+1]=v;
    }
    prim.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(attr.getBuffer())
      .setArray(uv).setType('VEC2').setNormalized(true));
    const mat=prim.getMaterial().setRoughnessFactor(1).setMetallicFactor(1)
      .setEmissiveFactor([1,.98,.95]).setEmissiveTexture(texture(doc,true))
      .setMetallicRoughnessTexture(texture(doc,false));
    mat.getMetallicRoughnessTextureInfo().setMinFilter(9729);
    mat.getEmissiveTextureInfo().setMinFilter(9729);
  }
  const dir=path.join(root,'public');
  const s=await exportLeveled({b,d,everyDevice:true,fineMargin:180},id,{root:dir,finish});
  s.bytes=markHeritageGlb(id,path.join(dir,'models/heroes',id+'.glb'));
  console.log(s);
  if(s.full>9282 || s.standard>3282 || s.drawCalls!==1 || s.bytes>658120) throw Error(id+' budget');
}

export async function finishMuseum(raw,site) {
  if(site.id!==id || site.ry!==0) throw Error('Daejeon museum datum');
  const {name,gu,lat,lon,ry,en,enGu,notes}=site;
  await pack(raw,site.wave);
  const glb='models/heroes/'+id+'.glb';
  const hero={id,name,gu,lat,lon,h:18.45,exclusionRadius:57,
    exclusionOutline:outward(site.footprint),kr:1,est:1};
  const meta={id,r:64,far:false,near:1200,pre:300,ev:600,approxFacade:true,approxDims:true,
    emissiveNight:1.2,glb,ry,...access(site.coll),yOff:0};
  const record={hero,demY:49.94,meta,treeClear:[lat,lon,60,'실제 건물 '+name],
    i18n:{[name]:en,[gu]:enGu}};
  const contribution={id,kind:'landmark',name:en+' ('+name+')',files:[glb],license:'CC-BY-SA-4.0',
    attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,
    aiAssisted:true,origin:[lon,lat],notes};
  fs.writeFileSync(path.join(BESPOKE_DIR,id+'.json'),JSON.stringify(record,null,1)+'\n');
  fs.writeFileSync(path.join(root,'contributions/assets',id+'.json'),JSON.stringify(contribution,null,2)+'\n');
}
