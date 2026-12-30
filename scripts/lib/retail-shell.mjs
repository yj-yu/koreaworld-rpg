// Opaque exterior details and paired day and night maps for commercial sites.
// Panels use five atlas strips. A custom painter can replace individual strips.
// Buildings with separate anchors can share a single plan in metres.
import {ShapeUtils,Vector2} from 'three';
import {addBox,addQuad,addStrut,addPolyFrustum,mulberry32} from './heritage-park-kit.mjs';
import {edges,shadow} from './residential-shell.mjs';
import {highriseAtlas} from './highrise-atlas.mjs';

const rose=0xc3a790,tin=0xb3bec0,rim=0x566066;
const charcoal=0x333b45,brass=0xb9a079,glass=0x46636c,lawn=0x709049;
const off=[0,0,0],gold=[243,196,127];
// Separate strips for honed stone, display windows, the vaulted glass,
// charcoal cladding and the illuminated gallery. Light fades up the stone.
export function shopCladding(x,y){
  const u=x%16,v=y%16;
  if(y<96){
    const a=(x+8*((y>>3)%2))%256,j=a>>4,i=y>>3;
    const seam=a%16===0||y%8===0;
    const tint=((i*11+j*17)%13)-7+(seam?-13:0);
    const light=41+(y/96)**2*(38+37*(1+Math.sin(.19635*x))*.5)+22*(1-y/96)**7;
    return [[208,188,167].map(q=>q+tint),[light,light*.829,light*.696]];
  }
  const joint=u===0||v===0;
  if(y<192){
    const j=x>>4,i=(y-96)>>4;
    const lamps=(v===2||v===3)&&u>1&&u<14;
    const display=v>7&&(v>12||((j%3===2||i>3)&&u>8));
    const light=lamps ? .94 : display ? .28 : .61;
    const tint=(j*13+i*7)%14+(5-i)*7+(u<3?-17:0);
    const warm=j<10?gold:[166,199,222];
    return [joint?[62,65,68]:[56,83,94].map(q=>q+tint),joint?off:warm.map(q=>q*light)];
  }
  if(y<288){
    const t=(y-192)/96;
    const tint=11*Math.sin(x*.065+t*2.5)+(u<3?-18:0)+23*(1-t);
    const mullion=u===0||v%8===0;
    const glow=1.08-.75*t;
    return [mullion?[158,183,187]:[53,117,138].map(q=>q+tint),mullion?[50,67,85]:[51,92,125].map(q=>q*glow)];
  }
  if(y<352){
    const d=(x>>4)%3*3+(y%8===0?-7:0);
    return [joint?[43,42,42]:[68+d,65+d,64+d],[9,9,10]];
  }
  const lit=v===2||v===3||v===11;
  const gain=u<2 ? .12 : lit ? 1 : .61+(x>>4)%3*.08;
  return [[114,132,139].map(q=>q+(u<2?-39:lit?43:0)),gold.map(q=>q*gain)];
}
export function retailShell({x,z,axis=0,origin=[x,z],paint=shopCladding,trim=[248,207,145]}){
  const c=Math.cos(axis),s=Math.sin(axis),dx=origin[0]-x,dz=origin[1]-z;
  const kit=highriseAtlas(x,{paint,trim});
  const {b,face,lamp,litQuad}=kit,random=mulberry32(x+z);
  const box=(...args)=>addBox(b,...args);
  const beam=(start,end,r=.1,hex=tin)=>addStrut(b,start,end,r,hex);
  const quad=(...args)=>addQuad(b,...args);
  const coll=[],far=[],walls=[];
  const world=([a,d])=>[+(c*a-s*d+dx).toFixed(2),+(s*a+c*d+dz).toFixed(2)];
  const hit=(path,low,h)=>coll.push({pts:path.map(world),low,h});
  function farBox(a,d,y,w,h,l,hex,wall=0){
    const [u,v]=world([a,d]);
    far.push(['b',u,y,v,w,h,l,-axis,hex]);
    walls.push(wall);
  }
  function flat(path,y,hex,up=true){
    const tris=ShapeUtils.triangulateShape(path.map(p=>new Vector2(...p)),[]);
    for(const tri of tris){
      if(up)tri.reverse();
      b.pushTri(0,...tri.map(i=>[path[i][0],y,path[i][1]]),hex);
    }
  }
  function panel(p,start,end,y,h,dist,strip,len){
    const size=[2.5,1.6,2.8,2.3,1.7][strip];
    if(!size||!(len>0&&h>y))throw Error('Invalid shop panel');
    const n=Math.ceil(len/(16*size));
    const width=16*Math.max(1,Math.round(len/n/size));
    const height=[96,Math.min(6,Math.max(1,Math.round((h-y)/5.5)))*16,96,64,32][strip];
    const at=t=>start+(end-start)*t/n;
    for(let j=0;j<n;j++){
      const l=at(j),r=at(j+1);
      const a=Math.floor(random()*(17-width/16))*16;
      face([p(l,y,dist),p(l,h,dist),p(r,h,dist),p(r,y,dist)],a,[0,96,192,288,352][strip],width,height);
    }
  }
  function block(path,y,h,hex,strip=0,solid=true){
    if(solid)hit(path,y,h);
    flat(path,h,hex);
    edges(b,path,(i,len,p)=>panel(p,0,1,y,h,0,strip,len));
  }
  function gate(p,band,len,centre,y,depth=0){
    const span=Math.min(6.4,len*.415);
    const u=t=>centre+t*span/len;
    const P=(t,h,d=0)=>p(u(t),y+h,depth+d);
    band(u(-1),u(1),y-.52,y+5.1,depth+.05,shadow);
    for(let j=0;j<6;j++){
      const a=j/3-1,r=(j+1)/3-1;
      lamp(band,u(a),u(r),y-.13,y+4.87,depth+.09,j===2||j===3?'lobby':'glass');
      beam(P(a,0,.16),P(a,4.9,.16),.085,brass);
    }
    for(const j of [-1,1]){
      beam(P(j,0,.16),P(j,5.08,.16),.17,rim);
      beam(P(.032*j,1,.23),P(.032*j,1.71,.23),.043,charcoal);
      beam(P(j*.86,5,2.91),P(j*.86,7.4,.02),.068,rim);
    }
    for(const h of [.1,3.24,4.95])beam(P(-1,h,.12),P(1,h,.12),.094,rim);
    quad(P(-1.1,5),P(1.1,5),P(1.1,5,3.1),P(-1.1,5,3.1),glass);
    quad(P(-1.1,4.75),P(-1.1,4.75,3.1),P(1.1,4.75,3.1),P(1.1,4.75),rim);
    for(const a of [-1.1,1.1])quad(P(a,4.75),P(a,5),P(a,5,3.1),P(a,4.75,3.1),brass);
    for(const d of [1.2,2.9])litQuad(P(-1,4.74,d),P(-1,4.74,d+.11),P(1,4.74,d+.11),P(1,4.74,d),'trim');
    beam(P(-1.11,4.9,3.07),P(1.11,4.9,3.07),.22,tin);
  }
  function tree(a,d,y,r){
    box(a-.085,a+.085,y,y+1.4,d-.085,d+.085,0x594835);
    const hex=random()>.45?0x658348:0x477047;
    addPolyFrustum(b,{cx:a,cz:d,y0:y+.65,y1:y+1.52,r0:.51*r,r1:r,sides:6,hex});
    addPolyFrustum(b,{cx:a,cz:d,y0:y+1.52,y1:y+1.55+1.07*r,r0:r,r1:r*.35,sides:6,hex});
  }
  function planter(a,d,y,w,l,n){
    box(a,a+w,y,y+.6,d,d+l,rose);
    box(a+.1,a+w-.1,y+.59,y+.78,d+.1,d+l-.1,lawn);
    for(let j=0;j<n;j++)tree(a+1+random()*(w-2),d+1+random()*(l-2),y+.73,1.14+random()*.79);
  }
  async function write(site){
    for(const bucket of b.buckets){
      for(const data of [bucket.pos,bucket.norm])for(let i=0;i<data.length;i+=3){
        const a=data[i],d=data[i+2],pos=data===bucket.pos;
        data[i]=c*a-s*d+(pos?dx:0);
        data[i+2]=s*a+c*d+(pos?dz:0);
      }
    }
    await kit.write({...site,x,z,plan:site.plan.map(world),coll,far,walls});
  }
  return {b,box,quad,beam,hit,flat,face,panel,block,gate,planter,farBox,write,lamp,litQuad};
}
