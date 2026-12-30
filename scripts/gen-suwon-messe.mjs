// Suwon Messe by the western transfer station. OpenStreetMap contributors
// (ODbL), way 837534254. The venue lists two 60 by 77.5 m halls, 12 m
// clear, with a corner omitted from Hall 2. The envelope, roof, entrances
// and exterior grades are estimates. The halls are closed to the street.
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,flat,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {signText} from './lib/hangul-mesh.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {PI,sin,cos,hypot,max,min,abs,floor,round,exp}=Math;
const id='suwon-messe',name='수원메쎄',x=1704,z=33245,ry=-.343603;
const random=mulberry32(837534254);
const skin=civicGlass({seed:837534256,base:[67,91,98],rough:.318,metal:.17,
  amber:[[156,58,28],[253,217,168]]});
const {b,paint,lit,setPixel,entrance}=skin;
const {grade,plat,project}=civicGrade(b,ry);
const skirt=-8.515,deck=.682,top=18.268;
const {coll,viewColl,far,wall,body,block,distant,box,bar,quad,panel,up,
  front,back,left,right,lampText,doorBanks}=conventionKit(skin,ry,skirt);
const shade=0x353c3f,iron=0x303335,lead=0x595e61,rim=0x85888b;
const zinc=0xa8a9a5,pearl=0xf0efe9,silver=0xd2d6d4,silk=0xe2dcd5;
const red=0xaa4e27,brass=0xbd8256,slate=0x625f5c,paving=0xb3aea8;
const west=-61.126,east=60.946,road=-46.049,jog=-43.278;
const south=46.674,cross=28.461,turn=-13.713;
const low=6.493,course=8.118,eave=17.615;

// Anchor the end doors and both front entrances to the same
// sample. On the west the ground slopes down towards the car park.
// Leave the raised transfer road and the foundations of both
// neighbours alone. In row 33 the mall projects into the forecourt.
{
  const entry=27*105+72,cells=[];
  const rows=[
    [70,71],[67,74],[67,76],[67,75],[67,76],[66,77],[65,77],[64,78],
    [64,78],[64,78],[63,79],[63,79],[65,79],[68,79],[71,78],[77,78],
  ];
  for(const [n,[first,last]]of rows.entries()){
    const j=19+n;
    for(let i=first;i<=last;i++){
      const k=j*105+i;
      if(k===entry||j===33&&i>=73&&i<=75)continue;
      const a=1000+(i-2)*10-x,d=33000+(j-2)*10-z;
      const u=a*cos(ry)-d*sin(ry),v=a*sin(ry)+d*cos(ry);
      const h=.18-.108*max(0,-u-55)-.032*max(0,v-53)-.03*max(0,-v-49);
      cells.push([k-entry,round(h*10)]);
    }
  }
  // Three high terrain samples project through the foot of the
  // clipped corner. Taper the verge up towards the station. Only
  // lower elevated samples where a tile has data. Keep lower ground
  // and the offline map as they were. The bench is 20 cm above entry.
  const bench=26*105+71;
  const verge=[[25*105+78-bench,8],[27*105+79-bench,19],[28*105+79-bench,33]];
  writeLandmarkPads([[1,33,entry,cells],[1,33,bench,verge,1,[],[],null,[],1]]);
}

// A narrow lobby behind the long wall. The horizontal blinds on
// the upper lights end above a row of clear ground floor windows.
const paneWidth=31,span=16;
for(let k=0;k<span;k++){
  const closed=k===4||k===11,leaf=k%4===2;
  const level=closed?.116:.71+.131*random();
  const glass=leaf?[218,187,148]:[211,204,183];
  for(let i=0;i<paneWidth;i++)for(let j=0;j<113;j++){
    const a=(k+i/paneWidth)/span,t=j/112;
    const mullion=i===0||i===30||j===0||j===27||j===61||j===62||j>109;
    const bevel=i<=2||i===28||j===26||j===60;
    const line=abs((3*a+.52*t)%1-.388);
    const post=line<.045&&j>16,strip=line<.066;
    const lintel=j>14&&j<21&&i>3&&i<28;
    const gap=j>26&&j<31||j>61&&j<66;
    const rail=j===81||j===82||j===92;
    const tree=t>.453+.163*sin(21*a)+.076*cos(118*a)&&sin(18*a)>.19;
    const k1=37*(1-t)+9*sin(19*a)+13*cos(7*a-1.5*t)-17*post-9*strip-
      16*closed-14*tree+7*bevel-15*rail-8*gap+9*lintel;
    const c=tree?[52+k1,78+k1,76+k1]:[36+k1,67+k1,77+k1];
    const lamp=lintel?1.022:post?.051:rail?.138:gap?.122:
      level*(t<.18?.267:t<.56?.721:t<.745?.857:.52);
    setPixel(7+paneWidth*k+i,35+j,mullion?[39,43,44]:c,
      mullion?[3,4,5]:glass.map(g=>g*lamp));
  }
}
function glassWall(f,a,d,n,shift,bottom=deck-.193,high=low-.152,t=.021){
  for(let i=0;i<n;){
    const k=(i+shift)%span,count=min(n-i,span-k);
    const u=a+i*(d-a)/n,w=a+(i+count)*(d-a)/n;
    paint(panel(f,u,w,bottom,high,t),7+paneWidth*(span-k-count),6+paneWidth*(span-k),35,147);
    i+=count;
  }
}
const doors=Array.from({length:4},(_,slot)=>entrance({
  left:6+125*slot,top:157,leaves:4,slot,glow:[.885,.933,.793,.641][slot]}));
const bank=doorBanks(doors,{iron,rim,pearl,silver});

// Four courses of sheet metal and folded aluminium. Each panel
// has a different seam and the light grazes the parapet downwards.
// The blank part of the long side is the back of the exhibition hall.
for(let k=0;k<4;k++)for(let j=0;j<128;j++)for(let i=0;i<120;i++){
  const u=i/120,v=j/128;
  const recessed=i%12===0||j%16===0;
  const highlight=i%12===1||j%16===1;
  const horizontal=k===0||k===3;
  const seam=horizontal?j%4===0:i%6===0;
  const fold=horizontal?j%4===1:i%6===1;
  const surface=4*cos(2.814*floor(i/12)+1.611*floor(j/16))+3*sin(19*u+13*v);
  const slope=(seam?-15:fold?8:0)+(recessed?-21:highlight?10:0)+surface;
  const c=[[193,187,176],[201,204,199],[177,89,45],[68,70,71]][k];
  const mood=k===2?.354:k===0?.174:k===1?.131:.043;
  const warm=exp(-5.81*v)*.439+exp(-4.13*(1-v))*.146;
  const value=c.map(a=>a+slope+9*(1-v));
  const power=(seam?.61:recessed?.46:1)*(mood+warm);
  setPixel(7+k*126+i,201+j,value,[213*power,152*power,87*power]);
}
function sheet(f,a,d,y,h,k=0,t=.019){
  const count=max(1,round((d-a)/1.542)),x=7+126*k;
  for(let i=0;i<count;i+=10){
    const p=a+(d-a)*i/count,j=min(10,count-i),q=a+(d-a)*(i+j)/count;
    paint(panel(f,p,q,y,h,t),x,x+12*j-1,201,328);
  }
}

// The service wall steps back between the two stair cores. Leave
// the actual chamfer at the road corner, including on the far model.
const shell=[
  [west,road],[-50.487,road],[-50.487,jog],[19.633,jog],[19.633,road],
  [cross,road],[east,turn],[east,south],[west,south],
];
body(shell,skirt,eave-.591,shade,zinc);
const rear=back(-50.487,19.633,jog);
const lobby=front(west,east,south),eastEnd=right(turn,south,east),lot=left(road,south,west);
const slant=wallFrame([cross,road],[east,turn]);
distant(west,east,turn,south,.071,top,0xd3ccc1);
distant(west,cross,jog,turn,.125,17.395,0xb8b9b7);
for(let k=0;k<4;k++){
  const a=turn-(turn-road)*(k+1)/4,d=turn-(turn-road)*k/4;
  distant(cross,cross+(east-cross)*(3.61-k)/4,a,d,.178,17.593,0xcccbc6);
}

// A thin cap of the same depth runs past the clipped corner. The
// band below it is lit on the two sides facing the transfer station.
for(let i=0;i<shell.length;i++){
  const frame=wallFrame(shell[i],shell[(i+1)%shell.length]),n=frame.L;
  const bright=i===5||i===6||i===7;
  const reveal=bright?low:course;
  const base=bright?0:1;
  sheet(frame,0,n,reveal,eave-.361,base,.032);
  rib(b,frame,.017,n-.017,eave-.454,eave+.094,-.137,.234,bright?silk:silver);
  if(bright){
    lit(panel(frame,.068,n-.068,eave-.567,eave-.481,.087),'warm');
    rib(b,frame,.013,n-.013,low-.189,low+.075,-.057,.265,lead);
    lit(panel(frame,.096,n-.096,low-.145,low-.043,.274),'warm');
  }else{
    rib(b,frame,.022,n-.022,course-.135,course+.132,-.108,.097,rim);
  }
  rib(b,frame,.032,n-.032,eave+.073,eave+.274,-.094,.284,pearl);
}

// Above the doors the lower row of windows is continuous. The
// biggest mullions follow the 12 m half bays in the floor plan.
glassWall(lobby,0,lobby.L,84,3);
for(let k=0;k<=10;k++){
  const a=east-60+12*k;
  const ironwork=k>0&&k<10;
  if(ironwork&&k!==3&&k!==4&&k!==6&&k!==7){
    rib(b,lobby,a-.161,a+.161,deck-.106,low-.164,-.026,.212,shade);
    quad(panel(lobby,a-.053,a+.053,deck+.368,low-.352,.217),zinc);
  }
}
for(let k=0;k<5;k++){
  const a=east-60+24*k;
  for(let j=1;j<10;j++){
    const u=a+2.4*j;
    if(j===5)continue;
    rib(b,lobby,u-.033,u+.033,low+.113,eave-.633,-.041,.128,k%2?zinc:rim);
  }
  rib(b,lobby,a-.103,a+.103,low+.083,eave-.612,-.018,.189,pearl);
}

// Turn the two lower wings in towards their doors. In the east
// wing a bank of folded orange blades stands proud of the facade.
// The dark wall below the chamfer meets the rising road verge.
sheet(slant,0,slant.L,skirt+.412,low-.251,3);
sheet(eastEnd,0,25.878,skirt+.338,low-.264,3);
sheet(lot,14.242,lot.L,-1.316,course-.144,1);
sheet(lot,14.262,lot.L,skirt+.029,-1.331,3);
// Downpipes and intake grilles above the low retaining wall
// beside the car park. End each one on the wall side of the path.
rib(b,lot,14.387,lot.L-.072,-1.531,.384,-.033,.079,slate);
rib(b,lot,14.381,lot.L-.076,.365,.481,-.061,.133,rim);
for(let k=0;k<7;k++){
  const a=16.128+k*12.371;
  const at=(h,t)=>lot.at(a,h,t);
  bar(at(.269,.173),at(course-.338,.173),.092,lead);
  bar(at(course-.338,.173),at(course+.217,.264),.093,zinc);
  bar(at(course+.217,.264),at(eave-.254,.264),.098,rim);
  bar(at(eave-.254,.264),at(eave-.072,.063),.103,silver);
  rib(b,lot,a-.226,a+.226,-.858,.582,-.017,.307,iron);
  for(let j=0;j<5;j++){
    const y=1.289+3.314*j;
    rib(b,lot,a-.147,a+.147,y,y+.134,-.037,j<3?.289:.387,silver);
  }
  wall(strip(lot,a-.239,a+.239,-.071,.393),eave+.063);
  if(k===6||k===3)continue;
  const c=a+3.264;
  for(let j=0;j<2;j++){
    const u=c+j*2.814;
    rib(b,lot,u,u+2.633,4.314,6.452,-.071,.138,iron);
    for(let n=0;n<10;n++){
      const y=4.431+n*.196;
      quad([lot.at(u+2.543,y,.253),lot.at(u+.084,y,.253),
        lot.at(u+.084,y+.129,.144),lot.at(u+2.543,y+.129,.144)],zinc);
    }
    rib(b,lot,u+1.253,u+1.326,4.343,6.446,.142,.271,rim);
  }
  wall(strip(lot,c-.014,c+5.46,-.051,.306),6.493,4.233);
}
glassWall(eastEnd,25.856,eastEnd.L,24,7);
glassWall(lot,0,14.241,10,0);
sheet(lot,.051,14.205,low-.213,course-.134,2,.037);
// The wash behind the folds catches one edge and falls away
// towards the recess. The copper and amber use the same UVs.
for(let k=0;k<4;k++)for(let i=0;i<28;i++)for(let j=0;j<32;j++){
  const t=i/27,v=j/31;
  const edge=j===0||j===31||i===0;
  const r=.628+.472*t-.306*edge+.047*(k%3);
  const c=k?[181,96,43]:[189,82,37];
  const glow=(.69+.43*t-.43*edge)*(.735+.632*exp(-6*v)+.301*v*v);
  setPixel(6+30*k+i,475+j,c.map(x=>x*r),[163,79,29].map(x=>x*glow));
}
for(const [f,a,d]of [[eastEnd,26.317,51.964],[lobby,90.131,111.301]]){
  const n=round((d-a)/.443);
  rib(b,f,a-.225,d+.225,low-.035,eave-1.914,.084,.254,red);
  for(let j=0;j<n;j++){
    const u=a+j*(d-a)/n;
    const r=u+(d-a)/n;
    const y=low+.139,h=eave-2.153;
    const edge=.581+.063*sin(PI*j/n);
    const p=f.at(u,y,edge),q=f.at(r,y,.257);
    const P=f.at(u,h,edge),Q=f.at(r,h,.257);
    const x=6+30*(j%4);
    paint([q,p,P,Q],x,x+27,475,506);
    quad([p,f.at(u,y,.251),f.at(u,h,.251),P],0x833818);
  }
  rib(b,f,a-.242,d+.251,eave-2.181,eave-1.917,.117,.735,slate);
  rib(b,f,a-.286,d+.256,low-.089,low+.173,.121,.794,brass);
}
// Opaque faces in sunlight, warm white channel letters after dark.
// These are plain Korean letters on both approaches to the station.
function nameAt(f,m,y,d,size){
  const [a,,v]=f.at(0,0,0),[q,,w]=f.at(0,0,.147);
  const inside=([x,h,z])=>[x+a-q,h,z+v-w];
  for(let i=0;i<2;i++){
    const letter={
      pushQuad(_bucket,a,b,c,d){
        const points=[a,b,c,d];
        lit(points,i?'lobby':'amber');
        for(let j=0;j<4;j++){
          const A=points[j],B=points[(j+1)%4];
          quad([B,A,inside(A),inside(B)],i?iron:0x75341f);
        }
        return true;
      },
    };
    signText(letter,(p,h,t)=>f.at(m-p,h,d+t),name.slice(2*i,2*i+2),
      (2*i-1)*1.114*size,y-size*.5,size,{w:.113,d:.037,gap:.194});
  }
}
nameAt(eastEnd,13.724,12.662,.248,3.537);
nameAt(lobby,21.491,12.292,.469,3.854);

// Both pairs of automatic doors have a common vestibule. Model
// the short glass returns too. The overhead limit starts just below
// the fascia so the camera cannot rise into the leading edge.
function strip(f,a,d,v,w){
  return [[a,v],[d,v],[d,w],[a,w]].map(([u,t])=>{
    const [x,,z]=f.at(u,0,t);return [x,z];
  });
}
const digits=[
  [[.332,.757,.868,1],[.61,.757,.135,.868],[.226,.984,0,.135]],
  [[.098,.969,.875,1],[.827,.969,.563,.875],[.098,.969,.438,.563],
   [.098,.241,.125,.438],[.098,.969,0,.125]],
];
function entranceNumber(f,u,y,t,k){
  for(const [x,w,b,h]of digits[k])lit(panel(f,u-w*.896,u-x*.896,y+b,y+h,t),'white');
}
for(let k=0;k<2;k++){
  const centre=k?18.045:-18.045,m=east-centre,nose=1.762;
  body(strip(lobby,m-5.172,m+5.172,-.519,nose),skirt,5.339,shade);
  for(const side of [-1,1]){
    const jamb=m+side*4.948;
    rib(b,lobby,jamb-.099,jamb+.099,deck-.084,4.087,nose-.018,nose+.342,silver);
    const end=centre-side*5.174;
    const f=side<0?right(south,south+nose,end):left(south,south+nose,end);
    glassWall(f,0,nose,2,k*5+1,deck+.133,4.042);
    bank(lobby,m+side*2.377,4.298,deck,k+(side===1?2:0),nose);
  }
  rib(b,lobby,m-5.671,m+5.671,4.048,5.321,.202,nose+.357,iron);
  rib(b,lobby,m-5.824,m+5.824,5.287,5.569,.142,2.614,pearl);
  wall(strip(lobby,m-5.849,m+5.849,.104,2.655),5.607,3.901);
  lampText('전시장',(u,h,t)=>lobby.at(m+.52-u,h,nose+.39+t),0,4.287,.752);
  entranceNumber(lobby,m-.989,4.181,nose+.442,k);
  for(const u of [m-3.682,m+3.682])
    lit(panel(lobby,u-.981,u+.981,4.527,4.593,nose+.39),'warm');
}
// Shorter glass lobbies also open onto the parking side and the
// walk to the station at opposite ends of the same concourse.
for(const [f,m,k]of [[eastEnd,43.672-turn,1],[lot,south-43.672,0]]){
  bank(f,m,3.736,deck,k,.087);
  rib(b,f,m-2.353,m+2.353,4.138,4.528,-.074,1.417,silk);
  wall(strip(f,m-2.37,m+2.37,-.071,1.598),4.571,3.992);
  lit(panel(f,m-1.428,m+1.428,4.226,4.287,1.441),'warm');
}

// Loading docks face the lane behind the exhibition floor. Leave
// the walls of both stairwells projecting 2.77 m past the loading doors.
for(const index of [0,1,3,4]){
  const f=wallFrame(shell[index],shell[index+1]);
  sheet(f,0,f.L,skirt+.483,course-.159,1);
  if(index===1||index===3)continue;
  const w=f.L/2;
  rib(b,f,w-1.457,w+1.457,deck-.873,deck+2.971,.047,.193,lead);
  for(let i=0;i<2;i++){
    const m=w-.629+1.258*i;
    rib(b,f,m-.608,m+.608,deck-.736,deck+2.814,.193,.237,zinc);
    quad(panel(f,m-.427,m+.427,deck+.842,deck+1.781,.248),shade);
    const q=m+(i?-1:1)*.466;
    rib(b,f,q-.029,q+.029,deck+.663,deck+1.204,.219,.29,iron);
  }
  lit(panel(f,w-.863,w+.863,deck+3.083,deck+3.187,.087),'white');
}
// A separate shutter slat, window strip and rail for each bay.
sheet(rear,0,rear.L,skirt+.514,course-.163,1);
for(let i=0;i<121;i++)for(let j=0;j<116;j++){
  const edge=j%4===0?-24:j%4===1?14:0;
  const joint=i===0||i===120;
  const q=151+edge+9*cos(i*.19)-9*(j/116);
  const window=j>68&&j<80&&i>9&&i<111&&(i-10)%17<14;
  const c=window?[47,60,62]:joint?[89,91,94]:[q-8,q,q+2];
  const wash=exp(-2.314*j/116)*max(.072,.876-.774*Math.pow((i-60)/60,2));
  setPixel(4+i,352+j,c,window?[76,61,38]:[6+73*wash,8+59*wash,9+43*wash]);
}
for(const [u,k]of [[-28.743,0],[4.417,1]]){
  const m=u+50.487;
  rib(b,rear,m-3.431,m+3.431,deck-.419,6.743,.031,.239,iron);
  paint(panel(rear,m-3.2,m+3.2,deck-.064,6.477,.253),4,124,352,467);
  wall(strip(rear,m-3.439,m+3.439,-.061,.269),6.751);
  for(const side of [-1,1]){
    const a=m+side*3.767;
    rib(b,rear,a-.246,a+.246,deck-.153,deck+1.377,.017,.928,iron);
    wall(strip(rear,a-.251,a+.251,-.089,.966),deck+1.428);
    for(let j=0;j<3;j++)quad(panel(rear,a-.238,a+.238,deck+.152+j*.422,deck+.352+j*.422,.939),0xebab28);
    const p=m+side*2.496;
    rib(b,rear,p-.101,p+.101,6.783,7.823,.03,1.736,lead);
  }
  rib(b,rear,m-3.851,m+3.851,6.937,7.174,.086,2.362,zinc);
  wall(strip(rear,m-3.879,m+3.879,-.096,2.429),7.872,6.692);
  lit(panel(rear,m-2.168,m+2.168,6.822,6.893,.283),'white');
  for(const j of [-1,1]){
    const x=u+j*1.845;
    box(x-.886,x+.886,6.834,6.954,jog-1.793,jog-1.356,lead);
    lit(up(x-.813,x+.813,jog-1.714,jog-1.426,6.827).reverse(),'warm');
  }
  rib(b,rear,m-5.985,m-4.227,deck+2.456,deck+4.322,.062,.171,shade);
  entranceNumber(rear,m-4.686,deck+2.927,.195,k);
}

// The exhibition roofs sit behind a narrow parapet. Step the
// service line in at the corner rather than continuing over the road.
const base=eave-.591;
for(let j=0;j<150;j++)for(let i=0;i<148;i++){
  const y=j/150,x=i/148;
  const joint=i%12===0||i%12===1;
  const seam=j%24===0;
  const q=169+12*sin(x*11+y*.471)-23*joint+18*(i%12===2)-14*seam+2*cos(j*7.315+i*19.74);
  setPixel(352+i,343+j,[q-4,q,q+5],[2,3,5]);
}
const roofU=-59.847,roofV=-41.973;
for(let i=0;i<10;i++){
  const a=roofU+11.928*i,d=a+11.928;
  const edge=min(1,max(0,(d-22.378)/37.42));
  const v=max(roofV,road+d-cross+2.198);
  const n=round((44.926-v)/12.513);
  for(let j=0;j<n;j++){
    const p=v+j*(44.926-v)/n,t=v+(j+1)*(44.926-v)/n;
    paint(up(a,d,p,t,base+.026),352,499,343,492);
  }
  // Long raised light wells cast a separate shadow over the ribs.
  for(let j=0;j<3;j++){
    const t=-31.973+25.857*j,p=t+17.691;
    if(t<v+.827)continue;
    const x=a+(i%2?3.273:7.465);
    const width=1.668-.27*edge;
    const cap=base+.673-.136*edge;
    box(x,x+width,base-.019,base+.343,t,p,lead);
    const left=x+.078,right=x+width-.078;
    const mid=(left+right)/2;
    for(const u of [left,right]){
      const A=[u,base+.343,t],B=[u,base+.343,p],D=[mid,cap,t],C=[mid,cap,p];
      const coords=[A,B,C,D];
      quad(u===left?coords:coords.reverse(),u===left?0x739098:0x94aab4);
    }
    b.pushTri(0,[left,base+.343,t],[mid,cap,t],[right,base+.343,t],zinc);
    b.pushTri(0,[right,base+.343,p],[mid,cap,p],[left,base+.343,p],zinc);
    box(mid-.072,mid+.072,cap-.068,cap+.072,t-.041,p+.046,pearl);
    for(let s=0;s<=6;s++){
      const z=t+(p-t)*s/6;
      for(const u of [left,right])bar([u,base+.329,z],[mid,cap+.019,z],.043,silver);
    }
  }
}
for(let i=0;i<shell.length;i++){
  const f=wallFrame(shell[i],shell[(i+1)%shell.length]);
  rib(b,f,.035,f.L-.035,base-.072,eave+.116,-.278,-.033,zinc);
}

// Along the western service strip alternating exhaust grilles
// and pale louvred walls are just visible above the parapet.
for(let i=0;i<7;i++){
  const v=-37.683+i*10.713;
  const topY=i===1?top-.025:top-.118;
  box(-58.914,-56.277,base-.02,topY,v,v+4.666,silver);
  for(let j=0;j<2;j++){
    const p=-57.594,q=v+1.275+j*2.139;
    const ring=ellipse(p,q,.926,.926,16);
    flat(b,ring,topY+.008,lead);
    flat(b,ellipse(p,q,.598,.598,12),topY+.018,iron);
    flat(b,ellipse(p,q,.191,.191,8),topY+.025,rim);
    for(let k=0;k<6;k++){
      const a=k*PI/3;
      const point=(r,t)=>[p+sin(a+t)*r,topY+.022,q+cos(a+t)*r];
      quad([point(.172,0),point(.743,.21),point(.671,.702),point(.176,.61)],slate);
    }
  }
  const f=right(v,v+4.666,-56.253);
  for(let j=0;j<4;j++){
    const u=base+.192+j*.231;
    quad(panel(f,.132,4.534,u,u+.127),lead);
  }
}

// Flagstones on the lobby side, warm light below the vestibules
// and two lanes of darker concrete at the loading doors.
for(let k=0;k<3;k++)for(let i=0;i<96;i++)for(let j=0;j<(k===2?67:100);j++){
  const x=floor(i/8),z=floor(j/10);
  const h=k===2?6:20;
  const cut=i%8===0||j%10===0;
  const light=k===1?exp(-4.179*((i/96-.5)**2+1.273*(j/100-.519)**2)):0;
  const t=(cut?-h:0)+4.3*sin(2.147*x+.841*z)+2.914*sin(i*7.45+j*16.5);
  const c=k===2?[131,132,130]:[187,184,179];
  const work=k===2?cos((i/96-.5)*PI)**2*exp(-4.186*(j/67-.18)**2):0;
  setPixel(137+(k%2)*101+i,(k===2?439:335)+j,c.map(a=>a+t),
    [6+71*light+39*work,6+39*light+32*work,6+12*light+21*work]);
}
function ground(a,d,v,w,mode=0){
  const n=max(1,round((d-a)/7.81)),m=max(1,round((w-v)/8.11));
  grade(a,d,v,w,deck,()=>{
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const A=a+i*(d-a)/n,D=a+(i+1)*(d-a)/n;
      const V=v+j*(w-v)/m,W=v+(j+1)*(w-v)/m;
      const lit=abs(abs((A+D)/2)-18.045)<6.38||abs(abs((A+D)/2)-62.117)<3.118;
      const x=mode===2?137:lit?238:137;
      const y=mode===2?439:335;
      paint(up(A,D,V,W,deck),x,x+95,y,y+(mode===2?66:99));
    }
  });
}
const lotEdge=-66.499,stationEdge=68.663;
const start=39.185,end=52.317,stop=60.613;
ground(lotEdge,stationEdge,start,end);
// At both ends of the frontage, turn the apron down in two
// directions. End the paving below the DEM in all stream modes.
const lip=-1.987,drop=-4.921;
grade(lotEdge,stationEdge,end,stop,[deck,deck,lip,lip],paving);
grade(-86.941,lotEdge,start,end,[drop,deck,deck,drop],paving);
grade(-86.941,lotEdge,end,stop,[drop,deck,lip,drop],paving);
grade(-86.941,lotEdge,19.61,start,[drop,drop,deck,drop],paving);
grade(lotEdge,-59.809,19.61,start,[drop,drop,deck,deck],paving);
grade(stationEdge,79.731,start,end,[deck,lip,lip,deck],paving);
grade(stationEdge,79.731,end,stop,[deck,lip,lip,lip],paving);
grade(stationEdge,79.731,17.387,start,[lip,lip,lip,deck],paving);
grade(59.694,stationEdge,17.387,start,[lip,lip,deck,deck],paving);
for(let i=0;i<96;i++)for(let j=0;j<14;j++)
  setPixel(241+i,490+j,[242,186,59],[85,54,12]);
for(const u of [-28.743,4.417]){
  ground(u-5.718,u+5.718,-51.314,-43.072,2);
  grade(u-5.718,u+5.718,-59.211,-51.314,[-.932,-.932,deck,deck],slate);
  for(const side of [-1,1]){
    const edge=u+5.718*side;
    const a=side<0?edge-5.143:edge,d=a+5.143;
    const y=side<0?[-.932,deck,deck,-.932]:[deck,-.932,-.932,deck];
    grade(a,d,-51.314,-43.072,y,slate);
    grade(a,d,-59.211,-51.314,[-.932,-.932,y[1],y[0]],slate);
    const guide=u+side*3.103;
    for(let j=0;j<3;j++){
      const t=-50.985+2.568*j;
      paint(up(guide-.074,guide+.074,t,t+1.934,deck+.032),252,324,493,501);
    }
  }
}

// The two front doors share a guidance strip. At each end a
// shorter strip meets the side door. Size and layout are estimates.
// Keep these within the level apron, including the stop tiles.
for(let k=0;k<3;k++)for(let i=0;i<96;i++)for(let j=0;j<10;j++){
  const seam=j===0||j===9||i%10===0;
  const raised=(j%3===1||j%3===2)&&(k===0||i%10%3!==0);
  const grooves=k===2&&i%3===0;
  const v=seam?-35:raised?19:-8;
  const q=grooves?54:66+v*.4;
  const rgb=k===2?[q-8,q,q+2]:[211+v,154+v,46+v];
  const power=seam?.53:raised?.918:.72;
  setPixel(241+i,442+k*16+j,rgb,(k===2?[12,9,5]:[86,42,9]).map(c=>c*power));
}
function guide(f,m,offset,paired){
  function tile(a,d,v,w,k,turn=false){
    const at=(u,t)=>f.at(m+u,deck+.033,offset+t);
    const p=[at(a,v),at(d,v),at(d,w),at(a,w)];
    if(turn)p.push(p.shift());
    const n=min(9,max(1,round((turn?w-v:d-a)/.356))),y=442+k*16;
    paint(p,241,240+n*10,y,y+9);
  }
  for(const c of paired?[-2.377,2.377]:[0]){
    const width=paired?2.182:1.923;
    for(const dx of [-width,0])tile(c+dx,c+dx+width,.681,1.217,2);
    tile(c-1.132,c+1.132,1.263,1.634,1);
    tile(c-.183,c+.183,1.634,2.218,0,true);
    tile(c-.183,c+.183,2.218,2.584,1);
  }
  if(paired){
    for(const a of [-2.194,.183])tile(a,a+2.011,2.218,2.584,0);
    tile(-.183,.183,2.218,2.584,1);
  }
  const stop=paired?3.321:3.969;
  tile(-.183,.183,2.584,stop,0,true);
  tile(-.183,.183,stop,stop+.366,1);
}
for(const u of [-18.045,18.045])guide(lobby,east-u,1.762,true);
guide(eastEnd,43.672-turn,.087,false);
guide(lot,south-43.672,.087,false);

// Above the station walk, a few loose tiers of dark branches
// leave a clear view at eye height. The lower planters start in
// the terrain, the last three come up through the rising pavement.
const needles=mulberry32(837534263);
function spray(x,y,z,rx,ry,rz,hex){
  addBlob(b,{x,y,z,rx,ry,rz,hex,sub:0,jit:.233,flattenBottom:.531,
    skyBias:.354,seed:floor(needles()*1e8)});
}
function stationPine(u,v,k,y,size){
  const grow=[0x284839,0x325238,0x415c39,0x506735,0x697b37];
  const bark=0x604a39;
  const bed=rect(u-.434,u+.434,v-.829,v+.829);
  prism(b,bed,-.813,y+.313,0x87837e,{roofHex:0xbbafa4});
  const soil=rect(u-.321,u+.321,v-.686,v+.686);
  flat(b,soil,y+.328,0x514434);
  wall(bed,y+.607);
  for(const a of [-1,1]){
    spray(u+.076*a,y+.401,v+.476*a,.291,.198,.289,k%2?0x5e7131:0x77813d);
    const t=v+.763*a;
    lit(up(u-.214,u+.214,t-.035,t+.035,y+.329),'warm');
  }
  const point=(t,dx=0,dz=0)=>[
    u+.166*t*sin(t*8.32+k)+dx,y+t*size,v+.216*t*cos(t*4.29-k)+dz,
  ];
  let stem=point(.027);
  for(const h of [.472,.729,.933]){
    const tip=point(h);
    bar(stem,tip,h<.5?.154:h<.8?.121:.084,bark);
    stem=tip;
  }
  wall(ellipse(u,v,.301,.309,8),y+.849*size,y+.269);
  const w=size*.211;
  for(let j=0;j<9;j++){
    const angle=k+j*2.391+.527*needles();
    const arm=w*(.908-j*.057)*(.787+needles()*.392);
    const h=.513+.051*j+.027*needles();
    const joint=point(h-.038,.423*arm*sin(angle),.423*arm*cos(angle));
    const tip=point(h,arm*sin(angle),arm*cos(angle));
    bar(point(h-.097),joint,.068,bark);
    bar(joint,tip,.047,0x574230);
    const r=w*(.417+.169*needles());
    spray(...tip,r,.39*r,r*.878,grow[(j+k)%3]);
    spray(tip[0]+.172,tip[1]+.246,tip[2]-.066,.857*r,.36*r,r*.834,grow[1+(k+j)%3]);
  }
  spray(...point(.954),w*.729,w*.318,w*.753,grow[3]);
  spray(...point(.992),w*.466,w*.268,w*.479,grow[4]);
}
for(const [i,[u,v,y,h]]of [
  [67.208,18.938,.206,8.324],[71.84,19.513,.206,10.271],
  [69.524,24.667,.206,9.182],[67.208,28.269,.206,7.583],
  [71.84,29.138,.206,8.292],[69.524,33.566,.206,10.104],
  [67.208,38.235,deck,8.791],[71.84,38.259,.206,7.292],
  [67.208,48.284,deck,7.973],
].entries())stationPine(u,v,i,y,h);

// Slats and end frames face the open walk between the two
// forecourts. Keep the seats close to the facade and off the
// short paths leading to the pairs of doors.
function rest(u,v){
  const timber=[0x8f5937,0xa57048,0x825a41,0x975f37];
  const h=deck+.47;
  for(let j=0;j<4;j++){
    const q=v+j*.126;
    box(u-1.169,u+1.169,h-.071,h,q,q+.109,timber[j]);
  }
  for(const j of [-1,1]){
    const p=u+.873*j;
    box(p-.117,p+.117,deck-.052,deck+.072,v-.073,v+.527,lead);
    box(p-.064,p+.064,deck+.033,h-.104,v+.033,v+.441,iron);
    box(p-.091,p+.091,h-.149,h-.061,v-.019,v+.509,rim);
    bar([p,h-.134,v+.121],[p,h+.384,v-.152],.047,lead);
    const a=u+1.102*j;
    bar([a,h-.063,v+.383],[a,h+.184,v+.383],.031,rim);
    bar([a,h+.184,v+.412],[a,h+.184,v-.048],.032,slate);
  }
  for(let j=0;j<2;j++){
    const y=h+.121+j*.162,t=v-.004-j*.079;
    box(u-1.135,u+1.135,y,y+.129,t-.064,t,timber[j+1]);
  }
  wall(rect(u-1.196,u+1.196,v-.193,v+.538),h+.456);
}
for(const u of [-52.245,-31.416,-.092,31.427,52.484])rest(u,47.459);

// Keep the adjoining mall and the west parking lots in the map.
// The outline follows the two service ramps at the back.
const plan=project([
  [-62.778,-47.761],[-40.232,-47.761],[-40.232,-60.098],[15.912,-60.098],
  [15.912,-47.761],[29.034,-47.761],[62.621,-14.182],[62.621,16.271],
  [80.389,16.271],[80.389,61.183],[-87.593,61.183],[-87.593,18.434],
  [-62.778,18.434],
]);
await writeOffice({id,name,title:'Suwon Messe',gu:'경기 수원시 권선구 서둔동',
  x,z,ry,top,deck,dem:35,groundOffset:[-4,5,0],plan,coll,plat,viewColl,far,
  walls:far.map(()=>0),radius:124,treeRadius:23.409,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Suwon Messe. Generated by scripts/gen-suwon-messe.mjs. OpenStreetMap contributors (ODbL), way 837534254. Estimated roof height, outer walls, glazing, cladding and grades. See audit/regional-landmarks/suwon-messe.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-44.835,-26.167,24.807,'제1전시장 하역구'],[-5.217,-29.204,25.129,'제2전시장 하역구'],
  [26.779,-17.043,24.153,'전시장 북쪽'],[42.965,8.831,24.461,'전시장 동쪽'],
  [-48.832,10.157,25.291,'제1전시장'],[-17.129,9.813,23.208,'전시장 서쪽'],
  [13.127,8.093,24.167,'제2전시장'],[-49.151,42.238,23.315,'주차장 쪽 출입구'],
  [-17.816,42.153,21.498,'제1전시장 입구'],[17.254,41.772,22.013,'제2전시장 입구'],
  [49.131,42.324,22.897,'수원역 쪽 출입구'],
]);
