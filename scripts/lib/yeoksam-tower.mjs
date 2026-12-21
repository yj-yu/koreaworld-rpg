// From Nonhyeon-ro the western end stops at the open cornice.
// Toward the east, fifteen more courses rise to the plant room.
// The two occupied floor datums are 4 m apart. Level 38 is at 152.8 m.
import { officeKit } from './teheran-office.mjs';

const pale=0xc3cdd2, satin=0x919ea4, iron=0x445766, ink=0x1b2e43;
const left=-78.2,right=-13.8,north=-4.5,south=30.1;
const base=8.8,eaves=96.8,top=156.8,knee=-44;
const span=right-left,run=knee-left,rise=top-eaves;
const width=south-north;
const height=x=>eaves+rise*Math.min(1,(x-left)/run);
const start=y=>left+run*Math.max(0,(y-eaves)/rise);
const v=y=>(top-y)/(top-base);

export async function gsTower(site) {
  const {uv,face,strip,block,sides,rect,roof,circle,entry,plant,helipad,nameplate,finish}=officeKit(site);
  const ring=rect(left,right,north,south);
  const [front,east,back,west]=sides(ring);
  const coll=[
    {pts:[[knee,north],[knee,south],[left,south],[left,north]],low:5,h:top,fall:[rise,run]},
    [knee,right,north,south,top,site.ry,5],
  ];
  // A continuous cut through the blue glass. Use the same roof equation
  // for both sides, including the silver spandrel that ends at the rake.
  for(const side of [front,back]) {
    const {p,surface,extrusion}=side;
    const s=x=>side===front?x-left:right-x;
    const course=(a,b,y,Y,d,D,tint)=>{
      const l=Math.min(s(a),s(b)),r=Math.max(s(a),s(b));
      extrusion(l,r,y,Y,d,D,tint,pale,iron);
    };
    for(const [x,X] of [[left,knee],[knee,right]]) {
      const [a,b]=side===front?[x,X]:[X,x];
      const uv0=uv('office',s(a)/span,s(b)/span,1,v(height(a)));
      uv0[2]=uv('office',s(a)/span,s(b)/span,1,v(height(b)))[2];
      face([p(s(a),base),p(s(a),height(a)),p(s(b),height(b)),p(s(b),base)],uv0);
    }
    for(let i=0;i<37;i++) {
      const y=base+i*4;
      course(start(y+.1),right,y,y+.116,0,.106,iron);
      const x=start(y+1.08);
      surface(Math.min(s(x),s(right)),Math.max(s(x),s(right)),y+.97,y+1.076,.043,satin);
    }
    // Six broad white piers continue above the projecting cornice.
    // Dark intermediate fins are set back from their polished edges.
    for(let i=1;i<14;i++) {
      const x=left+span*i/14, rib=!(i%2),Y=height(x-.13);
      course(x-.093,x+.093,base,Y,0,.185,satin);
      if(!rib)continue;
      course(x-.56,x+.56,base,eaves+5.1,.12,.665,iron);
      course(x-.45,x+.45,base,eaves+5.2,.65,.81,pale);
      course(x-.43,x-.33,base,eaves+5.22,.81,.88,0xe4e6df);
      if(Y>eaves+5.5)course(x-.17,x+.17,eaves+5.2,Y,.02,.261,0x889ba9);
    }
  }
  for(const side of [west,east]) {
    const Y=side===west?eaves:top;
    side.surface(0,width,base,Y,0,uv('office',.24,.74,1,v(Y)));
    for(let y=base;y<Y-.5;y+=4) {
      side.extrusion(0,width,y,y+.14,0,.085,iron,satin);
      side.surface(0,width,y+.66,y+.76,.035,satin);
      side.surface(0,width,y+1.03,y+1.16,.035,pale);
    }
    for(let i=1;i<7;i++) {
      const x=width*i/7;
      side.surface(x-.037,x+.037,base,Y,.053,iron);
    }
  }
  // Full depth steel eyebrows. Light is visible through the slots
  // between the joists when looking up along the short western wall.
  for(const side of [front,back,west,east]) {
    const L=side.length, n=side===front || side===back?35:19;
    side.extrusion(-.42,L+.42,eaves-.76,eaves,.01,.41,ink,iron);
    side.extrusion(-1.72,L+1.72,eaves-.49,eaves+.09,1.47,1.71,iron,pale,ink);
    side.surface(-1.69,L+1.69,eaves-.12,eaves-.039,1.72,uv('liner'));
    for(let i=0;i<=n;i++){
      const x=L*i/n;
      side.extrusion(x-.092,x+.092,eaves-.38,eaves,.36,1.52,iron,satin,ink);
    }
  }

  // The west slope and the flat eastern roof share an edge.
  function rake(a,b,d,D,lift,tint){
    const p=(x,z)=>[x,height(x)+lift,z];
    face([p(a,d),p(a,D),p(b,D),p(b,d)],tint);
  }
  rake(left,knee,north,south,0,0x647987);
  for(let i=0;i<18;i++){
    const x=left+run*i/18;
    rake(x,x+.062,north,south,.04,0xc1cccf);
    rake(x+.08,x+.26,north,south,.036,iron);
  }
  for(let j=0;j<=8;j++){
    const d=north+j*width/8;
    rake(left,knee,d-.087,d+.087,.12,satin);
    rake(left,knee,d+.09,d+.21,.11,iron);
  }
  roof(rect(knee,right,north,south),top,0x849298);
  for(const s of sides(rect(knee,right,north,south)))
    s.extrusion(0,s.length,top-.32,top+.34,-.14,.055,satin,pale);
  plant(-39,5,5.5,12,top,3.1);
  plant(-39,20.2,5.5,11,top,3.1);
  for(let i=0;i<4;i++)plant(-32.8+i*5,26.6,4,3,top,1.58);

  const x=-24.7,z=10.35;
  const drum=circle(x,z,9.8,36);
  for(const s of sides(drum)) {
    s.surface(0,s.length,top,173,0,0xb4c0c7);
    s.surface(0,.049,top,173,.026,iron);
    for(const y of [158.7,160.4,162.1,163.8,165.5,167.2,168.9,170.6,172.3])
      s.surface(0,s.length,y,y+.087,.024,y<170?0x687e8f:0xc6cdd2);
  }
  roof(drum,173,0x637381);
  coll.push({pts:circle(x,z,9.76,20).map(p=>p.map(v=>+v.toFixed(3))),low:top-.05,h:173});
  nameplate(strip([x-6.7,z-9.86],[x+6.7,z-9.86]),6.7,164.25,.19,3.07);
  nameplate(strip([x+6.7,z+9.86],[x-6.7,z+9.86]),6.7,164.25,.19,3.07);
  coll.push(helipad(x,z,13.8,13.8,173,site.h,0x496b5e));

  // Glazed western foyer and the lower return toward Teheran-ro 27-gil.
  // The existing street shell below them still carries the tenant signs.
  block(left,right,north,south,5.46,base,iron);
  for(const s of [front,back,east,west]) {
    s.surface(0,s.length,5.56,base,.02,uv('vent'));
    s.extrusion(0,s.length,base-.38,base,.03,.42,iron,pale);
  }
  const lobby=rect(-85.14,left,-2.65,28.8);
  const [ln,,ls]=sides(lobby);
  roof(lobby,16.35,0x879697);
  coll.push([-85.14,left,-2.65,28.8,16.35,site.ry,5]);
  for(const s of [ln,ls]){
    s.surface(0,s.length,5.44,16.35,0,uv('lobby',.2,.52));
    for(let i=0;i<5;i++)s.extrusion(i*1.65,i*1.65+.1,5.44,16.35,0,.14,iron);
  }
  coll.push(...entry([-85.17,28.8],[-85.17,-2.65],-1.12,16.35));

  const wing=rect(-16.54,14.22,-28.95,north);
  const linked=rect(right,14.22,north,29.8);
  const hall=(polygon,Y,skip)=>{
    roof(polygon,Y,0x74848c);
    for(const [i,s] of sides(polygon).entries()){
      if(skip.includes(i))continue;
      const L=s.length;
      s.surface(0,L,5.23,13.2,0,uv('lobby'));
      s.surface(0,L,13.2,Y,0,uv('office',.1,.6,.61,.61-(Y-13.2)/148));
      for(let j=1;j<12;j++) {
        const x=L*j/12;
        s.extrusion(x-.052,x+.052,5.28,Y,.01,.219,0x687e8f);
      }
      for(let y=13;y<Y-.31;y+=4.2)
        s.extrusion(0,L,y,y+.24,0,.21,satin,pale);
      s.extrusion(0,L,Y-.52,Y+.14,-.08,.3,ink,pale);
    }
    coll.push([polygon[0][0],polygon[1][0],polygon[0][1],polygon[2][1],Y,site.ry,5]);
  };
  hall(wing,36.7,[]);
  hall(linked,29.6,[0,3]);
  plant(-6,-19,12,8,36.7,3.4);
  plant(6,-19,8,8,36.7,2.2);
  plant(1.7,16,11,6,29.6,2.4);
  for(let j=0;j<4;j++)block(-11,12,.4+j*2.3,1.9+j*2.3,29.6,30.1,iron,0x7398ae);

  const far=[
    [left,right,north,south,5,eaves,0x3f6786],
    [knee,right,north,south,eaves,top,0x376387],
    [x-8.9,x+8.9,z-8.9,z+8.9,top,site.h,0xa8b9c2],
    [-16.54,14.22,-28.95,north,5,36.7,0x637d92],
    [right,14.22,north,29.8,5,29.6,0x57758a],
    [-85.14,left,-2.65,28.8,5,16.35,0x508094],
  ];
  for(let i=0;i<12;i++) {
    const u=left+i*run/12;
    far.push([u,u+run/12,north,south,eaves,height(u+run/24),0x486c89]);
  }
  return {asset:await finish(),coll,far};
}
