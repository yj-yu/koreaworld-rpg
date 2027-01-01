// The covered 17th-floor promenade. The visible connecting spans and the
// short end galleries share the same vertices at each expansion joint.
import { soffit } from './yeouido-facades.mjs';

const {min,max,hypot,atan2,ceil}=Math;
const slate=0x25394b,mid=0x59788d,stone=0xc7c5b8,blue=0x243e59;
const pale=0xd9e1e6,metal=0x8598a6,silver=0xacbcca;
const round=n=>+n.toFixed(4);
const neat=points=>points.map(p=>p.map(round));

// Projecting club windows on the two east elevations.
export function club(kit,site,coll,far,walls,w,d){
  const {deck:y}=site;
  const a=site.wing===101?-1.4:-3.7,b=d-.52,front=w+(site.wing===101?4.63:3.35);
  const box=kit.rect(w-.05,front,a,b);
  soffit(kit,box,y-.86,slate);
  kit.roof(box,y+4.36,metal);
  for(const wall of kit.sides(box).slice(0,3)){
    const {length:l,extrusion:rib,surface}=wall;
    const n=ceil(l/1.78);
    surface(0,l,y-.86,y+4.36,0,blue);
    surface(.13,l-.13,y+.21,y+3.53,.053,kit.uv('lobby',0,.87,.51,.05));
    for(let j=0;j<=n;j++){
      const u=j*l/n;
      surface(u-.052,u+.052,y+.15,y+3.64,.08,silver);
    }
    rib(-.1,l+.1,y-.86,y+.18,-.06,.25,metal,pale);
    rib(-.1,l+.1,y+3.53,y+4.36,-.06,.25,pale,stone);
    surface(0,l,y+3.53,y+3.64,.278,kit.uv('liner'));
  }
  coll.push({pts:neat(box),low:round(y-.86),h:round(y+4.36),lift:false});
  far.push([w,front,a,b,round(y-.86),round(y+4.36),blue]);
  walls.push(0);
}

export function bridges(kit,site,coll,far,walls){
  const {deck:y}=site;
  const top=round(y+4.36),ceiling=round(y+3.57),bottom=round(y-.86);
  const {rect,roof,strip,uv,pane,face}=kit;
  // The lift lands under the roof of the central gallery. A person
  // standing beneath any span must still be able to walk straight past.
  function floor(plan,hub=false,seams=false){
    soffit(kit,plan,bottom,slate);
    roof(plan,y,stone);
    soffit(kit,plan,ceiling,pale);
    roof(plan,top,metal);
    // Rounding the two different edges to world-space float32 can
    // leave an unsupported line right at a joint. Seat the span 4 cm
    // inside the receiving slab, without overlapping the visible faces.
    const pts=neat(seams?plan.map(([x,z],i)=>[x,z+(i<2?-.04:.04)]):plan);
    coll.push({pts,low:bottom,h:y,lift:hub?1:false},
      {pts,low:ceiling,h:top,lift:false});
  }
  // Opaque end walls face the inside of the gallery. The steel returns
  // mark the limit of the public play space, with an inset pair of doors.
  function foyer(side,label){
    const {length:l,p,surface,cap}=side;
    const inward=strip([p(l,0)[0],p(l,0)[2]],[p(0,0)[0],p(0,0)[2]]);
    const u=l/2;
    surface(0,l,bottom,top,0,blue);
    surface(l,0,y,ceiling,-.13,mid);
    const {surface:panel,extrusion:rib}=inward;
    for(let i=0;i<l-.42;i+=1.3){
      panel(i+.04,min(l,i+1.297),y+.27,ceiling-.34,.149,0x94a5a8);
    }
    rib(0,l,y,y+.27,.13,.18,slate);
    rib(u-1.34,u+1.34,y+.03,y+2.72,.135,.18,slate,metal);
    for(const dir of [-1,1]){
      const a=u+.546*dir;
      panel(a-.529,a+.529,y+.084,y+2.58,.19,silver);
      panel(a-.39,a+.39,y+.89,y+2.15,.208,uv('reveal',0,.45));
      rib(a-.055-.34*dir,a+.055-.34*dir,y+.86,y+1.43,.198,.26,slate,silver);
      rib(u+dir*1.24-.031,u+dir*1.24+.031,y+.3,y+2.41,.179,.21,uv('liner'));
    }
    kit.nameplate(inward,u,y+2.809,.255,.536,label);
    cap(.12,l-.12,ceiling-.04,-.16,-.48,uv('liner'));
  }
  function guard(A,B,clear=true){
    const side=strip(A,B);
    const {length:l,extrusion:rib,surface,cap,p}=side;
    const corner=(u,d)=>{
      const [x,,z]=p(u,0,d);
      return [x,z];
    };
    coll.push({pts:neat([corner(0,.021),corner(l,.021),corner(l,-.14),corner(0,-.14)]),
      low:y,h:ceiling,lift:false});
    if(clear!==true){foyer(side,clear);return;}
    const count=ceil(l/2.37);
    // Single-sided glass faces the street. Interior handrails and uprights
    // leave a clear view out of the corridor without a second alpha layer.
    pane([p(0,y+.24),p(0,ceiling-.18),p(l,ceiling-.18),p(l,y+.24)],0x4383b6);
    surface(0,l,bottom,y+.46,.016,blue);
    surface(0,l,ceiling-.28,top,.016,mid);
    surface(l,0,y,y+.46,-.13,silver);
    surface(l,0,ceiling-.28,ceiling,-.13,stone);
    cap(0,l,y+.46,-.14,.03,pale);
    cap(0,l,ceiling-.28,.03,-.14,pale);
    rib(0,l,bottom+.07,y-.43,-.02,.14,metal,pale);
    rib(0,l,top-.46,top,-.12,.14,pale,silver);
    surface(0,l,y-.29,y-.19,.046,uv('liner'));
    surface(0,l,ceiling-.15,ceiling+.11,.044,slate);
    for(let i=0;i<=count;i++){
      const a=i*l/count,w=i%4?.046:.089;
      rib(a-w,a+w,y+.41,ceiling-.25,-.13,.089,i%4?mid:pale);
      surface(a+w,a-w,y+.41,ceiling-.25,-.14,metal);
    }
    rib(0,l,y+1.09,y+1.174,-.23,-.12,metal,pale);
    surface(l,0,y+1.09,y+1.174,-.23,silver);
    cap(0,l,ceiling-.043,-.25,-.37,uv('liner'));
  }

  const joint=20.45;
  const spans=[
    {a:-8.21,x:-18.83,z:62.65,half:2.15,end:67.8},
    {a:-2.1,x:21.76,z:48.61,half:2.68,end:52.93},
  ];
  const [L,R]=spans;
  const back=15.33,w=13.77;
  floor(rect(-w,w,back,joint),true);
  guard([-w,back],[w,back],'103');
  guard([w,back],[w,joint]);
  guard([-w,joint],[-w,back]);
  for(const [x,X] of [[w,R.a+R.half],[R.a-R.half,L.a+L.half],[L.a-L.half,-w]])
    guard([x,joint],[X,joint]);
  far.push([-w,w,back,joint,bottom,top,blue]);
  walls.push(0);

  for(const {a,x,z,half,end} of spans){
    const l=a-half,r=a+half,b=x-half,c=x+half;
    const beam=strip([l,joint],[r,joint]);
    beam.extrusion(0,r-l,ceiling-.78,ceiling,-.11,.14,slate,silver);
    kit.nameplate(beam,half,ceiling-.672,.21,.53,x<0?'101':'102');
    const reverse=strip([r,joint],[l,joint]);
    reverse.surface(0,r-l,ceiling-.78,ceiling,.115,mid);
    kit.nameplate(reverse,half,ceiling-.672,.17,.53,'103');
    floor([[l,joint],[r,joint],[c,z],[b,z]],false,true);
    guard([r,joint],[c,z]);
    guard([b,z],[l,joint]);
    const length=hypot(a-x,z-joint),n=ceil(length/2.39);
    const angle=atan2(x-a,z-joint);
    const u=(a+x)/2,v=(joint+z)/2;
    const run=length/2+.29,radius=half*(z-joint)/length;
    far.push([u-radius,u+radius,v-run,v+run,bottom,top,blue,round(angle)]);
    walls.push(0);
    for(let j=0;j<=n;j++){
      const dx=(x-a)*j/n,dz=(z-joint)*j/n;
      const h=joint+dz;
      roof(rect(l+dx+.13,r+dx-.13,h-.02,h+.02),y+.018,metal);
      if(j%2===0){
        const at=ceiling-.055;
        face([[l+dx+.39,at,h-.091],[r+dx-.39,at,h-.091],
          [r+dx-.39,at,h+.091],[l+dx+.39,at,h+.091]],uv('light'));
      }
    }
    for(const q of [l+.28,r-.39]){
      roof([[q,joint],[q+.11,joint],[q+.11+x-a,z],[q+x-a,z]],y+.035,slate);
    }
    // A window bay at each end. The solid door is the boundary of this
    // playable route. Its short return closes the gap to the next tower.
    floor(rect(b,c,z,end));
    guard([c,z],[c,end],x<0?true:'102');
    guard([b,end],[b,z],x>0?true:'101');
    guard([c,end],[b,end]);
    const join=x<0?rect(-23.1,b,z,end):rect(c,26.3,z,min(end,50.22));
    kit.block(join[0][0],join[1][0],join[0][1],join[2][1],bottom,top,slate,metal);
    soffit(kit,join,bottom,slate);
    coll.push({pts:neat(join),low:bottom,h:top,lift:false});
    far.push([min(b,join[0][0]),max(c,join[1][0]),z,end,bottom,top,blue]);
    walls.push(0);
  }
}
