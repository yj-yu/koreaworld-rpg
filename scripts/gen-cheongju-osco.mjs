// Cheongju OSCO, Osong-eup. OpenStreetMap contributors (ODbL),
// way 1423171859. The long lobby faces west towards the lawn.
// OSCO lists 134.3 by 74.7 m for all three exhibition halls together.
// The glass, roof profile, elevations and levels outside are estimates.
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,flat,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {PI,sin,cos,sqrt,hypot,max,min,abs,exp,round,floor}=Math;
const id='cheongju-osco',name='청주오스코';
const x=31542,z=104275,ry=-1.254027;
const random=mulberry32(1423171859);
const skin=civicGlass({seed:1423171881,base:[55,104,117],rough:.273,metal:.22});
const {b,paint,setPixel,lit,entrance}=skin;
const {grade,plat,project,plane}=civicGrade(b,ry);
const skirt=-7.131,deck=1.137,upper=7.817,top=26.273;
const {coll,viewColl,far,wall,body,block,distant,box,bar,quad,panel,up,
  front,back,right,left,lampText,doorBanks}=conventionKit(skin,ry,skirt);
const tin=0xbdbfbd,iron=0x363e45,slate=0x535c60,lead=0x677279;
const rim=0x8a918f,pearl=0xedece5,silver=0xdadcd8,cream=0xded8c9;
const tile=0xc1bbb1,bronze=0x94836c,umber=0x7d6042,pine=0x424d3b;
const west=-33.447,east=100.853,rear=-49.353,line=25.347;
const edge=-45.059,lobby=58.237,lip=65.918,fascia=19.389;

// Keep all platforms on one terrain tile. An unaltered vertex inside
// Hall 1 is the datum, also used by the game when the terrain arrives.
// The loading yard falls away from each shutter. Stop the pad before
// the service road across the back of the halls.
{
  const anchor=30*105+56,cells=[];
  for(let j=14;j<=45;j++)for(let i=40;i<=71;i++){
    const a=31000+(i-2)*10-x,d=104000+(j-2)*10-z;
    const u=a*cos(ry)-d*sin(ry),v=a*sin(ry)+d*cos(ry);
    const k=j*105+i;
    if(k===anchor||u< -122||u>119||v< -74||v>143)continue;
    const frontDrop=max(0,v-78)/81;
    const side=max(0,abs(u+2)-91)/28;
    const backDrop=max(0,-v-41)/26;
    const lawn=hypot((u-21)/58,(v-109)/35);
    if(v>93&&lawn>1.51&&u< -48)continue;
    const y=.478-frontDrop-.481*side-backDrop;
    cells.push([k-anchor,round(10*y)]);
  }
  writeLandmarkPads([[31,104,anchor,cells]]);
}

// A band of sky above smoked glass. Room dividers and shadows from
// the mezzanine sit behind a reflection that runs across many bays.
// The ground storey has a separate, darker set of panes below the sign.
const curtainX=6,curtainY=38,pw=31,count=16;
for(let k=0;k<count;k++){
  const shade=.61+.34*random(),gap=k===2||k===10||k===7;
  const warm=k<3||k>11?[246,203,128]:[238,223,177];
  const low=k===5||k===12?.155:.811;
  for(let x=0;x<pw;x++)for(let y=0;y<191;y++){
    const above=y<133,i=x/pw,j=above?y/133:(y-133)/58;
    const a=(k+i)/count;
    const mullion=x===0||x===pw-1;
    const cross=above?(y===36||y===92||y===93||y===129):(y===147||y===175);
    const beam=abs(a-.499)<.008||abs(a-.183)<.007;
    const fin=i<.201+.047*sin(j*9);
    const post=abs((2*a+.34*j+.7)%1-.5)<.024;
    const horizon=j>.675+.047*cos(17*a)+.017*sin(89*a);
    const sky=above?41*(1-j)+22*(y<36)-9*fin-20*horizon:21-16*horizon;
    const haze=7*cos(2*PI*a)+8*sin(6*PI*a+.9*j)+5*gap;
    const tone=sky+haze-13*post-26*beam+8*(y===35||y===34)-6*(k%3===1);
    const colour=above?[62+tone,99+tone,103+tone]:[39+tone,62+tone,68+tone];
    const soffit=above?(j<.08||y>122):j<.124;
    const rail=above?(y===98||y===99):y===177;
    const lamp=above?y===53&&i>.122&&i<.812:y===149&&i>.45;
    const strength=lamp?1.08:soffit?.119:beam?.083:post?.182:rail?.106:
      above?shade*(gap?.143:j<.27?.255:j<.65?.694:.381):low*(j>.793?.241:.761);
    const edge=mullion||cross;
    setPixel(curtainX+k*pw+x,curtainY+y,edge?[41,55,58]:colour,
      edge?[4,6,6]:warm.map(n=>n*strength));
  }
}

function strip(f,a,d,y,h,n,offset,above,t=.026){
  for(let i=0;i<n;){
    const start=(offset+i)%count,num=min(n-i,count-start);
    paint(panel(f,a+(d-a)*i/n,a+(d-a)*(i+num)/n,y,h,t),
      curtainX+pw*(count-start-num),curtainX+pw*(count-start)-1,
      above?38:171,above?170:228);
    i+=num;
  }
}
const leaf=Array.from({length:4},(_,slot)=>entrance({
  left:5+125*slot,top:235,slot,leaves:4,glow:[.861,.931,.767,.853][slot]}));
const bank=doorBanks(leaf,{iron,rim:lead,pearl,silver});

// Folded metal sheets along the side walls, with narrow recessed
// seams. Offset a course on the next wall to keep its corner visible.
for(let i=0;i<192;i++)for(let j=0;j<96;j++){
  const k=floor(i/16),r=floor(j/16);
  const joint=i%16===0?-29:i%16===1?5:j%16===0?-22:j%16===1?4:0;
  const q=joint-3.5*cos(4*k+1.409*r)+9*(1-j/96)+2*sin(i/37);
  setPixel(4+i,275+j,[178+q,182+q,184+q],[2,3,4]);
}
function sheets(f,y,h,n,m,depth=.018){
  for(let i=0;i<n;i+=12)for(let j=0;j<m;j+=6){
    const t=min(n-i,12),q=min(m-j,6);
    paint(panel(f,f.L*i/n,f.L*(i+t)/n,y+(h-y)*j/m,y+(h-y)*(j+q)/m,depth),
      4,4+16*t-1,275,275+16*q-1);
  }
}

// All three loading doors face the straight rear drive. The recess
// between the stores is wider than the 5.4 by 6.4 m shutter itself.
const shed=18.491,storage=7.456,backLine=rear+3.371;
block(west+.072,east-.072,backLine,line,skirt,shed,tin,pearl);
distant(west,east,rear,line,0,20.017,tin);
sheets(right(rear,line,east),-.147,shed-.111,33,9);
const truck=back(west,east,backLine);
const pitch=(east-west)/3;
for(let i=0;i<112;i++)for(let j=0;j<104;j++){
  const q=j%4===0?-34:j%4===1?4:-5;
  const d=i<5||i>106?-24:0;
  const steel=147+q+d+5*sin(i/42)-3*cos(.013*i+.216*j);
  const window=j>53&&j<61&&i>11&&i<100&&(i-12)%18<14;
  const glow=exp(-3.921*j/104)*(.42+.58*sin(PI*i/112));
  setPixel(203+i,275+j,window?[42,60,64]:[steel,steel+5,steel+6],
    window?[69,56,28]:[6+71*glow,7+54*glow,9+34*glow]);
}
// The hardstanding follows the fall in the terrain. Stop the
// lower edge before the service road. Each raised paint strip and
// the concrete under it follow the very same plane as the walker.
const bayStart=backLine+.139,bayEnd=-59.273,apronEnd=-64.782;
const yardY=v=>deck-.728+.033*(v-backLine);
const y0=yardY(bayEnd),y1=yardY(bayStart),drop=-1.357;
for(let i=0;i<23;i++)for(let j=0;j<57;j++){
  const x=i/22,t=j/56;
  const cast=exp(-5.953*t)*sin(PI*x)**2;
  const line=i===0||j%19===0;
  const h=116+6*cos(13.677*x+3.416*t)+4*sin(i*3.17+5.92*j)-14*line;
  setPixel(478+i,417+j,[h,h+3,h+4],[9+62*cast,9+48*cast,8+25*cast]);
  if(i<7)setPixel(504+i,417+j,[239,184,76],[85-32*t,56-23*t,15-6*t]);
}
grade(west,east,bayEnd,bayStart,[y0,y0,y1,y1],(A,D,C,B)=>{
  for(let i=0;i<15;i++){
    const a=west+i*pitch/5,d=a+pitch/5;
    paint([[d,B[1],bayEnd],[a,A[1],bayEnd],[a,D[1],bayStart],[d,C[1],bayStart]],
      478,500,417,473);
  }
});
grade(west,east,apronEnd,bayEnd,[drop,drop,y0,y0],lead);
for(const [a,d,left]of [[-39.092,west,true],[east,103.791,false]]){
  grade(a,d,bayEnd,bayStart,left?[drop,y0,y1,drop]:[y0,drop,drop,y1],slate);
  grade(a,d,apronEnd,bayEnd,left?[drop,drop,y0,drop]:[drop,drop,drop,y0],lead);
}
function marking(a,d,v,w,c){
  const points=[[a,yardY(w)+.029,w],[d,yardY(w)+.029,w],
    [d,yardY(v)+.029,v],[a,yardY(v)+.029,v]];
  if(c)quad(points,c);
  else paint(points,506,508,420,471);
}
let cursor=west;
for(let k=0;k<=3;k++){
  const gate=west+pitch*(k+.5);
  const end=k<3?gate-3.789:east;
  block(cursor,end,rear,backLine+.247,skirt,storage,slate,silver);
  const rail=back(cursor,end,rear),L=rail.L;
  sheets(rail,.113,storage-.231,round(L/1.8),4);
  rib(b,rail,-.041,L+.041,storage-.274,storage+.142,-.104,.512,silver);
  const u=k%2===0?L-4.493:4.164;
  const step=yardY(rear);
  rib(b,rail,u-1.126,u+1.126,step-.062,deck+2.377,.025,.112,lead);
  for(const sign of [-1,1]){
    const anchor=u+.539*sign;
    const handle=u+.147*sign;
    quad(panel(rail,anchor-.469,anchor+.469,step+.071,step+.288,.129),tin);
    rib(b,rail,handle-.027,handle+.027,step+.814,step+1.258,.101,.236,iron);
    rib(b,rail,anchor-.038,anchor+.038,deck+.603,deck+1.843,.119,.158,rim);
  }
  wall(rect(cursor+u-1.143,cursor+u+1.143,rear-.277,rear+.072),deck+2.417);
  quad(panel(rail,u-.891,u+.891,deck+.618,deck+1.808,.134),iron);
  rib(b,rail,u-.031,u+.031,step+.027,deck+2.317,.113,.172,silver);
  lit(panel(rail,u-.425,u+.425,deck+2.476,deck+2.587,.101),'white');
  cursor=gate+3.789;
  if(k===3)break;
  const p=gate-west,y=deck-.816;
  rib(b,truck,p-2.893,p+2.893,y-.127,y+6.619,.021,.128,iron);
  paint(panel(truck,p-2.7,p+2.7,y,y+6.4,.144),203,314,275,378);
  rib(b,truck,p-3.693,p+3.693,y+6.673,y+6.941,.035,3.631,rim);
  lit(panel(truck,p-1.351,p+1.351,y+6.554,y+6.643,.183),'white');
  wall(rect(gate-2.934,gate+2.934,backLine-.163,backLine+.098),y+6.657);
  wall(rect(gate-3.739,gate+3.739,backLine-3.695,backLine+.083),y+6.967,y+6.481);
  marking(gate-2.772,gate+2.772,-47.676,-47.541,pearl);
  for(const sign of [-1,1]){
    const c=gate+sign*3.103;
    wall(rect(c-.181,c+.181,backLine-.766,backLine+.046),y+1.387);
    for(let j=0;j<4;j++){
      const z=-58.877+2.878*j;
      marking(c-.091,c+.091,z,z+2.241);
    }
    for(const z of [-48.806,-49.847]){
      const a=gate+2.273*sign;
      marking(a-.352,a+.352,z,z+.136,pearl);
    }
    const m=gate+1.867*sign;
    box(m-.792,m+.792,y+6.532,y+6.703,backLine-2.894,backLine-2.438,iron);
    lit(up(m-.679,m+.679,backLine-2.842,backLine-2.496,y+6.524).reverse(),'warm');
    const d=p+sign*2.849;
    rib(b,truck,d-.083,d+.083,y+1.412,y+6.601,.089,.278,tin);
    rib(b,truck,d-.098,d+.098,y+1.558,y+2.123,.243,.363,iron);
    lit(panel(truck,d-.064,d+.064,y+1.811,y+1.934,.374),'red');
    wall(rect(gate+sign*2.849-.123,gate+sign*2.849+.123,
      backLine-.396,backLine+.043),y+6.608,y+1.38);
  }
  for(const sign of [-1,1]){
    const g=p+sign*3.103;
    rib(b,truck,g-.159,g+.159,y-.287,y+1.353,.015,.718,iron);
    for(let j=0;j<3;j++)
      quad(panel(truck,g-.157,g+.157,y+.103+j*.448,y+.308+j*.448,.735),0xe6b442);
  }
}
sheets(truck,storage-.291,shed-.121,61,6);
rib(b,truck,.023,truck.L-.029,shed-.291,shed+.087,-.026,.164,pearl);

// The shallow vault has continuous seams from the back of the
// exhibition hall to the meeting rooms. Step the height in sections
// along the arc and give each raised skylight a dark return below it.
function vault(u,t,dy=0){
  return [u,shed+.138+2.183*4*t*(1-t)+dy,backLine-.41+(line-backLine+1.015)*t];
}
for(let i=0;i<8;i++){
  const a=i/8,d=(i+1)/8;
  const A=vault(west,a),B=vault(west,d),C=vault(east,d),D=vault(east,a);
  quad([A,B,C,D],i>4?0xd3d7da:pearl);
  const foot=([x,,z])=>[x,shed-.036,z];
  quad([foot(A),foot(B),B,A],silver);
  quad([foot(C),foot(D),D,C],silver);
  for(let r=0;r<18;r++){
    const k=west+(r+.5)*pitch/6,l=k-.927,h=k+.927;
    const skylight=r%3===1;
    const dy=skylight?.346:.136;
    const p=opt=>opt.map(([u,j,y])=>vault(u,j,y));
    quad(p([[l,a,dy],[l,d,dy],[h,d,dy],[h,a,dy]]),skylight?0xbacbd1:silver);
    quad(p([[l,a,0],[l,d,0],[l,d,dy],[l,a,dy]]),rim);
    quad(p([[h,d,0],[h,a,0],[h,a,dy],[h,d,dy]]),rim);
    if(!i||i===7){
      const t=i?1:0;
      const cap=p([[l,t,0],[h,t,0],[h,t,dy],[l,t,dy]]);
      quad(i?cap:cap.reverse(),lead);
    }
  }
}
for(const t of [0,1]){
  const [,,v]=vault(0,t);
  box(west,east,shed-.207,shed+.149,v-.337,v+.337,silver);
}

// The glazed hall curves towards the parking lot. Each vestibule and
// its three sliding door banks use the plane of their own piece of
// the facade. A narrow silver belt runs over all three entrances.
const nodes=[edge,-27.851,-4.826,16.834,39.945,61.531,84.673,east];
const face=u=>lobby+2.412-.000354*(u+28.73)**2;
const ribbon=5.693,head=17.307;
body([[edge,line-.712],[east,line-.712],...nodes.slice().reverse().map(u=>[u,face(u)])],
  skirt,head,iron,tin);
distant(edge,east,line,57.973,.08,head,0x789ca0);
distant(west,88.275,52.114,63.417,head,fascia,pearl);
function traceFrame(f,a,d,v,w){
  return [[a,v],[d,v],[d,w],[a,w]].map(([p,t])=>{
    const [x,,z]=f.at(p,0,t);
    return [x,z];
  });
}
function windows(f,n,shift,bottom=deck,high=head){
  rib(b,f,0,f.L,bottom-.212,bottom+.259,-.131,.233,rim);
  strip(f,0,f.L,bottom+.157,ribbon,n,shift,false);
  strip(f,0,f.L,ribbon+.014,high,n,shift,true);
  for(let j=0;j<n;j++){
    const u=j*f.L/n;
    rib(b,f,u-.059,u+.059,bottom+.233,high+.036,-.004,j%3?.148:.262,iron);
    if(j%3===0)quad(panel(f,u-.042,u+.042,ribbon+.351,high,.271),rim);
  }
  rib(b,f,0,f.L,ribbon-.181,ribbon+.478,-.113,.361,silver);
  rib(b,f,-.017,f.L+.017,ribbon+.431,ribbon+.586,.314,.418,pearl);
  rib(b,f,0,f.L,high-.186,high+.113,-.143,.284,lead);
  lit(panel(f,.08,f.L-.08,ribbon-.161,ribbon-.119,.375),'white');
}

// Separate strokes in metres. Place the number on the right
// when seen from outside, with no event artwork on the glass.
const type={
  G:[[0,0,1,.14],[0,.86,1,1],[0,.12,.16,.88],[.84,.04,1,.56],[.49,.43,1,.57]],
  A:[[0,0,.16,.91],[.84,0,1,.91],[.09,.86,.91,1],[.1,.43,.9,.57]],
  T:[[0,.86,1,1],[.42,0,.58,.9]],
  E:[[0,0,.16,1],[.1,0,1,.14],[.1,.43,.9,.57],[.1,.86,1,1]],
  1:[[.44,0,.61,1],[.19,.85,.56,1],[.22,0,.86,.14]],
  2:[[0,0,1,.14],[0,.05,.16,.53],[0,.43,1,.57],[.84,.46,1,.94],[0,.86,1,1]],
  3:[[0,0,1,.14],[.84,.04,1,.95],[.17,.43,.91,.57],[0,.86,1,1]],
};
const openings=[];

// The floor strips are built in each door's own frame. Tactile tiles
// guide pedestrians towards the middle doors, then branch towards
// the other two banks. Their colour and layout are estimates.
for(let k=0;k<3;k++)for(let x=0;x<128;x++)for(let y=0;y<7;y++){
  const joint=x%8===0||y===0||y===6;
  const ribbed=y%2===1;
  const raised=k===0?ribbed:x%2===1&&ribbed;
  const h=joint?-31:raised?22:-6;
  const mat=k===2;
  const light=joint?.57:raised?1:.784;
  setPixel(6+k*155+x,268+y,mat?[53+h*.41,61+h*.39,62+h*.4]:[223+h,161+h,41+h],
    (mat?[12,11,7]:[84,42,6]).map(u=>u*light));
}
function threshold(f){
  const m=f.L/2;
  function flag(a,d,v,w,k,turn=false){
    const A=f.at(m+a,deck+.031,v),B=f.at(m+d,deck+.031,v);
    const C=f.at(m+d,deck+.031,w),D=f.at(m+a,deck+.031,w);
    const x=6+155*k,n=max(1,min(16,round((turn?w-v:d-a)/.391)));
    paint(turn?[B,C,D,A]:[A,B,C,D],x,x+8*n-1,268,274);
  }
  for(let j=-1;j<=1;j++){
    const c=6.279*j;
    flag(c-2.862,c+2.862,3.247,4.336,2);
    flag(c-1.252,c+1.252,4.388,4.817,1);
    flag(c-.213,c+.213,4.817,6.836,0,true);
    flag(c-.213,c+.213,6.836,7.262,1);
  }
  for(const j of [-1,0])flag(6.279*j+.213,6.279*(j+1)-.213,6.836,7.262,0);
  flag(-.213,.213,7.262,11.379,0,true);
  flag(-.213,.213,11.379,11.832,1);
}

function vestibule(f,k){
  threshold(f);
  const m=f.L/2,nose=2.618;
  body(traceFrame(f,m-9.923,m+9.923,-.338,nose),skirt,5.281,slate,lead);
  rib(b,f,m-10.165,m+10.165,4.657,5.113,-.116,3.189,cream);
  // Carry the soffit all the way to its outer lip so a rising
  // camera clears the canopy above the four-leaf doors.
  wall(traceFrame(f,m-10.169,m+10.169,-.116,3.321),5.148,4.511);
  wall(traceFrame(f,m-2.938,m+2.938,.278,3.003),6.201,5.042);
  for(let j=-1;j<=1;j++)bank(f,m+6.279*j,5.716,deck,(k+j+1)%4,nose);
  for(const side of [-1,1]){
    const p=m+side*9.583;
    rib(b,f,p-.184,p+.184,deck-.254,4.701,2.497,2.831,pearl);
    const u=m+side*3.137;
    lit(panel(f,u-.034,u+.034,deck+.518,4.354,nose+.028),'white');
  }
  rib(b,f,m-2.931,m+2.931,5.081,6.194,.292,2.977,iron);
  const letters='GATE'+(k+1);
  for(let j=0;j<5;j++)for(const [a,v,d,w]of type[letters[j]]){
    const p=m+1.883-j*.794-(j===4?.317:0);
    lit(panel(f,p-.628*d,p-.628*a,5.243+.764*v,5.243+.764*w,2.996),'white');
  }
  openings.push(f.at(m,deck,3.167));
}
for(let k=1;k<nodes.length;k++){
  const u=nodes[k-1],d=nodes[k],f=wallFrame([d,face(d)],[u,face(u)]);
  windows(f,round(f.L/1.52),k*3);
  if(k%2===0)vestibule(f,k/2-1);
}
windows(right(line,face(east),east),19,8);
windows(left(line,face(edge),edge),22,13);

// The convention wing bends away from the exhibition hall. The open
// stair rises through the gap between them to the second-floor foyer.
const bend=[[-107.744,-42.634],[-32.171,-42.634],[-32.171,11.478],
  [-92.764,11.478],[-98.511,.362],[-104.472,-18.538]];
body(bend,skirt,head-.826,tin,rim);
distant(-100.634,-33.173,-41.532,11.133,0,head-.826,silver);
for(const [k,d]of [[2,3],[3,4],[4,5],[5,0]]){
  const f=wallFrame(bend[k],bend[d]),n=round(f.L/1.661);
  strip(f,0,f.L,deck+.113,upper-.223,n,k,true);
  strip(f,0,f.L,upper-.194,head-1.046,n,k+6,true);
  for(let i=0;i<n;i++){
    const u=f.L*i/n;
    rib(b,f,u-.047,u+.047,deck+.055,head-.922,.018,.173,slate);
  }
  rib(b,f,-.024,f.L+.024,upper-.371,upper+.116,-.107,.247,cream);
  rib(b,f,-.036,f.L+.036,head-1.119,head-.597,-.107,.256,pearl);
  rib(b,f,-.018,f.L+.018,deck-.404,deck+.165,-.113,.251,lead);
}
sheets(back(bend[0][0],-32.257,bend[0][1]),-.675,head-1.037,37,8);
const foyer=front(-92.764,-32.171,11.478);
const stepsX=-71.832,first=-81.502,last=-62.162;
for(let j=-1;j<=1;j++){
  bank(foyer,-32.171-stepsX+6.135*j,5.451,upper,j+2,.261);
}
rib(b,foyer,29.623,49.664,upper+3.454,upper+4.863,-.073,2.425,cream);
wall(traceFrame(foyer,29.619,49.675,-.083,2.509),upper+4.871,upper+3.329);
quad(panel(foyer,29.772,49.584,upper+3.572,upper+4.776,2.448),lead);
lampText('회의장',(u,y,t)=>[stepsX+u,y,13.961+t],0,upper+4.174,.869);

// A sloping end wall of glass over the shared foyer reaches up
// through the canopy. Narrow horizontal strips stay in the surface
// plane of the sloping front, continuing along the two returns.
{
  const a=-59.782,d=-37.762,v=8.618,w=25.137;
  const low=6.527,crest=top-.221;
  const shell=(u,l,t=0)=>[u,low+(crest-low)*l,w-4.645*l+t];
  block(a+.039,d-.039,v,w-4.927,skirt,crest,iron,silver);
  for(const frame of [left(v,w-4.926,a),right(v,w-4.926,d)]){
    strip(frame,0,frame.L,low-.117,crest-.173,8,5,true);
    for(let i=0;i<8;i++){
      const q=i*frame.L/8;
      rib(b,frame,q-.056,q+.056,low-.161,crest-.092,-.041,.144,silver);
    }
    for(let j=1;j<11;j++){
      const y=low+(crest-low)*j/11;
      quad(panel(frame,0,frame.L,y-.044,y+.043,.073),cream);
    }
  }
  distant(a,d,v,w-1.936,.06,top,0x65858a);
  for(const end of [a,d]){
    const P=[shell(end,0),[end,low,w-4.937],[end,crest,w-4.937],shell(end,1)];
    quad(end===a?P.reverse():P,rim);
  }
  const base=front(a,d,w);
  block(a,d,w-5.318,w,skirt,low,iron,tin);
  strip(base,0,base.L,deck+.241,low-.167,15,1,false);
  bank(base,base.L*.451,5.527,deck,1,.141);
  rib(b,base,-.216,base.L+.189,low-.398,low+.167,-.432,1.293,silver);
  wall(rect(a-.227,d+.193,w-.441,w+1.305),low+.176,low-.457);
  const width=(d-a)/13;
  for(let j=0;j<13;j++){
    const u=a+j*width,r=u+width;
    const q=curtainX+j*pw;
    paint([shell(u,0),shell(r,0),shell(r,1),shell(u,1)],q,q+pw-1,38,170);
    bar(shell(u,0,.079),shell(u,1,.079),.063,silver);
  }
  bar(shell(d,0,.079),shell(d,1,.079),.063,silver);
  for(let j=1;j<=11;j++){
    const t=j/11;
    bar(shell(a,t,.074),shell(d,t,.074),.038,pearl);
  }
  box(a-.076,d+.076,crest-.212,top,v-.15,w-4.429,silver);
  const label=front(a,d,w-3.651);
  rib(b,label,1.813,label.L-1.813,top-4.481,top-1.363,-.672,.671,slate);
  lampText(name,(u,y,t)=>[(a+d)*.5+u,y,w-2.938+t],0,top-2.906,1.896);
}

// Four flights of ten stone treads. A stair and each landing have
// their own heights. The two low parapets continue into the level
// part of the landing, as do the two central stainless handrails.
const start=16.053,stride=.415,rest=1.994,rise=(upper-deck)/40;
const foot=start+40*stride+3*rest;
grade(first,last,11.149,start,upper,tile);
function rails(v,w,y,h){
  for(const u of [first-.202,last+.202]){
    const lo=u-.201,hi=u+.201;
    const A=[lo,y+.798,v],B=[lo,h+.798,w],C=[hi,h+.798,w],D=[hi,y+.798,v];
    const down=([p,,t])=>[p,skirt,t];
    quad([A,B,C,D],pearl);
    quad([down(A),down(B),B,A],cream);
    quad([down(C),down(D),D,C],cream);
    wall(rect(lo,hi,v,w),y+.804);
    bar([u,y+.899,v],[u,h+.899,w],.056,slate);
    bar([u,y+.621,v],[u,h+.621,w],.046,lead);
  }
  for(const u of [stepsX-3.181,stepsX+3.181]){
    for(let k=0;k<3;k++){
      const y0=y+(h-y)*k/3,t=v+(w-v)*k/3;
      bar([u,y0-.015,t],[u,y0+1.011,t],.039,slate);
    }
    for(const r of [.655,1.027])
      bar([u,y+r,v],[u,h+r,w],.043,silver);
    // Keep the centre lane wide enough for the camera to turn.
    wall(rect(u-.066,u+.066,v,w),y+1.034);
  }
}
rails(11.302,start,upper,upper);
for(let j=0;j<4;j++){
  const v=start+j*(stride*10+rest),w=v+10*stride,y=upper-j*rise*10;
  for(let i=0;i<10;i++){
    const a=v+i*stride,d=a+stride,h=y-i*rise;
    grade(first,last,a,d,h,i%2?0xb6b2ad:0xbdb9b5);
    const f=front(first,last,d);
    quad(panel(f,0,f.L,h-rise-.011,h),rim);
    quad(up(first,last,d-.057,d,h+.007),pearl);
    if(i===4||i===9)for(let k=0;k<3;k++){
      const m=f.L*(k+.5)/3;
      lit(panel(f,m-.589,m+.589,h-.121,h-.073,.011),'warm');
    }
  }
  rails(v,w,y,y-10*rise);
  if(j<3){
    grade(first,last,w,w+rest,y-10*rise,tile);
    rails(w,w+rest,y-10*rise,y-10*rise);
  }
}
for(const u of [first-.202,last+.202]){
  block(u-.212,u+.212,foot-.061,foot+.813,skirt,deck+.867,silver,pearl);
  lit(panel(front(u-.194,u+.194,foot+.826),.071,.317,deck+.394,deck+.691),'warm');
}

// A deep eave links the long front with the curved stair wing.
// Leave a real opening between the beams, so the sky shows through
// over the stair. The pitched glass end wall stands within that void.
function turn(t){
  const a=1-t;
  return [-112.137*a**3-3*110.104*a*a*t-3*82.482*a*t*t+edge*t**3,
    -43.276*a**3+3*13.381*a*a*t+3*63.221*a*t*t+lip*t**3];
}
const arc=Array.from({length:29},(_,i)=>turn(i/28));
const roof=[...arc,...nodes.slice(1).map(u=>[u,face(u)+5.469]),
  [east,line-.139],[west+.155,line-.139],[west+.155,-43.276]];
const well=[[-89.85,11.65],[-36.14,11.65],[-36.14,48.357],[-56.17,48.357],
  [-72.55,40.888],[-89.85,22.874]];
const soffit=17.068;
flat(b,roof,fascia,tin,{holes:[well]});
flat(b,roof,soffit,cream,{holes:[well],up:false});
for(const edgeLine of [roof,well])for(let k=0;k<edgeLine.length;k++){
  const Q=edgeLine[k],R=edgeLine[(k+1)%edgeLine.length],f=wallFrame(R,Q);
  const boxEdge=edgeLine===roof&&k<35;
  quad(panel(f,0,f.L,soffit,fascia),boxEdge?cream:silver);
  if(!boxEdge)continue;
  rib(b,f,-.036,f.L+.036,fascia-.216,fascia+.058,-.088,.235,pearl,{ends:false});
  rib(b,f,-.023,f.L+.023,soffit-.072,soffit+.289,-.124,.139,silver,{ends:false});
  lit(panel(f,.022,f.L-.022,soffit+.348,soffit+.402,.04),'warm');
  for(let i=0,n=round(f.L/1.7);i<n;i++){
    const a=(i+.5)*f.L/n;
    quad(panel(f,a-.018,a+.018,soffit+.412,fascia-.246,.016),rim);
  }
}
wall(roof,fascia,soffit);
for(let i=0;i<21;i++){
  const u=-88.99+2.587*i;
  const v=u< -72.55?22.874+(u+89.85)*(40.888-22.874)/17.30:
    u< -56.17?40.888+(u+72.55)*(48.357-40.888)/16.38:48.357;
  box(u-.217,u+.217,soffit+.092,fascia-.817,11.41,v+.491,pearl);
  box(u-.118,u+.118,fascia-.829,fascia-.262,11.474,v+.293,silver);
  if(i%3===1)lit(up(u-.082,u+.082,v-1.27,v-2.71,soffit+.059),'white');
}
for(let i=0;i<6;i++){
  const [u,v]=turn([.296,.398,.475,.565,.799,.921][i]);
  const a=u+3.551,d=v-2.801;
  body(ellipse(a,d,.521,.521,12),skirt,soffit+.029,silver);
  prism(b,ellipse(a,d,.689,.689,12),deck-.479,deck+.773,lead);
  prism(b,ellipse(a,d,.858,.858,12),soffit-.387,soffit+.074,pearl);
}

// Solar arrays over the smaller hall. Use one painted glass surface
// per rack and keep the cell grid inside its aluminium frame.
for(let i=0;i<176;i++)for(let j=0;j<96;j++){
  const lead=i%22===0||i%22===21||j%16===0||j%16===15;
  const bus=i%11===5;
  const sun=17*(1-j/96)+7*sin(.056*i+.013*j)+13*bus;
  setPixel(325+i,275+j,lead?[108,125,143]:[26+sun,49+sun,78+sun],[1,2,3]);
}
for(let j=0;j<7;j++){
  const v=-38.113+j*6.859;
  const n=j>4?6:7,a=j>4?-93.14:-100.782;
  for(let i=0;i<n;i++){
    const u=a+i*8.019,w=u+7.786,r=v+5.735;
    const A=[u,20.193,r],B=[w,20.193,r],C=[w,21.913,v],D=[u,21.913,v];
    paint([A,B,C,D],325,500,275,370);
    quad([D,C,B,A],iron);
    for(const p of [u+1.329,w-1.329]){
      // Two pairs of legs with heads cut to the same pitch as
      // the panel. Seat both feet on the outer metal roof.
      for(const t of [v+.861,r-.799]){
        const feet=up(p-.123,p+.123,t-.148,t+.148,fascia-.061);
        const head=([x,,z])=>[x,21.913-(z-v)*1.72/5.735,z];
        for(let k=0;k<4;k++){
          const a=feet[k],d=feet[(k+1)%4];
          quad([a,d,head(d),head(a)],rim);
        }
      }
    }
    quad([[u,21.741,v],[w,21.741,v],C,D].reverse(),tin);
  }
}

// A fixed grille over each rooftop exhaust. The blades turn out
// towards the outer ring. Keep the wire mesh and blades on the
// same panel so they do not flicker through one another at height.
for(let i=0;i<92;i++)for(let j=0;j<92;j++){
  const x=i-45.5,z=j-45.5,r=hypot(x,z)*62/46,a=Math.atan2(z,x);
  const spoke=abs(sin(4*a))<.033;
  const vane=sin(8*a+r*.153);
  const rim=r>55&&r<59||r>10&&r<13;
  const wire=spoke||r%7<1.13;
  const c=r>=59?209:rim?144:r<10?90+19*cos(a-1):wire?123:
    vane>.38?66+33*vane:24+r*.259;
  setPixel(382+i,384+j,[c,c+3,c+5],[1,2,3]);
}

// The meeting-room terrace has its own parapet inside the eave.
// Space remains between the short screen, plant beds and service fans.
{
  const a=-32.813,d=93.851,v=26.417,r=49.917;
  const y=fascia+.076;
  box(a,d,fascia-.031,y,v,r,0x9b9e95);
  for(const u of [a,d])box(u-.171,u+.171,y-.081,y+.771,v-.111,r+.168,pearl);
  for(const w of [v,r])box(a,d,y-.039,y+.783,w-.108,w+.112,silver);
  for(let j=0;j<4;j++){
    const u=a+3.471+j*31.22;
    box(u,u+7.518,y-.021,y+.719,v+2.618,r-2.813,tin);
    box(u+.361,u+7.196,y+.718,y+.824,v+2.832,r-3.014,0x697b4b);
    for(let i=0;i<4;i++){
      const cx=u+3.918+(i%2-1)*.977,cz=v+4.661+4.227*i;
      bar([cx,y+.632,cz],[cx,y+2.637,cz],.118,umber);
      const outline=ellipse(cx,cz,1.675,1.793,8);
      prism(b,outline,y+1.727,y+3.564,i%2?0x687d49:0x4c6e4c,{bottom:true,roofHex:0x84965c});
    }
    for(let k=0;k<4;k++){
      const p=u+10.056+k*4.226,z=v+3.127;
      box(p,p+3.721,y-.084,y+2.273,z,z+4.812,silver);
      const f=front(p,p+3.721,z+4.843);
      for(let l=0;l<6;l++)quad(panel(f,.296,3.439,y+.316+l*.274,y+.478+l*.274),lead);
      paint(up(p+.291,p+3.421,z+.827,z+3.957,y+2.316),382,473,384,475);
    }
  }
}

// The stone joints run right across the apron. Warm versions of
// the same flags have a narrow pool of light under the entrance.
for(let group=0;group<3;group++)for(let i=0;i<124;i++)for(let j=0;j<124;j++){
  const a=i/124,d=j/124;
  const u=floor(i/8),v=floor(j/8);
  const joint=i%8===0||j%8===0;
  const salt=2.3*sin(i*8.417+j*7.201);
  const l=group===1?exp(-21*((a-.46)**2+1.4*(d-.5)**2)):0;
  const k=3.4*cos(u*3.496-v*5.135)-15*joint+salt+7*l;
  const c=group===2?[145,144,141]:[193,188,178];
  setPixel(4+126*group+i,384+j,c.map(n=>n+k),[6+57*l,6+42*l,6+21*l]);
}
function paving(a,d,v,w,p=deck,q=p,variant=0){
  const n=max(1,round((d-a)/12)),m=max(1,round((w-v)/12));
  grade(a,d,v,w,[p,p,q,q],()=>{
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=a+i*(d-a)/n,r=a+(i+1)*(d-a)/n;
      const z=v+j*(w-v)/m,t=v+(j+1)*(w-v)/m;
      const y=p+(q-p)*j/m,h=p+(q-p)*(j+1)/m;
      const near=openings.some(([u,,b])=>abs(u-(x+r)/2)<13.418&&abs(b-(z+t)/2)<8.831);
      const g=near?1:variant;
      const u=4+126*g;
      paint([[x,y,z],[x,h,t],[r,h,t],[r,y,z]],u,u+123,384,507);
    }
  });
}
const entranceEnd=75.581,leftEnd=-101.731,rightEnd=105.916;
paving(leftEnd,first,10.955,foot);
paving(last,-36.583,10.955,foot);
paving(-36.583,rightEnd,24.593,foot);
paving(leftEnd,rightEnd,foot,entranceEnd);
paving(leftEnd,rightEnd,entranceEnd,128.931,deck,.553);
paving(leftEnd,rightEnd,128.931,142.413,.553,-1.836,2);
grade(-117.215,leftEnd,10.955,entranceEnd,[-1.331,deck,deck,-1.331],tile);
grade(rightEnd,118.633,24.593,entranceEnd,[deck,-1.461,-1.461,deck],tile);
grade(-117.215,leftEnd,entranceEnd,128.931,[-1.331,deck,.553,-1.913],tile);
grade(rightEnd,118.633,entranceEnd,128.931,[deck,-1.461,-1.987,.553],tile);
grade(-117.215,leftEnd,128.931,142.413,[-1.913,.553,-1.836,-1.913],tile);
grade(rightEnd,118.633,128.931,142.413,[.553,-1.987,-1.987,-1.836],tile);
// Turn the apron down along its short ends as well. Both corners
// meet the long side ramps before the last paving stone runs out.
grade(-117.215,leftEnd,-1.633,10.955,[-1.331,-.987,deck,-1.331],tile);
grade(99.554,rightEnd,11.293,24.593,[-1.073,-1.073,deck,deck],tile);
grade(rightEnd,118.633,11.293,24.593,[-1.073,-1.461,-1.461,deck],tile);
grade(leftEnd,first,-1.633,10.955,[-.987,-.987,deck,deck],tile);
grade(last,-36.583,-1.633,10.955,[-.987,-.987,deck,deck],tile);
for(const u of [first-.417,last+.417]){
  const f=u<stepsX?left(11.449,start,u):right(11.449,start,u);
  quad(panel(f,0,f.L,skirt,upper+.648),cream);
}
for(let k=0;k<3;k++){
  const u=west+pitch*(k+.5);
  paving(u-5.937,u+5.937,-64.414,backLine+.418,-.846,deck-.82,2);
}

// Hedges follow the slope rather than a horizontal datum. Give
// each section a few lighter leaf tips along its upper edge.
for(let x=0;x<124;x++)for(let y=0;y<28;y++){
  const sun=sin(4.811*x+.563*y)+cos(1.402*y-.173*x);
  const patch=sin(x*.316)+cos(x*1.463+y*.223);
  const l=13*sun+11*patch+32*(1-y/27);
  setPixel(382+x,480+y,[111+l,126+l*.793,46+l*.572],[7,8,3]);
}
// Joint lines in the small pad beneath each lamp follow the
// paving palette. The falloff is painted on this sloping slab.
for(let x=0;x<28;x++)for(let y=0;y<28;y++){
  const dx=x-13.5,dy=y-13.5;
  const a=exp(-(dx*dx+dy*dy)/59);
  const k=x===0||x===27||y===0||y===27?-15:3*sin(x+4.91*y);
  setPixel(478+x,384+y,[179+k,170+k,155+k],[6+a*72,6+a*49,6+a*21]);
}

// The lawn is wider at its far end. Follow the paving slope all
// around its rim, including the two narrow bands of clipped hedge.
const rot=2*PI/52;
const pathY=v=>deck+(.553-deck)*(v-entranceEnd)/(128.931-entranceEnd);
function island(i,offset=0,lift=0){
  const a=i*rot,x=sin(a),z=cos(a);
  const v=102.052+(20.888+offset)*z-1.531*x;
  const u=19.669+(51.811+offset)*x+6.607*x*z-3.854*z;
  return [u,pathY(v)+lift,v];
}
for(let i=0;i<52;i++){
  const a=island(i,0,.049),d=island(i+1,0,.049);
  const j=island(i,.127,.184),k=island(i+1,.127,.184);
  const t=island(i,1.293,.237),r=island(i+1,1.293,.237);
  const c=island(i,1.463,.021),e=island(i+1,1.463,.021);
  const p=island(i,3.258,.017),q=island(i+1,3.258,.017);
  b.pushTri(0,[19.669,pathY(102.052)+.049,102.052],a,d,0x8f9e5c);
  quad([d,a,j,k],pine);
  const length=round(hypot(d[0]-a[0],d[2]-a[2])*16);
  paint([k,j,t,r],382,382+min(123,length),480,507);
  quad([r,t,c,e],0x697c3a);
  quad([e,c,p,q],0xa79d89);
}



// Low markers follow the outer path. Leave a broad gap facing
// the middle of the hall and the path to the meeting rooms.
for(const [i,d]of [
  [.5,4.55],[4,4.55],[7.6,5.05],[12,4.55],[18.8,4.55],
  [30,4.3],[34.4,5.05],[39.35,6.5],[45.8,4.55],[49.9,5.05],
]){
  const [u,y,v]=island(i,d);
  const tile=up(u-.619,u+.619,v-.619,v+.619,0).map(([x,,z])=>[x,pathY(z)+.022,z]);
  paint(tile,478,505,384,411);
  box(u-.241,u+.241,y-.033,y+.127,v-.241,v+.241,slate);
  box(u-.163,u+.163,y+.067,y+.692,v-.163,v+.163,iron);
  const lens=up(u-.154,u+.154,v-.154,v+.154,y+.691);
  for(let k=0;k<4;k++){
    const a=lens[k],c=lens[(k+1)%4];
    const cap=([x,,z])=>[x,y+.873,z];
    lit([a,c,cap(c),cap(a)],'warm');
  }
  box(u-.216,u+.216,y+.872,y+.963,v-.216,v+.216,slate);
  wall(rect(u-.233,u+.233,v-.233,v+.233),y+.968);
}

// Two rows of round planting beds frame the approach from the
// outdoor lots. Carry the paving slope below the seat and trunk.
const planting=mulberry32(1423171904);
function crown(x,y,z,w,h,d,hex){
  addBlob(b,{x,y,z,rx:w,ry:h,rz:d,hex,sub:0,jit:.154,
    seed:floor(planting()*1e8)});
}
function shadeTree(u,v,rad,k){
  const y=pathY(max(entranceEnd,v));
  const rim=ellipse(u,v,rad,rad,16);
  const soil=ellipse(u,v,rad-.234,rad-.234,16);
  prism(b,rim,y-.139,y+.318,0x898882,{top:false});
  flat(b,rim,y+.318,cream,{holes:[soil]});
  flat(b,soil,y+.314,0x625b47);
  wall(rim,y+.501);
  const size=k===11?1.374:k===4?.893:.91+.228*planting();
  const dx=(planting()-.5)*.527;
  const A=[u,y+.228,v],B=[u+dx,y+2.443*size,v+.191];
  bar(A,B,.157*size,0x635143);
  wall(ellipse(u,v,.327,.327,8),y+4.024*size,y+.226);
  for(let j=0;j<3;j++){
    const a=k+j*PI*2/3;
    const x=B[0]+.759*size*sin(a),z=B[2]+.913*size*cos(a);
    bar(B,[x,y+3.485*size,z],.092*size,0x504537);
    crown(x,y+(4.127+.54*planting())*size,z,1.722*size,1.486*size,1.763*size,
      [0x3b5a37,0x436234,0x557442][(k+j)%3]);
  }
  crown(u+dx,y+5.657*size,v,1.919*size,1.667*size,1.744*size,k%2?0x577344:0x6c8047);
  for(let j=0;j<7;j++){
    const a=2*PI*j/7,k=rad-.431;
    crown(u+sin(a)*k,y+.449,v+cos(a)*k,rad*.427,.219,rad*.424,
      [0x78853c,0x5c742e,0x887f44,0x576b39][j%4]);
  }
}
const plots=[
  [-96.032,86.8,1.556],
  [-90.964,95.7,1.891],
  [-82.996,104.265,1.003],
  [-63.545,112.915,1.464],
  [-49.128,96.471,1.551],
  [-56.426,86.516,0.984],
  [96.576,79.518,1.649],
  [91.541,95.91,1.735],
  [86.457,104.431,1.735],
  [81.514,113.147,1.699],
  [76.492,122.313,1.63],
  [-92.746,54.791,3.917],
];
plots.forEach(([u,v,r],i)=>shadeTree(u,v,r,i));

// Include the forecourt and the oval lawn. Keep the adjacent parking
// areas and the road behind the loading bays outside this outline.
const plan=project([[-118.621,-46.627],[-41.733,-46.627],[-41.733,-65.081],
  [103.863,-65.081],[103.863,10.451],[119.374,10.451],
  [119.374,143.651],[-118.621,143.651]]);
await writeOffice({id,name,title:'Cheongju OSCO',gu:'충북 청주시 흥덕구 오송읍',
  x,z,ry,top,deck,dem:29.9,groundOffset:[-2,5,0],plan,coll,plat,viewColl,far,
  walls:far.map(()=>0),radius:196,treeRadius:30.351,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,excludeUnderstory:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Cheongju OSCO. Generated by scripts/gen-cheongju-osco.mjs. OpenStreetMap contributors (ODbL), way 1423171859. Estimated heights, curved fascia, glazing and ground levels. See audit/regional-landmarks/cheongju-osco.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-78.466,-16.849,29.181,'회의동'],[-67.953,21.066,29.243,'회의장 계단'],
  [-11.083,-20.471,28.647,'제1전시장'],[33.697,-20.471,28.614,'제2전시장'],
  [79.138,-20.471,28.784,'제3전시장'],[-20.017,23.571,31.098,'전시장 로비'],
  [29.312,24.714,30.822,'전시장 중앙'],[78.182,23.682,29.193,'전시장 남쪽'],
  [-67.514,59.433,28.651,'외부 계단 앞'],[-16.914,60.566,31.368,'1번 출입구'],
  [29.035,60.287,28.731,'2번 출입구'],[74.146,57.837,27.349,'3번 출입구'],
  [-9.126,102.583,29.887,'잔디광장 북쪽'],[25.461,102.261,30.513,'잔디광장 중앙'],
  [59.253,101.572,25.387,'잔디광장 남쪽'],
]);
