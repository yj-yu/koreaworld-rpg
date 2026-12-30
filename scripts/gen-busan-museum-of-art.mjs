// Busan Museum of Art, U-dong. OpenStreetMap contributors (ODbL),
// way 458811965. The new entrance faces APEC-ro. The gallery profiles,
// door locations and extent of the 2026 screen are estimates.
import {addBox,addBlob,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {outward,rect,ellipse,prism,flat,wallFrame,rib,farBox,lathe,toLocal} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {createKoreaTiles} from './lib/korea-tiles.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const id='busan-museum-of-art',name='부산시립미술관',x=190503,z=266250,ry=.557;
const skin=civicGlass({seed:458811965,rough:.269,metal:.194});
const {b,lit,entrance,setPixel,paint}=skin;
const {grade,plane:levelPlan,project,plat}=civicGrade(b,ry);
const {max,min,round,ceil,floor,sin,cos,PI,abs,hypot}=Math;
const rand=mulberry32(51998);
const entry=.638,under=entry+4.369,top=22.674,skirt=-6.88;
const white=0xe3e6e4,aluminium=0xc3c9cc,shade=0x909b9e,grey=0x919398;
const lintel=0x4d575a,frame=0x263539,plaster=0xd3d2ca,glass=0x4a6f7b;
const paving=0xbabcb8,steel=0x39454a,beam=0x616c70;
const coll=[],viewColl=[],viewWalls=[],far=[];
const box=(...args)=>addBox(b,...args);
const rod=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(P,c)=>b.pushQuad(0,...P,c);
const plane=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
const face=(f,a,d,y,h,e)=>[f.at(d,y,e),f.at(a,y,e),f.at(a,h,e),f.at(d,h,e)];
const north=(a,d,v)=>wallFrame([a,v],[d,v]);
const west=(v,w,u)=>wallFrame([u,w],[u,v]);
const south=(a,d,v)=>wallFrame([d,v],[a,v]);
const east=(v,w,u)=>wallFrame([u,v],[u,w]);
function wall(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
const block=(a,d,v,w,h,low)=>wall(rect(a,d,v,w),h,low);
const distant=(a,d,v,w,y,h,c)=>far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
function solid(a,d,v,w,y,h,c){
  prism(b,rect(a,d,v,w),y,h,c,{bottom:y>skirt});
  block(a,d,v,w,h,y===skirt?undefined:y);
}

// Only level the apron within the museum site. The BEXCO pads lie
// across the road in the same terrain tile, on the low-numbered rows.
const plan=project(rect(-48.376,44.713,-69.826,65.291));
{
  const datum=27*105+52,cells=[],map=createKoreaTiles('.');
  map.roadsAround(x,z);
  const roads=map.segsNear(x,z,147);
  for(let j=18;j<=35;j++)for(let i=44;i<=60;i++){
    const key=j*105+i;
    if(key===datum)continue;
    const X=190000+(i-2)*10,Z=266000+(j-2)*10;
    const [u,v]=toLocal(X-x,Z-z,ry);
    // End the apron before its outer triangles reach the parking
    // rows along the two sides of the museum.
    if(u< -40||u>37||v< -64||v>56)continue;
    if(roads.some(([a,d,p,q,w])=>map.segP(X,Z,a,d,p,q)[0]<=w+10*Math.SQRT2))continue;
    const slope=min(0,(v+42)*.114,(u+29)*.085);
    cells.push([key-datum,round(slope*10)]);
  }
  writeLandmarkPads([[190,266,datum,cells]]);
}

// Make the five translucent strips, the pleated silver walls and the
// warm foyer separately. No poster or exterior artwork is reproduced.
const used=new Uint8Array(512*512);
function pixel(i,j,c,e=[0,0,0]){
  if(used[i+512*j]++)throw Error('Overlapping museum atlas '+[i,j]);
  setPixel(i,j,c,e);
}
function area(x,y,w,h,sample){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)pixel(x+i,y+j,...sample(i,j));
  return (Q,s=1,t=1)=>paint(Q,x+1,x+round(s*(w-2)),y+1,y+round(t*(h-2)));
}
const screen=area(2,34,334,131,(i,j)=>{
  const s=i/333,t=j/130;
  const flutes=8*cos(i*PI/3)+3*sin(i*PI/1.5);
  const vertical=i%66<2?-11:0;
  const edge=12*Math.exp(-t*16)+28*Math.exp(-13*(1-t));
  const shadow=24*Math.exp(-(((s-.627)*16)**2))+8*cos(s*6+t*1.8);
  const grey=flutes+vertical+edge-shadow;
  const glow=32*Math.exp(-10*t)+65*Math.exp(-4.9*(1-t));
  const night=193+flutes*.724+vertical*.574+glow-shadow*.218;
  return [[191+grey,207+grey,207+grey],[night*.993,night,night*.978]];
});
function stone(y,palette,n,d){
  return area(2,y,252,91,(i,j)=>{
    const p=i%n,q=j%d;
    const seam=p===0||q===0?-33:p===1||q===1?12:0;
    const shade=seam+rand()*6-3+((floor(i/n)*2+floor(j/d))%5-2)*2;
    return [palette.map(v=>v+shade)];
  });
}
const silver=stone(168,[199,204,207],28,10),base=stone(264,[114,122,121],42,14);
const tiles=stone(359,[164,173,173],12,30);
// Repeat two bays of the roof louvres instead of storing the same
// pattern twice. The remaining strip holds four original prints for
// the exhibition cases, painted here in the colours of the harbour.
const louvres=area(340,34,84,131,(i,j)=>{
  const edge=i%42<3||j===0||j>127;
  const fin=j%14,t=fin<2?95:fin<6?38:0;
  return [edge?[181,193,193]:[32+t,42+t,47+t]];
});
const paper=[238,226,196],indigo=[29,47,88],aqua=[45,158,174];
const red=[227,78,49],ochre=[245,175,57],blue=[50,96,169];
function print(x,y,w,h,ink){
  return area(x,y,w,h,(i,j)=>{
    // Sample the thin cables and the sloping edges of the sails at
    // four points per axis before the atlas is reduced for the phone.
    const rgb=[0,0,0];
    for(let u=0;u<4;u++)for(let v=0;v<4;v++){
      const tint=ink((i-1.375+u/4)/(w-3),(j-1.375+v/4)/(h-3));
      for(let k=0;k<3;k++)rgb[k]+=tint[k]/16;
    }
    return [rgb,rgb.map(c=>c*.734)];
  });
}
const harbour=print(426,34,82,34,(x,y)=>{
  if(y>.79+.039*sin(x*21))return sin(y*67+5*cos(17*x))>.62?aqua:indigo;
  const t=abs(x-.467),arch=t<.237?.541-6.271*t*t:.189+1.621*(t-.237);
  if(abs(y-.667)<.025||abs(t-.237)<.011&&y>.135)return paper;
  if(abs(y-arch)<.019)return ochre;
  if(y>arch&&y<.667&&abs(t*17-round(t*17))<.07)return aqua;
  if(hypot((x-.854)*2.53,y-.235)<.153)return ochre;
  return y>.563+.079*cos(13*x)?indigo:blue;
});
const hillside=print(426,72,82,34,(x,y)=>{
  const row=floor(4*y),u=12*x+.5*(row%2),n=floor(u);
  const ridge=.18+.233*x+.091*sin(13*x);
  if(y<ridge)return paper;
  if(y<ridge+.142)return aqua;
  if(u-n<.146||4*y-row<.165)return indigo;
  if(u-n>.353&&u-n<.596&&4*y-row>.365&&4*y-row<.593)return indigo;
  return [red,ochre,paper,blue][(n+row*3)%4];
});
const tide=print(426,110,39,49,(x,y)=>{
  const d=y-.143*sin(6.284*x);
  return d>.76?indigo:d>.666?paper:d>.503?aqua:hypot(x-.418,y-.309)<.205?red:ochre;
});
const sail=print(468,110,40,49,(x,y)=>{
  if(y>.786)return x<.421?aqua:blue;
  if(x<.524&&x+y*.512>.52)return paper;
  if(x>.554&&x-y*.577<.479)return red;
  return indigo;
});
function reflected(y,light){
  return area(260,y,248,142,(i,j)=>{
    const u=i/247,t=j/141;
    const sky=54*(1-t)+9*sin(7*u+1.713)+9*cos(15*u+t*.17);
    const pier=i%61<7||j>83&&j<89,sill=j>65&&j<71;
    const streak=abs(sin(8*u+t*.563))<.163;
    const tint=sky+streak*29-pier*39-sill*23;
    const strip=t<.233&&((i+floor(t*12))%31<3);
    const hall=light*(pier?.279:sill?.531:strip?1.637:1-t*.216);
    return [[76+tint,111+tint,118+tint],[184*hall,188*hall,176*hall]];
  });
}
const lobby=reflected(169,.764),ribbon=reflected(315,.312);
const door=[0,1,2,3].map(slot=>entrance({left:126*slot,top:466,leaves:4,slot,glow:.842,sample:pixel}));

function clad(f,y,h,texture=silver,pitch=12.32,depth=.021){
  const n=ceil(f.L/pitch),m=ceil((h-y)/6.712);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const l=f.L*i/n,r=f.L*(i+1)/n,a=y+(h-y)*j/m,d=y+(h-y)*(j+1)/m;
    texture(face(f,l,r,a,d,depth),min(1,max(.11,(r-l)/pitch)),min(1,max(.11,(d-a)/6.712)));
  }
}
function glazing(f,y,h,n,rows,style=lobby,depth=.027){
  const count=ceil(n/4);
  for(let i=0;i<count;i++)style(face(f,i*f.L/count,(i+1)*f.L/count,y,h,depth));
  for(let i=0;i<=n;i++){
    const d=i*f.L/n;
    rib(b,f,d-.048,d+.048,y,h,depth-.021,depth+.101,frame);
  }
  for(let j=1;j<rows;j++){
    const d=y+(h-y)*j/rows;
    rib(b,f,0,f.L,d-.053,d+.053,depth-.026,depth+.131,beam,{ends:false});
  }
}
function gateway(f,slot){
  const at=(u,d)=>{
    const [x,,z]=f.at(u,0,d);
    return [x,z];
  };
  wall([at(-.082,-.111),at(f.L+.082,-.111),at(f.L+.082,.227),at(-.082,.227)],under);
  for(let i=0;i<4;i++){
    const a=i*f.L/4,d=(i+1)*f.L/4;
    door[slot](face(f,a+.022,d-.022,entry+.081,entry+2.701,.036),i);
    rib(b,f,a-.063,a+.063,entry+.023,entry+2.72,-.042,.105,steel);
    const x=i%2?a+.156:d-.156;
    for(const y of [entry+.756,entry+1.708])
      rib(b,f,x-.036,x+.036,y-.037,y+.037,.021,.172,shade);
    rib(b,f,x-.028,x+.028,entry+.651,entry+1.822,.148,.207,white);
    quad(face(f,a+.052,d-.052,entry+1.034,entry+1.072,.067),white);
  }
  rib(b,f,f.L-.059,f.L+.059,entry+.019,entry+2.718,-.042,.098,frame);
  rib(b,f,0,f.L,entry+2.677,entry+2.903,-.031,.142,steel);
  lit(face(f,.017,f.L-.017,entry+2.801,entry+2.842,.153),'warm');
  glazing(f,entry+2.915,under-.012,4,1);
}

// The public entrance moved to the BEXCO side in 2026. The two
// lateral approaches still sit back under the cross galleries.
const garden=-18.613,court=18.192,foyer=-39.675,rear=40.381;
solid(garden,court,foyer,rear,skirt,top-2.413,lintel);
distant(garden,court,foyer,rear,-1.568,top-2.413,'#698592');
for(const [a,d,k]of [[-13.834,-7.632,0],[-4.711,1.521,1]])gateway(north(a,d,foyer),k);
for(const [a,d,n]of [[garden,-13.834,3],[-7.632,-4.711,2],[1.521,5.119,2],[11.435,court,4]])
  glazing(north(a,d,foyer),entry+.082,under-.092,n,2);
const pierFace=north(5.119,11.435,foyer);
clad(pierFace,-.983,under,base,8.432);
rib(b,pierFace,.364,pierFace.L-.364,entry+1.742,entry+2.691,.016,.132,frame);
for(const y of [entry+1.746,entry+2.652])
  rib(b,pierFace,.366,pierFace.L-.366,y,y+.036,.118,.146,aluminium);
const sign=pierFace.at(pierFace.L/2,entry+1.89,.127);
skin.channelLetters(name,{x:sign[0],y:sign[1],z:sign[2],h:.66,weight:.063,
  hex:0xf0f1e9,dir:[-1,0],track:.123,depth:.066});

for(const [u,v,w,side,k]of [[garden,-2.151,4.126,west,2],[court,-4.421,1.966,east,3]]){
  gateway(side(v,w,u),k);
  for(const [a,d]of [[foyer,-30.525],[-30.525,-17.118],[-17.118,v],[w,17.651],[17.651,31.108],[31.108,rear]]){
    const f=side(a,d,u);
    const fill=u===court&&(a===foyer||d===rear||a===17.651);
    if(fill)clad(f,-1.674,under,base);
    else glazing(f,entry+.024,under-.117,ceil(f.L/1.946),2,d===rear?ribbon:lobby);
    rib(b,f,0,f.L,under-.151,under-.033,-.024,.145,beam,{ends:false});
  }
}
glazing(south(garden,3.675,rear),entry+.048,under-.117,11,2,ribbon);
glazing(south(14.191,court,rear),entry+.048,under-.121,2,2,ribbon);

function pier(u,v,h=under){
  const a=u-.378,d=u+.378;
  box(a,d,-2.511,h+.056,v-.387,v+.387,aluminium);
  box(a-.071,d+.071,entry-.199,entry+.172,v-.451,v+.451,shade);
  block(a-.086,d+.086,v-.467,v+.467,h);
}
for(const u of [-25.917,-17.138,-6.173,3.198,16.42,24.735])pier(u,-41.36);

// Vertical flutes catch the skylight. At night light pools along the
// lower edge of each band. Opaque rails separate the five strips.
const cap=top-2.421,nose=-48.238,frontL=-18.259,frontR=26.11;
const span=(cap-under)/5;
solid(frontL,frontR,nose,-41.818,under,cap,beam);
distant(frontL,frontR,nose,-41.818,under,cap,'#c0cdce');
const curtain=north(frontL,frontR,nose);
const left=west(nose,-41.818,frontL),right=east(nose,-41.818,frontR);
for(const f of [curtain,left,right]){
  // Mitre the two front corners. Each rail reaches further around the
  // bend than the light behind it. The side panels end at the gallery.
  const start=d=>f===left?0:-d,end=d=>f===right?f.L:f.L+d;
  function rail(y,h,d){
    const a=start(d),b=end(d);
    quad(face(f,a,b,y,h,d),white);
    quad([f.at(b,h,d),f.at(a,h,d),f.at(0,h),f.at(f.L,h)],aluminium);
    quad([f.at(a,y,d),f.at(b,y,d),f.at(f.L,y),f.at(0,y)],lintel);
    if(y<under)quad(face(f,0,f.L,y,under,0).reverse(),lintel);
    if(h>cap)quad(face(f,0,f.L,cap,h,0).reverse(),white);
  }
  const n=f===curtain?7:1;
  const offset=.037,a=start(offset),bay=(end(offset)-a)/n;
  for(let j=0;j<5;j++){
    const lo=under+j*span,hi=lo+span;
    for(let i=0;i<n;i++)
      screen(face(f,a+bay*i,a+bay*(i+1),lo+.087,hi-.056,offset));
    rail(lo-.061,lo+.083,.196);
    if(j===4)rail(hi-.062,hi+.052,.164);
  }
}
for(let i=0;i<19;i++){
  const u=frontL+.631+2.407*i;
  quad(plane(u,u+.074,nose+.026,-41.309,under-.021).reverse(),lintel);
  if(i%2===0)for(const v of [-46.781,-43.26])
    lit(plane(u+.195,u+.386,v-.317,v+.317,under-.046).reverse(),'warm');
}


// Four parallel galleries are raised above the two long glazed
// returns. Each roof falls towards a central gutter. Seen from the
// sculpture garden their ends make four separate V shapes.
const wings=[
  [-28.372,26.481,-41.829,-28.658],
  [-27.541,26.647,-17.179,-5.241],
  [-27.011,25.816,6.717,17.893],
  [-25.334,25.729,31.483,41.459]
];
const valley=top-2.296;
function roof(a,d,v,w){
  const centre=(v+w)/2;
  for(const [p,q,h,k]of [[v,centre,top,valley],[centre,w,valley,top]]){
    const n=ceil((d-a)/9.466);
    for(let i=0;i<n;i++){
      const x=a+(d-a)*i/n,X=a+(d-a)*(i+1)/n;
      tiles([[x,k,q],[X,k,q],[X,h,p],[x,h,p]]);
    }
    for(const [u,sign]of [[a,-1],[d,1]]){
      const peak=h===top?p:q;
      const left=[u,valley,p],right=[u,valley,q],high=[u,top,peak];
      b.pushTri(0,sign>0?left:right,high,sign>0?right:left,aluminium);
      rod([u,h-.082,p],[u,k-.082,q],.067,white);
    }
  }
  for(const f of [north(a,d,v),south(a,d,w)]){
    quad(face(f,0,f.L,valley-.017,top,0),aluminium);
    const n=round(f.L/2.592);
    for(let j=0;j<n;j++){
      const u=f.L*j/n,t=f.L*(j+1)/n;
      const mid=(u+t)/2;
      louvres(face(f,u+.198,mid,valley+.319,top-.494,.042));
      louvres(face(f,mid,t-.197,valley+.319,top-.494,.042));
      rib(b,f,u+.139,u+.237,valley+.222,top-.415,.022,.121,white,{ends:false});
    }
    rib(b,f,-.026,f.L+.026,top-.212,top,-.133,.183,white);
  }
}
function piloti(a,d,v,w,index){
  const panel=rect(a,d,v,w);
  prism(b,panel,under,valley,aluminium,{bottom:true});
  block(a,d,v,w,top,under);
  distant(a,d,v,w,under,top,'#c9ced0');
  roof(a,d,v,w);
  for(const f of [west(v,w,a),east(v,w,d)]){
    clad(f,under+.063,valley-.026,silver,13.386);
    for(const t of [.061,f.L/2,f.L-.061]){
      rib(b,f,t-.053,t+.053,under+.014,valley-.023,-.043,.102,aluminium);
    }
    rib(b,f,0,f.L,under-.039,under+.129,-.032,.184,white);
  }
  for(const f of [north(a,d,v),south(a,d,w)]){
    clad(f,under+.033,valley-.026,silver);
    rib(b,f,0,f.L,under,under+.213,-.042,.129,white);
  }
  for(const s of [a+.718,d-.718]){
    for(const t of [v+.815,w-.815]){
      if(index||t>v+2)pier(s,t);
    }
    for(let i=1;i<=4;i++){
      const t=v+(w-v)*i/5,u=s+(s<0?1.842:-1.842);
      lit(plane(u-.186,u+.186,t-.184,t+.184,under-.048).reverse(),'warm');
    }
  }
}
wings.forEach((args,i)=>piloti(...args,i));

// The poster cases are fixed to the exposed end of the first hall,
// just to the right of the translucent screen as seen from the road.
function exhibitionCase(a,d,y,h,art){
  const f=north(a,d,wings[0][2]);
  rib(b,f,0,f.L,y,h,-.023,.175,frame);
  art(face(f,.098,f.L-.098,y+.098,h-.098,.179));
}
exhibitionCase(-27.584,-19.018,16.258,19.723,harbour);
exhibitionCase(-27.584,-19.018,12.817,16.153,hillside);
exhibitionCase(-27.584,-23.354,9.037,12.715,tide);
exhibitionCase(-23.248,-19.018,9.037,12.715,sail);

// A pair of terraces looks over the garden. Between each raised hall
// a glazed strip behind a shadow line reads continuously from below.
for(let i=1;i<wings.length;i++){
  const a=wings[i-1][3],d=wings[i][2];
  for(const [u,side,sign]of [[garden,west,-1],[court,east,1]]){
    const f=side(a,d,u);
    glazing(f,under+.058,entry+10.711,6,3,ribbon);
    // The uprights stand 128 mm proud of the core. Stop a rising camera
    // at the glass framing without moving the walkable door threshold.
    const edge=u+sign*.164;
    viewWalls.push([min(u,edge),max(u,edge),a-.052,d+.052,under,entry+10.724]);
    clad(f,entry+10.783,top-2.437,silver);
    for(const offset of [.193,.707]){
      const t=offset*f.L;
      rib(b,f,t,t+1.237,entry+14.036,entry+17.764,-.022,.117,frame);
      ribbon(face(f,t+.083,t+1.154,entry+14.112,entry+17.641,.138));
      for(let j=1;j<6;j++){
        const y=entry+14.058+.602*j;
        quad(face(f,t+.058,t+1.168,y,y+.064,.144),aluminium);
      }
    }
    const lip=u+sign*3.453,Y=entry+10.48,lo=min(u,lip),hi=max(u,lip);
    const e=side(a,d,lip);
    solid(lo-.029,hi+.029,a-.052,d+.045,Y,Y+1.361,aluminium);
    clad(e,Y+.021,Y+1.344,silver,11.64,.078);
    const c=lip-sign*.627;
    box(c-.373,c+.373,Y+1.343,Y+1.692,a+.083,d-.097,grey);
    for(let j=0;j<8;j++){
      const v=a+(d-a)*(j+.5)/8;
      addBlob(b,{x:c,y:Y+1.812,z:v,rx:.456,ry:.301,rz:.927,
        hex:j%2?0x5c7439:0x4b6932,jit:.121,sub:0,seed:i*12+j});
    }
  }
  const roofY=top-2.413;
  const sky=rect(-14.166,13.596,a+1.116,d-1.071);
  prism(b,sky,roofY-.037,roofY+.674,shade,{roofHex:glass});
  for(let j=0;j<13;j++){
    const x=-14.12+j*2.301;
    box(x-.071,x+.071,roofY+.641,roofY+.804,a+1.094,d-1.046,white);
  }
  for(let j=0;j<4;j++){
    const v=a+1.138+(d-a-2.265)*j/3;
    box(-14.151,13.588,roofY+.676,roofY+.737,v-.051,v+.051,aluminium);
  }
}

// A covered entrance leads to the garden and one to the old forecourt.
// The projecting service stair at the other end has a rounded corner.
const tail=[...Array.from({length:9},(_,i)=>[
  9.108+5.217*cos(PI*i/8),47.934+5.217*sin(PI*i/8)]),[3.891,rear-.218],[14.325,rear-.218]];
prism(b,tail,skirt,entry+14.432,aluminium,{roofHex:shade});
wall(tail,entry+14.432);
distant(3.891,14.325,39.949,51.934,-1.429,entry+14.432,'#b0bbc1');
for(let i=0;i<8;i++){
  const panel=wallFrame(tail[i],tail[i+1]);
  clad(panel,-2.47,entry+14.373,silver);
  for(const [a,d]of [[entry+.624,entry+2.717],[entry+9.274,entry+10.227]]){
    glazing(panel,a,d,1,1,ribbon,.081);
  }
}
for(const side of [east(rear,47.934,14.325),west(rear,47.934,3.891)])
  clad(side,-2.471,entry+14.373,silver);
const last=south(-25.334,25.729,wings[3][3]);
for(const [u,t]of [[.638,9.788],[22.624,45.236]]){
  const section={L:t-u,at:(s,y,d)=>last.at(s+u,y,d)};
  glazing(section,entry+6.241,entry+12.227,ceil(section.L/1.885),3,lobby,.112);
  rib(b,section,0,section.L,entry+6.064,entry+6.219,-.021,.584,aluminium);
  rib(b,section,0,section.L,entry+12.24,entry+12.457,-.021,.673,white);
}


// A stone forecourt continues around the four corners. Split the
// paving at each break in slope to give walking and rendering the
// same two triangles all the way to the park.
const u=[-47.371,-32.837,-21.418,18.814,31.428,43.631];
const v=[-68.646,-59.719,-50.603,-29.512,-8.259,8.922,29.172,43.865,54.143,64.137];
function level(a,d){
  const front=min(0,d-v[2])*.137+min(0,d-v[1])*.347;
  return entry+min(front,(a-u[1])*.365,(u[4]-a)*.313,(v[8]-d)*.472);
}
// Only break up the pavement at the three public entrances. Lay the
// contrasting stone courses and their joints on the same plane the
// walker uses, with no painted overlay competing for depth.
function pavingCourse(x0,x1,z0,z1,bands,across){
  const [a,d,v,w]=across?[z0,z1,x0,x1]:[x0,x1,z0,z1];
  const lay=(u,x,s,t,c)=>quad(across?plane(s,t,u,x,entry):plane(u,x,s,t,entry),c);
  const lines=bands.filter(u=>a+.227<u&&u<d-.227);
  let u=a;
  for(const limit of [...lines,d]){
    const x=limit===d?d:limit-.152;
    const n=max(1,round((x-u)/1.386)),m=round((w-v)/1.084);
    for(let i=0;i<n;i++){
      const p=u+(x-u)*i/n,q=u+(x-u)*(i+1)/n;
      for(let j=0;j<m;j++){
        const s=v+(w-v)*j/m,t=v+(w-v)*(j+1)/m;
        const seed=(17*i+11*j+3*i*j)%7;
        const stone=[0xb0b3b2,0xbdbfbd,0xc0c2bd,0xb8bab7,0xb5b8b7,0xc3c3be,0xb4b7b6][seed];
        lay(p,q,s,t,stone);
      }
    }
    if(limit!==d){
      lay(x,limit-.042,v,w,shade);
      lay(limit-.042,limit+.041,v,w,plaster);
      lay(limit+.041,limit+.152,v,w,shade);
    }
    u=limit+.152;
  }
}
for(let i=1;i<u.length;i++)for(let j=1;j<v.length;j++){
  const a=u[i-1],d=u[i],s=v[j-1],t=v[j];
  const path=j===5||j===6||i===3;
  const color=i===1&&!path?0x889568:i===5&&!path?0x8e976a:
    (i+j)%2?paving:0xc0c1bc;
  if((j===3||j===5)&&i>1&&i<5){
    if([level(a,s),level(d,s),level(d,t),level(a,t)].some(y=>y!==entry))
      throw Error('Entrance paving is not level');
    levelPlan(rect(a,d,s,t),entry);
    if(j===3){
      pavingCourse(a,d,s,foyer-.108,[-14.706,-7.161,-5.187,2.377],false);
      quad(plane(a,d,foyer-.108,t,entry),color);
    }else{
      if(i<=3)pavingCourse(a,min(d,garden-.126),s,t,[-2.446,4.483],true);
      if(i===3){
        quad(plane(garden-.126,court+.127,s,t,entry),color);
        pavingCourse(court+.127,d,s,t,[-4.781,2.283],true);
      }
      if(i===4)pavingCourse(a,d,s,t,[-4.781,2.283],true);
    }
  }else grade(a,d,s,t,[level(a,s),level(d,s),level(d,t),level(a,t)],color);
}

// Low concrete edges hold the planted beds on the sloping forecourt.
// The central walk runs continuously from the road to the door leaves.
function tuft(u,y,v,r,h,s,c){
  addBlob(b,{x:u,y,z:v,rx:r,ry:h,rz:s,hex:c,sub:0,jit:.189,seed:floor(rand()*1e8)});
}
function tree(u,v,y,size){
  const p=(a,h,d)=>[u+a*size,y+h*size,v+d*size];
  const wood=0x684c38;
  rod(p(0,-.132,0),p(.074,4.483,-.051),.112*size,wood);
  for(let i=0;i<3;i++){
    const t=2.0944*i+.182,c=cos(t),s=sin(t);
    rod(p(c*.626,-.057,s*.626),p(c*.125,1.774,s*.125),.047*size,0xaa7b48);
    rod(p(.027,2.228,.015),p(c*1.072,4.117,s*1.072),.067*size,wood);
    tuft(...p(c*.915,3.793+i*.452,s*.915),1.195*size,1.229*size,1.217*size,
      [0x537044,0x73994d,0x628442][i]);
    tuft(...p(c*1.422,4.902+i*.302,s*1.422),.931*size,.926*size,.831*size,0x89a64e);
  }
  tuft(...p(.074,5.521,-.041),1.376*size,1.223*size,1.316*size,0x82a350);
  wall(ellipse(u,v,size*.685,size*.685,10),y+3.806*size);
}
function bed(a,d,v,w,y,trees){
  const soil=rect(a,d,v,w);
  prism(b,soil,-5.215,y,grey,{roofHex:plaster});
  flat(b,rect(a+.154,d-.154,v+.181,w-.181),y+.027,0x4f5b39);
  block(a,d,v,w,y+.422);
  for(const [u,t,h]of trees)tree(u,t,y,h);
  const n=ceil((d-a)/1.269),m=ceil((w-v)/1.487);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const u=a+(i+.5)*(d-a)/n,t=v+(j+.5)*(w-v)/m;
    const height=.263+.163*rand();
    tuft(u,y+height,t,.864,height+.178,.954,[0x365940,0x52703e,0x738e42][(i+2*j)%3]);
  }
}
bed(-27.26,-17.493,-57.221,-53.079,.587,[[-23.688,-55.416,1.347],[-19.191,-54.82,.884]]);
bed(5.771,20.937,-56.738,-52.854,.617,[[9.295,-54.376,.943],[17.618,-54.916,1.247]]);

for(const u of [-15.166,3.137]){
  const head=-52.611,tail=-58.826;
  for(let j=0;j<=5;j++){
    const s=head+(tail-head)*j/5,y=level(u,s);
    rod([u,y-.075,s],[u,y+.948,s],.041,steel);
    lathe(b,u,s,[[.112,y-.064],[.112,y+.068],[.047,y+.105]],aluminium,{sides:8});
  }
  for(const h of [.506,.941])
    rod([u,h+level(u,tail),tail],[u,h+level(u,head),head],.05,steel);
  block(u-.127,u+.127,tail-.066,head+.066,level(u,head)+1.014);
}

// Two strips of trees frame the side doors. Keep lamps on the retaining
// walls, with a low seat on the pavement side, away from the crosswalk.
function beacon(u,v,y){
  const a=u-.127,d=u+.127,p=v-.118,q=v+.118;
  box(a,d,y-.075,y+.683,p,q,steel);
  box(a-.024,d+.024,y+.825,y+.872,p-.026,q+.026,beam);
  for(const f of [north(a,d,p),south(a,d,q),east(p,q,d),west(p,q,a)])
    lit(face(f,-.012,f.L+.012,y+.678,y+.833,.012),'warm');
}
for(const [a,d,y,rows]of [
  [-34.734,-32.894,entry+.281,[[-29.521,1.224],[-10.612,.914],[10.413,1.467],[32.347,1.197]]],
  [31.612,33.531,entry+.347,[[-23.668,1.382],[-10.295,1.13],[11.426,1.259],[34.243,.864]]]
]){
  const s=a>0?1:-1;
  for(const [v,h]of rows){
    bed(a,d,v-2.674,v+2.674,y,[[(a+d)/2,v+.326,h]]);
    const x=(s>0?a:d)+s*.174;
    beacon(x,v-2.476,y);
    if(abs(v)>16)continue;
    const seat=(s>0?a:d)-s*.326;
    const base=entry+.316;
    box(seat-.271,seat+.271,entry-.177,base,v-1.783,v+1.783,grey);
    for(let i=0;i<4;i++){
      const t=seat-.293+.151*i;
      box(t,t+.139,base-.018,base+.102,v-1.811,v+1.811,i%2?0x966642:0x9f7654);
    }
    block(seat-.312,seat+.312,v-1.821,v+1.821,base+.108);
  }
}
for(const u of [-26.947,-17.791])beacon(u,-53.336,.587);
for(const u of [6.077,20.619])beacon(u,-53.135,.617);

await writeOffice({id,name,title:'Busan Museum of Art',gu:'부산 해운대구',
  x,z,ry,top,deck:entry,dem:5.6,groundOffset:[-3,0,0],plan,coll,plat,viewColl,viewWalls,
  far,walls:far.map(()=>0),radius:92,treeRadius:21.303,treeOffset:[0,0],
  excludeYards:true,preserveYardRows:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'APEC-ro screen, four roof valleys, piloti and gallery terraces generated by scripts/gen-busan-museum-of-art.mjs. OpenStreetMap contributors (ODbL), way 458811965. Estimated dimensions, post-renovation facades, entrances, lighting and grade. See audit/regional-landmarks/busan-museum-of-art.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-12.99,-45.46,22.786,'주 출입구'],[12.968,-44.117,22.186,'정면'],
  [-17.563,-23.498,21.018,'서쪽 기둥'],[13.826,-24.602,21.646,'동쪽 기둥'],
  [-23.51,-1.284,21.591,'조각공원'],[22.417,1.038,21.773,'마당'],
  [-14.716,17.927,21.683,'정원 복도'],[13.541,22.301,21.964,'전시실'],
  [-14.508,37.989,21.472,'서측'],[13.977,39.797,21.068,'계단실'],
  [1.059,48.588,20.414,'후면'],[-2.381,-54.455,20.071,'진입로']
]);
