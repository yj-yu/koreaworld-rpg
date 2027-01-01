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
  const {uv,face,strip,block,sides,rect,roof,circle,entry,plant,helipad,nameplate,detail,finish}=officeKit({
    ...site,joinLetters:true,strokeRadius:.5,
    // Butt the cross strokes against each stem. Keep the lit joins
    // single-layered on the canopy and on both sides of the drum.
    letters:{타:'51 11 19 59/25 55/71 7a/85 95',워:'16 56/3a 37/71 7a/58 68/21 41 52 53 44 24 13 12 21'},
  });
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
      const x=left+span*i/14, rib=!(i%2),Y=height(x-.13)-.028;
      course(x-.093,x+.093,base+.046,Y,0,.185,satin);
      if(!rib)continue;
      course(x-.56,x+.56,base-.027,eaves+5.1,.12,.665,iron);
      course(x-.45,x+.45,base,eaves+5.2,.65,.81,pale);
      course(x-.43,x-.33,base+.027,eaves+5.22,.798,.88,0xe4e6df);
      if(Y>eaves+5.5)course(x-.17,x+.17,eaves+5.2,Y,.02,.261,0x889ba9);
    }
  }
  for(const side of [west,east]) {
    const Y=side===west?eaves:top;
    // Seven equal bays of three panes. Centre the end mullions on seams.
    side.surface(0,width,base,Y,0,uv('office',10/42,31/42,1,v(Y)));
    for(let y=base;y<Y-.5;y+=4) {
      side.extrusion(0,width,y,y+.14,0,.085,iron,satin);
      // Nonhyeon-ro sees broad grey spandrels under two fine silver
      // lines. Cover only the opaque belt, keeping the lit panes clear.
      if(side===west){
        side.extrusion(.028,width-.028,y+.124,y+1.087,0,.022,0x3f505b,iron);
        detail(()=>{
          for(const [a,b] of [[.66,.76],[1.03,1.16]]){
            side.cap(0,width,y+a,.035,.018,iron);
            side.cap(0,width,y+b,.018,.035,satin);
          }
        });
      }
      side.surface(0,width,y+.66,y+.76,.035,satin);
      side.surface(0,width,y+1.03,y+1.16,.035,pale);
    }
    for(let i=1;i<7;i++) {
      const x=width*i/7;
      side.surface(x-.037,x+.037,base,Y,.053,iron);
    }
  }
  // Close the returns seen through the slots and mitre the corners.
  // No overlapping caps where the two perpendicular beams meet.
  function fascia(side,y,Y,d,D,wall,cap) {
    const {p,surface,length:L}=side;
    surface(-D,L+D,y,Y,D,wall);
    if(d)surface(L+d,-d,y,Y,d,ink);
    for(const h of [y,Y]){
      const lid=[p(-d,h,d),p(L+d,h,d),p(L+D,h,D),p(-D,h,D)];
      face(h===Y?lid:lid.reverse(),h===Y?cap:ink);
    }
  }
  // Full depth steel eyebrows. Light is visible through the slots
  // between the joists when looking up along the short western wall.
  for(const side of [front,back,west,east]) {
    const L=side.length, n=side===front || side===back?35:19;
    fascia(side,eaves-.76,eaves,0,.41,ink,iron);
    fascia(side,eaves-.49,eaves+.09,1.47,1.71,iron,pale);
    side.surface(-1.68,L+1.68,eaves-.12,eaves-.039,1.725,uv('liner'));
    for(let i=0;i<=n;i++){
      const x=L*i/n;
      side.extrusion(x-.092,x+.092,eaves-.38,eaves-.022,.39,1.49,iron,satin,ink);
    }
  }

  // The pale horizontal courses on the western rake are particularly
  // clear from the Namsan side. Thirteen divisions are an estimate from
  // that view. These are folded roof seams, independent of the floors.
  const rp=(x,z,h=0)=>[x,height(x)+h,z];
  function seam(a,b,d,D,h,tint) {
    const tray=[[a,d],[a,D],[b,D],[b,d]];
    face(tray.map(([x,z])=>rp(x,z,h)),tint);
    for(let i=0;i<4;i++){
      const u=tray[i],w=tray[(i+1)%4];
      face([rp(...u),rp(...w),rp(...w,h),rp(...u,h)],iron);
    }
  }
  for(let i=0;i<13;i++){
    const a=left+run*i/13,b=left+run*(i+1)/13;
    for(let j=0;j<8;j++){
      const d=north+width*j/8,D=north+width*(j+1)/8;
      const tint=[0x869da9,0x8ea2ad,0x889faa,0x8ca1ad][(i+3*j)%4];
      face([rp(a,d),rp(a,D),rp(b,D),rp(b,d)],tint);
    }
    if(i)seam(a-.074,a+.074,north+.09,south-.09,.078,pale);
  }
  for(let j=0;j<=8;j++){
    const d=north+j*width/8;
    seam(left,knee,Math.max(north,d-.09),Math.min(south,d+.09),.117,satin);
  }
  roof(rect(knee,right,north,south),top,0x849298);
  for(const s of sides(rect(knee,right,north,south)))
    fascia(s,top-.32,top+.34,-.14,.103,satin,pale);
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
  // Fit the original name to both sides of the round plant room.
  // Each character sits on its own chord with a return into the drum.
  const letter=3.07, half=letter*5.45/11, arc=Math.asin((half+.018)/10.04);
  const radius=10.04*Math.cos(arc);
  for(const sign of [-1,1])for(const [i,label] of [...site.name].entries()){
    const a=(3-2*i)*arc,u=sign*Math.sin(a),w=sign*Math.cos(a);
    const at=d=>[x+radius*u+d*w,z-radius*w+d*u];
    const panel=strip(at(-half),at(half));
    panel.extrusion(.04,2*half-.04,164.07,167.52,-.37,-.06,iron,satin);
    nameplate(panel,half,164.25,0,letter,label);
  }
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
    for(let i=0;i<5;i++)s.extrusion(i*1.65,i*1.65+.1,5.44,16.326,0,.14,iron);
  }
  const A=[-85.17,28.8],B=[-85.17,-2.65],sill=-1.12;
  coll.push(...entry(A,B,sill,16.35));

  // The glazed west hall uses slim intermediate joints between the
  // structural posts. Its skirt reaches the low end of the pavement.
  const foyer=strip(A,B), L=foyer.length, bay=L/12, R=L/2;
  foyer.extrusion(0,L,-1.72,sill+.13,.065,.165,iron,satin);
  // The retained street wall is wider than the foyer. Finish its two
  // exposed cheeks, leaving the shops on the returns unobstructed.
  for(const [a,b] of [[-2.74,.04],[L-.04,L+2.68]]){
    foyer.extrusion(a,b,-1.74,6.4,-.188,-.077,iron,satin);
    for(const [low,high] of [[-.95,1.54],[1.59,3.2],[3.25,4.775],[4.825,6.315]])
      foyer.extrusion(a+.052,b-.052,low,high,-.089,-.044,0x798c94,satin);
  }
  foyer.extrusion(-.12,L+.12,16.06,16.395,-.02,.45,iron,pale);
  foyer.extrusion(0,L,sill+2.67,sill+2.75,.08,.214,iron,pale);
  for(let i=0;i<12;i++){
    const u=(i+.5)*bay;
    foyer.extrusion(u-.024,u+.024,3.31,16.08,.083,.133,0x788e94);
  }
  for(let i=1;i<4;i++){
    const h=sill+(16.35-sill)*(i+.5)/4;
    foyer.extrusion(0,L,h-.023,h+.023,.08,.152,0x729199,satin);
  }
  // Seat the canopy sign against the fascia. Keep the eaves, lamp
  // positions and the swept clearance of the six door leaves intact.
  const cy=sill+3.95, edge=R-3.78*bay;
  foyer.extrusion(R-1.7,R+1.7,cy-.029,cy+.265,3.607,3.695,iron,pale);
  // Sleeve the original brass pulls at their twelve fixing points.
  // Each socket meets the door glass and covers the end of the stud.
  for(const i of [-1,0,1])for(const j of [-1,1]){
    const u=R+2*i*bay+j*.195;
    for(const h of [.86,1.78])
      foyer.extrusion(u-.033,u+.033,sill+h-.01,sill+h+.064,.287,.368,iron,pale);
  }
  detail(()=>{
    // Narrow pressure caps on the deep posts. Keep these seams
    // behind the original door plane.
    for(let i=0;i<=12;i++){
      const u=i*bay,wide=i%3===0;
      const r=wide?.089:.022;
      const foot=i===4||i===6||i===8?3.33:sill+.08;
      foyer.extrusion(u-r,u+r,foot,16.07,.26,.285,wide?0x90acb4:satin,pale);
    }
    for(const i of [-1,0,1]){
      const u=R+2*i*bay;
      // The dark inner channel returns along the lintel to meet the
      // two jambs. Its face remains behind the original brushed frame.
      for(const j of [-1,1]){
        const v=u+j*1.12;
        foyer.extrusion(v-.02,v+.02,sill+.088,sill+2.63,.286,.336,ink);
      }
      foyer.extrusion(u-1.14,u+1.14,sill+2.59,sill+2.65,.284,.332,iron);
    }
    for(let i=0;i<8;i++){
      const a=edge+(L-2*edge)*i/8, b=edge+(L-2*edge)*(i+1)/8;
      foyer.extrusion(a+.04,b-.04,cy+.01,cy+.067,3.395,3.438,satin);
      for(const d of [1.45,1.71]){
        const mid=(a+b)/2;
        foyer.extrusion(mid-.419,mid+.419,cy,cy+.06,d,d+.039,iron);
      }
    }
  });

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
