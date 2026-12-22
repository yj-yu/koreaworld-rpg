// Completed office block and north studios at Mokdongseo-ro.
import { broadcastRoof } from './sbs-mast.mjs';

const ivory=0xd2d8d5,silver=0x9badaf,slate=0x455d64,steel=0x586e76;
const black=0x263c44,blue=0x5a888f,stone=0xb7afa1;
const roof=104;

function elevation(kit,w,south){
  const {uv,nameplate,base,volume}=kit;
  const {length:l,surface,extrusion:rib,cap}=w;
  const a=8.53,b=l-a,pitch=(roof-base)/20;
  // North windows behind the studio have a continuous, more reflective face.
  const side=south?[0,1]:[1,0];
  surface(0,l,base,roof,0,uv('office',...side));
  for(const [left,right] of [[0,a],[b,l]]){
    surface(left,right,base,roof,.48,uv('office',left/l,right/l));
    for(const x of [left+.27,right-.27])
      rib(x-.31,x+.31,base,roof+.78,-.18,1.14,ivory);
    for(let j=1;j<=20;j++){
      const y=base+j*pitch;
      rib(left-.04,right+.04,y-.97,y,.35,1.13,ivory,silver,steel);
    }
    rib(left-.1,right+.1,roof,roof+.78,-.92,1.21,ivory);
  }
  // Recessed technical floor, paired rails and the five support bays.
  const low=base+10*pitch,high=low+pitch*1.24;
  surface(a,b,low,high,.09,uv('vent'));
  for(let k=0;k<=5;k++){
    const x=a+(b-a)*k/5;
    rib(x-.32,x+.32,low,high,.02,1.02,ivory);
  }
  for(const y of [low+.91,low+1.31,high])
    rib(a,b,y-.21,y,.11,1.22,silver,ivory,slate);
  for(let j=1;j<20;j++){
    if(j===11)continue;
    const y=base+j*pitch;
    rib(a,b,y-.32,y,-.04,south?.66:.26,south?black:steel,silver);
    if(south)surface(a,b,y-.1,y,.665,0xa4b9bf);
  }
  // Open brise-soleil. Leave sky visible through the upper grille.
  rib(a,b,roof-.35,roof+.24,-1.1,1.32,steel,silver);
  for(let i=0;i<=24;i++){
    const s=a+(b-a)*i/24;
    rib(s-.088,s+.088,roof,roof+6.29,-.56,.67,steel);
    rib(s-.112,s+.112,roof+5.96,roof+6.34,-1.3,3.67,slate,silver);
  }
  for(const d of [.34,1.25,2.16,3.07])
    rib(a-.84,b+.84,roof+6.33,roof+6.5,d,d+.28,steel,silver);
  for(const y of [roof+1.24,roof+4.42,roof+5.93])
    rib(a,b,y-.18,y,.49,.854,black,silver);
  cap(a,b,roof+5.88,.94,.53,uv('liner'));
  nameplate(w,l/2,roof+.59,1.39,4.38,'방송센터');
  // A person can fly under the eave but not through the uprights.
  const rim=(d,D,y,h)=>{
    const points=[[a,d],[b,d],[b,D],[a,D]].map(([s,t])=>{
      const [x,,z]=w.p(s,0,t);
      return [x,z];
    });
    volume(points,y,h);
  };
  rim(-.56,.67,roof,roof+5.96);
  rim(-1.3,3.67,roof+5.96,roof+6.5);
}

function office(kit){
  const {site:{landing:[x,z]},base,rect,sides,strip,uv,volume,proxy}=kit;
  const core=rect(-9.03,45.81,-11.56,12.40);
  const walls=sides(core);
  kit.roof(core,roof,0x68777e);
  volume(core,base,roof);
  // Regular seams and maintenance strips under the rooftop equipment.
  for(let k=0;k<=12;k++){
    const x=2.38+k*3.32;
    kit.roof(rect(x-.059,x+.059,-10.84,11.73),roof+.018,0x98a4a5);
  }
  for(let k=0;k<7;k++){
    const z=-10.37+k*3.59;
    kit.roof(rect(2.4,42.16,z-.071,z+.071),roof+.031,0x9babac);
  }
  for(const z of [-2.31,1.04]){
    kit.block(2.38,41.8,z-.074,z+.074,roof,roof+.34,silver);
    kit.block(2.38,41.8,z-.17,z+.17,roof+.34,roof+.41,slate,ivory);
  }
  proxy([-9.03,45.81,-11.56,12.4,base,roof,0x83a6ab],-14);
  proxy([-.41,37.21,-11.82,12.66,roof,roof+6.23,steel],0);
  elevation(kit,walls[0],false);
  elevation(kit,walls[2],true);
  for(const i of [1,3]){
    const w=walls[i];
    w.surface(0,w.length,base,roof,0,uv('office',.25,.75));
  }

  // The western end is round. Keep the horizontal ribs continuous
  // across the arc, with the curved curtain wall under the landing pad.
  const ring=kit.circle(x,z,10.45,24);
  const bow=ring.slice(6,19);
  kit.roof(bow,roof,steel);
  volume(bow,base,roof);
  proxy([x-9.11,x+.1,z-9.32,z+9.32,base,roof,blue],-14);
  for(let i=0;i<bow.length-1;i++){
    const w=strip(bow[i],bow[i+1]);
    w.surface(0,w.length,base,roof,0,uv('office',2*i/32,(2*i+2)/32));
    w.extrusion(-.094,.094,base,roof,-.15,.27,steel,silver);
    for(const y of [base+2.8,base+47.72,roof])
      w.extrusion(-.14,w.length+.14,y-.56,y,-.15,.54,silver,ivory,slate);
  }
  const side=rect(45.71,51.62,-4.4,5.63);
  volume(side,base,roof);
  proxy([45.71,51.62,-4.4,5.63,base,roof,slate],-14);
  kit.roof(side,roof,slate);
  // Projecting landings at the east exit stair.
  for(const w of sides(side).slice(0,3)){
    const {length:l,surface,extrusion:rib}=w;
    surface(0,l,base,roof,0,uv('office',.56,.75));
    for(let k=1;k<=20;k++){
      const h=base+(roof-base)*k/20;
      rib(-.38,l+.38,h-.48,h,-.04,1.13,slate,silver,black);
    }
    rib(-.19,.19,base,roof,-.17,.67,steel);
  }
}

function helideck(kit){
  const {site:{h,landing:[x,z]},uv,solid,circle,rect,proxy}=kit;
  solid(circle(x,z,5.32,16),roof,h-.77,slate,steel);
  solid(circle(x,z,10.54,32),h-.77,h,ivory,0x505f64,0);
  proxy([x-7.47,x+7.47,z-7.47,z+7.47,roof,h,steel],0);
  const band=(r,b,tint)=>{
    const outer=circle(x,z,r,40),inner=circle(x,z,r-b,40);
    for(let i=0;i<40;i++){
      const j=(i+1)%40;
      kit.face([outer[i],inner[i],inner[j],outer[j]].map(([a,b])=>[a,h+.012,b]),tint);
    }
  };
  band(10.21,.22,ivory);
  band(8.18,.42,0xf1f3e8);
  const paint=0xf4f5e7;
  // The letter is oriented across the long axis of the building.
  for(const a of [-2.12,2.12])kit.roof(rect(x-3.55,x+3.55,z+a-.35,z+a+.35),h+.012,paint);
  kit.roof(rect(x-.35,x+.35,z-1.77,z+1.77),h+.012,paint);
  for(const [i,w] of kit.sides(circle(x,z,10.54,32)).entries()){
    const {length:l,extrusion:rib,surface}=w;
    if(i%2===0){
      rib(l/2-.15,l/2+.15,h-1.39,h-.77,-5.37,-.13,steel);
      surface(l/2-.21,l/2+.21,h-.53,h-.24,.019,uv('light'));
    }
    if(i%4===0)rib(l/2-.23,l/2+.23,roof,h-.77,-3.03,-2.43,steel);
  }
}

function studios(kit){
  const {rect,sides,uv,solid,volume,proxy}=kit;
  // The low parcel already has the arcade and its connectors. Wrap
  // the upper storeys down past the old roof on the rising pavement.
  const low=11.96,top=40.63;
  function wing(box,h,tint,caps){
    const ring=rect(...box);
    volume(ring,low,h);
    proxy([...box,low,h,tint],-9);
    kit.roof(ring,h,0x848983);
    for(const w of sides(ring)){
      const {length:l,surface,extrusion:rib}=w;
      surface(0,l,low,h,0,uv('studio',0,Math.min(1,l/57)));
      rib(-.06,l+.06,h-.57,h,-.13,.33,tint,ivory);
      for(let j=1;j<4;j++){
        const y=low+(h-low)*j/4;
        surface(0,l,y-.16,y,.04,steel);
      }
      if(caps && l>32)for(const x of [l*.27,l*.74]){
        rib(x-2.43,x+2.43,low,h+.36,.016,.59,stone,ivory);
        rib(x-2.32,x+2.32,h-5,h+.38,.6,.73,slate,silver);
      }
    }
  }
  wing([-8.84,44.48,-66.6,-30.68],top,stone,true);
  wing([-17.41,-8.79,-57.58,-32.74],top-3,steel,false);
  wing([44.4,53.37,-57.45,-32.57],top-3,steel,false);
  wing([-.86,36.62,-30.77,-11.38],20.71,steel,false);
  for(const x of [-6.79,42.23])for(const z of [-64.6,-27.62])
    solid(kit.circle(x,z,2.35,12),low,top+.25,silver,steel);
  for(const x of [-1.36,36.87])
    solid(rect(x-4.3,x+4.3,-60.3,-36.58),top,top+3.58,stone,steel);
  for(const z of [-57.81,-51.44,-45.04,-38.72]){
    kit.plant(17.83,z,10.24,4.8,top,1.9);
    volume(rect(12.71,22.95,z-2.4,z+2.4),top,top+1.964);
  }
}

export function broadcastingCentre(kit){
  office(kit);
  helideck(kit);
  broadcastRoof(kit);
  studios(kit);
}
