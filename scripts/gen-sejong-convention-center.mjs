// Government Sejong Convention Center, main building. The survey outline
// is OpenStreetMap way 468773532 (OpenStreetMap contributors, ODbL).
// The two changes of angle at the west lobby, the long orange reveal
// and the colonnade follow the public site views. Heights, recesses,
// panel layouts, lighting and grades are estimates. The separate hall
// to the south-east and the office to the east keep their own footprints.
import assert from 'node:assert/strict';
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,flat,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {signText} from './lib/hangul-mesh.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {PI,sin,cos,abs,round,hypot,exp,floor,min,max}=Math;
const id='sejong-convention-center',name='정부세종컨벤션센터';
const x=25748,z=118222,ry=.00539;
const random=mulberry32(468773532);
// The extra lamp on this sheet carries the blue lettering on the eaves.
const skin=civicGlass({seed:468773554,base:[53,99,107],rough:.233,metal:.214,
  amber:[[22,49,80],[106,173,222]]});
const {b,paint,setPixel,lit,entrance}=skin;
const {grade,plat,project,plane,cornerGrade}=civicGrade(b,ry);
const skirt=-9.44,deck=1.073,lower=deck-25*.16,top=28.671;
const {coll,viewColl,far,wall,body,block,distant,box,bar,quad,panel,up,
  front,back,right,left,lampText,doorBanks}=conventionKit(skin,ry,skirt);
const pearl=0xe2e3df,silver=0xc4c9c9,steel=0x838e96,slate=0x475156;
const shadow=0x29353a,iron=0x3f4a51,stone=0xbfb7a8,granite=0x8e897f;
const zinc=0x85898a,cream=0xd7d2c5,copper=0xc3613a,brick=0x994834;
const bronze=0x978169,ink=0x163150,reed=0x798041,leaf=0x456139;
const doors=[0,1,2].map(i=>entrance({left:8+131*i,top:408,leaves:4,slot:i,glow:i===2?.739:.925}));
// Lamps sit up to 26 mm below the metal. Leave 9 cm below
// the lenses for the upward nudge of the walking camera.
function canopy(a,d,v,w,y,h,c,cap){
  const P=rect(a,d,v,w);
  prism(b,P,y,h,c,{bottom:true,roofHex:cap});
  wall(P,h,y-.116);
}
const bank=doorBanks(doors,{iron,rim:steel,pearl,silver});
const mix=(u,d,t)=>u+(d-u)*t;
const bell=(x,z,a,d)=>exp(-((x/a)**2+(z/d)**2));
const blend=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t));
const tint=(f,a,d,y,h,t,c)=>quad(panel(f,a,d,y,h,t),c);
const edge=(f,a,d,y,h,s,t,c)=>rib(b,f,a,d,y,h,s,t,c);
const bolt=(u,v,y,h,r,c,n=10)=>prism(b,ellipse(u,v,r,r,n),y,h,c);
const panelBox=(f,a,d,v,w)=>[[a,v],[d,v],[d,w],[a,w]].map(([s,t])=>{
  const [x,,z]=f.at(s,0,t);
  return [x,z];
});

// The north-west corner backs into the hillside. Keep the west doors
// level with the square and drop one floor to the garden on the east.
// The detailed terrain falls more steeply outside the square. Each row
// runs east at 10 m intervals. Heights are decimetres above the datum.
function approaches(){
  const idx=(u,v)=>((z+v-118000)/10+2)*105+(x+u-25000)/10+2;
  const origin=idx(2,18),bench=idx(-8,18),rough=[],fine=[];
  function row(u,v,profile,offline=profile){
    assert.equal(profile.length,offline.length);
    for(let i=0;i<profile.length;i++){
      const k=idx(u,v)+i;
      if(k===origin)continue;
      if(k===bench)assert.equal(offline[i],0);
      rough.push([k-origin,offline[i]]);
      if(profile[i]!==offline[i])fine.push([k-bench,profile[i]]);
    }
  }
  // Loading doors and the shoulder above the west entrance.
  row(32,-32,[43,27,9,-13],[2,2,1,-9]);
  row(32,-22,[19,13,13,-7,-31],[19,13,13,-7,-14]);
  row(-68,-12,[50,45],[1,1]);
  row(32,-12,[15,10,3,-14,-35],[3,3,1,-9,-14]);
  row(-78,-2,[51,28,18],[1,1,1]);
  row(32,-2,[-4,-9,-16,-30,-48],[-8,-8,-10,-13,-17]);
  // The lower court sits under the long canopy. Keep the centre
  // of each profile fixed on both maps, including the benchmark.
  function frontRow(v,west,east,middle){
    row(-78,v,[west[0],8,...middle,east[0]],[west[1],8,...middle,east[1]]);
  }
  frontRow( 8,[35,6],[-56,-18],[1,1,1,1,1,1,1,-5,-10,-18,-22,-27,-34]);
  frontRow(18,[30,6],[-56,-21],[1,1,1,1,1,0,0,-5,-19,-33,-33,-33,-36]);
  frontRow(28,[28,5],[-60,-22],[1,1,1,1,1,1,-1,-9,-24,-33,-33,-33,-36]);
  frontRow(38,[27,4],[-65,-24],[1,1,1,1,1,1,-1,-12,-24,-33,-33,-33,-42]);
  row(-68,48,[24,20,16,10,6,0,-7,-17,-28,-36,-40,-48,-55,-63,-79],
    [4,3,2,2,1,0,-3,-9,-13,-17,-21,-22,-25,-24,-21]);
  row(-18,58,[-9,-17,-28,-39,-49,-56,-65,-70,-82],[0,0,-2,-5,-9,-12,-12,-14,-17]);
  row(2,68,[-38,-44,-57,-64,-71,-81],[-2,-4,-5,-9,-10,-12]);
  // Set the benchmark on the first pass, then adjust only the
  // edges that meet surveyed terrain on the second pass.
  return [[25,118,origin,rough],[25,118,bench,fine,1]];
}
writeLandmarkPads(approaches());


// The top strip reflects the hillside and a band of sky. Reflections
// turn on the fold at the corner. Keep the shafts behind them vertical
// and let the light cross groups of panes rather than lighting a grid.
for(let i=0;i<20;i++){
  const bay=.85+.16*random(),blind=i===2||i===7||i===16;
  for(let j=0;j<154;j++)for(let k=0;k<25;k++){
    const u=(i+k/25)/20,v=j/154;
    const vein=k===0||j%22===0;
    const glint=k===1||j%22===1;
    const ridge=.503+.053*sin(u*16)+.063*cos(u*9+.5)+.021*sin(u*51)+.005*cos(14*k);
    const sun=47*bell(u-.391,v-.221,.217,.112);
    const cloud=14*cos(u*17+v*6.4)+13*sin(v*13.2-u*3.01)+9*cos(i*1.231);
    const porch=v>ridge+.098&&v<.891;
    const returnWall=abs((u*8+v*.329)%1-.474)<.106;
    const reflected=v<ridge?[116,160,186]:porch?[58,88,78]:[110,122,122];
    const light=v<ridge?65*v+sun+cloud:7*cos(133*u)+3*sin(126*v)+cloud*.59-16*(v>.838);
    const shade=bay*(v>.26&&returnWall?.707:1);
    const room=blind&&v>.318&&v<.576;
    const rgb=vein?[52,67,72]:reflected.map(t=>shade*(t+light)+(glint?17:0)+(room?19:0));
    // Break the continuous strips of light with two warmer suites.
    // Behind the sloping wall the ceiling is brighter than the sill.
    const suite=(i>=2&&i<7&&j>49&&j<84)||(i>=11&&i<16&&j>93&&j<124);
    const warm=i<4||i>12&&i<16;
    const power=(j%44<=3?.93:j%44<12?.514:.275)*(i%9===0||i%8===5?.26:.85);
    const wash=suite?.701+.143*cos((j-51)*.139):power;
    const glow=vein||v<.078?[1,3,6]:room?[48,54,66]:
      (suite?[228,199,151]:warm?[224,191,133]:[123,167,192]).map(t=>t*wash*shade);
    setPixel(6+25*i+k,36+j,rgb,glow);
  }
}
// Clearer green panes beside the meeting rooms. The short horizontal
// rails run at different heights beneath the full width transoms.
for(let i=0;i<25;i++){
  const bay=.85+.21*random(),cross=[17,43,59,78][(i*7+i%4)%4];
  for(let j=0;j<104;j++)for(let k=0;k<20;k++){
    const u=(i+k/20)/25,v=j/104;
    const bar=j===35||j===86||j===cross;
    const post=k===0||k===19;
    const tree=v>.569+.063*cos(u*34)+.02*sin(71*u+v*.31);
    const soffit=j<9||j>99;
    const side=i%6;
    const jamb=side===1&&k<6||side===4&&k>16;
    const shade=.21*cos(u*9)+.08*sin(14*v+.2)+bay*.858+(tree?-.23:0)+(jamb?-.25:0);
    const glass=tree?[49,98,87]:[59,122,125];
    const rgb=bar?[159,166,161]:post?[188,193,190]:glass.map(t=>t*shade+(soffit?-15:4));
    const indoor=soffit?.131:j===14||j===53?.917:j<36?.479:j<77?.373:.51;
    const colour=i>6&&i<12?[155,207,212]:[239,199,135];
    const open=side===3||side===4||i===9||i===18;
    const hall=i>=13&&i<=15&&j>18&&j<74;
    const level=hall?.584+.102*cos(v*10):indoor*(open?.92:.29);
    const power=level*(jamb?.28:1)*bay;
    setPixel(6+20*i+k,199+j,rgb,bar||post?[7,8,9]:colour.map(t=>t*power));
  }
}
// Narrow horizontal seams chase the silver outer frame. The roof
// behind it has deeper seams on a different spacing.
for(let j=0;j<80;j++)for(let k=0;k<252;k++){
  const seam=j%10,side=k%36;
  const joint=seam===0?-37:seam===1?7:side===0?-19:0;
  const value=joint+sin(j*.251)*4+cos(k*.13)*2+3*cos(floor(k/36)*3.33+.64*floor(j/10));
  setPixel(5+k,316+j,[206,208,203].map(t=>t+value),[2,3,3]);
  if(k<240){
    const rib=k%12;
    const shade=(rib===0?-33:rib===1?17:rib===2?-18:0)+3*sin(12*k+.05*j)+(j%40===0?-19:0);
    setPixel(266+k,316+j,[145,153,155].map(t=>t+shade),[2,2,3]);
  }
}

// Divide a ruled face at the panel joints. The long edges of a sheet
// may tilt or taper in both plan and elevation. Never wrap a seam
// around a corner. Low and high are the left and right ends of each edge.
function course(low,high,n,style,rows=1,offset=0){
  const [u,v,width,height,bays]=style;
  let left=0;
  while(left<n){
    const from=(offset+left)%bays,count=min(n-left,bays-from);
    const s=left/n,t=(left+count)/n;
    paint([blend(...low,s),blend(...low,t),blend(...high,t),blend(...high,s)],
      u+from*width,u+(from+count)*width-1,v,v+height*rows-1);
    left+=count;
  }
}
const mirror=[6,36,25,22,20],green=[6,199,20,104,25],alloy=[5,316,36,10,7];
const glazing=(f,a,d,y,h,t,n,skip=0)=>{
  const [A,B,C,D]=panel(f,a,d,y,h,t);
  course([A,B],[D,C],n,green,1,skip);
};
function cladding(f,a,d,y,h,t,n,levels){
  for(let j=0;j<levels;j+=8){
    const run=min(8,levels-j);
    const [A,B,C,D]=panel(f,a,d,mix(y,h,j/levels),mix(y,h,(j+run)/levels),t);
    course([A,B],[D,C],n,alloy,run);
  }
}


// Room for the lower lobby under the south walk. Recess the bank of
// doors and the floors behind the glass to leave the two folds visible
// from the foot of the west wall.
const west=-61.817,east=57.559,north=-22.926,face=17.094;
const sill=5.026,hinge=13.697,brow=19.921;
const rear=6.577,returnX=64.734,slot=-.861;
const roofAt=u=>top-.033*(u+62.57)-.079*max(0,u-26.4);
const planOfHall=[[west+.243,north],[returnX,north],[returnX,rear],
  [east,rear],[east,face],[-34.645,face],[-34.645,22.701],[west+.243,22.701]];
// The glass rakes inward above the bend. Step the upper floor
// back on both sides so its edge cannot pass through the reflection.
body(planOfHall,skirt,hinge-.021,shadow);
const upperHall=planOfHall.map(([u,v])=>[max(west+.879,u),min(20.087,v)]);
body(upperHall,hinge-.033,brow-.194,shadow);
block(west-.041,west+.411,slot-.08,23.347,skirt,deck-.059,slate);
wall(rect(west-.133,west+.971,slot,23.4),hinge+.118);
wall(rect(west-.08,west+.971,slot,20.262),brow,hinge-.123);
distant(west,-34.6,north,22.73,0,brow,0x61858a);
distant(-34.6,east,north,face,0,brow,0x547579);
distant(east,returnX,north,rear,0,brow,slate);
distant(west,-15,north,19.1,brow,top+.072,silver);
distant(-15,28,north,19.1,brow,roofAt(3),pearl);
distant(28,63,north,18.6,brow,roofAt(53),silver);
distant(-34.6,57.64,face,20.417,hinge,brow,0x73929b);
distant(-24,east,face,22.088,4.391,5.004,silver);

// Each pair of edges describes one pane of folded glass. Glazing
// units on the sloping part have a steeper reflection than the ones
// below it. Carry the end of every mullion through the fold.
function fold(A,B,n,rows,offset,stride=3){
  // On the upper strip the two ends lean at different angles.
  // Across a single broad quad the shared diagonal can come out
  // through the mullions. Split the glass at each bay instead.
  for(let i=0;i<n;i++){
    const ends=P=>[blend(...P,i/n),blend(...P,(i+1)/n)];
    course(ends(A),ends(B),1,mirror,rows,offset+i);
  }
  for(let i=0;i<=n;i+=stride){
    const t=i/n;
    bar(blend(...A,t),blend(...B,t),.042,iron);
  }
  for(let i=1;i<rows;i+=2){
    const f=i/rows;
    bar(blend(A[0],B[0],f),blend(A[1],B[1],f),.027,slate);
  }
}
// Project each short band of the glass onto the plan. The sill and
// the upper edge have different inclinations. A vertical envelope
// around both catches the camera long after it has cleared the glass.
function slopedWall([a,d],[p,q],rows){
  for(let i=0;i<rows;i++){
    const A=blend(a,p,i/rows),B=blend(d,q,i/rows);
    const C=blend(a,p,(i+1)/rows),D=blend(d,q,(i+1)/rows);
    const u=min(A[0],C[0])-.057,v=max(B[0],D[0])+.083;
    const r=max(A[2],C[2])+.087,s=max(B[2],D[2])+.087;
    wall([[u,face],[v,face],[v,s],[u,r]],D[1]+.047,A[1]-.038);
  }
}
const toe=[west,deck-.087,23.359],elbow=[west,hinge,24.216];
const cap=[west+.681,brow,20.341];
const bend=[-21.432,hinge,24.216],foot=[-34.638,deck-.087,23.359];
const tip=[-19.875,brow,20.341];
const frame=left(slot,toe[2],west);
{
  const A=[toe,foot],B=[elbow,bend],C=[cap,tip];
  fold(A,B,18,7,1,2);
  fold(B,C,18,3,1,2);
  bar(elbow,bend,.057,shadow);
  bar(toe,elbow,.093,slate);
  bar(elbow,cap,.084,silver);
  // The ground floor follows the glass. Higher collision bands keep
  // the camera out of the overhang without closing off the pavement.
  block(west+.033,foot[0]-.337,face-.136,toe[2]-.057,skirt,deck-.042,slate);
  slopedWall(A,B,16);
  slopedWall(B,C,10);
  // Return under the diagonal. The exposed soffit closes the gap
  // to the thin upright window frames at the back of the recess.
  const low=[foot[0],foot[1],face+.058],high=[bend[0],bend[1],face+.058];
  quad([foot,low,high,bend],silver);
  for(const d of [.064,.693,1.383,3.846,6.047]){
    bar([foot[0]+.023,foot[1],foot[2]-d],[bend[0]+.023,bend[1],bend[2]-d],.027,steel);
  }
  bar([foot[0]+.124,foot[1],foot[2]],bend,.187,pearl);
  bar([foot[0]+.372,deck,foot[2]-.029],[bend[0]+.258,hinge,bend[2]-.034],.116,zinc);

  // West entrance. Its small independent canopy sits below the
  // full-height glass, with a pair of splayed piers either side.
  const a=[west,deck-.087,slot],c=[west,hinge,slot],d=[cap[0],brow,slot];
  // The side doors sit on a separate low plinth.
  fold([a,toe],[c,elbow],14,7,4,2);
  fold([c,elbow],[d,cap],14,3,4,2);
  bar(c,elbow,.062,shadow);
  const door=12.348;
  bank(frame,frame.L+slot-door,6.154,deck,1,.203);
  const awning=deck+3.863;
  canopy(west-3.218,west+.144,door-4.319,door+4.319,awning-.468,awning,silver,pearl);
  edge(left(door-4.319,door+4.319,west-3.218),.066,8.572,
    awning-.476,awning-.402,-.052,.029,iron);
  for(const v of [door-3.461,door+3.461]){
    bar([west-2.617,awning-.002,v],[west+.18,awning+1.854,v],.04,slate);
    bolt(west-2.617,v,awning-.021,awning+.091,.118,silver);
  }
  for(let i=-2;i<=2;i++)for(const t of [1.015,2.637]){
    const v=door+i*1.626;
    lit(up(west-t-.124,west-t+.124,v-.146,v+.146,awning-.482).reverse(),'white');
  }
}


// The eyebrow over the meeting rooms turns the corner at the east
// columns. The section above the sloping jamb is pulled forwards and
// the next two bays are recessed into a band of dark mullions.
const upperEnd=[east+.865,hinge,20.036],upperTop=[east+.865,brow,18.728];
const jet=[-4.287,hinge,21.56],jetTop=[-3.163,brow,19.357];
{
  fold([bend,jet],[tip,jetTop],10,4,0,2);
  bar(bend,tip,.071,iron);
  bar(jet,jetTop,.054,slate);
  const start=24.19,end=31.51;
  const line=(a,d,s)=>blend(a,d,(s-a[0])/(d[0]-a[0]));
  const A=line(jet,upperEnd,start),B=line(jet,upperEnd,end);
  const C=line(jetTop,upperTop,start-1.04),D=line(jetTop,upperTop,end-1.04);
  fold([jet,A],[jetTop,C],18,4,5);
  fold([B,upperEnd],[D,upperTop],16,4,2,2);
  const inset=p=>[p[0],p[1],p[2]-.683];
  fold([inset(A),inset(B)],[inset(C),inset(D)],5,4,12,1);
  quad([A,inset(A),inset(C),C],slate);
  quad([inset(B),B,D,inset(D)],steel);
  quad([A,B,inset(B),inset(A)],slate);
  quad([inset(C),inset(D),D,C],iron);
  for(const [p,q]of [[A,C],[B,D]])bar(p,q,.09,steel);
  // The continuous silver cill and its shadow line sit under the
  // entire cantilever, even in front of the recessed bay.
  function lip(P,Q){
    const lower=([u,y,v])=>[u,y-.643,v+.013];
    const back=([u,y])=>[u,y-.643,face-.004];
    const high=([u,y,v])=>[u,y+.058,v+.039];
    quad([lower(P),lower(Q),high(Q),high(P)],pearl);
    quad([back(P),back(Q),lower(Q),lower(P)],silver);
    bar(lower(P),lower(Q),.054,steel);
    bar(high(P),high(Q),.059,pearl);
    wall([[P[0],face],[Q[0],face],[Q[0],Q[2]+.1],[P[0],P[2]+.1]],hinge+.077,hinge-.655);
    const count=round((Q[0]-P[0])/3.61);
    for(let i=0;i<count;i++){
      const [x,y,z]=blend(lower(P),lower(Q),(i+.5)/count);
      const w=mix(z,face,.453);
      lit(up(x-.221,x+.221,w-.073,w+.073,y-.014).reverse(),'white');
    }
  }
  slopedWall([bend,jet],[tip,jetTop],10);
  slopedWall([jet,A],[jetTop,C],18);
  slopedWall([inset(A),inset(B)],[inset(C),inset(D)],5);
  slopedWall([B,upperEnd],[D,upperTop],10);
  lip(bend,jet);
  lip(jet,upperEnd);
}

const south=front(0,east,face);
const mainDoor=-12.725;
{
  glazing(south,.137,east+34.539,deck-.067,sill,.07,52,6);
  glazing(south,.088,east+34.586,sill,hinge-.599,.083,52,6);
  const trim=(u,w,y,h,z,c)=>box(u,u+w,y,h,face+.038,face+z,c);
  for(let i=0;i<=52;i++){
    const u=-34.558+i*1.77;
    const low=u<-21.34?max(deck,deck+(u+34.5)*.964):deck;
    const h=u<-21.34?min(hinge-.681,low+.013):hinge-.69;
    if(u>=-21.34)trim(u-.033,.066,sill+.034,h,.19,silver);
    if(u>-22.2&&abs(u-mainDoor)>6.997)trim(u-.037,.074,deck-.056,sill-.032,.186,steel);
    if(i%5===0&&u>-18)trim(u-.062,.124,sill+.061,h,.216,pearl);
  }
  for(const y of [sill-.33,sill+.819,9.136,12.557])
    edge(south,.201,east+21.51,y,y+.081,.109,.161,silver);
  for(const i of [-1,1])bank(south,east-mainDoor-i*3.336,6.022,deck,0,.221);
  for(const i of [-1,0,1]){
    const p=mainDoor+6.742*i;
    block(p-.191,p+.191,face-.04,face+.533,deck-.037,sill-.27,silver);
  }
  const awning=4.943,w=21.621;
  canopy(-21.041,east,face-.17,w,awning-.492,awning,pearl,silver);
  box(-21.036,east,awning-.384,awning-.261,w+.018,w+.093,silver);
  for(let i=0;i<51;i++){
    const u=-20.624+i*1.531;
    quad(up(u,u+.029,face+.097,w-.007,awning-.507).reverse(),steel);
    if(i%2===0||u<-4){
      for(const depth of [18.824,20.579])
        lit(up(u+.49,u+.757,depth-.107,depth+.107,awning-.518).reverse(),'white');
    }
  }
  // The white slash framing the first bank of doors stops at the
  // pavement. Stack the collision strips along it so the opening
  // remains usable right up to the jamb.
  const point=(i,t)=>[-24.2+3.58*i,mix(deck,awning,i),t];
  const lip=i=>point(i,w);
  quad([point(0,face+.131),lip(0),lip(1),point(1,face+.131)],silver);
  for(let i=0;i<5;i++){
    const [u,y]=lip(i/5),[x,h]=lip((i+1)/5);
    wall(rect(u-.26,x+.35,face+.092,w+.09),h,y-.032);
  }
  const outer=([u,y,z])=>[u-.541,y,z+.072];
  quad([outer(lip(0)),lip(0),lip(1),outer(lip(1))],pearl);
  bar(lip(0),lip(1),.074,steel);
  // Below the upper walk the lobby opens onto a second court.
  const lowerFace=front(23.946,57.552,face+.036);
  glazing(lowerFace,.004,lowerFace.L-.003,lower-.021,deck-.218,.051,19,4);
  bank(lowerFace,14.178,5.664,lower,2,.137);
  for(let i=0;i<13;i++){
    const d=24.118+i*2.728;
    if(abs(d-43.374)<3.434)continue;
    block(d-.114,d+.114,face-.087,face+.271,lower-.321,deck-.148,steel);
  }
}


// The shallow storey on top of the glass is recessed behind round
// columns. One orange return is visible in the gap above them.
const highest=-62.57,point=59.619,turn=26.4,ridgeFront=20.387;
const shoulder=24.11,apex=u=>roofAt(u)-.866;
const fascia=u=>max(brow+.231,roofAt(u)-3.135);
const runEnds=[highest,turn,point];
{
  // Keep a real shadow gap between the columns and the mirror below.
  block(west+.103,point,slot+.14,ridgeFront,brow-.181,brow+.294,pearl,steel);
  block(west+.145,point,north+.02,slot+.231,brow-.271,brow+.32,pearl);
  const f=front(-59.29,point,14.734);
  for(let i=0;i<2;i++){
    const u=runEnds[i],d=runEnds[i+1];
    const a=max(-59.29,u);
    const h=brow+.236,v=14.734;
    const at=(x,z)=>[x,apex(x),z];
    prism(b,rect(a,d,north+.173,v),h,(x)=>apex(x),slate);
    wall(rect(a,d,north+.173,v),roofAt(a),h);
    course([[a,h,v+.106],[d,h,v+.106]],
      [[a,apex(a)-.233,v+.106],[d,apex(d)-.233,v+.106]],
      i?19:49,green);
    const P=(x,z)=>[x,roofAt(x)-.067,z];
    const panels=round((d-u)/9);
    for(let j=0;j<panels;j++){
      const l=mix(u,d,j/panels),r=mix(u,d,(j+1)/panels);
      for(let k=0;k<4;k++){
        const p=mix(north,ridgeFront,k/4),q=mix(north,ridgeFront,(k+1)/4);
        paint([P(l,q),P(r,q),P(r,p),P(l,p)],266,505,316,395);
      }
      bar(P(l,north),P(l,ridgeFront),.063,zinc);
    }
    // Fold the front sheet over the orange soffit, then close its
    // back. The crease in plan coincides with the change of roof pitch.
    const plane=(u,y)=>[u,y,ridgeFront+.083];
    const A=plane(u,fascia(u)),B=plane(d,fascia(d));
    const C=plane(u,roofAt(u)),D=plane(d,roofAt(d));
    course([A,B],[C,D],round((d-u)/3.181),alloy,6);
    bar(A,B,.053,steel);
    bar(C,D,.067,silver);
    const c=[u,A[1],13.935],e=[d,B[1],13.935];
    quad([c,e,B,A],i?slate:silver);
    const depth=ridgeFront-.472;
    const drop=t=>[t[0],t[1]-.448,depth];
    if(i===0){
      quad([drop(A),drop(B),B,A],copper);
      quad([[u,A[1]-.448,14.169],[d,B[1]-.448,14.169],drop(B),drop(A)],brick);
    }else{
      const nose=t=>[t[0],brow+.266,depth];
      quad([nose(A),nose(B),B,A],silver);
    }
    const rear=(p,h)=>[p,h,north-.103];
    const backLow=[rear(d,brow),rear(u,brow)];
    course(backLow,[rear(d,roofAt(d)),rear(u,roofAt(u))],
      round((d-u)/3.71),alloy,8);
    bar(...backLow,.079,zinc);
    bar(rear(d,roofAt(d)),rear(u,roofAt(u)),.059,silver);
  }
  // Oblique stop at the right end of the slit. The seating of the
  // diagonal is visible through the returns on both sides.
  quad([[17.739,brow+.213,19.441],[turn+.048,brow+.213,19.441],
    [turn+.048,fascia(turn)-.238,19.441],[13.151,fascia(13.151)-.222,19.441]],copper);
  bar([17.739,brow+.213,19.451],[13.151,fascia(13.151)-.222,19.451],.087,brick);
  for(let i=0;i<12;i++){
    const u=-57.727+i*6.283,v=17.94;
    const y=brow+.283,h=fascia(u)-.428;
    bolt(u,v,y-.03,h+.067,.477,pearl,14);
    bolt(u,v,y-.025,y+.115,.53,silver,14);
    bolt(u,v,h-.126,h+.011,.542,silver,14);
    lit(up(u+2.76,u+3.32,v-.126,v+.126,fascia(u+3.04)-.464).reverse(),'white');
  }
  // Use plain lettering for the building name. Keep the strokes on
  // the silver band and inside its narrow end at the east.
  const letters={pushQuad(k,a,d,c,e){lit([a,d,c,e],'amber');return true;}};
  signText(letters,(u,y,t)=>[u,y-.033*(u+48),ridgeFront+.12+t],
    name,-48,roofAt(-48)-2.159,1.174,{w:.126,hex:ink,d:.113,gap:.135});
}

// On the west return the silver shell leans out above the service
// court. The shadow joint and the kicked-up edge turn onto the rear.
{
  const w=left(north,slot,west);
  cladding(w,0,w.L,skirt,6.437,.064,7,26);
  const a=[west-.047,6.341,north-.132],d=[west-.047,6.341,slot+.061];
  const c=[highest,top,north-.132],e=[highest,top,slot+.061];
  for(let i=0;i<5;i++){
    const t=i/5,q=(i+1)/5;
    course([blend(a,c,t),blend(d,e,t)],[blend(a,c,q),blend(d,e,q)],8,alloy,8);
  }
  bar(a,d,.087,steel);
  bar(c,e,.072,silver);
  const end=[highest,top,ridgeFront+.082];
  course([[highest,fascia(highest),slot+.061],[highest,fascia(highest),ridgeFront+.082]],
    [e,end],7,alloy,6);
  quad([d,[west+.237,6.341,slot+.061],[west+.237,fascia(highest),slot+.061],
    [highest,fascia(highest),slot+.061]],slate);
  // Staggered bands of narrow windows along the upper stair.
  // Vary their starts and ends with the landings inside.
  function slit(t1,t2,j){
    const at=(s,y,depth)=>{
      const k=(y-6.341)/(top-6.341);
      return [mix(a[0],c[0],k)-depth,y,s];
    };
    assert.ok(t1<t2&&t1>north&&t2<slot);
    const h=7.634+j*.621,w=h+.473;
    const strip=(low,high,d,c)=>quad([at(t2,low,d),at(t1,low,d),
      at(t1,high,d),at(t2,high,d)],c);
    strip(h-.043,w+.052,.051,iron);
    const count=max(1,round((t2-t1)/1.413));
    for(let i=0;i<count;i++){
      const p=mix(t1,t2,i/count)+.026,q=mix(t1,t2,(i+1)/count)-.026;
      paint([at(q,h,.072),at(p,h,.072),at(p,w,.072),at(q,w,.072)],
        268,284,60,107);
    }
    strip(h-.047,h+.051,.091,steel);
  }
  for(let j=0;j<26;j++){
    const v=-19.374+3.35*sin(j*.372)+j*.322;
    if(j>2&&j<22)slit(v,v+2.343+(j%3)*.45,j);
    if(j>6&&j<19)slit(v+5.46,min(-1.729,v+8.961),j);
    if(j<4||j>22)slit(-12.715+j*.094,-8.812+j*.132,j);
  }
  const pier=[-59.364,brow+.229,slot];
  const floor=[-59.364,brow+.229,14.738];
  course([pier,floor],[[pier[0],apex(pier[0]),slot],[floor[0],apex(floor[0]),floor[2]]],
    8,green,1,8);
  for(const v of [.374,6.126,12.901]){
    bolt(-60.529,v,brow+.249,fascia(highest)-.261,.378,pearl,14);
  }
  wall([[highest,north],[west+.18,north],[west+.18,slot],[highest,slot]],top,6.341);
  wall(rect(highest,-59.31,slot,ridgeFront),top,fascia(highest));
}

// The tall edge over the east court is carried on a row of free
// standing columns. Glazing stops short of the projecting stair core.
{
  const E=point+.037;
  const f=right(rear,face,east);
  glazing(f,0,f.L,lower-.017,sill,.074,6);
  glazing(f,0,f.L,sill,hinge,.084,6);
  const high=[upperTop[0],brow,rear],low=[upperEnd[0],hinge,rear];
  fold([upperEnd,low],[upperTop,high],8,4,6,2);
  bar(upperEnd,upperTop,.097,pearl);
  quad([[east,hinge,rear],[east,hinge,upperEnd[2]],upperEnd,low],slate);
  for(const v of [8.2,12.989,17.778]){
    const u=60.136;
    const base=ellipse(u,v,.474,.474,12);
    body(base,skirt,brow+.153,pearl);
    bolt(u,v,hinge-.772,hinge-.589,.521,silver,12);
    bolt(u,v,lower-.124,lower+.554,.571,zinc,12);
    bolt(u,v,brow-.281,brow-.117,.509,steel,12);
  }
  const end=63.734;
  box(east-.016,end,brow-.059,brow+.417,rear-.621,ridgeFront+.039,pearl);
  wall(rect(east,end,rear-.621,ridgeFront+.039),brow+.417,brow-.063);
  const linked=right(north+.079,ridgeFront,E);
  const lowY=roofAt(point)-2.316;
  cladding(linked,0,linked.L,lowY,roofAt(point),.021,12,4);
  const roofCore=right(north,rear,returnX);
  cladding(roofCore,0,roofCore.L,skirt,brow+.088,.106,9,42);
  cladding(front(east,returnX,rear),0,returnX-east,skirt,brow+.023,.081,2,41);
  for(const y of [lower+.441,deck+.541,6.127,12.297,18.591]){
    edge(roofCore,.119,roofCore.L-.123,y,y+.19,.117,.222,silver);
    glazing(roofCore,6.315,roofCore.L-4.719,y+.236,y+1.094,.159,12,4);
  }
  const bands=right(-14.975,-5.109,returnX);
  for(let i=0;i<16;i++){
    const y=9.748+i*.113;
    edge(bands,0,bands.L,y,y+.082,.12,.214,steel);
  }
  for(let i=0;i<5;i++){
    const v=7.361+i*2.739;
    bar([E,lowY,v],[end-.159,brow+.403,v],.076,steel);
  }
  const topRoof=rect(point,returnX,north,rear);
  flat(b,topRoof,brow+.102,slate);
  const coping=right(north,rear,returnX);
  edge(coping,0,coping.L,brow-.171,brow+.408,-.314,.168,pearl);
}

// On the north service lane the hill meets the wall almost a full
// floor higher on the west. Keep the service doors on the low end.
// The ground at the foot of the opposite end may be much lower when
// offline, so run the concrete down to the foot of the entire hall.
// A shallow band between the glazing and the metal sheets holds
// the loading lights. The slats and the white markings on the
// driveway cross them as solid pieces, so no light covers a joint.
for(let j=0;j<13;j++)for(let i=0;i<369;i++){
  const v=(j-3)/6,u=(i-8)/144;
  const shutter=i<163,grey=shutter?[131,142,150]:[165,166,163];
  const edge=j<=1||j>=11||shutter&&(u<=-.01||u>=1.01)||!shutter&&(i<=175||i>=350);
  const x=(i-178)/169;
  const r=shutter?.738*bell(u-.284,v-.312,.363,.578)+.661*bell(u-.826,v-.296,.26,.611):
    .857*bell(x-.041,v-.481,.151,.437)+.841*bell(x-.61,v-.506,.164,.486)+
    .794*bell(x-.964,v-.548,.148,.529);
  // Only a little light reaches the outer lip of the loading dock.
  // Fade both sides of the pool before the shoulder changes pitch.
  const fade=t=>min(1,max(0,t));
  const cut=fade(7.893*x)*fade(7.516*(1-x))*fade(v*1.967);
  const light=edge?.017:shutter?.063+.761*r:.024+cut*(.058+.912*r);
  setPixel(6+i,303+j,grey,[139,156,178].map(t=>t*light));
  if(i<111){
    // Reflective paint under the canopy and the short return down
    // the drive. The brightest strip faces the pedestrian door.
    const glow=i<32?.378:i<64?.578:.164;
    const k=j<2||j>11?.016:glow*(.28+.72*bell(v-.506,0,.449,1));
    setPixel(392+i,303+j,[215,210,195],[198,195,177].map(t=>t*k));
  }
}
const dock=2.324;
{
  const f=back(0,returnX,north);
  const coat=(u,d,y,h,z,w,c)=>edge(f,u,d,y,h,z,w,c);
  const strip=(u,d,y,h,z,c)=>tint(f,u,d,y,h,z,c);
  const a=west-.021,d=returnX+.052;
  cladding(f,a,d,skirt,7.092,.089,38,21);
  cladding(f,a,d,7.092,brow+.095,.097,38,24);
  coat(a,d,6.807,7.114,.082,.18,slate);
  coat(a,d,brow-.487,brow+.026,.08,.202,steel);
  coat(a,d,7.112,7.214,.081,.253,silver);
  // The ends of these courses step clear of the stair on the
  // east side. The slot above the plant rooms is shorter.
  function band(u,d,y,h,n,skip){
    strip(u-.119,d+.119,y-.145,h+.197,.125,shadow);
    glazing(f,u,d,y,h,.162,n,skip);
    coat(u-.146,d+.146,y-.096,y+.037,.135,.283,steel);
    coat(u-.146,d+.146,h+.044,h+.16,.136,.477,pearl);
    for(let i=1;i<n;i+=3){
      const m=mix(u,d,i/n);
      coat(m-.047,m+.047,y-.012,h+.061,.135,.249,silver);
    }
    for(const u0 of [u,d])coat(u0-.063,u0+.063,y-.136,h+.193,.103,.283,iron);
  }
  band(-57.017,-32.422,8.576,10.425,13,0);
  band(-24.669,6.517,8.576,10.425,17,7);
  band(-57.017,6.517,14.16,16.243,32,6);
  band(16.454,37.171,14.16,16.243,11,2);
  band(43.042,58.374,14.16,16.243,8,9);
  band(17.487,33.573,2.551,4.145,10,15);
  for(const u of [-60.294,-28.427,10.591,39.225,60.996]){
    coat(u-.238,u+.238,skirt,brow-.261,.09,.247,zinc);
    coat(u-.067,u+.067,skirt,brow-.132,.178,.329,slate);
    for(let i=0;i<5;i++){
      const y=.217+i*4.427;
      coat(u-.178,u+.178,y,y+.099,.147,.356,silver);
    }
  }
  for(const u of [15.658,25.687,35.716,45.745,55.774]){
    strip(u-2.075,u+2.075,9.201,10.811,.132,shadow);
    for(let i=0;i<9;i++){
      const y=9.257+i*.177;
      strip(u-2.039,u+2.039,y,y+.098,.164,i%3?steel:zinc);
    }
  }
  // A recessed pair of vision panels, the keeper rail and a folding
  // canopy mark the loading door. Face the lamps onto the dock.
  const bay=45.439,u=bay-2.466,v=bay+2.466;
  strip(u-.281,v+.281,dock-.023,dock+4.811,.223,shadow);
  for(const x of [u,v]){
    coat(x-.134,x+.134,dock-.036,dock+4.827,.168,.42,silver);
    coat(x-.057,x+.057,dock+.131,dock+1.137,.417,.477,copper);
  }
  paint(panel(f,u+.142,v-.142,dock-.013,dock+4.584,.288),14,158,306,312);
  for(let i=0;i<25;i++){
    const y=dock+.072+i*.181;
    strip(u+.145,v-.145,y,y+.026,.301,slate);
  }
  for(let i=0;i<4;i++){
    const t=u+.297+i*1.113;
    strip(t,t+.971,dock+1.145,dock+1.668,.31,iron);
    glazing(f,t+.047,t+.929,dock+1.197,dock+1.617,.323,1,5+i);
  }
  wall(rect(u-.251,v+.251,north-.493,north+.082),dock+4.829);
  bank(f,51.773,3.774,dock,1,.291);
  const peak=dock+5.14;
  block(41.461,54.643,north-3.427,north+.21,peak-.384,peak,pearl,zinc);
  for(const x of [42.126,49.178,54.021]){
    const brow=peak-.306;
    const F=back(x-.426,x+.426,north-3.438);
    tint(F,0,F.L,brow-.018,brow+.129,.006,iron);
    lit(panel(F,.061,F.L-.061,brow+.019,brow+.092,.019),'white');
    bar([x,peak,north-3.173],[x,peak+2.283,north-.191],.071,slate);
    lit(up(x-.337,x+.337,north-2.674,north-2.516,peak-.416).reverse(),'white');
  }
  for(const i of [-1,1]){
    const u=bay+3.213*i,v=north-1.428;
    const post=ellipse(u,v,.153,.153,10);
    body(post,dock-.018,dock+.862,slate);
    for(const y of [.234,.606])bolt(u,v,dock+y,dock+y+.118,.172,copper);
  }
}

// A level threshold and a short concrete landing run to the two
// bollards. Past the drain the drive slopes into the service lane.
// Narrow asphalt shoulders descend below all three terrain surfaces.
{
  const L=31.717,R=65.629,A=41.828,B=53.827;
  const v=-39.246,w=-26.738,z=north+.308;
  const drive=0xa5a6a3,edge=0x777d80;
  const lip=-1.132,tail=-2.596;
  grade(A,B,w,z,dock,(a,d,c,b)=>paint([d,c,b,a],184,353,306,312));
  grade(A,B,v,w,[lip,lip,dock,dock],drive);
  grade(L,A,w,z,[.106,dock,dock,.634],edge);
  grade(L,A,v,w,[lip,lip,dock,.106],edge);
  grade(B,R,w,z,[dock,-2.193,-1.892,dock],edge);
  grade(B,R,v,w,[lip,tail,-2.193,dock],edge);
  const barrow=(a,d,v,w,c,off=.014)=>quad(up(a,d,v,w,dock+off),c);
  barrow(A+.07,B-.07,w+.247,w+.485,iron);
  for(let i=0;i<81;i++){
    const u=A+.133+i*.145;
    barrow(u,u+.044,w+.261,w+.47,steel,.025);
  }
  for(const u of [43.174,47.649]){
    paint(up(u,u+.107,w+.687,north-.417,dock+.017),398,418,306,312);
    const H=r=>mix(lip,dock,(r-v)/(w-v))+.018;
    const p=-33.607,q=w+.014;
    paint([[u,H(q),q],[u+.107,H(q),q],[u+.107,H(p),p],[u,H(p),p]],464,492,306,312);
  }
  for(let i=0;i<5;i++){
    const u=50.746+i*.531;
    paint(up(u,u+.309,w+.932,north-.826,dock+.016),431,449,306,312);
  }
  wall(rect(west-.011,returnX+.054,north-.287,north+.061),brow-.083);
  distant(41.5,54.6,north-3.4,north,7,7.5,silver);
}

// Fold the ends of the roof down behind the parapet. Aprons and
// skylights follow the two pitches. The ventilation plant sits on a
// level curb cut into the shallower slope, below the high west edge.
{
  const at=(u,v,y=0)=>[u,roofAt(u)-.067+y,v];
  function sheet(a,d,v,w,y,c){
    quad([at(a,w,y),at(d,w,y),at(d,v,y),at(a,v,y)],c);
  }
  for(const [a,d]of [[highest,turn],[turn,point]]){
    for(const v of [ridgeFront-.391,north+.386]){
      sheet(a,d,v-.133,v+.133,.022,slate);
      bar(at(a,v+.148,.026),at(d,v+.148,.026),.041,silver);
    }
    for(let i=0;i<2;i++){
      const v=i?north:ridgeFront,w=i?v-.121:v+.091;
      sheet(a,d,min(v,w),max(v,w),.046,silver);
    }
  }
  for(const u of [highest+.138,turn,point-.138]){
    bar(at(u,north,.023),at(u,ridgeFront,.023),.058,silver);
  }
  for(let i=0;i<5;i++){
    const l=-45.737+i*13.278,r=l+2.812;
    for(let j=0;j<2;j++){
      const v=j?-10.125:2.733,w=v+8.375,m=(l+r)/2;
      sheet(l-.24,r+.24,v-.157,w+.157,.039,iron);
      prism(b,rect(l,r,v,w),roofAt(r)-.093,u=>roofAt(u)+.144,steel);
      wall(rect(l-.043,r+.043,v,w),roofAt(l)+.27,roofAt(r)-.113);
      for(let k=0;k<2;k++){
        const a=k?m:l,d=k?r:m;
        const P=(u,v,h=0)=>at(u,v,h+(u===m?.367:.211));
        paint([P(a,w),P(d,w),P(d,v),P(a,v)],36+25*i,83+25*i,58,126);
        for(let n=0;n<=4;n++){
          const z=mix(v,w,n/4);
          quad([P(a,z+.035,.024),P(d,z+.035,.024),P(d,z-.035,.024),P(a,z-.035,.024)],pearl);
        }
      }
      b.pushTri(0,at(l,w,.211),at(r,w,.211),at(m,w,.367),silver);
      b.pushTri(0,at(r,v,.211),at(l,v,.211),at(m,v,.367),silver);
      bar(at(m,v,.365),at(m,w,.365),.04,silver);
    }
  }
  // Intake slats face the service lane below the fan decks.
  for(const start of [9.688,17.773]){
    const end=start+6.864,v=-18.663,w=-12.635;
    const low=roofAt(end)-.148,topY=roofAt(start)+.439;
    block(start,end,v,w,low,topY,steel,slate);
    box(start-.113,end+.113,topY-.12,topY+.072,v-.142,w+.147,silver);
    const panel=back(start,end,v);
    tint(panel,.397,6.477,topY-.472,topY-.153,.044,iron);
    for(const h of [.212,.304,.394])edge(panel,.444,6.426,topY-h,topY-h+.046,.02,.077,zinc);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const x=start+1.723+i*3.396,z=v+1.43+j*3.177;
      bolt(x,z,topY+.063,topY+.304,1.073,zinc,14);
      flat(b,ellipse(x,z,.873,.873,14),topY+.32,iron);
      for(let r=0;r<7;r++){
        const t=(r-3)*.235,d=Math.sqrt(.743-t*t);
        quad(up(x+t-.026,x+t+.026,z-d,z+d,topY+.332),steel);
      }
    }
    wall(rect(start-.124,end+.124,v-.15,w+.15),topY+.358,topY);
  }
  for(const u of [32.364,44.325,54.279]){
    sheet(u,u+.437,north+.851,9.386,.031,zinc);
    sheet(u-.037,u+.068,north+.851,9.386,.052,steel);
  }
}

// Paving, door washes and stair lights share the last part of the
// window sheet. Leave unlit gutters along the edges so a low mip
// cannot put a line of light onto the stone.
for(let j=0;j<54;j++)for(let i=0;i<122;i++){
  const u=i/122,v=j/54;
  const speck=4*sin(2.1*i+j*1.609)+2*cos(3*j-i)+2*sin(17*u+6*v);
  const long=i%15,side=j%9,band=j===0||j===53;
  const joint=side===0||long===0?-18:side===1||long===1?6:0;
  const tile=cos(floor(j/9)*34.16+floor(i/15)*37.2);
  const stone=[186,179,166].map(t=>t+joint+speck+tile*5-(band?19:0));
  setPixel(5+i,451+j,stone,[2,2,3]);
  const edge=abs(u-.5)>.47||v<.063||v>.968;
  const pool=bell(u-.241,v-.216,.219,.371)+bell(u-.746,v-.207,.226,.389);
  const level=edge?.028:.062+pool*.815*(joint<0?.52:.97);
  setPixel(137+i,451+j,stone,[98,77,51].map(t=>t*level));
  // A pale granite nosing catches light from the narrow riser below.
  const x=abs(u-.5);
  const toe=19*bell(v-.457,0,.034,1),seam=i%20===0?-18:0;
  const lamp=x>.292&&x<.413&&j>35&&j<41;
  const spill=.341*bell(x-.348,v-.246,.138,.233)+.188*bell(v-.442,0,.056,1);
  const level2=lamp?1:edge?.023:j<29?.071+spill:.048+.321*bell(x-.345,v-.71,.095,.168);
  const grey=lamp?[252,223,172]:[154,148,139].map(t=>t+seam+toe+speck-(j>28?59:0));
  setPixel(268+i,451+j,grey,[231,171,88].map(t=>t*level2));
}
function flagstones(a,d,v,w,height,count,rows,litAt=()=>false){
  for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
    const u=mix(a,d,i/count),r=mix(a,d,(i+1)/count);
    const s=mix(v,w,j/rows),t=mix(v,w,(j+1)/rows);
    const x=litAt((u+r)/2,j)?137:5;
    grade(u,r,s,t,height,(A,D,C,B)=>paint([D,C,B,A],x,x+120,451,504));
  }
}

// Two courts at different levels. The raised walk continues over
// the garden entrance. Its soffit clears the lower doors and the
// colonnade turns inwards before the stair starts.
const stairStart=10.706,rise=.16,tread=.562,rest=2.636;
const stairEnd=stairStart+25*tread+2*rest;
const gardenEdge=60.681,stairBack=23.576,stairFront=31.835,southEdge=37.883;
const walkway=57.581,patio=-67.841;
{
  flagstones(patio,stairStart,16.891,southEdge,deck,12,4,
    (u,j)=>j===0&&abs(u-mainDoor)<7.369);
  flagstones(patio,west+.443,7.574,16.891,deck,1,2,()=>true);
  flagstones(stairStart,walkway,16.89,stairBack,deck,7,1);
  block(stairStart-.113,stairEnd,16.76,stairBack+.224,skirt,deck-.03,steel);
  const soffit=deck-.391;
  canopy(stairEnd-.119,walkway,16.729,stairBack,soffit,deck-.017,silver,slate);
  const rail=front(stairStart,walkway,stairBack);
  edge(rail,0,rail.L,deck-.216,deck+.052,-.132,.06,pearl);
  edge(rail,0,rail.L,deck-.384,deck-.257,-.113,.083,zinc);
  const flank=right(16.875,stairBack,walkway);
  edge(flank,0,flank.L,soffit,deck+.018,-.147,.075,pearl);
  const core=right(16.875,stairBack,stairEnd);
  cladding(core,0,core.L,skirt,soffit,.066,3,19);
  flagstones(stairEnd,gardenEdge,16.864,southEdge,lower,5,4,
    (u,j)=>j===0&&abs(u-43.374)<6.227);
  for(let i=0;i<5;i++){
    const u=31.072+i*6.417;
    if(abs(u-43.374)<2.057)continue;
    block(u-.164,u+.164,stairBack-1.155,stairBack-.765,skirt,soffit+.028,silver);
    box(u-.233,u+.233,lower-.016,lower+.387,stairBack-1.226,stairBack-.693,zinc);
    lit(up(u-.128,u+.128,stairBack-2.211,stairBack-1.627,soffit-.017).reverse(),'white');
  }
  // The level route beside the hall gives way to a separate
  // sloping walk along the south edge of the two courts.
  grade(stairStart,stairEnd,stairFront-.008,southEdge,[deck,lower,lower,deck],stone);
  distant(stairStart,walkway,16.9,stairBack,deck-.404,deck,pearl);
  distant(stairStart,stairEnd,16.9,stairBack,lower,deck-.411,zinc);
}

// The nosing and the platform for each tread end on the same line.
// The two landings interrupt both handrails and their side walls.
{
  const v=stairBack+.229,w=stairFront-.183;
  let x=stairStart,y=deck;
  const rail=(u,r,h,k)=>{
    const a=stairFront-.103;
    const A=[u,h+.209,a],B=[r,k+.209,a];
    const low=(x,z)=>[x,skirt,z];
    const side=(p,d)=>[p[0],p[1],p[2]+d];
    quad([low(u,a+.11),low(r,a+.11),side(B,.11),side(A,.11)],granite);
    quad([low(r,a-.11),low(u,a-.11),side(A,-.11),side(B,-.11)],slate);
    quad([side(A,.11),side(B,.11),side(B,-.11),side(A,-.11)],silver);
    const n=max(1,round((r-u)/1.402));
    for(let j=0;j<n;j++){
      const [x,y]=blend(A,B,j/n),[d]=blend(A,B,(j+1)/n);
      wall(rect(x,d,a-.114,a+.115),y+.873);
      bar([x,y-.098,a],[x,y+.888,a],.044,slate);
    }
    for(const z of [a,stairBack+.423]){
      for(const m of [.315,.87]){
        bar([u,A[1]+m,z],[r,B[1]+m,z],.047,z===a?silver:iron);
      }
      if(z!==a)for(let j=0;j<n;j++){
        const [x,y]=blend(A,B,j/n);
        bar([x,y+.785,stairBack+.183],[x,y+.87,z],.038,iron);
      }
    }
  };
  wall(rect(stairStart,stairEnd,stairBack+.191,stairBack+.443),deck);
  for(const count of [8,8,9]){
    const corner=x,level=y;
    for(let i=0;i<count;i++){
      const p=x+tread;
      grade(x,p,v,w,y,(A,D,C,B)=>paint([C,B,A,D],268,389,454,477));
      const f=right(v,w,p);
      if(i%3===0){
        paint(panel(f,0,f.L,y-rise-.008,y),268,389,481,502);
      }else tint(f,0,f.L,y-rise-.008,y,0,granite);
      quad(up(p-.053,p-.01,v,w,y+.008),cream);
      x=p;y-=rise;
    }
    rail(corner,x,level,y);
    if(x<stairEnd-.01){
      grade(x,x+rest,v,w,y,(A,D,C,B)=>paint([C,B,A,D],137,257,451,504));
      rail(x,x+rest,y,y);
      x+=rest;
    }
  }
  assert.ok(abs(y-lower)<.00001&&abs(x-stairEnd)<.00001);
  for(const z of [stairBack+.393,stairFront-.103]){
    block(x-.033,x+.238,z-.107,z+.103,skirt,lower+1.081,iron,silver);
    lit(panel(right(z-.069,z+.069,x+.249),0,.138,lower+.591,lower+.966),'warm');
  }
}


// Use the two planes of the slope for the paving and for the grass
// on both sides of it. At each cut the middle point lies on their
// common diagonal. No floating kerbs when the terrain rises to meet it.
const turf=0x889460;
function verge(walks,alongZ=false){
  return (A,D,C,B)=>{
    const x=alongZ?2:0;
    const section=t=>[blend(A,alongZ?D:B,t),blend(A,C,t),blend(alongZ?B:D,C,t)];
    const from=A[x],to=C[x],cuts=[from,to];
    for(const [u,d]of walks)for(const s of [u-.231,u,d,d+.231])
      if(s>from&&s<to)cuts.push(s);
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const l=cuts[i-1],r=cuts[i],mid=(l+r)/2;
      const path=walks.find(([a,d])=>mid>a-.231&&mid<d+.231);
      const colour=path?mid>path[0]&&mid<path[1]?stone:granite:turf;
      const [a,b,c]=section((l-from)/(to-from)),[p,q,s]=section((r-from)/(to-from));
      for(const patch of [[a,b,q,p],[b,c,s,q]])quad(alongZ?patch.reverse():patch,colour);
    }
  };
}
const park=verge([[-65.92,-61.334],[-19.715,-5.717],[2.153,7.371],
  [31.018,35.234],[40.312,46.437],[56.94,60.107]]);

// Carry the sloping approaches below the lowest of the streamed
// surfaces. Match each break in the apron across its full edge.
const side=-77.704,eastPath=70.655,farEdge=54.931;
{
  const z=.464,k=7.574;
  grade(side,patio,z,k,[-.103,-.101,deck,.087],turf);
  grade(patio,west+.443,z,k,[-.101,-.109,deck,deck],stone);
  grade(side,patio,k,southEdge,[.087,deck,deck,.087],verge([[8.485,16.213],[24.889,30.345]],true));
  // Walk between the three round supports on the east court.
  // Ease the outside edge into the slope towards the office.
  const outer=-5.728,mid=-5.973,edge=-6.449;
  const a=rear-.276,d=16.864;
  grade(east-.194,gardenEdge,a,d,[-3.618,-3.683,lower,lower],stone);
  grade(gardenEdge,eastPath,a,d,[-3.683,outer,mid,lower],verge([[9.417,15.916]],true));
  grade(gardenEdge,eastPath,d,southEdge,[lower,mid,edge,lower],verge([[18.535,21.668],[25.272,31.676]],true));
  const cuts=[
    [side,.087,-.324],[patio,deck,-.271],[-38.519,deck,-.475],
    [-17.677,deck,-1.113],[-.019,deck,-2.551],[stairStart,deck,-3.824],
    [stairEnd,lower,-5.488],[gardenEdge,lower,-7.624],[eastPath,edge,-9.224],
  ];
  for(let i=1;i<cuts.length;i++){
    const [u,y,p]=cuts[i-1],[r,h,q]=cuts[i];
    grade(u,r,southEdge,farEdge,[y,h,q,p],park);
  }
}

// The rail above the stair continues over the garden. Keep the
// collision band at the rail itself, clear of the lane below it.
function guardRail(f,steps){
  const base=deck+.037,top=base+1.093;
  wall(panelBox(f,0,f.L,-.114,.117),top+.091,deck-.027);
  edge(f,0,f.L,base-.049,base+.079,-.118,.122,silver);
  for(let i=0;i<=steps;i++){
    const p=f.L*i/steps;
    edge(f,p-.038,p+.038,base,top,-.051,.052,steel);
    edge(f,p-.086,p+.086,base+.039,base+.167,-.087,.094,iron);
    if(i%4===2)lit(panel(f,p-.037,p+.037,base+.227,base+.358,.076),'white');
  }
  for(const h of [.324,.547,.786])edge(f,0,f.L,base+h,base+h+.038,-.026,.028,zinc);
  edge(f,-.049,f.L+.054,top-.046,top+.043,-.071,.09,pearl);
}
guardRail(front(stairStart+.017,walkway-.134,stairBack-.102),31);
guardRail(right(face+.122,stairBack-.102,walkway-.134),4);

// The last strip in the atlas holds a ribbed mat, warning studs and
// straight ribs. Ten studs span two tiles. Leave a dark gutter around
// the patches so their neighbours cannot light them from a distance.
for(let j=0;j<104;j++)for(let i=0;i<110;i++){
  const x=i-5,y=j-4;
  const groove=(x+100)%5,slot=(y+100)%5;
  const tile=(x+100)%25;
  let rgb=[102,103,96],power=[2,2,2];
  if(y>=-1&&y<32){
    const k=slot===0?-28:slot===1?22:0;
    rgb=[79,86,88].map(v=>v+k+(tile===0?-17:0));
    power=[4,6,6];
  }else if(y>33){
    const dot=y<65;
    const row=y-(dot?37:69);
    const split=tile===0||row===0||row===24;
    const light=dot?max(0,1-hypot(groove-1.7,slot-1.7)/2):slot===1?1:0;
    const dark=dot?max(0,1-hypot(groove-2.7,slot-2.7)/2):slot===3?.83:0;
    const d=split?-56:light*61-dark*67+cos(x+.13*j)*3;
    rgb=[226,177,72].map(v=>v+d);
    power=[43,31,11].map(v=>v*(1+d/205));
  }
  setPixel(398+i,403+j,rgb,power);
}
const studs=[403,502,444,468],ribs=[403,502,476,500];
function paving(P,n,texture){
  const [a,d,c,e]=P;
  for(let j=0;j<n;j++){
    const u=j/n,v=(j+1)/n;
    paint([blend(a,d,u),blend(a,d,v),blend(e,c,v),blend(e,c,u)],...texture);
  }
}
function threshold(x,v,y,turn=false){
  const surface=(a,d,p,q,h)=>{
    const t=(u,r)=>turn?[x-r,y+h,v+u]:[x+u,y+h,v+r];
    return [t(a,q),t(d,q),t(d,p),t(a,p)];
  };
  quad(surface(-2.82,2.82,.276,1.481,.012),slate);
  paving(surface(-2.749,2.749,.333,1.417,.021),2,[403,502,407,435]);
  paving(surface(-2.388,2.388,1.718,2.019,.015),4,studs);
  const reach=turn?4.891:6.839;
  const [a,d,c,e]=surface(-.146,.146,2.033,reach,.014);
  paving([d,c,e,a],turn?2:4,ribs);
  for(const u of [-2.336,2.336]){
    quad(surface(u-.171,u+.171,1.511,1.68,.013),iron);
    lit(surface(u-.104,u+.104,1.553,1.634,.02),'warm');
  }
}
for(const d of [-3.336,3.336])threshold(mainDoor+d,face,deck);
threshold(43.374,face,lower);
threshold(west,12.348,deck,true);
for(const [x,y]of [[stairStart-.831,deck],[stairEnd+.528,lower]]){
  const [a,d,c,e]=up(x,x+.319,stairBack+.833,stairFront-.781,y+.016);
  paving([d,c,e,a],6,studs);
}
// The narrow drain outside the landing follows the direction of the
// door fronts. Interrupt it at the two strips of guidance paving.
for(const [a,d]of [[-60.68,-17.664],[-7.74,9.161]]){
  const v=25.004;
  quad(up(a,d,v,v+.192,deck+.013),steel);
  for(const u of [.046,.119])quad(up(a,d,v+u,v+u+.027,deck+.018),iron);
  for(let i=a+.523;i<d-.073;i+=1.221)quad(up(i,i+.026,v,v+.192,deck+.024),silver);
}

// The row of green over the sunken entrance sits just inside the rail.
// Its base starts at walk level. Nothing below the soffit is blocked.
const bedGreens=[0x51693a,0x717c42,0x425d39,0x647641,0x7f873b,0x516f4c];
function shrub(u,v,y,rise,r,i){
  addBlob(b,{x:u,y:y+rise*.435,z:v,rx:r,ry:rise*.661,rz:r*.817,
    midHex:bedGreens[i%bedGreens.length],sub:0,seed:601+17*i,jit:.177});
}
for(const [start,end]of [[13.14,27.554],[29.404,40.869],[42.817,55.373]]){
  const v=22.434,w=23.188,base=deck+.571;
  block(start,end,v,w,deck-.022,base,slate,granite);
  quad(up(start+.116,end-.116,v+.087,w-.092,base+.008),0x403e36);
  box(start-.02,end+.026,base-.071,base+.031,v-.07,v+.067,silver);
  box(start-.02,end+.026,base-.071,base+.031,w-.061,w+.06,silver);
  const n=round((end-start)/.695);
  for(let j=0;j<n;j++){
    const u=mix(start+.071,end-.071,(j+.5)/n);
    shrub(u,v+.394+.115*(random()-.5),base,.413+.48*random(),.489+.102*random(),j+floor(start*13));
    if(j%5===2){
      const F=back(u-.186,u+.186,v-.014);
      tint(F,0,F.L,deck+.201,deck+.346,.011,iron);
      lit(panel(F,.036,F.L-.036,deck+.24,deck+.306,.024),'warm');
    }
  }
}

// Evergreen windbreak at the uphill end of the square. A low seat
// along the stone edge faces the doors. Leave the access walks free.
const seats=[
  [-59.193,-48.324,deck],[-46.251,-40.782,deck],[-38.978,-33.884,deck],
  [-32.181,-27.643,deck],[-5.126,-4.115,deck],[-2.126,.788,deck],
  [48.963,52.257,lower],[54.163,56.378,lower],
];
const loam=0x594834,bark=0x694833,cedar=0x926f4e;
function juniper(u,v,y,h,extent){
  const f=random()*2*PI;
  const tip=x=>[u+.071*x*sin(5*x+f),y+h*x,v+.066*x*cos(6*x+f)];
  const paint=[0x314934,0x3a5739,0x4a6237,0x576931,0x737e3c];
  const ring=(height,r)=>Array.from({length:7},(_,i)=>{
    const a=2*PI*i/7+f+.157*height,p=tip(height);
    const size=r*extent*(.84+.26*random());
    return [p[0]+cos(a)*size,p[1]+h*(random()-.5)*.082,p[2]+sin(a)*size*.863];
  });
  const ground=tip(-.137),start=ring(.139,1),mid=ring(.573,.829),near=ring(.881,.441),end=tip(1);
  for(let i=0;i<7;i++){
    const j=(i+1)%7;
    b.pushTri(0,ground,start[i],start[j],paint[0]);
    quad([start[i],mid[i],mid[j],start[j]],paint[i%3]);
    quad([mid[i],near[i],near[j],mid[j]],paint[(i+2)%3+1]);
    b.pushTri(0,near[i],end,near[j],paint[i%2+3]);
  }
  // The lower tier spreads below the point where the trunk divides.
  // Lift the ends of the branchlets, with the smallest ones near the tip.
  for(let k=0;k<6;k++){
    const a=f+2.452*k,t=.247+.101*k,w=extent*(.614-.046*k);
    const [x,bh,z]=tip(t);
    addBlob(b,{x:x+.676*w*cos(a),y:bh,z:z+.612*w*sin(a),sub:0,
      rx:w*1.118,ry:h*(.186+.087*random()),rz:w*1.007,midHex:paint[(k+2)%4],
      jit:.241,flattenBottom:.857,seed:floor(random()*1e6)});
  }
}
for(const [a,d,y]of seats){
  const v=38.396,w=40.097,top=y+.523;
  block(a,d,v,w,y-.813,top,granite,stone);
  quad(up(a+.113,d-.107,v+.428,w-.132,top+.011),loam);
  const count=max(1,round((d-a)/1.439));
  for(let j=0;j<count;j++){
    const x=mix(a,d,(j+.5)/count),h=1.301+random()*.777;
    if(a<-25&&j%3!==1)juniper(x,w-.753,top,h,min(.686,(d-a)*.417));
    else shrub(x,w-.764,top,.603+.246*random(),min(.85,(d-a)*.466),j+round(d+75));
  }
  const n=round((d-a)/2.612);
  if(n<1)continue;
  for(let i=0;i<n;i++){
    const u=mix(a,d,(i+.5)/n),l=min(.976,(d-a)/(2*n)-.172);
    for(const p of [u-l+.234,u+l-.234])
      box(p-.063,p+.063,top,top+.056,v-.039,v+.436,slate);
    for(let k=0;k<4;k++){
      const z=v-.054+.119*k;
      box(u-l,u+l,top+.047,top+.097,z,z+.099,k%2?cedar:0x9c7853);
    }
    const face=back(u-.366,u+.366,v-.009);
    tint(face,0,face.L,y+.167,y+.306,.012,slate);
    lit(panel(face,.066,face.L-.066,y+.233,y+.278,.019),'warm');
  }
}

// Pines behind the seating edge lean out over the verge. Keep the
// first fork above eye level and the stem inside the planter.
function pine(x,y,h,angle){
  const v=39.239,tone=[0x27432f,0x416234,0x3b5432,0x506534];
  const trunk=(f,du=0,dv=0)=>[x+f*(.459*sin(3.81*f+angle)+.334)+du,y+h*f,
    v+.141*f*cos(angle+7.82*f)+dv];
  const top=trunk(1);
  let p=trunk(.021);
  for(const t of [.323,.606,.803,1]){
    const next=trunk(t);
    bar(p,next,.237-.141*t,bark);
    p=next;
  }
  // Keep the lower trunk solid from the top of the stone rim to the first fork.
  wall(rect(x-.197,x+.257,v-.187,v+.189),y+h*.352,y+.51);
  const leaves=([u,k,z],d,w,idx)=>addBlob(b,{x:u,y:k,z,sub:0,rx:d,ry:w,rz:d*.914,
    midHex:tone[idx%4],flattenBottom:.61,jit:.241,seed:floor(random()*1e6)});
  leaves(top,.848,.486,2);
  for(let j=0;j<5;j++){
    const a=angle+j*2.457,t=.518+j*.093,size=1.521-.193*j;
    const tip=(f,r,d=0)=>trunk(f,cos(a+d)*size*r,sin(a+d)*size*r);
    const mid=tip(t-.088,.626),end=tip(t,1);
    bar(trunk(t-.183),mid,.107-.009*j,bark);
    bar(mid,end,.071-.008*j,bark);
    leaves(end,.904-.063*j,.397+.287*random(),j+1);
    leaves(tip(t+.047,.687,.539),.694-.031*j,.385,j+2);
    leaves(tip(t-.034,1.104,-.404),.532-.026*j,.321,j+4);
  }
}
pine(-56.491,deck,5.523,2.153);
pine(-36.863,deck,6.082,4.121);
pine(-.627,deck,4.991,3.481);
pine(50.764,lower,5.932,1.63);
pine(55.374,lower,5.021,.552);

// A narrow post light at the edge of each main approach. Socket the
// bases into the berm. The return over the path is above head height.
for(const [u,y]of [[-61.143,deck],[-19.556,deck],[8.128,deck],[38.338,lower],[56.942,lower]]){
  const v=38.619,h=y+3.853;
  block(u-.168,u+.168,v-.168,v+.168,y-1.088,y+.19,granite,slate);
  block(u-.07,u+.07,v-.07,v+.07,y+.132,h,iron);
  box(u-.093,u+.093,y+.184,y+.479,v-.095,v+.092,zinc);
  block(u-.086,u+.086,v-.961,v+.091,h-.117,h,slate);
  bar([u,h-.573,v-.049],[u,h-.107,v-.516],.041,iron);
  lit(up(u-.062,u+.062,v-.907,v-.295,h-.131).reverse(),'white');
  lit(panel(back(u-.064,u+.064,v-.968),0,.128,h-.093,h-.026),'white');
  lit(panel(front(u-.048,u+.048,v+.077),0,.096,y+.667,y+.839),'warm');
}

// Keep the office across the service lane and the separate visitor
// centre outside the exclusion, including their yards and trees.
const plan=project([[-69.953,-26.17],[30.956,-26.17],[30.956,-39.674],
  [66.138,-39.674],[66.138,-26.17],[67.387,-26.17],
  [67.387,5.965],[71.132,5.965],[71.132,55.438],[-78.343,55.438],
  [-78.343,-.207],[-69.953,-.207]]);
await writeOffice({id,name,title:'Government Sejong Convention Center',gu:'세종특별자치시 어진동',
  x,z,ry,top:top+.072,deck,dem:34.2,groundOffset:[2,18,0],plan,coll,plat,viewColl,far,
  walls:far.map(()=>0),radius:99,treeRadius:23.171,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,excludeUnderstory:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Government Sejong Convention Center. Generated by scripts/gen-sejong-convention-center.mjs. OpenStreetMap contributors (ODbL), way 468773532. Estimated heights, folds in the glass and metal envelope, courtyard and lighting. See audit/regional-landmarks/sejong-convention-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [48.146,-30.357,13.728,'하역장 진입로'],[-49.303,-9.522,24.672,'서측 외벽'],[-20.736,-9.415,23.134,'본관 서쪽'],
  [12.768,-9.745,21.647,'본관 동쪽'],[43.552,-9.781,23.84,'하역장'],
  [-48.829,13.851,22.738,'서쪽 로비'],[-19.66,15.736,23.651,'본관 출입구'],
  [7.583,13.885,22.475,'중앙부'],[39.638,12.721,21.736,'동쪽 로비'],
  [57.223,3.916,14.273,'동쪽 기둥'],[-35.158,31.482,16.738,'광장 서쪽'],
  [-7.741,30.53,17.811,'광장 중앙'],[23.566,30.548,16.334,'바깥 계단'],
  [46.621,26.911,15.857,'저층 마당'],
]);
