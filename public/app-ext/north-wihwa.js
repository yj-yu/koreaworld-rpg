// Wihwa Island, Sinuiju. The cross lanes and change in roof type
// follow the 51TXE composites. Individual sheds, entries, widths and
// plants are reconstructions. See the sources in NORTH_PHOTOS.md.
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {skinned,reach} from './north-pedestrian.js';
import {paving,sheet,islander} from './north-sinuiju-kit.js';

const {abs,cos,sin,PI,min,max,floor}=Math;
const degree=PI/180,sides=[-1,1],height=256,white=0xffffff;
const pale=0xf2ead5,chalk=0xfcf7ea,metal=0x9aa2a1,steel=0x788487;
const cable=0x555e5b,brick=0x926351,ash=0x9a8a78,slate=0x51545b;
const grey=0x94928d,teal=0x288679;
const blank=[506,251,0,0];
const film=[3,3,248,35],insulation=[258,3,158,35],render=[423,3,86,35];
const glazing=[3,45,238,72],mullions=[248,45,261,72];
const dirt=[3,124,131,48],slabs=[141,124,86,48],door=[234,124,79,48];
const track=[320,124,140,48],metalwork=[467,124,42,48];
const cucumber=[3,179,147,74],trees=[157,179,134,74];
const lettuce=[298,179,114,74],crate=[419,179,82,74];

function* materials(T){
  const {area,finish}=sheet(T,height,4711);
  // Cool light between the seams of the plastic film. Crisp outer
  // bows and diagonal ties remain visible when the next roof recedes.
  yield* area(film,(x,y,n)=>{
    const part=x%31,u=x%8,v=cos(.546*x)+2.7*n;
    const t=214+13*cos((y+part*.17)*.213)+5.2*cos(.21*x-.59*y)+v;
    if(!part||part===1||part===30)return [137+12*n,-27,-11,1];
    if(u===0||abs((y-part))<.85&&part>3)return [178+4*v,-19,0,3];
    if(y===1||y===33)return [190,-18,-2,0];
    return [t,-21,1,6];
  });
  yield* area(insulation,(x,y,n)=>{
    const t=211+21*n+5*sin(.58*x+.11*y)-max(0,y-21)*4;
    const joint=y%5===0||(x+(floor(y/5)%2)*7)%14===0;
    return [joint?t-42:t,4,0,-5];
  });
  yield* area(render,(x,y,n)=>[215+16*n+5*cos(.39*x)-max(0,y-25)*6-18*Number(x%26===1),4,1,-2]);
  // Alternating strips of sky, shade, and ranks of foliage behind
  // the glass. Mullions and sprigs use the same alpha-tested sheet.
  yield* area(glazing,(x,y,n)=>{
    const f=x%17,sh=(x+2*y)%71;
    if(f<2||y%18===1||!y||y===71)return [f?187:131,-5,1,4];
    if(sh<=2||sh>=69)return [182,-16,7,3];
    const v=sin(x*.341)+.324*cos(y*.66)+n;
    if(y>49+v*5.68)return [113+18*v+12*n,-18,3,-27];
    const k=191-1.064*y+15*n+7*cos(x*.344)+9*sin((x+y)*.146);
    return [k,-44,1,8];
  });
  yield* area(mullions,(x,y,n)=>{
    const f=x%13,b=y%24;
    const bar=!f||f===12||b<2||x>=258||y===71;
    return [f===0||b===0?157:225+12*n,0,3,1,bar?255:0];
  });
  yield* area(dirt,(x,y,n)=>[183+23*n+8*sin(x*.57-.77*y)+4*cos(.51*x+.1*y),8,0,-11]);
  yield* area(slabs,(x,y,n)=>[x%21<1||y%23<1?144:211+18*n,2,2,-2]);
  yield* area(door,(x,y,n)=>{
    if(x<3||x>=76||y<3||y>=46||abs(x-39)<2)return [123,3,4,1];
    if(y>5&&y<22&&x%39>5&&x%39<34)return [112+14*n-y,-37,-7,4];
    return [195+12*n-31*Number(x%5===0||y===24),-25,8,4];
  });
  yield* area(track,(x,y,n)=>{
    const tyre=abs(abs(y-23)-10)<3;
    return [(tyre?172:193)+21*n+10*sin(.42*y+.04*x)+5*sin(y+.12*x),4,3,-3];
  });
  yield* area(metalwork,(x,y,n)=>[187+11*n+(x%5?21:-35),-3,1,4]);
  yield* leafPrints(area);
  return finish();
}

// One plant between each pair of threads. Alternate the two ranks
// of scalloped leaves on a curling stem and retain gaps for the sky.
function vine(x,y,n){
  const i=floor(x/24.5),k=x/24.5-i;
  const u=2*k-1,v=y*.102+.27*sin(i*2.745);
  const dx=u-.093*sin(v*1.24+i),t=v+(dx<0?.5:0),j=floor(t);
  const f=t-j-.41-abs(dx)*.414;
  const width=.946+.133*sin(1.635*j+5*i);
  const l=abs(dx)/width;
  const vein=abs(f+.13*l);
  const alive=v>.32+.082*i;
  const pitch=.063*sin(l*13.1);
  const blade=alive&&l<1&&abs(f)<.417*(1-l**3)+pitch;
  const stem=alive&&abs(dx)<.054;
  const light=171-1.23*y+23*cos(i*4+j*2.1)+18*n;
  const fruit=y>24&&y<46&&abs(dx+.311-.13*cos(y*.18))<.164;
  if(fruit)return [116-48*abs(dx+.13),-54,7,-45];
  if((dx+.31)**2+((y-46)*.083)**2<.023)return [181,72,27,-112];
  if(stem)return [164,-39,7,-66];
  const lit=light+(vein<.066?27:0)+28*l-29*f;
  return [lit,-46,10,-84,blade?255:0];
}

// The low plants are individual heads. Leave small breaks between
// their outer leaves so the brown of the bed still shows through.
function salad(x,y,n){
  const v=y/37,i=floor(v),u=x/28.5+i*.14;
  const a=(u-floor(u)-.5)*2,b=(v-i-.5)*2;
  const t=Math.atan2(a,b)+.715*floor(u)+1.713*i;
  const r=Math.hypot(a,b),wave=cos(9*t-r*4)+.72*sin(t*13+1);
  const lit=164+31*wave+19*n+20*(1-r)+24*cos(22*r+sin(7*t));
  return [lit,-27,23,-69,r<.883+.098*wave?255:0];
}

function* leafPrints(area){
  yield* area(cucumber,vine);
  yield* area(lettuce,salad);
  yield* area(trees,(x,y,n)=>{
    const v=x/trees[2],u=y/trees[3];
    const c=sin(.378*x-.471*y)+sin(.516*x+.211*y)+cos(.86*x+.593*y)+n*.89;
    const form=(2*v-1)**2+(.905-u*1.51)**2;
    const opaque=form<.771+c*.092&&u>.085&&u<.94&&c> -2.11;
    return [148-55*u+21*c+14*n,-39,4,-55,opaque?255:0];
  });
  yield* area(crate,(x,y,n)=>{
    const seam=x%16<2||y%21<2||y<7||x<4||x>77||y>67;
    const handle=x>27&&x<55&&y>=8&&y<19;
    const slot=!seam&&x%6>=2&&y%5>1;
    return [seam?217+21*n:154,-14,-7,1,handle||slot?0:255];
  });
}

// The solar houses have an insulated back wall on the north side.
// A short flat crest leads into a long south-facing quarter arch.
// Keep the eaves horizontal within one house, and step the next
// foundation to meet the ground across the slope.
const span=12.94,pitch=21.84;
const section=[
  [0,5.564],[1.613,5.564],[4.223,5.265],[6.681,4.625],
  [8.775,3.817],[10.836,2.714],[12.362,1.449],[span,.535]
];
function roofRow(k,u,v,end,y,tint){
  const {face}=k;
  const front=v+span;
  const bands=end-u>150?3:2;
  const base=y-1.388;
  for(let i=0;i<bands;i++){
    const x=u+(end-u)*i/bands,b=u+(end-u)*(i+1)/bands;
    for(let j=1;j<section.length;j++){
      const [l,h]=section[j-1],[r,t]=section[j];
      face([x,y+t,v+r],[b,y+t,v+r],[b,y+h,v+l],[x,y+h,v+l],
        j===1?grey:tint,j===1?metalwork:film,j>5?.88:.96);
    }
    face([b,base,v],[x,base,v],[x,y+5.564,v],[b,y+5.564,v],brick,insulation,.69);
    face([x,base,front],[b,base,front],[b,y+.535,front],[x,y+.535,front],ash,render);
  }
  for(const s of sides){
    const a=s===1?end:u;
    for(let j=1;j<section.length;j++){
      const [l,h]=section[j-1],[r,t]=section[j];
      const q=[a,base,v+l],p=[a,base,v+r],m=[a,y+h,v+l],n=[a,y+t,v+r];
      if(s>0)face(p,q,m,n,pale,render,.837);
      else face(q,p,n,m,pale,render,.837);
    }
  }
}

function* tunnels(k,ground,solid,roofs){
  const houses=[];
  for(const side of sides){
    for(let row=0;row<14;row++){
      const mid=side*(24.5+pitch*row),v=mid-.5*span;
      for(const [i,[a,b]]of [[-369.788,-162.7],[-151.428,-34.604]].entries()){
        const p=(a+b)*.5;
        const y=.25*(ground(a,v)+ground(b,v)+ground(a,v+span)+ground(b,v+span));
        const tint=(row+i)%4===0?0xe9f7fa:row%3===1?0xf6fbf3:white;
        roofRow(k,a,v,b,y,tint);
        solid(a,b,v,v+span,y+5.61);
        const data={a,b,v,y,row};
        roofs.push(data);
        if(i===1)houses.push(data);
      }
      yield;
    }
  }
  for(const house of houses){
    yield* headhouse(k,house,ground,solid);
  }
}

function* headhouse(k,house,ground,solid){
  const {b,v,row}=house;
  const {box,front,place}=k;
  // Low block end with a metal door and projecting concrete cap.
  const z=v+3.461,base=ground(b+1.201,z);
  house.cap=base+3.4335;
  solid(b,b+2.362,z-1.993,z+1.993,base+3.531);
  place(b,base,z,-90);
  box(0,1.124,1.123,3.944,4.476,2.32,0xdedbd0,render);
  box(0,3.322,1.157,4.264,.223,2.588,pale,slabs);
  front(0,1.198,2.298,1.825,2.455,slate);
  front(0,1.215,2.313,1.689,2.421,white,door);
  if(row<4){
    box(0,2.72,2.544,2.817,.134,.851,metal);
    box(0,.081,2.657,2.217,.21,.721,ash,slabs);
    for(const s of sides)box(.122*s,1.101,2.355,.045,.36,.099,slate);
    box(3.143,3.003,.128,1.031,.65,.311,metal);
    for(let j=0;j<4;j++)front(3.143,2.78+j*.135,.302,.932,.073,cable);
  }
  place(0,0,0,0);
  if(row%3===0)yield;
}

// The paired blocks east of the main track have continuous roofs.
// Leave the near end of the first three spans open for cultivation.
const sill=36.944,end=228.987,greenStart=34.7,bay=11.684,count=23;
const depth=26.73,opening=greenStart+1.5*bay;
const gutter=3.372;
const arch=[[0,0],[.201,1.294],[.394,1.967],[.5,2.058],
  [.606,1.967],[.799,1.294],[1,0]];
function panel(k,x,a,b,t,h,art,tint=white){
  k.face([x,t,a],[x,t,b],[x,h,b],[x,h,a],tint,art,.766);
}
function* ranges(k,ground,solid){
  const {box,face}=k;
  for(const s of sides){
    const inside=greenStart*s,out=(greenStart+count*bay)*s;
    const low=min(inside,out),high=max(inside,out);
    const eave=gutter+(s>0?.631:.528),base=-.955;
    if(s>0){
      solid(sill+depth,end,low,high,eave+2.058);
      solid(sill,sill+depth,low+3*bay,high,eave+2.058);
    }else solid(sill,end,low,high,eave+2.058);
    for(let i=0;i<count;i++){
      const a=greenStart*s+bay*(s===1?i:-1-i);
      const b=a+bay;
      const open=s>0&&i<3;
      for(let j=1;j<arch.length;j++){
        const l=a+arch[j-1][0]*bay,r=a+arch[j][0]*bay;
        const y=eave+arch[j-1][1],z=eave+arch[j][1];
        const finish=(u,v,art,tone)=>face([u,z,r],[v,z,r],[v,y,l],[u,y,l],tone,art);
        const start=open?sill+depth:sill,mid=(start+end)*.5;
        if(open)finish(sill,start,film,0xe3f1fb);
        finish(start,mid,film,0xe9f3ff);
        finish(mid,end,film,0xf5faff);
        for(const u of [sill,end]){
          const l0=[u,eave-.05,l],r0=[u,eave-.05,r];
          face(l0,r0,[u,z,r],[u,y,l],0xd3e4e7,glazing);
        }
      }
      panel(k,end,a,b,base,eave,glazing);
      if(!open)panel(k,sill,a,b,base,eave,glazing);
      else{
        panel(k,sill+depth,a,b,base,eave,glazing);
        box(sill+depth,eave-.37,(a+b)*.5,.281,.69,bay,pale,slabs);
      }
      if(i%2===1)yield;
    }
    for(const side of [inside,out]){
      const offset=side===inside&&s===1?sill+depth:sill;
      for(let i=0;i<9;i++){
        const u=offset+(end-offset)*i/9,v=offset+(end-offset)*(i+1)/9;
        face([u,base,side],[v,base,side],[v,eave,side],[u,eave,side],white,glazing,.801);
      }
      box((offset+end)*.5,eave,side,end-offset,.187,.163,metal);
      box((offset+end)*.5,.048,side,end-offset,1.996,.217,grey,render);
    }
    box(sill,eave,(low+high)*.5,.22,.18,high-low,pale);
    yield;
  }
}

// Only the front three spans are entered. The brick wall on the aisle
// side is interrupted at the main doorway. Each sill has its own post.
function* marketGarden(k,ground,solid){
  const {box,face}=k;
  const top=gutter+.631,h=greenStart+3*bay;
  for(let i=0;i<=4;i++){
    const x=sill+i*depth/4;
    for(let j=0;j<=3;j++){
      const v=greenStart+j*bay;
      box(x,(top-.95)/2,v,.15,top+.95,.158,metal);
      box(x,.158,v,.29,1.638,.292,grey,render);
      if(j&&j<3&&i&&i<4)solid(x-.141,x+.141,v-.141,v+.141,top);
      if(j===3)break;
      for(let n=1;n<arch.length;n++){
        const [a,l]=arch[n-1],[b,y]=arch[n];
        rod(k,[x,top+l,v+bay*a],[x,top+y,v+bay*b],.059,pale);
      }
      rod(k,[x,top,v],[x,top,v+bay],.097,metal);
      // A shallow open web under the collar.
      for(let m=0;m<8;m++){
        const a=v+m*bay/8,b=a+bay/8;
        const l=top-.491*(m%2),h=top-.491*((m+1)%2);
        face([x,l,a],[x,h,b],[x,h+.063,b],[x,l+.063,a],metal);
      }
      rod(k,[x,top-.491,v],[x,top-.491,v+bay],.044,metal);
      // A pair of braces connects each collar to the purlins.
      for(const s of sides){
        rod(k,[x,top-.013,v+bay*.5],[x,top+1.283,v+bay*(.5+s*.299)],.034,metal);
      }
    }
    yield;
  }
  // Open central pair of sliding doors. Pulls and thin wheeled leaves
  // sit forward of the fixed wall and clear the centre of the walk.
  for(const s of sides){
    const a=opening+s*2.006,b=opening+s*bay*.5;
    const edge=s===-1?greenStart:h;
    solid(sill-.221,sill+.132,min(a,edge),max(a,edge),top);
    panel(k,sill,min(a,b),max(a,b),-.597,top,mullions,pale);
    panel(k,sill,min(b,edge),max(b,edge),-.782,top,mullions,white);
    box(sill,.158,(a+edge)*.5,.164,1.323,abs(a-edge),grey,render);
    box(sill-.015,top*.5,a,.14,top,.143,pale);
    const u=sill-.186,v=a+s*2.131;
    box(u,1.501,(a+v)*.5,.107,2.956,.111,metal);
    panel(k,u,min(a,v),max(a,v),.039,3.056,mullions,0xe7e9df);
    for(const m of [a,v])box(u,1.515,m,.124,3.118,.122,teal);
    for(const y of [.115,.975,3.053])box(u,y,(a+v)*.5,.124,.104,2.177,teal);
    box(u,.319,(a+v)*.5,.105,.476,2.136,teal,metalwork);
    box(u-.121,1.274,a+s*.114,.137,.431,.068,cable);
    yield;
  }
  const doorWidth=2*bay;
  panel(k,sill,opening-2.006,opening+2.006,3.082,top,mullions,pale);
  box(sill-.228,3.159,opening,.352,.185,doorWidth,steel);
  for(const z of [greenStart,h]){
    const length=sill+depth;
    solid(sill,length,z-.126,z+.126,top);
    for(let i=0;i<4;i++){
      const a=sill+i*depth/4,b=a+depth/4;
      face([a,-.554,z],[b,-.554,z],[b,top,z],[a,top,z],white,z===h?glazing:mullions);
    }
    box(sill+depth/2,.18,z,depth,1.462,.184,grey,render);
  }
  yield;
  yield* rows(k,ground,solid);
  yield* harvest(k,ground,solid);
}

// Stack of blue ventilated boxes outside the sliding doors. Keep a
// recess under each lip. The front boxes still hold the harvest.
function punnet(k,u,y,v,filled){
  const {box,face}=k;
  const navy=0x244675,blue=0x235ec0,rim=0x377bcb;
  box(u,y+.026,v,.713,.052,.479,navy);
  for(const s of sides){
    const a=u-.37*s,b=u+.37*s,z=v+.25*s,t=y+.275;
    face([a,y,z],[b,y,z],[b,t,z],[a,t,z],blue,crate);
    face([b,y,z],[b,y,v-.25*s],[b,t,v-.25*s],[b,t,z],blue,crate);
    // Fold the top of each wall over. The handle and slots below
    // are holes in the side print, open to the inside of the box.
    const e=t+.052;
    face([a,t,z],[b,t,z],[b,e,z],[a,e,z],rim);
    face([a,e,z],[b,e,z],[b,e,z-.02*s],[a,e,z-.02*s],rim);
    const c=v-.25*s;
    face([b,t,z],[b,t,c],[b,e,c],[b,e,z],rim);
    face([b,e,z],[b,e,c],[b-.02*s,e,c],[b-.02*s,e,z],rim);
  }
  if(filled){
    box(u,y+.14,v,.682,.197,.46,0x244729);
    for(let j=0;j<11;j++){
      const x=u-.306+.061*j,z=v+.017*sin(j*44);
      const h=y+.253+.014*cos(j);
      const green=j%3?0x35682e:0x60953a;
      const mid=[x,h+.019,z];
      rod(k,[x-.013,h,z-.185],mid,.022,green);
      rod(k,mid,[x-.022,h,z+.192],.025,green);
      box(x-.022,h,z+.191,.038,.036,.027,0x638453);
    }
  }
}

function* harvest(k,ground,solid){
  const {box}=k;
  const x=stationX,v=opening+4.92,y=ground(x,v)+apron;
  const wood=0x98714c;
  for(let i=0;i<3;i++)box(x+(i-1)*.895,y+.089,v,.161,.178,1.241,wood);
  for(let j=0;j<7;j++)box(x,y+.184,v+(j-3)*.194,2.448,.044,.166,0xbc9266,dirt);
  for(let i=0;i<3;i++){
    for(let j=0;j<2;j++){
      const n=[[3,4],[2,1],[2,3]][i][j];
      for(let h=0;h<n;h++){
        const u=x+(i-1)*.788,z=v+(j-.5)*.562;
        punnet(k,u,y+.206+h*.327,z,h===n-1&&j===0);
      }
      yield;
    }
  }
  solid(x-1.224,x+1.224,v-.654,v+.654,y+1.59);
}

function number(k,x,y,z,n){
  const {place,box,front}=k;
  place(x,y,z,90);
  box(0,0,0,.522,.449,.034,0xf8c842);
  box(.036,-.019,.027,.462,.429,.026,0x146957);
  // The row numbers use the same short strokes at each station.
  for(const [i,v] of [2,n].entries()){
    const u=i*.194-.057;
    const code=[119,36,93,109][v];
    for(let j=0;j<7;j++){
      if(!(code&(1<<j)))continue;
      if(j%3===0)front(u,(1-j/3)*.146,.043,.134,.025,pale);
      else front(u+(j%3===1?-.059:.059),j<3?.074:-.074,.043,.024,.135,pale);
    }
  }
  place(0,0,0,0);
}

function cucumbers(k,a,b,v,s){
  const {face}=k;
  for(let j=0;j<6;j++){
    const u=a+j*(b-a)/6,t=u+(b-a)/6;
    for(let n=-1;n<=1;n++){
      const f=v+n*.734,z=f+.224*s,h=2.317+.111*cos(7.253*j+n);
      face([u,.212,f],[t,.212,f],[t,h,z],[u,h,z],white,cucumber,.75);
    }
    for(let n=0;n<3;n++){
      const f=u+(t-u)*n/3,h=2.123+.151*sin(j+3.75*n);
      face([f,.229,v-1.031],[f,.229,v+1.031],
        [f+.264,h,v+1.031],[f+.264,h,v-1.031],0xf2faca,cucumber,.79);
    }
  }
  rod(k,[sill,2.382,v],[sill+depth,2.382,v],.035,steel);
  for(let i=0;i<8;i++){
    const x=a+.114+i*(b-a-.226)/7;
    rod(k,[x,.231,v+.021],[x,2.385,v],.017,pale);
  }
}

function greens(k,a,b,v,s,i){
  const {face}=k;
  const tint=s<0&&i===2?0xd975b7:0xfdf9cd;
  for(let j=0;j<12;j++){
    const x=a+j*(b-a)/12,t=a+(j+1)*(b-a)/12;
    for(const n of sides){
      const z=v+.565*n,h=.504+.041*sin(.386*x+n);
      const color=n===1?white:tint;
      // Two overlapping ranks, each tilted up over the irrigation bed.
      face([x,.265,z-.522],[t,.265,z-.522],[t,h,z+.211],[x,h,z+.211],color,lettuce,.97);
      face([x,.265,z+.522],[t,.265,z+.522],[t,h,z-.211],[x,h,z-.211],color,lettuce,.92);
    }
  }
}

function* rows(k,ground,solid){
  const {box}=k;
  const a=sill+2.121,b=sill+depth-1.955;
  const width=b-a,x=(a+b)*.5;
  for(const s of sides){
    for(let i=0;i<4;i++){
      // Keep the first aisle clear at each of the six inner posts.
      const v=opening+s*(3.188+i*3.64),tall=i===1||i===3;
      const d=1.197,y=tall?2.341:.519;
      solid(a,b,v-d,v+d,y);
      box(x,.098,v,width,.281,2*d,ash,slabs);
      box(x,.251,v,width-.162,.055,2*d-.16,0x665038,dirt);
      if(tall)cucumbers(k,a,b,v,s);
      else greens(k,a,b,v,s,i);
      for(const r of sides)rod(k,[a+.06,.318,v+r*1.053],[b-.046,.318,v+r*1.053],.038,cable);
      const h=ground(a,v);
      box(a-.021,h+.384,v,.051,.817,.054,teal);
      box(a-.077,h+.808,v,.074,.284,.501,pale);
      if(s===1){
        const t=a+i*depth*.21;
        const ridge=gutter+.631+profile(arch,(v-greenStart)/bay%1);
        rod(k,[t,2.836,v],[t,ridge,v],.017,slate);
        number(k,t,2.685,v,i);
      }
      yield;
    }
  }
}

// Small supported saplings outside the crop beds. Only the crowns
// leave the draw range in winter, and the props remain year-round.
function* avenues(k,ground,solid,roots){
  for(const s of sides)for(let i=-9;i<=9;i++){
    if(!i||s>0&&i===3)continue;
    const u=s*11.242+sin(7.152*i)*.41,v=i*17.19+.781*cos(1.472*i);
    const f=ground(u,v),h=2.69+.436*sin(i*1.258-s);
    const a=[u,f+1.251,v],lean=.161*cos(i*3.456);
    rod(k,[u,f-.163,v],a,.083,0x76614d);
    rod(k,a,[u+lean,f+h+.694,v],.056,0x7a6653);
    if(abs(i)<6){
      for(let j=0;j<3;j++){
        const x=u+.738*cos(2*PI*j/3),z=v+.738*sin(2*PI*j/3);
        rod(k,[x,ground(x,z)-.053,z],a,.032,0x8c775b);
      }
      k.box(u,f+1.202,v,.228,.137,.224,cable);
    }
    solid(u-.123,u+.123,v-.123,v+.123,f+h+.693);
    roots.push([u+lean,f+h,v,.9+.136*sin(i*8),i%3===0?0xe5ea88:0xd8f49c]);
    if(i%5===2)yield;
  }
}

function crowns(k,roots){
  const first=k.count;
  for(const [u,y,v,r,t]of roots)for(let j=0;j<3;j++){
    const a=PI*j/3+u*.513,x=cos(a)*r*1.49,z=sin(a)*r*1.49;
    k.face([u-x,y-1.681*r,v-z],[u+x,y-1.681*r,v+z],
      [u+x+.053,y+1.87*r,v+z],[u-x+.053,y+1.87*r,v-z],t,trees,.681);
  }
  return first;
}

function* lanes(k,world,ground){
  const {strip,align}=paving(k,ground,world,height);
  yield* strip(-319,319,()=>-3.763,()=>3.763,0x827870,track,.039,19,true);
  yield* strip(-319,319,()=>-4.847,()=>-3.762,0xc1ab89,dirt,.047,31,true);
  yield* strip(-319,319,()=>3.762,()=>4.847,0xbfad89,dirt,.047,31,true);
  for(const [a,b]of [[-370,-4.846],[4.846,229]]){
    yield* strip(a,b,()=>-2.138,()=>2.138,0xb9a080,dirt,.037,20);
  }
  yield* strip(-314,314,()=>-24.337,()=>-20.971,0xe6d1ac,slabs,.049,15,true);
  for(const s of sides)for(let i=0;i<14;i++){
    const v=s*(24.5+pitch*i)-span*.5+3.461;
    yield* strip(-32.458,-24.317,()=>v-.974,()=>v+.974,0xe1ceb2,slabs,.038,4.8);
  }
  yield* strip(4.846,sill+depth,()=>opening-1.821,()=>opening+1.821,0xe2d5bf,slabs,.052,4.86);
  yield* strip(29.355,34.856,()=>opening+1.823,()=>opening+6.893,0xd3cbc1,slabs,apron,3);
  return align;
}

// The long blue work coat has a lighter yoke and a folded V collar.
// Hands support a single cucumber over the low box throughout the turn.
const stationX=32.05,stationZ=opening+3.876,apron=.047;
function* packer(T,k){
  const skin=0xc78262,hair=0x231e21,indigo=0x234eba;
  const cobalt=0x215ccf,sky=0x50b5fa,navy=0x153677;
  const {groups,joint,face,features}=islander(k,rings,skin,hair,0x213c72);
  joint('trunk',0,.839,0);
  rings(k,[[0,.646,.011,.221,.166],[0,.673,.016,.226,.167,navy],
    [0,.784,.018,.214,.154,indigo],[0,.908,0,.185,.143,indigo],
    [0,.956,-.003,.182,.138,indigo],[0,1.102,-.02,.196,.143,cobalt],
    [0,1.15,-.035,.219,.139,indigo],[0,1.223,-.039,.225,.14,sky],
    [0,1.277,-.038,.226,.11,sky],[0,1.317,-.043,.127,.087,cobalt],
    [0,1.348,-.05,.083,.068,indigo],[0,1.408,-.051,.063,.062,skin]],10);
  for(const s of sides){
    // Fold the band forward over the chest, with a dark inner lapel.
    const collar=[s*.077,1.337,-.124],fold=[s*.108,1.282,-.15];
    const hook=[s*.109,1.24,-.172],tip=[0,1.117,-.185];
    face([0,1.296,-.149],collar,fold,[0,1.226,-.183],indigo);
    face([0,1.226,-.183],fold,hook,tip,navy);
    face(collar,[s*.159,1.276,-.14],hook,[s*.093,1.26,-.176],cobalt);
    face([s*.169,1.223,-.15],[s*.136,1.206,-.171],tip,hook,indigo);
    face([s*.073,.76,-.131],[s*.153,.766,-.095],
      [s*.142,.875,-.106],[s*.063,.875,-.136],indigo);
    face([s*.063,.859,-.137],[s*.142,.859,-.108],
      [s*.142,.881,-.108],[s*.062,.881,-.137],cobalt);
  }
  const placket=[[.655,-.159],[.776,-.142],[.91,-.148],[1.098,-.169],[1.141,-.177]];
  for(let j=1;j<placket.length;j++){
    const [a,b]=placket[j-1],[c,d]=placket[j];
    face([-.012,a,b],[.016,a,b],[.016,c,d],[-.012,c,d],navy);
    k.box(0,(a+c)*.5,(b+d)*.5-.003,.011,.011,.006,pale);
  }
  yield;
  features();
  // Tucked hair at the nape and a cap with a separately arched peak.
  rings(k,[[0,1.361,.064,.05,.044],[0,1.397,.068,.066,.052,hair],
    [0,1.481,.047,.096,.064,hair],[0,1.526,.018,.089,.057,hair]],9);
  rings(k,[[0,1.494,-.043,.106,.125],[0,1.508,-.043,.115,.134,navy],
    [0,1.528,-.045,.115,.135,sky],[0,1.545,-.045,.121,.136,cobalt],
    [0,1.605,-.034,.098,.097,0x208ad6],[0,1.635,-.042,.051,.048,0x31abf6],
    [0,1.643,-.047,.014,.018,sky]],12);
  const brim=(i,f)=>{
    const u=(i-4)/4,r=1-u*u;
    return [u*(.104+f*.003),1.516+.013*r-.011*f*r,-.086-(.087+.069*f)*r-.01*f];
  };
  for(let i=0;i<8;i++){
    face(brim(i,0),brim(i+1,0),brim(i+1,1),brim(i,1),0x2095e5);
    face(brim(i,1),brim(i+1,1),brim(i+1,1.074),brim(i,1.074),sky);
  }
  yield;
  const upper=.318,lower=.325;
  for(let i=0;i<2;i++){
    const s=i?1:-1,x=.195*s,z=-.037,t=1.235,b=t-upper,y=b-lower;
    joint('upper'+i,x,t,z);
    rings(k,[[x,b-.036,z,.037,.043],[x,b-.002,z,.077,.075,indigo],
      [x,b+.07,z,.084,.083,indigo],[x,t-.124,z,.078,.081,cobalt],
      [x,t-.031,z,.092,.089,cobalt],[x,t+.022,z,.074,.068,indigo],
      [x,t+.066,z,.026,.041,cobalt]],8);
    joint('lower'+i,x,b,z);
    rings(k,[[x,y-.013,z,.039,.041],[x,y+.003,z,.05,.049,navy],
      [x,y+.055,z,.052,.048,indigo],[x,y+.078,z,.063,.061,cobalt],
      [x,y+.212,z,.074,.075,indigo],[x,b-.025,z,.082,.079,indigo],
      [x,b+.034,z,.044,.051,cobalt]],8);
    joint('hand'+i,x,y,z);
    rings(k,[[x,y-.024,z-.051,.026,.042],[x,y-.016,z-.042,.041,.065,skin],
      [x,y+.013,z-.047,.043,.072,skin],[x,y+.021,z-.029,.031,.046,skin]],8);
    for(let j=0;j<4;j++){
      const f=x+s*(j-1.5)*.018,r=z-.117+.003*abs(1-j);
      const y1=y+.016+.001*j;
      rod(k,[f,y-.005,z-.087],[f,y1,r],.0087,0xcb8b68);
      rod(k,[f,y1,r],[f,y+.056,r+.006],.0081,skin);
    }
    rings(k,[[x-s*.031,y,z-.044,.014,.025],[x-s*.032,y+.039,z-.066,.014,.025,skin],
      [x-s*.026,y+.056,z-.081,.009,.014,skin]],6);
    yield;
  }
  joint('vegetable',0,0,0);
  const stem=[-.186,.011,.016];
  rod(k,stem,[-.202,.014,.02],.007,0x8f9f42);
  const sections=[[-.186,.011,.016,.009],[-.151,.005,.007,.021],
    [-.101,.002,.002,.024],[0,-.003,-.009,.026],[.122,.004,.002,.026],
    [.163,.009,.004,.022],[.179,.011,.009,.009]];
  for(let i=0;i<8;i++){
    const point=([u,y,v,r],j)=>[u,y+r*cos(j*PI*.25),v+r*sin(j*PI*.25)];
    for(let j=1;j<sections.length;j++){
      const a=sections[j-1],b=sections[j];
      face(point(a,i),point(a,i+1),point(b,i+1),point(b,i),i%3?0x326128:0x628b3b);
    }
    for(const j of [0,sections.length-1]){
      const q=sections[j];
      k.face(q.slice(0,3),point(q,i),point(q,i+1),null,0x678046);
    }
  }
  return map=>{
    const rig=skinned(T,k,groups,map,'KP Wihwa packer',new T.Vector3(0,.83,-.18),1.151);
    const {joints:b,root}=rig,arm=reach(T),target=new T.Vector3();
    const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    const pivot=b.trunk.position,item=b.vegetable;
    const follow=(bone,x,y,z)=>bone.position.set(x,y,z).sub(pivot)
      .applyQuaternion(b.trunk.quaternion).add(pivot);
    function move(ms){
      const t=.001*ms,w=sin(1.251*t),check=.5-.5*cos(1.251*t);
      b.trunk.rotation.set(-.324+.204*check,.112*w,-.043*w,'YXZ');
      follow(b.head,0,1.358,-.045);
      b.head.rotation.set(-.482+.298*check,.201*w+.254*check,.024*w,'YXZ');
      // Raise and roll the vegetable. Both grips stay fixed to it,
      // then solve the elbows from the two moving shoulder points.
      item.position.set(.08*w,.962+.217*check,-.648+.234*check);
      item.rotation.set(.147*check*sin(t*2.502),.141*w,.06*w,'YZX');
      for(let i=0;i<2;i++){
        const s=i?1:-1,up=b['upper'+i],hand=b['hand'+i];
        follow(up,s*.195,1.235,-.037);
        target.set(.103*s,-.037,.094).applyQuaternion(item.quaternion).add(item.position);
        arm(up,b['lower'+i],target,upper,lower,.64*s,-1,.173);
        hand.position.copy(target);
        hand.quaternion.copy(item.quaternion);
      }
      root.updateMatrixWorld(true);
    }
    let last=-Infinity;
    move(0);
    return {mesh:rig.mesh,pose(now){
      if(still?.matches||now>=last&&now-last<68)return;
      move(now);last=now;
    }};
  };
}

function profile(points,u){
  for(let i=1;i<points.length;i++)if(u<=points[i][0]){
    const [a,h]=points[i-1],[b,f]=points[i];
    return h+(f-h)*(u-a)/(b-a);
  }
  return 0;
}

export function createScenery({T,scene,collider,terrain,sites:[origin]}){
  const {x,y,z,angle}=origin,c=cos(angle*degree),s=sin(angle*degree);
  const world=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const baseX=floor(x/1000),baseZ=floor(z/1000);
  const solids=[],roofs=[];
  let mesh,worker,bare,job,gone=false,leaves,day,reader;
  const stance=[];
  function solid(a,b,l,r,h){
    const [m,n]=world((a+b)/2,0);
    solids.push(footprint({x:m,y:y-1.69,z:n,angle},(b-a)/2,l,r,h+1.69));
  }
  const surface={x0:x-382,x1:x+244,z0:z-338,z1:z+338,
    floor(px,pz){
      if(!mesh)return;
      const a=px-x,b=pz-z,u=c*a+s*b,v=c*b-s*a;
      if(u>=sill&&u<=end){
        const d=abs(v)-greenStart;
        if(d>=0&&d<count*bay){
          // north.deck overrides terrain at the player's feet. Leave
          // the open growing room on the DEM, even under the canopy.
          if(v>0&&u<sill+depth&&d<3*bay)return;
          return y+gutter+(v>0?.631:.528)+profile(arch,d/bay%1);
        }
      }else if(u< -31&&u>=-369.788){
        for(const r of roofs){
          if(u<r.a)continue;
          const q=v-r.v;
          if(u>r.b){
            if(r.cap!=null&&u<=r.b+2.362&&abs(q-3.461)<=1.993)return y+r.cap;
            continue;
          }
          if(q>=0&&q<=span)return y+r.y+profile(section,q);
        }
      }
    }};
  function* build(ground){
    const kit=workshop(T,height,blank);
    yield* tunnels(kit,ground,solid,roofs);
    yield* ranges(kit,ground,solid);
    yield* marketGarden(kit,ground,solid);
    const align=yield* lanes(kit,world,ground);
    const roots=[];
    yield* avenues(kit,ground,solid,roots);
    const first=crowns(kit,roots);
    const dress=yield* packer(T,workshop(T,height,blank));
    const map=yield* materials(T);
    worker=dress(map);
    const actor=worker.mesh,mat=actor.material;
    mat.alphaHash=false;mat.alphaTest=.48;
    const [u,v]=world(stationX,stationZ),h=y+ground(stationX,stationZ)+apron;
    actor.position.set(u,h,v);
    actor.rotation.y=PI-angle*degree;
    actor.updateMatrix();actor.matrixAutoUpdate=false;actor.visible=false;
    stance.push(footprint({x:u,y:h-.087,z:v,angle},.364,-.259,.39,1.812));
    const geo=kit.finish();
    align(geo);
    leaves=geo.index.array.indexOf(first);
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Wihwa greenhouses';
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*degree;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);scene.add(actor);
    collider?.addExtra(solids);
  }
  const ready=Promise.all([0,1].map(async i=>{
    const tile=await terrain(baseX-i,baseZ);
    if(!gone)return plotHeight(baseX-i,baseZ,tile);
  })).then(plots=>{
    if(gone)return;
    job=build((u,v)=>{
      const [m,n]=world(u,v);
      return plots[baseX-floor(m/1000)](m,n)-y;
    });
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous preview */ }
  });
  function watch(read,hour,pos,now=performance.now()){
    if(!mesh)return;
    const when=Date.now(),today=floor((when+32400000)/86400000);
    if(read&&(reader!==read||day!==today)){
      reader=read;day=today;
      bare=read(when,40.131,5).k==='bare';
      const g=mesh.geometry;
      g.setDrawRange(0,bare?leaves:g.index.count);
    }
    const light=hour??globalThis.__game?.clockH?.()??12;
    const weather=globalThis.__game?.weather?.mode;
    const open=!bare&&light>=8&&light<17&&weather!=='rain'&&weather!=='snow'&&weather!=='storm';
    const actor=worker.mesh;
    const close=pos?(pos.x-actor.position.x)**2+(pos.z-actor.position.z)**2:Infinity;
    // The loading area is walkable out of hours. Keep it that way
    // until a player standing in the worker's place has moved on.
    if(open!==actor.visible){
      if(open&&close<1.04)return;
      if(open)collider?.addExtra(stance);
      else collider?.removeExtra(stance);
      actor.visible=open;
    }
    if(actor.visible&&close<42*42)worker.pose(now);
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(mesh){
      collider?.removeExtra(solids);
      if(worker.mesh.visible)collider?.removeExtra(stance);
      worker.mesh.skeleton.dispose();
      for(const item of [mesh,worker.mesh]){
        scene.remove(item);
        globalThis.__koopRest?.discard?.(item.geometry);
        item.geometry.dispose();
      }
      mesh.material.map.dispose();mesh.material.dispose();
    }
    mesh=worker=job=null;
  }};
}
