// Cheongju Arts Center, Sajik-dong. The recessed doors open east
// under a bowed screen. Rotate the stone steps with the eaves.
// OpenStreetMap contributors (ODbL), way 445887140. Leave the smaller
// building across the south walk and the car park in the original map.
import {addBox,addBlob,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,outward,parapet,prism,rect,toWorld} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=43386,z=102563,ry=1.5359,name='청주예술의전당';
const center=-6.98,entry=32.12,porch=1.638,court=.492,rise=(porch-court)/7;
const first=39.86,foot=43.08,tread=(foot-first)/7;
const skirt=-6.8,deck=14.629,fly=26.56,top=27.74;
const facade=civicGlass({seed:445887140,base:[24,41,48],rough:.321,metal:.216,occupancy:.294});
const {b,lit,glass,entrance,setPixel,paint}=facade;
const {grade,plane,plat,project}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[];
const plan=project([[-51.58,-19.68],[-34.41,-19.68],[-34.41,-38.67],
  [54.77,-38.67],[54.77,13.77],[36.84,13.77],[36.84,43.81],
  [25.332,43.81],[25.332,74.31],[-26.439,74.31],[-26.439,46.75],
  [-35.39,46.75],[-35.39,12.96],[-51.58,12.96]]);
const {PI,cos,min,max,abs,floor,round}=Math;
const rand=mulberry32(445887140);
const ivory=0xe3dbcf,cream=0xdad2c3,pale=0xd4cabc,white=0xede9df,jade=0x527861;
const chalk=0xf3eee3,smoke=0x9fa3a1,tan=0xc6b8a8,sand=0xccbeb1,ash=0xaba397;
const zinc=0x909a9e,silver=0xc0c5c1,copper=0x987959,slate=0x546068,iron=0x707877;
const deep=0x293032,coal=0x25292a,night=0x1c2128,ruby=0x89494b,bark=0x5d4638;
const bracket=0x5f5a55,dark=0x42484b,creamTile=0xd4d0c4,blue=0x4b5f69;
const lawn=0x809353,shale=0x7a7774,brick=0xb57666,paving=0xc4b7aa;
const box=(...a)=>addBox(b,...a),rod=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(points,c)=>b.pushQuad(0,...points,c);
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const side=(a,d,y,h,u)=>[[u,y,a],[u,y,d],[u,h,d],[u,h,a]];
const tile=(a,d,p,q,y)=>[[a,y,q],[d,y,q],[d,y,p],[a,y,p]];
function barrier(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low==null?{}:{low})});
}
function block(a,d,p,q,y,h,c,r=c){
  prism(b,rect(a,d,p,q),y,h,c,{roofHex:r,bottom:y>0});
  barrier(rect(a,d,p,q),h,y===skirt?undefined:y);
}
function column(u,v,y,h,r,c,segments=12){
  const P=ellipse(u,v,r,r,segments);
  prism(b,P,y,h,c);
  barrier(P,h,y===skirt?undefined:y);
}

// Three sets of doors and seven treads share a continuous landing.
// Flanking paths descend more gently, beyond the stair rails.
const L=center-16.42,R=center+16.87,A=center-12.24,B=center+12.24;
const landing=53.28,low=6.972,edge=57.54,toe=-4.126;
const approach=v=>porch-(v-first)*(porch-court)/(landing-first);
grade(L,R,entry-.411,first,porch,creamTile);
// The landing extends beyond the end walls. Carry its stone edge
// down at both corners, where the rails stop short of the facade.
for(const [u,d] of [[L,L+1.22],[R-1.378,R]]){
  const base=rect(u,d,entry-.411,entry-.271);
  prism(b,base,skirt,porch,ash,{top:false});
  barrier(base,porch);
}
grade(A,B,foot,landing,court,paving);
grade(L,R,landing,edge,court,pale);
grade(L,R,edge,73.31,[court,court,toe,toe],paving);
for(let i=0;i<7;i++){
  const a=first+i*tread,d=first+(i+1)*tread,y=porch-rise*(i+1);
  grade(A,B,a,d,y,i%2?cream:creamTile);
  quad(front(A,B,y-.035,y+rise,a),ash);
  for(const u of [center-3.12,center+3.12]){
    quad(front(u-.18,u+.18,y+.04,y+.124,a+.009),iron);
    lit(front(u-.147,u+.147,y+.062,y+.102,a+.021),'warm');
  }
  quad(tile(A,B,a+.021,a+.064,y+.013),white);
  for(let j=0;j<9;j++){
    const x=A+.512+(j*2.769+(i%2?.92:.43));
    quad(tile(x,x+.019,a+.028,d-.018,y+.014),ash);
  }
}
function ramp(a,d){
  grade(a,d,first,landing,[porch,porch,court,court],pale);
  for(let i=0;i<14;i++){
    const p=first+(landing-first)*(i+.42)/14,q=p+.036;
    quad([[a,approach(q)+.018,q],[d,approach(q)+.018,q],
      [d,approach(p)+.018,p],[a,approach(p)+.018,p]],ash);
  }
}
ramp(L,A);
ramp(B,R);
function rail(u,p,q,y,h){
  const N=Math.ceil((q-p)/1.56);
  for(let k=0;k<=N;k++){
    const t=k/N,w=p+(q-p)*t,f=y+(h-y)*t;
    rod([u,f-.14,w],[u,f+.934,w],.064,iron);
  }
  for(const d of [.49,.93])rod([u,y+d,p],[u,h+d,q],.052,silver);
  barrier(rect(u-.06,u+.06,p,q),y+.993,h-.13);
}
for(const [u,s] of [[L,-1],[R,1]]){
  const a=u-.176,d=u+.176;
  block(a,d,entry-.338,first,skirt,porch+.207,ash,tan);
  const curb=rect(a,d,first,landing);
  prism(b,curb,skirt,(_,v)=>approach(v)+.174,ash);
  quad([[a,court+.174,landing],[d,court+.174,landing],[d,porch+.174,first],[a,porch+.174,first]],ivory);
  barrier(curb,porch+.174);
  rail(u,entry,first,porch+.147,porch+.147);
  rail(u,first,landing,porch+.147,court+.147);
  const x=center+s*12.24;
  for(let k=0;k<7;k++){
    const v=first+tread*k,q=v+tread,y=porch-rise*(k+1);
    const panel=[[x,y-.03,v],[x,y-.03,q],[x,approach(q),q],[x,approach(v),v]];
    quad(s===1?panel:panel.reverse(),tan);
  }
  const cheek=[[x,court,foot],[x,court,landing],[x,approach(foot),foot]];
  b.pushTri(0,...(s===1?cheek:cheek.reverse()),tan);
  rail(x,first,landing,porch,court);
  rail(center+s*9.059,first,foot,porch,court);
}
// Continue below the kerb on either side of the main axis. The south
// corner is a short retaining face beside the neighbouring building.
const verge=-26.216,bank=-2.874;
grade(verge,L,43.46,landing,[bank,bank,court,bank],lawn);
grade(verge,L,landing,edge,[bank,court,court,bank],lawn);
grade(verge,L,edge,73.31,[bank,court,toe,toe],lawn);
grade(R,25.131,39.47,landing,[-3.82,-3.82,-3.82,court],lawn);
grade(R,25.131,landing,edge,[court,-3.82,-3.82,court],lawn);
grade(R,25.131,edge,73.31,[court,-3.82,toe,toe],lawn);
for(const s of [-1,1]){
  const a=center+s*4.13;
  quad(tile(a-.117,a+.117,foot,edge,court+.035),tan);
}
quad(tile(center-3.33,center+3.33,foot,edge,court+.014),iron);
for(let i=0;i<32;i++){
  const v=foot+i*(edge-foot)/32;
  quad(tile(center-3.331,center+3.331,v,v+.024,court+.024),slate);
  quad(tile(center-.18,center+.18,v+.009,v+.428,court+.047),0xe4bc56);
  if(i%4===2)for(const u of [center-3.12,center+3.12])
    lit(tile(u-.065,u+.065,v+.127,v+.257,court+.033),'warm');
}

// Round stone pots leave lateral gaps between the stairs and the
// strip of red pavers. Taper the foot under a thick projecting rim.
const greens=[0x758b47,0x537141,0x8c9948,0x4b6842,0x95a757];
let seed=445887140;
function planter(x,z,r){
  const bowl=outward(ellipse(x,z,r,r,10));
  const ring=(k,y)=>bowl.map(([u,v])=>[x+(u-x)*k,court+y*r,z+(v-z)*k]);
  const base=ring(.568,-.021),bulge=ring(.94,.674),rim=ring(1,.88),lip=ring(.851,.825);
  for(let i=0;i<bowl.length;i++){
    const j=(i+1)%bowl.length;
    quad([base[j],base[i],bulge[i],bulge[j]],shale);
    quad([bulge[j],bulge[i],rim[i],rim[j]],i%3===1?ash:tan);
    quad([rim[j],rim[i],lip[i],lip[j]],chalk);
  }
  flat(b,ellipse(x,z,.861*r,.861*r,10),court+.826*r,bark);
  barrier(bowl,court+r*2.04);
  addBlob(b,{x,y:court+r*1.388,z,rx:r*1.082,ry:r*(.833+.118*rand()),rz:r*1.036,
    sub:0,midHex:greens[seed%5],seed:seed++,jit:.101,skyBias:.287});
}
for(const s of [-1,1]){
  for(let i=0;i<6;i++)planter(center+s*4.012,43.818+i*1.778,.362);
  for(let i=0;i<3;i++)planter(center+s*11.677,43.818+i*1.778,.409);
}
for(let j=0;j<4;j++){
  const p=55.73+j*.328;
  for(let i=0;i<25;i++){
    const x=center-11.7+i*.923+j%2*.456;
    quad(tile(x,x+.888,p,p+.311,court+.057),(i*13+j*7)%5===2?ruby:brick);
  }
}

// Beyond the three pairs of outer columns the glazed wall turns
// into the side passages. The curtain wall behind the vestibules is
// one surface and its mullions stop at the top of each transom.
const span=15.64,leaf=.839,faces=[center-7.32,center,center+7.32];
const rear=-15.26;
block(center-span,center+span,rear,entry-.21,skirt,deck,dark,smoke);
const canopy=rect(center-16.4,center+16.4,entry-.7,36.98);
prism(b,canopy,low,low+.583,zinc,{bottom:true});
barrier(canopy,low+.583,low);
viewWalls.push([center-16.45,center+16.45,entry-.54,37.063,low-.172,low+.62]);
for(let i=0;i<4;i++){
  const u=center+(i-1.5)*7.32;
  column(u,35.814,skirt,low,.566,ivory,16);
  for(const offset of [.134,1.182,2.373,3.56,4.738])
    prism(b,ellipse(u,35.814,.577,.577,16),porch+offset,porch+offset+.031,ash,{top:false});
  prism(b,ellipse(u,35.814,.612,.612,16),porch-.04,porch+.139,tan);
  prism(b,ellipse(u,35.814,.671,.671,16),low-.23,low,zinc);
}
for(const s of [-1,1]){
  const u=center+s*15.52;
  column(u,35.274,skirt,15.756,.602,ivory,12);
  for(const y of [2.039,5.628,9.27,12.909,14.74]){
    prism(b,ellipse(u,35.274,.626,.626,12),y,y+.071,y>14?dark:silver,{top:false});
  }
  const a=center+s*14.35;
  block(a-1.469,a+1.469,30.51,33.914,skirt,5.111,cream);
  for(let i=-1;i<=1;i++){
    const x=a+i*.771;
    box(x-.173,x+.173,2.725,4.168,33.916,33.989,iron);
    lit(front(x-.125,x+.125,2.788,4.107,34.001),'shade');
  }
}
glass(front(center-span+.21,center+span-.21,porch+.02,low,entry-.124),24,2,6,1);
// The upper panes project beyond the lobby block. Catch the camera
// above the three door frames as it rises towards the ceiling.
viewWalls.push([center-span,center+span,entry-.22,entry+.038,porch,low+.116]);
for(let i=0;i<=24;i++){
  const u=center+(i-12)*1.22;
  const lead=faces.some(x=>abs(u-x)<1.92);
  box(u-.038,u+.038,lead?porch+3.278:porch,low,entry-.157,entry-.048,coal);
}
box(center-15.14,center+15.14,porch+3.43,porch+3.553,entry-.142,entry-.015,deep);
for(const [index,u] of faces.entries()){
  const pane=entrance({left:4+index*128,top:35,leaves:4,slot:index,glow:index===1?1.093:.882});
  const a=u-2*leaf,d=u+2*leaf;
  for(let k=0;k<4;k++){
    const x=a+k*leaf,m=k%2?x+.121:x+leaf-.121;
    pane(front(x,x+leaf,porch+.029,porch+2.899,entry+.065),k);
    box(x-.031,x+.031,porch+.014,porch+2.833,entry+.061,entry+.122,iron);
    box(x,x+leaf,porch+.053,porch+.121,entry+.047,entry+.153,silver);
    box(x,x+leaf,porch+1.037,porch+1.103,entry+.045,entry+.145,silver);
    box(m-.021,m+.021,porch+.739,porch+1.403,entry+.126,entry+.194,copper);
    for(const h of [.77,1.375])box(m-.021,m+.021,porch+h,porch+h+.035,entry+.051,entry+.152,copper);
    for(let j=0;j<5;j++){
      const x0=x+.069+j*.157;
      quad(front(x0,x0+.063,porch+1.38,porch+1.417,entry+.076),cream);
    }
  }
  for(const x of [a-.098,d+.098]){
    block(x-.117,x+.117,entry-.209,entry+.296,skirt,porch+3.16,zinc);
    box(x-.045,x+.045,porch+.026,porch+2.833,entry+.272,entry+.314,silver);
  }
  barrier(rect(a,d,entry-.218,entry+.187),porch+2.846);
  block(a-.261,d+.261,entry-.224,entry+.554,porch+2.814,porch+3.337,zinc);
  box(a-.239,d+.239,porch+3.108,porch+3.266,entry+.47,entry+.568,iron);
  box(u-.155,u+.155,porch+2.703,porch+2.82,entry+.148,entry+.429,coal);
  lit(front(u-.263,u+.263,porch+3.139,porch+3.228,entry+.582),'warm');
  lit(slabLight(a+.116,d-.116,entry+.197,entry+.41,porch+2.793),'warm');
  viewWalls.push([a-.243,d+.243,entry,entry+.232,porch,porch+2.851],
    [a-.281,d+.281,entry-.114,entry+.707,porch+2.591,porch+3.405]);
  for(let k=0;k<7;k++){
    const v=entry+.361+k*.167;
    quad(tile(a-.227,d+.227,v,v+.106,porch+.022),dark);
  }
}
function slabLight(a,d,p,q,y){return tile(a,d,p,q,y).reverse()}
for(let i=0;i<8;i++){
  const u=center+(i-3.5)*3.661;
  lit(slabLight(u-.797,u+.797,34.46,34.737,low-.021),'warm');
}


// A new stepped lattice for the grey screen. A pair of square spirals
// is turned at each joint, with daylight caught on the left of the
// metal and a warm wall visible through the open parts at night.
const spacing=34,turns=[[2,2],[28,2],[28,24],[10,24],[10,11],[20,11],[20,17],[16,17]];
function trace(x,y){
  let t=min(x,34-x,y,34-y);
  for(let i=1;i<turns.length;i++){
    const [a,p]=turns[i-1],[d,q]=turns[i];
    const dx=max(0,min(a,d)-x,x-max(a,d)),dy=max(0,min(p,q)-y,y-max(p,q));
    t=min(t,max(dx,dy));
  }
  return t<=1.293;
}
for(let i=0;i<12*spacing;i++)for(let j=0;j<5*spacing;j++){
  const x=i%spacing+.5,y=j%spacing+.5,I=floor(i/spacing),J=floor(j/spacing);
  const [u,v]=(I+J)%2?[y,spacing-x]:[x,y];
  const edge=trace(u,v),shade=trace(u-1,v-1),w=cos(.52*I+.25*J);
  const r=round(9*w+6*rand())+(edge?shade?133:179:shade?35:58);
  const lamp=edge?14:shade?33:61+round((1+w)*31);
  setPixel(8+i,78+j,[r-3,r+1,r+5],[lamp,lamp*.79,lamp*.49]);
}
const facadeWidth=13.28,panels=36;
const curve=(t,offset=0)=>37.184+1.233*(1-t*t)+offset;
const point=(t,y,off=0)=>[center+t*facadeWidth,y,curve(t,off)];
function band(a,d,y,h,off=0){
  return [point(a,y,off),point(d,y,off),point(d,h,off),point(a,h,off)];
}
const sill=8.468,lintel=12.207,coping=13.338;
const screen=[];
for(let i=0;i<panels;i++){
  const a=2*i/panels-1,d=2*(i+1)/panels-1;
  const left=8+(i%12)*spacing;
  paint(band(a,d,sill,lintel),left,left+spacing-1,78,247);
  for(const [y,h,off,c] of [[low,low+.103,.114,slate],[low+.103,sill,.05,zinc],
    [sill-.098,sill+.029,.128,smoke],[lintel-.044,lintel+.083,.134,silver],
    [lintel+.078,coping,.061,zinc],[coping,coping+.127,.116,iron]]){
    quad(band(a,d,y,h,off),c);
  }
  const v=point(a,low+.13,.077);
  if(i%2===0){
    rod(v,point(a,sill-.069,.077),.021,slate);
    rod(point(a,lintel+.091,.088),point(a,coping,.088),.024,slate);
  }
  if(i%3===0){
    rod(point(a,sill,.051),point(a,lintel,.051),.054,iron);
    rod(point(a,sill,.076),point(a,lintel,.076),.028,silver);
  }
  screen.push([v[0],v[2]]);
  const soffit=low+.047;
  const U=point(a,soffit,.114),V=point(d,soffit,.114);
  quad([[U[0],soffit,36.85],[V[0],soffit,36.85],V,U],i%2?smoke:zinc);
  quad([point(a,coping,.068),point(d,coping,.068),[V[0],coping,36.74],[U[0],coping,36.74]],iron);
}
screen.push([center+facadeWidth,curve(1,.077)],[center+facadeWidth,36.69],[center-facadeWidth,36.69]);
barrier(screen,coping,low);
block(center-15.374,center+15.374,entry-.364,36.876,low+.488,deck,slate);
for(const s of [-1,1]){
  const u=center+s*facadeWidth;
  box(u-.086,u+.086,low,coping,36.716,37.318,zinc);
  const a=s===1?u+.1:u-1.943;
  glass(front(a,a+1.843,low+.63,coping,36.922),2,2,7,5);
  for(const k of [.048,.928,1.81])box(a+k-.059,a+k+.059,low+.613,coping,36.841,37.041,bracket);
}


// Four continuous eaves turn up at the hips. Each side interpolates
// between the same corner points, including the height of the soffit.
// The upper deck is flat above the auditorium.
const mid=9.12,wide=24.934,long=31.56,innerW=13.93,innerL=18.671;
const eave=16.932,roofTop=21.374;
function roof(k,t,f,h=0){
  const w=wide+(innerW-wide)*f,l=long+(innerL-long)*f;
  const y=eave+(roofTop-eave)*(.481*f+.519*f*f)+1.313*t**4*(1-f)**2+h;
  const x=[w*t,w,-w*t,-w][k],z=[l,-l*t,-l,l*t][k];
  return [center+x,y,mid+z];
}
// Glazed grey roof tiles. Larger rolls catch the light at each joint,
// and the shadow between two courses runs across the dimmer flutes.
for(let j=0;j<131;j++)for(let i=0;i<504;i++){
  const x=i%14,t=x/14,u=j%13;
  const roll=26*cos(t*2*PI)+6*cos(4*PI*t);
  const joint=u===12?-18:u===0?7:0;
  const shine=roll+joint+floor(rand()*6-3)+.04*j;
  setPixel(i+4,j+258,[68+shine,84+shine,96+shine],[4,6,9]);
}
for(let k=0;k<4;k++){
  const n=k%2?28:24;
  for(let i=0;i<n;i++){
    const a=2*i/n-1,d=2*(i+1)/n-1;
    const x=4+84*(i%6);
    for(let j=0;j<4;j++){
      const p=j/4,q=p+.25;
      paint([roof(k,a,p),roof(k,d,p),roof(k,d,q),roof(k,a,q)],
        x,x+83,258+32*(3-j),289+32*(3-j));
      if(i===0)rod(roof(k,a,p,.074),roof(k,a,q,.074),.156,blue);
    }
    for(const [y,h,c] of [[-.862,-.626,tan],[-.626,-.41,ivory],
      [-.41,-.139,cream],[-.139,0,iron]]){
      quad([roof(k,a,0,y),roof(k,d,0,y),roof(k,d,0,h),roof(k,a,0,h)],c);
    }
    quad([roof(k,d,0,-.862),roof(k,a,0,-.862),roof(k,a,.651,-2.646),roof(k,d,.651,-2.646)],cream);
    // The visible ends are square cut. The beam continues back over
    // the wall into the layered brackets, never through the tile face.
    rod(roof(k,a,.143,-1.264),roof(k,a,.662,-3.087),.208,ash);
    rod(roof(k,a,.117,-1.327),roof(k,a,.442,-2.404),.138,white);
    if(i%2===0){
      rod(roof(k,a,.282,-1.854),roof(k,d+2/n,.282,-1.854),.189,cream);
      rod(roof(k,a,.401,-2.326),roof(k,d+2/n,.401,-2.326),.21,tan);
    }
    for(let j=0;j<3;j++){
      const t=a+(d-a)*(j+.494)/3;
      const v=roof(k,t,0,-.111),p=roof(k,t,.035,-.107);
      rod(v,p,.112,blue);
    }
  }
  const high=[roof(k,-1,1),roof(k,1,1)],lip=[roof(k,1,0),roof(k,-1,0)];
  const outline=[...high,...lip].map(([a,,b])=>[a,b]);
  viewColl.push(coll.length);
  coll.push({pts:outline,h:roofTop,low:15.477,
    fall:[roofTop-eave,k%2?wide-innerW:long-innerL]});
  rod(high[0],high[1],.184,slate);
}
const cap=rect(center-innerW,center+innerW,mid-innerL,mid+innerL);
prism(b,cap,deck,roofTop,bracket,{roofHex:smoke});
barrier(cap,roofTop,deck-.13);
plane(cap,roofTop);
// Rectangular solar strips visible behind the high roof crest.
for(let i=0;i<9;i++)for(let j=0;j<11;j++){
  const x=center-12.769+i*2.86,v=mid-16.938+j*3.157;
  quad(tile(x,x+2.786,v,v+2.991,roofTop+.048),(i+j)%3?0x334851:0x3a5055);
  quad(tile(x,x+2.786,v+1.47,v+1.512,roofTop+.06),iron);
}


// Four projecting lintels frame the front. Narrow bands of shadow
// separate the supports from the sign and the outer line of rafters.
block(center-16.39,center+16.39,-14.86,36.71,deck-.061,16.481,dark,iron);
for(let i=0;i<4;i++){
  const h=coping+.174+i*.559,v=37.045+i*.495,w=16.846+i*.965;
  box(center-w,center+w,h,h+.218,v-.711,v,bracket);
  for(const s of [-1,1]){
    const u=center+s*w;
    box(u-.227,u+.227,h,h+.218,-14.94,v-.164,bracket);
  }
}
for(let i=0;i<=10;i++){
  const u=center+(i-5)*3.101;
  for(let j=0;j<3;j++){
    const y=13.426+j*.716,v=37.459+j*.534;
    box(u-.16,u+.16,y,y+.268,36.364,v,bracket);
    quad(front(u-.137,u+.137,y+.034,y+.24,v+.015),ash);
  }
  rod([u,13.448,36.918],[u,15.643,38.457],.166,iron);
}
// Attach the name panel above the pattern, below the upturned roof.
block(center-3.176,center+3.176,38.403,38.617,13.64,15.108,bark);
box(center-3.077,center+3.077,13.767,14.999,38.613,38.656,night);
for(const y of [13.691,15.029]){
  box(center-3.127,center+3.127,y,y+.048,38.619,38.687,copper);
}
facade.channelLetters('예술의전당',{x:center,y:13.989,z:38.666,h:.821,weight:.117,depth:.071,track:.343,hex:ivory},'warm');

// Steel-framed returns beneath the overhanging roof. The corner
// light wells stand in front of the dark window bands.
for(const s of [-1,1]){
  const u=center+s*(span+.057);
  for(let j=0;j<2;j++){
    const p=j===1?8.53:-14.94,q=j===1?31.812:8.53;
    glass(side(s<0?p:q,s<0?q:p,1.447,13.554,u),16,3,j*16,3);
    for(let k=0;k<4;k++){
      const y=1.238+k*4.083;
      box(u-.171,u+.171,y,y+.339,p,q,zinc);
    }
    for(let k=0;k<8;k++){
      const v=p+(q-p)*k/8;
      box(u-.133,u+.133,1.327,13.853,v-.054,v+.054,iron);
    }
  }
  const a=u+s*.554;
  block(a-.524,a+.524,23.46,30.61,skirt,14.416,ivory);
  const x=a+s*.568;
  glass(side(s<0?24.19:29.835,s<0?29.835:24.19,4.713,13.964,x),4,3,24,3);
  for(let k=0;k<6;k++){
    const y=4.71+k*1.819;
    box(x-.088,x+.088,y,y+.075,24.127,29.897,iron);
  }
  for(let k=0;k<5;k++){
    const v=24.2+k*1.405;
    box(x-.096,x+.096,4.668,13.979,v-.051,v+.051,iron);
  }
}

// The stage house rises behind the blue hip. The back and the roof
// of each return are visible from the two adjacent roads.
const stage=rect(-24.276,11.723,-31.526,-12.934);
block(-24.276,11.723,-31.526,-12.934,skirt,fly,cream,0xcac2b3);
parapet(b,stage,fly,.541,pale,{t:.307,copeHex:silver});
barrier(stage,fly+.541,fly-.05);
for(let i=0;i<5;i++){
  const x=-22.347+6.477*i;
  block(x,x+5.554,-25.686,-20.73,fly-.033,top-.162,zinc,iron);
  for(let j=0;j<7;j++){
    const u=x+.12+j*.754;
    box(u,u+.181,top-.233,top,-25.609,-20.821,silver);
  }
}
for(const s of [-1,1]){
  const u=s<0?-24.35:11.799;
  for(let j=0;j<6;j++){
    const v=-31.49+3.046*j;
    box(u-.091,u+.091,10.03,26.43,v,v+.089,tan);
  }
  for(let i=0;i<5;i++){
    const y=10.53+3.026*i;
    box(u-.071,u+.071,y,y+.097,-31.49,-13.298,tan);
  }
}
for(let i=0;i<12;i++){
  const x=-24.164+i*2.989;
  box(x,x+.126,skirt,26.42,-31.67,-31.49,tan);
}
for(const y of [5.187,9.482,17.839,20.926,24.91]){
  box(-24.238,11.716,y,y+.137,-31.681,-31.467,tan);
}
const dock=-6.23;
for(const z of [-31.766,-31.821]){
  quad(front(dock+3.76,dock-3.76,.172,7.851,z),slate);
}
for(let j=0;j<18;j++){
  const y=1.071+j*.368;
  quad(front(dock+3.655,dock-3.655,y,y+.294,-31.833),iron);
}
block(dock-4.48,dock+4.48,-35.311,-31.46,7.831,8.214,zinc);


// Exhibition rooms flank the stage. Keep the south annex beyond
// the passage in the normal building stream, including its doors.
function gallery(a,d,p,q,h){
  block(a,d,p,q,skirt,h,ivory,jade);
  const P=rect(a-.061,d+.061,p-.067,q+.067);
  parapet(b,P,h,.364,tan,{t:.216,copeHex:creamTile});
  barrier(P,h+.364,h-.023);
  const n=max(4,round((d-a)/2.96)),span=(d-a)/n;
  for(let i=0;i<n;i++){
    const x=a+i*span;
    for(const s of [-1,1]){
      const u=x+span*.23,v=x+span*.787,z=(s>0?q:p)+s*.067;
      const y=h-3.271;
      quad(front(s>0?u-.11:v+.11,s>0?v+.11:u-.11,y-.122,y+2.141,z),zinc);
      glass(front(s>0?u:v,s>0?v:u,y,y+1.983,z+s*.018),1,1,i%16,s>0?1:4);
      for(const k of [y-.207,y+2.148])
        box(u-.131,v+.131,k,k+.094,z-.143,z+.143,creamTile);
    }
  }
  for(const u of [a-.111,d+.111]){
    const s=u<a?-1:1;
    for(let j=0;j<7;j++){
      const v=p+(j+.16)*(q-p)/7,w=v+.098*(q-p);
      glass(side(s>0?w:v,s>0?v:w,h-3.402,h-1.371,u),1,1,j,3);
    }
    box(u-.079,u+.079,h-.737,h-.526,p,q,sand);
    box(u-.086,u+.086,h-4.08,h-3.771,p,q,ash);
  }
}
gallery(-47.922,-19.85,-16.432,9.61,8.32);
gallery(10.421,42.611,-28.321,10.202,9.371);
gallery(22.276,51.642,-31.36,-2.434,10.643);
gallery(-31.913,-19.94,-28.424,-16.254,10.272);
for(let j=0;j<4;j++){
  const v=-14.017+j*5.894;
  block(-44.867,-25.33,v-1.46,v+1.46,8.296,8.774,ash,slate);
  for(let k=0;k<9;k++){
    const x=-44.71+k*2.159;
    quad(tile(x,x+2.026,v-1.358,v+1.358,8.795),k%2?0x739497:0x789999);
  }
}
for(const u of [28.51,38.86]){
  block(u,u+6.63,-25.15,-17.67,10.603,11.671,cream,slate);
  for(let j=0;j<10;j++){
    const v=-24.959+j*.718;
    quad(tile(u+.146,u+6.479,v,v+.242,11.693),smoke);
  }
}

const far=[
  farBox(center,8.341,31.28,47.58,skirt,16.473-skirt,'#5c6873',ry),
  farBox(center,35.3,31.46,6.04,low,6.576,'#879196',ry),
  farBox(center,mid,2*wide,2*long,15.44,eave-15.44,'#babad0',ry),
  farBox(center,mid,41.524,53.512,eave,2.03,'#536671',ry),
  farBox(center,mid,32.711,42.065,eave+2,roofTop-eave-2,'#445b63',ry),
  farBox(-6.276,-22.23,35.99,18.597,skirt,fly+.54-skirt,'#d4cabc',ry),
  farBox(-6.33,-23.42,31.123,4.96,fly+.5,top-fly-.5,'#878884',ry),
  farBox(-33.88,-3.41,28.072,26.042,skirt,8.68-skirt,'#ddd9d1',ry),
  farBox(-26.017,-22.34,11.973,12.17,skirt,10.637-skirt,'#d2c9b9',ry),
  farBox(26.516,-9.06,32.19,38.523,skirt,9.735-skirt,'#dedbd3',ry),
  farBox(36.959,-16.897,29.366,28.926,skirt,11.007-skirt,'#dad2c3',ry),
];
await writeOffice({id:'cheongju-arts-center',name,title:'Cheongju Arts Center',gu:'충북 청주시',
  x,z,ry,dem:61.21,top,deck,groundOffset:[...toWorld(center,entry,ry),0],plan,
  coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),radius:84,
  treeRadius:22.28,treeOffset:toWorld(center,43.46,ry),excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  ...facade,shareVertices:true,packColors:true,glassShadow:true,
  notes:'Original hall, screens and lighting by scripts/gen-cheongju-arts-center.mjs. OpenStreetMap contributors (ODbL), way 445887140. Roof profile, facade details and dimensions estimated. See audit/regional-landmarks/cheongju-arts-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-14.11,7.41,24.76,'대공연장'],[-9.31,-16.64,23.64,'무대'],
  [-32.77,-7.49,20.174,'남관'],[-26.91,25.63,13.849,'남쪽 보도'],
  [9.535,19.13,18.45,'현관 옆길'],[12.23,-13.46,22.71,'소공연장'],
  [35.74,-9.36,21.84,'북관'],[38.14,-23.47,17.97,'전시실 뒤'],
  [-7.08,60.95,15.7,'진입로'],[-18.53,38.17,10.74,'계단 남측'],
]);
