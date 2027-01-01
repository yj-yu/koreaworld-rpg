// Glazing in Yeouido. One coupled UV pair for daylight and a sparse
// pattern of occupied rooms. The podium is clipped to the actual shop
// boundary, independently of the offices which project out above it.
import { readFileSync } from 'node:fs';
import { ShapeUtils, Vector2 } from 'three';
import { decodeChunk } from '../../src/chunk-format.js';

const {floor,max,min,round,exp,sin}=Math;
const mix=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t));
const light=(a,t)=>a.map(v=>max(0,min(255,round(v*t))));
const lobe=(t,w)=>exp(-((t/w)**2));
const salt=(x,y)=>{
  let n=Math.imul(x+29,864251)+Math.imul(y+163,378763);
  n=Math.imul(n^(n>>>11),46237931);
  return ((n^(n>>>17))>>>0)/4294967296;
};
const black=[0,0,0],frame=[26,43,56],pearl=[184,194,201];

// Both elevations share the office kit's light, door, vent and reveal
// cells. Reserve the top 424 by 412 texels for tower-specific glass.
export function towerGlass(post) {
  return cell=>{
    const rows=post?32:30,sy=post?12:13,slots=30,pitch=14;
    cell('office',0,0,4+pitch*slots,4+rows*sy,(u,v,i,j)=>{
      const column=floor(i/pitch),floorId=floor(j/sy);
      const x=i%pitch,y=j%sy;
      const room=salt(floor((column+floorId%4)/4),floorId);
      const pane=salt(column,floorId+50);
      const sky=post?[186,207,228]:[85,192,237];
      const shade=post?[58,77,109]:[16,68,99];
      const a=u+.006*(pane-.5);
      const skyband=.26*lobe(a-.64,.21)+.085*lobe(a-.26,.12);
      const gloss=skyband+.14*lobe(a-.68,.023)+.06*lobe(a-.78,.11);
      const sun=.31*lobe(a-.47,.082)*lobe(v-.18,.061);
      const top=post?.52:.66;
      let day=mix(shade,sky,top*(1-v*.63)+gloss);
      // Reflections of a stepped skyline broken up by the glass grid.
      // Keep the reflected line continuous across sheets on each side.
      const edge=(a<.16?.67:a<.31?.52:a<.51?.4:a<.62?.72:a<.91?.57:.46);
      if(v>edge){
        const r=(j+floor(2.9*pane))%8, mullion=(i+floor(pane*5))%11;
        const bay=r<2||mullion<2?pearl:[33,50,63];
        day=mix(day,bay,(post?.2:.35)*min(1,8*(v-edge)));
      }
      day=mix(light(day,.93+.125*pane+.023*sin(i*.083)),[226,245,253],sun);
      const core=room<.18;
      let night=room>.58&&pane>.097?light(room>.81?[246,198,137]:[176,207,228],.64+.22*pane):[5,11,19];
      if(x===0||x===13)return [light(day,x===0?.54:.79),[3,7,9]];
      const blind=y<2+floor(pane**6*6);
      if(blind) {
        day=mix(day,pearl,core?.17:.074);
        night=light(night,.41);
      }
      if(y===2&&x>2&&x<11)night=light(night,1.35);
      if(y>6&&(x<4||x>9)&&pane>.33)night=light(night,.32);
      if(y>=sy-3||y===0) {
        day=mix(day,shade,post?.49:.17);
        night=light(night,.045);
      }
      if(post){
        // Short aluminium fins are staggered between the full depth fins.
        if(x===2 || x===3) {
          const fin=salt(column,floor(floorId/3))>.39;
          day=mix(day,fin?pearl:frame,x===2?.66:.31);
          night=light(night,.13);
        }
        if(y===sy-1)day=mix(day,frame,.44);
      }else if(y===0)day=light(day,.79);
      return [day,night];
    });
    // A grid of dark photovoltaic modules lining the plant enclosure.
    cell('solar',0,395,420,17,(u,v,i,j)=>{
      const edge=i%26<2||j===0;
      return [edge?[134,144,151]:light([39,56,74],.83+.4*u+(i%5===0?.13:0)),black];
    });
  };
}

export function soffit(kit,plan,y,tint) {
  const path=plan.map(p=>new Vector2(...p));
  for(const triangle of ShapeUtils.triangulateShape(path,[]))
    kit.face(triangle.map(i=>[path[i].x,y,path[i].y]),tint);
}

export function shopfront(kit,site,top,{flushCap=false,cornice}={}) {
  const {face,strip,uv}=kit;
  const c=Math.cos(site.ry),s=Math.sin(site.ry);
  const {pts}=decodeChunk(readFileSync('public/chunks/c_'+site.tile+'.bin')).buildings[site.index];
  const {ground}=site;
  const base=ground(site.x,site.z);
  const ring=Array.from({length:pts.length/2},(_,i)=>{
    const x=pts[i*2]-site.x,z=pts[i*2+1]-site.z;
    return [x*c-z*s,z*c+x*s];
  }).filter(([x,z],i,path)=>{
    // Decimetre quantisation can collapse an edge to one point. Omit
    // that zero-length strip while retaining all distinct survey corners.
    const [u,v]=path[(i+1)%path.length];
    return x!==u||z!==v;
  });
  if(ShapeUtils.area(ring.map(p=>new Vector2(...p)))<0)ring.reverse();
  const next=i=>(i+1)%ring.length;
  const walls=ring.map((p,i)=>strip(p,ring[next(i)]));
  const rim=walls.map(({dx,dz},i)=>{
    const last=walls[i?i-1:walls.length-1];
    const k=.048/max(.62,1+last.dx*dx+last.dz*dz);
    return [ring[i][0]+k*(dz+last.dz),ring[i][1]-k*(dx+last.dx)];
  });
  const height=([x,,z])=>ground(site.x+c*x+s*z,site.z+c*z-s*x)-base;
  for(let i=0;i<rim.length;i++){
    const w=strip(rim[i],rim[next(i)]),len=w.length;
    const count=max(1,round(len/3.22));
    // Sample every bay. The sill follows the paving, not the 4 m
    // difference between the high and low corners of the postal block.
    for(let k=0;k<count;k++){
      const a=k*len/count,b=(k+1)*len/count;
      const low=t=>w.p(t,height(w.p(t,0))-.48);
      const l=(k%6)/6;
      face([low(a),w.p(a,top),w.p(b,top),low(b)],uv('lobby',l,l+min(1,(b-a)/3.2)/6));
      if(len>2)w.surface(a+.012,a+.076,height(w.p(a,0))-.25,top,.018,0x657582);
    }
    // On a terrace with a visible lid, meet the glass line exactly.
    // Recessed returns on the original fronts retain their 6 cm lap.
    if(!cornice)w.extrusion(0,len,top-.31,top,flushCap?0:-.06,.054,0x323c44,0x959da3);
  }
  // A continuous mitred border can replace the separate end caps.
  if(cornice)cornice(rim);
  kit.roof(rim,top,0x54606a);
  return {pts:ring.map(p=>p.map(v=>+v.toFixed(3))),low:4,h:top};
}

export function panelField(kit,l,r,a,b,y,rows,cols){
  for(let i=0;i<rows;i++){
    const z=a+i*(b-a)/rows;
    const end=a+(i+1)*(b-a)/rows-.08;
    kit.face([[l,y,z],[l,y,end],[r,y,end],[r,y,z]],kit.uv('solar',0,cols/16));
  }
}
