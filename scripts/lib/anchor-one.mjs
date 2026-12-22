// Anchor One at Brighten Yeouido. Two offset plates sit on a smaller
// shop footprint. The taller plate carries the pad, with planting on
// the setback below. In plan, +x is just south of east.
import { officeKit } from './teheran-office.mjs';
import { panelField, shopfront, soffit, towerGlass } from './yeouido-facades.mjs';

const ink=0x172a37,edge=0x364657,steel=0x5e7380,light=0xa9b9bb;
const roofGrey=0x788786,deckTint=0x969178;
const W=-21.82,E=24.58,N=-18.78,S=21.03;
const join=7.21,step=-14.45,returnX=17.23,rear=-10.12;
const low=11.7,pitch=4.98,crown=161.1,garden=141.18;
const tower=[[W,N],[returnX,N],[returnX,join],[W,join]];
// Share the reveal at the inside corner instead of overlapping the glazing.
const wing=[[step,join],[returnX,join],[returnX,rear],[E,rear],[E,S],[step,S]];

export async function anchorOne(site){
  const kit=officeKit(site,towerGlass(false));
  const {block,sides,strip,roof,face,uv,helipad,entry,plant,finish}=kit;
  const coll=[
    {pts:tower,low,h:crown},
    {pts:wing,low,h:garden},
  ];
  // Preserve the vertical window pitch and horizontal band through the
  // return. Trim the inner north and west faces at the higher wing.
  function glass(A,B,y,Y,start,count,flip=false){
    const s=strip(A,B),w=s.length;
    const u0=start/30,u1=(start+count)/30;
    const v=h=>1-(h-low)/(pitch*30);
    s.surface(0,w,y,Y,0,uv('office',flip?u1:u0,flip?u0:u1,v(y),v(Y)));
    for(let i=1;i<count;i++){
      const x=w*i/count;
      const post=i%5===0;
      s.extrusion(x-.04,x+.04,y,Y,-.014,post?.145:.081,post?0x7194a1:edge);
    }
    for(let j=1;j<=29;j++){
      const h=low+j*pitch;
      if(h<=y||h>Y-.2)continue;
      if(j===9) {
        s.extrusion(0,w,h-.99,h+.38,-.02,.26,ink,steel);
        s.surface(0,w,h+.17,h+.225,.279,light);
        s.surface(.25,w-.25,h-.83,h-.76,.278,uv('liner'));
      }else{
        s.surface(0,w,h-.035,h+.048,.021,0x41586a);
      }
    }
    // The corner joint is made from two fine metal angles.
    for(const x of [0,w-.12])s.extrusion(x,x+.12,y,Y,-.025,.133,0x8aabb8);
  }
  glass([W,N],[returnX,N],low,crown,1,28);
  glass([returnX,N],[returnX,rear],low,crown,23,6,true);
  glass([returnX,rear],[returnX,join],garden,crown,11,12,true);
  glass([returnX,join],[step,join],garden,crown,3,23,true);
  glass([step,join],[W,join],low,crown,0,5,true);
  glass([W,join],[W,N],low,crown,6,18);
  glass([returnX,rear],[E,rear],low,garden,0,5);
  glass([E,rear],[E,S],low,garden,3,23,true);
  glass([E,S],[step,S],low,garden,1,28,true);
  glass([step,S],[step,join],low,garden,15,10);

  for(const [plan,y] of [[tower,crown],[wing,garden]]){
    roof(plan,y,roofGrey);
    soffit(kit,plan,low,edge);
    for(const [i,s] of sides(plan).entries()){
      if(plan===wing&&i<=1)continue;
      const w=s.length;
      s.extrusion(0,w,y-.41,y+.74,-.24,.17,edge,light);
      s.surface(w,0,y-.02,y+.74,-.25,steel);
      s.surface(.25,w-.25,y+.54,y+.64,.19,uv('liner'));
    }
  }
  // Staggered roof terrace. The raised beds are on the perimeter so
  // that the whole path behind the glass rail stays level and connected.
  block(-13.7,23.7,7.85,20.28,garden-.02,garden+.036,deckTint);
  for(let i=0;i<33;i++){
    const z=8.01+.376*i;
    block(-13.65,23.66,z,z+.023,garden+.033,garden+.054,0x635e51);
  }
  for(const [x,X,z,Z] of [[-13.35,7.3,16.54,19.86],[11,23.21,16.54,19.86],[20.6,23.1,-1.8,16.5]]){
    block(x,X,z,Z,garden,garden+.54,0xb2b3a9,0x6a8141);
    coll.push([x,X,z,Z,garden+.54,site.ry,garden]);
    const count=Math.floor(Math.max(X-x,Z-z)/2.52);
    for(let i=0;i<count;i++){
      const t=(i+.5)/count;
      const u=X-x>4?x+t*(X-x):(x+X)/2;
      const v=Z-z>4?z+t*(Z-z):(z+Z)/2;
      const y=garden+1.34+.31*Math.sin(i*1.819);
      block(u-.073,u+.073,v-.073,v+.073,garden+.48,y,0x4f4740);
      const r=.85+.11*Math.sin(i*3.47);
      const ring=kit.circle(u,v,r,7),cap=kit.circle(u-.11,v+.05,r*.64,7);
      for(let k=0;k<7;k++){
        const j=(k+1)%7;
        const pt=([a,b],h)=>[a,h,b];
        face([pt(ring[k],y),pt(cap[k],y+.83),pt(cap[j],y+.83),pt(ring[j],y)],(i+k)%2?0x4b6839:0x597a44);
        face([pt(ring[k],y),pt(ring[j],y),[u,y-.51,v]],0x385134);
      }
      roof(cap,y+.83,0x819354);
    }
  }
  for(const x of [-9.1,-2.3,5.1,13]) {
    for(const u of [x-.96,x+.96])block(u-.08,u+.08,14.36,14.98,garden,garden+.36,edge);
    for(let i=0;i<4;i++)block(x-1.25,x+1.25,14.35+.17*i,14.5+.17*i,garden+.36,garden+.46,0x916748);
    coll.push([x-1.25,x+1.25,14.35,15.01,garden+.46,site.ry,garden]);
  }
  // Mechanical strip behind the top deck and the lower eastern return.
  for(const [x,z,w,d,y,h] of [[-18, -3.8,5.5,14.4,crown,2.1],[-9,-15.81,9,4,crown,2.8],
    [1.8,-15.81,9,4,crown,2.8],[12.07,-15.81,7.3,4,crown,2.8],[20.85,-4.96,5.5,8.37,garden,2.15]]){
    plant(x,z,w,d,y,h);
    coll.push([x-w/2,x+w/2,z-d/2,z+d/2,y+h+.064,site.ry,y]);
  }
  panelField(kit,-20.91,-15.04,-10.73,3.11,crown+2.18,9,4);
  const deck=helipad(...site.landing,24.6,15.95,crown,site.h,0xc8c8b9);
  coll.push(deck);

  // The steel portal faces the intersection on Gukjegeumyung-ro.
  // The elevation of the doorway is sampled on the pavement side.
  coll.push(shopfront(kit,site,low));
  const u=-21.81,v=-5.85,base=site.threshold;
  const side=strip([u,v+8.85],[u,v-8.85]);
  coll.push(...entry([u,v+8.85],[u,v-8.85],base,low));
  for(const x of [.35,17.35]) {
    side.extrusion(x-.46,x+.46,base-.45,low+.06,-.2,1.25,edge,steel);
    side.surface(x-.31,x+.31,base-.45,low-.21,1.269,0x6c7474);
    side.surface(x-.34,x-.27,base+.03,low-.21,1.273,light);
    const z=v+8.85-x;
    coll.push([u-1.25,u+.1,z-.46,z+.46,low,site.ry,base-.45]);
  }
  side.extrusion(0,17.7,low-.95,low,-.11,1.25,ink,steel);
  side.cap(.83,16.87,low-.965,1.05,.97,uv('light'));
  for(const [a,b] of [[[-14.45,join],[-14.45,S]],[[-14.45,S],[-6.9,S]],[[2.75,N],[17.23,N]]]){
    const s=strip(a,b);
    s.extrusion(0,s.length,low-.47,low+.06,-.14,.15,ink,steel);
  }
  const far=[
    [W,returnX,N,join,5,crown,0x326789],
    [step,E,join,S,low,garden,0x417896],
    [returnX,E,rear,join,low,garden,0x3b627a],
    [-14.3,11,-9.38,6.58,crown,site.h,0xa3b6bb],
  ];
  return {asset:await finish(),coll,far,walls:[-14,-14,-14,0]};
}
