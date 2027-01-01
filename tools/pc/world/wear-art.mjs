// The browser's worn street furniture (public/app-ext/prop-wear.js) as an
// optional tier over the plain coloured models. The browser works wear out for
// every pixel. Here the same map and the same rules are painted once into a few
// repeating pictures, one per kind of surface, and laid on every model in
// metres. Dust on ledges and dirt round the foot go into the colours of the
// corners. All models of one kind are worn alike: the browser varies each.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Document,NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
import { readModel } from '../gltf.mjs';

const root=new URL('../../../public/',import.meta.url);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const step=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const SEED=.4; // a little under the middle of what the browser gives each prop: the same rust spot comes back every metre
// Kept in step with public/app-ext/rooftops.js by tests/pc-tree-art.mjs: plastic, cloth and clay wear but never rust, lit fronts stay clean.
export const SOFT=/awning|canopy-|alley-bags|recycling|foam|umbrella|basin|crate|spring-rider|onggi|shade|playground|pallet|broom|squeegee|dustpan|wet-floor|chock|wedge|mat-|tile|watering|stool|school-yard|planter/;
export const CLEAN=/convenience-front|church-cross|glass-canopy|lantern|parking-lot|pitch-|turf|fountain/;

// What a colour is made of, as in the browser's shader. Colours are linear.
export function surfaceOf([r,g,b]) {
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),sat=(hi-lo)/(hi+1e-4);
  if (g>=r*1.04 && r>=b*1.6) return 'leaf';
  const share={
    dark:1-step(.015,.06,hi),
    zinc:(1-step(.16,.32,sat))*step(-.004,.012,b-r)*step(.1,.2,hi)*(1-step(.7,.85,hi)),
    stone:(1-step(.22+.2*hi,.4+.2*hi,sat))*step(0,.02,r-b)*step(.1,.2,hi),
    wood:r>=g*1.2 && g>=r*.4 && g>=b*1.25 ? 1-step(.4,.5,hi) : 0
  };
  share.paint=1-Math.max(share.dark,share.zinc,share.stone,share.wood);
  return Object.entries(share).sort((a,b)=>b[1]-a[1])[0][0];
}

// One picture covers 1.11 m across and twice that up, so that the long streaks
// of rain (half as many repeats up the wall, twice across) close at its edges.
const W=512,H=1024,PER=.9,BRIGHT=1.12;
let map;
async function wearMap() {
  if (!map) {
    const {data,info}=await sharp(readFileSync(new URL('textures/prop_wear.webp',root))).removeAlpha().raw().toBuffer({resolveWithObject:true});
    if (info.width!==512 || info.height!==512) throw Error('Unexpected wear map');
    map=(u,v,k)=>data[((v&511)*512+(u&511))*3+k]/255;
  }
  return map;
}
const byte=v=>Math.round(255*clamp(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055));
const pictures=new Map();
// Colour is a factor on the paint under it; rust is therefore as dark as the paint lets it be.
async function picture(kind,rust) {
  const key=kind+(rust?'':'-soft');
  if (pictures.has(key)) return pictures.get(key);
  const w=await wearMap(),colour=Buffer.alloc(W*H*3),finish=Buffer.alloc(W*H*3);
  const stone=+(kind==='stone'),zinc=+(kind==='zinc'),paint=+(kind==='paint'),dark=+(kind==='dark');
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
    const grime=w(x,y,2),early=w(x,y,0),i=(y*W+x)*3;
    const run=w(x*2+128,y>>1,1)*(1-dark); // the browser keeps streaks to upright faces; on flat ones they pass for dirt
    const mottle=grime-.5;
    let c=[1,1,1].map(v=>v*(1+mottle*(.32+.5*stone+.14*zinc)));
    const k=run*(.1+.34*stone+.16*SEED);
    c=c.map((v,j)=>mix(v,v*[.5,.47,.43][j],k));
    const share=rust?(.006+.03*SEED*SEED)*(paint+zinc*.08):0,sound=1-early+(.5-grime)*.035,line=Math.sqrt(share);
    const bare=share?1-step(line-.022,line+.004,sound):0,halo=share?1-step(line,line*1.6+.01,sound):0;
    c=c.map((v,j)=>mix(v,v*[.86,.66,.5][j],halo*.55*(1-bare)));
    c=c.map((v,j)=>mix(v,mix([.36,.16,.08][j],[.14,.08,.05][j],grime),bare*.92));
    for (let j=0;j<3;j++) colour[i+j]=byte(c[j]/BRIGHT);
    finish[i]=255;
    finish[i+1]=Math.round(255*clamp(mix(.8*(1+mottle*.55+.25*run),1,bare)));
    finish[i+2]=Math.round(255*(1-bare));
  }
  const png=b=>sharp(b,{raw:{width:W,height:H,channels:3}}).png().toBuffer();
  const made={colour:await png(colour),finish:await png(finish)};
  pictures.set(key,made);
  return made;
}

// Cut every triangle at the given heights, so that dirt can end there.
const FOOT=[.04,.3,.65];
function* cut(corners) {
  let open=[corners];
  for (const h of FOOT) {
    const next=[];
    for (const poly of open) for (const side of [1,-1]) {
      const out=[];
      for (let i=0;i<poly.length;i++) {
        const a=poly[i],b=poly[(i+1)%poly.length],da=side*(a[1]-h),db=side*(b[1]-h);
        if (da>=0) out.push(a);
        if (da*db<0) {const t=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*t));}
      }
      if (out.length>2 && !(side<0 && poly.every(p=>p[1]>=h))) next.push(out);
    }
    open=next;
  }
  for (const poly of open) for (let i=2;i<poly.length;i++) yield [poly[0],poly[i-1],poly[i]];
}

export async function wornProp(id,bytes) {
  const name=id.slice(id.lastIndexOf('/')+1);
  if (CLEAN.test(name) || name.startsWith('tree-') || !id.startsWith('models/') || id.startsWith('models/heroes/')) return;
  const source=await readModel(bytes,id),soft=SOFT.test(name),sets=new Map();
  source.getRoot().listScenes()[0].traverse(node=>{
    const m=node.getWorldMatrix();
    for (const prim of node.getMesh()?.listPrimitives()??[]) {
      const mat=prim.getMaterial(),P=prim.getAttribute('POSITION'),N=prim.getAttribute('NORMAL'),C=prim.getAttribute('COLOR_0');
      if (!mat || !P || !N || !C || mat.getAlphaMode()!=='OPAQUE' || mat.getBaseColorTexture() || mat.listExtensions().length) throw Error('Not a plain coloured prop');
      const f=mat.getBaseColorFactor(),index=prim.getIndices()?.getArray()??Array.from({length:P.getCount()},(_,i)=>i);
      const flip=m[0]*(m[5]*m[10]-m[6]*m[9])-m[4]*(m[1]*m[10]-m[2]*m[9])+m[8]*(m[1]*m[6]-m[2]*m[5])<0;
      const corner=i=>{
        const p=P.getElement(i,[]),n=N.getElement(i,[]),c=C.getElement(i,[]);
        const at=[0,1,2].map(k=>m[k]*p[0]+m[4+k]*p[1]+m[8+k]*p[2]+m[12+k]);
        const up=[0,1,2].map(k=>m[k]*n[0]+m[4+k]*n[1]+m[8+k]*n[2]),l=Math.hypot(...up)||1;
        return [...at,...up.map(v=>v/l),c[0]*f[0],c[1]*f[1],c[2]*f[2]];
      };
      for (let t=0;t<index.length;t+=3) {
        let tri=[0,1,2].map(k=>corner(index[t+k]));
        if (flip) tri=[tri[0],tri[2],tri[1]];
        const kind=surfaceOf([6,7,8].map(k=>(tri[0][k]+tri[1][k]+tri[2][k])/3));
        const plain=kind==='leaf',skin=plain?'plain':kind==='dark'?'dark':kind;
        const key=[skin,mat.getRoughnessFactor(),mat.getMetallicFactor(),mat.getDoubleSided()].join('/');
        if (!sets.has(key)) sets.set(key,{skin,mat,index:[],rows:[],seen:new Map()});
        const set=sets.get(key);
        // the axis that the face looks along decides how the picture lies on it
        const [a,b,c]=tri,e=[0,1,2].map(k=>b[k]-a[k]),g=[0,1,2].map(k=>c[k]-a[k]);
        const face=[e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]].map(Math.abs);
        const flat=face[1]>Math.max(face[0],face[2]),east=face[0]>face[2];
        for (const piece of (plain?[tri]:cut(tri))) for (const v of piece) {
          const [x,y,z,nx,ny,nz]=v,l=Math.hypot(nx,ny,nz)||1;
          const uv=flat?[x,z]:east?[z+.37,y+.21]:[x,y];
          let rgb=v.slice(6);
          if (!plain) {
            const ledge=step(.6,.85,ny/l),stone=+(kind==='stone');
            const low=(1-step(.02,.65,y))*step(-.9,-.4,y);
            rgb=rgb.map(q=>q*BRIGHT);
            const grey=(rgb[0]*.3+rgb[1]*.59+rgb[2]*.11)*1.12+.012,fade=kind==='paint'?.102+.1*ledge:0;
            rgb=rgb.map((q,k)=>mix(q,grey,fade));
            rgb=rgb.map((q,k)=>mix(q,[.27,.25,.22][k],ledge*.31*(1-.5*stone)));
            rgb=rgb.map((q,k)=>mix(q,mix(q*[.42,.37,.31][k],[.085,.07,.055][k],.45),low*.72*.75));
          }
          const row=[x,y,z,nx/l,ny/l,nz/l,uv[0]*PER,1-uv[1]*PER/2,...rgb.map(q=>clamp(q))],id=row.map(q=>Math.round(q*1e5)).join();
          let at=set.seen.get(id);
          if (at===undefined) {at=set.rows.length;set.rows.push(row);set.seen.set(id,at);}
          set.index.push(at);
        }
      }
    }
  });
  if (![...sets.values()].some(s=>s.skin!=='plain')) return;
  const doc=new Document(),buffer=doc.createBuffer(),mesh=doc.createMesh(name),textures=new Map();
  const texture=(key,image)=>{
    if (!textures.has(key)) textures.set(key,doc.createTexture(key).setMimeType('image/png').setImage(image));
    return textures.get(key);
  };
  for (const [key,{skin,mat,rows,index}] of [...sets].sort(([a],[b])=>a<b?-1:1)) {
    const out=doc.createMaterial(key).setDoubleSided(mat.getDoubleSided()).setMetallicFactor(mat.getMetallicFactor()).setRoughnessFactor(mat.getRoughnessFactor());
    if (skin!=='plain') {
      const {colour,finish}=await picture(skin,!soft);
      out.setBaseColorTexture(texture(skin,colour)).setMetallicRoughnessTexture(texture(skin+' finish',finish))
        .setRoughnessFactor(Math.min(1,mat.getRoughnessFactor()/.8));
    }
    const set=(type,from,size)=>doc.createAccessor().setType(type).setBuffer(buffer).setArray(Float32Array.from(rows.flatMap(r=>r.slice(from,from+size))));
    mesh.addPrimitive(doc.createPrimitive().setMaterial(out)
      .setAttribute('POSITION',set('VEC3',0,3)).setAttribute('NORMAL',set('VEC3',3,3))
      .setAttribute('TEXCOORD_0',set('VEC2',6,2)).setAttribute('COLOR_0',set('VEC3',8,3))
      .setIndices(doc.createAccessor().setType('SCALAR').setBuffer(buffer).setArray(Uint32Array.from(index))));
  }
  doc.createScene().addChild(doc.createNode(name).setMesh(mesh));
  const glb=await new NodeIO().writeBinary(doc);
  return {glb,entry:{sha256:createHash('sha256').update(glb).digest('hex'),license:'CC-BY-SA-4.0',
    credit:'KO-OP street furniture, wear map after Poly Haven (CC0)'}};
}
