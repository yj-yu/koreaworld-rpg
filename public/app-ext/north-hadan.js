// Hadan, Wihwa Island. Two second-floor signs face the Amnok.
// The July 2025 riverbank view sets the arcade and balcony proportions.
// Approximate footprints, rear elevations and materials. See NORTH_PHOTOS.md.
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {skinned,reach} from './north-pedestrian.js';
import {paving,sheet,islander,evening} from './north-sinuiju-kit.js';

const {abs,cos,floor,max,min,round,sin,PI}=Math;
const degree=PI/180,sides=[-1,1],white=0xffffff;
const limestone=0xf4ecde,cream=0xe9dbcf,apricot=0xf0d1b1,clay=0xc88971;
const cornice=0xfff3df,soffit=0xb49883,stone=0x9a7b68,dark=0x513b36;
const rose=0x955950,plum=0x6f423b,iron=0x4b413d,glass=0x749196;
const red=0xb83f4e,umber=0xb26746,silver=0xd9d6c8,rust=0x89433c;
const down=0x82736a,seal=0x473533,wire=0xb8b4a9;
const height=256,blank=[506,251,0,0];
const balustrade=[3,3,103,47],render=[113,3,87,47],strips=[207,3,104,47];
const tiles=[318,3,116,47],joints=[441,3,68,47];
const panes=[3,57,117,86],linen=[127,57,117,86],loft=[251,57,89,86];
const shop=[347,57,162,86],slate=[3,150,132,103],concrete=[142,150,84,103];
const bays=[233,150,136,103],road=[376,150,125,54];
const hedge=[376,211,124,42];

function* paint(T){
  const {area,finish}=sheet(T,height,7352);
  yield* area(balustrade,(x,y,n)=>{
    const a=x%9,h=y<4||y>=43||a<2||x>100||y===32;
    return [a?171+32*n:240,5,3,0,h?255:0];
  });
  yield* area(render,(x,y,n)=>{
    const k=215+13*n+6*cos(.19*x)+5*sin(.31*y+.13*x);
    return [k-23*max(0,1-.19*y),6,2];
  });
  yield* area(strips,(x,y,n)=>{
    const k=y%9,v=x%13;
    return [k<1||v<1?149:k===1?235:207+11*cos(floor(y/9)+3*floor(x/13))+9*n,5,0,-6];
  });
  yield* area(tiles,(x,y,n)=>{
    const i=x%10,j=y%22;
    return [(i===1?253:i===0?147:204+17*cos(.54*x))+10*n-(j===0?34:0),8,0,1];
  });
  yield* area(joints,(x,y,n)=>[x%14===0||y%9===0?160:226+8*n,4,1,-3]);
  const pane=(fold,span,rows)=>(x,y,n)=>{
    const a=x%span,k=x%19,bar=a<3||x<=3||y<4||y>rows-5||y===19||y===20;
    if(bar)return [a===2||y===20?132:217,3,2,-2];
    const sky=max(0,1-y/50),light=14*cos(x*.089+sin(y*.08));
    const view=x<fold||x>117-fold?201+21*sin(x*.93)+n*14:
      118+53*sky+n*7+light+(y>35&&k===1?10:0);
    return [view,-7,3,11*sky+6];
  };
  yield* area(panes,pane(8,29,86));
  yield* area(linen,pane(39,29,86));
  yield* area(loft,pane(6,43,86));
  yield* area(shop,(x,y,n)=>{
    const reed=x%7===0,sky=max(0,1-y/81);
    const t=128+45*sky+18*sin(x*.12+y*.014)+6*n+
      (x<27||x>116?43+19*cos(.68*x)+(reed?-21:3):0);
    return [t,-16,8,10+sky*5];
  });
  yield* area(slate,(x,y,n)=>{
    const a=(x+11*(floor(y/13)%2))%22,b=y%13;
    return [a===0||b===0?146:a===1||b===1?229:204+21*n+6*sin(floor((x-a)/22)*18+y-b)];
  });
  yield* area(concrete,(x,y,n)=>[x%28===0||y%26===0?139:219+22*n+5*cos(x*.08+y),2,0,-3]);
  yield* area(bays,(x,y,n)=>{
    const a=x%34,b=y%103;
    if(a<3||b<12||b>78||a>30)return [217+12*n,3,0,-3];
    return [a%9<2||b<16||b===39||b===69?174:93+20*cos(x*.22)+11*n,-8,4,9];
  });
  yield* area(road,(x,y,n)=>[193+25*n-8*cos(.37*y)-9*cos(.92*y+.083*x)]);
  yield* area(hedge,(x,y,n)=>{
    const leaf=sin(x*1.33+y*.82)+sin(1.19*y-.73*x)+1.6*n+.71*cos(.347*x-.241*y);
    const high=3.818+1.681*cos(.44*x)+2.41*sin(.33*x)+.418*sin(.712*x);
    if(y+leaf<high||y<11&&leaf< -2.7)return [131,-26,0,-51,0];
    const petals=4*sin(.371*x+.34*y)+2.13*sin(.39*x-.76*y)+2*n;
    if(y<24&&petals>4.96)return [188+22*n,54,-73,-96];
    if(y<19&&petals< -5.3)return [231-6*n,19,-5,-92];
    const t=119+26*leaf-1.16*y;
    return [t,-12,18,-46];
  });
  return finish();
}

// The gabled block has continuous ridges. The taller blocks have
// hipped ends with a smaller upper roof over the recessed top floor.
function pitched(k,width,depth,eave,rise,hip,tone){
  const {face,box}=k;
  const a=width/2+.36,d=depth/2+.49,b=a-hip,y=eave+.145;
  const r=y+rise;
  box(0,eave+.029,0,width+.43,.167,depth+.82,soffit);
  for(const s of sides){
    const v=d*s;
    box(0,y-.101,v-s*.12,2*a,.205,.24,cornice);
    box(0,y-.25,v-s*.31,2*a-.11,.097,.136,soffit);
    const l=Math.ceil(2*a/5.8);
    for(let i=0;i<l;i++){
      const p=2*i/l-1,q=2*(i+1)/l-1;
      face([p*a*s,y,v],[q*a*s,y,v],[q*b*s,r,0],[p*b*s,r,0],tone,tiles);
    }
    if(hip>0){
      face([a*s,y,v],[a*s,y,-v],[b*s,r,0],null,tone,tiles);
      box(a*s-s*.115,y-.103,0,.235,.21,2*d,cornice);
      for(const j of sides)rod(k,[a*s,y,j*d],[b*s,r,0],.075,rose);
    }else{
      const x=s*(a-.26);
      face([x,y-.16,v],[x,y-.16,-v],[x,r-.08,0],null,apricot,render,.85);
      for(const j of sides)rod(k,[a*s,y-.089,d*j],[a*s,r-.068,0],.105,cornice);
      box(x,eave-.02,0,.21,.22,2*d-.53,cream);
    }
  }
  box(0,r+.019,0,2*b+.08,.128,.246,tone);
}

// Separate projected stair gables, with a vent just under each peak.
function pediment(k,u,y,z,w,h,tone){
  const {face,front,box}=k;
  const a=u-w/2,b=u+w/2;
  // Extend the valley onto the roof plane, including the ridge end.
  const l=[a,y,z],r=[b,y,z],m=[u,y+h,z],back=[u,y+h,z-5.72];
  face(l,r,m,null,limestone,render);
  face(m,r,[b,y,z-1.08],back,tone,tiles);
  face(l,m,back,[a,y,z-1.08],tone,tiles);
  box(u,y-.156,z-.151,w+.26,.33,.4,cornice);
  for(const x of [a,b]){
    rod(k,[x,y,z+.056],[u,y+h,z+.056],.13,cornice);
    rod(k,[x,y+.147,z+.013],[u,y+h+.147,z+.013],.076,rose);
  }
  const t=y+.52*h;
  face([u,t-.32,z+.018],[u+.529,t,z+.018],[u,t+.32,z+.018],[u-.529,t,z+.018],dark);
  for(let i=-1;i<=1;i++)front(u,t+.09*i,z+.028,.76-.26*abs(i),.029,down);
}

function glassRow(k,lit,i,x,y,z,w,h,art,shade=0x99a2a3){
  const {front}=k;
  const c=i%7===0?0xb8b9ab:i%5===0?0x808f93:shade;
  const room=Math.imul(97*i+31*round(10*x)+round(y*10),0x9e3779b1)>>>8;
  if(room%11<5)lit.push([k.count,c,room]);
  front(x,y,z,w,h,c,art,.71);
}

// Only the five visible faces of a projection. Its sixth face is
// embedded in a solid wall or sealed behind the window surround.
function attached(k,x,y,z,w,h,d,tone,art){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
  const front=z+d/2,back=z-d/2;
  const A=[l,b,front],B=[r,b,front],C=[r,t,front],D=[l,t,front];
  const E=[l,b,back],F=[r,b,back],G=[r,t,back],H=[l,t,back];
  k.face(A,B,C,D,tone,art,.88);
  k.face(B,F,G,C,tone,art,.88);
  k.face(E,A,D,H,tone,art,.88);
  k.face(D,C,G,H,tone);
  k.face(E,F,B,A,tone);
}

// Long middle block. Recess the balcony doors and project the two
// stairwells to the face of the rails, as in the view from Dandong.
function* terraces(k,lit,site,solid,wash){
  const {box,front,place}=k;
  const [cx,cy,cz]=site,w=44.8,d=13.56,step=2.89,h=8*step;
  place(...site,0);
  box(0,h/2-.61,0,w,h+1.22,d,cream,render);
  pitched(k,w,d,h+.02,3.05,0,red);
  for(const s of sides){
    place(cx,cy,cz+d*.5*s,s===1?0:180);
    box(0,-.47,.498,w+.138,1.461,1.108,plum,strips);
    box(0,h-.41,.167,w,.85,.35,limestone,render);
    const stair=[-11.2,11.2];
    for(const u of stair){
      box(u,h*.5-.703,.613,4.03,h+1.266,1.23,cream,joints);
      box(u,-.56,1.167,4.041,1.415,.157,stone,strips);
      wash.push([k.count,true,s===1]);
      front(u,h*.5,1.237,2.596,h-.69,0xdcbfa6,render);
      const sx=cx+s*u;
      place(sx,cy,cz+s*(d/2+1.3),s===1?0:180);
      pediment(k,0,h+.18,.17,6.92,1.887,red);
      place(cx,cy,cz+d*.5*s,s===1?0:180);
      for(let j=1;j<8;j++){
        const y=j*step+1.22;
        front(u,y,1.256,1.5,1.54,stone);
        glassRow(k,lit,j+19+round(u),u,y,1.274,1.366,1.397,loft);
        if(s===1)box(u,y-.751,1.282,1.618,.08,.156,cream);
      }
      front(u,1.144,1.257,2.194,2.336,seal);
      glassRow(k,lit,62,u,1.12,1.264,1.904,2.13,loft);
      box(u,2.503,1.483,3.4,.204,1.08,plum);
      for(const i of sides)box(u+i*1.076,1.161,1.309,.125,2.325,.14,limestone);
      yield;
    }
    for(const [n,x]of [-17.8,-4.6,4.6,17.8].entries()){
      const half=4.6;
      for(const u of [x-3.77,x+3.77]){
        if(n===0||n===3)wash.push([k.count,false,s===1&&cx+u>-30]);
        box(u,h/2-.628,.531,.793,h+1.256,1.12,limestone,render);
      }
      box(x,h-.412,.771,9.197,.51,1.458,cornice);
      for(let j=0;j<8;j++){
        const f=j*step,t=n*8+j+(s===1?1:33),bal=j>0;
        const v=s===1?1.072:.994;
        const color=j===7?cream:bal?rose:plum;
        front(x,f+1.452,.015,2*half,step,bal?0xbfac9f:0x936759,render,.89);
        for(let i=-1;i<=1;i+=2){
          const u=x+i*2.037;
          const art=(t*13+i)%5<2?linen:panes;
          front(u,f+1.31,.026,2.598,2.251,iron);
          glassRow(k,lit,2*t+i+1,u,f+1.31,.041,2.518,2.123,art,0xa5a6a5);
          if(s===1){
            attached(k,u-i*1.13,f+1.33,.076,.068,2.12,.121,silver);
            attached(k,u,f+1.976,.059,2.551,.073,.082,silver);
          }
        }
        if(s===1&&n===2&&j===3){
          // The resident stands behind the low wall, on the balcony slab.
          box(x,f+.333,v-.053,9.176,.675,.127,color,strips);
          box(x,f-.017,.499,9.175,.15,.94,down,concrete);
        }else attached(k,x,f+.333,v*.5,9.176,.675,v+.021,color,strips);
        if(bal){
          front(x,f+.853,v+.006,9.138,.406,j===7?white:iron,balustrade);
          if(s===1)box(x,f+1.065,v+.01,9.157,.058,.074,j===7?limestone:iron);
          else front(x,f+1.053,v+.016,9.153,.052,iron);
        }
        if(j%2===1)yield;
      }
    }
  }
  for(const s of sides){
    place(cx+w*s/2,cy,cz,-90*s);
    front(0,11.31,.012,2.812,h+1.18,0x955543,strips);
    front(0,h-2.698,.018,d,.936,rose,strips);
    for(let j=1;j<8;j++)glassRow(k,lit,37+j,0,j*step+1.344,.05,.575,1.16,loft,0x776b62);
    for(const i of sides)box(i*(d/2-.13),11.3,.046,.164,h+.53,.151,down);
    yield;
  }
  solid(cx,cy,cz,w/2+.06,d*.5+1.33,h+3.4);
  place(0,0,0,0);
}

// Individual runs meet the actual slope. The last riser is a shorter
// step where an outside corner of the footway is already higher.
const run=.318,platform=1.079,stairHalf=1.308;
function* landings(k,ground,stairs){
  const doorsAt=[
    [blocks[0],8.031,[-11.2,11.2],.086],
    [blocks[1],9.294,[0],.086],
    [blocks[2],7.966,[0],.086],
    [gallery,4.24,shopDoors,-.109],
  ];
  for(const [[a,b,c],hw,doors,sill] of doorsAt){
    for(const s of sides)for(const d of doors){
      const x=a+d*s,z=c+hw*s;
      const across=[x-stairHalf,x,x+stairHalf];
      const y=max(b+sill,...across.map(u=>ground(u,z+s*platform)+.117));
      let n=1,rise=0;
      // Pick the step count at the foot of the finished run. The shop
      // has paving at both ends, while the houses also have bare earth.
      for(;n<=9;n++){
        const bottom=z+s*(platform+run*(n-1));
        const g=across.map(u=>ground(u,bottom));
        const diff=y-min(...g);
        rise=n>1?max(0,(diff-.17)/(n-1)):0;
        if(n===9||diff-(n-1)*rise<=.204&&rise<=.166)break;
      }
      for(let j=0;j<n;j++){
        const t=j?run:platform;
        const mid=z+s*(j?platform+(j-.5)*run:platform*.5);
        const w=2*stairHalf,f=y-j*rise;
        const base=ground(x,mid)-.361;
        k.box(x,(f+base-.038)/2,mid,w-.051,f-base-.038,t-.002,stone,strips);
        k.box(x,f-.019,mid,w,.038,t,0xd4c5af,concrete);
      }
      stairs.push({x,z,y,s,n,rise});
      yield;
    }
  }
}

// Keep the side streets distinct in silhouette and at walking height.
// The corners turn inwards below the uppermost rail of the tower.
function* high(k,lit,at,solid,tall,wash){
  const {box,front,place}=k;
  const [cx,cy,cz]=at;
  const step=2.936,n=tall?12:6,w=tall?33.68:37.14,h=n*step,d=tall?16.23:13.57;
  const color=tall?0xc38773:0xdca188,crown=tall?red:0xc67a52;
  place(...at,0);
  box(0,h*.5-.625,0,w,h+1.25,d,color,strips);
  if(tall){
    box(0,h+.817,0,w-1.93,1.95,d-1.92,limestone,joints);
    box(0,h-.11,0,w+1,.29,d+1,white);
    pitched(k,w-.08,d-.06,h+1.802,3.45,6.87,crown);
    box(0,h+4.3,0,12.57,4.03,5.27,0x966054,strips);
    pitched(k,13.37,6.27,h+6.31,1.74,3.01,crown);
  }else pitched(k,w,d,h+.03,3.82,6.23,crown);
  for(const s of sides){
    place(cx,cy,cz+s*d/2,s===1?0:180);
    box(0,1.139,.174,w+.13,4.667,.426,plum,strips);
    box(0,3.491,.253,w+.28,.275,.627,limestone,joints);
    if(tall){
      front(0,h-1.544,.017,w,2.76,cream,render);
      for(let i=0;i<7;i++)front(4.466*(i-3),h+.87,-.949,3.717,1.57,0xc5b8a4,bays);
    }
    const uw=(w-.6)/8;
    for(let i=0;i<=8;i++){
      const u=(i-4)*uw,apron=i%4===0;
      const band=apron?1.076:.327;
      if(apron)wash.push([k.count,i===4,s===1&&tall&&i===0]);
      box(u,h*.5-.689,band/2,apron?1.27:.519,h+1.056,band+.139,apron?limestone:cream,render);
      if(i===8)break;
      const x=u+uw*.5;
      const out=(i+1)%4===2||i%4===2;
      for(let j=0;j<n;j++){
        const seed=j*11+i*3+(s+1)*23+Number(tall);
        const y=step*j+.08;
        const a=uw*(out?.763:.586),b=out?2.257:1.747;
        const f=j?.02:.401;
        const glass=y+.254+b/2+(out?0:.356);
        front(x,glass,f,a+.113,b+.104,out?plum:cream);
        glassRow(k,lit,seed,x,glass,f+.019,a,b,out?seed%4?panes:linen:loft,0x889397);
        if(out&&j){
          if(s===1)box(x,y+.176,.474,uw,.387,.941,j===n-1?limestone:rose,joints);
          else front(x,y+.176,.753,uw,.387,rose);
          front(x,y+.663,s===1?.961:.765,uw-.019,.613,j===n-1?white:dark,balustrade);
        }
      }
      yield;
    }
    if(tall){
      for(const i of sides)box(i*(w*.5-.228),h-1.33,.33,.561,2.772,1.08,limestone);
      box(0,h+.715,.028,w,1.11,.135,cream,balustrade);
    }
    box(0,-.506,.619,2.31,1.252,1.122,plum,strips);
    front(0,1.342,1.172,2.097,2.651,seal);
    front(0,1.342,1.193,1.856,2.489,0x939996,loft);
    box(0,2.766,1.298,3.776,.159,1.53,plum,strips);
    for(const i of sides)box(i*1.098,1.332,1.219,.163,2.75,.257,silver);
  }
  for(const s of sides){
    place(cx+w*s/2,cy,cz,-90*s);
    front(0,h/2,.015,d*.583,h,color,joints);
    box(0,1.139,.242,d+.13,4.668,.39,plum,strips);
    box(0,3.491,.275,d+.32,.274,.588,limestone);
    for(const i of sides){
      box(i*(d*.5-.56),h*.54,.12,.497,h*.911,.29,cream);
      for(let j=1;j<n;j++){
        const u=i*d*.247,y=j*step+1.524;
        front(u,y,.04,1.53,1.725,cream);
        glassRow(k,lit,j+104,u,y,.064,1.34,1.56,loft);
      }
    }
    yield;
  }
  solid(cx,cy,cz,w*.5+.448,d*.5+1.194,h+(tall?8.17:4.06));
  place(0,0,0,0);
}

function hip(p,q,w,d,cut,y,rise){
  if(q<=.123&&p<=w-cut+.04)return y+rise+.083;
  return y+rise*(1-max(q/d,(p-w+cut)/cut));
}

function roofHeight(u,v){
  const x=(u-gallery[0])*(v>=gallery[2]?1:-1),z=abs(v-gallery[2]);
  if(abs(x)<=27.045&&z<=4.32){
    if(z>=3.9705&&(abs(x+18.435)<8.617||abs(x-12.09)<4.599))return gallery[1]+8.119;
    return gallery[1]+(z<=3.995&&abs(x)<26.775?7.9315:7.8215);
  }
  for(const [i,[a,b,c]]of blocks.entries()){
    const p=abs(u-a),q=abs(v-c);
    if(i===0){
      if(p>22.76||q>8.28)continue;
      if(q<=.123)return b+26.418;
      const ridge=23.285+3.05*(1-q/7.27),end=abs(p-11.2);
      if(end<=3.46){
        const trim=q>=8.187?.224:0;
        return b+max(ridge,23.3+1.887*(1-end/3.46)+trim);
      }
      if(end<=3.59&&q>=7.899)return b+23.309;
      if(q<=7.27)return b+ridge;
      const bay=abs(p-(p<11.2?4.6:17.8));
      if(q<=7.871&&abs(bay-3.77)<=.3965)return b+23.12;
      if(q<=8.28&&bay<=4.5985)return b+22.963;
    }else if(i===1){
      if(p>17.16||q>8.575)continue;
      if(p<=7.045&&q<=3.625)return hip(p,q,7.045,3.625,3.01,b+41.687,1.74);
      return hip(p,q,17.16,8.575,6.87,b+37.179,3.45);
    }else if(p<=18.93&&q<=7.275)return hip(p,q,18.93,7.275,6.23,b+17.791,3.82);
  }
}

// Raised shop nameplates. Use the same strokes at two different sizes,
// so the district number and the two services still read from the street.
function word(k,name,mid,y,z,w,h,color){
  for(const [n,id]of [...name].entries()){
    const x=mid+w*((n+.5)/name.length-.5);
    const sx=w/(10*name.length),sy=h/10;
    const at=(a,b)=>[x+(a-5)*sx,y+(b-5)*sy,z];
    const line=(a,b,c,d,r=1.18)=>{
      const dx=c-a,dy=d-b,s=r*.5/Math.hypot(dx,dy),u=s*dy,v=-s*dx;
      k.face(at(a+u,b+v),at(c+u,d+v),at(c-u,d-v),at(a-u,b-v),color);
    };
    const bar=(a,b,c,d,r=1.13)=>k.front(x+(a+c-10)*sx*.5,y+(b+d-10)*sy*.5,z,
      sx*(abs(a-c)||r),sy*(abs(b-d)||r),color);
    function oval(a,b,u,v,r=.98){
      const p=(i,t)=>{
        const q=i*PI/8;
        return at(a+(u-t)*cos(q),b+(v-t)*sin(q));
      };
      for(let j=0;j<16;j++)k.face(p(j,0),p(j+1,0),p(j+1,r),p(j,r),color);
    }
    const square=(a,b,c,d)=>{
      bar(a,b,c,b);bar(a,d,c,d);
      bar(a+.54,b,a+.54,d);bar(c-.54,b,c-.54,d);
    };
    const siot=(b,t)=>{
      line(.5,b+.23,3.34,t);line(2.63,t-1.15,5.65,b+.27);
    };
    const vertical=(a,b=3.98)=>bar(a,b,a,9.8,1.44);
    const rieul=()=>{
      bar(1,9,5.52,9);bar(4.97,8.9,4.97,7.26);
      bar(1,7.24,5.52,7.24,.95);bar(1.55,7.27,1.55,5.32);
      bar(1,5.23,5.86,5.23);
    };
    const foot=()=>{bar(2.29,3.75,2.29,1.2);bar(1.71,1.16,8.84,1.16);};
    const bend=()=>{bar(1.31,3.21,8.62,3.21);bar(8.03,.3,8.03,3.25);};
    switch(id){
      case '하':
        bar(1.62,9,4.72,9);bar(.34,7.21,5.96,7.21);
        oval(3.21,3.87,2.36,2.5,1.23);
        vertical(7.36,.3);bar(7.36,5.2,9.74,5.2);break;
      case '단':
        bar(.91,8.9,5.49,8.9);bar(1.52,8.9,1.52,5.32);bar(.91,5.33,5.92,5.33);
        vertical(7.26,3);bar(7.27,6.77,9.65,6.77);foot();break;
      case '1':
        bar(4.73,1.27,4.73,8.78,1.69);line(2.31,7.28,4.83,9.1,1.37);
        bar(2.14,1.13,7.34,1.13);break;
      case '양':
        oval(3.12,7.01,2.537,2.533,1.23);vertical(7.16);
        for(const k of [5.82,8.18])bar(7.2,k,9.54,k);
        oval(5,2.05,3.55,1.94,1.12);break;
      case '복':
        for(const v of [1.99,7.99])bar(v,6.65,v,9.8,1.3);
        bar(1.5,8.41,8.4,8.41,.97);bar(1.35,6.57,8.65,6.57,1.09);
        bar(5,5.05,5,6.69);bar(.47,4.98,9.53,4.98,1.04);bend();break;
      case '점':
        bar(.64,9.08,5.54,9.08);siot(4.29,8.98);
        bar(5.61,6.79,8,6.79);vertical(7.98);
        square(1.75,.87,8.58,3.1);break;
      case '신':
        siot(4.57,9.34);vertical(7.76,3.03);foot();break;
      case '문':
        square(1.66,6.75,8.35,9.1);bar(.5,4.84,9.5,4.84);bar(5.4,2.34,5.4,4.91);foot();break;
      case '도':
        bar(1.41,9,8.44,9);bar(2.06,5.17,2.06,9.28,1.28);
        bar(1.41,5.14,8.69,5.14);bar(5.07,1.75,5.07,5.1);bar(.45,1.63,9.54,1.63);break;
      case '서':
        siot(1.42,9.22);vertical(7.97,.2);bar(5.023,5.67,7.96,5.67);break;
      case '열':
        oval(3.04,7.75,2.42,2.126,1.045);
        for(const b of [6.57,8.84])bar(5.31,b,7.85,b,.964);
        vertical(7.98,5.23);bar(1.82,4.33,8.61,4.33,.975);
        bar(8.044,2.68,8.044,4.35);bar(1.86,2.67,8.61,2.67,.975);
        bar(2.44,.99,2.44,2.62);bar(1.86,.89,8.91,.89,.98);break;
      case '람':
        rieul();vertical(7.28);bar(7.27,6.833,9.58,6.833);
        square(1.735,.88,8.31,3.32);break;
      case '실':
        siot(5.34,9.72);vertical(7.98,5.24);
        bar(1.82,4.33,8.61,4.33,.975);bar(8.044,2.68,8.044,4.35);
        bar(1.86,2.67,8.61,2.67,.975);bar(2.44,.99,2.44,2.62);
        bar(1.86,.89,8.91,.89,.98);break;
    }
  }
}

// The second-storey shop cuts across the lower part of both blocks.
// Deep reveals and asymmetric bays distinguish it from the housing.
const gallery=[-3.918,.237,5.74],galleryLength=53.97,baysWithDoors=[3,9,14];
const shopDoors=baysWithDoors.map(i=>(i-7.5)*galleryLength/16);
function* arcade(k,lit,solid){
  const {box,front,place}=k;
  const [cx,y,cz]=gallery,w=galleryLength,d=8.48;
  const blue=0x183b74,green=0x228072,opal=0xf2f3ea;
  place(cx,y,cz,0);
  box(0,3.127,0,w,8.997,d,plum,render);
  box(0,7.713,0,w+.287,.217,d+.219,cream);
  box(0,7.875,0,w-.42,.113,d-.49,down,concrete);
  for(const s of sides){
    place(cx,y,cz+s*d*.5,s===1?0:180);
    const left=-w/2;
    box(0,6.947,.14,w+.225,1.347,.372,0x975f51,strips);
    box(0,3.958,.143,w+.16,.88,.366,0x905546,strips);
    let start=left-.064;
    for(const end of [...shopDoors.map(u=>u-1.098),w*.5+.064]){
      box(.5*(start+end),-.451,.123,end-start,1.692,.289,dark,strips);
      start=end+2.196;
    }
    for(const h of [3.502,4.457,6.254,7.632])box(0,h,.241,w+.204,.076,.312,0xbf8669);
    for(let i=0;i<16;i++){
      const b=w/16,x=left+b*(i+.5);
      const door=baysWithDoors.includes(i);
      const tint=[0x98c6bd,0x699b9d,0x7da6a0,0x577f91,0x8aadad,0x7da3b0];
      for(const j of [0,1]){
        const a=j?4.476:door?-.21:.448,t=j?6.26:3.481,h=t-a,m=(a+t)*.5;
        const color=j?tint[(i+(s+1)*2)%tint.length]:0x586870;
        glassRow(k,lit,12+j*35+i,x,m,.018,b-.017,h,shop,color);
        box(x+b*.5,m,.123,.123,h,.253,dark);
        if(s===1){
          box(x,m,.058,.067,h,.115,iron);
          box(x,t-.416,.058,b-.02,.06,.112,iron);
          for(const q of sides){
            const u=x+q*b*.475;
            front(u,m,.042,.038,h,wire);
          }
        }
      }
      if(door){
        box(x,2.966,.123,2.399,.133,.203,down);
        for(const q of sides){
          const u=x+q*1.094;
          box(u,1.295,.116,.143,3.28,.189,0xaba197);
          front(x+q*.525,1.234,.134,.926,2.932,0x739495,shop);
          box(x+q*.51,.057,.176,.939,.264,.156,stone,strips);
          if(s===1){
            box(x+q*.12,1.33,.294,.051,.571,.062,wire);
            for(const dy of [-.237,.237])box(x+q*.12,1.33+dy,.246,.048,.043,.133,silver);
          }
        }
        box(x,1.355,.174,.133,3.197,.172,down);
        box(x,-.705,.116,2.411,1.143,.319,stone,joints);
        box(x,3.236,.641,3.567,.193,1.459,stone,strips);
        box(x,3.357,.641,3.697,.093,1.553,silver);
      }
      if(i%3===1)yield;
    }
    for(let row=0;row<2;row++){
      const u=row?12.09:-18.435;
      const a=row?9.045:17.08;
      box(u,7.683,.279,a,.754,.883,apricot,joints);
      box(u,8.047,.242,a+.154,.144,1.023,cream);
      for(let i=0;i<=2;i++){
        const x=u+(i-1)*(a-.555)/2;
        if(row&&i===1)continue;
        box(x,5.58,.45,.54,4.587,.656,apricot,strips);
        box(x,1.009,.197,.551,4.556,.465,clay,strips);
      }
      box(u,3.52,.446,a,.232,.699,apricot,joints);
    }
    if(s===1){
      box(14.423,6.035,.625,8.63,3.938,.388,0xebc39e,joints);
      for(let j=0;j<10;j++)box(11.418+.679*j,6.452,.854,.031,2.78,.05,0xe3bb91);
      box(12.275,6.779,.902,2.997,.921,.166,0x714e3a);
      word(k,'신문도서',12.275,6.778,.997,2.75,.62,opal);
      word(k,'열람실',15.508,6.65,.917,2.92,.933,0x236856);
      word(k,'열람실',15.475,6.712,.963,2.92,.933,0x3b9f81);
      const a=3.918;
      box(a,6.944,.411,6.229,1.003,.226,stone);
      front(a,6.963,.537,6.152,.908,opal);
      word(k,'하단1',a-1.976,6.932,.569,1.88,.637,blue);
      word(k,'양복점',a+1.39,6.966,.571,2.967,.794,blue);
      const b=a-.564;
      k.face([b,6.443,.611],[b+.53,6.924,.611],[b,7.425,.611],[b-.53,6.924,.611],green);
      k.face([b,6.679,.638],[b+.332,7.103,.638],[b+.192,7.14,.638],[b,6.83,.638],white);
      k.face([b,6.679,.638],[b,6.83,.638],[b-.18,7.14,.638],[b-.329,7.103,.638],white);
      for(let i=0;i<2;i++)for(let j=0;j<5;j++){
        const x=-18.553+i*9.72+j*.726;
        front(x,6.965,.36,.156,.168,apricot);
      }
      yield;
    }
  }
  solid(cx,y,cz,w*.5+.11,d*.5+.349,8.13);
  place(0,0,0,0);
}

// The forecourt and the riverside walk lie across the relief tile seam.
function* pavement(k,ground,world){
  const {strip,align}=paving(k,ground,world,height);
  yield* strip(-31.61,23.89,()=>9.643,edge,0xc6b59e,slate,.068,3.27);
  for(const u of shopDoors.map(d=>gallery[0]+d))yield* strip(u-1.3,u+1.3,()=>10.403,
    v=>edge(v)-.001,0xcc9c77,slate,.093,3);
  // Tie the back of the arcade to both stairwells. There is a narrow
  // side path at the west end and a wider connection facing the tower.
  yield* strip(-35.7,6.53,()=>-4.58,()=>1.753,0xb1a38d,concrete,.06,4.31);
  yield* strip(6.53,33.302,()=>-3.2,()=>1.753,0xb1a38d,concrete,.06,4.31);
  for(const [a,b,v]of [[-86.33,-82.81,-1.992],[-35.7,-31.57,1.753],[23.89,33.302,1.753]]){
    yield* strip(a,b,()=>v,edge,0xbdab93,slate,.058,3.96);
  }
  yield* strip(-111,59,edge,u=>edge(u)+2.421,0xd5c8b4,concrete,.049,3.41);
  yield* strip(-111,59,u=>edge(u)+2.421,u=>edge(u)+2.753,0xe3d3bc,concrete,.067,4.58);
  yield* strip(-111,59,u=>edge(u)+2.753,u=>edge(u)+12.124,0x797470,road,.028,12.1);
  yield* strip(-111,59,u=>edge(u)+12.124,u=>edge(u)+12.463,0xe5d8c0,concrete,.068,5);
  yield* strip(-111,59,u=>edge(u)+12.463,u=>edge(u)+14.473,0xcbbfa9,slate,.052,3.72);
  return align;
}

// Dark lanterns beside the walk and a low, pale waterfront railing.
// Keep regular openings so the player can still reach the embankment.
const edge=u=>16.13+.027*u+.00017*u*u;
const gardens=[[-98.4,11.668],[-71,11.68],[-46.347,11.63],
  [-26.06,14.075],[-11.153,14.77],[7.476,14.912],
  [23.121,15.433],[39.978,15.445]];
function* walk(k,ground,solid,lights){
  const {box,barrel,face}=k;
  for(const u of [-100,-78,-55,-32,-8,15,36,55]){
    const v=edge(u)+2.272,f=ground(u,v)+.052;
    box(u,f+.194,v,.411,.552,.411,0x857668,joints);
    barrel(u,v,[[f+.388,.163,iron],[f+.913,.128,iron],[f+1.06,.079,iron],
      [f+4.47,.046,iron],[f+4.55,.189,iron]],7);
    const y=f+4.561;
    box(u,y-.02,v,.412,.084,.412,seal);
    lights.push(k.count);
    box(u,y+.268,v,.32,.52,.32,0xfff4d0);
    for(const a of sides)for(const b of sides){
      const x=u+a*.175,z=v+b*.175;
      rod(k,[x,y,z],[u+a*.21,y+.552,v+b*.21],.022,iron);
      face([u+a*.284,y+.545,v+b*.284],[u+b*.284,y+.545,v-a*.284],
        [u,y+.837,v],null,iron);
    }
    box(u,y+.524,v,.532,.075,.532,dark);
    solid(u,f,v,.204,.204,5.38);
    yield;
  }
  for(let i=0;i<23;i++){
    if(i%5===3)continue;
    const x=-109.88+7.261*i,w=7.261,a=x+w;
    const l=edge(x)+14.269,r=edge(a)+14.269;
    const h=ground(x,l),g=ground(a,r),u=x+.5*w;
    if(i%5===4||!i)box(x,h+.531,l,.241,1.213,.251,limestone,joints);
    box(a,g+.531,r,.241,1.213,.251,limestone,joints);
    for(const b of [.227,1.035])rod(k,[x,h+b,l],[a,g+b,r],.067,cream);
    for(const s of sides){
      const p=[x,h+.219,l+s*.01],q=[a,g+.219,r+s*.01];
      const t=[a,g+1.024,r+s*.01],j=[x,h+1.024,l+s*.01];
      if(s===1)face(p,q,t,j,white,balustrade);
      else face(q,p,j,t,white,balustrade);
    }
    solid(u,min(g,h),(l+r)/2,w/2,.104,1.279+abs(g-h),Math.atan((r-l)/w)/degree);
    if(i%4===1)yield;
  }
  for(const [u,v]of gardens){
    const a=ground(u,v)+.109;
    box(u,a+.031,v,4.025,.435,1.16,stone,strips);
    box(u,a+.239,v,4.122,.095,1.244,cream,concrete);
    box(u,a+.288,v,3.926,.032,1.021,dark);
    solid(u,a,v,2.026,.603,.762);
    yield;
  }
}

function bushes(k,ground){
  const {face}=k;
  const start=k.count;
  for(const [u,v]of gardens){
    const y=ground(u,v)+.386,l=u-1.961,r=u+1.961;
    for(const j of [-.36,.009,.364]){
      const f=v+j,t=y+.677-abs(j)*.422,d=.041;
      for(const a of sides){
        const x=u-1.983*a,z=u+1.983*a;
        face([x,y,f],[z,y,f],[z,t,f+a*d],[x,t,f+a*d],white,hedge);
      }
    }
    for(let i=0;i<8;i++){
      const x=l+(r-l)*i/7;
      for(const s of sides)face([x,y,v+.469*s],[x,y,v-.469*s],
        [x+.071*s,y+.61,v-.469*s],[x+.071*s,y+.61,v+.469*s],white,hedge);
    }
    face([l,y+.453,v+.403],[r,y+.453,v+.403],[r,y+.453,v-.403],[l,y+.453,v-.403],white,hedge);
  }
  return start;
}

// The river view shows the sunlit maize inside the railing and
// luggage on lower floors. Keep the front edge clear of the ironwork.
function luggage(k){
  const [cx,cy,cz]=blocks[0],z=cz+6.78+.734;
  for(const [x,j,tone]of [[-17.705,5,0x506780],[4.203,4,0x898372]]){
    const u=cx+x,y=cy+j*2.89+.672;
    k.box(u,y+.196,z,.738,.392,.452,tone,strips,.69);
    k.box(u,y+.396,z,.714,.045,.421,tone,render);
    k.box(u,y+.434,z,.222,.038,.054,iron);
    for(const s of sides){
      const a=u+s*.227;
      k.front(a,y+.205,z+.228,.038,.409,0xcdb896);
      k.box(a,y+.414,z,.038,.014,.416,0xcdb896);
    }
    k.box(u+.64,y+.145,z,.469,.29,.404,0xb9a284,joints);
    k.front(u+.64,y+.144,z+.205,.089,.272,cream);
  }
}

function* maize(k){
  const [cx,cy,cz]=blocks[0],x=cx+17.88,y=cy+7*2.89+.671,z=cz+6.78+.794;
  const colour=[0xf7be55,0xffdf82,0xe79839,0xffe09d,0xc6862d];
  function ear(u,h,v,n){
    const tilt=.106*sin(n*2.87),yaw=.623*cos(n*4.52)+(n%2?PI:0);
    const c=cos(yaw),s=sin(yaw),r=.055+.008*sin(5*n);
    function at(d,a,b){
      return [u+d*c-b*s,h+a+tilt*d,v+d*s+b*c];
    }
    function ring(i,tip){
      const a=(i+.316*n)*PI*.4;
      const size=tip?r*.81:r;
      return at(tip?.079:-.139,size*sin(a),size*cos(a));
    }
    const tip=at(.169+.014*sin(n*8.7),.011,0);
    for(let i=0;i<5;i++){
      const a=ring(i,true),b=ring(i+1,true);
      k.face(ring(i,false),a,b,ring(i+1,false),colour[n%5],strips,.83);
      k.face(a,tip,b,null,colour[n%5],joints,.92);
    }
    for(let j=1;j<4;j++)k.face(ring(0,false),ring(j,false),ring(j+1,false),null,0xefd299);
    if(n%3!==1){
      const a=ring(1,false),b=ring(2,false),d=at(-.215,.065,.029);
      k.face(a,d,b,null,0xead1a2,null,.79);
      k.face(b,d,at(-.182,.111,.061),null,0xe0b777);
    }
  }
  k.box(x,y+.013,z,2.087,.026,.472,0x978363,render);
  for(const s of sides)k.box(x+s*1.022,y+.048,z,.039,.057,.46,0xc6a271);
  // Shape the rear of the heap behind the individual cobs.
  for(const [j,w] of [1.753,1.29,.827].entries()){
    k.box(x,y+.075+.08*j,z-.086,w,.096,.176,0xc88d37,strips,.71);
  }
  let n=0;
  for(const [j,total] of [6,5,4,2].entries()){
    for(let i=0;i<total;i++){
      const u=x+(i-(total-1)*.5)*.291+.022*sin(3*n)+.065*cos(j*4.7);
      const v=z+.074+.031*cos(2.27*n)-.009*j;
      ear(u,y+.078+.084*j+(j?.013:.003)*sin(4*n),v,n++);
    }
    yield;
  }
}

// Hang folded cloth on the top gallery. The top edge sits over the
// metal cap and the length of the free edge varies between pieces.
function* laundry(k){
  const [a,b,c]=blocks[0];
  const z=c+6.78+1.082,y=b+7*2.89+1.103;
  const cloth=[
    [-20.313,.47,.287,white],[-19.447,.754,.493,0x899ba4],[-18.833,.398,.482,0xb5c6e5],
    [-6.912,.51,.402,white],[-6.174,.286,.416,0x939285],[-3.824,.558,.346,white],
    [-3.3,.38,.407,0x475f84],[-2.872,.238,.371,0xb16f68],
    [2.033,.452,.298,white],[2.547,.325,.331,0xa6aec1],[5.262,.702,.307,white],
    [6.199,.519,.384,0x86919c],[15.198,.533,.408,0x583d35]
  ];
  // A pail of water and a bent wire handle on the same slab.
  const [x,f,v]=windowSeat;
  const cx=x+.58,paint=0x728989;
  k.barrel(cx,v,[[f,.112,paint],[f+.023,.127,iron],[f+.25,.152,paint],
    [f+.262,.163,iron],[f+.282,.162,paint],[f+.282,.147,cream],
    [f+.166,.132,0x52696c],[f+.163,.13,0x455d65]],10);
  const point=j=>[cx+.161*cos(j*PI/6),f+.213+.18*sin(j*PI/6),v+.066*sin(j*PI/6)];
  for(let j=0;j<6;j++)rod(k,point(j),point(j+1),j===2||j===3?.011:.006,iron);
  yield;
  for(const [i,[u,w,h,t]]of cloth.entries()){
    const end=x=>cos(12*x+.529*i);
    const p=(x,j)=>{
      const d=u+w*x*.25;
      const l=[.182,0,.008,h-.084,h-.046,h][j];
      const r=[-.085,-.056,.054,.071,.074,.081][j];
      const sway=end(d)*(j>2?.026:.007);
      return [a+d,y-l+sway*.448,z+r+sway];
    };
    for(let j=0;j<5;j++)for(let n=-2;n<2;n++){
      const a=p(n,j+1),b=p(n+1,j+1),c=p(n+1,j),d=p(n,j);
      const fold=j===3?i%4?0xd5c6b8:0x506285:t;
      k.face(a,b,c,null,fold,null,.919);
      k.face(a,c,d,null,fold,null,.936);
    }
    if(i%4===2)yield;
  }
}

// One member of the household on the fourth floor, seen from the
// river. The two hands stay on the pane as the shoulders turn.
const windowSeat=[-18.68+4.6-2.037,.356+3*2.89+.058,-11.85+6.78+.535];
function* tenant(T,k){
  const {box}=k;
  const skin=0xc28362;
  const {groups,joint,face,features}=islander(k,rings,skin,0x322822,0x323d4f);
  const coral=0xb45147,edge=0x823d42,apron=0x54767a,knot=0xe5d3bd;
  joint('trunk',0,.83,0);
  rings(k,[[0,.679,.014,.203,.159],[0,.757,.019,.205,.155,edge],
    [0,.832,.002,.184,.144,coral],[0,.91,0,.179,.139,coral],
    [0,1.05,-.021,.172,.128,coral],[0,1.182,-.04,.193,.149,coral],
    [0,1.251,-.042,.223,.121,coral],[0,1.298,-.041,.155,.106,coral],
    [0,1.331,-.042,.093,.08,edge],[0,1.411,-.047,.067,.063,skin]],10);
  rings(k,[[0,.815,.003,.192,.15],[0,.886,.003,.186,.143,apron]],10);
  for(const s of sides){
    const seam=s*.002;
    const strap=[
      [[-s*.143,.867,.112],[-s*.094,.866,.14]],
      [[-s*.085,1.009,.109],[-s*.037,1.009,.123]],
      [[s*.008,1.174,.114+seam],[s*.046,1.174,.113+seam]],
      [[s*.046,1.254,.083],[s*.094,1.248,.078]],
      [[s*.089,1.307,.032],[s*.134,1.303,.018]],
      [[s*.086,1.326,-.102],[s*.131,1.311,-.099]],
      [[s*.07,1.19,-.195],[s*.116,1.185,-.171]]
    ];
    for(let i=1;i<strap.length;i++){
      const [l,r]=strap[i-1],[u,v]=strap[i];
      face(l,r,v,u,apron);
    }
    const e=s*.099;
    face([0,.862,.158],[e,.883,.183],[e,.812,.184],[0,.84,.161],apron);
    face([0,.855,.161],[s*.047,.842,.172],[e,.672,.192],[e*.69,.684,.188],apron);
  }
  face([-.131,.865,-.131],[.131,.865,-.131],[.126,1.086,-.16],[-.126,1.086,-.16],apron);
  face([-.126,1.086,-.16],[.126,1.086,-.16],[.116,1.209,-.204],[-.116,1.209,-.204],apron);
  yield;
  features();
  rings(k,[[0,1.446,.014,.084,.064],[0,1.504,-.011,.115,.099,knot],
    [0,1.54,-.052,.121,.12,0xbf8a61],[0,1.56,-.058,.115,.119,knot],
    [0,1.615,-.051,.071,.079,knot],[0,1.626,-.052,.029,.037,knot]],10);
  rings(k,[[0,1.407,.078,.031,.022],[0,1.453,.091,.057,.044,knot],
    [0,1.479,.078,.034,.033,knot]],7);
  for(const s of sides)face([0,1.446,.127],[s*.037,1.458,.119],
    [s*.116,1.348,.169],[s*.077,1.311,.161],knot);
  yield;
  // Bind each segment pointing down. The wrist bones hold a soft
  // pad against the glass, short of the horizontal and vertical bars.
  const humerus=.318,forearm=.325;
  for(let i=0;i<2;i++){
    const x=i?.199:-.199,y=1.225,z=-.043;
    joint('upper'+i,x,y,z);
    rings(k,[[x,y-humerus-.031,z,.056,.055],[x,y-humerus+.01,z,.079,.071,edge],
      [x,y-.256,z,.084,.083,0xd6816f],[x,y-.174,z,.071,.076,coral],
      [x,y-.046,z,.088,.085,coral],[x,y+.027,z,.067,.072,coral],
      [x,y+.054,z,.031,.042,coral]],8);
    const f=y-humerus;
    joint('lower'+i,x,f,z);
    rings(k,[[x,f-forearm-.019,z,.029,.035],[x,f-.289,z,.036,.034,skin],
      [x,f-.182,z,.049,.041,skin],[x,f-.083,z,.062,.056,skin],
      [x,f+.012,z,.057,.056,skin],[x,f+.043,z,.031,.03,skin]],8);
    const l=f-forearm;
    joint('hand'+i,x,l,z);
    rings(k,[[x,l-.053,z,.023,.022],[x,l-.009,z-.008,.046,.035,skin],
      [x,l+.056,z-.024,.039,.028,skin],[x,l+.094,z-.03,.033,.013,skin]],7);
    const side=i?-1:1;
    rings(k,[[x+side*.027,l+.002,z-.013,.016,.02],
      [x+side*.047,l+.021,z-.018,.018,.019,skin],
      [x+side*.061,l+.046,z-.031,.012,.012,skin]],6);
    if(i){
      box(x,l+.035,z-.069,.165,.163,.048,0xdde6d8);
      box(x+.027,l-.067,z-.054,.104,.064,.031,0xbac6b7);
    }
    yield;
  }
  return map=>{
    const rig=skinned(T,k,groups,map,'KP Hadan window',new T.Vector3(0,.86,-.113),1.132);
    const {joints:b,root}=rig,arm=reach(T);
    const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    let last=-Infinity;
    const shift=new T.Vector3();
    function move(ms){
      const t=.001*ms,wave=sin(t*2.552),arc=sin(t*1.276);
      const turn=.077*wave+.066,lean=-.064-.029*arc;
      b.trunk.rotation.set(lean,turn,.016*wave,'YXZ');
      const pivot=b.trunk.position;
      const follow=(joint,x,y,z)=>joint.position.set(x,y,z).sub(pivot)
        .applyQuaternion(b.trunk.quaternion).add(pivot);
      follow(b.head,0,1.358,-.045);
      b.head.rotation.set(.074+.151*arc,-.26-.137*wave,.025*arc,'YXZ');
      for(let i=0;i<2;i++){
        const up=b['upper'+i],low=b['lower'+i],hand=b['hand'+i];
        follow(up,i?.199:-.199,1.225,-.043);
        if(i)shift.set(.253+.159*wave,1.381+.217*arc,-.399);
        else shift.set(-.288,1.239,-.441);
        arm(up,low,shift,humerus,forearm,i?.72:-.52,-1,.099);
        hand.position.copy(shift);
      }
      root.updateMatrixWorld(true);
    }
    move(0);
    return {mesh:rig.mesh,pose(now){
      if(still?.matches||now>=last&&now-last<68)return;
      move(now);last=now;
    }};
  };
}

const blocks=[[-18.68,.356,-11.85],[30.38,.608,-11.214],[-84.57,.176,-8.803]];
export function createScenery({T,scene,collider,terrain,sites:[origin]}){
  const {x,y,z,angle}=origin,c=cos(angle*degree),s=sin(angle*degree);
  const world=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const list=[],lit=[],stairs=[],lights=[],wash=[];
  let mesh,resident,job,illuminate,winter,autumn,foliage,linenStart,maizeStart,readSeason,day,gone=false;
  const surface={x0:x-27,z0:z-114,x1:x+54,z1:z+58,
    floor(px,pz){
      if(!mesh)return;
      const a=px-x,b=pz-z,u=c*a+s*b,v=c*b-s*a;
      if(v>14||v< -24)return;
      const h=roofHeight(u,v);
      if(h!=null)return y+h;
      for(const r of stairs){
        if(abs(u-r.x)>stairHalf)continue;
        const t=(v-r.z)*r.s;
        if(t<0||t>=platform+(r.n-1)*run)continue;
        const i=max(0,1+floor((t-platform)/run));
        return y+r.y-i*r.rise;
      }
    }};
  function solid(u,t,v,w,d,h,delta=0){
    const [a,b]=world(u,v);
    list.push(footprint({x:a,y:y-1.13,z:b,angle:angle+delta},w,-d,d,h+t+1.13));
  }
  function* build(ground){
    const kit=workshop(T,height,blank);
    yield* terraces(kit,lit,blocks[0],solid,wash);
    yield* high(kit,lit,blocks[1],solid,true,wash);
    yield* high(kit,lit,blocks[2],solid,false,wash);
    yield* arcade(kit,lit,solid);
    yield* landings(kit,ground,stairs);
    const align=yield* pavement(kit,ground,world);
    yield* walk(kit,ground,solid,lights);
    luggage(kit);
    const firstLeaf=bushes(kit,ground);
    const towels=kit.count;
    yield* laundry(kit);
    const harvest=kit.count;
    yield* maize(kit);
    const finish=yield* tenant(T,workshop(T,height,blank));
    const map=yield* paint(T);
    resident=finish(map);
    const actor=resident.mesh;
    const [u,h,v]=windowSeat,[a,b]=world(u,v);
    actor.position.set(a,y+h,b);actor.rotation.y=-angle*degree;
    actor.updateMatrix();actor.matrixAutoUpdate=false;
    actor.material.alphaHash=false;
    actor.visible=false;
    actor.material.alphaTest=.48;
    mesh=new T.Mesh(kit.finish(),actor.material);
    align(mesh.geometry);
    illuminate=evening(T,mesh,lit,lights,wash,render);
    const {index}=mesh.geometry;
    foliage=index.array.indexOf(firstLeaf);
    linenStart=index.array.indexOf(towels);
    maizeStart=index.array.indexOf(harvest);
    mesh.position.set(x,y,z);
    mesh.name='KP Hadan riverfront';
    mesh.rotation.y=-angle*degree;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);scene.add(actor);collider?.addExtra(list);
  }
  const tx=floor(x/1000),tz=floor(z/1000);
  const ready=Promise.all([0,1,2,3].map(async i=>{
    const a=tx+(i&1),b=tz+(i>>1);
    const tile=await terrain(a,b);
    if(!gone)return plotHeight(a,b,tile);
  })).then(plots=>{
    if(gone)return;
    job=build((u,v)=>{
      const [a,b]=world(u,v);
      return plots[floor(a/1000)-tx+2*(floor(b/1000)-tz)](a,b)-y;
    });
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* tests and preview */ }
  });
  function watch(read,hour,pos,now=performance.now()){
    if(!mesh)return;
    const when=Date.now(),today=floor((when+32400000)/86400000);
    if(read&&(readSeason!==read||today!==day)){
      readSeason=read;day=today;
      const phase=read(when,40.127,5.3).k;
      winter=phase==='bare';autumn=phase==='autumn';
    }
    const light=hour??globalThis.__game?.clockH?.()??12;
    const weather=globalThis.__game?.weather?.mode;
    const dry=!winter&&weather!=='rain'&&weather!=='storm'&&weather!=='snow';
    const g=mesh.geometry;
    const end=winter?foliage:!dry||light<7||light>=18?linenStart:autumn?g.index.count:maizeStart;
    if(g.drawRange.count!==end)g.setDrawRange(0,end);
    const actor=resident.mesh;
    actor.visible=dry&&light>=8&&light<16;
    if(actor.visible&&pos&&(pos.x-actor.position.x)**2+(pos.z-actor.position.z)**2<49**2){
      resident.pose(now);
    }
    illuminate(light);
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();illuminate=null;
    if(mesh){
      collider?.removeExtra(list);
      resident.mesh.skeleton.dispose();
      mesh.material.map.dispose();
      for(const item of [mesh,resident.mesh]){
        scene.remove(item);globalThis.__koopRest?.discard?.(item.geometry);
        item.geometry.dispose();
      }
      mesh.material.dispose();
    }
    mesh=resident=job=null;
  }};
}
