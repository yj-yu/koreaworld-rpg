// Bupyeong Arts Center in Sipjeong-dong. The broad front faces
// the park. A sunken passage separates the theatres from the ramp.
// OpenStreetMap contributors (ODbL), way 665767084. The steps, rake,
// bay dimensions and open deck are estimates from published views.
import {addBox,addBlob,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,outward,parapet,prism,rect,rib,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const name='부평아트센터',x=-24092,z=9343,ry=-2.3562;
const center=-.46,entry=39.245,k=.15;
const base=-4.162,low=1.324,rise=.164,high=low+rise*9,terrace=9.524;
const level=13.527,deck=20.417,top=27.862;
const facade=civicGlass({seed:665767084,base:[51,75,74],rough:.304,metal:.284,occupancy:.435});
const {b,lit,glass,entrance,paint,setPixel}=facade;
const {grade,plane,plat,project}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[];
const {PI,sin,cos,abs,hypot,floor,round,min,max}=Math;
const rand=mulberry32(665767084);
const chalk=0xf2ead8,ivory=0xe7e0d1,pale=0xd4d1cb,grey=0xb2b1ac,tan=0xc4b6a2;
const pearl=0xc2c4bf,flint=0x8a8580,steel=0x505858,ash=0x9a948d;
const coal=0x323537,ink=0x23292d,zinc=0x98a6a7,silver=0xc3c9c7,copper=0xa67a58;
const brown=0x4e342c,umber=0x412d2a,wine=0x412728,cedar=0x845848;
const timber=0xa27a53,bark=0x725039,honey=0xd6b778,ochre=0xe6ba4d;
const box=(...a)=>addBox(b,...a),rod=(p,q,w,c)=>addStrut(b,p,q,w,c);
const quad=(q,c)=>b.pushQuad(0,...q,c);
const tile=(a,d,p,q,y)=>[[a,y,q],[d,y,q],[d,y,p],[a,y,p]];
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const side=(p,q,y,h,x)=>[[x,y,q],[x,y,p],[x,h,p],[x,h,q]];
const plan=project([[-34.48,-32.314],[16.37,-35.259],[59.64,-39.128],[60.19,10.38],
  // Follow the bend where two parking rows end beside the foyer.
  [60.29,54.17],[53.67,72.855],[-21.213,71.01],[-29.51,56.25],[-30.456,50.289],[-33.857,44.37]]);
function stop(P,h,y){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(y==null?{}:{low:y})});
}
function block(P,y,h,c,r=c){
  prism(b,P,y,h,c,{bottom:y>0,roofHex:r});
  stop(P,h,y===base?undefined:y);
}
function plinth(a,d,p,q,y,h,c,r=c){block(rect(a,d,p,q),y,h,c,r)}
const posts=new Set();
function rail(u,p,q,y,h,w=.061){
  const n=max(2,round((q-p)/1.39));
  for(let i=0;i<=n;i++){
    const t=i/n,v=p+t*(q-p),Y=y+(h-y)*t;
    const key=[u,Y,v].map(a=>round(a*1000)).join('/');
    if(posts.has(key))continue;
    posts.add(key);
    rod([u,Y-.079,v],[u,Y+1.02,v],w,steel);
  }
  for(const t of [.314,.831,1.02])
    rod([u,y+t,p],[u,h+t,q],w*1.07,t<1?silver:brown);
  stop(rect(u-.062,u+.062,p,q),max(y,h)+1.071,min(y,h)-.048);
}

// Both sides of the passage have a door at the lower level.
// Nine granite treads share a head and foot with a longer ramp.
const left=20.184,right=34.68,axis=30.845;
const start=35.93,finish=39.8,heel=23.7,rear=-19.73,back=-33.063;
const frontLine=49.151,apron=69.912,edge=-20.989,R=52.412;
const under=v=>low+(v-heel)*(high-low)/(finish-heel);
grade(edge,left,34.18,frontLine,high,pale);
grade(left,right,finish,frontLine,high,pale);
grade(right,R,43.335,frontLine,high,pale);
grade(edge,R,frontLine,apron,[high,high,-1.78,-1.78],pale);
grade(left,axis,rear,start,low,pearl);
grade(axis,right,rear,heel,low,pearl);
grade(left,right,back,rear,[-2.314,-2.314,low,low],grey);
grade(axis,right,heel,finish,[low,low,high,high],pearl);
for(let i=0;i<9;i++){
  const p=start+(finish-start)*i/9,q=start+(finish-start)*(i+1)/9,h=low+i*rise;
  grade(left,axis,p,q,h,i%2?ivory:pale);
  quad(front(axis,left,h-.025,h+rise,q),flint);
  quad(tile(left,axis,q-.083,q-.034,h+.012),grey);
  const s=[[axis,h,p],[axis,h,q],[axis,under(q),q],[axis,under(p),p]];
  quad(s.reverse(),tan);
  for(let j=0;j<6;j++){
    const u=left+.434+j*1.571+.482*(i%2);
    quad(tile(u,u+.029,p+.017,q-.024,h+.016),ash);
  }
}
b.pushTri(0,[axis,low,heel],[axis,under(start),start],[axis,low,start],tan);
rail(axis,heel,finish,low,high);
rail(21.637,start,finish,low,high);
rail(34.426,heel,finish,low,high);
for(let i=0;i<17;i++){
  const p=heel+.493+.886*i,q=p+.051;
  quad([[axis,under(q)+.014,q],[right,under(q)+.014,q],[right,under(p)+.014,p],[axis,under(p)+.014,p]],grey);
}
// Tactile paving continues from the stairs to the two doors.
const stripe=(a,d,p,q)=>quad(tile(a,d,p,q,low+.026),ochre);
stripe(26.946,27.223,-16.414,start);
for(const v of [2.121,13.53]){
  stripe(left,26.946,v,v+.289);
  stripe(27.223,right,v,v+.289);
}
for(let i=0;i<31;i++){
  const v=-17.823+i*1.686,d=v<heel?right:axis;
  quad(tile(left,d,v,v+.042,low+.015),grey);
}
for(const [p,q] of [[40.391,43.235],[43.573,48.871]]){
  const a=p>43?R:right;
  for(let i=0;i<25;i++){
    const v=p+(q-p)*i/25;
    if(i%5===1)quad(tile(edge,a,v,v+.056,high+.026),grey);
  }
}
for(let i=0;i<33;i++){
  const a=edge+(R-edge)*i/33;
  quad(tile(a,a+.046,43.76,48.993,high+.017),ash);
}

// The court meets the park at its front edge. Fade the sides into
// grade before the small existing park building on the west.
const a0=-29.032,e0=58.456;
for(const [A,B,Y] of [[a0,edge,[-1.33,high,high,-1.33]],[R,e0,[high,-1.133,-1.133,high]]])
  grade(A,B,43.335,frontLine,Y,grey);
grade(a0,edge,34.18,43.335,[-1.33,high,high,-1.33],pearl);
grade(a0,edge,24.61,34.18,[-1.33,-1.33,high,-1.33],pearl);
grade(R,e0,32.482,43.335,[-1.133,-1.133,-1.133,high],grey);
function shoulder(x,w,H){
  const m=(H-high)/(w-x),n=(-1.78-high)/(apron-frontLine);
  const A=[x,frontLine],B=[w,frontLine],D=[x,apron];
  plane([A,B,D],high-m*x-n*frontLine,m,n);
  const P=[[x,high,frontLine],[x,-1.78,apron],[w,H,frontLine]];
  b.pushTri(0,...(w>x?P:P.reverse()),pearl);
}
shoulder(edge,a0,-1.33);
shoulder(R,e0,-1.133);
plinth(left-.169,left+.071,34.13,finish,base,high+.119,flint,ivory);
rail(left-.097,34.33,finish,high+.087,high+.087);

// The upper surface is one route around the side auditorium.
// On the inside it is a continuous incline; the stepped lawn outside
// has ten tiers linked by four risers and a flat landing per tier.
const walk=40.421,aisle=49.978,foot=43.335,lip=-11.616,end=-28.841;
const height=v=>high+(foot-v)*(terrace-high)/(foot-lip);
const pitch=(foot-lip)/10,step=(terrace-high)/40;
const slab=rect(right+.29,R,end,foot);
block(slab,base,high-.057,steel);
grade(right,walk,lip,foot,[terrace,terrace,high,high],pale);
grade(right,R,end,lip,terrace,pale);
for(let i=0;i<64;i++){
  const p=lip+(i+.34)*(foot-lip)/64,q=p+.048;
  quad([[right,height(q)+.018,q],[walk,height(q)+.018,q],
    [walk,height(p)+.018,p],[right,height(p)+.018,p]],ash);
}
function rake(x,a,d,y,h,s,c){
  const P=[[x,y,d],[x,y,a],[x,h,a],[x,height(d),d]];
  quad(s?P:P.reverse(),c);
}
rake(right+.286,lip,foot,high-.112,terrace,false,umber);
rail(right+.246,lip,foot,terrace,high);
rail(walk-.147,lip,foot,terrace,high);
for(let j=0;j<10;j++){
  const q=foot-j*pitch,p=q-pitch,H=high+j*step*4;
  const edge=q-1.708,T=H+step*4;
  // Keep the berm and benches separate from the ramp rail and aisle.
  const turf=j%3===0?0x8b9956:j%3===1?0x879154:0x899552;
  grade(walk,aisle,edge,q,H,turf);
  grade(walk,aisle,p,edge,T,turf);
  quad(front(walk,aisle,H-.063,T,edge),bark);
  stop(rect(walk+.055,aisle-.092,p,edge),T,high-.207);
  if(j>0)stop(rect(walk+.055,aisle-.092,edge,q),H,high-.207);
  const lowEdge=height(edge);
  b.pushTri(0,[walk,H,q],[walk,H,edge],[walk,lowEdge,edge],flint);
  b.pushTri(0,[walk,lowEdge,edge],[walk,T,p],[walk,T,edge],flint);
  for(let k=0;k<4;k++){
    const v=edge+.427*k,w=v+.427,y=T-step*(k+1);
    grade(aisle,R,v,w,y,pearl);
    quad(front(aisle,R,y-.018,y+step,v),flint);
    quad(tile(aisle,R,w-.064,w-.023,y+.018),chalk);
    if(k<3)quad(side(v,w,H-.016,y,aisle),bark);
    quad(side(v,w,high-.057,y,R),umber);
  }
  grade(aisle,R,p,edge,T,pale);
  quad(side(p,edge,high-.057,T,R),umber);
  rail(R-.273,edge,q,T,H);
  rail(R-.273,p,edge,T,T);
  for(let i=0;i<4;i++){
    const a=walk+.428+i*2.262,d=a+2.172;
    plinth(a,d,edge-.702,edge-.083,T-.199,T+.228,bark);
    for(let k=0;k<3;k++){
      const v=edge-.69+k*.195;
      box(a-.036,d+.036,T+.216,T+.317,v,v+.178,k%2?timber:cedar);
    }
  }
}

rail(right+.246,-14.927,lip,terrace,terrace);
for(let i=0;i<14;i++){
  const p=end+.354+i*1.176;
  quad(tile(right,R,p,p+.038,terrace+.026),ash);
}

// The dark return of the outdoor stage faces the service road.
// The rear landing has a screen to the right and an open link to
// the main hall on the left. The tunnel continues below this link.
const link=-14.927,screen=-23.136;
plinth(right+.285,R,end,lip,high-.057,terrace-.044,umber);
plinth(16.514,right,-28.723,link,8.637,terrace-.043,ivory,brown);
grade(left,right,-28.723,link,terrace,pearl);
plinth(right,R,-32.245,end,base,terrace,flint);
plinth(left-3.616,left-.047,-32.203,-30.392,base,8.637,tan);
plinth(16.611,right,-32.245,-28.723,8.637,terrace,flint);
plinth(16.142,49.112,-32.326,screen,terrace,13.671,umber,ash);
plinth(49.112,R,-31.881,-24.677,terrace,15.767,pale,tan);
plinth(R-.355,R,-24.677,lip,terrace-.044,terrace+.431,brown);
rail(R-.273,-24.378,lip,terrace+.431,terrace+.431);
for(let i=0;i<9;i++){
  const u=left+.704+1.565*i;
  for(const v of [link-.881,link-5.525]){
    quad(tile(u-.232,u+.232,v-.262,v+.262,8.617).reverse(),ink);
    lit(tile(u-.183,u+.183,v-.205,v+.205,8.593).reverse(),'warm');
  }
}
for(let i=0;i<3;i++){
  const a=left+.557+i*9.976;
  glass(front(a,a+8.26,terrace+.371,13.33,screen+.02),6,1,i*11,5);
  box(a-.047,a+8.331,13.19,13.363,screen,screen+.288,steel);
}
for(let i=0;i<10;i++){
  const x=left+i*(right-left)/9;
  box(x-.048,x+.048,terrace-.063,terrace+1.026,link-.184,link-.074,steel);
}
for(const h of [terrace+.143,terrace+.971])
  box(left,right,h,h+.081,link-.218,link-.066,silver);
stop(rect(left,right,link-.248,link-.06),terrace+1.06,terrace-.114);
for(let i=0;i<14;i++){
  const a=left+.273+i*1.025;
  quad(tile(a,a+.061,screen,link,terrace+.022),ash);
}
for(let i=0;i<16;i++){
  const p=end+.651+i*4.263,H=p<lip?terrace:height(p);
  if(H>high+.09)quad(side(p,p+.071,high-.056,H,R+.019),steel);
  if(p<9)glass(side(p,p+2.766,.436,2.361,R+.027),2,1,i*3,4);
}
for(const u of [39.716]){
  glass(front(u+4.711,u-4.711,4.289,6.965,-32.264),6,1,round(u),8);
  box(u-4.781,u+4.781,6.947,7.139,-32.597,-32.178,steel);
}

// Each door is drawn in its own local frame. The plaza doors follow
// the oblique curtain wall. The lower foyers look across the passage.
const lobby=wallFrame([center,entry],[center-1,entry+k]);
const here=(f,u,d=0)=>{const [x,,z]=f.at(u,0,d);return [x,z]};
const patch=(f,a,d,y,h,n)=>[f.at(d,y,n),f.at(a,y,n),f.at(a,h,n),f.at(d,h,n)];
function solid(f,a,d,p,q,y,h,c){
  const P=[here(f,a,p),here(f,d,p),here(f,d,q),here(f,a,q)];
  block(P,y,h,c);
}
const gate=.844,spans=[-5.528,0,5.528];
function doors(f,u,y,slot){
  const leaf=entrance({left:4+slot%4*126,top:36+floor(slot/4)*37,leaves:4,slot,glow:1.124});
  const a=u-gate*2,d=u+gate*2;
  for(let j=0;j<4;j++){
    const A=a+j*gate,D=A+gate,m=j%2?D-.117:A+.117;
    leaf(patch(f,A,D,y+.014,y+2.632,.037),j);
    rib(b,f,A-.024,A+.024,y+.012,y+2.673,.018,.115,steel);
    rib(b,f,A,D,y+.02,y+.131,.02,.126,zinc);
    rib(b,f,A,D,y+.971,y+1.053,.019,.129,steel);
    rib(b,f,m-.026,m+.026,y+.759,y+1.457,.148,.199,copper);
    for(const h of [.791,1.411])rib(b,f,m-.022,m+.022,y+h,y+h+.035,.021,.177,honey);
    for(let l=0;l<6;l++){
      const x=A+.052+l*.133;
      quad(patch(f,x,x+.079,y+1.344,y+1.389,.057),chalk);
    }
  }
  for(const x of [a-.09,d+.09]){
    solid(f,x-.084,x+.084,-.29,.275,y-.234,y+2.735,steel);
    quad(patch(f,x-.036,x+.036,y+.162,y+2.626,.291),zinc);
  }
  solid(f,a-.205,d+.205,-.28,.335,y+2.616,y+3.024,steel);
  rib(b,f,a-.226,d+.226,y+2.955,y+3.017,-.157,.404,silver);
  lit(patch(f,u-.18,u+.18,y+2.746,y+2.803,.35),'warm');
}
spans.forEach((u,i)=>doors(lobby,u,high,i));
for(const [i,x] of [left,right].entries()){
  const s=i?-1:1;
  for(const [j,v] of [2.121,13.53].entries()){
    const f=wallFrame([x,v],[x,v+s]);
    doors(f,0,low,3+i*2+j);
    viewWalls.push([x-(i?.32:.135),x+(i?.135:.32),v-1.925,v+1.925,low-.207,low+3.111]);
  }
}
// The foyers share a single tall volume. Keep the office windows
// upstairs. This part of the atlas sits below the posters and to the
// right of the upper rooms. Leave a gutter around the glass for mipmaps.
const paneWidth=7,paneHeight=16,atlasX=275,atlasY=274;
for(let j=-3;j<4*paneHeight+3;j++)for(let i=-3;i<32*paneWidth+3;i++){
  const x=max(0,min(32*paneWidth-1,i)),y=max(0,min(4*paneHeight-1,j));
  const u=(x+.5)/paneWidth,v=(y+.5)/(4*paneHeight);
  const frame=x%paneWidth===0,post=abs((u+.11)%4-2)<.137;
  const beam=y===42||y===43,rail=abs(v-.704-.067*sin(u*.32))<.014;
  const sky=48*(1-v)+12*sin(u*.62+v)+8*cos(u*1.14-v*2);
  const glint=(u+v*.47)%5<.56?24:0;
  const tint=sky+glint-(post?23:0)-(frame?24:0);
  const day=[50+tint,79+tint,87+tint];
  const cove=y>=3&&y<6||y===44;
  const level=cove?1.18:v>.89?.45:.84-.12*v+.11*cos(u*1.16)+.046*sin(u*4.33);
  const light=level*(post?.28:frame?.51:beam?.38:rail?.31:1);
  setPixel(atlasX+i,atlasY+j,day,[248,220,172].map(c=>c*light));
}
function foyer(points,n,j,col,row){
  const x=atlasX+paneWidth*col,y=atlasY+(4-row-j)*paneHeight;
  paint(points,x,x+n*paneWidth-1,y,y+j*paneHeight-1);
}
function curtain(f,a,d,y,h,n,j,col,splits,offset=0){
  foyer(patch(f,a,d,y,h,offset-.127),n,j,col,0);
  for(let i=0;i<=n;i++){
    const t=a+i*(d-a)/n;
    const sill=splits.some(c=>abs(c-t)<1.962)?y+3.035:y;
    rib(b,f,t-.039,t+.039,sill,h-.046,offset-.147,offset-.018,steel);
  }
  for(let i=1;i<j;i++){
    const t=y+i*(h-y)/j;
    if(splits.length&&t-y<2.778)continue;
    rib(b,f,a,d,t-.034,t+.034,offset-.145,offset-.034,coal);
  }
}
const frontA=(center-left)*hypot(1,k),frontB=19.846;
curtain(lobby,frontA,frontB,high-.08,level,24,4,4,spans);
solid(lobby,frontA,frontB,-.319,-.192,base,level,ink);
solid(lobby,frontA,frontB,-.181,.038,base,high-.037,ash);
const mainFace=here(lobby,frontA),westFace=here(lobby,frontB);
const toe=mainFace[1],tip=westFace[0];
const wing=wallFrame([left,0],[left,1]);
const cinema=wallFrame([right,0],[right,-1]);
curtain(wing,link,toe,low-.102,level,32,4,0,[2.121,13.53]);
curtain(cinema,-19.354,-link,low-.084,low+3.687,21,1,7,[-2.121,-13.53]);
solid(wing,link,toe,-.326,-.176,base,level-.075,ink);
solid(cinema,-19.621,-link,-.314,-.171,base,low+3.886,coal);
for(const [x,s] of [[left,1],[right,-1]]){
  const f=s>0?wing:cinema;
  const a=s>0?link:-19.623,d=s>0?toe:-link;
  rib(b,f,a,d,low+3.104,low+3.243,-.173,.1,pearl);
  rib(b,f,a-.059,d+.059,base+.019,low-.021,-.353,.033,flint);
  // The tall mullions of the main foyer continue above the door heads.
  viewWalls.push([x-.116,x+.116,link,s===1?toe:19.717,low-.227,s===1?level:low+3.898]);
}

// Finish the sloping return above the small foyer, and leave the
// night-lit strip beneath its coping clear of the handrail.
const join=19.353,glassTop=low+3.66;
for(const [p,q,y] of [[link,lip,glassTop],[lip,join,glassTop],[join,foot,base]]){
  const peak=Math.min(terrace,height(p)),endH=height(q);
  quad([[right,y,p],[right,y,q],[right,endH-.216,q],[right,peak-.216,p]],umber);
  quad([[right,peak-.216,p],[right,endH-.216,q],[right,endH,q],[right,peak,p]],zinc);
  if(p!==lip)quad([[right,y,p],[right+.301,y,p],[right+.301,peak,p],[right,peak,p]],brown);
  for(let i=0;i<9;i++){
    const v=p+(q-p)*(i+.5)/9;
    quad(side(v+.04,v,y,Math.min(terrace,height(v))-.217,right-.013),wine);
  }
  const n=max(1,round((q-p)/3.78));
  for(let i=0;i<n;i++){
    const v=p+i*(q-p)/n,w=p+(i+1)*(q-p)/n;
    stop(rect(right,right+.334,v,w),Math.min(terrace,height(w))-.024);
    // Foot collision ends at the low edge so the ramp stays walkable.
    // A view from the passage can still meet the raised end of this bay.
    if(p===lip)viewWalls.push([right-.013,right+.094,v,w,height(w)-.04,height(v)]);
  }
}
quad(front(right,right+.29,base,high,foot),flint);
quad(side(link,end,base,terrace-.037,right),steel);
stop(rect(right,right+.324,end,link),terrace-.045);
for(let i=0;i<6;i++){
  const p=link+i*5.713,q=p+5.626;
  rib(b,cinema,-q,-p,glassTop-.236,glassTop+.14,-.255,.106,pearl);
  lit(side(q-.113,p+.113,glassTop-.222,glassTop-.164,right-.115),'warm');
}

// The lower foyer looks through to the park. Above the entrances a
// shallow bow of glass carries the long horizontal aluminium shades.
const bend=[];
for(let i=0;i<=12;i++){
  const t=i/12,v=link+(24.635-link)*t;
  bend.push([left+.183+1.627*sin(PI*t),v]);
}
for(let i=0;i<12;i++){
  const p=bend[i],q=bend[i+1],f=wallFrame(p,q);
  foyer(patch(f,0,f.L,5.674,level,0),2,3,2*(11-i),1);
  rib(b,f,-.042,.042,5.571,level-.061,-.132,.063,coal);
  for(let j=0;j<9;j++){
    const y=5.618+j*.919;
    rib(b,f,-.062,f.L+.039,y,y+.095,-.024,.327,j%2?steel:zinc,{ends:false});
  }
}
const bow=[...bend,[left-.376,24.635],[left-.376,link]];
flat(b,bow,5.661,ash,{up:false});
flat(b,bow,level+.027,flint);
stop(bow,level,5.626);
for(const v of [link,24.635])quad(front(left-.149,left+.222,5.657,level,v),steel);
const theatre=[[-29.661,-27.551],[left,-30.827],[left,link+.051],
  [left-.275,link+.051],[left-.275,toe-.314],[tip+.051,westFace[1]-.236]];
block(theatre,base,level-.093,pale,tan);
const endFrame=wallFrame(westFace,theatre[0]);
curtain(endFrame,0,22.73,high-.171,level,14,4,9,[],.093);
rib(b,endFrame,0,22.76,base,high-.043,-.238,.146,steel);
solid(endFrame,0,22.73,-.237,-.063,base,level,coal);
for(let i=0;i<3;i++){
  const a=25.024+i*14.671,d=a+11.63;
  glass(patch(endFrame,a,d,6.316,9.342,.225),7,1,i*9,9);
  rib(b,endFrame,a-.181,d+.182,9.286,9.48,-.277,.527,zinc);
}
for(let i=0;i<17;i++){
  const a=22.812+i*2.734;
  quad(patch(endFrame,a,a+.053,base+.074,level,.176),flint);
}

// A hanging rehearsal wing projects beyond the curtain wall. Two
// registers of punched glazing follow an asymmetric cladding rhythm.
const visorA=-22.563,visorB=21.827;
const face=2.012,tail=-14.731;
const visor=[here(lobby,visorA,tail),here(lobby,visorA,face),
  here(lobby,visorB,face),here(lobby,visorB,tail)];
block(visor,level,deck,umber,pale);
solid(lobby,visorA-.119,visorB+.119,tail-.085,face+.107,level-.317,level,pearl);
solid(lobby,visorA-.117,visorB+.117,tail-.082,face+.111,deck-.188,deck+.049,pale);
for(let i=0;i<4;i++){
  const f=wallFrame(visor[i],visor[(i+1)%4]),n=[11,30,11,30][i];
  const pick=[0,1,4,6,7,10,13,16,17,21,22,23,25,26,29];
  for(let j=0;j<n;j++){
    const a=f.L*j/n,d=f.L*(j+1)/n;
    const m=a+.5*(d-a),style=pick.includes((j+5*i)%30);
    const c=[brown,0x3c2c27,wine,0x57362f,0x462e28][floor(rand()*5)];
    quad(patch(f,a+.019,d-.019,level+.043,deck-.247,.038),c);
    if(style){
      const pair=j%3===1;
      for(let r=0;r<2;r++){
        const start=level+.123+3.304*r;
        const v=pair&&r===1;
        const A=v?m+.037:a+.113,D=d-.108;
        const bottom=start+(!v&&j%4===0?.89:.174);
        quad(patch(f,A-.064,D+.061,bottom-.061,start+3.198,.059),zinc);
        glass(patch(f,A,D,bottom,start+3.117,.081),1,1,j+i,15+r);
        if((j+r)%4===3){
          for(let k=0;k<4;k++){
            const y=bottom+.266+k*.118;
            quad(patch(f,A-.025,D+.025,y,y+.064,.096),ink);
          }
        }
      }
    }else if(j%3===0){
      quad(patch(f,m-.032,m+.032,level+.043,deck-.236,.071),flint);
    }
  }
  rib(b,f,0,f.L,deck+.294,deck+.371,-.331,-.241,steel,{ends:false});
  for(let j=0;j<n;j++){
    const a=f.L*j/n;
    rod(f.at(a,deck,-.273),f.at(a,deck+.368,-.273),.038,steel);
  }
}
for(let i=0;i<13;i++){
  const t=-19.38+i*3.244,u=t-.306,d=t+.306;
  const light=(w,y,a)=>[lobby.at(u,y,w),lobby.at(d,y,w),lobby.at(d,y,a),lobby.at(u,y,a)];
  quad(light(.606,level-.339,1.53),steel);
  lit(light(.714,level-.351,1.417),'warm');
}

// A light fly tower and blade-like canopy mark the stage house.
// The warm downlights below the eaves echo the frames of the foyer.
const baseRoof=[[-29.661,-27.551],[18.612,-30.811],[18.217,27.917],[-21.245,33.871]];
block(baseRoof,level-.022,17.543,tan,ash);
const fly=[[-19.044,-26.629],[16.775,-28.414],[16.671,15.028],[-16.294,16.244]];
block(fly,17.331,top-.362,ivory,pale);
parapet(b,fly,top-.362,.362,tan,{t:.28,copeHex:chalk});
for(const [i,p] of fly.entries()){
  const f=wallFrame(p,fly[(i+1)%4]);
  const n=round(f.L/2.144);
  for(let j=0;j<n;j++){
    const u=f.L*j/n;
    quad(patch(f,u,u+.039,18.116,top-.367,.025),tan);
  }
  for(let j=0;j<8;j++){
    const h=18.764+j*1.161;
    quad(patch(f,0,f.L,h,h+.031,.032),tan);
  }
  if(i===0){
    glass(patch(f,5.162,20.739,20.684,22.861,.069),11,1,10,18);
    rib(b,f,5.024,20.874,22.845,23.06,-.044,.463,pearl);
  }
}
plinth(16.331,22.951,-28.966,21.946,20.286,20.671,ivory,silver);
for(let i=0;i<9;i++){
  const v=-26.781+i*5.643;
  plinth(20.264,20.536,v-.156,v+.156,level,20.434,ivory);
  box(16.458,22.67,19.819,20.341,v-.142,v+.142,tan);
  quad(tile(21.069,22.097,v-.41,v+.41,20.264).reverse(),steel);
  lit(tile(21.181,22.031,v-.291,v+.291,20.244).reverse(),'warm');
}
for(let j=0;j<7;j++){
  const v=-26.832+j*6.722;
  glass(side(v,v+5.796,14.912,16.688,18.678),4,1,2+j*5,5);
  box(17.947,18.803,16.629,16.774,v-.046,v+5.874,steel);
}
// Narrow slots and truck doors on the rear face.
const rearFrame=wallFrame(theatre[0],theatre[1]);
for(let i=0;i<3;i++){
  const u=4.686+i*14.682;
  rib(b,rearFrame,u,u+6.636,-2.327,5.423,-.031,.172,steel);
  for(let k=0;k<16;k++){
    const y=-1.113+k*.397;
    quad(patch(rearFrame,u+.147,u+6.492,y,y+.064,.181),ash);
  }
  rib(b,rearFrame,u-.365,u+7.026,5.331,5.633,-.206,.677,zinc);
  glass(patch(rearFrame,u-.241,u+6.936,8.892,10.221,.027),5,1,i*9,12);
}

// Original graphics. The short panel follows the stage curtains. The
// tall one has expanding rings broken up by a field of rising bars.
for(let j=0;j<139;j++)for(let i=0;i<498;i++){
  const v=j/138,blue=i>=321,u=blue?(i-321)/176:i/320;
  const s=sin(6.33*u+1.491*v),arc=v-.591+.144*s;
  const r=hypot((u-.512)*(blue?1.186:2.7),v-.413);
  let color;
  if(blue){
    color=[24+round(39*v),65+round(63*u),113+round(77*v)];
    if(r<.386&&r>.282)color=[142,201,217];
    if(r<.211)color=[247,197,116];
    if(r<.556&&abs((r*11)%1-.7)<.065)color=[211,230,226];
    const t=floor(u*19);
    if(v>.675+.118*cos(t*2.85+2)&&u*19%1>.236)
      color=t%4===0?[232,158,105]:t%3?[126,185,204]:[231,222,193];
  }else{
    color=[89+round(36*v),39+round(33*u),64+round(22*s)];
    if(abs(arc)<.23)color=[187,82,76];
    if(abs(arc)<.122)color=[231,156,105];
    if(r<.348)color=[244,222,173];
    if(r<.261)color=[55,74,91];
    if(abs(v-.538+.195*cos(u*9+v*3))<.045)color=[238,177,91];
    if(abs((u*37)%1-.52)<.087&&abs(arc)<.294+sin(u*28)*.101)color=[246,226,175];
  }
  setPixel(i+6,j+124,color,color.map(t=>round(t*(blue?.42:.58))));
}
for(const [a,d,y,h,i,j] of [[-7.568,7.568,7.169,12.752,7,325],[9.033,17.521,3.573,12.859,328,502]]){
  solid(lobby,a-.103,d+.103,-.267,.321,y-.101,h+.112,steel);
  paint(patch(lobby,a,d,y,h,.341),i,j,125,261);
  for(const t of [a,d])rib(b,lobby,t-.045,t+.045,y-.05,h+.061,.31,.379,pearl);
}
solid(lobby,-7.684,7.684,-.219,.832,6.193,7.043,coal);
const [sx,sz]=here(lobby,0,.868);
const norm=hypot(1,k);
facade.channelLetters(name,{x:sx,y:6.332,z:sz,h:.568,hex:'#eee2ca',dir:[1/norm,-k/norm],weight:.121,depth:.068,track:.343},'warm');
for(let i=0;i<7;i++){
  const t=-6.69+2.229*i;
  lit([lobby.at(t,6.174,.296),lobby.at(t+.276,6.174,.296),
    lobby.at(t+.276,6.174,.626),lobby.at(t,6.174,.626)],'warm');
}
// Local view walls have no yaw of their own. Keep the stepped
// envelope close to the tilted glass, pulls and overhead lights.
for(let i=0;i<9;i++){
  const u=-8.1+i*1.8;
  for(const [y,h,n] of [[-.12,2.64,.278],[2.56,3.139,.429],[3.324,4.311,.875]]){
    const [a,p]=here(lobby,u,n),[d,q]=here(lobby,u+1.8,n);
    viewWalls.push([d-.028,a+.028,p-.625,q+.031,high+y,high+h]);
  }
}

// Granite flags on the approach, each matched to its sloping patch.
const plazaHeight=v=>high+(v-frontLine)*(-1.78-high)/(apron-frontLine);
function flags(a,d,p,q,c,raise=.023){
  const h=plazaHeight(p)+raise,H=plazaHeight(q)+raise;
  quad([[a,H,q],[d,H,q],[d,h,p],[a,h,p]],c);
}
for(let i=0;i<37;i++){
  const u=edge+(R-edge)*i/37;
  flags(u,u+.042,frontLine,apron,ash,.017);
  if(i%4===1)flags(u+.076,u+.339,frontLine,apron,pearl,.018);
}
for(let i=0;i<18;i++){
  const v=frontLine+(i+.213)*(apron-frontLine)/18;
  flags(edge,R,v,v+(i%4?.048:.196),i%4?ash:flint);
}
for(const x of [left+1.385,24.657,28.784,32.187,right-1.147]){
  const q=x<axis?start:heel;
  quad(tile(x,x+.038,rear,q,low+.019),ash);
}
for(const v of [-18.767,-10.378,-4.618,7.711,18.748,26.14,31.796]){
  for(const a of [left+1.985,axis-1.166]){
    quad(tile(a,a+.834,v,v+.428,low+.026),steel);
    for(let j=0;j<8;j++){
      const x=a+.058+j*.094;
      quad(tile(x,x+.044,v+.042,v+.386,low+.037),zinc);
    }
  }
}
// The six flared lamps are outside both cross routes between foyers.
for(const u of [23.482,28.469]){
  for(const v of [-8.169,7.421,23.1]){
    plinth(u-.153,u+.153,v-.153,v+.153,low-.017,low+.312,steel);
    plinth(u-.057,u+.057,v-.057,v+.057,low+.293,low+3.628,coal);
    const h=low+3.142;
    for(let i=0;i<6;i++){
      const at=(j,y,r)=>[u+r*cos(PI*j/3),y,v+r*sin(PI*j/3)];
      lit([at(i,h,.051),at(i,h+.453,.349),at(i+1,h+.453,.349),at(i+1,h,.051)],'warm');
      rod(at(i,h,.068),at(i,h+.453,.363),.021,steel);
      rod(at(i,h+.453,.363),at(i+1,h+.453,.363),.033,coal);
    }
  }
}
for(const [i,f] of [wing,cinema].entries()){
  for(let j=0;j<4;j++){
    const t=(i?1:-1)*(17.883+j*3.647);
    const y=.59,h=4.482;
    rib(b,f,t-1.662,t+1.662,y,h,-.386,.096,coal);
    glass(patch(f,t-1.583,t+1.583,y+.143,h-.09,.107),2,1,i*7+j*2,6);
    rib(b,f,t-.045,t+.045,y+.036,h-.064,.069,.163,zinc);
    for(const H of [1.856,3.62])quad(patch(f,t-1.586,t+1.586,H,H+.048,.131),steel);
    rib(b,f,t-1.709,t+1.709,4.423,4.563,-.031,.251,steel);
    lit(patch(f,t-.673,t+.673,4.47,4.508,.271),'white');
    stop([here(f,t-1.656,-.146),here(f,t+1.656,-.146),
      here(f,t+1.656,.154),here(f,t-1.656,.154)],4.576);
  }
  for(let j=0;j<5;j++){
    const u=(i?1:-1)*(16+j*3.62);
    rib(b,f,u-.073,u+.073,.131,8.592,-.047,.169,tan);
  }
}
// Two multistem trees share a long seat in front of the lobby.
const planter=ellipse(13.27,40.876,3.614,1.463,20);
block(planter,high-.212,high+.438,flint,bark);
prism(b,ellipse(13.27,40.876,3.693,1.543,20),high+.297,high+.471,brown,{roofHex:timber});
prism(b,ellipse(13.27,40.876,3.217,1.081,20),high+.469,high+.555,umber,{roofHex:0x79634b});
const greens=[0x687337,0x6a8548,0x406137,0x60763b,0x526831];
let seed=73482;
function leaf(x,y,z,r,h,c){
  addBlob(b,{x,y,z,rx:r,ry:h,rz:r*(.78+.19*rand()),midHex:c,sub:0,jit:.224,skyBias:.25,seed:seed++});
}
for(const [u,v,h] of [[11.887,40.957,7.283],[15.025,40.583,8.245]]){
  const fork=[u+.21,h-2.544,v-.151];
  rod([u,high+.411,v],fork,.186,umber);
  stop(rect(u-.134,u+.333,v-.24,v+.134),h+.844,high+.192);
  for(let i=0;i<8;i++){
    const t=2.433*i,r=1.22-i*.082;
    const x=u+r*cos(t),z=v+r*sin(t),y=h+i*.251-1.232;
    const joint=[x,y,z];
    rod(fork,joint,.073,bark);
    leaf(x,y,z,1.216-.379*rand(),.612+.19*rand(),greens[i%5]);
    leaf(x+.421*cos(t),y+.42,z+.413*sin(t),.667,.47,greens[(i+2)%5]);
  }
  leaf(u,h+1.064,v,1.063,.744,greens[3]);
}
for(let i=0;i<11;i++){
  const a=PI*2*i/11;
  leaf(13.27+2.763*cos(a),high+.728,40.876+.692*sin(a),.426+.083*rand(),.367,greens[i%5]);
}
stop(planter,high+.821);

// A pair of narrow roof service strips flank the clear central area.
for(const x of [-12.591,10.481]){
  box(x-2.177,x+2.177,27.482,27.644,-21.041,8.152,grey);
  for(let j=0;j<5;j++){
    const v=-19.118+5.762*j;
    box(x-1.923,x+1.923,27.574,27.817,v-1.101,v+1.101,silver);
    for(const u of [x-.893,x+.893]){
      flat(b,ellipse(u,v,.847,.847,10),27.834,ink);
      for(let i=0;i<7;i++){
        const X=u+(i-3)*.184,L=Math.sqrt(.65-(X-u)**2);
        quad(tile(X-.025,X+.025,v-L,v+L,27.85),flint);
      }
    }
  }
}

const far=[
  farBox(-2.992,2.652,44.126,57.11,base,17.541-base,'#b7b7aa',ry),
  farBox(-1.3,-5.989,34.684,42.748,17.514,top-17.514,'#e0d7c3',ry),
  farBox(.062,32.718,38.921,13.126,base,level-base,'#617d7d',ry,.149),
  farBox(-.821,32.681,44.127,16.74,level-.326,deck-level+.326,'#614139',ry,.149),
  farBox(16.866,-4.71,11.672,47.392,20.274,.396,'#dfdbca',ry),
  farBox(34.354,-27.611,35.652,9.255,8.637,5.031,'#806459',ry),
  farBox(27.387,-19.334,14.461,8.823,8.637,.881,'#c7c4b7',ry),
  ...Array.from({length:10},(_,i)=>farBox(43.55,foot-(i+.5)*pitch,
    17.691,pitch,base,high+(i+.5)*step*4-base,'#8c825e',ry)),
  farBox(43.546,-21.748,17.714,20.277,base,terrace-base,'#8d867d',ry),
];
await writeOffice({id:'bupyeong-arts-center',name,title:'Bupyeong Arts Center',gu:'인천 부평구',
  x,z,ry,dem:43.8,top,deck,groundOffset:[...toWorld(center,entry,ry),0],plan,
  coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),radius:95,
  treeRadius:23,treeOffset:toWorld(-.138,43.261,ry),excludeYards:true,preserveYardRows:true,
  ...facade,shareVertices:true,packColors:true,glassShadow:true,
  notes:'Original model, curtain art and lighting in scripts/gen-bupyeong-arts-center.mjs. OpenStreetMap contributors (ODbL), way 665767084. Heights, stage rake and cladding estimated. See audit/regional-landmarks/bupyeong-arts-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-11.76,-11.614,22.783,'무대 뒤'],[4.811,-11.536,23.621,'무대'],
  [-8.342,15.625,23.561,'객석'],[7.916,15.713,23.361,'로비'],
  [33.436,-16.834,21.938,'연결동'],[34.773,8.161,21.423,'중앙 통로'],
  [39.766,30.824,19.682,'야외 계단'],[23.515,44.586,17.481,'광장 동편'],
  [-10.684,52.186,16.121,'광장 서편'],[40.027,51.352,16.236,'진입로'],
]);
