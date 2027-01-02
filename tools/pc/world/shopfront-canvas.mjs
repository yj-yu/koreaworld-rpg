// The street mesh is static in KWR1. Read the source folding awning once,
// keep its section profile and let the local material shade the twelve
// strips. No browser mesh, texture, scene or lifetime hook is constructed.
import { Kit } from '../../../public/props/shop-alley-kit.js';
import { AWN,stallAwning } from '../../../public/props/shop-alley-shapes.js';
import { canvasAt } from '../../../public/props/shop-alley-dress.js';
import { siteStreams } from './site-geometry.mjs';

// AWN_SHADER in shop-alley-dress.js hashes the uploaded translation, not
// the tile-local rendering coordinates or the original placement pivot.
const f=Math.fround,fract=x=>x-Math.floor(x);
export function canvasStyle(it,x,z) {
  const h=fract(f(f(Math.floor(f(x)*4)*f(.4219))+f(Math.floor(f(z)*4)*f(.7109))));
  const roll=fract(f(h*f(11.3))),weave=fract(f(h*f(29.7)));
  return {tint:canvasAt(it.x,it.z),open:roll<.5?1:roll<.84?.42+roll*.4:.12,
    weave:weave<.5?0:weave<.82?1:2,straight:fract(f(h*f(53.1)))<.55};
}

const bottom=AWN.top-AWN.drop-AWN.hem;
function pattern(straight) {
  const kit=new Kit(1),rows=[],hems=[],pivots=[];
  // Capture panels before the source duplicates their joins for per-strip
  // colour. Keep front and underside separate as in its middle detail tier.
  stallAwning({
    lv:1,
    face(points,c,_,colours) {
      if(this.ex>2) hems.push({points,c,colours});
      else if(!hems.length) rows.push({points,c,colours});
    },
    box(x0,x1,y0,y1,z0,z1,c) {
      // The wall, roller and hanging cloth hide the back of the roller,
      // the top of either shoulder socket and most of the end rail.
      if(x1-x0>=AWN.L) kit.box(x0,x1,y0,y1,z0,z1,c,z0===0?'k':'lrtf');
      else if(z0===0) kit.box(x0,x1,y0,y1,z0,z1,c,'lrkt');
    },
    rod(a,b,r,n,c) {
      const start=kit.v.length;
      kit.rod(a,b,r,n,c,{smooth:true});
      // The source moves each cloth vertex along the roll. Move both
      // ends of each rigid strut by their pivots instead. Applying the
      // fabric's compression to the tube wall would flatten its section.
      for(let i=start;i<kit.v.length;i++) pivots[i]=(i-start)%4<2?a[2]:b[2];
    },
    cyl() {} // pivot pins
  });
  if(rows.length!==4 || hems.length!==12) throw Error('Changed shop awning profile');
  const {src,idx}=kit.weld();
  const points=Array.from(src,i=>{
    const p=kit.v[i];
    return [p[0],p[1],p[2],0,p.slice(6,9),pivots[i]];
  }),indices=Array.from(idx);
  const joined=new Map();
  function cloth([x,y,z],fade) {
    const key=[x,y,z,fade].map(v=>Math.round(v*1e5)).join(',');
    if(!joined.has(key)) joined.set(key,points.push([x,y,z,fade])-1);
    return joined.get(key);
  }
  function face(p) {
    for(let i=2;i<p.length;i++) indices.push(p[0],p[i-1],p[i]);
  }
  const L=AWN.L*.5;
  for(const {points:row,c,colours} of rows)
    face(row.map(([x,y,z],i)=>cloth([x===-L?-L:L,y,z],colours[i][0]/c[0])));
  // Keep the low-tier scallop count and the middle-tier curl at the tips.
  // A straight hem needs just one quad. The tint alternation and fading
  // are in finish 14 and UV0, so neither case needs extra panel seams.
  for(const {points:p,c,colours} of hems) {
    const low=colours[0][0]/c[0],high=colours.at(-1)[0]/c[0];
    if(straight) {
      const z=p[0][2],y=bottom+.012;
      face([cloth([-L,y,z],low),cloth([L,y,z],low),
        cloth([L,p.at(-1)[1],z],high),cloth([-L,p.at(-1)[1],z],high)]);
      break;
    }
    const tip=p[2].map((v,i)=>(v+p[3][i])*.5);
    face([cloth(p[0],low),cloth(tip,low),cloth(p.at(-3),low),
      cloth(p.at(-2),high),cloth(p.at(-1),high)]);
  }
  return {points,indices};
}

const flat=pattern(true),scalloped=pattern(false);
const patternOf=it=>it.straight?flat:scalloped;
export function canvasMesh(items,ox,oz) {
  let vertices=0,faces=0;
  for(const it of items) {
    const {points,indices}=patternOf(it);
    vertices+=points.length;
    faces+=indices.length/3;
  }
  const part=siteStreams(vertices,faces),{pos,col,norm,uv,finish,idx}=part;
  let vertex=0,q=0;
  for(const it of items) {
    const {points,indices}=patternOf(it),start=vertex;
    const {nx,nz,open}=it,w=it.width/AWN.L;
    for(const [a,b,d,fade,metal,pivot=d] of points) {
      const u=a*w,y=b+AWN.drop*(1-open)*Math.min(1,Math.max(0,(pivot-.06)/.94));
      const v=d-(pivot>.94?.94:pivot>.1?pivot-.06:0)*(1-open);
      const p=vertex*3,t=vertex*2;
      pos[p]=it.x-ox+nz*u+nx*v;
      pos[p+1]=it.y+y;
      pos[p+2]=it.z-oz-nx*u+nz*v;
      col.set(metal??it.tint,p);
      if(fade) {
        uv[t]=12*(a/AWN.L+.5);
        uv[t+1]=fade;
        finish[t]=14;
        finish[t+1]=it.weave;
      }
      vertex++;
    }
    for(const i of indices) idx[q++]=i+start;
  }
  // The fold changes the surface slopes, especially on partially rolled
  // cloth and arms. Derive normals from the final local triangles.
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
    const u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2];
    const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;
    // A welded rod has two triangles on each side. Each side contributes
    // once to a corner normal, regardless of its width or diagonal.
    const metal=finish[2*idx[i]]===0;
    const unit=metal?1/Math.hypot(X,Y,Z):1;
    const offDiagonal=i+(i%6===0?1:2);
    for(let j=i;j<i+3;j++) {
      const k=3*idx[j];
      const weight=metal && j!==offDiagonal?unit*.5:unit;
      norm[k]+=X*weight;norm[k+1]+=Y*weight;norm[k+2]+=Z*weight;
    }
  }
  for(let i=0;i<norm.length;i+=3) {
    const l=Math.hypot(norm[i],norm[i+1],norm[i+2]);
    if(!(l>0)) throw Error('Invalid folding awning normal');
    norm[i]/=l;norm[i+1]/=l;norm[i+2]/=l;
  }
  return part;
}
