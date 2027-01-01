// Wonju City Hall and Baekun Art Hall. OpenStreetMap contributors
// (ODbL), ways 581720573, 668656922, 581720628 and 581720645.
// +u runs along the office tower towards the car park. +v points
// out to the square. Heights, landscaping and finishes are estimates.
import {addBlob,addBox,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,lathe,outward,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {signText} from './lib/hangul-mesh.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {sin,cos,PI,round,min,max,hypot,floor,ceil,abs}=Math;
const id='wonju-city-hall',name='원주시청',ry=.92445,x=83094,z=24914;
// The theatre and the main entrance sit on one terrace.
// Estimate the transition to the hill from coarse elevation contours.
// Rows span 20 m along v, columns 30 m along u. The two shorter
// rows reach down the park, west of the access road. Leave the
// streets, adjacent halls and fallback terrain at their own levels.
{
  const level=174.6;
  const hillside=[
    [184,183,182,184,189,193,197,198,197],
    [179,179,180,182,185,188,191,191,190],
    [176,175,177,180,182,184,185,186,185],
    [172,171,172,175,177,179,180,180,180],
    [169,167,168,171,173,174,174,174,176],
    [167,164,165,167,169,170,170,171,172],
    [165,162,162,164,167,168,168,169,170],
    [165,161,159,162,165,166,166,166,169],
    [161,159,157,159,163],
    [162,157,154,156,159],
  ];
  const rows=[];
  for(const tx of [82,83])for(const tz of [24,25]){
    const cells=[];
    const i0=tx===82?104:11;
    const j0=tx===82?(tz===24?94:0):(tz===24?93:3);
    const q=j0*105+i0;
    for(let j=0;j<105;j++)for(let i=0;i<105;i++){
      const a=tx*1000+(i-2)*10-x,d=tz*1000+(j-2)*10-z;
      const u=a*cos(ry)-d*sin(ry),v=a*sin(ry)+d*cos(ry);
      // The park continues past the theatre and the last row of pavers.
      // Bring its existing fountains onto a shallow shelf. Taper the bank
      // away from both sides, stopping before the streets around the park.
      const park=u>= -98&&u<= -22&&v>=14&&v<115;
      if(!park&&(u< -98||u>71.5||v< -57||v>57))continue;
      const tower=hypot(max(-42-u,0,u-32),max(0,4-v,v-14));
      const hall=hypot(max(0,-59-u,u+43),max(0,-11-v,v-18));
      const doors=hypot(max(0,6-u,u-31),max(0,13-v,v-26));
      const run=min(tower,hall,doors,max(0,hypot(a,d)-8.5));
      if(!park&&run>54)continue;
      const p=(u+120)/30,s=(v+60)/20,k=floor(p),l=floor(s);
      const at=row=>row[k]+(row[k+1]-row[k])*(p-k);
      const bank=at(hillside[l])*(l+1-s)+at(hillside[l+1])*(s-l);
      const court=(.012*u-.006*v-.032*max(0,-31-u))*min(1,max(0,(hypot(a,d)-8.5)/8));
      const hillsideY=court+max(-.251*run,min(.324*run,bank-level-court));
      // A gentle fall through the basins leaves the lower lips above
      // the paving. Return to the hillside outside the fountain walk.
      const edge=hypot(max(0,-63.75-u,u+42),max(0,42-v,v-78));
      const garden=-5.87-.027*max(-14,min(22,v-56))-.35*edge;
      const unpaved=v>57||run>54;
      const h=park?max(garden,unpaved?bank-level:hillsideY):hillsideY;
      cells.push([j*105+i-q,round(h*10)]);
    }
    if(cells.length)rows.push([tx,tz,q,cells,true,[],[],level]);
  }
  writeLandmarkPads(rows);
}
const rng=mulberry32(581720573);
const skin=civicGlass({seed:668656922,rough:.276,metal:.215});
const {b,lit,setPixel,paint,entrance}=skin;
const {grade,plane,plat,project}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[],far=[];
const deck=1.874,skirt=-15.662,podium=deck+10.421;
const roof=deck+44.762,top=55.875;
const stone=0xe3e4e3,ash=0xb9bfbd,warm=0xded9cc,cream=0xeae9e5;
const silver=0xb9c9cd,steel=0x738693,frame=0x4e636c,dark=0x263841;
const lintel=0xd3dbdc,ink=0x16406b,lagoon=0x377885,sea=0x529498;
const quad=(p,c)=>b.pushQuad(0,...p,c);
const box=(...a)=>addBox(b,...a);
const bar=(p,q,r,c)=>addStrut(b,p,q,r,c);
const slab=(a,d,v,w,h)=>[[a,h,w],[d,h,w],[d,h,v],[a,h,v]];
const panel=(f,a,d,y,h,t)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
const south=(a,d,v)=>wallFrame([d,v],[a,v]);
const north=(a,d,v)=>wallFrame([a,v],[d,v]);
const west=(v,w,u)=>wallFrame([u,w],[u,v]);
const east=(v,w,u)=>wallFrame([u,v],[u,w]);
function wall(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
function mass(P,y,h,c,cap=ash){
  prism(b,P,y,h,c,{bottom:y>skirt,roofHex:cap});
  wall(P,h,y===skirt?undefined:y);
}
function skyline(a,d,v,w,y,h,c){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}

// Glazing for the tower, lobby and theatre shares a material. Reserve
// two strips for entrances and pale tiled cladding. The four upper
// panes and the row of little opening lights reflect the same sky.
const doors=[0,1].map(i=>entrance({left:6+i*132,top:36,leaves:i?8:6,slot:i,glow:.946}));
for(let j=0;j<80;j++)for(let i=0;i<496;i++){
  const g=i%31===0||j%20===0;
  const shade=sin((i/31|0)*2.57+(j/20|0)*5.7)*3+2*rng()-(g?19:0);
  setPixel(i+8,j+74,[227+shade,228+shade,226+shade],[0,0,0]);
}
for(let j=0;j<10;j++)for(let i=0;i<42;i++){
  const m=floor((i+j*2)/4);
  const on=(m*11+j*17)%23<6||rng()<.106,blind=rng()<.207?3+floor(17*rng()):0;
  const light=(m+j)%7<2?[187,211,228]:[238,199,144];
  const blue=1+5*rng(),darken=rng()<.23?11:0;
  for(let k=0;k<34;k++)for(let t=0;t<12;t++){
    const a=i*12+t,v=j*34+k;
    const glint=14*sin(.018*a+.007*v)+6*cos(.051*a-.062*v);
    const hill=v>162+12*sin(a*.032)+9*sin(a*.065)+.04*a;
    const line=!k||!t||k===8||k===17||k===26;
    const opening=k>17&&k<26;
    const shade=glint+(hill?-12:4)+blue+21-.061*v-.62*k-darken+(k<blind?19-5*(k%2):0);
    let rgb=[27+shade*.74,100+shade,118+shade*1.16];
    if(opening)rgb=rgb.map(q=>q*.782);
    if(k>=31)rgb=[24,68+glint*.8,82+glint];
    if(line)rgb=!k||!t?[104,132,142]:[122,149,152];
    const c=!on||line||k>=31?0:k<blind ? .231 : opening ? .593 : k<8 ? .857 : .737;
    setPixel(a+4,v+160,rgb,light.map(q=>q*c));
  }
}
function tile(f,y,h,t=.018){
  // Shorten the repeated strip to leave space for both forecourts.
  const n=ceil(f.L/14.91),m=ceil((h-y)/3.71);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++)
    paint(panel(f,i*f.L/n,(i+1)*f.L/n,y+(h-y)*j/m,y+(h-y)*(j+1)/m,t),
      9,9+max(8,min(373,round(f.L/n*25))),75,75+min(77,max(3,round((h-y)/m*20))));
}
function curtain(f,y,h,n,m,i,j,t=.043){
  paint(panel(f,0,f.L,y,h,t),4+i*12,3+(i+n)*12,160+j*34,159+(j+m)*34);
}
// The taller projecting pane stops short of the right hand edge. The
// blade over it is braced on the setback strip. At both ends of the
// tower two rows of punched windows flank narrow vertical stair lights.
const westEnd=8.292,eastEnd=68.012,back=-12.656,face=6.827;
mass(rect(westEnd,eastEnd,back,face),podium-.331,roof,stone);
skyline(westEnd,eastEnd,back,face,podium-.427,roof,'#6696a3');
const lip=roof-3.497,sill=podium+4.533;
const screen=south(10.647,61.218,face+.527);
const low=south(10.521,63.483,face);
curtain(low,podium+.438,lip-.124,42,8,0,1,.057);
curtain(screen,sill,lip-.782,40,6,0,0,.021);
for(const f of [west(face+.062,face+.527,10.647),east(face+.062,face+.527,61.218)])
  curtain(f,sill,lip-.782,1,6,0,0,.016);
box(10.537,61.327,sill-.143,sill+.018,face+.039,face+.586,frame,0,{bottom:true});
for(let i=0;i<=40;i++){
  const a=screen.L*i/40,w=i===0||i===40 ? .074 : .024;
  rib(b,screen,a-w,a+w,sill+.004,lip-.696,.015,.141,i%8?steel:silver);
}
for(let j=0;j<6;j++){
  const y=sill+(lip-.782-sill)*j/6;
  rib(b,screen,-.048,screen.L+.048,y-.04,y+.036,.031,.079,frame);
  // A few top-hung vents tilt out from the row above the spandrel.
  for(let i=1;i<40;i++)if(rng()<.118){
    const a=i*screen.L/40+.061,d=(i+1)*screen.L/40-.061;
    const k=y+.939,q=y+1.856;
    paint([screen.at(d,k,.327),screen.at(a,k,.327),screen.at(a,q,.102),
      screen.at(d,q,.102)],5+12*i,14+12*i,178+34*(5-j),185+34*(5-j));
    rib(b,screen,a-.026,d+.026,k-.054,k+.025,.108,.361,dark);
    for(const side of [a,d])bar(screen.at(side,k,.33),screen.at(side,q,.103),.031,steel);
  }
}
const crown=south(westEnd,eastEnd,face);
tile(crown,lip+.196,roof-.042);
rib(b,crown,3.139,57.138,lip-.382,lip+.085,.051,1.652,cream);
for(let i=0;i<4;i++){
  const u=3.879+1.225*i;
  bar(crown.at(u,lip-.43,1.465),crown.at(u,lip-2.918,.106),.069,silver);
}
signText(b,(u,y,t)=>[u,y,face+t],'원주시청',21.44,lip+.934,1.657,
  {d:.092,w:.134,gap:.26,hex:ink});
for(const f of [west(back,face,westEnd),east(back,face,eastEnd)]){
  tile(f,podium,roof-.062);
  for(const i of [7.866,10.983]){
    paint(panel(f,i-.542,i+.542,podium+.03,roof-.135,.047),101,109,161,465);
    for(let j=0;j<=7;j++){
      const y=podium+1.134+4.116*j;
      rib(b,f,i-.578,i+.578,y,y+.086,.034,.157,steel);
    }
  }
  for(const u of [3.849,15.73]){
    for(let j=0;j<7;j++){
      const y=podium+.837+4.112*j;
      paint(panel(f,u-1.909,u+1.909,y,y+2.391,.039),
        38+48*j,82+48*j,211+34*j,230+34*j);
      rib(b,f,u-2.054,u+2.054,y+2.39,y+2.551,.021,.345,ash);
      rib(b,f,u-1.994,u+1.994,y-.163,y+.004,.019,.136,steel);
      for(const e of [-1,1])rib(b,f,u+e*1.967-.063,u+e*1.967+.063,
        y-.024,y+2.431,.022,.129,cream);
    }
    for(const d of [-1.517,0,1.517])
      paint(panel(f,u+d-.318,u+d+.318,roof-4.422,roof-2.468,.051),
        244,253,194,215);
  }
}
const service=north(westEnd,eastEnd,back);
const stack=24.293,fire=48.945;
mass(rect(stack,fire,-13.958,back+.224),podium-.239,roof-.109,ash);
for(const [a,d,v]of [[westEnd,stack,back],[fire,eastEnd,back],
  [stack,fire,-13.958]]){
  const f=north(a,d,v);
  tile(f,podium+.057,roof-.172,.023);
  for(let j=0;j<8;j++){
    const y=podium+.408+4.049*j;
    for(let i=0;i<3;i++){
      const s=i*f.L/3+.834,e=(i+1)*f.L/3-.834;
      const col=(i*11+3*j)%32;
      paint(panel(f,s,e,y,y+2.686,.054),4+12*col,3+12*(col+5),162+34*j,191+34*j);
      rib(b,f,s-.104,e+.104,y-.066,y+.069,.027,.179,frame);
    }
  }
}
for(const f of [service,crown])rib(b,f,-.039,f.L+.039,roof-.191,roof-.024,.001,.093,cream);
// Lift overrun, louvres, roof rails and a pair of lightning rods.
mass(rect(25.612,47.816,-9.128,2.139),roof-.228,roof+3.755,stone,warm);
for(const f of [south(25.612,47.816,2.139),north(25.612,47.816,-9.128)]){
  tile(f,roof+.012,roof+3.706);
  for(const a of [2.171,8.291,15.582]){
    quad(panel(f,a,a+3.19,roof+1.225,roof+2.376,.064),dark);
    for(let i=0;i<6;i++){
      const y=roof+1.289+.185*i;
      rib(b,f,a-.024,a+3.214,y,y+.067,.04,.139,steel);
    }
  }
}
for(const u of [32.186,38.793]){
  const h=u<36?top:top-1.313;
  box(u-.246,u+.246,roof+3.635,roof+4.22,-3.725,-3.14,ash);
  box(u-.048,u+.048,roof+4.208,h,-3.482,-3.389,steel);
}
for(const v of [back+.674,face-.532]){
  for(const h of [.523,.997])
    box(westEnd+.469,eastEnd-.469,roof+h,roof+h+.044,v-.032,v+.032,silver);
  for(let k=0;k<24;k++){
    const u=westEnd+.637+2.531*k;
    box(u-.031,u+.031,roof-.041,roof+1.048,v-.029,v+.029,steel);
  }
}
skyline(25.612,47.816,-9.129,2.139,roof-.17,roof+3.713,'#d9dad6');
skyline(32.122,32.25,-3.501,-3.366,roof+3.46,top,'#87969c');
// The long low wing turns away from the tower. Its two slanting
// runs leave a square recess for the main entrance. The last return
// at the east end is backed by the hill and the garage drive.
const main=18.143,front=22.416;
const planWest=[-41.072,5.845],planEast=[71.948,36.085];
const A=[10.113,19.694],B=[26.792,25.423],C=[81.154,2.067];
const lobby=[[-41.176,-21.617],[76.795,-18.315],[76.534,1.922],C,planEast,
  [31.824,25.423],B,[B[0],front],[A[0],front],A,planWest];
mass(lobby,skirt,podium,stone,0x8e9595);
const skylineBands=[[-39.882,75.436,-19.852,7.503],[-21.195,9.468,6.932,14.66],
  [9.172,73.896,6.544,23.035],[41.549,72.623,22.304,30.616]];
for(const [a,d,v,w]of skylineBands)skyline(a,d,v,w,skirt,podium,'#74999f');
const frontage=wallFrame(A,planWest),offices=wallFrame(planEast,[31.824,25.423]);
const end=wallFrame(C,planEast);
function grid(f,y,h,cells,j,depth){
  const k=max(1,round(f.L/1.58));
  curtain(f,y,h,min(42,k),cells,max(0,40-k),j);
  // Thin projecting rails pick up light across the changes of angle.
  for(let i=0;i<=k;i++){
    const a=f.L*i/k,w=i===0||i===k ? .076 : .032;
    rib(b,f,a-w,a+w,y-.011,h+.017,.019,depth,silver);
  }
  for(let i=1;i<cells*4;i++){
    const t=y+i*(h-y)/(cells*4);
    rib(b,f,.016,f.L-.016,t-.028,t+.028,.026,depth-.022,i%4?steel:lintel,{ends:false});
  }
  rib(b,f,-.042,f.L+.042,h,h+.618,.015,.239,cream);
  rib(b,f,.035,f.L-.035,y-.279,y+.013,.019,.157,steel);
}
for(const [f,i]of [[frontage,2],[offices,4],[end,6]]){
  grid(f,deck+.298,podium-.831,2,i,.164);
  tile(f,deck-6.7,deck+.034);
  rib(b,f,-.021,f.L+.021,podium-.177,podium+.074,.011,.147,ash);
}
for(const f of [west(A[1],front,A[0]),west(front,B[1],B[0]),south(B[0],31.824,B[1])])
  grid(f,deck+.255,podium-.848,2,1,.118);
const ridge=wallFrame(lobby[0],lobby[1]);
tile(ridge,deck-1.317,podium-.014);
for(let i=0;i<19;i++){
  const u=16.923+i*5.09;
  paint(panel(ridge,u,u+3.67,podium-2.669,podium-.627,.071),22+17*i,56+17*i,268,294);
  rib(b,ridge,u-.097,u+3.767,podium-.711,podium-.55,.045,.252,ash);
}
const utility=wallFrame(lobby[1],lobby[2]);
tile(utility,deck-2.171,podium-.122);
for(let i=0;i<11;i++)
  rib(b,utility,.826,17.021,podium-2.917+.215*i,podium-2.813+.215*i,.04,.296,steel);
// Use ten spare rows of the glass atlas for the reflected light
// from the canopy fittings. Leave the raised lettering unlit.
for(let j=0;j<10;j++)for(let i=0;i<176;i++){
  const cone=.5-.5*cos(i*8*PI/175);
  const k=(.218+.362*cone**2)*(1-.039*j);
  setPixel(i+168,j+501,[235,234,229],[222*k,203*k,173*k]);
}

// Recessed pairs of glazed doors, both thresholds at deck level.
function vestibule(m,v,span,leaves,slot,text){
  const f=south(m-span/2,m+span/2,v),h=deck+3.227;
  const bay=span/leaves;
  // Include the projecting handles, lettering and transom bars in
  // the camera clearance. A rising boom passes above the door itself.
  viewWalls.push([m-span/2-.531,m+span/2+.531,v-.086,v+.324,deck+.041,deck+5.762]);
  for(let i=0;i<leaves;i++){
    const s=i*bay,d=s+bay;
    doors[slot](panel(f,s+.022,d-.022,deck+.088,h,.049),leaves-1-i);
    for(const a of [s+.061,d-.061])
      rib(b,f,a-.037,a+.037,deck+.04,h+.024,.031,.132,silver);
    for(const [t,w]of [[.102,.108],[1.18,.06],[2.618,.117]])
      rib(b,f,s+.084,d-.084,deck+t-w*.5,deck+t+w*.5,.044,.139,t<.2?frame:lintel);
    const u=(i+(i%2 ? .123 : .877))*bay;
    rib(b,f,u-.023,u+.023,deck+.748,deck+1.543,.186,.238,steel);
    for(const y of [.839,1.466])rib(b,f,u-.02,u+.02,deck+y-.018,deck+y+.018,.108,.198,frame);
    if(i%2===0){
      rib(b,f,d-.218,d+.218,deck+2.731,deck+2.828,.06,.189,dark);
      lit(panel(f,d-.054,d-.023,deck+2.761,deck+2.791,.196),'red');
    }
  }
  const fascia=t=>panel(f,-.354,f.L+.354,h-.019,h+.691,t);
  const p=fascia(.263),q=fascia(.027);
  paint(p,168,343,501,510);
  // Stone returns around all four edges of the lit face.
  quad([p[3],p[2],q[2],q[3]],cream);
  quad([p[1],p[0],q[0],q[1]],cream);
  quad([p[1],q[1],q[2],p[2]],cream);
  quad([p[3],q[3],q[0],p[0]],cream);
  signText(b,(u,y,t)=>[u,y,v+t],text,m,h+.123,.411,{d:.291,w:.123,gap:.391,hex:ink});
  for(const k of [-1,1]){
    const u=m+k*(span*.5+.236);
    mass(rect(u-.208,u+.208,v-.028,v+.247),skirt,h+.623,lintel);
  }
  // Continue the pools of light over the raised mat, steel slats and
  // tactile paving. Keep their heights and the gaps at each door.
  const mark=(a,d,p,q,h,k)=>{
    const col=u=>455+54*(.5+(u-m)/span);
    const row=36+17*slot+5*k;
    paint(slab(a,d,v+p,v+q,deck+h),col(a),col(d),row,row+3);
  };
  for(let i=0;i<leaves;i++){
    const a=m-span*.5+i*bay;
    mark(a+.026,a+bay-.026,.166,1.221,.022,0);
    for(let j=0;j<5;j++){
      const u=a+.104+bay*j/5;
      mark(u,u+.062,.204,1.18,.033,1);
    }
    for(let j=0;j<3;j++){
      const u=a+.064+bay*j/3;
      mark(u,u+bay/3-.048,1.362,1.662,.046,2);
    }
  }
}
vestibule(main,front,8.137,6,0,'원주시청');
const header=deck+6.793;
for(const [a,d]of [[A[0],main-4.442],[main+4.442,B[0]]])
  grid(south(a,d,front),deck+.273,header-.692,1,3,.152);
const upper=south(A[0],B[0],front);
grid(upper,header+.067,podium-.819,1,3,.153);
curtain(south(main-4.491,main+4.491,front),deck+3.934,header-.574,6,1,23,2,.062);
for(let i=0;i<7;i++){
  const u=main+1.493*(i-3);
  box(u-.041,u+.041,deck+3.834,header-.474,front+.048,front+.153,steel);
}
const hood=deck+5.349;
mass(rect(A[0]-.199,B[0]+.19,front+.041,25.821),header-.641,header+.353,cream,ash);
for(const u of [A[0]+.139,B[0]-.124]){
  mass(rect(u-.327,u+.327,front+.051,25.827),skirt,header+.368,cream);
  box(u-.338,u+.338,deck+.022,deck+.471,25.721,25.894,ash);
}
// A long porte cochere runs from the road loop to the flat inner
// roof. The perimeter box beams turn down onto two forked supports.
const noon=42.611;
for(const k of [-1,1]){
  const u=main+k*5.912;
  const v=noon-1.496;
  const P=rect(u-.196,u+.196,v-.242,v+.242);
  mass(P,skirt,hood-.147,steel);
  for(const d of [-1,1])
    bar([u,hood-2.232,v],[u,hood-.137,v+d*1.256],.108,silver);
  box(u-.257,u+.257,-.965,1.075,v-.29,v+.29,frame);
  box(u-.134,u+.134,hood-.287,hood+.156,front+.112,noon,lintel,0,{bottom:true});
  lit([[u-.047,hood-.301,front+.266],[u+.047,hood-.301,front+.266],
    [u+.047,hood-.301,noon-.255],[u-.047,hood-.301,noon-.255]],'warm');
}
const cover=rect(main-6.112,main+6.112,front+.239,noon);
wall(cover,hood+.201,hood-.29);
for(let j=0;j<=10;j++){
  const v=front+.344+j*(noon-front-.461)/10;
  const d=j===10 ? .141 : .062;
  box(main-6.013,main+6.013,hood-.198,hood+.11,v-d,v+d,ash,0,{bottom:true});
}
for(let i=0;i<8;i++){
  const u=main+(i-4)*1.462;
  const d=u+1.454;
  box(u-.039,u+.039,hood-.094,hood+.155,front+.224,noon-.047,silver,0,{bottom:true});
  const P=slab(u,d,front+.238,noon-.157,hood+.063);
  lit(P,i%3?'frost':'sky');
  lit(P.map(([x,y,z])=>[x,y-.108,z]).reverse(),i%3?'shade':'frost');
}
skyline(main-6.112,main+6.112,front,noon,hood-.294,hood+.181,'#86a5ad');
// The round Baekun lobby belongs to the theatre. Its upper drum
// continues above the flat chord of the recessed lower entrance.
const theatre=-51.344,axis=11.428,radius=18.887;
const stage=deck+24.219,fly=deck+27.723;
const ring=deck+18.842,belt=deck+5.849;
const phi=PI/8,segments=48;
const at=(a,r)=>[theatre+r*cos(a),axis+r*sin(a)];
const roundPlan=ellipse(theatre,axis,radius,radius,segments,PI*.5+phi,PI*2.5+phi);
const bay=roundPlan[0][1];
const lower=roundPlan.slice(0,43);
prism(b,lower,skirt,belt,frame,{top:false});
wall(lower,belt);
mass(roundPlan,belt,ring,lagoon,ash);
skyline(-67.614,-35.046,-4.531,25.937,skirt,ring,'#54909d');
skyline(-63.218,-39.11,25.729,29.313,skirt,ring-.329,'#557f92');
for(let i=0;i<segments;i++){
  const p=roundPlan[i],q=roundPlan[(i+1)%segments];
  const f=wallFrame(p,q);
  if(i<17||i>22){
    curtain(f,belt+.144,ring-1.371,2,3,(2*i)%40,3,.038);
    rib(b,f,-.008,.059,belt+.121,ring-.035,.021,.153,steel);
    if(i%4===1){
      rib(b,f,-.26,.26,belt+.866,ring-3.289,.041,.439,lintel);
      rib(b,f,-.215,.215,belt+.974,ring-3.362,.424,.468,cream);
    }
    for(let j=1;j<4;j++){
      const y=belt+.142+j*(ring-belt-1.536)/4;
      rib(b,f,-.022,f.L+.022,y-.049,y+.049,.026,.188,silver,{ends:false});
    }
    quad(panel(f,0,f.L,ring-1.357,ring,.062),cream);
  }
  if(i<42&&(i<15||i>26)){
    curtain(f,deck+.184,belt-.194,2,1,(i*2+10)%40,8,.047);
    rib(b,f,-.018,.057,deck+.146,belt-.068,.038,.133,lintel);
    for(let j=1;j<=2;j++){
      const y=deck+.167+j*1.837;
      rib(b,f,-.018,f.L+.018,y-.031,y+.031,.048,.128,silver,{ends:false});
    }
    rib(b,f,-.031,f.L+.031,deck-.079,deck+.195,.053,.174,ash);
  }
}
const drop=belt-.237;
const hoodPlan=ellipse(theatre,23.027,16.642,10.336,42);
// A pitched camera can graze the hanging lights before the solid
// soffit. Include the bottom of the lights in the overhang.
const downlight=drop-.064,theatreLamps=[];
prism(b,hoodPlan,drop,belt+.13,ash,{bottom:true,roofHex:steel});
wall(hoodPlan,belt+.13,downlight);
lathe(b,theatre,23.027,[[1,drop-.041],[1.012,belt+.102],[1,belt+.168]],lintel,
  {sides:42,sx:16.642,sz:10.336});
for(let i=0;i<13;i++){
  const d=i-6,v=32.974-.04*d*d;
  const u=theatre+d*1.49;
  box(u-.031,u+.031,drop-.061,drop+.012,bay+.157,v,steel,0,{bottom:true});
  if(i%2){
    lit(slab(u-.267,u+.267,bay+.875,bay+1.029,downlight).reverse(),'warm');
    theatreLamps.push(u);
  }
}
vestibule(theatre,bay,11.479,8,1,'백운아트홀');
for(const k of [-1,1]){
  const u=theatre+k*6.79;
  curtain(south(u-.602,u+.602,bay),deck+.171,drop-.136,1,1,7,7,.053);
  const post=ellipse(u,bay+.332,.112,.112,10);
  mass(post,skirt,drop+.071,silver);
}
curtain(south(theatre-6.148,theatre+6.148,bay),deck+3.929,drop-.023,9,1,10,4,.054);
for(let i=0;i<9;i++){
  const u=theatre+(i-4)*1.392;
  box(u-.027,u+.027,deck+3.906,drop-.008,bay+.068,bay+.136,frame);
}
// A thin roof ring cantilevers beyond the upper windows. Keep the
// open strip and the posts between the cap and the white fascia.
const eave=ring+.981;
for(let i=0;i<24;i++){
  const [u,v]=at(PI*i/12,radius-.034);
  box(u-.161,u+.161,ring-.163,eave+.068,v-.163,v+.163,ash);
}
mass(ellipse(theatre,axis,20.989,20.989,segments),eave,eave+.318,cream,stone);
lathe(b,theatre,axis,[[21.032,eave+.291],[20.974,eave+.551],[19.119,eave+.313]],
  [silver,cream],{sides:segments});
for(let i=0;i<24;i++){
  const a=i*PI/12;
  const [u,v]=at(a,18.612),[d,w]=at(a,20.912);
  bar([u,eave-.048,v],[d,eave-.006,w],.053,silver);
}
skyline(-69.218,-33.433,-6.235,28.968,eave,eave+.438,'#e5e5e6');
signText(b,(u,y,t)=>{
  const [p,q]=at(PI*.5-u/radius,radius+t);
  return [p,y,q];
},'백운아트홀',0,ring-1.154,.839,{w:.121,d:.127,gap:.486,hex:ink});
// A solid stage house behind the round lobby. On the west return
// there is a second small roof above the door, not a solid building.
const theatreBlock=[[-73.269,-34.893],[-22.924,-33.727],[-23.047,.351],
  [-39.537,.334],[-39.701,-.135],[-73.227,-.241]];
mass(theatreBlock,skirt,stage,stone,ash);
skyline(-73.102,-23.278,-34.441,-.177,skirt,stage,'#d6d6d1');
const loft=rect(-60.264,-33.779,-26.017,-7.595);
mass(loft,stage-.092,fly,cream,stone);
skyline(-60.264,-33.779,-26.017,-7.595,stage,fly,'#e3e6e4');
for(const [i,f]of [wallFrame(...theatreBlock.slice(0,2)),
    wallFrame(...theatreBlock.slice(1,3)),wallFrame(theatreBlock[5],theatreBlock[0])].entries()){
  tile(f,deck-2.429,stage-.077);
  for(let j=0,n=i===0?7:5;j<n;j++){
    const a=(j+.5)*f.L/n;
    rib(b,f,a-.077,a+.077,deck+.163,stage-.218,.034,.183,ash);
    if(i===0&&j>1&&j<5)continue;
    paint(panel(f,a-.952,a+.951,stage-6.845,stage-5.767,.057),
      14+12*j,35+12*j,331,346);
    rib(b,f,a-1.007,a+1.012,stage-7.032,stage-6.857,.023,.235,steel);
  }
}
const upperStage=south(-67.129,-32.118,-.094);
for(const u of [5.276,11.292,23.178,29.169]){
  quad(panel(upperStage,u-1.224,u+1.224,stage-7.335,stage-5.136,.153),frame);
  for(let j=0;j<9;j++){
    const y=stage-7.203+j*.239;
    rib(b,upperStage,u-1.236,u+1.236,y,y+.084,.147,.263,ash);
  }
}
// A tall glazed stair abuts the drum. Keep the outer approach
// tucked into the service entrance at the stage door.
const stairs=[[-77.082,-11.332],[-68.697,-11.305],[-68.716,23.976],[-70.429,23.992],
  [-70.552,-1.179],[-77.093,-3.166]];
mass(stairs,skirt,deck+15.239,stone,ash);
const staircase=wallFrame(stairs[3],stairs[4]);
grid(staircase,deck+.057,deck+14.37,3,2,.207);
for(const f of [wallFrame(stairs[2],stairs[3]),wallFrame(stairs[4],stairs[5])])
  grid(f,deck+.034,deck+14.183,3,5,.138);
skyline(-74.047,-67.572,-11.134,16.085,skirt,deck+15.19,'#78989e');
const sideDoor=west(-16.226,-11.651,-73.255);
curtain(sideDoor,deck+.064,deck+3.305,4,1,12,4,.15);
const cap=rect(-77.281,-73.097,-16.43,-11.526);
mass(cap,deck+3.398,deck+3.783,steel,ash);
for(const v of [-16.114,-11.803])
  mass(rect(-77.151,-76.905,v-.123,v+.123),skirt,deck+3.411,lintel);

// The LED board faces the forecourt above the planted roof. Paint an
// original view of mountain ridges in the spare strip beside the doors.
function strip(f,a,d,p,q){
  return [[a,p],[a,q],[d,q],[d,p]].map(([u,t])=>{
    const [x,,z]=f.at(u,0,t);
    return [x,z];
  });
}
{
  const a=5.237,d=18.699,y=podium+.484,h=podium+7.372;
  mass(strip(offices,a-.317,d+.317,-2.397,-1.328),podium-.072,h+.254,ash,cream);
  rib(b,offices,a-.246,d+.246,y-.213,h+.169,-1.417,-1.242,frame);
  rib(b,offices,a-.344,d+.344,y-.383,y-.281,-2.311,-1.115,silver);
  for(let i=0;i<64;i++)for(let j=0;j<32;j++){
    const far=13.4+1.53*sin(.36*i)+3.1*sin(.166*i+.73)+.91*cos(.89*i);
    const mid=18.2+2.4*cos(.218*i-.64)+1.36*sin(.46*i);
    const near=21.6+3.75*sin(.127*i+2.36)+1.19*cos(.377*i);
    let c=[97+6.53*j,170+2.29*j,228-2.85*j];
    if(hypot(i-42,j-8.61)<4.37)c=[255,228,157];
    if(j>far)c=[114,158,181];
    if(j>mid)c=[56,124,142];
    if(j>near)c=[30,87,102];
    if(j>22&&abs(i-21-(j-22)*1.17-6.82*sin(.65*j))<.29*(j-21))c=[160,213,225];
    if(j>26.6+1.78*sin(i*.15)+2.05*cos(i*.184+.14))c=[17,64,77];
    setPixel(i+267,j+36,c,c.map(v=>v*.507));
  }
  paint(panel(offices,a,d,y,h,-1.174),267,330,36,67);
  for(let i=0;i<6;i++)
    prism(b,strip(offices,a+i*2.421,a+.085+i*2.421,-2.521,-2.366),y-.12,h+.054,silver);
}
// Dark box edges, lawn, an access walk and clusters of shrubs at the
// two ends of the roof. Keep a service aisle along the tower glazing.
const leaf=[0x567440,0x577a44,0x788f43,0x3b6547,0x94a853,0x689247];
function bush(u,v,y,r,k){
  addBlob(b,{x:u,z:v,y:y+.399*r,rx:1.068*r,ry:.804*r,rz:.883*r,
    hex:leaf[k%leaf.length],jit:.117,sub:0,seed:7411+k*139});
}
function bed(f,a,d,p,q,count,k){
  const plan=strip(f,a,d,p,q);
  mass(plan,podium-.064,podium+.345,steel,0x8da659);
  for(let j=0;j<count;j++){
    const t=(j+.5)/count;
    const s=(j+k)*4.381;
    const r=.962+.237*sin(s)+.112*cos(s*2);
    const [u,,v]=f.at(a+(d-a)*t,0,(p+q)/2+.412*sin(s*1.7));
    bush(u,v,podium+.324,r,k+j);
  }
}
bed(offices,1.268,4.436,-10.274,-2.246,0,0);
bed(offices,5.397,20.511,-10.252,-5.18,9,5);
bed(offices,22.646,39.763,-6.162,-1.213,10,20);
bed(offices,22.645,39.763,-12.041,-8.543,7,37);
bed(frontage,1.364,25.683,-6.432,-1.653,14,46);
bed(frontage,27.656,38.175,-5.468,-1.673,6,62);
for(let i=0;i<5;i++){
  const P=strip(offices,21.361+i*3.949,25.216+i*3.949,-8.318,-6.42);
  prism(b,P,podium-.019,podium+.051,ash,{roofHex:i%3===1?warm:cream});
}

// A pierced stone screen at the car park end. Keep the square
// openings clear through both faces and bridge the walk on the right.
{
  const a=.144,d=16.428,h=deck+5.849;
  const block=(i,j,y,z,c=stone)=>{
    prism(b,strip(offices,i,j,.224,.643),y,z,c,{bottom:y>skirt});
  };
  wall(strip(offices,a,d,.224,.643),h);
  const bottom=deck+.468,step=1.51;
  block(a,d,skirt,bottom);
  const width=(d-a)/8;
  for(let row=0;row<3;row++){
    const z=bottom+row*step,top=z+.646;
    let start=a;
    for(let i=0;i<8;i++){
      const u=a+width*(i+.5);
      block(start,u-.318,z,top);
      start=u+.318;
    }
    block(start,d,z,top);
    block(a,d,top,row===2?h:z+step);
  }
  block(a-.033,d+.039,h,h+.117,ash);
  const exit=wallFrame([81.424,35.109],[71.815,36.137]);
  const pier=(a,d,y,z,c)=>mass(strip(exit,a,d,.128,.617),y,z,c);
  for(const [a,d]of [[.061,1.154],[1.744,2.703],[3.281,4.481]])
    pier(a,d,skirt,h-.953,cream);
  pier(.061,exit.L+.083,h-.953,h,stone);
  prism(b,strip(exit,.019,exit.L+.132,.101,.686),h,h+.124,ash);
}
// Use the same horizontal joints on the level apron and on the sloping
// approaches. Reserve two pale shoulders for the darker drop-off lane.
function paverColor(m,i,j){
  const s=i+4*(floor(j/4)%2),k=floor(s/8),row=floor(j/4);
  const seam=s%8===0||j%4===0;
  let c=[[210,202,191],[184,149,129],[126,137,142]][m];
  const side=min(i,55-i);
  if(m===2){
    if(side<4)c=[216,210,197];
    if(side>5&&side<9)c=[79,99,98];
    if(side===10||side===11)c=[219,205,147];
  }else if(side===1||side===2)c=m===1?[226,214,191]:[144,142,134];
  const t=8.47*cos((k+1)*3.77+row*1.41)+5.63*sin(k*6.11-row*2.417)
    +1.633*sin(i*4+j*5.93)-(seam?30:0);
  return c.map(v=>v+t);
}
for(let m=0;m<2;m++)for(let j=0;j<32;j++)for(let i=0;i<56;i++)
  setPixel(i+337+59*m,j+36,paverColor(m,i,j),[0,0,0]);
function course(m){
  return ([u,p,v],[,t,w],[d,r],[,q])=>{
    // Subdivide both axes equally where the paving twists. The small
    // panels then follow the same diagonal as the two walking surfaces.
    const levelAcross=p===q&&t===r;
    const n=levelAcross?max(1,round((d-u)/7)):2;
    const rows=levelAcross?max(1,round((w-v)/4.25)):n;
    const at=(i,j)=>{
      const a=i/n,b=j/rows;
      const h=a>=b?p+(q-p)*a+(r-q)*b:p+(r-t)*a+(t-p)*b;
      return [u+(d-u)*a,h,v+(w-v)*b];
    };
    for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
      const panel=[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)];
      paint(panel,337+m*59,392+m*59,36,67);
    }
  };
}
// Keep the theatre landing and the turning space under the glass
// roof level. The square falls away to the west and to the road.
// End the outer patches below both the detailed and fallback ground.
const U=[-98.021,-86.55,-77.688,-68.45,-60.5,-43.633,-32.877,-16.297,
  -4.557,8.218,28.245,47.546,64.663,74.138,87.626];
const V=[-23.335,-14.667,-5.492,6.838,16.686,26.782,31.617,36.456,43.481,56.472,69.226];
const D=deck;
const H=[
  [-.473,.126,.869,.67,.58,.48,.33,.11,-.199,-.677,-1.646,-2.316,-3.318,-3.603,-4.063],
  [-1.633,.319,D,D,D,D,D,D,D,.277,-.395,-1.348,-2.333,-2.81,-4.314],
  [-3.298,-.183,D,D,D,D,D,D,D,D,.134,-.316,-1.418,-2.49,-4.552],
  [-5.314,-1.782,1.081,D,D,D,D,D,D,D,D,D,D,-.298,-4.776],
  [-7.231,-3.361,-.517,D,D,D,D,D,D,D,D,D,D,.469,-4.947],
  [-9.613,-5.508,-2.25,.8,D,D,D,D,D,D,D,D,D,.354,-5.227],
  [-10.352,-6.092,-2.987,.314,D,D,D,D,D,D,D,D,D,.214,-5.7],
  [-10.919,-7.021,-3.93,-.717,.398,.398,.47,.924,1.159,1.52,1.52,1.001,.556,-.436,-5.732],
  [-12.221,-8.313,-5.411,-2.693,-1.905,-1.905,-1.694,-1.09,-.597,.167,.167,-.436,-.969,-1.617,-6.383],
  [-13.972,-11.765,-9.842,-7.497,-6.979,-6.767,-6.396,-5.317,-4.341,-3.933,-3.625,-4.066,-4.338,-4.924,-6.877],
  [-15.714,-15.179,-15.077,-14.886,-14.22,-13.609,-13.288,-11.676,-10.694,-9.937,-8.963,-8.591,-8.989,-8.877,-8.155],
];
// Reflections below the glass canopy. Each amber strip follows its
// beam down to the drive. The three brighter roof lights reflect
// between them. Keep the original edge lines along the drop-off lane.
function canopyWash(x,z){
  const d=x-main;
  const fade=max(0,min(1,(z-front+.141)/1.762,(noon+.538-z)/2.31));
  const warm=fade/(1+.837*(Math.abs(d)-5.912)**2)**2;
  let cool=.56;
  for(let i=0;i<8;i+=3)cool+=.53/(1+(d-(i-3.5)*1.462)**2);
  cool*=fade*max(0,min(1,(7.636-Math.abs(d))/2.713));
  return [122*warm+24*cool,85*warm+47*cool,41*warm+73*cool];
}
// Six small lamps sit just in front of the curved hall's door.
function hallWash(x,z){
  let pool=0;
  for(const u of theatreLamps)
    pool+=1/(1+.642*(x-u)**2+.574*(z-bay-.952)**2)**2;
  pool*=max(0,min(1,(z-V[5])/2.1,(V[7]-z)/2.4,
    (x-U[4])/.662,(U[5]-x)/.594));
  return [121*pool,84*pool,46*pool];
}
// The dark mat reflects less light than the brushed metal and the
// pale warning blocks. One strip per finish fits next to the stone.
for(const [slot,m,v,span,wash]of [[0,main,front,8.137,canopyWash],[1,theatre,bay,11.479,hallWash]]){
  for(const [k,p,q,c,level]of [[0,.166,1.221,[78,99,108],.359],
    [1,.204,1.18,[115,134,147],.622],[2,1.362,1.662,[223,171,57],.843]]){
    for(let j=0;j<4;j++)for(let i=0;i<=54;i++){
      const light=wash(m+span*(i/54-.5),v+p+(q-p)*j/3);
      setPixel(455+i,36+17*slot+5*k+j,c,light.map(t=>t*level));
    }
  }
}
// Each rectangle is level across its width. Follow the change of
// slope at the end of the stone apron and again at the crosswalk.
function threshold(a,d,p,q,left,top,height,light,drive=false){
  for(let j=0;j<=height;j++)for(let i=0;i<=55;i++){
    const u=a+(d-a)*i/55,v=p+(q-p)*j/height;
    const course=drive?i:round((v-p)*10)%56;
    const row=drive?round((v-p)*6.5)%32:round((d-u)*4.71)%32;
    const color=paverColor(drive?2:0,course,row);
    setPixel(left+i,top+j,color,light(u,v));
  }
  const at=v=>top+height*(v-p)/(q-p);
  return (A,D,C,B)=>paint([D,C,B,A],left,left+55,at(A[2]),at(D[2]));
}
const lane=threshold(U[9],U[10],V[5],V[8],388,76,75,canopyWash,true);
const lobbyWalk=threshold(U[9],U[10],V[4],V[5],449,76,36,canopyWash);
const theatreWalk=threshold(U[4],U[5],V[5],V[7],449,116,35,hallWash);
const garden=0x84925b,paving=0xc6bfb6,road=0x858b8d,brick=0xb99a88;
for(let j=0;j<V.length-1;j++)for(let i=0;i<U.length-1;i++){
  // The central paving meets the ground just before the first basin.
  // The two strips beside it continue down the hill.
  if(i===4&&j===9)continue;
  const a=H[j],d=H[j+1];
  const c=i===0||i===U.length-2||j<1?garden:
    j<6?paving:i===4?warm:i===9?road:j<9?brick:paving;
  const faced=j>=3&&j<9&&i>=3&&i<13;
  let material=faced?course(c===brick?1:0):c;
  if(i===9&&j>=5&&j<=7)material=lane;
  if(i===9&&j===4)material=lobbyWalk;
  if(i===4&&(j===5||j===6))material=theatreWalk;
  grade(U[i],U[i+1],V[j],V[j+1],[a[i],a[i+1],d[i+1],d[i]],material);
}

// The theatre ramp has pale stone cheeks with inset square lamps.
// Return them along the front to keep the crosswalk open.
for(const k of [-1,1]){
  const u=theatre+k*12.273,w=30.16;
  const a=u-4.294,d=u+4.294;
  mass(rect(a,d,w-.534,w),skirt,deck+1.193,ash);
  box(a-.048,d+.048,deck+1.181,deck+1.285,w-.557,w+.043,cream);
  const f=south(a,d,w);
  for(let i=0;i<8;i++){
    const s=f.L*(i+.5)/8;
    rib(b,f,s-.516,s+.516,deck-.581,deck+1.162,-.046,.022,stone,{ends:false});
    if(i%2===0){
      const h=deck+.692;
      rib(b,f,s-.161,s+.161,h-.167,h+.167,.014,.112,frame);
      lit(panel(f,s-.107,s+.107,h-.108,h+.108,.119),'warm');
    }
  }
  // Recess each urn between the post and the parapet. Keep both the
  // turn from the last door and the crosswalk along the parapet open.
  const x=theatre+k*7.355,z=29.979;
  lathe(b,x,z,[[.292,deck-.128],[.26,deck+.238],[.506,deck+.615],[.478,deck+.726]],
    [0x7f513e,0xc07c4b,0x98694e],{sides:9});
  wall(ellipse(x,z,.504,.504,10),deck+1.164);
  bush(x,z,deck+.691,.496,k+3);
  for(let j=0;j<3;j++){
    const t=j*PI*2/3;
    addBlob(b,{x:x+.283*cos(t),z:z+.283*sin(t),y:deck+1.112,
      rx:.276,ry:.224,rz:.294,sub:0,hex:j===0?0xf1ba40:0xcf523f,seed:j+14});
  }
}
// On the square, leave gaps between the islands for the paths to the
// glass wing. A broad rim doubles as a seat. The last two beds step down
// to meet the grade towards the car park.
const islands=[
  [-27.441,17.412,D],[-21.337,19.626,D],[-13.128,21.773,D],[-5.197,23.562,D],
  [3.107,25.625,D],[32.961,29.165,D],[40.812,36.528,1.242],[49.785,36.716,.946],
];
for(const [k,[u,v,y]]of islands.entries()){
  const a=u-1.897,d=u+1.897;
  const h=y+.482;
  box(a,d,skirt,h-.126,v-.784,v+.784,steel);
  box(a-.066,d+.066,h-.145,h,v-.863,v+.863,0xd3cbc3);
  quad(slab(a+.164,d-.164,v-.612,v+.547,h+.025),0x73593f);
  wall(rect(a-.061,d+.061,v-.854,v+.854),h);
  for(let j=0;j<4;j++)bush(a+.534+.879*j,v-.034,h,.465,k+j);
  const f=south(a,d,v+.805);
  lit(panel(f,1.401,2.393,h-.222,h-.171,.018),'warm');
  const z=v-.072,t=h+3.313+.551*cos(k*4.6);
  bar([u,h-.031,z],[u+.104,t,z],.139,0x5f5042);
  for(const e of [-1,1]){
    bar([u+.066,t-1.466,z],[u+.861*e,t+.116,z+.324*e],.079,0x726148);
    bush(u+.814*e,z+.194*e,t-.338,1.113,k+4+(e>0?0:1));
  }
  bush(u+.226,z,t+.5,1.31,k+2);
}

// A second row of younger trees leads to the sheltered walk. The
// tree grates step down along the lower edge of the eastern apron.
for(const [i,[u,v,y]]of [
  [-27.739,27.813,D],[-20.975,27.681,D],[-12.668,27.673,D],[-5.228,28.53,D],
  [10.04,28.881,D],[32.402,34.788,1.53],[44.476,41.724,.006],
  [52.361,41.724,-.227],[60.248,41.724,-.472],[68.177,41.724,-.828],
].entries()){
  const step=i<5?.143:.246;
  const h=y+step,t=h+2.926+.489*sin(i*3.31);
  box(u-.638,u+.638,y-.363,h,v-.604,v+.604,steel);
  quad(slab(u-.507,u+.507,v-.481,v+.481,h+.013),0x645343);
  wall(rect(u-.638,u+.638,v-.604,v+.604),h);
  wall(rect(u-.144,u+.144,v-.144,v+.144),t+.142,h-.137);
  bar([u,h-.014,v],[u,t,v],.131,0x6e5a46);
  bush(u,v,t-.515,1.257+.109*cos(i*7.371),7+i);
}
// Replace the tower and both roof proxies. Keep the council building
// across the lane and the large parking structure immediately east.
// Keep the row of public fountains in the park, including their
// existing daytime jets and winter shutdown.
const plan=project([[-98.418,-36.728],[88.139,-36.728],[88.139,69.667],
  [-43.96,69.667],[-43.96,56.861],[-60.236,56.861],[-60.236,69.667],[-98.418,69.667]]);
await writeOffice({id,name,title:'Wonju City Hall',gu:'강원 원주시',
  x,z,ry,top,deck,dem:174.6,plan,coll,plat,viewColl,viewWalls,far,
  walls:far.map(()=>0),radius:126,treeRadius:19.84,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Wonju City Hall and Baekun Art Hall. Generated by scripts/gen-wonju-city-hall.mjs. OpenStreetMap contributors (ODbL), ways 581720573, 668656922, 581720628 and 581720645. Estimated heights, paving, hillside transitions, glazing and landscaping. See audit/regional-landmarks/wonju-city-hall.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-53.518,-14.74,28.527,'무대'],[-61.768,9.837,19.12,'서관'],
  [-43.83,10.755,22.92,'백운아트홀'],[-51.663,33.226,15.338,'공연장 정문'],
  [-24.83,-1.63,22.191,'연결동'],[-21.528,19.124,14.116,'서쪽 광장'],
  [14.351,-3.641,23.991,'본관 서쪽'],[40.144,-3.25,24.724,'본관 중앙'],
  [61.234,.477,24.94,'본관 동쪽'],[12.392,19.521,17.728,'중앙 현관'],
  [17.749,36.861,14.482,'차양'],[39.895,21.958,16.227,'동관'],
  [62.836,21.62,17.835,'동관 앞'],
]);
