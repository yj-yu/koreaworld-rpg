// The podium, main tower and each crown share the same coordinate
// system. Turn the rooftop equipment to follow its own wing instead
// of the adjoining street. Only one of each pair has a landing pad.
import { soffit } from './yeouido-facades.mjs';

const trim=0xdabda3,stone=0xc3aa91,lid=0x998e85,edge=0x706d68;
const white=0xe7e1cf,paint=0xf4ecd3;
function roofFrame(x,z,degrees){
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return (w,d,u=0,v=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
    const t=u+i*w/2,b=v+j*d/2;
    return [x+t*c+b*s,z+b*c-t*s];
  });
}

function machine(kit,plan,y,top){
  const sides=kit.tier(plan,y,top,lid);
  for(const w of sides){
    const {length:l,extrusion:rib}=w;
    w.surface(0,l,y,top,0,trim);
    if(l>2.41 && top-y>1.9){
      const n=Math.ceil(l/4);
      for(let i=0;i<n;i++){
        const c=l*(i+.5)/n;
        w.surface(c-.73,c+.73,y+.74,top-.64,.027,kit.uv('vent'));
      }
    }
    rib(-.075,l+.075,top-.23,top,-.09,.22,stone,white);
    rib(0,l,y+.13,y+.44,-.04,.11,edge,stone);
  }
}

function deck(kit,site,shape){
  const {h,landing:[x,z]}=site;
  const {roof,padAngle}=shape;
  const rect=roofFrame(x,z,padAngle);
  const floor=h-.94,deckTop=h-.028;
  const plan=rect(17.32,15.88);
  machine(kit,rect(15.61,13.31),roof,roof+4.05);
  machine(kit,rect(14.16,12.43),roof+4.05,floor);
  kit.proxy([x-7.81,x+7.81,z-7.03,z+7.03],roof,h,trim,0);
  // A single solid plate projects beyond the louvred plant room.
  kit.volume(plan,floor,h,0);
  soffit(kit,plan,floor,edge);
  for(const w of kit.sides(plan)){
    w.surface(0,w.length,floor,deckTop,0,stone);
    w.surface(0,w.length,deckTop-.15,deckTop,.07,white);
    for(const t of [.31,w.length/2,w.length-.31]){
      w.surface(t-.17,t+.17,floor+.13,deckTop-.26,.04,kit.uv('light'));
    }
    w.cap(.28,w.length-.28,h,-.49,-.27,paint);
  }
  kit.roof(plan,deckTop,0x918e85);
  const outer=kit.circle(x,z,6.19,40),inside=kit.circle(x,z,5.8,40);
  for(let j=0;j<40;j++){
    const k=(j+1)%40;
    kit.face([outer[j],inside[j],inside[k],outer[k]].map(([u,v])=>[u,h,v]),paint);
  }
  for(const u of [-1.78,1.78])kit.roof(rect(.67,5.94,u),h,paint);
  kit.roof(rect(2.89,.68),h,paint);
}

export function galleryRoof(kit,site,shape){
  const {roof,second}=shape;
  deck(kit,site,shape);
  if(second){
    const [x,z,a]=second,rect=roofFrame(x,z,a);
    const y=roof+6.42;
    machine(kit,rect(14.33,12.67),roof,y);
    const rim=kit.tier(rect(15.08,13.02),y,y+.48,0x8b8984);
    for(const w of rim){
      w.surface(0,w.length,y,y+.48,0,white);
      kit.edge(w,0,w.length,y+.48,.44);
    }
    kit.proxy([x-6.31,x+6.31,z-6.31,z+6.31],roof,y+.48,stone,0);
  }
  // The paired wings meet above a narrower row of apartments. Keep
  // the service lane and its low ventilators along this strip.
  function vents(x,z){
    kit.plant(x,z,5.3,2.68,roof,1.52);
    kit.volume(kit.rect(x-2.65,x+2.65,z-1.34,z+1.34),roof,roof+1.584);
  }
  // Auxiliary hatches and two independent runs of ventilation on the
  // narrow roof between the paired wings.
  if(site.wing==='A'){
    vents(13.58,3.9);
    kit.shed([.74,17.08,-4.1,-1.72],roof,roof+2.12);
    kit.shed([1.93,7.19,2.61,5.86],roof,roof+1.38);
    kit.garden([-31.76,-28.19,-4.51,-2.16],roof);
    kit.garden([29.77,33.98,11.61,13.34],roof);
  }else if(site.wing==='B'){
    vents(3.43,16.63);
    kit.shed([-.54,6.21,-8.12,-5.33],roof,roof+3.65);
    kit.shed([11.41,14.28,6.47,15.61],roof,roof+1.54);
    kit.garden([-10,-7.47,5.03,10.57],roof);
  }else{
    vents(-2.34,3.53);
    kit.shed([-5.18,11.67,7.84,10.59],roof,roof+2.38);
    kit.shed([2.24,5.66,1.51,5.79],roof,roof+1.78);
    kit.garden([-15.52,-11.71,6.13,8.12],roof);
    kit.garden([17.47,21.47,8.31,10.96],roof);
  }
}
