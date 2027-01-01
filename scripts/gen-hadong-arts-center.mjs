// Hadong Culture, Arts and Welfare Center, facing the Seomjin River.
// OpenStreetMap contributors (ODbL), way 1218158244. Facade depths,
// flight heights, paving, planting and window positions are estimates.
import {addBox,addStrut,addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {outward,rect,ellipse,prism,parapet,farBox,letters,toLocal} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const id='hadong-arts-center',name='하동문화예술복지회관';
const x=67340,z=276720,ry=-1.343,entry=.412,skirt=-11.47,top=22.916;
const skin=civicGlass({seed:1218158244,base:[49,89,98],occupancy:.275,metal:.22,rough:.28,
  amber:[[243,240,234],[201,185,153]]});
const {b,glass,lit,paint,setPixel,entrance}=skin;
const {grade,plane,plat,project,cornerGrade}=civicGrade(b,ry);
const {sin,cos,PI,abs,min,max,round,ceil,floor,hypot}=Math;
const rand=mulberry32(1218158244);
const rose=0xba796f,pink=0xd4978e,peach=0xe3c1b4,shell=0xe6cec3,cream=0xf0e3d7,white=0xf3f0ea;
const brick=0x9c5548,stone=0xb8b1a5,alloy=0xa4a8a6,flint=0x77787a,dusk=0x595659;
const green=0x67958d,steel=0x3f5860,deep=0x2e454c,ink=0x1d2e32,coal=0x2d3337;
const coll=[],viewColl=[],viewWalls=[],far=[];
const box=(...a)=>addBox(b,...a),rod=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(p,c)=>b.pushQuad(0,...p,c);
const face=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const side=(v,w,y,h,u)=>[[u,y,w],[u,y,v],[u,h,v],[u,h,w]];
const tile=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
function solid(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
const barrier=(a,d,v,w,h,low)=>solid(rect(a,d,v,w),h,low);
function mass(a,d,v,w,y,h,c='#ddbdaf'){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}
const plan=project([[-51.597,-18.463],[-21.175,-18.463],[-21.175,-28.862],
  [47.816,-28.862],[47.819,24.083],[47.12,24.083],[45.381,29.18],
  [45.381,44.193],[-45.756,44.193],[-45.756,24.083],[-51.598,24.083]]);

// The west approach is a terrace between the river bank and the hall.
// Work relative to one untouched vertex in all three elevation modes.
// Keep the pad off the neighbouring blocks at the south and east.
{
  const ref=74*105+36,cells=[];
  // Taper the ground under the end of the terrace in decimetres.
  // The vertex at (10,-50) also supports the neighbouring building.
  // Keep it untouched and take up the slope on our side instead.
  // The offline ridge rises through the back edge of the forecourt.
  // Lower the inside vertices under the auditorium, within its skirt.
  // The adjoining parking rows retain their own terrain in every mode.
  const edge=new Map([[-5*105,-12],[-4*105-2,-4],[-4*105,-24],
    [-3*105,-58],[-2*105,-74],[-2*105+1,-4]]);
  for(let j=-6;j<=6;j++)for(let i=-5;i<=5;i++){
    if(i===0&&j===0)continue;
    if(j===5&&(i===-2||i===-1)||i===1&&(j===-4||j===-3)||i===3&&(j===2||j===3))continue;
    const [u,v]=toLocal(10*i,10*j,ry);
    const k=j*105+i;
    if(!edge.has(k)&&(u< -51.5||u>47.64||v< -28.646||v>35.58||u< -21&&v< -18.347))continue;
    cells.push([k,edge.get(k)??0]);
  }
  writeLandmarkPads([[67,276,ref,cells]]);
}

// Pale pink stone and dark courses alternate over both halls. Keep
// the small projecting panels distinct from the recessed windows.
for(let j=0;j<204;j++)for(let i=0;i<204;i++){
  const seam=i%12===0||j%12===0,k=floor(i/12),m=floor(j/12);
  const tone=rand()*6+((5*m+13*k)%11)-9-(seam?19:0);
  setPixel(6+i,87+j,[222+tone,194+tone,181+tone],[0,0,0]);
}
function panel(Q,w,h){
  const cols=min(17,max(1,round(w/1.264))),rows=min(17,max(1,round(h/1.118)));
  paint(Q,6,5+cols*12,87,86+rows*12);
}
// Four downlights give the doors and seats a rhythm at night. Put the
// wash in two spare strips of the same atlas. Sample the original stone
// there so the day joints still meet above and below the lamps.
const seats=[15.13,25.01,33.818,39.175];
function seatWall(Q,w,h,i){
  if(!i)return panel(Q,w,h);
  const [[a,low,v],[d],[,high]]=Q;
  const left=i===1?6:170;
  const height=j=>high-(j-87)*h/203;
  for(let j=128;j<=155;j++)for(let k=0;k<156;k++){
    const x=a+w*k/155,drop=deck+2.211-height(j);
    const offset=4*(512*j+6+k);
    const rgb=skin.day.data.subarray(offset,offset+3);
    let power=0;
    if(drop>0&&height(j)>deck){
      const width=.371+.63*drop;
      for(const u of seats){
        const beam=max(0,1-((x-u)/width)**2);
        power+=beam*beam*(1-drop/2.4)*rgb[0]*.77;
      }
    }
    setPixel(left+k,296+j-128,rgb,[power,.797*power,.576*power]);
  }
  paint(face(a,d,height(128),high,v),6,161,87,128);
  paint(face(a,d,height(155),height(128),v),left,left+155,296,323);
  paint(face(a,d,low,height(155),v),6,161,155,290);
}
function block(a,d,v,w,y,h,c=green,front=panel){
  // Split long walls so individual panels stay about the same size.
  const m=ceil((d-a)/21),n=ceil((w-v)/21);
  for(let i=0;i<m;i++){
    const p=a+i*(d-a)/m,q=p+(d-a)/m;
    front(face(p,q,y,h,w),q-p,h-y,i);
    panel(face(q,p,y,h,v),q-p,h-y);
  }
  for(let i=0;i<n;i++){
    const p=v+i*(w-v)/n,q=p+(w-v)/n;
    panel(side(p,q,y,h,d),q-p,h-y);
    panel(side(q,p,y,h,a),q-p,h-y);
  }
  quad(tile(a,d,v,w,h),c);
  if(y>skirt)quad(tile(a,d,v,w,y).reverse(),stone);
  barrier(a,d,v,w,h,y>skirt?y:undefined);
}
function cope(a,d,v,w,y,h){
  parapet(b,rect(a,d,v,w),y,h,peach,{t:.236,copeHex:rose});
  const r=.326;
  for(let [u,x,k,z] of [[a,d,v,v+r],[a,d,w-r,w],[a,a+r,v,w],[d-r,d,v,w]])
    barrier(u-.067,x+.068,k-.068,z+.069,y+h+.107,y-.044);
}
function course(a,d,v,w,y,h,c){
  box(a,d,y,h,v,w,c,0,{bottom:true});
  barrier(a-.006,d+.008,v-.011,w+.009,h+.009,y-.011);
}
// Soft bands of the riverbank and roofline behind continuous mullions.
for(let j=0;j<204;j++)for(let i=0;i<264;i++){
  const u=i/264,t=j/204;
  const seam=i%33===0||j%34===0;
  const curtain=cos(13*u+.4)*12+sin(i*.172+j*.009)*9;
  const bank=t>.664+.081*cos(u*5+.81)+.016*sin(u*26);
  const k=97+43*(1-t)+curtain+(bank?-51+15*sin(u*7):0);
  const light=seam?0:(.327+.167*sin(i*.176))*(j>143?1.67:.686);
  setPixel(236+i,87+j,seam?[36,50,53]:[k-33,k+4,k+9],[light*195,light*181,light*132]);
}

// The taller rear plane of the theatre follows the river. The low
// wing turns behind the glass tower towards the neighbouring hall.
const loft=15.641,deck=entry+4.648,soffit=3.829,wing=12.883;
{
  block(-43.763,-6.242,-11.672,8.208,skirt,loft);
  block(-43.648,-36.668,8.181,13.378,skirt,loft);
  block(-17.082,43.714,-23.321,-11.525,skirt,wing);
  block(-6.347,43.86,-11.629,1.162,skirt,wing,green,seatWall);
  mass(-43.712,-6.27,-11.698,8.252,skirt,loft+.427);
  mass(-43.604,-36.68,8.14,13.41,skirt,loft+.407);
  mass(-17.097,43.719,-23.353,-11.54,skirt,wing+.466);
  mass(-6.314,43.818,-11.565,1.148,skirt,wing+.458);
  cope(-43.721,-6.294,-11.643,8.136,loft-.006,.382);
  cope(-17.032,43.656,-23.287,-11.55,wing-.017,.419);
  cope(-6.298,43.701,-11.602,1.108,wing-.018,.413);
  course(-43.798,-6.18,8.15,8.4,loft-.186,loft+.044,pink);
  course(-43.71,-36.614,13.353,13.609,loft-.186,loft+.024,pink);
  course(-43.878,-43.736,-11.692,13.469,loft-.191,loft+.029,pink);
  for(let x of [-41.127,-38.648]){
    glass(face(x-.676,x+.676,entry+.783,entry+1.902,13.424),2,1,4,3);
    course(x-.745,x+.745,13.369,13.571,entry+.701,entry+.817,stone);
    for(let h of [11.964,13.581])course(x-.428,x+.427,13.354,13.535,h,h+.736,pink);
  }
  for(let i=0;i<9;i++){
    const x=-35.676+i*3.259;
    course(x-.574,x+.562,8.141,8.335,13.334,14.447,i%3?pink:rose);
  }
  // Regular stone inserts on the pale, largely blind south wall.
  course(4.088,43.927,1.084,1.352,wing-.163,wing+.086,rose);
  for(let i=0;i<14;i++){
    const x=5.417+i*2.788;
    for(let y of [10.129,11.461]){
      course(x-.273,x+.274,1.118,1.331,y,y+.545,pink);
    }
    if(i%2===0&&i!==10){
      const a=x-1.05,d=x+1.045;
      box(a,d,entry+1.031,entry+2.593,1.142,1.235,deep);
      glass(face(a+.081,d-.081,entry+1.122,entry+2.502,1.249),3,1,18+i,7);
      course(a-.061,d+.061,1.095,1.358,entry+.944,entry+1.076,flint);
      barrier(a-.05,d+.05,1.118,1.277,entry+2.641,entry+1.042);
    }
  }
  for(let v of [-19.711,-14.608,-9.507,-4.367,-.846]){
    const x=v<-11.6?43.714:43.86;
    for(let j=0;j<3;j++){
      const y=entry+.853+3.918*j;
      glass(side(v-.943,v+.943,y,y+1.942,x+.061),2,1,2+j*6,5);
      course(x-.021,x+.233,v-1.044,v+1.041,y-.093,y+.032,stone);
      box(x+.039,x+.141,y+.82,y+.89,v-.963,v+.964,deep);
    }
  }
  // Back of house. Recessed loading doors, a sheltered staff entrance
  // and a run of paired lights beneath the service windows.
  for(let i=0;i<8;i++){
    const x=-13.296+i*7.693;
    for(let j=0;j<3;j++){
      const y=entry+1.102+j*3.734;
      if(!j&&[1,6].includes(i))continue;
      course(x-2.313,x+2.332,-23.517,-23.307,y-.104,y+.106,stone);
      glass(face(x+2.227,x-2.233,y,y+1.984,-23.391),4,1,i*6,j*3);
      box(x-.052,x+.052,y+.097,y+2.04,-23.438,-23.303,steel);
      barrier(x-2.238,x+2.239,-23.454,-23.279,y+2.057,y);
    }
    if(i===1||i===6){
      box(x-2.456,x+2.464,skirt,4.197,-23.563,-23.287,dusk);
      for(let j=0;j<18;j++){
        const h=.294+j*.211;
        quad(face(x+2.294,x-2.291,h,h+.189,-23.609),j%4?alloy:stone);
      }
      course(x-2.694,x+2.697,-24.443,-23.247,4.113,4.258,rose);
      lit(tile(x-1.612,x+1.61,-24.126,-23.979,4.097).reverse(),'white');
      barrier(x-2.478,x+2.493,-23.617,-23.226,4.213);
    }
  }
  for(let i=0;i<5;i++){
    const x=-41.439+i*5.345;
    box(x-.136,x+.131,skirt,loft+.034,-11.953,-11.648,peach);
    barrier(x-.143,x+.144,-11.959,-11.631,loft+.03);
    for(let j=0;j<2;j++){
      const h=2.224+j*5.031;
      glass(face(x+3.546,x+.72,h,h+1.396,-11.743),3,1,i*5,4);
      course(x+.622,x+3.634,-11.894,-11.612,h-.132,h+.046,rose);
    }
  }
  for(let j=0;j<4;j++){
    const v=-8.511+j*5.317;
    for(let h of [1.326,7.764])
      glass(side(v+2.673,v,h,h+1.618,-43.836),3,1,3+5*j,6);
    box(-43.973,-43.691,.124,loft+.026,v-.334,v-.213,stone);
    barrier(-43.978,-43.609,v-.339,v-.206,loft);
  }
  // Roof plant, alongside a long service hatch over the main stage.
  block(-35.287,-21.409,-7.854,2.176,loft-.033,17.204,flint);
  course(-35.409,-21.314,-7.958,2.262,17.141,17.353,alloy);
  for(let x of [-33.294,-30.207,-27.116,-24.029]){
    for(let j=0;j<5;j++){
      const h=15.774+j*.251;
      quad(face(x+.942,x-.942,h,h+.149,-7.896),dusk);
    }
  }
  for(let x of [1.428,7.646,26.966,33.142]){
    box(x-2.348,x+2.35,wing-.021,wing+1.614,-19.583,-16.501,stone);
    course(x-2.399,x+2.408,-19.649,-16.442,wing+1.602,wing+1.727,flint);
    barrier(x-2.356,x+2.371,-19.61,-16.461,wing+1.685,wing-.036);
    for(let d of [-1.047,1.047]){
      const u=x+d;
      prism(b,ellipse(u,-18.052,.854,.854,12),wing+1.68,wing+1.868,alloy,{roofHex:deep});
      for(let i=0;i<4;i++){
        const s=i*PI/4,dx=.766*cos(s),dz=.766*sin(s);
        rod([u-dx,wing+1.891,-18.052-dz],[u+dx,wing+1.891,-18.052+dz],.032,steel);
      }
      solid(ellipse(u,-18.052,.886,.886,10),wing+1.927,wing+1.644);
    }
  }
  mass(-35.32,-21.36,-7.86,2.231,loft,17.343,'#989798');
}

// A continuous curved window turns back against the projecting stair
// tower. The cap, panes, soffit and collision edges share each chord.
const bow=u=>u< -29.594?13.691:16.781-.019*(u+16.843)**2;
const arch=Array.from({length:21},(_,i)=>i<5?-36.721+i*1.426:-29.591+(i-5)*23.383/15);
function screen(p,q,y,h,r,t,c){
  // r and t are offsets from the outer edge along the local v axis.
  const [a,v]=p,[d,w]=q;
  quad([[a,y,v+t],[d,y,w+t],[d,h,w+t],[a,h,v+t]],c);
  quad([[a,h,v+t],[d,h,w+t],[d,h,w+r],[a,h,v+r]],c);
  quad([[a,y,v+r],[d,y,w+r],[d,y,w+t],[a,y,v+t]],c);
}
{
  for(let i=0;i<20;i++){
    const a=arch[i],d=arch[i+1],v=bow(a),w=bow(d),p=[a,v],q=[d,w];
    const P=outward([[a,8.108],[d,8.108],q,p]);
    const Q=(y,h,r)=>[[a,y,v+r],[d,y,w+r],[d,h,w+r],[a,h,v+r]];
    // Set the glass back from the two stone bands.
    prism(b,P,soffit,5.514,peach,{roofHex:shell,bottom:true});
    prism(b,P,10.348,12.594,peach,{roofHex:green,bottom:true});
    for(const [k,t,ink] of [[soffit,4.229,rose],[4.229,5.217,shell],[5.217,5.514,pink],
        [10.348,10.793,rose],[10.793,12.19,shell],[12.19,12.594,pink]]){
      const edge=ink===shell?.026:.073;
      screen(p,q,k,t,0,edge,ink);
    }
    // Preserve vertical joints and the thin seal under the sill.
    for(const h of [4.713,11.461])quad(Q(h-.012,h+.014,.032),peach);
    for(const [l,h] of [[4.241,5.211],[10.802,12.188]])
      quad([[a,l,v+.034],[a+.016,l,v+.034],[a+.016,h,v+.034],[a,h,v+.034]],peach);
    for(let j=0;j<3;j++){
      const y=5.497+j*1.624,k=236+i%8*33,o=87+(2-j)*2*34;
      paint(Q(y,y+1.624,-.192),k+1,k+32,o+1,o+67);
    }
    for(const h of [5.545,7.121,8.745,10.334])
      screen(p,q,h-.056,h+.052,-.214,-.095,ink);
    for(const [y,h] of [[soffit,5.591],[10.299,12.628]])
      solid([[a,8.105],[d,8.105],[d,w+.081],[a,v+.081]],h,y-.009);
    solid([[a,8.129],[d,8.129],[d,w-.072],[a,v-.072]],10.357,5.483);
    if(i%3===1){
      const x=(a+d)/2,m=(v+w)/2;
      lit(tile(x-.457,x+.457,m-2.364,m-2.143,soffit-.014).reverse(),'white');
    }
  }
  for(const u of arch){
    const v=bow(u);
    box(u-.042,u+.042,5.451,10.421,v-.241,v-.086,ink);
    quad(face(u-.018,u+.018,5.572,10.271,v-.079),steel);
  }
  // Only the last bay returns in glass. The first ends against stone.
  {
    const u=arch[20],v=bow(u);
    glass(side(11.864,v-.183,5.465,10.356,u),2,3,7,3);
    for(const h of [5.545,7.121,8.745,10.334]){
      box(u-.051,u+.053,h-.054,h+.053,11.815,v-.092,ink);
    }
    for(let j=1;j<=2;j++){
      const w=v-.194-j*1.31;
      box(u-.047,u+.049,5.536,10.344,w-.045,w+.044,ink);
    }
    barrier(u-.071,u+.074,11.839,v-.063,10.371,5.491);
    for(const [k,t,c] of [[soffit,4.229,rose],[5.217,5.514,pink],[10.348,10.793,rose],[12.19,12.594,pink]])
      box(u-.064,u+.081,k-.023,t+.021,11.927,v+.071,c);
  }
  mass(-36.639,-27.482,8.201,13.689,soffit,12.604);
  mass(-27.483,-6.226,8.193,16.527,soffit,12.602,'#aea9a0');
  // Each character follows the tangent at its centre on the fasciaboard.
  for(const [i,ch] of [...'하동문화예술회관'].entries()){
    const x=-17.671+(i-3.5)*1.436,d=-.038*(x+16.843),k=hypot(1,d);
    const dir=[1/k,d/k],v=bow(x);
    letters(b,ch,{x:x+.043,y:10.992,z:v+.074,h:.771,dir,depth:.024,hex:brick,weight:.103});
    skin.channelLetters(ch,{x,y:11.037,z:v+.103,h:.771,dir,depth:.052,hex:white,weight:.094},'amber');
  }
}

// Tempered entrance doors. Keep the paired pulls, kick plates, safety
// stripes and transoms forward of the glass in the adjacent bays.
function doors(x,v,y,slot){
  const pane=entrance({left:5+slot*126,top:39,leaves:4,slot,glow:.92});
  const w=1.102,a=x-2*w,d=x+2*w;
  for(let i=0;i<4;i++){
    const u=a+i*w,p=u+w,k=i%2?u+.146:p-.146;
    pane(face(u,p,y+.023,y+2.391,v+.137),i);
    quad(face(u,p,y+.042,y+.167,v+.146),alloy);
    quad(face(u,p,y+1.083,y+1.17,v+.146),green);
    for(let j=0;j<5;j++){
      const m=u+.089+j*.198;
      quad(face(m,m+.117,y+1.108,y+1.144,v+.151),cream);
    }
    box(k-.021,k+.019,y+.681,y+1.654,v+.203,v+.248,white);
    for(const h of [.729,1.611])
      box(k-.019,k+.017,y+h-.021,y+h+.019,v+.124,v+.212,alloy);
    lit(face(u,p,y+2.418,y+2.875,v+.103),'lobby');
  }
  for(let j=0;j<=4;j++){
    const u=a+j*w;
    box(u-.041,u+.041,y+.011,y+2.919,v+.065,v+.197,ink);
  }
  for(let h of [2.386,2.916])
    box(a-.093,d+.093,y+h-.053,y+h+.052,v+.082,v+.204,deep);
  lit(tile(a+.213,d-.213,v+.267,v+.466,y+2.963).reverse(),'warm');
  box(a-.11,d+.11,y+2.976,y+3.068,v-.029,v+.611,steel,0,{bottom:true});
  barrier(a-.133,d+.133,v-.03,v+.623,y+3.087,y+2.917);
  barrier(a-.12,d+.121,v-.021,v+.259,y+2.977,y-.041);
  // Leave clearance for the automatic upward camera tilt at the
  // transom and under the soffit, even between the curved segments.
  viewWalls.push([a-.191,d+.19,v-.083,v+.661,y+2.805,y+3.118]);
  if(y<soffit)viewWalls.push([a-.936,d+.936,v-.064,v+3.812,soffit-.147,soffit+.264]);
}
{
  // Under the bow, a shorter rhythm of windows and doors opens onto
  // two sheltered walks. End columns sit behind the leading edge.
  for(let i=0;i<6;i++){
    const a=-36.628+i*5.048;
    glass(face(a,a+5.047,entry+.134,3.808,8.267),5,2,i*5+1,4);
    for(let k=0;k<5;k++){
      const u=a+1.01*k;
      box(u-.032,u+.032,entry+.078,3.813,8.215,8.312,deep);
    }
    box(a,a+5.048,entry+2.344,entry+2.424,8.204,8.317,ink);
    box(a,a+5.048,entry,entry+.186,8.167,8.353,flint);
  }
  barrier(-36.65,-6.244,8.183,8.367,3.868);
  doors(-24.008,8.247,entry,0);
  doors(-13.912,8.247,entry,1);
  for(let x of [-34.28,-29.044,-18.967,-8.779]){
    const v=bow(x)-1.406;
    prism(b,ellipse(x,v,.391,.391,12),entry-.316,soffit+.046,cream);
    prism(b,ellipse(x,v,.469,.469,12),entry-.316,entry+.288,rose);
    prism(b,ellipse(x,v,.458,.458,12),soffit-.192,soffit+.048,peach);
    solid(ellipse(x,v,.481,.481,12),soffit+.047);
  }
}

// A narrow, tall glass stair tower with a shallow metal pyramid and
// roof mast. The two returns step up behind the curved theatre wing.
const tower=19.637;
{
  const a=-6.311,d=3.934,v=12.026,t=1.037;
  block(a,d,t,v-.211,skirt,tower,steel);
  const base=entry+.044;
  for(let i=0;i<8;i++){
    const p=a+(d-a)*i/8,q=a+(d-a)*(i+1)/8,k=236+i*33;
    for(let j=0;j<10;j++){
      const lo=base+j*(tower-base)/10,hi=base+(j+1)*(tower-base)/10;
      const row=min(5,floor((9-j)*.612));
      const o=87+row*34;
      paint(face(p,q,lo,hi,v),k+1,k+32,o+1,o+33);
      if(j===2||j===5||j===8)
        quad(face(p,q,lo+.17,lo+.206,v+.008),steel);
    }
  }
  for(let j=0;j<=10;j++){
    const h=base+j*(tower-base)/10;
    box(a-.097,d+.087,h-.046,h+.05,v-.186,v+.057,ink);
    for(const u of [a,d])box(u-.083,u+.079,h-.054,h+.052,t,v+.016,ink);
  }
  for(let i=0;i<=8;i++){
    const u=a+(d-a)*i/8;
    box(u-.043,u+.043,entry-.211,tower+.036,v-.245,v+.062,ink);
    const w=t+(v-t)*i/8;
    for(const x of [a,d])
      box(x-.103,x+.101,base-.017,tower+.041,w-.052,w+.039,deep);
  }
  for(let s of [-1,1]){
    const u=s<0?a-.06:d+.06,low=s<0?12.62:entry;
    glass(side(s<0?v:t,s<0?t:v,low,tower,u),8,s<0?4:10,11,5);
    barrier(u-.053,u+.054,t-.039,v+.085,tower+.046,low-.141);
  }
  barrier(a-.106,d+.092,v-.27,v+.081,tower+.089);
  course(a-.139,d+.131,t-.056,v+.12,tower-.066,tower+.125,deep);
  const u=(a+d)/2,w=(v+t)/2,H=tower+1.155;
  const P=rect(a-.051,d+.06,t-.04,v+.062);
  for(let i=0;i<4;i++){
    const [l,k]=P[i],[p,q]=P[(i+1)%4];
    b.pushTri(0,[p,tower+.121,q],[l,tower+.121,k],[u,H,w],i%2?0x76a8a7:0x689584);
    for(let j=0;j<4;j++){
      const f=j/4;
      rod([l+f*(p-l),tower+.158,k+f*(q-k)],[u,H+.045,w],j?.024:.049,steel);
    }
  }
  solid(P,H+.046,tower);
  prism(b,ellipse(u,w,.093,.093,8),H-.216,top,alloy);
  solid(ellipse(u,w,.115,.115,8),top,H-.264);
  mass(a,d,t,v,skirt,tower+.119,'#4a6d77');
  mass(u-.114,u+.114,w-.114,w+.114,tower+.043,top,'#a2aaaa');
  doors(-.354,v+.036,entry,2);
  doors(-.354,v+.036,deck,3);
}

// Shaded column walk on the lower level, belvedere on the upper one.
// Keep a single opening in the slab around the switchback stair.
const stair={a:9.564,d:15.276,r:17.952,v:8.123,w:14.445,m:11.284};
const slab=4.686;
const piers=Array.from({length:9},(_,j)=>j===0?-4.883:j===1?4.014:j===8?41.457:-4.468+j*5.86);
function terrace(a,d,v,w,y=slab){
  box(a,d,soffit,y,v,w,shell,0,{bottom:true});
  box(a,d,y,deck,v,w,stone);
  // Align the joint grid across the five parts of the terrace. Break
  // the surface around the stairwell, including the narrow top landing.
  for(let x=ceil(a/1.579)*1.579;x<d-.016;x+=1.579)
    quad(tile(x-.012,x+.012,v,w,deck+.011),0x908983);
  for(let z=ceil(v/1.593)*1.593;z<w-.016;z+=1.593)
    quad(tile(a,d,z-.013,z+.012,deck+.013),0x908983);
  plat.push({pts:project(outward(rect(a,d,v,w))),h:deck});
  barrier(a,d,v,w,deck-.041,soffit-.027);
}
function fence(a,v,d,w,stairs=false){
  const n=ceil(hypot(d-a,w-v)/2.256),dx=(d-a)/n,dv=(w-v)/n;
  const foot=deck-.039;
  for(let j=0;j<=n;j++){
    const x=a+dx*j,z=v+dv*j;
    box(x-.038,x+.038,foot,deck+1.107,z-.041,z+.041,steel);
    if(j===n)continue;
    const Q=[[x,foot+.231,z],[x+dx,foot+.231,z+dv],[x+dx,deck+.998,z+dv],[x,deck+.998,z]];
    lit(Q,'shade');
    if(stairs){
      // A short inset in the cap at each bay outlines the stairwell
      // from the terrace. The outer edge above the car park stays dark.
      const u=x+dx/2,p=z+dv/2,h=deck+1.139;
      const l=dx===0?.031:.192,k=dv===0?.031:.192;
      lit(tile(u-l,u+l,p-k,p+k,h),'warm');
    }
  }
  for(let y of [deck+.157,deck+.978,deck+1.094])rod([a,y,v],[d,y,w],.039,deep);
  barrier(min(a,d)-.071,max(a,d)+.071,min(v,w)-.071,max(v,w)+.071,deck+1.154,foot-.032);
}
{
  const {a,d,r,v,w}=stair;
  terrace(3.886,a,1.072,16.608);
  terrace(a,r,1.072,v);
  terrace(a,r,w,16.608);
  terrace(r,43.833,1.072,16.608);
  terrace(-6.261,3.886,11.987,16.608);
  quad(tile(-2.496,1.782,12.286,13.535,deck+.026),0x743d3a);
  quad(tile(4.637,9.177,1.386,2.613,deck+.028),0x74403b);
  for(const [x,z,k] of [[3.928,1.263,11.941],[43.404,1.384,16.181],[18.262,7.971,14.642]]){
    quad(tile(x-.046,x+.046,z,k,deck+.017),dusk);
    for(let j=0;j<9;j++){
      const v=z+(k-z)*(j+.5)/9;
      quad(tile(x-.051,x+.051,v-.043,v+.046,deck+.024),alloy);
    }
  }
  // Low benches against the long wall. Leave a clear route past
  // the stair on both levels and between the two upper doors.
  for(const u of seats){
    for(let d of [-1.126,1.126]){
      box(u+d-.099,u+d+.098,deck-.018,deck+.429,1.411,1.96,steel);
      box(u+d-.048,u+d+.048,deck+.385,deck+.925,1.353,1.442,steel);
    }
    for(let j=0;j<4;j++){
      const v=1.436+j*.143;
      box(u-1.334,u+1.332,deck+.413,deck+.477,v,v+.12,0x945c44);
    }
    for(let k=0;k<2;k++){
      const h=deck+.596+k*.179;
      box(u-1.302,u+1.306,h,h+.132,1.406,1.497,0x88513e);
    }
    barrier(u-1.357,u+1.356,1.331,2.027,deck+.946,deck-.057);
    box(u-.29,u+.29,deck+2.234,deck+2.382,1.114,1.44,steel);
    lit(tile(u-.247,u+.247,1.202,1.403,deck+2.211).reverse(),'warm');
    viewWalls.push([u-.348,u+.349,1.128,1.487,deck+2.136,deck+2.423]);
  }
  // Banding across the front returns at the outermost column.
  course(-6.298,43.949,16.589,16.827,soffit,4.177,rose);
  course(-6.298,43.949,16.573,16.778,4.177,deck+.503,peach);
  course(-6.298,43.949,16.559,16.841,deck+.503,deck+.809,pink);
  course(-6.299,43.949,16.472,16.854,deck+.809,deck+.903,cream);
  for(let y of [4.642,deck+.033])
    quad(face(-6.267,43.902,y-.019,y+.013,16.792),shell);
  course(43.79,43.944,1.098,16.613,soffit-.021,deck+.547,peach);
  course(43.778,43.999,1.088,16.611,deck+.546,deck+.814,pink);
  course(-6.404,-6.181,12.03,16.563,deck-.039,deck+.822,peach);
  fence(-6.133,16.451,43.694,16.451);
  fence(43.696,16.453,43.696,1.265);
  fence(-6.128,12.043,-6.128,16.423);
  mass(-6.243,43.859,11.991,16.775,soffit,deck+.79);
  mass(3.912,43.859,1.15,11.995,soffit,deck);
  for(let j=0;j<9;j++){
    // Set the first pair behind the leading edge. The diagonal
    // approach to the outer leaves passes just inside both piers.
    const x=piers[j];
    for(const z of [5.811,j<2?14.968:15.413]){
      if(z<6&&j<2)continue;
      prism(b,ellipse(x,z,.334,.334,12),entry-.216,soffit+.061,cream);
      for(let [h,k,c] of [[entry-.164,entry+.267,stone],[soffit-.27,soffit+.063,peach]])
        prism(b,ellipse(x,z,.403,.403,12),h,k,c);
      solid(ellipse(x,z,.421,.421,12),soffit+.064);
      mass(x-.352,x+.352,z-.35,z+.35,skirt,soffit,'#f3e1d9');
    }
    lit(tile(x-.889,x+.889,15.789,16.045,soffit-.019).reverse(),'white');
    if(j>=2)lit(tile(x-1.21,x+1.21,3.179,3.414,soffit-.019).reverse(),'warm');
  }
  // Doors and a shallow canopy along the inner wall of the terrace.
  for(let y of [entry,deck]){
    const x=y===deck?6.918:31.244;
    const l=x-2.443,k=x+2.443;
    glass(face(l,k,y+.132,y+2.714,1.245),4,2,19,7);
    for(let j=0;j<=4;j++){
      const p=l+j*1.2215;
      box(p-.061,p+.061,y,y+2.741,1.139,1.335,steel);
    }
    for(let j=0;j<4;j++){
      const p=l+.611+1.2215*j+(j%2?-.438:.438);
      box(p-.022,p+.018,y+.829,y+1.696,1.232,1.367,alloy);
    }
    box(l,k,y+2.211,y+2.316,1.147,1.336,ink);
    barrier(l-.083,k+.089,1.071,1.39,y+2.748,y-.031);
    if(y===deck){
      course(l-.206,k+.218,1.099,3.692,y+2.769,y+2.904,green);
      viewWalls.push([l-.261,k+.277,1.071,3.733,y+2.61,y+2.967]);
      for(let u of [l,l+1.59,k-1.59,k]){
        rod([u,y+3.628,1.188],[u,y+2.835,3.33],.043,steel);
        barrier(u-.058,u+.058,1.124,3.391,y+3.688,y+2.767);
      }
      lit(tile(l+.139,k-.141,2.487,2.731,y+2.742).reverse(),'white');
    }
  }
}

// A pair of fourteen-riser flights meets in an open landing. Keep the
// actual tread edges on the mesh and use their pitch for walking. In
// particular, a pedestrian below the balcony stays at the lower level.
{
  const {a,d,r,v,w,m}=stair;
  const mid=(deck+entry)/2,step=(mid-entry)/14,run=(d-a)/14;
  const stairSide=(a,d,v,w,y,h)=>barrier(a,d,v,w,h,y);
  const sidePost=(u,s,h)=>{
    box(u-.028,u+.028,h-.078,h+1.013,s-.029,s+.029,steel);
  };
  box(d,r,entry-.124,mid,v,w,peach);
  quad(tile(d,r,v,w,mid+.006),stone);
  viewWalls.push([d-.019,r+.011,v-.012,w+.011,entry-.166,mid+.029]);
  plane(rect(d-.004,r,v,w),mid);
  // A small fan of reflected light on alternating stone treads.
  // On the return flight the light is at the opposite end.
  for(let j=0;j<28;j++)for(let i=0;i<74;i++){
    const u=i%37;
    const level=i<37?183:200;
    const w=max(0,1-(min(u,36-u)/11)**2-(j/27)**2);
    const glow=round(18*w*w);
    setPixel(7+i,334+j,[level+3,level-3,level-9],[8+4*glow,7+3*glow,7+glow]);
  }
  for(let upper of [false,true]){
    const z0=upper?v:m,z1=upper?m:w,delta=upper?-step:step;
    const foot=upper?deck:entry,ds=delta/run;
    plane(rect(a-.002,d+.002,z0,z1),foot-a*ds,ds);
    for(let i=0;i<14;i++){
      const u=a+i*run,q=u+run,h=foot+delta*(i+(upper?0:1));
      box(u,q,entry-.113,h,z0,z1,upper?peach:shell);
      const [A,B,C,D]=tile(u+.004,q-.005,z0,z1,h+.009);
      const left=i%2?7:44;
      paint(i%2?[D,A,B,C]:[B,C,D,A],left,left+36,334,361);
      const k=(upper?q-.074:u+.018);
      quad(tile(k,k+.061,z0+.041,z1-.039,h+.018),cream);
      viewWalls.push([u-.008,q+.008,z0-.011,z1+.011,entry-.141,h+.031]);
      if(i%2===0){
        for(const z of [z0+.126,z1-.126])sidePost(u,z,foot+i*delta);
      }
    }
    for(const z of [z0+.126,z1-.126]){
      for(const off of [.394,.939,1.024])
        rod([a,foot+off,z],[d,mid+off,z],off>1?.045:.027,off>1?alloy:steel);
      sidePost(d,z,mid);
      // Face the steps so the lights remain visible on the way down.
      // There is no luminous surface facing the parked cars.
      const inward=z===z0+.126?1:-1;
      for(let j=0;j<=14;j+=2){
        const x=a+run*j,h=foot+j*delta;
        const Q=face(x-.024,x+.024,h+.621,h+.817,z+.034*inward);
        lit(inward>0?Q:Q.reverse(),'warm');
      }
    }
  }
  // Closed cheeks keep people from stepping sideways through the lower
  // flight. Leave both landings open across the full width of the turn.
  stairSide(a-.074,r+.082,v-.136,v+.178,entry-.251,deck+1.149);
  stairSide(a-.074,r+.082,w-.173,w+.143,entry-.251,deck+1.149);
  stairSide(r-.143,r+.091,v-.023,w+.024,entry-.233,deck+1.149);
  stairSide(a-.043,d+.067,m-.169,m+.162,entry-.213,deck+1.133);
  stairSide(a-.087,a+.083,v+.018,m-.136,entry-.215,deck-.246);
  fence(a,v-.049,r+.026,v-.049,true);
  fence(a,w+.061,r+.026,w+.061,true);
  fence(r+.037,v-.052,r+.037,w+.072,true);
  fence(a-.035,m-.038,a-.035,w+.036,true);
  for(let [l,k,s] of [[d,r,v+.124],[d,r,w-.121]]){
    for(let u of [l+.868,l+1.731,r-.136])sidePost(u,s,mid);
    for(const y of [mid+.414,mid+.937,mid+1.023])rod([l,y,s],[k,y,s],.034,steel);
  }
  for(const y of [mid+.414,mid+.937,mid+1.023])rod([r-.125,y,v+.108],[r-.125,y,w-.109],.034,steel);
  for(let j=1;j<=4;j++)sidePost(r-.125,v+1.264*j,mid);
  // Recessed downlights on alternate steps.
  for(let i=1;i<14;i+=2){
    const x=a+(i+.5)*run;
    for(const [h,z] of [[entry+(i+1)*step,w-.254],[deck-i*step,v+.259]]){
      lit(tile(x-.075,x+.075,z-.042,z+.041,h+.031),'warm');
    }
  }
  // Paving and light behind the lower door.
  lit(tile(6.912,8.944,12.629,12.893,soffit-.022).reverse(),'warm');
  for(let h of [0,1,2])quad(face(d+.124,r-.201,entry+.591+.238*h,entry+.785+.238*h,w+.01),rose);
}

// The river approach is lower than the side court. Start the broad
// slope inside the levelled vertices. Let the far edge tuck back below
// the bank, well before the kerb and the next row of buildings.
{
  const a=-45.132,d=44.814,v=-15.116,w=23.451,l=43.856;
  const end=-14.378,sk=0x978f87;
  // Bonded paving under the colonnade. Centre the reflected pools on
  // the lamps above the two walks. Both start on the same level as
  // the intervening vehicle bays and the plain rear service strip.
  for(let band=0;band<3;band++)for(let j=0;j<(band===0?64:72);j++)for(let i=0;i<40;i++){
    const stride=band===0?4:9;
    const row=floor(j/stride),k=i+row%2*4,seam=k%8===0||j%stride===0;
    const tint=(row*13+floor(k/8)*7)%12;
    const tone=183+tint-(seam?21:0);
    const glow=round(15*max(0,1-((i-19.5)/19)**2-((j-35.5)/35)**2)**2);
    const light=band===0?[5,6,8]:band===1?[5+5*glow,6+4*glow,8+2*glow]:
      [5+4*glow,6+4*glow,8+4*glow];
    setPixel(377+44*band+i,432+j,[tone+7,tone-6,tone-17],light);
  }
  plane(rect(a,d,v,w),entry);
  quad(tile(a,d,v,1.162,entry),0xbbada1);
  function coursePavers(x0,x1,bay){
    // A single double-length panel spans the unlit middle bays.
    function panel(from,to,lamp,long=false){
      const left=377+44*lamp;
      const bottom=lamp?503:long?495:463;
      paint(tile(x0,x1,from,to,entry),left,left+39,432,bottom);
    }
    panel(1.162,5.43,bay>=2?1:0);
    panel(5.43,13.85,0,true);
    panel(13.85,17.984,bay>=0?2:0);
    panel(17.984,w,0);
  }
  let start=a;
  for(const [j,x] of piers.entries()){
    const gap=x-1.552-start,n=ceil(gap/4.3);
    for(let i=0;i<n;i++)coursePavers(start+gap*i/n,start+gap*(i+1)/n,-1);
    coursePavers(x-1.552,x+1.552,j);
    start=x+1.552;
  }
  coursePavers(start,d,-1);
  grade(a,d,w,l,[entry,entry,end,end],0xb8aca3);
  // Follow the offset at the back of the hall. The transverse
  // slope meets the longer service strip along its entire edge.
  const inner=-18.438,outer=-20.962,back=-24.679;
  grade(a,outer,-17.199,v,[-4.895,-4.895,entry,entry],sk);
  grade(outer,inner,-17.199,v,[-4.895,entry,entry,entry],sk);
  grade(outer,inner,back,-17.199,[-4.895,entry,entry,-4.895],sk);
  grade(inner,d,back,v,entry,0xbeb8ad);
  grade(inner,d,-28.692,back,[-5.777,-5.777,entry,entry],sk);
  grade(d,47.782,back,w,[entry,-4.669,-4.669,entry],sk);
  grade(a-5.767,a,v,w,[-6.293,entry,entry,-6.293],sk);
  cornerGrade([a,v,entry],[a-5.767,-6.293],[-17.199,-4.895],sk);
  cornerGrade([inner,back,entry],[outer,-4.895],[-28.692,-5.777],sk);
  cornerGrade([d,back,entry],[47.782,-4.669],[-28.692,-5.777],sk);
  // Both corners follow the existing slopes. Beyond the stair the
  // bank falls away earlier, so carry that corner down to the lower
  // parking grade instead of lifting the ends of the nearby bays.
  const bank=t=>[w+t,entry+(end-entry)*t/(l-w)];
  const left=1.086,right=2.35;
  cornerGrade([a,w,entry],[a-left,entry-(entry+6.293)*left/5.767],bank(left),sk);
  cornerGrade([d,w,entry],[d+right,entry-(entry+4.669)*right/(47.782-d)],bank(6.38),sk);
  // Slabs under the canopy pick up a warmer colour at the two doors.
  for(const [u,h] of [[-24.008,8.548],[-13.912,8.546],[-.354,12.267]]){
    quad(tile(u-2.23,u+2.23,h,20.272,entry+.021),0xb98272);
    for(const s of [-2.364,2.364])
      quad(tile(u+s-.086,u+s+.086,h,20.271,entry+.027),cream);
    for(let i=0;i<6;i++){
      const k=h+.371+i*(19.894-h)/6;
      quad(tile(u-2.23,u+2.23,k,k+.048,entry+.031),peach);
    }
    quad(tile(u-1.752,u+1.752,h,h+1.346,entry+.034),0x6c3433);
  }
  // Short parking bays stop before the walking strip at the rear
  // wall. Keep the lane beside the stair clear of markings.
  for(let j=0;j<=8;j++){
    const u=19.091+j*2.801;
    quad(tile(u-.048,u+.048,6.685,11.809,entry+.025),cream);
    if(j===8)continue;
    quad(tile(u+.054,u+2.75,6.686,6.779,entry+.026),cream);
    quad(tile(u+.051,u+.396,11.711,11.809,entry+.025),cream);
    quad(tile(u+2.407,u+2.747,11.712,11.809,entry+.025),cream);
    // Broken edge line leaves the arcade open for through traffic.
    quad(tile(u+.39,u+2.367,5.02,5.101,entry+.025),0xcaa666);
  }
  for(let h of [1.716,2.338]){
    for(let j=0;j<6;j++){
      const x=9.717+j*1.692;
      quad(face(x,x+1.337,h,h+.458,1.207),flint);
      for(let k=0;k<4;k++){
        const m=h+.071+k*.097;
        quad(face(x+.032,x+1.301,m,m+.061,1.223),deep);
      }
    }
  }
  // Service lane, footway and a fan of contrasting strips.
  for(let j=-7;j<=8;j++){
    const u=j*5.237;
    quad(tile(u-.032,u+.032,1.254,23.441,entry+.011),0x968c81);
    for(const v of [17.167,20.544,22.307]){
      const a=u-2.168,d=u+2.171;
      quad(tile(a,d,v,v+.213,entry+.045),j%2===0?cream:0xcebfad);
    }
  }
  for(const x of [-41.757,-31.183,-3.643,17.479,38.184]){
    for(let i=0;i<6;i++){
      const p=x+.152*i;
      quad(tile(p,p+.097,21.231,21.644,entry+.032),dusk);
    }
  }
  for(let j=0;j<10;j++){
    const u=-15.795+j*5.707;
    quad(tile(u-.052,u+.051,-24.529,-23.384,entry+.022),cream);
  }
}

// A smoothed stone name marker rests on a separate squared plinth.
// Lay out the engraved characters individually so the changing bevel
// never covers the final strokes. No advertising on the plinth.
{
  const x=-32.041,y=entry+1.633,v=21.539;
  const stone=[ [1.638,.151],[1.564,.491],[1.305,.827],[.867,1.021],
    [.308,1.109],[-.214,1.061],[-.861,.814],[-1.276,.561],[-1.528,.237],
    [-1.584,-.129],[-1.367,-.517],[-1.016,-.751],[-.652,-.913],[-.323,-.947],
    [.412,-.881],[.981,-.767],[1.346,-.543],[1.557,-.288] ];
  box(x-1.163,x+1.166,entry-.147,entry+.151,v-1.278,v+.327,shell);
  box(x-.822,x+.817,entry+.128,entry+.279,v-1.159,v+.243,0xb9b2ae);
  for(const u of [x-.657,x+.657]){
    box(u-.144,u+.144,entry+.267,entry+.316,v+.095,v+.217,steel);
    lit(tile(u-.113,u+.113,v+.115,v+.193,entry+.321),'warm');
  }
  box(x-.622,x+.619,entry+.217,entry+.953,v-1.031,v+.079,peach);
  const cut=stone.map(([u,h])=>[x+.866*u,y+.855*h,v]);
  const lip=stone.map(([u,h])=>[x+.947*u,y+.973*h,v-.093-.068*rand()]);
  const mid=stone.map(([u,h])=>[x+u,y+h,v-.296-.047*rand()]);
  const back=stone.map(([u,h])=>[x+.837*u,y+.824*h,v-.742-.137*rand()]);
  for(let j=0;j<95;j++)for(let i=0;i<222;i++){
    const k=125+44*rand()+6*sin(i*.53+sin(j*.084))+(rand()<.057?-43:7);
    const near=t=>Math.exp(-(((i-t)/42)**2));
    const light=23+115*Math.exp(-(((j-60)/34)**2))*(near(67)+near(155))*(.87+k/1200);
    setPixel(278+i,329+j,[k,k+.85,k+2],[light,.844*light,.64*light]);
  }
  function cutFace(p,q,r){
    if(!b.pushTri(1,p,q,r,0xffffff))throw Error('Stone edge');
    for(let [u,h] of [p,q,r])skin.uv.push((389+67*(u-x))/512,(375-42*(h-y))/512);
  }
  for(let i=0;i<stone.length;i++){
    const j=(i+1)%stone.length;
    cutFace([x,y,v],cut[i],cut[j]);
    cutFace(cut[i],lip[i],lip[j]);
    cutFace(cut[i],lip[j],cut[j]);
    for(const [l,t] of [[lip,mid],[mid,back]])
      quad([l[i],t[i],t[j],l[j]],i%2?0x929596:0x989b9a);
    b.pushTri(0,[x,y,v-.976],back[j],back[i],flint);
  }
  letters(b,'문화예술복지회관',{x,y:y-.027,z:v,h:.249,depth:.018,weight:.089,hex:ink,track:.205});
  barrier(x-1.644,x+1.681,v-1.292,v+.345,y+1.16);
}

// The two river pines lean in different directions. Keep the spreading
// crowns clear of both the curved windows and the doorway sight lines.
function pine(x,v,h,s,k){
  const foot=[x,entry,v],knee=[x+.347*s,entry+h*.367,v-.026],elbow=[x-.096*s,entry+h*.698,v+.147];
  const tip=[x+.524*s,h+entry,v+.241];
  const bark=0x614840;
  rod(foot,knee,.194,bark);
  rod(knee,elbow,.141,bark);
  rod(elbow,tip,.104,bark);
  for(let i=0;i<10;i++){
    const t=(i+1)/11,a=k+i*2.422,r=2.376-t*1.256+rand()*.411,y=entry+h*(.497+.463*t);
    const base=[x+s*(.03+.189*t),y-.346,v+.061];
    const p=[x+s*.186+r*.677*cos(a),y-.187,v+r*.547*sin(a)];
    const q=[x+s*.069+r*cos(a),y+.193*t,v+r*.897*sin(a)];
    rod(base,p,.071,bark);
    rod(p,q,.045,bark);
    addBlob(b,{x:q[0],y:q[1]+.122,z:q[2],rx:1.436-t*.546,ry:.38+rand()*.207,
      rz:1.213-t*.179,hex:i%3?0x375939:0x355735,sunHex:0x688348,sub:1,seed:k+i});
  }
  addBlob(b,{x:tip[0],y:tip[1],z:tip[2],rx:1.154,ry:.557,rz:1.032,
    hex:0x345636,sunHex:0x758e47,sub:1,seed:k+48});
  for(let [r,t,c] of [[1.218,.273,rose],[1.067,.31,0x554439]])
    prism(b,ellipse(x,v,r,r,16),entry-.154,entry+t,c);
  solid(ellipse(x,v,1.261,1.261,12),entry+.376);
  solid(ellipse(x,v,.616,.553,12),h+entry+.374);
  solid(ellipse(x,v,3.207,2.99,12),h+entry+.792,entry+h*.455);
}
pine(-38.769,19.968,7.613,-1,53);
pine(-6.633,21.349,8.124,1,93);
for(let [x,z] of [[-34.581,20.957],[-29.461,21.318],[-9.407,21.624],[3.605,21.331]]){
  const r=x< -33||x>0?.803:1.069;
  const path=rect(x-r,x+r,z-.548,z+.552);
  prism(b,path,entry-.09,entry+.43,stone,{roofHex:0x564238});
  for(let j=0;j<6;j++){
    const u=x+r*(j-2.5)*.297;
    addBlob(b,{x:u,y:entry+.563,z:z+.138*sin(j*1.25),rx:.397*r,ry:.314,rz:.467,
      hex:0x56743b,sunHex:0x8aa152,sub:0,seed:250+j});
    for(let i=0;i<3;i++){
      const v=z-.207+rand()*.369;
      addBlob(b,{x:u+.098*i-.15,y:entry+.797+rand()*.135,z:v,rx:.079,ry:.086,rz:.088,
        hex:(i+j)%3?0xe89428:0xc64739,sunHex:0xffcf43,sub:0,seed:260+5*i+j});
    }
  }
  barrier(x-1.151*r,x+1.151*r,z-.629,z+.67,entry+1.048);
}

await writeOffice({id,name,title:'Hadong Culture, Arts and Welfare Center',gu:'경남 하동군',
  x,z,ry,top,deck:entry,dem:17.9,groundOffset:[0,0,0],plan,coll,plat,viewColl,viewWalls,
  treeOffset:[0,0],treeRadius:19.49,far,excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),radius:73,...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Bowed window, stair tower, colonnade and river court generated by scripts/gen-hadong-arts-center.mjs. OpenStreetMap contributors (ODbL), way 1218158244. Estimated height, stairs, facade details, lighting and landscaping. See audit/regional-landmarks/hadong-arts-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-32,-3,17.566,'무대'],[1,-13,16.173,'후문'],[24,-11,16.842,'복지동'],[38,-11,13.947,'동측'],
  [-34,14,14.871,'정원'],[-17,11,16.471,'공연장'],[1,17,12.576,'정문'],
  [18,11,14.434,'계단'],[35,11,14.677,'회랑']
]);
