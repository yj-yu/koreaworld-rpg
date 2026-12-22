// Bundang Doosan Tower, KR 22,44 #53 and OSM way 985748308.
// OpenStreetMap contributors (ODbL). Dimensions and estimates in the audit.
import {PNG} from 'pngjs';
import {createHeritageBuilder,addBox,addQuad,addStrut,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const id='bundang-doosan',name='분당두산타워',title='Bundang Doosan Tower';
const x=11248,z=22447,top=120,deck=60;
const plan=[[28.5,-6.8],[28,61.9],[-31.7,61.5],[-30.9,-53.8],[2.7,-53.5],[2.4,-7]];
const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.26,metal:.28}});
const silver=0xb5c0c6,ink=0x25303a,steel=0x5c707e;
const box=(...args)=>addBox(b,...args);
const beam=(a,c,r=.12,color=silver)=>addStrut(b,a,c,r,color);
const uv=[],coll=[],far=[],walls=[];
const random=mulberry32(985748308);
const day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
// Two strips of tenant windows. Keep structural lights above the facade UVs.
for(let i=0;i<512*80;i++)night.data.set(i%512<256?[255,21,8,255]:[249,191,126,255],4*i);
for(let j=0;j<27;j++)for(let k=0;k<128;k+=4){
  const occupied=random()<(j>=21?.45:.24);
  for(let c=0;c<4;c++){
    const lit=occupied&&random()<.86;
    const tint=random()*19;
    const light=random()<.17?[254,212,148]:[163,217,243];
    for(let u=0;u<4;u++)for(let v=0;v<16;v++){
      const i=4*((511-j*16-v)*512+(k+c)*4+u);
      const f=tint+3.2*j,frame=!u||v<3;
      day.data.set(frame?[122,145,151,255]:[84+f,105+f,116+f,255],i);
      night.data.set(lit&&!frame?[...light.map(a=>a*(v===13?1:v>9?.68:.36)),255]:[4,8,13,255],i);
    }
  }
}
function mass(x0,x1,z0,z1,low,h,color,wall){
  const pts=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  coll.push({pts,h,...(low>0?{low}:{})});
  far.push(['b',(x0+x1)/2,low,(z0+z1)/2,x1-x0,h-low,z1-z0,0,color]);
  walls.push(wall);
  return pts;
}
// The opening below the bridge faces the expressway to the west.
function office(south){
  const x0=-30,x1=2,z0=south?20:-53,z1=south?61:-10;
  const high=south?110:90,rows=south?25:20;
  const pts=mass(x0,x1,z0,z1,-8,high,0x7495a6,2);
  let col=south?64:0;
  box(x0,x1,-8,0,z0,z1,ink);
  box(x0,x1,high-.5,high,z0,z1,steel);
  for(let i=0;i<4;i++){
    const [a,c]=pts[i],[e,f]=pts[(i+1)%4],len=Math.hypot(e-a,f-c);
    const p=(s,y,d=0)=>[a+(e-a)*s+(f-c)*d/len,y,c+(f-c)*s-(e-a)*d/len];
    const strip=(l,r,y,h,d,color,mat=0)=>addQuad(b,p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),color,mat);
    const n=Math.floor(len/2.4);
    strip(0,1,0,high,0,0xffffff,BUCKET.WATER);
    const l=col/128,r=(col+n)/128,t=1-(rows*16-.5)/512;
    uv.push(l,1-.5/512,l,t,r,t,r,1-.5/512);
    col+=n;
    for(let k=0;k<n;k++)beam(p(k/n,0,.14),p(k/n,high,.14),.14,steel);
    for(let j=0;j<rows;j++){
      const y=j*high/rows;
      strip(0,1,y,y+.33,.08,silver);
    }
    if(south&&i===3)for(let j=0;j<22;j++)beam(p(0,1+j*1.12,.52),p(1,1+j*1.12,.52),.18);
    if(south){
      for(let j=0;j<=n*2;j++)beam(p(j/(2*n),high-.3),p(j/(2*n),top),.21);
      for(let j=0;j<=4;j++)beam(p(0,high+j*2.45),p(1,high+j*2.45),.16);
    }
  }
  if(col>(south?128:64))throw Error('Facade UV overflow');
}
office(false);
office(true);
mass(-30,2,-53,20,90,120,steel,10);
box(-30,2,90,119.4,-53,20,ink,0,{bottom:true});
for(const a of [-30,2]){
  for(let j=0;j<29;j++)box(a-.41,a+.41,90.4+j,90.73+j,-53,20,silver);
}
for(let j=0;j<29;j++)box(-30,2,90.4+j,90.73+j,-53.4,-53,silver);
mass(-30,2,20,61,110,120,silver,10);
box(-26,-2,110,118,25,56,ink);
// Eastern service wing ends south of the community centre.
mass(2,28,20,61,-8,24,steel,2);
box(2,28,-8,24,20,61,steel);
for(let j=0;j<6;j++){
  const y=j*4+.4;
  for(let k=0;k<12;k++){
    const lit=random()<.24;
    box(28,28.2,y,y+3.1,20.5+k*3.35,23.5+k*3.35,lit?0xb9a882:ink,lit?BUCKET.GLOW:0);
  }
  for(const c of [20,61]){
    box(2,28,y,y+3,c-.1,c+.1,ink);
    for(let k=0;k<8;k++){
      const lit=random()<.18;
      box(2.4+k*3.2,5.3+k*3.2,y+.2,y+2.9,c-.16,c+.16,lit?0x9a8f75:0x485e68,lit?BUCKET.GLOW:0);
    }
  }
  box(2,28.4,y+3.1,y+3.57,19.7,61.3,silver);
}
// Cover the eastern doors with a suspended steel and glass canopy.
box(28.2,28.6,0,7.6,25,38,ink);
box(28.4,33,5.7,6,24,39,steel,0,{bottom:true});
box(32.9,33.1,5.74,5.92,24,39,0xcab791,BUCKET.GLOW);
for(let j=0;j<8;j++){
  const c=25.2+1.6*j;
  box(28.6,28.7,.25,5.6,c,c+1.47,0xb8a581,BUCKET.GLOW);
  box(28.7,28.81,3.65,3.81,c,c+1.47,steel);
  beam([28.75,0,c],[28.75,5.7,c],.08);
  if(j%2===0)beam([28,8.6,c],[33,6,c],.07);
}
// Recessed office glazing behind the west and east louvres.
for(const a of [-30,2]){
  const side=a<0?-1:1;
  for(let j=0;j<7;j++){
    const y=90.2+j*4.18;
    const q=(t,h)=>[a+.08*side,h,side*(t-.5)*72-16.5];
    addQuad(b,q(0,y),q(0,y+4),q(1,y+4),q(1,y),0xffffff,BUCKET.WATER);
    const t=1-(j+19)*16/512;
    uv.push(.02,t,.02,t-.03,.4,t-.03,.4,t);
  }
}
for(let i=0;i<12;i++){
  const a=-29+i*2.7;
  box(a,a+.14,89.75,90,-10,20,steel,0,{bottom:true});
}
for(const c of [-44,-30,-16,-2,12,32,46]){
  const h=c>20?118:119.4;
  box(-23,-6,h-.3,h+.02,c-4,c+4,steel);
  for(let j=0;j<12;j++)box(-22.6,-6.4,h+.02,h+.08,c-3.6+j*.6,c-3.28+j*.6,ink);
}
for(const a of [-30,2])for(const c of [-53,20,61]){
  box(a-.31,a+.31,119.2,120,c-.31,c+.31,0xea3015,BUCKET.GLOW);
}
await writeOffice({id,name,title,x,z,top,deck,gu:'경기 성남시',dem:77.31,treeRadius:24,glassShadow:true,
  plan,coll,far,walls,radius:72,b,uv,day,night,
  notes:'Original procedural exterior by scripts/gen-bundang-doosan.mjs. Outline and height from OpenStreetMap contributors (ODbL), way 985748308. Facade reference Bundang_Doosan_Tower.jpg on Wikimedia Commons. Bridge clearance, equipment, entrances and lights estimated.'});
