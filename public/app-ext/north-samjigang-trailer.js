// Only the red load bed and a raised side can be seen in the photo.
// The running gear is drawn as a parked farm trailer, an estimate.
import {rod} from './north-moorings.js';
import {boxOfFish,mark} from './north-samjigang-tank.js';
import {seine} from './north-samjigang-paint.js';

const {PI,sin,cos}=Math;
const red=0xac3634,lip=0xd24939,shade=0x852d2d,iron=0x494948;
const tin=0x928576,wood=0x977047,tyre=0x262627;
function wheel(kit,h,k){
  const profile=[[-.091,.172,iron],[-.107,.285,tyre],[-.065,.328,0x383632],
    [.057,.328,tyre],[.108,.278,0x2c2b2a],[.103,.181,tin],[.112,.148,shade],
    [.061,.124,red],[.057,.061,shade],[.121,.05,iron]];
  const ring=(i,j)=>{
    const [u,r]=profile[j],a=PI*i/9;
    return [(.823+u)*k,h+r*cos(a),.126+r*sin(a)];
  };
  for(let i=0;i<18;i++){
    for(let j=0;j<profile.length-1;j++){
      kit.face(ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1),profile[j][2],null,.813);
    }
    kit.face([k*.947,h,.126],ring(i,9),ring(i+1,9),null,iron);
    kit.face([k*.71,h,.126],ring(i,0),ring(i+1,0),null,iron);
    if(i%3===0){
      const a=PI*i/9;
      kit.box(k*.899,h+.094*cos(a),.126+.094*sin(a),.027,.023,.021,tin);
    }
    if(i%2){
      const t=PI*(i+.5)/9;
      for(const side of [-1,1]){
        const point=(u,q)=>[k*(.823+side*u),h+.328*cos(t+q),.126+.328*sin(t+q)];
        kit.face(point(.051,-.09),point(0,0),point(0,.061),point(.051,-.027),0x1e1e1f);
      }
    }
  }
  kit.box(k*.837,h-.041,.556,.225,.429,.036,0x2e3033);
  kit.box(k*.837,h+.374,.127,.256,.047,.657,red);
  for(const t of [-1,1])rod(kit,[k*.938,h+.37,.121+t*.32],[k*.938,h+.196,.126+t*.433],.026,red);
}

export function* trailer(kit,ground,block){
  const x=4.337,z=-27.56,angle=22,r=angle*PI/180;
  const at=(u,v)=>[x+u*cos(r)-v*sin(r),z+v*cos(r)+u*sin(r)];
  const y=ground(x,z)+.062;
  const height=(u,v)=>ground(...at(u,v))+.062-y;
  const {box}=kit;
  mark(kit,ground,x,z,.932,1.243,.394);
  for(const k of [-1,1])mark(kit,ground,...at(.823*k,.126),.257,.392,.314);
  mark(kit,ground,...at(0,-1.828),.219,.23);
  kit.place(x,y,z,angle);
  for(const k of [-1,1]){
    const hub=height(.823*k,.126)+.323;
    wheel(kit,hub,k);
    rod(kit,[.803*k,hub,.126],[0,.319,.126],.045,iron);
    for(let j=0;j<4;j++)box(.55*k,.401+j*.024,.126,.093,.02,.671+j*.157,iron);
    box(.451*k,.596,.01,.098,.221,2.15,shade);
    rod(kit,[.469*k,.608,-.891],[k*.029,.497,-2.164],.053,iron);
    box(.867*k,.926,.06,.052,.467,2.131,red);
    for(const h of [.752,.839,.998,1.159])box(.878*k,h,.042,.071,.045,2.199,lip);
    for(const v of [-1.018,.064,1.1])box(.907*k,.947,v,.052,.499,.062,shade);
    yield;
  }
  box(0,.529,-2.184,.167,.052,.211,tin);
  const rest=height(0,-1.828);
  box(0,(.58+rest)/2,-1.828,.083,.58-rest,.084,iron);
  box(0,rest+.021,-1.828,.208,.049,.172,wood);
  box(0,.694,.059,1.766,.093,2.169,shade);
  for(let i=0;i<8;i++)box((i-3.5)*.208,.746,.074,.201,.027,2.057,i%2?wood:0x976a40);
  for(const k of [-1,1]){
    const v=k<0?-1.01:1.098;
    box(0,.964,v,1.745,.427,.057,red);
    for(const h of [.764,.826,.893,.96,1.027,1.094,1.161])
      box(0,h,v+.039*k,1.795,.029,.028,h>.93?lip:shade);
    for(const j of [-1,1]){
      const u=j*.446;
      box(u,.604,v,.332,.132,.093,shade);
      box(u,.618,v+.056*k,.283,.073,.039,0xb5291b);
      box(u+.139*j,.618,v+.061*k,.073,.073,.04,0xf4962b);
      for(const d of [-1,1]){
        rod(kit,[u+.221*d,.774,v+.06*k],[u+.337*d,1.164,v+.06*k],.026,lip);
        box(u+.273*d,.722,v+.071*k,.091,.118,.051,iron);
      }
    }
  }
  for(const v of [-1.014,-.412,.173])box(.891,1.348,v,.044,.444,.044,red);
  for(const h of [1.314,1.56])box(.891,h,-.419,.041,.043,1.218,lip);
  for(const u of [-.699,-.233,.233,.699])box(u,1.372,-1.032,.05,.435,.044,red);
  box(0,1.572,-1.032,1.81,.053,.059,lip);
  for(const i of [-1,0,1]){
    boxOfFish(kit,i*.546,.761,-.721);
    if(i>=0)boxOfFish(kit,i*.542,1.086,-.715);
  }
  for(let i=0;i<6;i++){
    const u=-.691+i*.179;
    const p=(v,h,l)=>[u+l,h+.043*cos(4*i),v];
    kit.face(p(.689,.771,0),p(.689,.771,.185),p(.499,1.067,.21),p(.499,1.067,0),0x665540,seine);
    kit.face(p(.499,1.067,0),p(.499,1.067,.21),p(-.377,.818,.167),p(-.377,.818,-.036),0x525649,seine);
  }
  // Loose coils around a short toggle lying over the rolled net.
  const p=(i,j)=>{
    const a=i*PI/7;
    return [.464+(.201+.018*cos(a*j))*cos(a),.788+j*.026+.008*sin(3*a),.436+.261*sin(a)];
  };
  for(let j=0;j<5;j++)for(let i=0;i<14;i++)
    rod(kit,p(i,j),p(i+1,j),.014,j%2?0xc59864:0xb0925e);
  rod(kit,[.388,.907,.264],[.595,.915,.725],.029,wood);
  block(...at(0,.061),.943,1.107,1.646,angle);
  block(...at(0,-1.65),.178,.652,.709,angle);
  kit.place(0,0,0,0);
}
