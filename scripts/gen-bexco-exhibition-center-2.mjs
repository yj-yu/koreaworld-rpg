// BEXCO Exhibition Center 2 beside APEC-ro in Busan. The venue
// gives each of its two stacked halls a 207 by 48 m floor, with
// 12 m clear on 1F and 10 m on 3F. The shell, glazing, ramps,
// meeting rooms, roof heights and plaza levels are estimates.
// OpenStreetMap contributors (ODbL), ways 308672919 and 396366101.
import {ellipse,farBox,flat,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {PI,hypot,sin,cos,abs,max,min,round,floor}=Math;
const id='bexco-exhibition-center-2',name='벡스코 제2전시장';
const x=190337,z=266367,ry=-146.3*PI/180;
const skin=civicGlass({seed:308672919,base:[26,78,94],rough:.246,metal:.185,
  amber:[[23,47,77],[191,229,253]]});
const {b,setPixel,paint,glass,lit,entrance}=skin;
const {grade,plat,project,plane}=civicGrade(b,ry);
const skirt=-8.837,deck=.343,top=36.417;
const {coll,viewColl,far,wall,body,block,distant,box,bar,quad,panel,up,
  front,back,left,right,lampText,doorBanks}=conventionKit(skin,ry,skirt);
const steel=0x717d82,rim=0x97a4a6,iron=0x36454c,slate=0x556169;
const zinc=0xb8bfc2,silver=0xcfd5d4,pearl=0xedeee7,concrete=0xa8a49f;
const cream=0xdad9ce,sand=0xc3b8a5,marine=0x26556b,azure=0x37728a;
const navy=0x153642,blue=0x165888,bronze=0x9c7354,amber=0xe8a94c;
const doors=[0,1,2].map(i=>entrance({slot:i,leaves:4,left:8+i*134,top:269,glow:.81-i*.07}));
const bank=doorBanks(doors,{iron,rim,pearl,silver});
const frame=(P,i)=>wallFrame(P[i],P[(i+1)%P.length]);
const rail=(f,a,d,y,h,s,t,c)=>rib(b,f,a,d,y,h,s,t,c);
const patch=(f,a,d,s,t)=>[[a,s],[d,s],[d,t],[a,t]].map(([u,v])=>{
  const [p,,q]=f.at(u,0,v);
  return [p,q];
});
const interp=(a,d,t)=>a+(d-a)*t;

// A single 10 m sample at the lobby anchors the new pavement and
// the service yard. The grade rises towards the freight doors.
// Stop a cell diagonal short of roads and retained buildings, keeping
// the first exhibition hall's two sets of ground heights untouched.
// Leave the outer ends of the parking rows on their original slopes.
// Lowering the ends alone makes the paint disappear into the ground.
{
  const entry=36*105+34,cells=[];
  const rows=[
    [38,43],[37,43],[35,42],[34,44],[32,45],[31,45],[29,46],
    [28,47],[26,47],[25,47],[23,47],[22,47],[23,47],[24,45],
    [25,44],[24,39],[25,37],[26,37],[28,37],[33,36],
  ];
  for(const [n,[a,d]] of rows.entries()){
    const j=n+29;
    for(let i=a;i<=d;i++){
      if(j===43&&i>=41&&i<=43)continue;
      const k=j*105+i;
      if(k===entry)continue;
      const dx=190000+(i-2)*10-x,dz=266000+(j-2)*10-z;
      const u=dx*cos(ry)-dz*sin(ry),v=dx*sin(ry)+dz*cos(ry);
      const h=min(.754,max(0,-v-5)*.022)-min(.836,max(0,-u-55)*.019);
      cells.push([k-entry,round(h*10)]);
    }
  }
  writeLandmarkPads([[190,266,entry,cells]]);
}

// Alternate cool blue meeting-room glazing with the shallower green
// lobby. Narrow vertical seams pick up daylight. After dark the slats
// and the edge of each floor interrupt the light from the rooms.
for(let part=0;part<2;part++)for(let j=0;j<131;j++)for(let i=0;i<239;i++){
  const u=i/238,t=j/130,a=i%20,d=j%26;
  const suite=floor(i/20),floorNo=floor(j/26);
  const rib=a===0||d===0,light=(suite*5+floorNo*7+part)%11;
  const slat=light===4||light===6;
  const sky=27*(1-t)+11*cos(u*9+t*2)+5*cos(i*.25-j*.12);
  const rim=11*(a===1)+5*(d===1)-16*rib-11*(d>22)-6*(a>17);
  const bounce=(j%3===0?11:5)*(slat&&d<17)+7*sin(suite*17+floorNo);
  const tone=sky+rim+bounce;
  const day=part?[16+tone,63+tone,70+tone]:[9+tone*.68,53+tone,86+tone*1.06];
  const bright=light<3||light===6||part&&light===5;
  const gain=rib?.054:d<5?.21:d>22?.168:slat?.49:.82;
  const room=bright?(light===1?[148,204,221]:[229,175,107]):[14,39,53];
  setPixel(6+252*part+i,35+j,day,room.map(p=>p*gain));
}
// Standing seam roof, white aluminium panels and ribbed shutters.
for(let j=0;j<88;j++)for(let i=0;i<163;i++){
  const fold=i%13,edge=fold===0?-30:fold===1?12:0;
  const arc=cos(j*.083)*4,course=j%28===0||i%23===0;
  const sheet=arc+edge;
  setPixel(3+i,174+j,[151+sheet,164+sheet,169+sheet],[3,5,7]);
  const cap=2*sin(i*.343)-32*course+6*(i%23===1);
  setPixel(170+i,174+j,[225+cap,226+cap,220+cap],[4,4,4]);
  const gate=j%4===0?-21:j%4===1?10:0;
  setPixel(337+i,174+j,[95+gate,112+gate,123+gate],[5,7,9]);
}
function curtain(points,i=0,green=false){
  const a=(green?258:6)+20*(abs(i)%4);
  paint(points,a,a+159,36,164);
}
const trim=points=>paint(points,171,330,175,259);
const roofSheet=points=>paint(points,4,161,175,259);
const roller=points=>paint(points,338,496,175,259);
const fill=(f,a,d,y,h,t,c)=>quad(panel(f,a,d,y,h,t),c);

// The stacked halls occupy the long central rectangle. End plates
// follow the changing section of the curved roof. The raised ribs
// and the slender opening down the ridge are visible from Centum City.
const end=103.5,rear=-29.841,aisle=18.159,soffit=29.938,stage=16.409;
block(-end,end,rear,aisle,skirt,soffit,steel,zinc);
distant(-end,end,rear,aisle,-.647,soffit,steel);
distant(-end,end,-25.158,17.233,soffit,33.464,silver);
distant(-end,end,-17.62,11.71,33.464,35.313,cream);
distant(-end,end,-10.592,3.733,35.313,top,pearl);
const roofStart=-32.46,roofEnd=24.959;
function crown(v){
  const t=(2*v-roofStart-roofEnd)/(roofEnd-roofStart);
  return top-.254-5.411*t*t;
}
function roofPoint(u,v,d=0){return [u,crown(v)+d,v];}
for(let i=0;i<20;i++){
  const v=interp(roofStart,roofEnd,i/20),w=interp(roofStart,roofEnd,(i+1)/20);
  for(let j=0;j<12;j++){
    const a=interp(-104.13,104.13,j/12),d=interp(-104.13,104.13,(j+1)/12);
    const sheet=[roofPoint(a,w),roofPoint(d,w),roofPoint(d,v),roofPoint(a,v)];
    if(i===9||i===10)glass(sheet,10,2,j*3,1);
    else roofSheet(sheet);
  }
  for(const side of [-1,1]){
    const a=103.953*side;
    const cap=[[a,soffit-.645,v],[a,soffit-.645,w],roofPoint(a,w),roofPoint(a,v)];
    trim(side<0?cap:cap.reverse());
    bar(roofPoint(a,v,.024),roofPoint(a,w,.024),.129,pearl);
  }
  for(let k=-3;k<=3;k++){
    const u=k*26.004;
    bar(roofPoint(u,v,.023),roofPoint(u,w,.023),.153,pearl);
  }
}
for(const v of [roofStart,roofEnd]){
  const y=crown(v);
  box(-104.131,104.131,soffit-.472,y+.057,v-.153,v+.156,cream);
}
for(const v of [interp(roofStart,roofEnd,.45),interp(roofStart,roofEnd,.55)])
  box(-104.149,104.149,crown(v)-.097,top,v-.09,v+.091,pearl);

// Service decks project on the north side. The truck aprons at
// ground level and on 3F have different partitions and door spacing.
const loading=-48.114,upper=16.029;
block(-94.286,92.318,loading,rear+.07,skirt,upper,slate,zinc);
distant(-94.286,92.318,loading,rear,-.447,upper,slate);
box(-94.459,92.484,upper-.354,upper+.079,loading-.18,rear+.32,silver);
wall(rect(-94.459,92.484,loading-.18,rear+.32),upper+.079,upper-.36);
const lowerGate=back(-94.286,92.318,loading),upperGate=back(-end,end,rear);
function bays(f,count,y,h,padding){
  for(let i=0;i<count;i++){
    const w=(f.L-padding*2)/count,a=padding+w*i,d=a+w,m=(a+d)/2;
    trim(panel(f,a,d,y-.829,h,.037));
    rail(f,a,a+.431,y-.798,h+.068,.012,.347,steel);
    const width=min(7.82,w*.269);
    rail(f,m-width/2-.243,m+width/2+.243,y-.217,y+5.184,.024,.264,iron);
    roller(panel(f,m-width/2,m+width/2,y+.069,y+4.842,.273));
    lit(panel(f,m-2.513,m+2.513,y+4.981,y+5.066,.28),'warm');
    for(const k of [-1,1]){
      const p=m+k*(width/2+.123);
      rail(f,p-.097,p+.097,y-.113,y+1.035,.259,.572,iron);
      for(let j=0;j<3;j++)fill(f,p-.087,p+.087,y+.017+j*.354,y+.182+j*.354,.582,amber);
    }
    wall(patch(f,m-width/2-.249,m+width/2+.249,-.017,.568),y+5.184,y-1.022);
    glass(panel(f,a+.912,d-.654,h-2.736,h-1.126,.059),13,1,i*5,7);
    rail(f,a+.019,d-.019,h-2.919,h-2.673,.04,.587,zinc);
    // A contrasting chevron on each dock shelter. The three small
    // vision panes are lit separately from the marker above the door.
    rail(f,m-width/2-.518,m+width/2+.518,y+5.138,y+5.627,.083,1.681,slate);
    const post=f===upperGate?blue:marine;
    fill(f,m-width/2-.423,m+width/2+.423,y+5.249,y+5.58,1.695,post);
    for(const k of [-1,0,1]){
      const l=m+k*width*.244,r=min(.598,width*.109);
      fill(f,l-r,l+r,y+1.813,y+2.421,.283,iron);
      lit(panel(f,l-r+.068,l+r-.068,y+1.897,y+2.324,.294),k===0?'frost':'shade');
      const d=width*.5-.411+k*.526;
      const mark=[[d-.197,.024],[d+.019,.024],[d+.202,.232],[d-.014,.232]];
      quad(mark.map(([u,v])=>f.at(m-u,y+5.289+v,1.707)),amber);
    }
    wall(patch(f,m-width/2-.538,m+width/2+.538,.049,1.718),y+5.643,y+5.118);
  }
}
bays(lowerGate,6,1.064,14.796,47.847);
bays(upperGate,5,upper+.085,29.267,2.573);

// The central row opens onto a sloping apron. White lines divide the
// bays. The louvres and the rail guard both ends of the upper yard.
grade(-46.562,41.616,-55.931,-47.888,[.873,.873,1.064,1.064],concrete);
for(let j=0;j<=6;j++){
  const u=-46.439+j*(lowerGate.L-2*47.847)/6;
  if(u>41.548)continue;
  quad([[u-.059,.901,-55.31],[u+.059,.901,-55.31],
    [u+.059,1.046,-49.307],[u-.059,1.046,-49.307]].reverse(),pearl);
}
for(const [a,d]of [[-93.517,-74.117],[-55.254,40.967],[59.948,91.925]]){
  box(a,d,upper+.082,upper+.733,loading-.123,loading+.296,rim);
  for(const h of [1.021,1.48])
    bar([a,upper+h,loading+.021],[d,upper+h,loading+.021],.066,steel);
  const n=round((d-a)/3.96);
  for(let i=0;i<=n;i++){
    const p=interp(a,d,i/n);
    box(p-.062,p+.062,upper+.672,upper+1.511,loading-.054,loading+.108,slate);
  }
}

// Twin loading ramps turn in opposite directions. The solid drum
// hides the lower turn. The top turn rises to the service deck
// between concrete parapets around an open light well.
function dockRamp(u,v,turn){
  const outer=18.933,inner=10.412,steps=28;
  const ring=ellipse(u,v,outer,outer,steps);
  const drum=8.712;
  prism(b,ring,skirt,drum,concrete,{roofHex:slate});
  wall(ring,upper+1.389);
  const inside=ellipse(u,v,inner-.029,inner-.029,steps);
  prism(b,inside,drum-.184,drum+.162,iron,{roofHex:0x484e52});
  distant(u-16.771,u+16.771,v-14.814,v+16.536,-.817,12.704,zinc);
  distant(u-10.442,u+10.442,v-18.714,v-14.103,-.556,12.663,steel);
  function at(i,r,h){
    const angle=PI/2+turn*2*PI*i/steps;
    return [u+r*cos(angle),h,v+r*sin(angle)];
  }
  const rise=i=>interp(drum+.124,upper+.083,i/steps);
  for(let i=0;i<steps;i++){
    function side(radius,base,cap,c,inward=false){
      const P=[at(i,radius,base(i)),at(i,radius,cap(i)),
        at(i+1,radius,cap(i+1)),at(i+1,radius,base(i+1))];
      quad((turn<0)!==inward?P.reverse():P,c);
    }
    function strip(a,d,level,c){
      const P=[at(i,a,level(i)),at(i+1,a,level(i+1)),
        at(i+1,d,level(i+1)),at(i,d,level(i))];
      quad(turn>0?P:P.reverse(),c);
    }
    side(outer+.046,()=>4.751,()=>6.719,iron);
    side(outer+.061,()=>6.717,()=>6.949,zinc);
    if(i%2===0)bar(at(i,outer,4.556),at(i,outer,7.191),.27,cream);
    side(outer-.377,()=>drum-.119,rise,slate);
    side(inner+.072,()=>drum-.091,rise,steel,true);
    strip(inner,outer,rise,slate);
    for(const r of [inner+.713,outer-.834])strip(r,r+.142,j=>rise(j)+.024,cream);
    for(const r of [inner,outer]){
      const a=r===inner?r:r-.393,d=a+(r===inner?.393:.472);
      const crest=j=>rise(j)+1.246,base=j=>rise(j)-.687;
      side(a,base,crest,rim,true);
      side(d,base,crest,silver);
      strip(a,d,crest,pearl);
      side(d+.021,j=>rise(j)+.067,j=>rise(j)+.237,steel);
    }
    if(i%3===0)strip(inner+4.18,inner+4.337,j=>rise(j)+.026,zinc);
  }
}
dockRamp(-74.357,-59.11,1);
dockRamp(60.239,-59.518,-1);

// The lower rail of the bowed glass wall rises past the foyer.
// Follow the bow in short chords. Each bay has an underside, a
// painted roof and a shadow line between the glass and the fascia.
const bow=[
  [-104.026,47.966],[-98.639,51.383],[-93.66,54.144],[-88.16,56.674],
  [-82.186,58.992],[-76.388,60.67],[-70.624,61.956],[-64.616,62.706],
  [-58.717,63.031],[-52.689,62.997],[-46.238,62.271],[-40.61,61.211],
  [-34.119,59.573],[-27.819,57.924],[-21.228,55.989],[-14.971,54.097],
  [-8.373,52.378],[-1.817,50.821],[5.347,49.542],[12.325,48.997],
  [19.811,48.717],[27.483,48.742],[35.276,48.938],[43.711,49.244],
];
function sweep(u){
  const t=min(1,max(0,(u+25.421)/68.448));
  return 13.391+13.332*t*t*(3-2*t);
}
const crownLine=32.471,head=29.321,spine=17.869;
for(let i=0;i<bow.length-1;i++){
  const [a,v]=bow[i],[d,w]=bow[i+1];
  const p=sweep(a),q=sweep(d);
  const pane=(y,h,s,t,k=0)=>[[a,y,v+k],[d,h,w+k],[d,t,w+k],[a,s,v+k]];
  const cap=(l,r,edge=spine)=>[[a,l,v],[d,r,w],[d,r,edge],[a,l,edge]];
  curtain(pane(p+.673,q+.673,head,head),i);
  trim(pane(head,head,crownLine,crownLine));
  trim(pane(p,q,p+.673,q+.673));
  quad(cap(p,q).reverse(),rim);
  quad(cap(crownLine,crownLine),zinc);
  const post=[a,p+.627,v+.038];
  bar(post,[a,head+.188,v+.038],.086,steel);
  bar([a,p+.326,v+.104],[d,q+.326,w+.104],.132,pearl);
  bar([a,head,v+.047],[d,head,w+.047],.123,silver);
  bar([a,crownLine,v+.047],[d,crownLine,w+.047],.089,pearl);
  // Long rooms under the high end give way to a short wedge above the lobby.
  const offset=min(p,q);
  wall([[a,spine],[d,spine],[d,w+.173],[a,v+.173]],crownLine+.089,offset-.074);
}
for(const [i,side]of [[0,-1],[bow.length-1,1]]){
  const [u,v]=bow[i],f=side<0?left(spine,v,u):right(spine,v,u);
  const h=sweep(u);
  curtain(panel(f,0,f.L,h,head,0),i);
  trim(panel(f,0,f.L,head,crownLine,0));
  for(let j=1;j<7;j++)rail(f,f.L*j/7-.058,f.L*j/7+.058,h+.036,head-.032,-.021,.088,steel);
}
distant(-103.863,-92.671,spine,50.411,13.391,crownLine,azure);
distant(-92.671,-25.473,spine,59.601,13.391,crownLine,marine);
distant(-25.473,32.957,spine,50.357,16.223,crownLine,azure);

// The display panels carry three original sea and sky prints.
for(let part=0;part<3;part++)for(let j=0;j<157;j++)for(let i=0;i<47;i++){
  const a=(i+47*part)/141,v=j/157;
  const band=(v-.61+.134*cos(7.72*a-1.41)+.034*sin(24*a+3*v))*18;
  const disc=hypot((a-.733)*1.44,v-.306);
  const ink=disc<.138?[232,117,64]:band<0?
    (v>.32+.13*sin(11*a)?[240,202,133]:[214,228,224]):
    band%2<.21?[171,215,210]:band<3?[69,173,177]:band<6?[18,108,146]:[14,56,101];
  setPixel(358+part*49+i,319+j,ink,ink.map(x=>x*.424));
}
const board=wallFrame([-40.481,61.616],[-59.941,63.948]);
for(let i=0;i<3;i++){
  const a=1.427+5.621*i;
  rail(board,a-.146,a+5.427,14.371,29.423,-.078,.334,rim);
  paint(panel(board,a,a+5.245,14.516,29.202,.347),359+(2-i)*49,403+(2-i)*49,320,474);
}
rail(board,-1.817,21.441,29.351,32.418,-.27,.171,pearl);
const label=(u,y,t)=>board.at(board.L/2-u,y,.209+t);
lampText('벡스코',label,-5.171,30.174,1.182,'amber');
lampText('제',label,-1.348,30.094,1.394,'amber');
lampText('전시장',label,3.425,30.094,1.394,'amber');
const two=[[.107,1.042],[.275,1.238],[.807,1.238],[.938,1.044],
  [.938,.81],[.116,.231],[.116,.128],[.996,.128]];
for(let i=1;i<two.length;i++){
  const [a,y]=two[i-1],[d,h]=two[i],q=.103/hypot(d-a,h-y);
  const [s,t]=[(y-h)*q,(d-a)*q],k=.135+i*.002;
  lit([[a+s,y+t],[a-s,y-t],[d-s,h-t],[d+s,h+t]]
    .map(([u,v])=>label(u-.36,30.081+v,k)),'amber');
}

// The glazed diagonal rises between the outside stairs and the
// meeting rooms. The narrow end face leans out over the colonnade.
const wingLow=13.269,wingHigh=32.219,wingCap=34.689;
const baseX=23.076,highX=77.469,footY=6.834;
const leading=y=>interp(baseX,highX,(y-footY)/(wingCap-footY));
const trailing=y=>interp(102.283,111.472,(y-wingLow)/(wingCap-wingLow));
const edgeZ=y=>interp(57.527,59.044,(y-wingLow)/(wingCap-wingLow));
function edge(t,y,off=0){
  return [interp(leading(y),trailing(y),t),y,edgeZ(y)+off];
}
function rake(a,d,y,h,off=0){
  return [edge(a,y,off),edge(d,y,off),edge(d,h,off),edge(a,h,off)];
}
function cheek(f,a,d,y,h){
  return [[f(y),y,a],[f(y),y,d],[f(h),h,d],[f(h),h,a]];
}
for(let k=0;k<9;k++){
  const a=k/9,d=(k+1)/9;
  curtain(rake(a,d,wingLow,wingHigh),k);
  trim(rake(a,d,wingHigh,wingCap));
  bar(edge(a,wingLow,.043),edge(a,wingHigh,.043),.093,rim);
}
for(let k=0;k<6;k++){
  const a=k/6,d=(k+1)/6;
  function cut(t,y){return [trailing(y),y,interp(spine,edgeZ(y),t)];}
  const part=(y,h)=>[cut(d,y),cut(a,y),cut(a,h),cut(d,h)];
  curtain(part(wingLow,wingHigh),k,true);
  trim(part(wingHigh,wingCap));
  bar(cut(a,wingLow),cut(a,wingHigh),.076,silver);
}
quad(cheek(leading,spine,edgeZ(wingLow),wingLow,wingCap),zinc);
for(const y of [wingLow,wingLow+.314,20.181,24.694,wingHigh,wingCap]){
  const r=y===wingCap?.167:.076;
  bar(edge(0,y,.037),edge(1,y,.037),r,y<wingHigh?slate:pearl);
  bar([trailing(y),y,spine],edge(1,y),r,y<wingHigh?steel:pearl);
}
quad(up(leading(wingLow),trailing(wingLow),spine,edgeZ(wingLow),wingLow).reverse(),steel);
quad(up(leading(wingCap),trailing(wingCap),spine,edgeZ(wingCap),wingCap),zinc);
for(let i=0;i<4;i++){
  const y=interp(wingLow,wingCap,i/4),h=interp(wingLow,wingCap,(i+1)/4);
  wall(rect(leading(y),trailing(h),spine,edgeZ(h)+.13),h+.129,y-.061);
}
distant(leading(wingLow),102.184,spine,58.211,wingLow,23.974,marine);
distant(65.541,109.953,spine,58.891,23.974,wingCap,azure);

// Leave the double-height lobby visible between the two sloping rails.
const linkFront=47.219;
block(-31.48,87.986,aisle-.18,linkFront,6.517,29.893,marine,silver);
distant(-30.628,81.91,aisle,linkFront,6.518,29.731,marine);
const atrium=front(-31.48,87.986,linkFront);
for(let k=0;k<14;k++){
  const a=atrium.L*k/14,d=atrium.L*(k+1)/14;
  curtain(panel(atrium,a,d,6.581,29.872,.052),k,true);
  rail(atrium,a-.078,a+.078,6.533,29.934,.047,.226,zinc);
  if(k<11)lit(panel(atrium,a+.14,d-.146,14.074,14.183,.093),'frost');
}
for(const h of [14.249,19.457,25.789])
  rail(atrium,0,atrium.L,h,h+.207,.037,.213,rim);
for(const u of [-9.675,13.644,36.718,57.035]){
  box(u-.344,u+.344,6.683,27.577,47.235,47.993,pearl);
  wall(rect(u-.344,u+.344,47.235,47.993),27.577,6.683);
}
function diagonal(lo,hi,c){
  const pt=(u,y,s)=>[u,y+s,edgeZ(y)+.693];
  const p=pt(baseX,footY,lo),q=pt(highX,wingCap,lo),
    r=pt(highX,wingCap,hi),t=pt(baseX,footY,hi);
  const back=([u,y,v])=>[u,y,v-1.738];
  quad([p,q,r,t],c);
  quad([t,r,q,p].map(back),silver);
  quad([t,r,back(r),back(t)],zinc);
  quad([p,back(p),back(q),q],slate);
  quad([p,t,back(t),back(p)],silver);
  quad([q,back(q),back(r),r],silver);
}
diagonal(-1.054,1.073,pearl);
bar([baseX,footY-.617,edgeZ(footY)+.753],[highX,wingCap-.617,edgeZ(wingCap)+.753],.096,rim);
for(let k=0;k<7;k++){
  const y=interp(footY,wingCap,k/7),h=interp(footY,wingCap,(k+1)/7);
  wall(rect(leading(y),leading(h),edgeZ(y)-1.114,edgeZ(h)+.872),h+1.073,y-1.054);
}

// The ground floor is set back from the 3F rooms. Keep the middle
// of the approach open all the way from the drive to the glass.
const street=35.118,porch=48.731,mezz=7.149;
block(-97.489,101.772,17.712,street,skirt,14.763,slate,zinc);
distant(-97.41,101.78,aisle,street,-.284,14.781,steel);
const screen=front(-97.489,101.772,street);
for(let i=0;i<18;i++){
  const a=i*screen.L/18,d=(i+1)*screen.L/18;
  glass(panel(screen,a,d,deck-.742,6.599,.037),7,2,i*3,2);
  glass(panel(screen,a,d,7.513,13.945,.054),7,2,i*3,4);
  const u=101.772-a;
  if(u<-17.719||u>18){
    rail(screen,a-.12,a+.12,-1.61,13.738,.007,.303,rim);
    wall(patch(screen,a-.128,a+.128,-.159,.308),13.74);
  }
}
const doorX=[-10.284,.917,12.118];
for(const [i,u] of doorX.entries()){
  const a=101.772-u;
  bank(screen,a,6.376,deck,i,.169);
  rail(screen,a-3.367,a+3.367,deck+3.144,deck+4.361,.037,.626,iron);
  const stripe=i===1?amber:marine;
  fill(screen,a-3.263,a+3.263,deck+3.299,deck+4.266,.636,stripe);
  lit(panel(screen,a-2.465,a+2.465,deck+3.207,deck+3.277,.637),'warm');
  // A shortened camera boom lifts above the entrance. Keep its
  // lens clear of both the bottom and the face of the light box.
  wall(patch(screen,a-3.386,a+3.386,-.207,.741),deck+4.387,deck+3.04);
}
block(-94.1,28.534,street-.176,porch,mezz-.612,mezz,steel,concrete);
distant(-94.1,28.534,street,porch,mezz-.612,mezz,silver);
const hood=front(-94.1,28.534,porch);
for(let i=0;i<10;i++){
  const a=hood.L*i/10,d=hood.L*(i+1)/10;
  trim(panel(hood,a,d,mezz-.733,mezz+.107,.047));
  const u=28.534-(a+d)/2;
  for(const v of [37.796,44.118])
    lit(up(u-2.694,u+2.694,v-.119,v+.119,mezz-.631).reverse(),'warm');
}
wall(patch(hood,0,hood.L,-.23,.083),mezz+.115,mezz-.748);
for(const u of [-89.852,-77.034,-64.216,-51.398,-38.58,-25.762,-16.371,18.927]){
  box(u-.398,u+.398,skirt,mezz-.268,44.202,45.046,cream);
  box(u-.502,u+.502,skirt,deck+.537,44.098,45.153,steel);
  wall(rect(u-.511,u+.511,44.089,45.164),mezz);
}
for(const u of [-89.291,-74.921,-61.553,-48.185,-38.829,-19.428]){
  const v=42.698;
  bar([u,mezz-.065,v],[u+.849,14.167,v],.51,pearl);
  bar([u,mezz-.065,v],[u-2.781,13.967,v+6.1],.357,silver);
  wall(rect(u-3.132,u+1.38,v-.513,v+6.415),14.212,mezz-.109);
}
// Glass safety screen along the side terrace, open at the upper landing.
for(let i=0;i<6;i++){
  const a=64.158+i*9.548,d=a+9.548;
  glass(panel(hood,a,d,mezz+.069,mezz+1.162,-.358),7,1,i*4,0);
  rail(hood,a-.061,a+.061,mezz,mezz+1.268,-.439,-.269,rim);
  rail(hood,a,d,mezz+1.146,mezz+1.277,-.461,-.257,zinc);
}
wall(patch(hood,64.158,121.446,-.472,-.236),mezz+1.281,mezz-.043);

// The bridge meets the last bay of the atrium, between two posts.
// Keep the threshold clear of the turn in the parapet.
{
  const u=87.986+27.685;
  bank(atrium,u,6.113,mezz,0,.187,mezz-.041);
  rail(atrium,u-3.264,u+3.264,mezz+3.18,mezz+3.934,.113,.67,marine);
  lit(panel(atrium,u-2.783,u+2.783,mezz+3.244,mezz+3.321,.687),'warm');
  wall(patch(atrium,u-3.273,u+3.273,-.13,.69),mezz+3.951,mezz+3.172);
  const a=28.534-18.583,d=28.534+22.921;
  for(let i=0;i<8;i++){
    const s=interp(a,d,i/8),t=interp(a,d,(i+1)/8);
    glass(panel(hood,s,t,mezz+.11,mezz+1.271,-.353),5,1,i*5,0);
    rail(hood,s-.043,s+.043,mezz,mezz+1.324,-.427,-.252,silver);
    rail(hood,s,t,mezz+1.236,mezz+1.351,-.453,-.223,rim);
  }
  wall(patch(hood,a,d,-.455,-.21),mezz+1.36,mezz-.043);
}

// Fluted metal on the end walls. The eastern bank of doors is
// recessed below the leaning edge of the upper window wall.
for(const [i,f]of [left(rear,aisle,-end),right(rear,aisle,end)].entries()){
  for(let j=0;j<6;j++){
    const a=f.L*j/6,d=a+8;
    trim(panel(f,a,d,-1.435,soffit-.026,.026));
    curtain(panel(f,a+.341,d-.196,18.327,26.883,.053),j);
    if(!i||j<4)rail(f,a-.116,a+.124,-1.239,soffit-.012,.004,.286,steel);
    else rail(f,a-.116,a+.124,6.517,soffit-.012,.004,.286,steel);
    rail(f,a+.019,d-.017,16.536,16.867,.022,.411,zinc);
  }
  rail(f,0,f.L,soffit-.387,soffit+.164,.013,.565,pearl);
  if(i){
    const s=39.988;
    glass(panel(f,s-7.782,s+7.778,.221,6.377,.074),13,2,18,4);
    bank(f,s,6.376,deck,2,.191);
    block(103.374,108.291,2.437,17.885,4.973,5.384,iron,silver);
    for(const u of [104.089,107.62])
      lit(up(u-.086,u+.086,4.881,15.394,4.957).reverse(),'warm');
    wall(patch(f,s-7.794,s+7.793,-.17,.092),6.394);
  }
}

// Six ground-level meeting rooms face the outer deck. The upper rooms
// have a continuous view past the supporting columns.
const baseWall=49.316,terraceEdge=56.314;
block(28.654,99.628,street-.241,baseWall,skirt,6.997,rim,silver);
distant(28.654,99.628,street,baseWall,-.491,6.997,slate);
const meeting=front(28.654,99.628,baseWall);
for(let k=0;k<6;k++){
  const a=meeting.L*k/6,d=meeting.L*(k+1)/6;
  glass(panel(meeting,a+.127,d-.122,.267,5.048,.042),8,2,k*5,6);
  rail(meeting,a+.021,d-.018,4.967,6.847,.018,.264,cream);
  rail(meeting,a-.169,a+.169,-.834,6.927,.14,.381,silver);
  wall(patch(meeting,a-.181,a+.181,-.168,.396),6.949);
  for(const h of [.33,.67]){
    const u=interp(a,d,h);
    rail(meeting,u-.05,u+.051,.187,5.171,.041,.189,steel);
  }
}
block(46.421,100.271,baseWall-.263,terraceEdge,6.113,mezz,silver,cream);
for(const u of [49.781,60.471,71.161,81.851,92.541]){
  const v=54.661;
  bar([u,skirt,v],[u,13.441,v],.507,pearl);
  // The struts have a diamond section. Put a small low light on
  // each bevel, visible from either end of the covered walk.
  const corners=[[u+.507,v],[u,v+.507],[u-.507,v],[u,v-.507]];
  for(let i=0;i<4;i++){
    const side=frame(corners,i);
    lit(panel(side,.269,.448,deck+.34,deck+.795,.017),'warm');
  }
  wall(rect(u-.519,u+.519,v-.518,v+.518),13.496);
}
for(const side of [-1,1]){
  const u=98.223,v=side>0?53.239:32.317;
  bar([u,mezz-.089,v],[u+3.387,13.49,v],.389,silver);
  wall(rect(u-.413,u+3.819,v-.41,v+.41),13.54,mezz-.117);
}
// Warm slots lead along the six rooms. The shorter fittings on the
// balcony sit inside the top rail and face back towards the walkway.
for(let k=0;k<5;k++){
  const u=51.476+10.643*k;
  for(const h of [6.113,wingLow]){
    quad(up(u-3.385,u+3.385,51.239,51.627,h-.018).reverse(),slate);
    lit(up(u-3.196,u+3.196,51.347,51.519,h-.039).reverse(),'warm');
  }
}
const face=front(46.421,100.271,terraceEdge);
for(let k=0;k<6;k++){
  const a=face.L*k/6,d=face.L*(k+1)/6;
  glass(panel(face,a,d,mezz+.049,mezz+1.276,-.371),6,1,k*3,1);
  rail(face,a-.042,a+.042,mezz,mezz+1.374,-.468,-.266,steel);
  rail(face,a,d,mezz+1.233,mezz+1.375,-.467,-.275,silver);
  lit(panel(face,a+.576,d-.581,mezz+1.251,mezz+1.352,-.483).reverse(),'warm');
}
wall(patch(face,0,face.L,-.491,-.235),mezz+1.406,mezz-.035);

// Three flights from the plaza to the second-floor vestibule.
// Each nosing, riser and landing shares its edge with the next.
// The rail is low enough for a clear view back towards the street.
const landing=18.772,headX=26.284,step=.381,rest=1.614;
const startZ=50.201,lastZ=55.149,drop=(mezz-deck)/42;
const footX=headX+42*step+2*rest;
const balcony=rect(landing,headX,porch,lastZ);
prism(b,balcony,mezz-.616,mezz,silver,{bottom:true,roofHex:zinc});
wall(balcony,mezz,mezz-.616);
plane(rect(landing,headX,linkFront,lastZ),mezz);
bank(atrium,87.986-22.319,5.989,mezz,1,.142,mezz-.041);
box(landing-.128,landing+.176,mezz-.043,mezz+1.275,linkFront,lastZ,silver);
wall(rect(landing-.13,landing+.18,linkFront,lastZ),mezz+1.284,mezz-.055);
function railing(a,d,v,h,t){
  const sign=v===lastZ?1:-1;
  const guardZ=v+.062*sign;
  const low=(u,y)=>[u,y-.298,guardZ],high=(u,y)=>[u,y+1.118,guardZ];
  const sheet=[low(a,h),low(d,t),high(d,t),high(a,h)];
  glass(sign===1?sheet:sheet.reverse(),max(1,round((d-a)/1.31)),1,21,2);
  bar(high(a,h),high(d,t),.083,silver);
  const n=max(1,round((d-a)/1.773));
  for(let k=0;k<n;k++){
    const u=interp(a,d,k/n),y=interp(h,t,k/n);
    bar([u,y-.419,guardZ],[u,y+1.175,guardZ],.071,steel);
  }
  wall(rect(a,d,guardZ-.097,guardZ+.097),max(h,t)+1.201,a===landing?mezz-.344:undefined);
}
railing(landing,headX,lastZ,mezz,mezz);
for(let j=0;j<3;j++){
  const a=headX+j*(14*step+rest),d=a+14*step,h=mezz-j*14*drop,t=h-14*drop;
  for(let k=0;k<14;k++){
    const p=a+k*step,q=p+step,y=h-drop*k;
    grade(p,q,startZ,lastZ,y,k%2?cream:sand);
    const riser=right(startZ,lastZ,q);
    quad(panel(riser,0,riser.L,y-drop-.007,y),steel);
    quad(up(q-.045,q,startZ,lastZ,y+.013),pearl);
  }
  if(j!==2)grade(d,d+rest,startZ,lastZ,t,sand);
  for(const v of [startZ,lastZ]){
    const side=[[a,skirt,v],[d,skirt,v],[d,t+.038,v],[a,h+.038,v]];
    quad(v===lastZ?side:side.reverse(),concrete);
    const s=v===lastZ?1:-1;
    // The solid stair cheeks have a capping stone, a shaded groove
    // and a strip of light under the rail.
    function strip(y,k,w,c){
      const P=[[a,h-y,v+w],[d,t-y,v+w],[d,t-k,v+w],[a,h-k,v+w]];
      const face=s>0?P:P.reverse();
      if(c==='warm')lit(face,c);
      else quad(face,c);
    }
    strip(.749,.357,s*.023,rim);
    strip(.828,.749,s*.034,steel);
    strip(.509,.437,s*.047,'warm');
    railing(a,d,v,h,t);
    if(j!==2){
      const P=[[d,skirt,v],[d+rest,skirt,v],[d+rest,t,v],[d,t,v]];
      quad(v===lastZ?P:P.reverse(),concrete);
      box(d+.046,d+rest-.046,skirt,t-.332,v-.076,v+.076,zinc);
      const cap=[[d,t-.787,v+.103*s],[d+rest,t-.787,v+.103*s],
        [d+rest,t-.481,v+.103*s],[d,t-.481,v+.103*s]];
      quad(s>0?cap:cap.reverse(),steel);
      railing(d,d+rest,v,t,t);
    }
  }
}
box(headX-.25,headX-.021,skirt,mezz-.577,startZ+.019,lastZ-.021,slate);
wall(rect(headX-.222,headX,startZ,lastZ),mezz-.133);
// A short parapet continues behind the upper landing.
box(headX-.093,headX+.073,mezz-.371,mezz+1.094,linkFront,startZ,silver);
wall(rect(headX-.111,headX+.094,linkFront,startZ),mezz+1.101,mezz-.459);

// A continuous strip of stone between the kerb, the doors and the
// exterior stairs. Narrow slopes close the outside edges. The back
// row stops before the truck ramps and does not terrace the road.
const plazaEdge=58.197,eastEdge=108.147;
grade(-30.42,footX,34.719,porch,deck,concrete);
grade(-30.42,footX,porch,55.738,deck,sand);
grade(footX,eastEdge,34.719,55.738,deck,sand);
grade(-30.42,eastEdge,55.738,plazaEdge,[deck,deck,.059,.059],concrete);
grade(-35.783,-30.42,34.719,55.738,[.065,deck,deck,.065],zinc);
grade(-35.783,-30.42,55.738,plazaEdge,[.065,deck,.059,.059],zinc);
grade(100.812,eastEdge,3.487,34.719,deck,concrete);
grade(100.812,eastEdge,-1.43,3.487,[.061,.061,deck,deck],zinc);
grade(eastEdge,112.421,3.487,55.738,[deck,.064,.064,deck],zinc);
grade(eastEdge,112.421,-1.43,3.487,[.061,.061,.064,deck],zinc);
grade(eastEdge,112.421,55.738,plazaEdge,[deck,.064,.059,.059],zinc);
for(const u of doorX){
  for(let k=-1;k<=1;k++){
    const a=u+.163*k;
    quad(up(a-.071,a+.071,35.92,55.717,deck+.018),amber);
  }
  for(let i=0;i<5;i++)
    quad(up(u-.721,u+.721,36.317+i*.322,36.577+i*.322,deck+.026),0xe4b957);
}
for(const v of [9.981,10.149,10.317])
  quad(up(104.329,108.094,v-.069,v+.069,deck+.021),amber);
for(let i=0;i<12;i++)
  quad(up(footX+.273,footX+.902,startZ+.361+i*.365,startZ+.679+i*.365,deck+.023),0xf2b83c);
for(const v of [38.457,42.613,47.811,52.617])
  quad(up(-30.418,18.718,v-.046,v+.046,deck+.009),rim);

// Three tall trees separate the approaches. Under the terrace the
// four smaller crowns fit between the posts and below the soffit.
// Keep both ends of each guidance strip and the kerb free.
{
  const random=mulberry32(308672919);
  const greens=[0x274b34,0x385b33,0x485f2b,0x466e37,0x59793b,0x718743];
  for(const [i,[u,h]]of [[-19.893,7.273],[-4.688,5.739],[6.542,6.012],
    [55.126,3.814],[65.816,4.227],[76.506,3.977],[87.196,4.016]].entries()){
    const low=i>=3,v=53.794,extent=low?2.25:1.247,wood=0x584136;
    const scale=low?.647:1;
    const bed=rect(u-extent,u+extent,v-.936,v+.936);
    prism(b,bed,deck-.109,deck+.432,0x837a6f,{roofHex:0xb4aa95});
    flat(b,rect(u-extent+.155,u+extent-.155,v-.781,v+.781),deck+.452,0x483d2e);
    wall(bed,deck+.559);
    for(const s of [-1,1])
      lit(up(u-.449,u+.449,v+.85*s-.041,v+.85*s+.041,deck+.449),'warm');
    function crown([x,y,z],size,tall,hex){
      addBlob(b,{x,y,z,rx:size,rz:size*(.87+.168*random()),ry:tall,hex,sub:0,
        jit:.193,flattenBottom:.64,skyBias:.28,seed:floor(random()*1e8)});
    }
    for(const sign of [-1,1])
      crown([u+sign*extent*.637,deck+.632,v],extent*.402,.342,greens[i%3]);
    const start=[u,deck+.328,v],fork=[u+.118,deck+2.537*scale,v-.096];
    bar(start,fork,.206,wood);
    bar(fork,[u-.144,deck+.83*h,v+.117],.14,wood);
    for(let j=0;j<5;j++){
      const a=i*.483+2.407*j,length=(1.454-.112*j)*h/7;
      const pos=[u+length*cos(a),deck+h*(.609+.061*j),v+length*sin(a)];
      bar(fork,pos,.103-.009*j,wood);
      crown(pos,(1.52-.066*j)*h/7,(1.105+.201*random())*scale,greens[(i+j)%5]);
    }
    crown([u-.169,deck+.933*h,v+.062],1.527*scale,1.248*scale,greens[4+i%2]);
    wall(rect(u-.206,u+.276,v-.219,v+.215),deck+.83*h);
    const r=low?1.638:2.458;
    wall(rect(u-r,u+r,v-r,v+r),deck+h+1.053*scale,deck+.59*h-1.024*scale);
  }
}

// Glazed connector over APEC-ro. The first two bends follow the
// terrace and the road crossing. The return lines up with the existing
// window wall on Exhibition Center 1, whose model faces a different way.
{
  const P=[-28.882,48.192],Q=[-66.714,70.127],R=[-147.864,141.345],S=[-175.713,151.08];
  const axis=[],half=5.903;
  const bottom=[
    6.098,6.183,6.358,6.612,7.034,7.862,8.983,
    10.121,11.227,11.943,12.321,12.649,12.973,13.258,
    13.519,13.781,14.057,14.344,14.687,15.041,15.425,
    15.862,16.366,16.874,17.491,17.946,18.211,18.291,18.319,18.319,
  ];
  function bend(A,B,C,D,n){
    for(let i=0;i<n;i++){
      const t=i/n,s=1-t;
      const component=k=>s*s*s*A[k]+3*s*s*t*B[k]+3*s*t*t*C[k]+t*t*t*D[k];
      axis.push([component(0),component(1)]);
    }
  }
  bend(P,[-28.882,57.157],[-44.73,59.213],Q,6);
  bend(Q,[-109.778,91.504],[-125.021,120.856],R,17);
  bend(R,[-160.219,152.411],[-166.427,153.549],S,6);
  axis.push(S);
  const end=axis.length-1;
  const sections=axis.map(([u,v],i)=>{
    const [a,b]=axis[max(0,i-1)],[d,e]=axis[min(end,i+1)];
    const [du,dv]=i===0?[0,1]:i===end?[-1,-.266]:[d-a,e-b];
    const l=hypot(du,dv);
    return (s,h,t=0)=>[u+(dv*s+du*t)/l,bottom[i]+h,v+(dv*t-du*s)/l];
  });
  const slab=1.103,ledge=2.573,windowTop=4.671;
  const arch=s=>5.412-.598*(s/half)**2;
  for(let i=0;i<end;i++){
    const A=sections[i],D=sections[i+1],open=i<5;
    const surface=(a,d,h,k=h)=>[A(a,h),D(a,h),D(d,k),A(d,k)];
    const leaf=(s,h,k)=>{
      const panel=[A(s,h),D(s,h),D(s,k),A(s,k)];
      return s>0?panel.reverse():panel;
    };
    quad(surface(-half,half,0).reverse(),concrete);
    quad(surface(-half,half,slab),zinc);
    // Recessed light boxes and two longitudinals seen from APEC-ro.
    for(const s of [-4.176,4.176]){
      bar(A(s,-.137),D(s,-.137),.147,rim);
      lit(surface(s-.101,s+.101,-.296).reverse(),'warm');
    }
    if(i>0)bar(A(-5.684,-.064),A(5.684,-.064),.082,steel);
    if(!open){
      quad(surface(-half,half,windowTop-.01).reverse(),steel);
      for(let j=-3;j<3;j++){
        const a=half*j/3,d=half*(j+1)/3;
        quad(surface(a,d,arch(a),arch(d)),pearl);
      }
    }
    for(const side of [-1,1]){
      const s=side*half;
      quad(leaf(s,0,.261),slate);
      trim(leaf(s,.261,ledge));
      for(const t of [.29,.622]){
        const post=h=>{
          const p=A(s+.026*side,h),q=D(s+.026*side,h);
          return p.map((v,k)=>interp(v,q[k],t));
        };
        bar(post(.197),post(ledge+.086),.071,t<.3?rim:cream);
      }
      glass(leaf(s,ledge,open?ledge+.486:windowTop),4,1,i*3%56+2,4);
      bar(A(s,.143),D(s,.143),.128,silver);
      bar(A(s,ledge),D(s,ledge),.086,rim);
      if(open){
        bar(A(s,ledge+.486),D(s,ledge+.486),.065,iron);
        bar(A(s,.184),A(s,ledge+.527),.085,silver);
      }else{
        quad(leaf(s,windowTop,arch(s)),silver);
        bar(A(s/2,arch(s/2)+.046),D(s/2,arch(s/2)+.046),.053,silver);
        bar(A(s,windowTop),D(s,windowTop),.128,pearl);
        bar(A(s+.073*side,.176),A(s+.073*side,arch(s)),.086,pearl);
        bar(A(s+.041*side,ledge+.066),D(s+.041*side,windowTop-.042),.109,silver);
        lit(leaf(s+.108*side,slab-.119,slab-.056),'warm');
      }
    }
    if(i%3===0){
      const [a,v]=axis[i],j=min(i+3,end),[d,w]=axis[j];
      const turn=Math.atan2(v-w,d-a),low=bottom[i]+.154;
      const high=bottom[j]+(i<3?ledge:windowTop);
      far.push(farBox((a+d)/2,(v+w)/2,hypot(d-a,w-v)+.751,11.78,low,high-low,'#718893',ry,turn));
    }
    const base=surface(-half-.158,half+.158,0).map(([u,,v])=>[u,v]);
    const stays=[8,16,21].some(n=>i>=n-2&&i<=n+1);
    wall(base,bottom[i+1]+(open?ledge+.559:stays?7.628:arch(0)),bottom[i]-.315);
  }
  function close(i){
    const f=sections[i],start=i!==end;
    const face=(a,d,y,h,k=h)=>{
      const pts=[f(a,y),f(d,y),f(d,k),f(a,h)];
      return start?pts.reverse():pts;
    };
    glass(face(-half,half,slab,windowTop),11,2,7,2);
    for(let j=-3;j<3;j++){
      const a=half*j/3,d=half*(j+1)/3;
      quad(face(a,d,windowTop,arch(a),arch(d)),cream);
      bar(f(a,slab),f(a,windowTop),.093,silver);
    }
    if(!start)quad(face(-half,half,0,slab),slate);
  }
  close(5);
  // Paired masts above the end bays carry the canopy edges on
  // either side of each pier. The cables run clear of the crown.
  for(const i of [8,16,21]){
    const f=sections[i];
    for(const side of [-1,1]){
      const foot=f(5.784*side,ledge-.127);
      const eye=f(3.756*side,7.471);
      bar(foot,eye,.268,pearl);
      bar(f(5.784*side,ledge+.327,.846),eye,.125,silver);
      for(const direction of [-1,1]){
        const socket=sections[i+direction*2](4.262*side,5.156);
        bar(eye,socket,.057,cream);
      }
    }
    bar(f(-3.756,7.416),f(3.756,7.416),.138,silver);
  }
  close(end);

  // A dark expansion joint stops beside the two projection bands
  // and the vertical mullion on the other hall. Its base is independent
  // of the movement of that hall's terrain sample.
  const F=sections[end];
  function collar(a,d,h,k,t){
    const ring=(s,l)=>[F(a,s,-.037),F(a,s,l),F(d,s,l),F(d,s,-.037)];
    const low=ring(h,t),high=ring(k,t);
    quad(low.slice().reverse(),iron);
    quad(high,slate);
    for(let i=0;i<3;i++){
      const j=i+1;
      quad([low[i],low[j],high[j],high[i]],iron);
    }
  }
  for(const [a,d,t]of [[-5.691,2.164,.893],[2.164,3.413,.393],[3.413,5.691,.893]]){
    collar(a,d,.067,2.316,t);
    collar(a,d,2.841,4.399,t);
  }
  collar(-5.677,5.677,2.316,2.841,.143);
  // The branch piers are spread across the width of the walkway,
  // set back from both kerbs. Keep the model on the other plot intact.
  for(const i of [4,8,16,21]){
    const f=sections[i],stem=i===4?2.331:3.187;
    const pin=f(0,0),u=pin[0],v=pin[2],head=bottom[i]-stem;
    box(u-.837,u+.837,skirt,head+.349,v-.887,v+.887,cream);
    wall(rect(u-.839,u+.839,v-.889,v+.889),head+.356);
    for(const s of [-1,1]){
      bar(f(0,-stem-.492),f(s*4.069,.287),.372,pearl);
      bar(f(s*.596,-stem-.478,-.579),f(s*4.012,.19,-.579),.161,silver);
    }
    bar(f(-4.491,-.193),f(4.491,-.193),.358,concrete);
    const joint=[f(-4.531,0,-.854),f(-4.531,0,.854),f(4.531,0,.854),f(4.531,0,-.854)];
    wall(joint.map(([a,,b])=>[a,b]),bottom[i]+.237,head-.217);
  }
}
// On foot the plaza ends before the traffic lanes. The glass passage
// extends beyond the plot at height and leaves the street below it.
const plan=project([
  [-104.822,-51.141],[-95.817,-51.141],[-95.817,-62.315],
  [-88.437,-74.759],[-74.513,-80.745],[-61.791,-77.817],
  [-53.614,-66.588],[-53.614,-57.942],[39.641,-57.942],
  [44.817,-73.244],[59.093,-81.617],[74.245,-76.846],
  [82.174,-65.117],[82.174,-51.141],[96.186,-51.141],
  [96.186,-34.841],[108.176,-34.841],[108.176,12.354],
  [117.613,22.634],[117.613,65.81],[24.331,65.81],[15.2,59.115],
  [-13,59.115],[-27.237,62.576],[-45.997,66.113],[-62.218,67.383],
  [-70.58,77.69],[-80.376,79.627],[-85.904,75.66],
  [-85.238,63.341],[-107.916,52.376],[-107.916,-38.176],
]);
await writeOffice({id,name,title:'BEXCO Exhibition Center 2',gu:'부산 해운대구',
  x,z,ry,top,deck,dem:5,groundOffset:[-17,-27,0],plan,coll,plat,viewColl,far,
  walls:far.map(()=>0),radius:146,meshRadius:244,treeRadius:26.316,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'BEXCO Exhibition Center 2. Generated by scripts/gen-bexco-exhibition-center-2.mjs. OpenStreetMap contributors (ODbL), ways 308672919 and 396366101. Estimated cladding, envelope, roof heights, grades and link.'});
clearLandmarkTrees({name,x,z,ry},[
  [-74.341,-57.209,21.813,'서쪽 화물 경사로'],[59.873,-58.519,22.913,'동쪽 화물 경사로'],
  [-64.28,-24.315,24.691,'4홀 서쪽'],[-27.6,-25.551,25.213,'4홀 중앙'],
  [11.621,-25.551,24.187,'4홀 하역장'],[47.189,-24.292,23.195,'4홀 동쪽'],
  [82.117,-20.237,24.674,'4홀 끝동'],[-87.955,9.34,25.381,'5홀 서쪽'],
  [-52.092,12.411,24.461,'5홀 서문'],[-17.186,11.693,24.519,'5홀 중앙'],
  [21.013,10.256,24.772,'5홀 동문'],[59.617,14.771,25.144,'5홀 동쪽'],
  [92.76,17.419,24.207,'부출입구'],[-76.425,41.194,24.887,'회의동 서쪽'],
  [-40.626,41.291,24.734,'회의동 동쪽'],[-4.327,36.287,24.721,'주출입구'],
  [35.514,36.935,24.119,'외부 계단'],[75.154,38.417,24.583,'유리 회의실'],
  [-134.389,132.291,9.436,'연결통로 북측 기둥'],[-122.756,124.118,5.858,'연결통로 창면'],
]);
