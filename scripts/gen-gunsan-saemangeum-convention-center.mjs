// Gunsan Saemangeum Convention Center. North along +u, east along +v.
// OpenStreetMap contributors (ODbL), ways 1518717712 and 1318336962.
// The height of each roof, lobby glazing and the paving are estimates.
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,flat,lathe,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {PI,sin,cos,max,abs,exp,round,floor}=Math;
const id='gunsan-saemangeum-convention-center',name='군산새만금컨벤션센터';
const x=-34800,z=179432,ry=1.644492653589793;
const rng=mulberry32(1518717712);
const skin=civicGlass({seed:1318336962,rough:.26,metal:.21});
const {b,paint,setPixel,lit,glass,entrance}=skin;
const {grade,plat,project,plane}=civicGrade(b,ry);
const skirt=-5.824,deck=.584,top=19.774;
const tin=0xbebfbd,rim=0x74797a,concrete=0xa9a79e;
const pearl=0xe0dfd5,silver=0xd7d6cc,stone=0xb9b5a7,slate=0x464b50;
const iron=0x30373a,dark=0x182632,shadow=0x222935;
const marine=0x64889b,haze=0x8ea6ae,ocean=0x366477;
const brass=0xb68452,copper=0xa76b43,sienna=0x78422e,gold=0xd3a766;
const terra=0xb47a5c;
const {coll,viewColl,far,wall,body,block,distant,box,bar,quad,panel,up,
  front,back,right:north,left:south,lampText,doorBanks}=conventionKit(skin,ry,skirt);

// One reflection across the bent curtain wall. The ground floor sees
// the apricot paving. The four upper courses pick up sky and the deep
// shade of the eave. At night the atrium and gallery stay distinct.
const panes=42,pitch=1.956,lo=-43.728,hi=lo+panes*pitch;
const left=i=>lo+pitch*i;
const sill=deck+.129,head=15.626;
const face=i=>31.69-.314*max(0,7-i)-.206*max(0,i-27)+.168*max(0,i-33);
for(let i=0;i<panes;i++){
  const shade=9*(rng()-.5),cool=.5+.5*sin(.527*i);
  for(let j=0;j<12;j++){
    const reveal=shade+7*(rng()-.5),litRoom=rng()<.69;
    for(let a=0;a<12;a++)for(let d=0;d<14;d++){
      const u=i+a/12,h=12-j-d/14;
      const sky=33*exp(-((h-6.5)**2)/12)+7*sin(u*.25+h*.54)+reveal;
      const band=sin(u*.17+.1)*.51+.26*cos(u*.39);
      const hill=h<2.6+band+.19*cos(u*2+.6*h),forecourt=h<.72+.1*sin(u*.7);
      const roof=max(0,h-9.8)*23;
      const streak=23*exp(-((u-29.3+.6*h)**2)/9)+6*cos(u*3.36);
      const pier=abs((u+.12)%4-1.018)<.128;
      const ceiling=j===2||j===6||j===9,beam=ceiling&&d<3;
      const truss=h>6&&abs(abs(u%6-3)-.47*(h-6))<.09;
      const frame=a===0||d===0,edge=d===1||a===11;
      const cloud=9*max(0,cos(u*.56+h*.44-.7))*max(0,sin(h*.97-u*.14));
      const darken=roof+36*pier+25*truss+22*beam;
      const g=sky+streak+cloud-darken+8*edge;
      const tone=forecourt?[131,128,109]:hill?[63,87,86]:[108+5*cool,137,151+12*cool];
      const rgb=frame?[56,70,73]:tone.map((c,k)=>c+g+18*Number(k===0&&h<4.8&&!hill));
      const lamp=beam&&a>2&&a<10;
      const lower=h<6.2;
      let light=lamp?[255,220,161]:lower?[227,181,112]:[161,193,215];
      const gain=frame?.066:(pier||truss)?.18:lamp?.9:lower?
        .27+.29*cos(h*.82)**2+.14*sin(u*1.3)+.1*cool:litRoom?.228+.14*cos(u+h):.084;
      setPixel(4+12*i+a,36+14*j+d,rgb,light.map(c=>c*gain));
    }
  }
}
// A second, muted band of green glass faces south from the long shed.
// The three doorway textures use a lower strip, clear of the lamp swatches.
for(let i=0;i<24;i++)for(let j=0;j<5;j++){
  const light=.34+.22*cos(i*.97)+.24*rng();
  for(let a=0;a<12;a++)for(let d=0;d<12;d++){
    const u=i+a/12,v=j+d/12;
    const rail=(!a||!d),bar=abs(u%4-1.94)<.11;
    const t=32-8*v+7*sin(u*.57+v*.84)-14*bar+3*cos(u*5);
    setPixel(4+12*i+a,210+12*j+d,rail?[88,108,108]:[97+t,153+t,147+t],
      [128,202,210].map(c=>c*(rail?.06:bar?.15:light)));
  }
}
const doors=[0,1,2].map(i=>entrance({slot:i,leaves:4,left:8+132*i,top:276,glow:i===2?.65:.92}));

// The two meeting halls share a barrel roof. A lower, wider blade
// covers the public lobby and the strip of paving in front of it.
// Carry the arch through the end walls. Leave each lap visible from
// above and place the taller folds on the rim, clear of the soffit.
function vault(a,d,v,w,y,peak,n,c,edge){
  const curve=t=>[v+(w-v)*t,y+(peak-y)*(1-(2*t-1)**2)];
  const point=(x,t,h=0)=>{const [z,b]=curve(t);return [x,b+h,z];};
  const lip=.363;
  for(let i=0;i<n;i++){
    const p=i/n,q=(i+1)/n;
    quad([point(a,q),point(d,q),point(d,p),point(a,p)],i%4===1?c:edge);
    quad([point(a,p,-lip),point(d,p,-lip),point(d,q,-lip),point(a,q,-lip)],rim);
    for(const x of [a,d]){
      const Q=[point(x,q,-lip),point(x,p,-lip),point(x,p),point(x,q)];
      quad(x===d?Q:Q.reverse(),silver);
    }
    if(i>0){
      const A=point(a,p,.027),B=point(d,p,.027);
      quad([[a,A[1],A[2]+.047],[d,B[1],B[2]+.047],[d,B[1],B[2]-.047],[a,A[1],A[2]-.047]],rim);
    }
  }
  for(const t of [0,1]){
    const strip=[point(a,t,-lip),point(d,t,-lip),point(d,t),point(a,t)];
    quad(t===1?strip:strip.reverse(),tin);
  }
  return curve;
}
const rearBody=rect(-38.163,44.306,-26.937,5.167);
block(-38.163,18.646,-32.571,-26.931,skirt,11.116,slate,concrete);
block(-44.657,-38.162,-27.493,16.203,skirt,12.441,rim,tin);
body(rearBody,skirt,15.412,slate,rim);
distant(-44.657,44.306,-27.165,5.162,0,top,slate);
distant(-38.163,18.646,-32.571,-26.937,0,11.116,concrete);
const arch=vault(-38.955,44.977,-27.754,6.367,16.28,top-.027,28,0xd5d6d6,0xcdd2d3);
for(const u of [-38.163,44.306]){
  const side=u<0?-1:1;
  for(let i=0;i<28;i++){
    const [v,y]=arch(i/28),[w,h]=arch((i+1)/28);
    const Q=[[u,15.392,w],[u,15.392,v],[u,y-.208,v],[u,h-.208,w]];
    quad(side>0?Q:Q.reverse(),slate);
    const p=u+side*.14;
    const S=[[p,15.302,w-.053],[p,15.302,v+.053],[p,y-.41,v+.053],[p,h-.41,w-.053]];
    quad(side>0?S:S.reverse(),iron);
  }
}
for(const v of [-26.937,5.167]){
  const Q=[[-38.163,15.407,v],[44.306,15.407,v],[44.306,16.287,v],[-38.163,16.287,v]];
  quad(v<0?Q.reverse():Q,slate);
}

// A saw cut at each change of bearing keeps the mullions vertical.
// The row next to the hotel carries the rounded upper meeting room.
const folds=[0,7,27,33,panes];
const frontEdge=folds.map(i=>[left(i),face(i)]);
const shell=[[lo,4.992],[hi,4.992],...frontEdge.slice().reverse()];
body(shell,skirt,head+.341,dark,slate);
distant(lo,hi,4.992,31.63,0,16.872,marine);
vault(-46.437,40.869,5.034,36.652,16.191,17.966,31,0xc6cace,0xcfd2d2);
const roofEdge=v=>16.191+1.775*(1-(2*(v-5.034)/31.618-1)**2)-.198;
wall(rect(-46.437,40.869,5.034,36.652),17.966,15.822);
for(let j=0;j<folds.length-1;j++){
  const a=folds[j],d=folds[j+1];
  const f=wallFrame(frontEdge[j+1],frontEdge[j]);
  const length=f.L/(d-a);
  paint(panel(f,0,f.L,sill,head,.041),4+12*a,3+12*d,36,203);
  rib(b,f,0,f.L,deck-.039,sill+.019,.014,.216,slate);
  rib(b,f,0,f.L,head-.049,head+.287,.013,.221,iron);
  for(let i=0;i<d-a;i++){
    const l=i*length,bay=d-i;
    const r=bay%4===0?.069:.041;
    rib(b,f,l-r,l+r,sill,head,.021,.152+(bay%4===0?.113:0),bay%4===0?tin:rim);
    if(bay%4===0){
      for(let k=1;k<6;k++){
        const y=sill+(head-sill)*k/6;
        rib(b,f,l-.142,l+.142,y-.074,y+.073,.164,.283,iron);
      }
    }
  }
  for(let i=1;i<12;i++){
    const y=sill+(head-sill)*i/12;
    rib(b,f,0,f.L,y-.024,y+(i%3===0?.091:.038),.019,i%3===0?.147:.092,
      i%3===0?tin:rim,{ends:false});
  }
  // Behind the front lip, close the roof all the way back to the
  // changing set-out of the glass, including the two side returns.
  const A=f.at(f.L,head+.114,-.061),B=f.at(0,head+.114,-.061);
  quad([A,B,f.at(0,roofEdge(B[2]),-.061),f.at(f.L,roofEdge(A[2]),-.061)],iron);
}
// The corner returns have an open ground floor band below the rooms.
for(const [u,s]of [[lo,-1],[hi,1]]){
  const v=face(u===lo?0:panes);
  const f=s===1?north(5.179,v,u):south(5.179,v,u);
  glass(panel(f,0,f.L,sill,4.83,.042),15,2,4,1);
  for(let i=0;i<16;i++){
    const p=i*f.L/15;
    rib(b,f,p-.054,p+.054,sill-.109,5.122,.025,.188,tin);
  }
  rib(b,f,0,f.L,4.78,15.94,.01,.117,slate);
  if(s===1){
    const wing=f.L-14.986;
    const end=wing+13.778;
    rib(b,f,wing,end,5.142,12.444,.07,1.861,copper);
    rib(b,f,wing+.308,end-.303,7.014,10.244,1.817,1.929,sienna);
    glass(panel(f,wing+.411,end-.414,7.168,10.146,1.946),7,2,26,3);
    for(let i=0;i<8;i++){
      const p=wing+.411+(end-wing-.825)*i/7;
      rib(b,f,p-.041,p+.041,7.082,10.178,1.904,2.011,iron);
    }
    for(let i=0;i<=9;i++){
      const p=5.243+i*.782;
      const line=(a,d)=>quad(panel(f,a,d,p,p+.024,1.88),sienna);
      if(p<7||p>10.31)line(wing,end);
      else{line(wing,wing+.287);line(end-.287,end);}
    }
    wall([f.at(wing,0),f.at(end,0),f.at(end,0,2),f.at(wing,0,2)].map(([x,,z])=>[x,z]),12.444,5.12);
  }else{
    rib(b,f,0,f.L,4.896,15.614,.107,.279,rim);
    for(let i=0;i<22;i++){
      const a=i*f.L/22;
      rib(b,f,a,a+.073,4.919,15.626,.267,.352,slate);
    }
  }
  const dr=wallFrame([u,5.167],[u,v]);
  for(let i=0;i<16;i++){
    const p=dr.L*i/16,q=dr.L*(i+1)/16;
    const Q=[dr.at(q,15.922,.003),dr.at(p,15.922,.003),dr.at(p,roofEdge(p+5.167),.003),dr.at(q,roofEdge(q+5.167),.003)];
    quad(s===1?Q:Q.reverse(),iron);
  }
}

// A bronze sleeve flares above the southern corner. Narrow strips
// between the two rings catch the light even when the lobby is dark.
const ring=(i,k,t=0)=>{
  const a=2*PI*i/40;
  return [-38.432+(7.186+1.273*k+t)*cos(a),4.919+10.554*k,
    25.647+(7.241+2.739*k+t)*sin(a)];
};
const bronzeRing=Array.from({length:40},(_,i)=>ring(i,1));
flat(b,bronzeRing.map(([u,,v])=>[u,v]),15.473,iron);
flat(b,bronzeRing.map((_,i)=>{const [u,,v]=ring(i,0);return [u,v];}),4.919,sienna,{up:false});
for(let i=0;i<40;i++){
  const part=(a,d,r=0)=>[ring(i+1,a,r),ring(i,a,r),ring(i,d,r),ring(i+1,d,r)];
  quad(part(0,1),i%7===2?brass:gold);
  if(i<22){
    quad([ring(i+.044,0,.018),ring(i,0,.018),ring(i,1,.018),ring(i+.044,1,.018)],sienna);
    for(let k=1;k<9;k++)quad(part(k/9,k/9+.005,.018),brass);
    quad(part(.963,1,.033),sienna);
    quad(part(0,.038,.047),copper);
    if(!(i%2))lit(part(.039,.061,.058),'warm');
  }
}
wall(ellipse(-38.432,25.647,8.459,9.98,20),15.473,4.919);

// Three banks of glass doors open off the low vestibule on the
// square. Each set has a reflected transom and two metal pulls.
const bank=doorBanks(doors,{iron,rim,pearl,silver});
const lobby=-7.416,porch=35.697,span=10.942;
const doorFace=front(lobby-span,lobby+span,porch);
block(lobby-span,lobby+span,31.577,porch,skirt,5.191,iron,rim);
for(let i=0;i<3;i++){
  const m=(i+.5)*doorFace.L/3;
  glass(panel(doorFace,m-3.447,m+3.447,deck+.039,deck+4.158,.008),4,2,13+i*4,2);
  bank(doorFace,m,5.13,deck,i%2);
}
for(const u of [lobby-span,lobby+span]){
  const r=u<lobby?-1:1;
  block(u-.434,u+.434,31.582,36.524,skirt,5.607,slate,tin);
  const f=r<0?south(32.157,35.936,u-.434):north(32.157,35.936,u+.434);
  for(let i=0;i<8;i++){
    const p=i*.47;
    rib(b,f,p,p+.443,deck+.087,5.356,.001,.083,rim);
  }
}
const lamps=Array.from({length:13},(_,i)=>lobby+(i-6)*1.619);
const shadeY=5.007;
block(lobby-span-.663,lobby+span+.663,31.384,38.344,shadeY,5.418,rim,tin);
quad(up(lobby-span-.648,lobby+span+.648,35.679,38.28,shadeY-.018).reverse(),silver);
const edge=front(lobby-span-.66,lobby+span+.66,38.344);
rib(b,edge,0,edge.L,shadeY+.043,shadeY+.355,.01,.104,pearl);
for(let i=0;i<13;i++){
  const u=lamps[i];
  lit(up(u-.271,u+.271,37.252,37.489,shadeY-.047).reverse(),'warm');
  if(i<12)quad(up(u+.8,u+.827,35.772,38.279,shadeY-.032).reverse(),rim);
}
box(lobby-5.818,lobby+5.818,5.357,6.431,38.223,38.474,iron,0,{bottom:true});
lampText(name,(u,y,d)=>[u,y,38.54+d],lobby,5.445,.826);

// Across the short link, the exhibition hall turns slightly away
// from the lobby. Its 80 by 36.6 m clear span sits behind room 101.
// The entrance and the one-sided ramp follow that turn as well.
const show=wallFrame([56.497,102.663],[57.582,11.922]);
const L=show.L,depth=39.057,ridge=13.211,eave=10.226;
const showAt=(s,t)=>{const [u,,v]=show.at(s,0,t);return [u,v];};
const planOf=(a,d,p,q)=>[showAt(a,p),showAt(d,p),showAt(d,q),showAt(a,q)];
const shed=(a,d,p,q,y,h,c,cap)=>body(planOf(a,d,p,q),y,h,c,cap);
const soffit=4.476,stage=.831,mid=41.267;
shed(0,L,-depth,-2.82,skirt,eave-.121,pearl,tin);
shed(0,L,-2.827,.019,soffit,eave-.121,tin,silver);
shed(mid-11.52,mid+11.52,-2.851,.088,skirt,soffit,slate);
distant(57.13,95.937,11.972,102.913,0,ridge,pearl);
for(let i=0;i<2;i++){
  const a=-depth*i/2,d=-depth*(i+1)/2;
  const y=i?ridge:eave,h=i?eave:ridge;
  // Long standing seams, with broad translucent north lights.
  for(let j=0;j<30;j++){
    const p=L*j/30,q=L*(j+1)/30;
    const A=show.at(p,y,a),B=show.at(q,y,a),C=show.at(q,h,d),D=show.at(p,h,d);
    quad([D,C,B,A],j%6===3?0x9bb5c2:j%3===2?0xd1d6d8:0xe2e1de);
    if(j>0)quad([show.at(p-.042,h+.036,d),show.at(p+.042,h+.036,d),
      show.at(p+.042,y+.036,a),show.at(p-.042,y+.036,a)],rim);
  }
  for(const s of [0,L]){
    const Q=[show.at(s,eave-.146,a),show.at(s,eave-.146,d),show.at(s,h,d),show.at(s,y,a)];
    quad(s===0?Q:Q.reverse(),silver);
  }
}
for(const t of [0,-depth]){
  const Q=[show.at(L,eave-.144,t),show.at(0,eave-.144,t),show.at(0,eave,t),show.at(L,eave,t)];
  quad(t===0?Q:Q.reverse(),rim);
}
for(const t of [-.183,-depth-.067])rib(b,show,0,L,eave-.487,eave+.078,t,t+.432,silver);
for(let i=0;i<48;i++){
  const s=L*(i+.5)/48;
  quad(panel(show,s-.014,s+.014,soffit+.144,eave-.417,.037),rim);
}
for(let i=0;i<5;i++)quad(panel(show,0,L,soffit+.157+1.038*i,soffit+.183+1.038*i,.046),concrete);
for(const [a,d]of [[.37,mid-11.581],[mid+11.581,L-.37]]){
  const n=round((d-a)/5.445);
  for(let i=0;i<=n;i++){
    const s=a+(d-a)*i/n;
    shed(s-.177,s+.177,-.615,-.231,skirt,soffit,ocean);
    if(i===n)break;
    const p=s+.322,q=s+(d-a)/n-.322;
    rib(b,show,p,q,stage-.008,soffit-.176,-2.849,-2.704,slate);
    for(let k=0;k<16;k++){
      const y=stage+.014+.207*k;
      quad(panel(show,p+.1,q-.1,y,y+.185,-2.691),k%3===0?rim:concrete);
    }
    lit(panel(show,p+.216,p+1.101,soffit-.138,soffit-.074,-2.667),'warm');
  }
}
const showDoor=mid+5.446;
paint(panel(show,mid-11.448,mid+11.448,stage+.087,7.448,.142),4,291,210,269);
for(let i=0;i<13;i++){
  const s=mid-11.477+22.954*i/12;
  rib(b,show,s-.036,s+.036,stage,7.568,.087,.221,rim);
}
for(let i=0;i<5;i++){
  const y=stage+.094+i*1.313;
  rib(b,show,mid-11.528,mid+11.528,y,y+.069,.126,.209,rim);
}
shed(showDoor-5.388,showDoor+5.388,.062,.522,stage-.993,stage+3.367,slate,concrete);
for(const s of [showDoor-2.55,showDoor+2.55])bank(show,s,4.967,stage,2,.522);
rib(b,show,mid-2.577,mid+2.577,7.743,9.328,.107,.198,ocean);
lampText('전시관',(u,y,d)=>show.at(mid-u,y,d+.239),0,7.945,1.054);

// A covered crossing runs between the buildings. Narrow roof lights
// over the path can be seen through the openings in both end frames.
const linkV=14.614;
for(const v of [linkV-1.931,linkV+1.931]){
  block(38.209,57.99,v-.097,v+.097,3.749,4.181,silver,pearl);
  for(const u of [41.45,46.48,51.51,56.54]){
    block(u-.086,u+.086,v-.102,v+.102,skirt,3.873,tin);
    block(u-.178,u+.178,v-.182,v+.182,deck-.307,deck+.197,rim);
  }
}
for(let i=0;i<12;i++){
  const u=38.49+i*1.571,v=linkV;
  box(u-.056,u+.056,3.761,4.15,v-1.878,v+1.878,rim,0,{bottom:true});
  const p=up(u+.055,u+1.519,v-1.867,v+1.867,4.105);
  quad(p,i%3===1?haze:tin);
  const lower=up(u+.057,u+1.518,v-1.858,v+1.858,3.979).reverse();
  if(i%3===1)lit(lower,'frost');
  else quad(lower,pearl);
}
wall(rect(38.349,57.659,linkV-1.924,linkV+1.924),4.179,3.752);
bank(north(11.387,17.841,hi),3.227,3.237,deck,1,.241);
const linkEnd=L-2.732;
bank(show,linkEnd,3.147,deck,1,-2.578);

// A greenish glass eyebrow on light steel rods above the south doors.
const eaves=4.584;
for(let i=0;i<6;i++){
  const s=showDoor+(i-3)*1.964;
  const p=planOf(s+.034,s+1.932,.219,4.093).map(([x,z])=>[x,eaves,z]);
  quad(p,haze);
  lit(p.map(([x,y,z])=>[x,y-.059,z]).reverse(),i===1||i===4?'white':'frost');
  rib(b,show,s-.058,s+.058,eaves-.157,eaves+.032,.208,4.193,tin);
  if(i%2===0)bar(show.at(s,eaves+.061,3.771),show.at(s,6.617,.153),.037,rim);
}
rib(b,show,showDoor+5.834,showDoor+5.947,eaves-.157,eaves+.027,.208,4.19,tin);
rib(b,show,showDoor-5.968,showDoor+5.978,eaves-.157,eaves+.132,4.056,4.237,silver);
wall(planOf(showDoor-5.967,showDoor+5.987,.204,4.224),eaves+.138,eaves-.163);

// At full resolution the eastern square dips 2.6 m below the entry.
// Use the elevation at the doors on each tile. Only trim the far
// edge when the local datum stands higher than the car park grade.
{
  const entry=105*45+22,edge=entry+1,square=[],trim=[];
  for(let j=44;j<=49;j++)for(let i=30;i<=37;i++){
    const k=j*105+i;
    square.push([k-entry,0]);
    if(i<34)continue;
    const fade=j===44||j===49?.55:1;
    trim.push([k-edge,round([-3,-9,-16,-21][i-34]*fade)]);
  }
  writeLandmarkPads([[-35,179,entry,square,true],[-35,179,edge,trim,true,[],[],2.6,[],true]]);
}
// Long orange and grey bands at the foot of the glazing change to a
// quieter field of red brick on the open square. Keep the entrance
// apron, ramp and yard on one walking surface.
const piazza=.218;
const U=[-51.764,-46.811,-36.549,-18.698,3.866,23.452,38.371,43.537,
  51.703,58.297,94.272,98.718,102.446];
const V=[-40.165,-32.916,-24.036,2.817,9.444,11.312,18.627,28.272,
  32.261,39.217,44.691,57.661,71.177,84.693,98.209,104.719,109.825];
const tileX=u=>4+503*(u-U[1])/(U[6]-U[1]);
const tileY=v=>319+122*(v-V[7])/(V[10]-V[7]);
const spot=(x,z,a,d)=>exp(-((x/a)**2+(z/d)**2));
for(let j=0;j<=122;j++)for(let i=0;i<=503;i++){
  const u=U[1]+(U[6]-U[1])*(i/503),v=V[7]+(V[10]-V[7])*(j/122);
  const stripe=floor((u-lobby+1.45)/2.891);
  const bright=abs(u-lobby)<11.235;
  const alt=(stripe+(bright?floor((v-35.669)/2.103):0))%2===0;
  const A=bright?(alt?[174,161,136]:[103,111,116]):(alt?[137,137,129]:[197,147,103]);
  const grouting=(i+floor(j/4)*3)%6===0||j%4===0;
  const t=(grouting?-14:1)+(rng()-.47)*7;
  const pool=lamps.reduce((sum,x)=>sum+spot(u-x,v-37.271,.759,1.128),0);
  const lobbyLight=spot(u-lobby,v-36.31,11.474,3.726);
  const glassLight=spot(u+1.071,v-31.617,39.717,4.296);
  const eave=spot(u+38.46,v-31.736,7.203,3.364);
  const light=(pool*.531+lobbyLight*.377+glassLight*.286+eave*.412)*(grouting?.84:1);
  const relative=abs(u-lobby);
  const matSpacing=2*span/3;
  const mat=relative<9.86&&abs(v-36.643)<.346&&abs(relative-round(relative/matSpacing)*matSpacing)<2.456;
  const drain=abs(v-39.097)<.119&&relative>10.824&&relative<35.189;
  const metal=drain?(i%2?[61,61,58]:[122,125,122]):[51,66,69];
  const paving=drain||mat?metal:A;
  setPixel(4+i,319+j,paving.map(c=>c+t),[182,140,84].map(c=>2+c*light*(mat||drain?.46:1)));
}
// Repeating joints in the open part of the square. The temporary
// booths are absent here, so the diagonal approach remains free.
// The camera skims the ground outside the entrance. Give the brick
// field an unlit border so the lower mip levels do not sample the
// illuminated glazing beside it. Keep the same noise sequence for
// the stone apron and the planted beds that follow.
for(let y=204;y<=275;y++)for(let x=292;x<512;x++)
  setPixel(x,y,[177,117,89],[1,1,1]);
for(let j=0;j<56;j++)for(let i=0;i<196;i++){
  const row=floor((j-5)/3),col=i-8+2*(row&1);
  const a=col%4,d=(j+1)%3;
  const shade=4*sin(floor(col/4)*8.723+row*3.721)+rng()*5;
  const t=(a===0||d===0?-17:a===1||d===1?6:0)+shade;
  const c=(i===8||j===5||i===187||j===52)?[159,132,112]:[177,117,89];
  setPixel(306+i,211+j,c.map(q=>q+t),[1,1,1]);
}
// The covered link is much cooler than the side door to the hotel.
// Set one strip of light on the paving under each roof light. Both
// strips use the free part of the map below the entrance panels.
const strips=[
  {a:U[1],d:U[2],l:298,r:362},
  {a:U[6],d:U[9],l:370,r:508},
];
for(const {a,d,l,r}of strips)for(let i=l;i<=r;i++)for(let j=0;j<=58;j++){
  const u=a+(d-a)*(i-l)/(r-l),v=V[5]+(V[6]-V[5])*j/58;
  const warm=u<0?spot(u+45.665,v-13.717,1.251,1.864):spot(u-38.816,v-linkV,1.394,1.849)*.817;
  let cool=0;
  for(let k=1;k<12;k+=3)cool+=spot(u-38.49-1.571*k-.786,v-linkV,1.251,1.673);
  const joint=(i-l)%5===0||j%5===0;
  const tint=(joint?-13:1)+2.6*sin((i-l)*.725+floor(j/5)*1.6);
  const light=[151,119,74].map((c,k)=>2+(c*warm+[74,101,125][k]*cool)*(joint?.79:1));
  setPixel(i,448+j,[171,166,156].map(c=>c+tint),light);
}
function at(u,v){
  if(u===U[0]||u===U.at(-1)||v===V[0]||v===V.at(-1))return -.267;
  if(v===9.444&&u>=51.703||v===104.719)return .118;
  if(v<=2.817&&u>43.537)return -.245;
  if((v>=11.312&&v<=18.627)||(u<=38.371&&v>=9.444&&v<=39.217))return deck;
  return piazza;
}
for(let j=0;j<V.length-1;j++)for(let i=0;i<U.length-1;i++){
  const a=U[i],d=U[i+1],v=V[j],w=V[j+1];
  if(v<2.817&&a>=51.703)continue;
  const paving=v>=28.272&&w<=44.691&&a>=U[1]&&d<=U[6];
  const c=v<28.272?concrete:i%2===0?terra:0xb97d5d;
  const levels=rect(a,d,v,w).map(([u,t])=>at(u,t));
  // The stripes and brick are on planar courses. Both can use the
  // other diagonal to keep the texture running across the frontage.
  const stripes=(A,D,C,B)=>paint([D,C,B,A],tileX(a),tileX(d),tileY(v),tileY(w));
  const brick=(A,D,C,B)=>{
    // Match the courses across the full width. Each repeat runs
    // from one pair of paving joints to the next.
    const start=v<V[12]?V[10]:v<V[14]?V[12]:V[14];
    const depth=start===V[10]?V[12]-V[10]:V[14]-V[12];
    const s=u=>314+179*(u-U[1])/(U[8]-U[1]);
    const t=z=>216+47*(z-start)/depth;
    paint([D,C,B,A],s(a),s(d),t(v),t(w));
  };
  const plaza=a>=U[1]&&d<=U[8]&&v>=V[10]&&w<=V[15];
  const strip=v===V[5]&&strips.find(f=>a>=f.a&&d<=f.d);
  if(strip){
    const tx=u=>strip.l+(u-strip.a)*(strip.r-strip.l)/(strip.d-strip.a);
    grade(a,d,v,w,levels,(A,D,C,B)=>paint([D,C,B,A],tx(a),tx(d),448,506));
  }else grade(a,d,v,w,levels,paving?stripes:plaza?brick:c);
}

// The three metre landing spans the two door banks. Four broad
// treads lead off the square and a 12.8 m ramp runs down the left.
// Compute the gradients in the hall frame before rotating to world.
const landing=showDoor,run=12.843,reach=3.633;
const steps=4,rise=(stage-piazza)/steps,step=.519;
const padL=landing-5.649,padR=landing+5.649;
const atDoor=(s,t,h)=>show.at(s,h,t);
// Give the spill from the two door banks and the glass eyebrow
// a single pool across the landing, down the treads and their edges.
// The cooler blue light fades before it reaches the open square.
const apronX=s=>403+103*(s-padL)/(padR+2.638-padL);
const apronY=t=>314-38*(t+.041)/(reach+steps*step+.041);
for(let j=0;j<=38;j++)for(let i=0;i<=103;i++){
  const t=(1-j/38)*(reach+steps*step+.041)-.041;
  const s=i/103*(padR+2.638-padL)+padL-landing;
  const row=floor(t/.519);
  const joint=((i+(row%2)*3)%7===0||((t+.03)%.519)<.063);
  const grain=(joint?-19:0)+(rng()-.514)*7-(row%2===0?0:6);
  const reflection=spot(abs(s)-2.55,t-1.356,2.517,1.793);
  const halo=spot(s,t-2.85,5.9,2.615);
  const guide=spot(abs(s)-5.588,t-5.434,.617,1.769);
  const warmth=(reflection*.665+guide*.533)*(joint?.72:1);
  const cool=halo*(joint?.311:.478);
  setPixel(403+i,276+j,[180,176,165].map(c=>c+grain),
    [197,143,91].map((c,k)=>3+warmth*c+cool*[89,123,145][k]));
}
function floorOf(a,d,p,q,low,high,c){
  const P=planOf(a,d,p,q),[u,v]=P[0];
  const [x,z]=P[1],slope=(high-low)/(d-a)**2;
  const du=(x-u)*slope,dv=(z-v)*slope;
  plane(P,low-u*du-v*dv,du,dv);
  const surface=[atDoor(a,p,low),atDoor(d,p,high),atDoor(d,q,high),atDoor(a,q,low)];
  if(c===undefined)paint(surface,apronX(a),apronX(d),apronY(q),apronY(p));
  else quad(surface,c);
}
floorOf(padL,padR+2.638,-.041,reach,stage,stage);
for(let i=0;i<steps;i++){
  const y=stage-rise*i;
  const p=reach+i*step;
  const to=p+step;
  floorOf(padL,padR,p,to,y,y);
  quad(panel(show,padL,padR,y-rise-.011,y,to),rim);
  quad([atDoor(padL,to-.066,y+.009),atDoor(padL,to,y+.009),
    atDoor(padR,to,y+.009),atDoor(padR,to-.066,y+.009)].reverse(),pearl);
}
for(const s of [padL-.114,padR+.114]){
  shed(s-.104,s+.104,reach-.152,reach+step*steps+.094,skirt,stage+.104,rim,tin);
  lit(panel(show,s-.082,s+.082,stage-.186,stage-.038,reach+step*steps+.108),'warm');
}
shed(padL-.213,padL+.014,.171,reach,skirt,stage+.104,rim,tin);
const from=padR+2.638,to=from+run;
floorOf(from,to,.819,reach,stage,piazza,stone);
const onRamp=s=>stage-(s-from)*(stage-piazza)/run;
for(const t of [.819,reach]){
  const edge=[show.at(to,piazza-.184,t),show.at(from,piazza-.184,t),
    show.at(from,stage,t),show.at(to,piazza,t)];
  quad(t===reach?edge:edge.reverse(),concrete);
  for(let i=0;i<9;i++){
    const s=from+run*i/8,y=onRamp(s);
    bar(show.at(s,y-.093,t),show.at(s,y+.871,t),.038,rim);
  }
  for(const dz of [.441,.881])bar(show.at(from,stage+dz,t),show.at(to,piazza+dz,t),.048,silver);
  wall(planOf(from,to,t-.05,t+.05),stage+.924);
}
shed(padR+.086,from,reach-.103,reach+.114,skirt,stage+.122,concrete,silver);
for(const s of [padR+.348,from])bar(show.at(s,stage,reach),show.at(s,stage+.88,reach),.045,rim);
for(const y of [stage+.443,stage+.882])bar(show.at(padR+.348,y,reach),show.at(from,y,reach),.053,tin);

// Back of the main hall. The loading canopies stop below the high
// ventilation slots. Vary the width and height of the roll-up doors
// to distinguish the truck bay from the stage access.
function vent(f,a,d,y,h,depth=.124,n=9){
  rib(b,f,a,d,y,h,depth-.121,depth,iron);
  rib(b,f,a-.091,a+.061,y-.077,h+.083,depth-.09,depth+.103,rim);
  rib(b,f,d-.061,d+.091,y-.077,h+.083,depth-.09,depth+.103,rim);
  for(let i=0;i<n;i++){
    const p=y+(i+.338)*(h-y)/n;
    quad([f.at(d-.064,p,depth+.139),f.at(a+.064,p,depth+.139),
      f.at(a+.064,p+.066,depth+.033),f.at(d-.064,p+.066,depth+.033)],tin);
  }
}
function shutter(f,m,width,low,high,shade){
  const a=m-width/2,d=m+width/2;
  rib(b,f,a-.169,d+.169,low-.425,high+.154,.031,.141,dark);
  const count=round((high-low)/.208);
  for(let i=0;i<count;i++){
    const p=low+i*(high-low)/count;
    quad(panel(f,a,d,p,p+(high-low)/count-.029,.157),i%3===1?0x929994:0x9ea39d);
  }
  quad(panel(f,a,d,low-.344,low,.166),iron);
  const slots=round(width/1.053);
  for(let i=0;i<slots;i++){
    const u=a+width*(i+.5)/slots;
    quad(panel(f,u-.349,u+.349,low+1.41,low+1.742,.169),iron);
    lit(panel(f,u-.315,u+.315,low+1.444,low+1.708,.181),i%4?'shade':'lobby');
  }
  for(const u of [a-.195,d+.195]){
    rib(b,f,u-.101,u+.101,low-.338,high+.336,.014,.29,shadow);
    for(let j=0;j<4;j++){
      const p=low+.163+j*.369;
      quad([f.at(u+.097,p,.296),f.at(u-.097,p+.106,.296),
        f.at(u-.097,p+.257,.296),f.at(u+.097,p+.155,.296)],0xeeb951);
    }
    bar(f.at(u,high+.39,shade-.138),f.at(u,high+1.287,.079),.056,rim);
  }
  rib(b,f,a-.486,d+.486,high+.211,high+.388,.045,shade,tin);
  rib(b,f,a-.485,d+.485,high+.223,high+.404,shade-.028,shade+.109,rim);
  const corner=(u,t)=>f.at(u,high+.191,t);
  const r=shade*.68;
  lit([corner(m-1.044,r+.088),corner(m+1.044,r+.088),
    corner(m+1.044,r-.088),corner(m-1.044,r-.088)],'warm');
  wall([f.at(a-.47,0),f.at(d+.47,0),f.at(d+.47,0,shade),f.at(a-.47,0,shade)]
    .map(([x,,z])=>[x,z]),high+.398,high+.185);
}
const dock=back(-38.163,18.646,-32.571);
for(let i=0;i<37;i++){
  const s=(i+.5)*dock.L/37;
  quad(panel(dock,s-.023,s+.023,.001,10.811,.019),iron);
}
for(let i=0;i<6;i++)vent(dock,1.569+i*9.231,8.948+i*9.231,7.366,9.468);
shutter(dock,19.371,5.433,piazza,4.346,2.746);
shutter(dock,41.715,6.646,piazza,5.162,3.386);
for(const s of [5.182,28.652,52.472]){
  rib(b,dock,s-1.118,s+1.118,.001,2.993,.078,.141,iron);
  for(const i of [-1,1]){
    const u=s+.539*i;
    quad(panel(dock,u-.511,u+.511,.231,2.871,.152),rim);
    lit(panel(dock,u-.329,u+.329,1.561,2.163,.161),'shade');
    rib(b,dock,u-.409*i-.035,u-.409*i+.035,.962,1.571,.152,.247,silver);
  }
  lit(panel(dock,s-.441,s+.441,3.228,3.422,.172),'white');
}
const shoulder=back(-38.162,44.302,-26.937);
for(let i=0;i<62;i++){
  const s=i*1.317+.493;
  rib(b,shoulder,s-.053,s+.053,s<57?11.117:.037,15.657,.011,.16,rim);
}
for(const u of [-31.428,-12.653,4.291]){
  const a=u-3.811,d=u+3.811;
  box(a,d,11.091,11.384,-31.686,-27.914,iron);
  box(a+.124,d-.124,11.369,13.725,-31.279,-28.143,concrete);
  const f=back(a+.124,d-.124,-31.28);
  vent(f,.19,f.L-.19,11.759,13.433,.146,8);
  for(let j=-1;j<=1;j++){
    const m=u+j*2.336;
    lathe(b,m,-29.677,[[.989,13.707],[.886,13.967],[.817,14.033]],tin,{sides:12});
    flat(b,ellipse(m,-29.677,.817,.817,12),14.033,slate);
    for(let i=-1;i<=1;i++)quad(up(m-.667,m+.667,-29.727+i*.357,-29.628+i*.357,14.052),rim);
  }
}
const endNorth=north(-26.937,5.167,44.306);
const endSouth=south(-27.492,3.977,-44.657);
for(const [f,h]of [[endNorth,15.421],[endSouth,12.441]]){
  for(let i=0;i<24;i++){
    const p=f.L*(i+.5)/24;
    rib(b,f,p-.052,p+.052,.062,h-.097,.019,.182,f===endNorth?iron:slate);
  }
  for(let i=0;i<4;i++){
    const a=1.646+i*7.649,d=a+5.673;
    if(f===endNorth)vent(f,a,d,10.267,11.632,.248,6);
    else for(const y of [1.332,5.647,9.133]){
      rib(b,f,a-.131,d+.131,y-.144,y+2.191,.131,.256,iron);
      glass(panel(f,a,d,y,y+2.013,.263),4,1,(9+i*5)%40,1+i);
      for(let j=1;j<4;j++)rib(b,f,a+j*1.419-.044,a+j*1.419+.044,y,y+2.106,.223,.342,tin);
    }
  }
}
shutter(endNorth,10.434,4.821,.21,4.816,2.354);

// Between the hotel windows and the bronze corner a short return
// carries the stair landings down to the side door.
{
  const f=south(3.977,16.203,-44.657);
  for(let i=1;i<8;i++){
    const p=f.L*i/8;
    quad(panel(f,p-.024,p+.024,.145,12.397,.019),slate);
  }
  for(let i=0;i<10;i++){
    const y=deck+.267+i*1.217;
    quad(panel(f,0,f.L,y,y+.042,.031),slate);
  }
  rib(b,f,.033,f.L-.028,12.23,12.489,.002,.182,tin);
  for(let j=0;j<3;j++){
    const y=4.047+3.267*j;
    for(const a of [1.263,4.246]){
      const rise=a>3?.405:0;
      rib(b,f,a-.109,a+2.662,y-.134+rise,y+1.234+rise,.023,.172,iron);
      glass(panel(f,a,a+2.566,y+rise,y+1.099+rise,.184),2,1,21+3*j,2);
      quad(panel(f,a+1.229,a+1.317,y+rise,y+1.106+rise,.201),tin);
    }
    vent(f,8.911,10.812,y+.313,y+1.119,.168,5);
  }
  for(const p of [.314,11.826]){
    rib(b,f,p-.063,p+.063,.013,12.267,.092,.209,tin);
    for(let i=0;i<5;i++){
      const y=1.554+2.369*i;
      rib(b,f,p-.093,p+.092,y,y+.088,.011,.226,slate);
    }
  }
  const door=2.486;
  bank(f,door,3.127,deck,1,.092);
  rib(b,f,.624,4.373,4.001,4.132,.056,1.298,silver);
  const lip=(p,q)=>f.at(p,3.993,q);
  lit([lip(1.916,.948),lip(2.99,.948),lip(2.99,1.056),lip(1.916,1.056)].reverse(),'warm');
  wall(rect(-45.956,-44.658,11.83,15.58),4.134,3.98);
}

// The low gables are visible from the two car parks, long before
// the glass doors come into view. The blue clerestory panes step
// with the ridge. Leave the outer ends free of exhibition graphics.
const endEast=wallFrame(showAt(0,-depth),showAt(0,0));
const endWest=wallFrame(showAt(L,0),showAt(L,-depth));
const cargo=wallFrame(showAt(L,-depth),showAt(0,-depth));
for(const f of [endEast,endWest]){
  const n=22,w=f.L/n;
  rib(b,f,0,f.L,.042,.637,.028,.128,rim);
  rib(b,f,0,f.L,5.833,6.088,.025,.16,tin);
  for(let j=0;j<n;j++){
    const a=j*w,d=a+w,dist=abs(j+.5-n/2),h=12.895-dist*.271;
    quad(panel(f,a,a+.04,.637,h,.024),concrete);
    if(j%4===1)rib(b,f,a-.077,a+.156,.235,h-.871,.048,.294,silver);
    if(dist>9.8)continue;
    const level=dist<4?8.783:dist<7?8.063:7.343;
    const p=a+(j%4===1?.209:.123),q=d-.122;
    rib(b,f,p-.061,q+.061,level-.086,level+1.014,.061,.136,slate);
    glass(panel(f,p,q,level,level+.924,.157),2,1,j,1);
    quad(panel(f,p,q,level+.432,level+.496,.173),marine);
  }
  // Rake trim consists of two sloping folded edges.
  for(let j=0;j<2;j++){
    const a=j*f.L/2,d=a+f.L/2,y=j?ridge:eave,h=j?eave:ridge;
    quad([f.at(d,h-.237,.113),f.at(a,y-.237,.113),f.at(a,y+.067,.113),f.at(d,h+.067,.113)],rim);
  }
}
for(let i=0;i<36;i++){
  const u=i*cargo.L/36;
  quad(panel(cargo,u,u+.053,.13,eave-.196,.021),concrete);
  if(i%6===1)vent(cargo,u+.467,u+4.513,6.799,8.211,.133,6);
}
for(const s of [17.062,43.342,71.763])shutter(cargo,s,6.163,.237,5.256,2.486);
shutter(endEast,10.243,4.736,.187,4.686,2.241);
for(const [f,p]of [[endWest,4.731],[endWest,24.187],[endEast,31.793]]){
  rib(b,f,p-1.423,p+1.423,.059,3.136,.002,.242,iron);
  for(const i of [-1,1]){
    const u=p+.636*i;
    rib(b,f,u-.598,u+.598,.245,2.834,.216,.273,marine);
    lit(panel(f,u-.42,u+.42,1.437,2.474,.291),'shade');
    quad(panel(f,u-.414,u+.414,1.021,1.124,.299),tin);
  }
  lit(panel(f,p-.413,p+.413,2.938,3.063,.257),'warm');
}

// Along the break between the striped paving and the open square,
// keep a clear approach to all three pairs of entrance lanes. At
// ground level the smaller granite posts sit between the planters.
function cluster(u,y,v,a,d,h,c){
  addBlob(b,{x:u,y,z:v,rx:a,ry:h,rz:d,hex:c,sub:0,jit:.132,seed:floor(rng()*1e8)});
}
const border=45.393;
function tub(u,v,y,k){
  lathe(b,u,v,[[.237,y-.052],[.209,y+.134],[.438,y+.539],
    [.473,y+.563],[.453,y+.622],[.383,y+.635]],[
    0x4a362b,0x865444,0x5d3828,0xa17855,0x734332],{sides:8});
  flat(b,ellipse(u,v,.386,.386,8),y+.623,0x38261d);
  wall(ellipse(u,v,.449,.449,8),y+.954);
  const tall=k%4===1;
  const h=tall?.462:.282;
  cluster(u,y+.772,v,.537,.478,h,0x39582f);
  for(let j=0;j<3;j++){
    const a=j*2*PI/3+u;
    const x=u+.211*cos(a),z=v+.218*sin(a),cap=y+.413+h+.185*rng();
    const c=tall?0x50783d:(k%3?[0x778e39,0x5d7633,0x779248]:[0xb63755,0xd8765c,0xd84c61])[j];
    cluster(x,cap+.119,z,.283,.254,tall?.29:.162,c);
  }
}
for(const [i,u]of [-43.531,-37.875,-32.219,-26.563,-20.907,-11.038,-3.794,
  6.289,11.945,17.601,23.257,28.913,34.569].entries()){
  tub(u,border,piazza,i);
  if(i>=4&&i<=6)continue;
  const a=u+2.828;
  block(a-.173,a+.173,border-.184,border+.184,piazza-.078,piazza+.401,stone,pearl);
  for(const side of [-1,1]){
    const f=(side>0?front:back)(a-.173,a+.173,border+side*.191);
    quad(panel(f,.054,.294,piazza+.267,piazza+.308),rim);
  }
}

// Keep the middle of the outdoor exhibition space free for events.
// The clipped beds and low seats stand along the glass, in the rain
// shadow of the roof. Two pines mark the opening to the car park.
function seat(u,v,y){
  for(const s of [-1,1]){
    const x=u+.982*s;
    box(x-.112,x+.112,y-.048,y+.391,v-.247,v+.247,slate);
    box(x-.148,x+.148,y+.359,y+.408,v-.292,v+.292,iron);
  }
  for(let j=0;j<4;j++){
    const z=v+(j-1.5)*.144;
    box(u-1.274,u+1.274,y+.407,y+.469,z-.065,z+.065,
      j%2?0x935d3e:0x9f6d47,0,{bottom:true});
  }
  wall(rect(u-1.274,u+1.274,v-.282,v+.282),y+.469);
}
function planting(u,v,y,w,h){
  const shape=d=>{
    const a=w-d,t=h-d,k=.518;
    return [[u-a+k,v-t],[u+a-k,v-t],[u+a,v-t+k],[u+a,v+t-k],
      [u+a-k,v+t],[u-a+k,v+t],[u-a,v+t-k],[u-a,v-t+k]];
  };
  const P=shape(0),Q=shape(.148);
  prism(b,P,y-.456,y+.443,0x726b60,{top:false});
  flat(b,P,y+.443,stone,{holes:[Q]});
  prism(b,Q,y+.443,y+.349,0x54564b,{top:false});
  flat(b,Q,y+.349,0x514338);
  wall(P,y+.862);
  const n=round(w*1.79);
  for(let j=0;j<n;j++){
    const x=u+(w-.348)*(2*(j+.5)/n-1);
    const z=v+.115*sin(x),k=.86+.25*rng();
    cluster(x,y+.603,z,.815,.633,.428*k,j%3?0x40592d:0x496a32);
    cluster(x+.187,y+.796*k,z+.197,.575,.481,.321,j%4===1?0x70873c:0x577936);
  }
}
for(const [u,v]of [[-27.458,33.81],[12.365,33.816],[29.71,32.011]]){
  planting(u,v,deck,4.322,.942);
  for(const s of [-1,1])seat(u+1.872*s,v+1.43,deck);
}
function pine(u,v,h){
  const y=piazza+.331,wood=0x57493b;
  const low=[u+.284,y+h*.37,v-.039];
  const high=[u-.211,y+h*.788,v+.03];
  bar([u,y-.282,v],low,.221,wood);
  bar(low,high,.164,wood);
  wall(ellipse(u,v,.299,.291,7),high[1]);
  for(let i=0;i<7;i++){
    const a=i*2.39+u,r=i===6?0:1.612-i*.109;
    const x=u+r*cos(a),z=v+r*sin(a),t=y+h*(.528+i*.056);
    bar([u+.28-i*.083,t-.865,v],[x,t,z],.086,wood);
    cluster(x,t,z,1.493,1.387,.612,i%2?0x385f37:0x304f37);
    cluster(x-.317,t+.371,z+.077,1.252,1.042,.444,i%3?0x44693d:0x526e3c);
  }
}
for(const u of [-34.177,33.184]){
  // Shorten the northern bed where people enter from the parking lot.
  planting(u,101.167,piazza-.056,u<0?6.461:5.061,1.862);
  seat(u,98.648,piazza);
  pine(u+2.848,101.103,u<0?5.948:6.39);
}

const plan=project([[-53.608,-42.124],[53.284,-42.124],[53.284,-1.471],
  [104.018,-1.471],[104.018,111.611],[-53.608,111.611]]);
await writeOffice({id,name,title:'Gunsan Saemangeum Convention Center',gu:'전북 군산시',
  x,z,ry,top,deck,dem:2.6,plan,coll,plat,viewColl,far,
  walls:far.map(()=>0),radius:157,treeRadius:28.571,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,excludeUnderstory:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Gunsan Saemangeum Convention Center. Generated by scripts/gen-gunsan-saemangeum-convention-center.mjs. OpenStreetMap contributors (ODbL), ways 1518717712 and 1318336962. Roof profiles, heights, glazing and the forecourt are estimates. See audit/regional-landmarks/gunsan-saemangeum-convention-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-24.761,-8.217,27.141,'본관 남쪽'],[23.119,-7.113,26.174,'본관 북쪽'],
  [-27.771,21.411,25.114,'본관 휴게실'],[15.921,23.143,23.149,'로비'],
  [lobby,38.547,23.336,'본관 현관'],[48.278,linkV,14.583,'연결 통로'],
  [75.441,30.345,27.143,'전시관 회의실'],[77.372,57.567,25.378,'실내 전시장'],
  [76.851,85.876,27.461,'전시관 동쪽'],[50.611,55.874,22.738,'전시관 현관'],
  [-22.391,76.375,33.574,'옥외 전시장 남쪽'],[25.867,77.935,33.161,'옥외 전시장 북쪽'],
]);
