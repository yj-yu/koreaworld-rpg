// Roofs viewed from above. I has a rectangular support with the pad
// recessed between the service rooms. II spans the gap between the two
// penthouses on a diagonal girder, with two open steel arcs.
const { cos,sin,PI,SQRT1_2:k }=Math;
const steel=0x697984,cap=0xddd7c4,white=0xf5f1da;
const fixed=n=>+n.toFixed(3);

function span(kit,site,coll,y){
  const {strip,roof,face,uv,sides}=kit;
  const {h}=site;
  const pt=(u,v)=>[(u-v)*k,(u+v)*k];
  const rect=(w,d)=>[pt(-w,-d),pt(w,-d),pt(w,d),pt(-w,d)];
  function prism(box,bottom,top,tint,deck){
    for(const w of sides(box)){
      w.surface(0,w.length,bottom,top,0,tint);
      if(w.length>10){
        w.surface(.32,w.length-.32,bottom+.19,top-.14,.021,uv('vent'));
        for(let a=.6;a<w.length-.4;a+=3.2)
          w.extrusion(a-.09,a+.09,bottom,top,-.04,.27,cap);
      }
    }
    roof(box,top,deck);
    coll.push({pts:box.map(p=>p.map(fixed)),h:top===h-.04?h:fixed(top),low:fixed(bottom)});
  }
  prism(rect(10.98,5.91),y,h-.74,steel,cap);
  const plate=rect(12.54,6.98);
  prism(plate,h-.74,h-.04,cap,0x65867c);
  face(plate.map(([x,z])=>[x,h-.74,z]),steel);
  // Open rail and radial ties. No invisible square floor over the void.
  const at=(r,a)=>[r*cos(a),r*sin(a)];
  for(const b of [-1,1]){
    for(let i=0;i<14;i++){
      const angle=i=>PI/4+b*(.581+i*(PI-1.162)/14);
      const a=angle(i);
      const p=at(12.65,a),q=at(12.65,angle(i+1));
      const w=strip(p,q);
      w.extrusion(0,w.length,h-.87,h-.52,-.14,.11,steel,cap);
      w.surface(w.length,0,h-.87,h-.52,-.14,steel);
      if(i%2)continue;
      const u=6.94/Math.tan(a-PI/4)*b;
      const arm=strip(pt(u,b*6.94),p);
      arm.extrusion(0,arm.length,h-.83,h-.57,-.11,.11,cap);
      arm.surface(arm.length,0,h-.83,h-.57,-.11,steel);
    }
  }
  const arc=r=>kit.circle(0,0,r,32);
  const inside=arc(4.53),outside=arc(4.84);
  for(let i=0;i<32;i++){
    const j=(i+1)%32;
    face([outside[i],inside[i],inside[j],outside[j]].map(([x,z])=>[x,h,z]),white);
  }
  for(const b of [-1,1]){
    const mark=strip(pt(b*1.71,-2.41),pt(b*1.71,2.41));
    mark.cap(0,mark.length,h,-.33,.33,white);
  }
  strip(pt(-1.39,0),pt(1.39,0)).cap(0,2.78,h,-.28,.28,white);
  for(const w of sides(plate)){
    w.cap(.19,w.length-.19,h,-.48,-.23,white);
    for(const x of [.42,w.length-.42])
      w.surface(x-.22,x+.22,h-.53,h-.12,.058,uv('pilot'));
  }
}

export function crown(kit,site,coll,roof,far){
  const {wing,landing:[x,z],h,ry}=site;
  const gear=(a,b,w,d,t)=>{
    kit.plant(a,b,w,d,roof,t);
    coll.push([a-w/2,a+w/2,b-d/2,b+d/2,fixed(roof+t+.064),ry,roof]);
  };
  if(site.phase===2){
    span(kit,site,coll,roof);
    gear(-7.1,-16.8,6.25,3.91,2.13);
    gear(7.1,16.8,6.25,3.91,2.13);
    far.push([-10.6,10.6,-10.6,10.6,roof,h,steel]);
    return;
  }
  const office=wing==='D';
  const w=office?22.16:19.83,d=office?12.5:10.72;
  const plate=kit.helipad(x,z,w,d,roof,h,0xb99177);
  coll.push([-w*.32,w*.32,z-d*.32,z+d*.32,h-.47,ry,roof],[...plate,ry,h-.5]);
  far.push([-w/2,w/2,z-d/2,z+d/2,roof,h,steel]);
  for(const side of [-1,1]){
    const room=side*(office?15.77:12.11);
    const rw=office?7.58:3.9;
    gear(room,z,rw,d-.68,h-roof-1.26);
    if(!office)gear(side*6.63,9.48,8.24,4.76,1.28);
    const wall=kit.strip([-w/2,z+d*.5*side],[w/2,z+d*.5*side]);
    for(const t of [.41,w-.41])
      wall.surface(t-.2,t+.2,h-.46,h-.12,-.037*side,kit.uv('pilot'));
  }
  if(office){
    // Glazed roof of the low atrium, below the north machine room.
    kit.block(-14.87,14.87,-4.83,14.63,roof,roof+1.16,steel,0x405f6a);
    for(let j=0;j<=11;j++){
      const v=-4.75+1.75*j;
      kit.block(-14.9,14.9,v-.09,v+.09,roof+1.13,roof+1.39,steel,cap);
    }
    for(let u=-14.81;u<15;u+=3.7)
      kit.block(u-.066,u+.066,-4.83,14.63,roof+1.12,roof+1.29,steel);
    coll.push([-14.9,14.9,-4.83,14.63,roof+1.39,ry,roof]);
  }
}
