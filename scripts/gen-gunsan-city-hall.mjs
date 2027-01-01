// Gunsan City Hall. OpenStreetMap contributors (ODbL), ways 94665856,
// 1071041830, 1071041831 and 1071041846. The heights, finishes,
// window layout and planting on the south drive are estimates.
import {addBox,addBlob,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,inset,lathe,letters,outward,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const id='gunsan-city-hall',name='군산시청',x=-21277,z=177389,ry=-3.13848;
const {min,max,ceil,floor,PI,sin,cos}=Math;
const rand=mulberry32(94665856);
const skin=civicGlass({seed:94665856,base:[38,48,55],occupancy:.38,rough:.315,metal:.24});
const {b,lit,glass,paint,setPixel,entrance}=skin;
const {grade,plat,project,plane}=civicGrade(b,ry);
const skirt=-6.814,court=.427,deck=1.087,band=deck+5.723;
const base=deck+15.06,top=49.616;
const ivory=0xe9e5df,stone=0xdedbd2,ash=0x999896,grey=0x7e807b;
const roof=0xa0a39f,green=0x66867a,pearl=0xefece3,concrete=0xc1c1bd;
const ink=0x2b3137,iron=0x414446,wood=0x695344,steel=0x8e938f;
const trim=0x444b51,metal=0x60686c,tile=0xcecac4,plank=0x736559;
const coll=[],far=[],viewColl=[],viewWalls=[];
const box=(...args)=>addBox(b,...args);
const bar=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(points,c)=>b.pushQuad(0,...points,c);
const horizontal=(u,d,v,w,h)=>[[u,h,w],[d,h,w],[d,h,v],[u,h,v]];
const panel=(f,a,d,y,h,t)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
const south=(a,d,v)=>wallFrame([a,v],[d,v]);
const north=(a,d,v)=>wallFrame([d,v],[a,v]);
const east=(v,w,u)=>wallFrame([u,w],[u,v]);
const west=(v,w,u)=>wallFrame([u,v],[u,w]);
function wall(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low==null?{}:{low})});
}
function mass(P,y,h,c,cap=roof){
  prism(b,P,y,h,c,{roofHex:cap,bottom:y!==skirt});
  wall(P,h,y===skirt?undefined:y);
}
const block=(a,d,v,w,y,h,c,cap)=>mass(rect(a,d,v,w),y,h,c,cap);
function farWing(a,d,v,w,y,h,c){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}

// There is a ridge in the elevation raster under the back of the
// office block. Base the court on a point near the visitor entrance.
// Keep the north service lane a little higher than the south garden.
{
  const q=44*105+74,bench=[];
  for(let j=37;j<=47;j++)for(let i=69;i<=80;i++){
    const p=j*105+i;
    if(p!==q)bench.push([p-q,max(0,min(3,41-j))]);
  }
  writeLandmarkPads([[-22,177,q,bench]]);
}

// Thin horizontal courses of cream stone occupy the strip above the
// glazing. Keep the bottom rows of the same atlas for the entrance.
for(let j=0;j<60;j++)for(let i=0;i<504;i++){
  const k=(i%18===0||j%10===0?-24:0)+rand()*4+2.6*sin(floor(i/18)*.473+floor(j/10)*3.251);
  setPixel(i+2,j+34,[225+k,222+k,216+k],[0,0,0]);
}
function clad(f,y,h,t=.022){
  const n=ceil(f.L/29.82),m=ceil((h-y)/4.861);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const p=y+(h-y)*j/m,q=y+(h-y)*(j+1)/m;
    paint(panel(f,f.L*i/n,f.L*(i+1)/n,p,q,t),2,505,34,93);
  }
}
for(let j=0;j<8;j++){
  for(let i=0;i<32;i++){
    const open=rand()<.229,light=rand()<(j===7?.19:.31),blind=rand()<.327?floor(rand()*23):0;
    const k=rand()*17;
    for(let r=0;r<30;r++)for(let s=0;s<15;s++){
      const u=(i+s/15)/32,v=(j+r/30)/8;
      const reflection=k+14*sin(12.13*u+v)+13*sin(18.2*u+v*11)+7*cos(s*.358)+12*(1-v);
      const mullion=!s||s===14||!r||r===29||r===21;
      const warm=i>=10&&i<=21;
      let day=[42,51,58].map(k=>k+reflection),night=[2,4,5];
      if(blind>r)day=[96,98,98].map(t=>t+reflection*.67-(r%2)*6);
      if(light)night=(warm?[219,186,131]:[161,183,193]).map(t=>
        t*(r<blind?.53:r<6?1.09:r>21?.31:.814));
      if(open&&r>21)day=r===22?[165,169,163]:[23,31,34];
      if(mullion){day=[34,39,43];night=[0,0,0];}
      setPixel(i*15+s+2,j*30+r+104,day,night);
    }
  }
}
const gates=[0,1,2].map(slot=>entrance({left:126*slot,top:471,leaves:4,slot,glow:.798}));
function pane(f,a,d,y,h,bays,rows=1,t=.079){
  glass(panel(f,a,d,y,h,t),bays,rows,floor(rand()*(64-bays)),5+floor(rand()*(7-rows)));
  for(let j=0;j<=bays;j++){
    const u=a+(d-a)*j/bays;
    rib(b,f,u-.034,u+.034,y,h,t-.042,t+.054,ink,{ends:false,under:false});
  }
  rib(b,f,a-.056,d+.056,y-.062,y+.025,-.018,t+.114,trim,{ends:false});
}

// Eight rows of windows turn around a shallow projection above the
// three taller public floors. Narrow stair windows join the sill lines.
const axis=.426,L=-33.713,R=33.178,F=-5.636,B=17.106,face=F-1.121;
const rise=3.574,parapet=base+8*rise+.344;
const mid=7.248,span=25.418;
const tower=[[L,F],[axis-mid,F],[axis-mid,face],[axis+mid,face],[axis+mid,F],[R,F],[R,B],[L,B]];
mass(tower,skirt,parapet,ivory);
farWing(L,R,F,B,base,parapet,'#a5a3a0');
const wings=[south(L,axis-mid,F),south(axis-mid,axis+mid,face),south(axis+mid,R,F)];
const behind=north(L,R,B);
for(const f of [...wings,behind,east(F,B,L),west(F,B,R)])clad(f,base+.042,parapet-.07);
function ribbon(f,a,d,index,col,n,y,h){
  const j=7-index;
  paint(panel(f,a,d,y,h,.076),2+col*15,1+(col+n)*15,104+j*30,133+j*30);
  rib(b,f,a-.052,d+.052,y-.093,y+.02,-.055,.238,iron,{ends:false});
  rib(b,f,a-.047,d+.047,h-.016,h+.069,-.043,.146,metal,{ends:false});
  for(let k=0;k<=n;k+=2){
    const t=a+(d-a)*k/n;
    rib(b,f,t-.027,t+.027,y+.02,h-.016,.057,.113,ink,{ends:false,under:false});
  }
}
for(let j=0;j<8;j++){
  const y=base+.457+rise*j,h=y+2.025;
  if(j<7){
    ribbon(wings[0],axis-span-L,wings[0].L-.019,j,0,12,y,h);
    ribbon(wings[1],.033,2*mid-.031,j,12,8,y+.168,h+.348);
    ribbon(wings[2],.017,span-mid,j,20,12,y,h);
    for(const s of [-1,1]){
      const f=s<0?east(face,F,axis-mid):west(face,F,axis+mid);
      glass(panel(f,0,f.L,y+.169,h+.347,.043),1,1,19,7);
      rib(b,f,0,f.L,y+.075,y+.202,.018,.127,iron);
    }
  }else{
    for(const [i,a]of [[0,axis-span-L+.729],[0,axis-span-L+8.195],[2,4.819],[2,12.004]])
      pane(wings[i],a,a+6.045,y+.428,h-.218,4);
    ribbon(wings[1],.041,2*mid-.038,j,12,8,y+.345,h-.217);
  }
  for(let k=0;k<3;k++)ribbon(behind,3.991+20.124*k,22.279+20.124*k,j,10*k,10,y+.065,h-.061);
  for(const f of [east(F,B,L),west(F,B,R)]){
    pane(f,2.872,13.762,y+.029,h-.092,7);
    pane(f,15.135,17.268,y+.034,h-.095,2);
    if(j!==2)pane(f,18.689,19.921,y+.473,h-.106,1);
  }
}
for(const [f,u] of [[wings[0],4.347],[wings[2],wings[2].L-4.301]]){
  const h=base+7*rise-.79;
  pane(f,u-.481,u+.481,base+.093,h,1,6);
  for(let j=1;j<7;j++){
    const y=base+rise*j;
    rib(b,f,u-.485,u+.485,y-.386,y+.082,-.03,.159,trim);
  }
}
for(const f of [...wings,behind,east(F,B,L),west(F,B,R)])
  rib(b,f,-.026,f.L+.026,parapet-.126,parapet+.094,-.17,.187,steel);
const pent=south(axis-9.523,axis+9.523,-.71);
block(axis-9.523,axis+9.523,-.71,11.621,parapet-.059,top,stone);
farWing(axis-9.523,axis+9.523,-.71,11.621,parapet,top,'#e3dfd6');
for(let i=0;i<12;i++){
  const a=1.465+i*1.38;
  rib(b,pent,a,a+.774,parapet+.739,top-.833,-.053,.116,iron);
  for(let j=0;j<5;j++){
    const y=top-.993-j*.475;
    rib(b,pent,a+.048,a+.713,y-.081,y+.013,.081,.216,metal,{ends:false});
  }
}
// Two short banks of louvres behind the lift house, with one cooling
// fan in each bay. Keep the maintenance strip along the edges clear.
for(const sign of [-1,1]){
  const l=axis+sign*17.482;
  for(let i=0;i<3;i++){
    const u=l+sign*3.281*i;
    const v=10.107,t=parapet+1.846;
    block(u-1.356,u+1.356,v-1.07,v+1.07,parapet-.075,t,concrete,tile);
    const f=south(u-1.356,u+1.356,v-1.07);
    rib(b,f,.184,2.536,t-1.591,t-.221,-.086,.077,trim);
    for(let j=0;j<4;j++)
      rib(b,f,.241,2.473,t-1.416+.301*j,t-1.342+.301*j,.044,.143,ash,{ends:false});
    const cover=ellipse(u,v,.834,.834,12);
    prism(b,cover,t-.032,t+.169,steel,{roofHex:ink});
    for(const p of [-.431,0,.431]){
      box(u+p-.026,u+p+.026,t+.158,t+.225,v-.694,v+.694,metal);
    }
  }
  const u=axis+sign*9.943;
  box(min(l,u),max(l,u),parapet+.112,parapet+.813,9.737,10.425,steel);
  box(u-.572,u+.572,parapet-.076,parapet+1.154,9.314,10.946,ash);
}
const nameY=parapet+.983;
for(let i=0;i<4;i++){
  const u=axis-4.614+3.076*i;
  box(u-.068,u+.068,parapet-.013,parapet+2.108,F+.311,F+.492,iron);
  bar([u,parapet+.024,F+1.872],[u,parapet+2.082,F+.396],.067,trim);
}
box(axis-5.324,axis+5.324,nameY+1.079,nameY+1.214,F+.215,F+.67,steel);
letters(b,name,{x:axis,y:nameY,z:F+.138,h:1.693,track:.278,depth:.116,hex:ink,dir:[-1,0]});

// The public counter is taller than the upper floors. Pairs of narrow
// stone piers rise in front of the dark glass. The corner bays are single
// cuts, while three wide bays span the middle of the south front.
const a=-43.289,d=42.395,v=-19.218;
const footprint=[[a,v],[d,v],[d,17.867],[35.421,17.867],[35.421,19.449],
  [13.981,19.449],[13.981,21.057],[-10.124,21.057],[-10.124,18.957],
  [-34.071,18.957],[-34.071,17.218],[a,17.218]];
mass(footprint,skirt,base,stone);
farWing(a,d,v,19.345,-2.854,base,'#d7d1c9');
const front=south(a,d,v),middle=10.873;
clad(front,-.35,base-.137);
rib(b,front,-.048,front.L+.048,base-.174,base+.051,-.127,.213,metal);
for(const sign of [-1,1]){
  const xs=(p,q)=>sign===1?[axis+p,axis+q]:[axis-q,axis-p];
  for(let i=0;i<6;i++){
    const [p,q]=xs(middle+.763+3.842*i,middle+3.847+3.842*i);
    const f=south(p,q,v);
    pane(f,.036,f.L-.035,deck+.217,deck+7.935,3,2);
    pane(f,.042,f.L-.045,deck+10.046,deck+12.319,3);
    rib(b,f,.126,f.L-.119,deck+5.323,deck+5.491,.036,.267,trim);
    const u=f.L*.5,w=.487;
    rib(b,f,u-w,u+w,deck-.123,deck+5.336,-.103,.383,pearl);
    rib(b,f,u-w-.045,u+w+.045,deck-.092,deck+.204,-.124,.462,ash);
  }
  const [p,q]=xs(38.268,41.466);
  const end=south(p,q,v);
  pane(end,.023,end.L-.024,deck+.239,deck+12.482,3,3);
  for(let j=0;j<2;j++){
    const y=deck+4.337+4.073*j;
    rib(b,end,0,end.L,y-.114,y+.117,.046,.223,iron);
  }
  wall(rect(...xs(11.587,34.031),v-.426,v+.153),deck+5.356);
  for(const [p,q]of [[3.353,6.074],[7.037,10.819]]){
    const f=south(...xs(p,q),v);
    pane(f,.062,f.L-.064,deck+.317,band-1.523,3);
  }
}
for(let j=-1;j<=1;j++){
  const u=axis-a+j*7.626;
  pane(front,u-3.463,u+3.463,deck+10.039,deck+12.334,6);
  pane(front,u-3.458,u+3.458,deck+5.753,deck+7.951,6);
}

function doors(f,slot){
  const point=(u,t)=>{
    const [x,,z]=f.at(u,0,t);
    return [x,z];
  };
  wall([point(0,-.053),point(f.L,-.053),point(f.L,.231),point(0,.231)],deck+4.35);
  for(let i=0;i<4;i++){
    const u=f.L*i/4,k=f.L*(i+1)/4;
    gates[slot](panel(f,u+.046,k-.046,deck+.066,deck+2.984,.094),i);
    const x=i%2?u+.198:k-.198;
    rib(b,f,x-.024,x+.024,deck+.791,deck+1.923,.092,.213,steel);
    quad(panel(f,u+.072,k-.072,deck+1.18,deck+1.225,.126),concrete);
    quad(panel(f,u+.077,k-.081,deck+.088,deck+.212,.139),grey);
  }
  for(let i=0;i<=4;i++){
    const u=f.L*i/4;
    rib(b,f,u-.052,u+.052,deck+.012,deck+3.012,-.022,.152,metal);
  }
  rib(b,f,-.068,f.L+.068,deck+2.985,deck+3.247,-.083,.195,ink);
  lit(panel(f,.127,f.L-.131,deck+3.115,deck+3.179,.211),'warm');
  pane(f,.024,f.L-.024,deck+3.342,deck+4.182,4);
}
const hw=3.125;
doors(south(axis-hw,axis+hw,v),0);
const rear=.371,backLine=21.057;
const rearFrame=north(-10.124,13.981,backLine);
clad(rearFrame,-.625,base-.184);
doors(north(rear-hw,rear+hw,backLine),1);
for(const [p,q]of [[-9.367,-3.602],[4.371,13.115]]){
  const f=north(p,q,backLine);
  pane(f,.107,f.L-.115,deck+.773,deck+4.612,5);
}
for(let i=0;i<3;i++){
  const u=1.042+i*7.607;
  pane(rearFrame,u,u+6.726,deck+6.104,deck+12.726,5,2);
}
for(const [l,r,z]of [[-34.071,-10.124,18.957],[13.981,35.421,19.449],
  [a,-34.071,17.218],[35.421,d,17.867]]){
  const f=north(l,r,z);
  clad(f,-.662,base-.136);
  const n=ceil(f.L/5.68),w=f.L/n;
  for(let j=0;j<n;j++){
    pane(f,w*(j+.101),w*(j+.902),deck+.678,deck+4.216,3);
    for(const y of [5.727,10.125])pane(f,w*(j+.108),w*(j+.89),deck+y,deck+y+2.332,3);
  }
  rib(b,f,-.054,f.L+.054,base-.224,base-.037,-.113,.313,ash);
}
const side=-1.957;
doors(east(side-hw,side+hw,a),2);
for(const [u,w]of [[a,17.218],[d,17.867]]){
  const edge=(p,q)=>u===a?east(p,q,u):west(p,q,u);
  const f=edge(v,w);
  clad(f,-.559,base-.192);
  for(const [p,q]of [[v+.582,-13.979],[-12.937,-6.154],[2.177,8.467],[9.619,w-.756]]){
    const f=edge(p,q);
    pane(f,.026,f.L-.029,deck+.576,deck+4.014,4);
    pane(f,.033,f.L-.037,deck+5.526,deck+7.993,4);
    pane(f,.039,f.L-.033,deck+10.24,deck+12.371,4);
  }
  const m=edge(-5.713,1.822);
  if(u!==a)pane(m,.074,m.L-.079,deck+.583,deck+4.15,5);
  pane(m,.047,m.L-.051,deck+5.683,deck+12.424,5,2);
  rib(b,f,-.041,f.L+.041,base-.227,base-.047,-.134,.245,ash);
}
block(-4.247,4.857,backLine-.103,27.902,deck+4.396,deck+5.127,metal,green);
block(-47.743,a+.127,-5.952,2.063,deck+4.354,deck+5.013,trim,roof);
for(const u of [-2.726,.273,3.272])
  lit(horizontal(u-.197,u+.197,22.632,26.723,deck+4.362).reverse(),'white');
for(const v of [-4.661,-1.944,.773])
  lit(horizontal(-47.214,-44.047,v-.183,v+.183,deck+4.323).reverse(),'white');

// The arrival canopy has a level, green upper surface. Its charcoal
// leading edge deepens towards the centre, returning past four piers.
const outer=7.466,tip=-28.061,height=deck+7.115,soffit=deck+4.466;
const slab=rect(axis-outer,axis+outer,tip,v+.086);
prism(b,slab,soffit,height,iron,{bottom:true,roofHex:green});
wall(slab,height,soffit);
for(const s of [-1,1]){
  for(const p of [-25.454,-20.263]){
    const u=axis+s*4.482;
    block(u-.454,u+.454,p-.478,p+.478,skirt,soffit+.134,pearl);
    box(u-.515,u+.515,deck-.162,deck+.284,p-.532,p+.532,metal);
    wall(rect(u-.517,u+.517,p-.537,p+.537),deck+.292);
  }
}
const visor=south(axis-outer,axis+outer,tip);
for(let i=0;i<12;i++){
  const step=visor.L/12,p=i*step,q=p+step;
  const lip=t=>soffit-.17+1.298*((t-outer)/outer)**2;
  const t=.439;
  quad([visor.at(q,lip(q),t),visor.at(p,lip(p),t),visor.at(p,height+.069,t),visor.at(q,height+.069,t)],i%2?0x30353b:0x33393e);
  quad([visor.at(p,height+.069,t),visor.at(p,height+.069,0),visor.at(q,height+.069,0),visor.at(q,height+.069,t)],metal);
  quad([visor.at(q,lip(q),0),visor.at(p,lip(p),0),visor.at(p,lip(p),t),visor.at(q,lip(q),t)],ink);
  if(!i||i===11){
    const u=i?q:p;
    const edge=[visor.at(u,lip(u),0),visor.at(u,lip(u),t),visor.at(u,height+.069,t),visor.at(u,height+.069,0)];
    quad(i?edge.reverse():edge,trim);
  }
}
viewWalls.push([axis-outer,axis+outer,tip-.453,v,soffit-.184,height+.08]);
const downlights=[];
for(let i=0;i<15;i++){
  const u=axis+(i-7)*.987;
  box(u-.041,u+.041,soffit-.083,soffit+.046,tip+.037,v-.083,metal);
  if(i===14||i%2)continue;
  for(const z of [-21.903,-26.641]){
    downlights.push([u+.4935,z]);
    lit(horizontal(u+.286,u+.701,z-.219,z+.218,soffit-.032).reverse(),'warm');
  }
}

// The visitor court meets four shallow steps. The paving alongside
// rises over the full length of the stone rails for a step-free approach.
const flight=4.974,first=-28.813,run=.449,start=-32.538,land=-24.476;
const heightAt=t=>court+(deck-court)*max(0,min(1,(t-start)/(land-start)));
const us=[-59.278,-50.823,-34.671,axis-9.259,axis-flight,axis+flight,axis+9.259,31.581,51.304,59.795];
const vs=[-74.127,-63.108,-41.784,start,land,22.138,31.427,42.137];
function level(u,t){
  return min(heightAt(t),court+(t+63.108)*.225,deck+(u+50.823)*.337,
    deck+(51.304-u)*.329,deck+(31.427-t)*.272);
}
// Lay the two rows of reflected light across one strip of stone.
// This patch fits beside the door leaves in the existing glass atlas.
// Split its UVs at the risers so the pools continue up all four steps.
const left=axis-flight,right=axis+flight;
const row=t=>456+52*(t-first)/(v-first);
for(let j=0;j<=52;j++)for(let i=0;i<=120;i++){
  const u=left+(right-left)*i/120,z=first+(v-first)*j/52;
  let sum=0;
  for(const [x,t] of downlights)
    sum+=1/(1+.367*((x-u)**2+(z-t)**2))**2;
  const seam=!(i%15)||z>first+3*run&&j%6===1;
  const tint=(seam?.806:1)*(.978-.151*min(1,(z-first)/4));
  const light=sum*(seam?.69:1);
  setPixel(384+i,456+j,[223*tint,219*tint,213*tint],[75*light,54*light,32*light]);
}
function landing(p,q,y){
  paint(horizontal(left,right,p,q,y),384,504,row(p),row(q));
}
for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
  if(i===5&&j===4)continue;
  const l=us[i-1],r=us[i],p=vs[j-1],q=vs[j];
  if(i===5&&j===5){
    // Keep the original flat walking surface behind the threshold.
    plane(rect(l,r,p,q),deck,0,0);
    landing(p,v,deck);
    quad(horizontal(l,r,v,q,deck),tile);
    continue;
  }
  const c=j<=3||j===6?0x898c8a:j===4||j===5?tile:concrete;
  grade(l,r,p,q,[level(l,p),level(r,p),level(r,q),level(l,q)],c);
}
const flightRise=(deck-court)/4;
grade(left,right,start,first,court,stone);
for(let i=0;i<4;i++){
  const p=first+i*run,q=i===3?land:p+run,y=court+(i+1)*flightRise;
  plane(rect(left,right,p,q),y,0,0);
  landing(p,q,y);
  quad([[right,y-flightRise-.023,p],[left,y-flightRise-.023,p],[left,y,p],[right,y,p]],ash);
  quad(horizontal(left,right,p+.026,p+.094,y+.013),pearl);
}
for(const u of [left,right]){
  const h=t=>heightAt(t)+.437;
  const a=u-.197,c=u+.197;
  prism(b,rect(a,c,start-.035,land+.082),skirt,(_,t)=>h(t),concrete);
  quad([[a,h(land),land+.082],[c,h(land),land+.082],[c,h(start),start-.035],[a,h(start),start-.035]],metal);
  wall(rect(a,c,start-.035,land+.082),deck+.449);
  for(let j=0;j<=4;j++){
    const p=start+.136+(land-start-.272)*j/4;
    box(u-.032,u+.032,h(p)-.057,h(p)+.515,p-.032,p+.032,iron);
  }
  bar([u,h(start)+.479,start],[u,h(land)+.479,land],.052,steel);
  viewWalls.push([a,c,start,land,court,deck+.973]);
}

// Where the oval garden divides the drive, mass the azaleas in two
// ribbons. At the sides of the forecourt the beds climb with the ramps.
// Each edge changes pitch at the same place as the underlying paving.
function bed(P,u,v,soil){
  const rim=outward(P),inner=inset(rim,-.238);
  const at=([x,z],h)=>[x,level(x,z)+h,z];
  const centre=at([u,v],.369);
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    const p=rim[i],q=rim[j],a=inner[i],b1=inner[j];
    quad([at(q,-.091),at(p,-.091),at(p,.318),at(q,.318)],grey);
    quad([at(p,.318),at(a,.318),at(b1,.318),at(q,.318)],concrete);
    quad([at(a,.246),at(b1,.246),at(b1,.318),at(a,.318)],plank);
    b.pushTri(0,at(b1,.246),at(a,.246),centre,soil);
  }
  // Leave enough depth above the coping for the walker's shin probe.
  wall(rim,max(...rim.map(p=>level(...p)))+.746);
}
function leaves(u,v,y,rx,rz,h,c,sub=0){
  addBlob(b,{x:u,y,z:v,rx,ry:h,rz,hex:c,sub,jit:.132,seed:floor(rand()*1e9)});
}
function pine(u,v,h,r){
  const y=level(u,v)+.246;
  const p=[u+.224,y+.492*h,v+.071];
  wall(ellipse(u,v,.323,.328,8),y+.92*h);
  bar([u,y-.104,v],p,.238,wood);
  bar(p,[u-.229,y+.951*h,v-.127],.165,wood);
  for(let i=0;i<6;i++){
    const t=u+2.4*i,k=i===5?0:r*(.715-.059*i);
    const x=u+k*cos(t),z=v+.812*k*sin(t),b=y+h*(.513+.082*i);
    bar([u+.52-.797*(b-y)/h,b-.108*h,v-.018],[x,b,z],.093,wood);
    leaves(x,z,b,r*.662,r*.596,h*.151,i%2?0x36613a:0x2d5333,1);
  }
  for(let i=0;i<3;i++){
    const t=i*(PI*2/3)+u,r=1.473;
    bar([u+r*cos(t),y-.146,v+r*sin(t)],[p[0],p[1]-.42,p[2]],.054,plank);
  }
}
function planter(u,v){
  const y=level(u,v);
  lathe(b,u,v,[[.273,y-.062],[.234,y+.289],[.526,y+.652],[.513,y+.769]],
    [0x886443,0xc18032,0xe5b047],{sides:9});
  wall(ellipse(u,v,.55,.55,9),y+1.086);
  leaves(u,v,y+.789,.539,.524,.299,0x435a35);
  for(let i=0;i<3;i++){
    const t=2.094*i+u;
    leaves(u+.287*cos(t),v+.271*sin(t),y+.948+rand()*.116,.326,.315,.213,
      i===1?0xe7b33d:0xc65532);
  }
}
const garden=-53.764;
bed(ellipse(axis,garden,16.187,9.148,32),axis,garden,0x6a8549);
for(let i=0;i<44;i++){
  const t=PI*i/22,u=axis+14.102*cos(t),v=garden+7.661*sin(t);
  const red=i<15||i>=32;
  leaves(u,v,court+.635,1.884,1.325,.692,0x405f31);
  leaves(u+rand()*.518-.263,v+.158*cos(2*t),court+.978+rand()*.124,
    1.442,1.012,.543,red?0xce4235:0xa83559);
}
for(const s of [-1,1]){
  for(let i=0;i<12;i++){
    const t=.254*i-.511,u=axis+s*(6.26+3.951*cos(t)),v=garden+s*3.183*sin(t);
    leaves(u,v,court+.684+rand()*.219,1.447,.924,.551,i%3===2?0xde675d:0xb72e44);
  }
  pine(axis+s*10.887,garden-s*2.739,s<0?6.183:5.345,2.217);
  const P=[[13.891,-30.862],[32.857,-30.862],[35.682,-29.278],[36.544,land],
    [34.065,-22.593],[13.831,-22.593],[11.942,land],[12.184,-29.158]];
  bed(P.map(([u,v])=>[axis+s*u,v]),axis+s*22.934,-26.719,0x617e46);
  for(let i=0;i<11;i++){
    const u=axis+s*(14.334+1.904*i),v=-29.142+.504*sin(i*1.642);
    leaves(u,v,level(u,v)+.713,1.843,1.233,.694,i%2?0x3a633b:0x446930,1);
  }
  pine(axis+s*16.724,-26.053,5.153,2.418);
  pine(axis+s*29.633,-25.377,7.247,3.172);
  for(let j=0;j<4;j++)planter(axis+s*10.568,-30.725+j*2.226);
}


// The drop-off divides just short of the stairs. Break the line at the
// change of grade south of the garden so it hugs the drive in profile.
const marking=0xecd28a;
const split=Math.asin((-63.108-garden)/10.561);
for(const [a,d,n]of [[split,PI-split,42],[PI-split,2*PI+split,14]]){
  const uv=(i,r)=>{
    const theta=a+(d-a)*i/n;
    const u=axis+(17.623+r)*cos(theta),v=garden+(10.561+r)*sin(theta);
    return [u,level(u,v)+.024,v];
  };
  for(let i=0;i<n;i++)
    quad([uv(i,.093),uv(i,-.093),uv(i+1,-.093),uv(i+1,.093)],pearl);
}
const y=court+.027;
for(const sign of [-1,1]){
  const stripe=(a,v,d,w,c)=>{
    const point=(u,t)=>[axis+sign*u,y,t];
    const len=Math.hypot(d-a,w-v),p=.081*(w-v)/len,q=.081*(a-d)/len;
    const corners=[point(a-p,v-q),point(a+p,v+q),point(d+p,w+q),point(d-p,w-q)];
    quad(sign<0?corners:corners.reverse(),c);
  };
  stripe(.025,-40.319,5.973,-33.788,marking);
  stripe(.031,-33.569,6.183,-33.569,marking);
  for(let i=0;i<5;i++){
    const v=-34.444-1.081*i;
    stripe(.031,v-.692,4.991-.977*i,v,marking);
  }
  for(let i=0;i<4;i++){
    const u=10.761+i*5.914;
    stripe(u,-34.673,u+2.927,-34.673,pearl);
  }
}

// Short, hooded lanterns at the ends of the planted strips pick out
// both ramp entrances at night without adding a dynamic light.
for(const s of [-1,1]){
  for(const t of [-30.752,-23.088]){
    const u=axis+s*12.233,h=level(u,t),r=.143;
    box(u-.258,u+.258,h-.08,h+.31,t-.263,t+.263,ash);
    box(u-.096,u+.096,h+.293,h+1.478,t-.096,t+.096,iron);
    box(u-.192,u+.192,h+1.421,h+1.539,t-.191,t+.191,trim);
    const P=rect(u-r,u+r,t-r,t+r);
    P.forEach((p,i)=>{
      const f=wallFrame(p,P[(i+1)%4]);
      lit(panel(f,0,f.L,h+1.524,h+1.972,0),'warm');
    });
    box(u-.231,u+.231,h+1.964,h+2.016,t-.234,t+.234,ink);
    wall(ellipse(u,t,.258,.257,8),h+2.017);
  }
}

const plan=project(rect(-60.612,60.587,-75.114,43.148));
await writeOffice({id,name,title:'Gunsan City Hall',gu:'전북 군산시',
  x,z,ry,top,deck,dem:7,groundOffset:[-3,31,0],plan,coll,plat,viewColl,viewWalls,far,
  walls:far.map(()=>0),radius:101,treeRadius:23,treeOffset:[0,0],
  excludeYards:true,preserveYardRows:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Gunsan City Hall, generated by scripts/gen-gunsan-city-hall.mjs. OpenStreetMap contributors (ODbL), ways 94665856, 1071041830, 1071041831 and 1071041846. Tower setbacks, ribbon windows, canopy profile, finishes and approach grades are estimates. See audit/regional-landmarks/gunsan-city-hall.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-35.968,-8.224,21.336,'동관'],[-13.127,-13.216,21.655,'민원실'],
  [11.613,-13.524,21.732,'정문'],[34.411,-9.18,21.447,'서관'],
  [-35.291,14.316,21.186,'북동쪽'],[-12.944,16.236,21.838,'후문'],
  [13.488,14.727,21.892,'북관'],[35.498,13.841,21.492,'북서쪽'],
  [.545,-35.491,18.779,'남쪽 계단'],[-42.495,-33.755,9.449,'동쪽 보행로'],
  [-42.247,-66.372,6.312,'남동쪽 진입로']
]);
