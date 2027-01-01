// Gangneung City Hall. OpenStreetMap contributors (ODbL), way 356865465.
// The low wings run along the hillside. Tower setbacks, the height of
// each storey, the glazed atrium and the arrival court are estimates.
import {addBox,addStrut,addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {outward,inset,rect,ellipse,prism,flat,wallFrame,rib,farBox,letters,lathe,toLocal} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const id='gangneung-city-hall',name='강릉시청',x=167463,z=-20574,ry=-1.609;
const {min,max,round,floor,ceil,cos,sin,PI,abs,hypot}=Math;
const rand=mulberry32(356865465);
const skin=civicGlass({seed:356865465,base:[34,94,145],occupancy:.265,rough:.265,metal:.227});
const {b,lit,glass,entrance,setPixel,paint,channelLetters}=skin;
const {grade,plat,project}=civicGrade(b,ry);

// The elevation raster includes the roof. Take the ground datum from
// the approach drive to the east. Cut only the excess on the western
// hillside, which is absent from the coarser offline elevations.
{
  const q=45*105+57,rim=q-105,bench=[],cut=[];
  for(let j=31;j<=59;j++)for(let i=36;i<=60;i++){
    const p=j*105+i;
    if(p===q||p===rim)continue;
    const [u,v]=toLocal(167000+(i-2)*10-x,-21000+(j-2)*10-z,ry);
    const run=max(0,-96-u,u-96),back=max(0,v-34),front=max(0,-72-v);
    const dy=1.8+min(0,(v+39)*.037,(u+82)*.214);
    if(!run&&!back&&!front)bench.push([p-q,round(dy*10)]);
    else if(hypot(run,back+front)<54&&u>-108&&v>-98)
      cut.push([p-rim,round(10*(dy-.234+hypot(run,back)*.474+front*.066))]);
  }
  writeLandmarkPads([[167,-21,q,bench],[167,-21,rim,cut,true,[],[],null,[],true]]);
}

const deck=.682,top=77.468,skirt=-9.45,header=deck+4.841;
const axis=5.029,base=deck+10.579,faceLine=-23.734;
const stone=0xe3e0db,shade=0xb4b5b2,aluminium=0xd8e0e4,white=0xf3f1eb;
const cap=0x344f69,beam=0x264463,rail=0x526675,frame=0x263749;
const roof=0x979fa5,soffit=0x928e87,trim=0x656669;
const slab=0xb3b4b0,kerb=0xcecec6,path=0xd1cbbd;
const coll=[],viewColl=[],viewWalls=[],far=[];
const box=(...v)=>addBox(b,...v);
const rod=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(P,c)=>b.pushQuad(0,...P,c);
const ground=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
const side=(f,a,d,y,h,t)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
const front=(a,d,v)=>wallFrame([a,v],[d,v]);
const back=(a,d,w)=>wallFrame([d,w],[a,w]);
const left=(v,w,a)=>wallFrame([a,w],[a,v]);
const right=(v,w,d)=>wallFrame([d,v],[d,w]);
function wall(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low==null?{}:{low})});
}
const block=(a,d,v,w,h,low)=>wall(rect(a,d,v,w),h,low);
function solid(a,d,v,w,y,h,c){
  prism(b,rect(a,d,v,w),y,h,c,{bottom:y>skirt,roofHex:roof});
  block(a,d,v,w,h,y===skirt?undefined:y);
}
function distant(a,d,v,w,y,h,c){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}

// The ribbon of blue glass is bowed, with a raised vent at occasional
// windows. Save the lower rows of the atlas for the wings and the doors.
const cells=Array.from({length:12*28},()=>({
  open:rand()<.278,light:rand()<.221,frost:rand()*19,blinds:rand()<.376?rand()*.71:0
}));
for(let j=0;j<240;j++)for(let i=0;i<504;i++){
  const u=i%18,v=j%20,s=i/503,t=j/239;
  const {open,light,frost,blinds}=cells[floor(j/20)*28+floor(i/18)];
  const frame=u<1||v===0||v===13||v>17;
  const patch=open&&v>=14&&v<18;
  const bounce=max(0,cos(11*s-2*t-.732)+.28*cos(31*s+5*t));
  const k=frost+37*bounce+13*cos(2.8*t)+11*sin(7.4*s+.54);
  let day=[25+k,65+k,108+k],night=[1,5,9];
  if(v<13*blinds){
    day=[67+k,101+k,123+k];
    night=[22,28,31];
  }
  if(light&&v>2&&v<14)night=v<5?[191,203,197]:[126,136,140];
  if(frame){day=[37,62,88];night=[0,1,2];}
  else if(patch)day=v===14?[176,184,189]:[14,31,48];
  setPixel(i+2,j+34,day,night);
}
for(let j=0;j<53;j++)for(let i=0;i<252;i++){
  const t=(i%18===0||j%13===0?-19:0)+4*cos(.351*i+.824*j)+3*rand();
  setPixel(i+2,j+278,[222+t,219+t,213+t],[0,0,0]);
}
const leaves=[0,1].map(slot=>entrance({left:126*slot,top:467,leaves:4,slot,glow:.837}));
function tiles(f,y,h,t=.024){
  const n=ceil(f.L/15.7),m=ceil((h-y)/4.236);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)
    paint(side(f,f.L*i/n,f.L*(i+1)/n,y+(h-y)*j/m,y+(h-y)*(j+1)/m,t),3,252,279,329);
}
function lightbox(f,a,d,y,h,n,rows=1,t=.093){
  const origin=floor((64-n)*rand()),floor0=6+floor((8-rows)*rand());
  glass(side(f,a,d,y,h,t),n,rows,origin,floor0);
  for(let j=0;j<=n;j++){
    const u=a+(d-a)*j/n;
    rib(b,f,u-.034,u+.034,y,h,t-.052,t+.06,frame,{ends:false,under:false});
  }
  for(let j=1;j<rows;j++){
    const v=y+(h-y)*j/rows;
    rib(b,f,a,d,v-.093,v+.081,t-.084,t+.113,cap,{ends:false});
  }
}

// The office tower rises behind the long public counter. Its central
// ribbon bows towards the drive. Each aluminium sunshade returns into
// the stone cheeks on both sides, beyond the last window.
const l=axis-21.846,r=axis+21.846,fore=-10.351,rear=14.432;
const first=22.349,storey=3.785,ledge=first+12*storey,parapet=71.017;
solid(l,r,fore,rear,skirt,parapet,stone);
distant(l,r,fore,rear,base,parapet,'#7796b0');
const rise=s=>fore-.34-1.341*max(0,1-(s/13.348)**2);
const lines=[-16.282,-13.348,...Array.from({length:7},(_,j)=>(j-3)*3.337),13.348,16.282];
lines.slice(1).forEach((s,i)=>{
  const p=lines[i],f=wallFrame([axis+p,rise(p)],[axis+s,rise(s)]);
  const ci=t=>t===0?0:t===10?28:2+3*(t-1);
  paint(side(f,0,f.L,first+.204,ledge-.097,0),2.5+18*ci(i),18*ci(i+1)+1.5,35,272);
});
for(const i of [0,1,9,10]){
  const u=axis+lines[i],v=rise(lines[i]);
  box(u-.072,u+.072,first+.054,ledge-.063,v-.101,fore+.094,cap);
}
for(const f of [front(l,axis+lines[0],fore),front(axis+lines.at(-1),r,fore)])
  tiles(f,base+.064,parapet-.116);
for(let i=0;i<=12;i++){
  const y=first+i*storey;
  const thick=i===0?.833:i===12?.529:.461;
  const out=i===12?.721:1.147;
  const points=[-18.422,...lines,18.422];
  for(let j=1;j<points.length;j++){
    const a=points[j-1],d=points[j];
    const p=rise(a)-out,q=rise(d)-out;
    const u=axis+a,U=axis+d;
    quad([[U,y-thick*.5,q],[u,y-thick*.5,p],[u,y+thick*.5,p],[U,y+thick*.5,q]],cap);
    quad([[u,y+thick*.5,fore],[U,y+thick*.5,fore],[U,y+thick*.5,q],[u,y+thick*.5,p]],rail);
    quad([[u,y-thick*.5,p],[U,y-thick*.5,q],[U,y-thick*.5,fore],[u,y-thick*.5,fore]],beam);
    if(j===1||j===points.length-1){
      const u0=j===1?u:U,t=j===1?p:q;
      const side=[[u0,y-thick*.5,t],[u0,y-thick*.5,fore],[u0,y+thick*.5,fore],[u0,y+thick*.5,t]];
      quad(j===1?side:side.reverse(),cap);
    }
  }
}
viewWalls.push([axis-18.45,axis+18.45,fore-2.903,fore,first-.449,ledge+.295]);
const office=front(l,r,fore);
tiles(front(axis+lines[0],axis+lines.at(-1),fore),ledge+.298,parapet-.106);
const legend=office.at(15.165,69.485,.163);
letters(b,name,{x:legend[0],y:legend[1],z:legend[2],h:1.171,track:.251,weight:.111,depth:.112,hex:cap,dir:[-1,0]});
for(let i=0;i<3;i++){
  const inset=10.653+i*7.623;
  lightbox(office,inset,inset+6.675,base+.396,first-.537,5,3);
}
const overlooking=back(l,r,rear);
tiles(overlooking,base+.129,parapet-.074);
for(let i=0;i<15;i++){
  const y=first+(i-3)*storey;
  lightbox(overlooking,4.931,38.761,y+.488,y+3.24,18,1,.067);
  rib(b,overlooking,4.731,38.962,y+.276,y+.467,-.023,.283,cap);
}
for(const f of [left(fore,rear,l),right(fore,rear,r)]){
  tiles(f,base+.057,parapet-.147);
  for(let j=0;j<15;j++){
    const y=first+(j-3)*storey;
    if(j<3)lightbox(f,.953,f.L-.946,y+.552,y+2.992,13);
    else{
      lightbox(f,6.109,18.626,y+.326,y+3.791,8);
      for(const a of [1.524,20.562])glass(side(f,a,a+2.57,y+.764,y+2.831,.092),2,1,j*2,9);
      rib(b,f,6.069,18.666,y-.045,y+.34,-.02,.191,frame,{ends:false});
    }
  }
}

// An open grille, not a filled box, crowns the shaft. Six posts and
// two diagonal bracing frames carry the shallow curved canopy.
solid(axis-12.845,axis+12.845,-4.224,10.858,parapet-.071,parapet+1.461,rail);
const crown=(a,v)=>top-.736*(a/15.139)**2-.089*((v-2.451)/11.855)**2;
const bars=Array.from({length:8},(_,j)=>-15.139+j*30.278/7);
const rimA=-9.404,rimB=14.306;
for(let i=0;i<8;i++){
  const a=bars[i],u=axis+a;
  for(const v of [-7.083,12.141]){
    if(i===0||i===7)continue;
    const y=crown(a,v)-.624;
    box(u-.226,u+.226,parapet-.063,y,v-.239,v+.239,aluminium);
    box(u-.351,u+.351,parapet-.055,parapet+.437,v-.349,v+.349,white);
    if(i===1||i===6){
      const s=i===1?-1:1;
      rod([u,parapet+.42,v],[u+3.33*s,y-.074,v],.159,shade);
      rod([u+2.76*s,parapet+.071,v],[u,y-.047,v],.148,aluminium);
    }
  }
  const h=crown(a,2.451);
  box(u-.185,u+.185,h-.862,h-.162,rimA+.063,rimB-.063,stone);
  if(i===7)continue;
  const d=bars[i+1],U=axis+d,k=crown(d,2.451);
  for(const [v,w]of [[rimA,rimA+2.752],[1.997,2.64],[rimB-2.81,rimB]]){
    const deck=[[u,h,w],[U,k,w],[U,k,v],[u,h,v]];
    const low=deck.map(([x,y,z])=>[x,y-.865,z]);
    quad(deck,aluminium);
    quad(low.slice().reverse(),shade);
    for(const j of [0,2]){
      quad([low[j],low[j+1],deck[j+1],deck[j]],white);
    }
    if(i===0)quad([low[3],low[0],deck[0],deck[3]],stone);
    if(i===6)quad([low[1],low[2],deck[2],deck[1]],stone);
  }
  const f=front(u,U,rimA+.487);
  const a0=h-.902,a1=k-.902;
  lit([f.at(f.L,a1+.238,.51),f.at(0,a0+.238,.51),f.at(0,a0+.343,.51),f.at(f.L,a1+.343,.51)],'white');
}
for(const v of [rimA+.562,rimB-.518]){
  for(const s of [-1,1]){
    const u=axis+s*14.55,y=crown(14.55,v);
    box(u-.104,u+.104,y-.014,top-.079,v-.095,v+.095,rail);
    lit(ground(u-.116,u+.116,v-.113,v+.113,top),'red');
  }
}
viewWalls.push([axis-15.454,axis+15.454,rimA,rimB,parapet,top]);
distant(axis-15.144,axis+15.144,rimA,rimB,top-1.594,top,'#ededeb');

// The barrel roof is visible behind the northern return of the foyer.
// Its ribs run the depth of the hall. The other wing has a flat roof.
const northEnd=-75.892,southEnd=66.492,turn=-35.686,northFace=-21.346;
const hallL=-75.719,hallR=-27.842,hallF=-12.186,hallB=23.763;
const westEnd=23.584;
solid(northEnd,turn+.026,northFace,hallF+.053,skirt,base-.341,stone);
solid(turn,southEnd,faceLine,-9.177,skirt,base,stone);
solid(hallL,hallR,hallF,hallB,skirt,base+1.157,stone);
solid(hallR-.038,axis-17.427,-10.662,hallB-.419,skirt,base-1.462,shade);
solid(axis+19.702,66.113,-10.727,westEnd,skirt,base-.758,stone);
solid(-18.993,29.524,14.335,23.465,skirt,base-3.658,shade);
distant(northEnd,southEnd,northFace,22.585,-2.776,base,'#d1d3d4');
const backstop=base+1.072;
const vault=(t,v)=>[hallL-.192+(hallR-hallL+.388)*t,
  backstop+1.097+3.618*(1-(2*t-1)**2),v];
for(let j=0;j<16;j++){
  const t=j/16,T=(j+1)/16;
  const a=vault(t,hallF-.076),d=vault(T,hallF-.076);
  const p=vault(t,hallB+.069),q=vault(T,hallB+.069);
  quad([p,q,d,a],j%2?0xadb6bd:0xb2bbc2);
  const low=pt=>[pt[0],backstop,pt[2]];
  quad([low(d),low(a),a,d],white);
  quad([low(p),low(q),q,p],stone);
  for(const v of [hallF-.193,hallB+.188]){
    const A=vault(t,v),B=vault(T,v);
    const foot=pt=>[pt[0],pt[1]-.439,pt[2]];
    const band=[foot(B),foot(A),A,B];
    quad(v<hallF?band:band.reverse(),aluminium);
  }
  if(!j)quad([low(a),low(p),p,a],stone);
  if(j===15)quad([low(q),low(d),d,q],stone);
  if(j%2===0)rod(a,p,.068,rail);
  if(j===15)rod(d,q,.068,rail);
}
block(hallL-.193,hallR+.196,hallF-.194,hallB+.19,backstop+4.715,base+.874);
distant(hallL,hallR,hallF,hallB,base,backstop+4.109,'#d5d8dd');
const rearPublic=back(-18.993,29.524,23.465);
for(let j=0;j<7;j++){
  const u=.958+j*6.787;
  lightbox(rearPublic,u,u+5.691,deck+.881,deck+5.974,4,2);
}
for(const [a,d,v,w]of [[-72.76,-52.97,-19.807,-15.793],[32.689,59.887,-5.983,18.82]]){
  const y=a<0?base-.368:base-.772;
  const n=a<0?2:4;
  for(let j=0;j<n;j++){
    const u=a+.792+(d-a)*j/n;
    const m=a<0?1:2;
    for(let i=0;i<m;i++){
      const s=v+.882+(w-v)*i/m;
      box(u,u+3.495,y,y+1.151,s,s+2.259,aluminium);
      box(u-.025,u+3.526,y+1.141,y+1.226,s-.047,s+2.275,shade);
      for(const x of [u+.916,u+2.574]){
        flat(b,ellipse(x,s+1.108,.723,.728,12),y+1.248,frame);
        for(let k=0;k<5;k++){
          const a=x-.427+.218*k;
          box(a-.039,a+.039,y+1.243,y+1.296,s+.491,s+1.725,rail);
        }
      }
    }
  }
}
for(const [a,d]of [[axis+20.095,65.799],[hallR+.164,axis-24.247]]){
  const f=back(a,d,a>0?westEnd:hallB-.419);
  const n=ceil(f.L/6.892);
  for(let i=0;i<n;i++)
    lightbox(f,f.L*(i+.08)/n,f.L*(i+.92)/n,deck+.85,base-2.196,4,2);
  rib(b,f,0,f.L,base-2.096,base-1.895,-.163,.378,rail);
}

// Two banks of stone fins frame the entry. Visitors pass below the
// small canopy. The longer blue visor shades the windows one level up.
function door(f,style){
  const at=(u,d)=>{
    const [x,,z]=f.at(u,0,d);
    return [x,z];
  };
  wall([at(-.058,-.112),at(f.L+.058,-.112),at(f.L+.058,.211),at(-.058,.211)],header);
  for(let j=0;j<4;j++){
    const u=f.L*j/4,t=f.L*(j+1)/4;
    leaves[style](side(f,u+.022,t-.022,deck+.061,deck+2.916,.072),j);
    rib(b,f,u-.047,u+.047,deck+.03,deck+2.947,-.022,.132,frame);
    const mid=j%2?u+.162:t-.162;
    rib(b,f,mid-.029,mid+.029,deck+.827,deck+1.868,.081,.185,white);
    quad(side(f,u+.075,t-.075,deck+1.159,deck+1.209,.099),aluminium);
  }
  rib(b,f,f.L-.048,f.L+.048,deck+.023,deck+2.957,-.021,.131,frame);
  rib(b,f,0,f.L,deck+2.922,deck+3.213,-.042,.167,beam);
  lit(side(f,.014,f.L-.017,deck+3.085,deck+3.139,.183),'warm');
  lightbox(f,0,f.L,deck+3.225,header-.018,4);
}
const lobby=front(axis-3.113,axis+3.113,faceLine);
door(lobby,0);
const outer=13.083,inner=4.378;
for(const sign of [-1,1]){
  const ordered=(a,d)=>sign<0?[axis-d,axis-a]:[axis+a,axis+d];
  for(const [t,w]of [[inner,.418],[outer,.557]]){
    const u=axis+sign*t;
    solid(u-w,u+w,faceLine-1.348,faceLine+.056,skirt,base+.104,stone);
    box(u-w-.067,u+w+.067,deck-.242,deck+.328,faceLine-1.423,faceLine-.031,trim);
    block(u-w-.073,u+w+.073,faceLine-1.429,faceLine,deck+.333);
  }
  const [u,k]=ordered(inner+.539,outer-.724);
  const f=front(u,k,faceLine);
  lightbox(f,0,f.L,deck+.073,header-.056,6,2);
  rib(b,f,.11,f.L-.123,deck+.035,deck+.191,-.121,.152,rail);
  const upper=front(...ordered(.14,outer-.759),faceLine);
  lightbox(upper,0,upper.L,header+.668,base-.792,9,2,.081);
}
for(const [a,d,v,n]of [[northEnd,turn,northFace,7],[turn,axis-outer-.546,faceLine,4],
  [axis+outer+.567,southEnd,faceLine,8]]){
  const f=front(a,d,v),step=f.L/n;
  tiles(f,-.955,base-.398);
  for(let i=0;i<n;i++){
    const u=step*i;
    lightbox(f,u+.684,u+step-.694,deck+.818,header-.592,3,1,.104);
    lightbox(f,u+.158,u+step-.154,header+.683,base-1.224,4,1,.137);
    rib(b,f,u+.133,u+step-.119,base-2.014,base-1.832,.055,.34,beam,{ends:false});
    if(v===faceLine&&abs(a+u-axis)<37.58){
      rib(b,f,u-.126,u+.126,header+.28,base+.974,-.051,.594,beam);
      rib(b,f,u-.145,u+.147,header+.247,header+.494,.082,.676,cap);
    }
  }
  rib(b,f,0,f.L,header+.041,header+.229,-.047,.387,stone);
}
const canopyLamps=[];
const porchA=axis-13.563,porchB=axis+13.563,porch=-30.644;
solid(porchA,porchB,porch,faceLine+.116,header+.163,header+.643,white);
viewWalls.push([porchA-.118,porchB+.118,porch-.118,faceLine,header-.068,header+.682]);
for(let i=0;i<10;i++){
  const u=porchA+.16+(porchB-porchA-.32)*i/9;
  box(u-.102,u+.102,header-.031,header+.204,porch-.081,faceLine+.089,aluminium);
  if(i===9)continue;
  const d=u+(porchB-porchA-.32)/9;
  for(const v of [-29.136,-26.144]){
    canopyLamps.push([(u+d)/2,v]);
    lit(ground(u+.783,d-.783,v-.153,v+.153,header+.136).reverse(),'warm');
  }
}
const visor=base+.937;
solid(axis-37.691,axis+36.217,-26.238,-19.196,visor,visor+.539,cap);
for(let i=0;i<9;i++){
  const u=axis-34.781+8.418*i;
  box(u-.209,u+.209,base-.126,visor+.018,-23.591,-19.705,beam);
  if(i===4)continue;
  lit(ground(u-1.521,u+1.514,-25.783,-25.612,visor-.022).reverse(),'white');
}
// Centre the sign on the door, clear of the two inner stone fins.
const title=front(axis-3.633,axis+3.633,faceLine);
rib(b,title,0,title.L,base-.726,base+.478,-.085,.353,beam);
channelLetters(name,{x:axis,y:base-.577,z:faceLine-.353,h:.889,track:.286,
  weight:.083,depth:.104,hex:aluminium,dir:[-1,0]});

// The shallow entrance on the far end is sheltered by a short hood.
// Service doors and the stair return are set back from the lawn.
const end=82.214;
solid(southEnd-.127,75.374,-17.038,17.846,skirt,base-.392,stone);
solid(75.317,end,-12.991,6.374,skirt,base-1.113,stone);
solid(-81.139,northEnd+.257,-7.582,14.076,skirt,base-1.774,stone);
distant(66.117,end,-12.968,14.077,-2.611,base-1.177,'#d7d9d8');
distant(-81.109,northEnd,-7.564,13.968,-2.211,base-1.794,'#d3d2d0');
const annex=right(-6.926,-.734,end);
door(annex,1);
for(const [v,w,n]of [[-12.875,-7.031,4],[-.648,6.209,5]]){
  const f=right(v,w,end);
  lightbox(f,.181,f.L-.183,deck+.267,header-.327,n);
}
const outerPanel=right(-12.902,6.292,end);
lightbox(outerPanel,.41,outerPanel.L-.41,header+.332,base-1.947,12);
solid(end-.138,85.338,-8.477,.874,header-.236,header+.249,cap);
const sideLamps=[-7.641,.056].map(v=>[83.8555,v]);
for(const [u,v] of sideLamps)
  lit(ground(u-.9825,u+.9825,v-.168,v+.168,header-.271).reverse(),'warm');
const stair=left(-7.582,14.076,-81.139);
tiles(stair,-1.116,base-1.812);
for(const u of [1.572,5.167,8.762,12.357,15.952])
  lightbox(stair,u,u+2.786,deck+.983,base-2.657,2,2);
for(const [a,d,v]of [[-75.524,-28.263,hallB],[66.637,75.25,17.846]]){
  const f=back(a,d,v);
  const n=ceil(f.L/7.244);
  tiles(f,-.325,base-.715);
  for(let i=0;i<n;i++){
    const u=f.L*i/n+.643;
    lightbox(f,u,u+f.L/n-1.318,header+.46,base-1.149,4);
  }
}
for(const [x0,x1,v]of [[-75.114,-28.337,hallF],[30.527,65.549,westEnd]]){
  const f=v>0?back(x0,x1,v):front(x0,x1,v);
  for(let j=0;j<5;j++){
    const u=f.L*(j+.5)/5;
    rib(b,f,u-.127,u+.127,base-.571,base+.214,-.065,.114,shade);
  }
}

// The entrance platform meets the drive without a kerb under either
// pair of leaves. Both continuous approaches rise on the same planes.
const U=[-97.896,-85.476,-61.216,-25.512,32.821,63.692,87.781,97.888];
const V=[-82.675,-70.845,-59.623,-44.286,-36.927,-30.781,-19.636,20.353,28.941,33.883];
function level(u,v){
  const turn=-44.286;
  const ramp=min(0,(max(v,turn)+36.927)*.094)+min(0,(v-turn)*.032)+min(0,(v+70.845)*.313);
  // The northeast corner falls along both axes towards the low road.
  // Continue the approach slope through the verge to bury its outer edge.
  const north=(u+85.476)*.421+min(0,(v+36.927)*.242);
  return deck+min(ramp,north,(87.781-u)*.352,(28.941-v)*.284);
}
// Two pieces of pavement fit between the tower glass and the windows
// of the wings. Use the same slab joints on both sides of the drive.
function apron(lamps,a,d,s,t,x,w,h){
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const u=a+(d-a)*i/w,v=s+(t-s)*j/h;
    let sum=0;
    for(const [p,q]of lamps)
      sum+=1/(1+.352*((p-u)**2+(q-v)**2))**2;
    // Fade into the adjoining unlit stone at the edges of the panel.
    const edge=min(1,(u-a)/2,(d-u)/2,(v-s)/3,(t-v)/2);
    const seam=!(i%6)||!(j%4);
    const light=edge*sum*(seam?.84:1);
    const shade=1-edge*(seam?.096:.01+.018*cos(i*.163+j*.523));
    setPixel(x+i,278+j,[209*shade,203*shade,189*shade],[103*light,76*light,48*light]);
  }
  const row=z=>278+h*(z-s)/(t-s);
  return (v,z)=>()=>paint(ground(a,d,v,z,deck),x,x+w,row(v),row(z));
}
const mainWalk=apron(canopyLamps,U[3],U[4],V[4],V[6],260,201,62);
const sideWalk=apron(sideLamps,U[5],U[6],V[6],V[7],465,42,72);
for(let i=1;i<U.length;i++)for(let j=1;j<V.length;j++){
  const a=U[i-1],d=U[i],s=V[j-1],t=V[j];
  let color=j<4||j===8?(i+j)%2?slab:shade:j>=5&&j<8?path:kerb;
  if(i===4&&(j===5||j===6))color=mainWalk(s,t);
  if(i===6&&j===7)color=sideWalk(s,t);
  grade(a,d,s,t,[level(a,s),level(d,s),level(d,t),level(a,t)],color);
}
// The approach turns around a clipped triangular island. Keep its
// kerb and planting on the same incline as the drive. The middle of
// the drop-off and both return lanes stay clear for the walk in.
function bed(P,u,v,h,soil,colour){
  const edge=outward(P),rim=inset(edge,-.224);
  const point=([s,t],k)=>[s,level(s,t)+k,t];
  const centre=point([u,v],h-.066);
  for(let i=0;i<edge.length;i++){
    const j=(i+1)%edge.length,p=edge[i],q=edge[j],a=rim[i],d=rim[j];
    quad([point(q,-.068),point(p,-.068),point(p,h),point(q,h)],colour);
    quad([point(p,h),point(a,h),point(d,h),point(q,h)],kerb);
    quad([point(a,h-.066),point(d,h-.066),point(d,h),point(a,h)],shade);
    b.pushTri(0,point(d,h-.066),point(a,h-.066),centre,soil);
  }
  // Include the planted layer above the coping. A shin-height test
  // would miss the low kerb on its own.
  wall(edge,max(...edge.map(([s,t])=>level(s,t)))+h+.361);
}
function clump(u,y,v,a,d,h,c,sub=0){
  addBlob(b,{x:u,y,z:v,rx:a,rz:d,ry:h,hex:c,sub,jit:.086,seed:floor(rand()*1e9)});
}
function pine(u,v,height,width){
  const y=level(u,v)+.116,s=height/4.38;
  const bark=0x674f43;
  const fork=[u+.154*s,y+height*.58,v-.053*s];
  wall(ellipse(u,v,.238*s,.203*s,8),y+height*.932);
  rod([u,y-.03,v],fork,.185*s,bark);
  rod(fork,[u-.047*s,y+height*.94,v+.061*s],.125*s,bark);
  for(let i=0;i<7;i++){
    const theta=2.43*i+u,t=i===6?0:(.65-.05*i)*width;
    const branch=[u+t*cos(theta),y+height*(.547+.065*i),v+t*.76*sin(theta)];
    rod([u+.087*s,branch[1]-s*.683,v],branch,.083*s,bark);
    clump(...branch,width*.538,width*.436,height*.13,i%2?0x385f3b:0x31563a,1);
  }
}
function planter(u,v,base){
  lathe(b,u,v,[[.275,base-.079],[.208,base+.269],[.477,base+.564],[.511,base+.682]],
    [0x846357,0x975f53,0xc19a83],{sides:8});
  clump(u,base+.736,v,.626,.611,.321,0x37553c);
  for(let i=0;i<3;i++){
    const a=i*2.094+u;
    clump(u+.281*cos(a),base+.886+rand()*.124,v+.276*sin(a),.371,.354,.247,
      i===0?0xb32d57:0x963159);
  }
  wall(ellipse(u,v,.524,.524,8),base+1.052);
}
const bedLine=[[-2.297,-66.928],[-1.346,-67.437],[0,-67.651],
  [1.346,-67.437],[2.297,-66.928],[12.697,-55.282],[13.237,-54.194],
  [13.258,-53.076],[12.899,-51.975],[12.224,-51.181],[11.243,-50.635],
  [10.219,-50.459],[-10.219,-50.459],[-11.243,-50.635],[-12.224,-51.181],
  [-12.899,-51.975],[-13.258,-53.076],[-13.237,-54.194],[-12.697,-55.282]];
bed(bedLine.map(([u,v])=>[axis+u,v]),axis,-56.511,.268,0x76924e,trim);
// A low hedge is cut into mirrored lobes. Rise gently above the turf,
// leaving a straight strip of grass through the centre.
for(const sign of [-1,1]){
  for(const [a,v,rx,rz]of [[6.112,-53.652,5.521,2.578],[3.102,-57.983,2.521,3.357],[1.594,-62.014,1.231,1.539]]){
    const u=axis+sign*a;
    clump(u,level(u,v)+.313,v,rx,rz,.557,0x526e32,1);
  }
  for(const [a,v]of [[2.121,-49.287],[5.941,-49.281],[9.864,-49.307],
    [13.672,-50.537],[14.461,-54.177],[12.26,-57.772],[9.436,-60.917],
    [6.573,-64.148],[3.668,-67.244]]){
    const u=axis+sign*a;
    planter(u,v,level(u,v));
  }
  const u=axis+sign*9.867;
  bed(ellipse(u,-28.081,2.27,1.725,16),u,-28.081,.291,0x6a8743,shade);
  pine(u,-28.081,3.152,1.744);
  const left=axis+sign*19.323,right=axis+sign*35.867,c=(left+right)/2;
  bed(rect(min(left,right),max(left,right),-30.286,-25.682),c,-28,.336,0x678041,shade);
  pine(axis+sign*31.641,-27.735,6.789,2.434);
  for(let i=0;i<8;i++){
    clump(axis+sign*(20.734+i*1.963),deck+.621,-28.573,1.432,1.226,
      .814+.213*rand(),i%2?0x547b3c:0x466b39,1);
  }
  const lamp=axis+sign*35.433;
  lathe(b,lamp,-29.138,[[.21,deck+.131],[.19,deck+.82],[.092,deck+1.076],
    [.063,deck+6.647]],[trim,shade,rail],{sides:7});
  rod([lamp,deck+6.596,-29.138],[lamp,deck+6.614,-30.115],.097,rail);
  box(lamp-.197,lamp+.197,deck+6.432,deck+6.679,-30.382,-29.768,rail);
  lit(ground(lamp-.161,lamp+.161,-30.337,-29.842,deck+6.413).reverse(),'warm');
  block(lamp-.139,lamp+.139,-29.278,-28.998,deck+6.67);
  viewWalls.push([lamp-.214,lamp+.214,-30.383,-29.081,deck+6.414,deck+6.681]);
}

// The south verge curves around the planted corner of the drive.
// Leave the pedestrian crossing and the service lane clear of it.
const lawn=[[29.164,-55.632],[29.167,-64.332],[29.83,-65.956],[31.527,-66.853],
  [46.286,-66.864],[48.146,-65.562],[48.1,-50.315],[35.134,-50.237],
  [32.762,-50.892],[30.719,-52.271]];
bed(lawn,38.072,-58.617,.253,0x809850,trim);
pine(33.839,-55.733,5.492,2.499);
pine(43.156,-61.749,6.722,2.712);
for(let i=0;i<16;i++){
  const a=1.276*rand(),u=31.143+rand()*14.847,v=-64.886+rand()*11.726;
  clump(u,level(u,v)+.326,v,a+.813,a*.682+.694,.467+rand()*.666,
    [0x597445,0x48663a,0x657f40,0x607549][i%4]);
}
const mark=(u,v)=>[u,level(u,v)+.027,v];
for(let i=0;i<20;i++){
  const u=axis-6.763+i*.694;
  quad([mark(u,-68.465),mark(u+.368,-68.465),mark(u+.368,-70.419),mark(u,-70.419)],white);
}
for(const sign of [-1,1]){
  const x=axis+sign*20.737;
  for(let j=0;j<5;j++){
    const v=-65.371+j*3.588;
    quad([mark(x,v+1.978),mark(x+.096,v+1.978),mark(x+.096,v),mark(x,v)],kerb);
  }
}

const plan=project(rect(-99.839,99.345,-83.942,35.498));
await writeOffice({id,name,title:'Gangneung City Hall',gu:'강원 강릉시',
  x,z,ry,top,deck,dem:57.1,groundOffset:[-3,4,0],plan,coll,plat,viewColl,viewWalls,far,
  walls:far.map(()=>0),radius:133,treeRadius:27,treeOffset:[0,0],
  excludeYards:true,preserveYardRows:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Gangneung City Hall, generated by scripts/gen-gangneung-city-hall.mjs. OpenStreetMap contributors (ODbL), way 356865465. The podium, bowed office glass, open crown, north vault and planted drop-off with its grades are estimated. See audit/regional-landmarks/gangneung-city-hall.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-66.162,-10.119,27.381,'북관 앞'],[-36.479,-13.474,28.652,'북관 접속부'],
  [-10.391,-21.329,26.534,'민원실'],[16.726,-20.713,26.437,'중앙 차양'],
  [43.644,-13.127,27.417,'남쪽 회랑'],[69.872,-10.842,26.913,'보조 출입구'],
  [-65.672,11.327,24.734,'강당'],[-38.728,12.842,25.967,'서쪽 계단'],
  [-12.554,12.582,24.107,'본관 북쪽'],[13.628,13.057,23.949,'본관 남쪽'],
  [40.148,12.807,24.069,'뒷길'],[63.787,9.941,25.067,'남관'],
  [1.867,-48.842,24.587,'광장'],[81.721,28.91,6.243,'남서쪽 모퉁이'],
  [91.644,18.746,9.863,'남쪽 보행로'],[108.649,-3.822,5.834,'남문 진입로']
]);
