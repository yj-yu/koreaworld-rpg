// PC scenery only. Trace the original water/bed intersection, or the signed
// land-cover channel where water is painted on the regional ground mesh.
// These small illustrative models do not change navigation, physics or saves.
import { hash } from '../../../public/hanriver/banks.js';
import { surfaceAt } from '../surface.mjs';
import { toUE } from '../ue-mesh.mjs';

const width=1000;
const cm=n=>Math.round(n*100)/100;
const away=(x,z)=>x<0 || z<0 || x>=width || z>=width;

// Conservative metre cells, filled by scanline instead of one large box per
// triangle. A diagonal bridge must not clear the entire meadow beneath it.
function obstacles(scene,existing) {
  const flags=new Uint8Array(width*width);
  function span(z,l,r) {
    const a=Math.max(0,Math.floor(l)),b=Math.min(width,Math.floor(r)+1);
    if (a<b && z>=0 && z<width) flags.fill(1,z*width+a,z*width+b);
  }
  function box(x,z,pad) {
    for (let j=Math.floor(z-pad);j<=z+pad;j++) span(j,x-pad,x+pad);
  }
  scene.traverse(node=>{
    if (!/^(?:road_|wall_|shop_|glass_|KP_)/.test(node.getName())) return;
    for (const prim of node.getMesh()?.listPrimitives()??[]) {
      const p=prim.getAttribute('POSITION').getArray(),idx=prim.getIndices().getArray();
      for (let i=0;i<idx.length;i+=3) {
        const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
        const low=Math.max(0,Math.floor(Math.min(p[a+2],p[b+2],p[c+2])));
        const high=Math.min(width-1,Math.floor(Math.max(p[a+2],p[b+2],p[c+2])));
        if (high<low) continue;
        const min=Math.min(p[a],p[b],p[c]),max=Math.max(p[a],p[b],p[c]);
        if (min>=width || max<0) continue;
        if (high-low<4 || max-min<4) {
          for (let j=low;j<=high;j++) span(j,min,max);
          continue;
        }
        for (let j=low;j<=high;j++) {
          let l=Infinity,r=-Infinity;
          for (let d=0;d<3;d++) {
            const v=d===0?a:d===1?b:c,w=d===0?b:d===1?c:a;
            const x=p[v],z=p[v+2],dz=p[w+2]-z;
            if (z>=j && z<=j+1) { l=Math.min(l,x); r=Math.max(r,x); }
            if (!dz) continue;
            for (let e=j;e<=j+1;e++) {
              const t=(e-z)/dz;
              if (t<0 || t>1) continue;
              const cut=x+(p[w]-x)*t;
              l=Math.min(l,cut); r=Math.max(r,cut);
            }
          }
          span(j,l,r);
        }
      }
    }
  });
  for (const {location:[north,east],id} of existing) box(east/100,-north/100,id?4:1.1);
  const {tile,shore}=scene.getExtras();
  if (shore?.origin) box(shore.origin[0],shore.origin[2],4);
  else if (tile?.[0]===5 && tile[1]===-8) box(318,410,4);
  return (x,z,pad)=>{
    if (away(x,z)) return true;
    for (let j=Math.max(0,Math.floor(z-pad));j<=Math.min(width-1,z+pad);j++) {
      for (let i=Math.max(0,Math.floor(x-pad));i<=Math.min(width-1,x+pad);i++)
        if (flags[j*width+i]) return true;
    }
    return false;
  };
}

function edges(prim,regional) {
  const points=[];
  const attr=prim?.getAttribute(regional?'TEXCOORD_1':'TEXCOORD_0');
  if (!attr) return points;
  const p=prim.getAttribute('POSITION').getArray(),idx=prim.getIndices().getArray(),uv=attr.getArray();
  const mix=(a,b)=>{
    const t=uv[2*a]/(uv[2*a]-uv[2*b]);
    return [p[3*a]+(p[3*b]-p[3*a])*t,p[3*a+2]+(p[3*b+2]-p[3*a+2])*t];
  };
  for (let i=0;i<idx.length;i+=3) {
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    const sa=uv[a*2]>0,sb=uv[b*2]>0,sc=uv[c*2]>0;
    if (sa===sb && sb===sc) continue;
    if (!regional && (!uv[a*2+1] || !uv[b*2+1] || !uv[c*2+1])) continue;
    const [u,v,w]=sa===sb?[c,a,b]:sa===sc?[b,a,c]:[a,b,c];
    const [x,z]=mix(u,v),[X,Z]=mix(u,w),dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
    if (len<.01) continue;
    const side=Math.sign((p[3*u+2]-z)*dx-(p[3*u]-x)*dz)*(uv[2*u]>0?-1:1);
    if (!side) continue;
    points.push({x,z,dx,dz,len,nx:-side*dz/len,nz:side*dx/len,
      sea:regional && Math.max(uv[2*a+1],uv[2*b+1],uv[2*c+1])>=1});
  }
  return points;
}

export function bankInstances(scene,existing=[]) {
  const find=name=>scene.listChildren().find(n=>n.getName()===name)?.getMesh().listPrimitives()[0];
  const ground=find('terrain'),water=find('water');
  if (!ground) return [];
  const rim=water?edges(water,false):edges(ground,true);
  if (!rim.length) return [];
  const sample=prim=>surfaceAt({pos:prim.getAttribute('POSITION').getArray(),idx:prim.getIndices().getArray()});
  const height=sample(ground),stream=water && sample(water),blocked=obstacles(scene,existing);
  const [X,,Z]=scene.getExtras().anchor;
  const occupied=new Set(),canopy=[],rows=[];
  // Uniform thinning along all arms of a winding river. The cap limits
  // instance upload and small triangle load even in a tile of rice paddies.
  const pitch=Math.max(.73,rim.reduce((s,e)=>s+e.len,0)/1420);
  function add(type,x,z,pad,size,yScale,turn) {
    if (blocked(x,z,pad)) return;
    const key=Math.floor(x*2)*2001+Math.floor(z*2);
    if (occupied.has(key)) return;
    const y=height(x,z);
    const exposed=type==='gravel';
    if (!Number.isFinite(y)) return;
    if (stream) {
      const level=stream(x,z);
      if (Number.isFinite(level) && level-y>(exposed?.1:.015)*size) return;
    }
    if (type==='willow') {
      if (canopy.some(([a,b])=>(a-x)**2+(b-z)**2<64)) return;
      canopy.push([x,z]);
    }
    occupied.add(key);
    rows.push({asset:'nature/'+type,location:toUE(x,y-(exposed?.052:.025)*size,z).map(cm),
      scale:[cm(size),cm(size),cm(size*yScale)],yaw:cm(turn*360)});
  }
  for (const {x,z,dx,dz,len,nx,nz,sea} of rim) {
    const t0=hash((x+X)*100,(z+Z)*100,13);
    for (let t=t0*pitch/len;t<1;t+=pitch/len) {
      const a=x+dx*t,b=z+dz*t;
      const r=channel=>hash((X+a)*100,(Z+b)*100,channel);
      const patch=.5+.24*Math.sin((X+a)*.22+(Z+b)*.127)+.19*Math.cos((Z+b)*.49-(X+a)*.16);
      const put=(type,d,pad,size,h)=>add(type,a+nx*d,b+nz*d,pad,size,h,r(8));
      if (r(1)<(sea?.20:.40)+patch*.23)
        put('gravel',r(2)*.74-.14,.48,.39+1.05*r(3),.68+.66*r(4));
      if (r(5)<patch*(sea?.24:1.15)) {
        const tall=!sea && patch>.53 && r(9)<.75;
        put(tall?'silvergrass':'sedge',.45+1.75*r(6),.86,.52+.53*r(7),.63+.51*r(10));
      }
      if (!sea && patch>.44 && r(11)<.066)
        put('willow',2.9+3.5*r(12),3.2,.71+.31*r(15),.9+.22*r(16));
    }
  }
  if (rows.length<=2048) return rows;
  return Array.from({length:2048},(_,i)=>rows[Math.floor(i*rows.length/2048)]);
}
