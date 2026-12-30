// Surface paint and deck joints have no exposed sides. Draw each as a
// single face in the same local batch as its supporting floor.
function stripe(batch,pt,x,z,dx,dz,width,h,col) {
  const scale=.5*width/Math.hypot(dx,dz), a=-dz*scale, b=dx*scale;
  batch.quad(pt(x-a,z-b,h),pt(x+a,z+b,h),pt(x+dx+a,z+dz+b,h),pt(x+dx-a,z+dz-b,h),col);
}

const amber=0xf6bd47, steel=0xbfcbd3, ink=0x263442;
const mint=0x65e0bf;

export function bridgeFloor(trim,pt,elbow) {
  for(let z=-20;z>elbow;z-=3)
    stripe(trim,pt,-1.46,z,2.92,0,.04,.018,ink);
  // Stay on the right around the bend. Boarding heads down -X on the
  // -Z half of the sleeve, arrivals turn onto the -X half of the hall.
  for(const x of [-.18,-.76])
    for(const side of [-1,1])
      stripe(trim,pt,x,elbow-.46+.32*side,-.3,-.32*side,.096,.029,amber);
  // Returning passengers turn right here, opposite the boarding marks.
  for(const dz of [.4,.88])
    for(const side of [-1,1])
      stripe(trim,pt,-.46+.26*side,elbow+dz,-.26*side,.29,.096,.029,mint);
}

// One sign is fixed to the door bumper and the other to the ceiling at
// the hall end of the sleeve. Both turns are right from the viewer's side.
function turnSign(mesh,pt,x,elbow,hall) {
  const face=hall?-1:1;
  const p=(u,v,layer=.006)=>pt(x+layer*face,elbow-u*face,2.15+v);
  mesh.quad(p(-.59,-.155,0),p(.59,-.155,0),p(.59,.19,0),p(-.59,.19,0),hall?0x075744:0x183756);
  const color=hall?0xffffff:amber;
  function stroke(u,v,dx,dy,w=.038){
    const k=w*.5/Math.hypot(dx,dy),a=-dy*k,b=dx*k;
    mesh.quad(p(u-a,v-b),p(u+dx-a,v+dy-b),p(u+dx+a,v+dy+b),p(u+a,v+b),color);
  }
  // Bent stem distinguishes turning at the end from moving sideways now.
  stroke(.1,-.106,0,.152,.052);
  stroke(.074,.046,.34,0,.052);
  for(const s of [-1,1])stroke(.32,.046+s*.094,.1,-s*.094,.052);
  if(hall){
    // Door frame and a person walking out toward the arrow.
    stroke(-.44,-.116,0,.25);
    stroke(-.44,.115,.16,0);
    stroke(-.197,.076,0,.055,.055);
    stroke(-.27,-.026,.042,.087,.055);
    stroke(-.27,-.026,-.092,-.075);
    stroke(-.27,-.026,.105,-.079);
    stroke(-.23,.027,.102,-.008);
  }else{
    // Aircraft silhouette seen from above.
    stroke(-.267,-.121,0,.269,.055);
    for(const s of [-1,1]){
      stroke(-.267,.054,s*.165,-.076,.05);
      stroke(-.267,-.079,s*.077,-.037,.034);
    }
  }
}

// The entire last section must retract with the aircraft seal. Heights
// here are measured from the door sill, including the corrugated cuffs.
export function aircraftSleeve(sleeve,pt,box,elbow,jetX,sill) {
  const end=jetX+1.6, span=-end-1.4, center=(end-1.4)/2;
  const b=(x,z,w,l,h,rise,c)=>box(x,elbow+z,w,l,sill+h,rise,c,sleeve);
  const paint=(x,z,dx,dz,width,h,c)=>stripe(sleeve,pt,x,elbow+z,dx,dz,width,h,c);
  b(center,0,span,2.94,-.22,.23,0x657081);
  b(center,0,span,2.94,2.34,.22,0xcad3db);
  b(jetX+1.8,0,1.18,2.9,1.96,.52,0x333c48);
  turnSign(sleeve,pt,jetX+2.4,elbow,false);
  turnSign(sleeve,pt,-1.55,elbow,true);
  for(let i=2;i<=7;i++) {
    paint(-i,-1.3,0,2.6,.055,.015,steel);
    // Recessed fixtures expose only the diffuser below the ceiling.
    paint(-i,.41,0,-.82,.15,2.334,0xffffff);
  }
  for(const side of [-1,1]) {
    b(center,side*1.39,span,.18,0,2.4,0x98a6ae);
    b(jetX+2.04,side*.96,.69,.8,0,2.1,0x333c48);
    b(jetX+2.41,side*.61,.07,.12,0,2,steel);
    // A continuous accordion with alternating normals catches the ceiling
    // lights. The shallow folds stop outside the walking boundary at 1.02 m.
    const cuff=(i,h)=>pt(end+1.39+i*.11,elbow+side*(i%2?1.16:1.30),h);
    for(let i=0;i<14;i++)
      sleeve.quad(cuff(i,0),cuff(i+1,0),cuff(i+1,2.34),cuff(i,2.34),i%2?0x35414a:0x465460);
    // Return both ends of the rail to the wall and keep the moving folds
    // clear. The amber curb converges at the narrower aircraft doorway.
    b(-3.43,side*1.16,3.78,.066,.93,.066,0xe7eef0);
    for(const x of [-5.32,-3.43,-1.54])
      b(x,side*1.23,.054,.17,.93,.06,0x445460);
    // Only the inner face and top of the kick plate are exposed.
    const a=-3.43-1.9*side, endX=-3.43+1.9*side;
    const toe=(x,h,depth=1.2565)=>pt(x,elbow+depth*side,h);
    sleeve.quad(toe(a,.01),toe(a,.15),toe(endX,.15),toe(endX,.01),0x33475a);
    sleeve.quad(toe(a,.15),toe(a,.15,1.2975),toe(endX,.15,1.2975),toe(endX,.15),0x33475a);
    // Fit two pairs of arrows between moving seams before the door narrows.
    for(const x of [-2.5,-4.5])for(const wing of [-1,1])
      paint(x-side*.13,side*.46+wing*.24,side*.26,-wing*.24,.09,.029,side<0?amber:mint);
    paint(-1.5,side*.96,-4.6,0,.064,.024,amber);
    paint(-6.1,side*.96,-1.45,-side*.47,.064,.024,amber);
    // High contrast edge on each rubber door bumper.
    const jamb=(z,h)=>pt(jetX+2.452,elbow+side*z,h);
    for(let i=0;i<5;i++) {
      const h=.17+i*.33;
      sleeve.quad(jamb(.555,h),jamb(.665,h+.09),jamb(.665,h+.24),jamb(.555,h+.15),amber);
    }
  }
  // Anti-slip plate and the diagonal warning band at the cabin threshold.
  paint(-8.07,-.51,0,1.02,.58,.019,ink);
  for(let i=0;i<6;i++)
    paint(-8.32,-.46+i*.16,.49,.095,.065,.024,amber);
}
