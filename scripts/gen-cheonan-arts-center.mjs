// Cheonan Arts Center, Seongnam-myeon. OpenStreetMap contributors
// (ODbL), way 1144336892. The two curves, storey heights, passage and
// terraces are estimates from exterior views and the site diagram.
import {addBox,addStrut,addBlob,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {outward,rect,ellipse,prism,flat,wallFrame,rib,farBox,lathe,toLocal} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {createKoreaTiles} from './lib/korea-tiles.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';

const id='cheonan-arts-center',name='천안예술의전당',x=21856,z=89922,ry=-.529;
const entry=.864,skirt=-14.327,top=35.839,wideR=163.884;
// Keep the fly tower lettering dark blue by day. Only the faces light up.
const skin=civicGlass({seed:1144336892,base:[34,80,94],rough:.254,metal:.228,occupancy:.32,
  amber:[[52,65,85],[246,218,164]]});
const {b,lit,paint,setPixel,entrance,channelLetters}=skin;
const {grade,project,plane,plat}=civicGrade(b,ry);
const {cos,sin,abs,atan2,hypot,min,max,PI,round,ceil,floor}=Math;
const rand=mulberry32(710881),deg=PI/180;
const pewter=0x9799a1,stone=0xb6a7a7,steel=0x454e5b,slate=0x565565,ash=0x7e8086;
const pale=0xd2d5d9,white=0xe5e7e7,ink=0x23353e,glassBlue=0x446775,walkway=0xc1c0bb;
const coll=[],viewColl=[],viewWalls=[],far=[];
const box=(...a)=>addBox(b,...a);
const rod=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(p,c)=>b.pushQuad(0,...p,c);
const tile=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
const face=({at},a,d,y,h,e)=>[at(d,y,e),at(a,y,e),at(a,h,e),at(d,h,e)];
const north=(a,d,v)=>wallFrame([a,v],[d,v]);
const west=(v,w,u)=>wallFrame([u,w],[u,v]);
const east=(v,w,u)=>wallFrame([u,v],[u,w]);
const south=(a,d,v)=>wallFrame([d,v],[a,v]);
const radial=(a,d)=>(angle,r)=>[a+cos(deg*angle)*r,d+sin(deg*angle)*r];
const lobby=radial(122.74,53.98),bend=radial(-93.08,19),court=radial(-84.9,20.62);
const hall=(u,v)=>[(u+v)*Math.SQRT1_2,(v-u)*Math.SQRT1_2];
const march=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const clamp=t=>min(1,max(0,t));
function solid(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
const block=(a,d,v,w,h,low)=>solid(rect(a,d,v,w),h,low);
function mass(a,d,v,w,y,h,c,angle=0){
  const [u,t]=angle?hall((a+d)/2,(v+w)/2):[(a+d)/2,(v+w)/2];
  far.push(farBox(u,t,d-a,w-v,y,h-y,'#'+c.toString(16),ry,angle));
}
function column(u,v,y,h,r,c=pewter,base=r+.069){
  lathe(b,u,v,[[r+.056,y-.143],[r+.056,y+.126],[r,y+.184],[r,h+.056]],c,{sides:12});
  solid(ellipse(u,v,base,base,12),h);
}
function panels(P,fn){
  const Q=outward(P);
  Q.forEach((p,i)=>fn(wallFrame(p,Q[(i+1)%Q.length]),i));
}

// The stage runs diagonally to the western wing. The convex foyer
// looks across the lower court at the opposite curve of the small hall.
const plan=project([[-87.813,-37.24],[-81.92,-46.85],[-42.63,-48.92],[-15.422,-56.3],
  [20.13,-78.49],[47.72,-102.12],[66.85,-95.23],[72.25,-76.45],[44.34,-43.77],
  [68.82,-8.27],[66.524,28.113],[36.953,48.489],[13.1,53.1],[-8.87,66.18],
  [-82.27,66.283],[-97.42,48.11],[-95.166,5.823]]);

// The lower approach and the level beside the bridge sit on separate
// terraces. Leave the road, the park across it and the tile seams alone.
// The datum lies four metres east and two north of the model origin.
{
  const ref=94*105+88,cells=[],map=createKoreaTiles('.');
  map.roadsAround(x,z);
  const roads=map.segsNear(x,z,158);
  for(let j=83;j<=100;j++)for(let i=77;i<=98;i++){
    const k=j*105+i;
    if(k===ref)continue;
    const X=21000+(i-2)*10,Z=89000+(j-2)*10;
    // No triangle touched by this vertex can reach the carriageway.
    if(roads.some(([a,d,p,q,w])=>map.segP(X,Z,a,d,p,q)[0]<w+10*Math.SQRT2))continue;
    const [u,v]=toLocal(X-x,Z-z,ry);
    const R=hypot(u-122.74,v-53.98);
    if(u< -96||u>56||v>54||v< -94||R>174&&v< -41)continue;
    if(u>21&&v>15)continue;
    // Clip the two opposite corners beside the neighbouring parking
    // rows. The terrace would lift the far end of a five-metre stripe.
    if(abs(u-v)>140)continue;
    const ramp=min(0,(v-30)*.225);
    const drop=clamp((-u-34)/39)*max(-7.41,ramp);
    const hill=clamp((-v-14)/39)*clamp((R-160)/21);
    const below=clamp((v-44)/16)*clamp((-u-12)/11);
    const yard=clamp((-u-63)/9)*clamp((v-1)/7)*clamp((29-v)/6);
    let grade=drop-hill*min(6.1,max(0,8.4+drop))-below*2.814-yard*.94;
    // Cut back the ridge under the descending stone courses. Follow
    // the radius of the landing until the paving meets the grass.
    if(u> -40&&u< -13&&v< -25&&R>wideR)
      grade=min(grade,-1.3-(R-wideR)*.145);
    cells.push([k-ref,round(10*grade)]);
  }
  writeLandmarkPads([[21,89,ref,cells]]);
}

// A single day and night atlas includes limestone panels, shaded lobby
// windows, the west ribbon windows and the lit soffit of the high bridge.
const used=new Set();
function dot(i,j,c,e=[0,0,0]){
  const n=i+j*512;
  if(used.has(n))throw Error('Overlapping arts centre texture at '+[i,j]);
  used.add(n);
  setPixel(i,j,c,e);
}
function sample(x,y,w,h,fn){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,...fn(i,j));
  return (Q,u=1,v=1)=>paint(Q,x+1,x+round((w-2)*u),y+1,y+round((h-2)*v));
}
function cladding(y,base,sx,sy){
  return sample(2,y,244,98,(i,j)=>{
    const a=i%sx,q=j%sy;
    const cut=a===0||q===0?-24:a===1||q===1?7:0;
    const n=8*rand()-4+((floor(i/sx)*3+floor(j/sy)*5)%11)-5;
    return [base.map(t=>t+cut+n+3*sin(i*.21+j*.13))];
  });
}
const pearl=cladding(34,[185,188,193],30,16);
const granite=cladding(135,[157,138,132],15,48);
const dark=cladding(236,[72,71,79],20,32);
const roofSkin=cladding(337,[199,203,210],12,48);
const doors=[0,1,2,3].map(slot=>entrance({left:slot*126,top:465,leaves:4,glow:.81,slot,sample:dot}));

// The deep upper window has continuous ceiling strips. Leave the
// columns and the stairs visible in the reflections on the lower wall.
function hallGlass(y,index){
  return sample(249,y,259,140,(i,j)=>{
    const u=i/258,t=j/139,p=i%43;
    const mullion=p<2||p>41||j<2||j>137;
    const rib=j%46<3;
    const outside=(t-.57-.046*cos(u*9+index))/.218;
    const shade=clamp(1-abs(outside));
    const cloud=9*sin(6*u+index)+7*sin(18*u+index)+5*(p<9);
    const ceiling=t<.345&&abs((u+(1.41-u)*.197*t)*8-round((u+(1.41-u)*.197*t)*8))<.024;
    const balcony=j>51&&j<61,litRoom=index<2||floor(i/86)!==1;
    const side=i%86<11,lamp=ceiling?1.17:balcony?.64:side?.29:.785;
    const night=(litRoom?lamp:.19)*(1-.64*shade);
    const sky=38*(1-t)+cloud+shade*16-(balcony?19:0)+97*ceiling;
    const reflect=side?-15:4;
    if(mullion||rib)return [[47,58,66],[5,9,12]];
    const tint=index===0?[169,176,165]:index===1?[208,173,128]:[108,143,163];
    return [[58+sky+reflect,99+sky+reflect,113+sky+.92*reflect],tint.map(c=>max(5,c*night))];
  });
}
const foyer=[hallGlass(34,0),hallGlass(177,1),hallGlass(320,2)];
function panel(f,y,h,paintStone,target=16,depth=.026){
  const n=ceil(f.L/target);
  for(let i=0;i<n;i++){
    paintStone(face(f,f.L*i/n,f.L*(i+1)/n,y,h,depth),
      min(1,max(.15,f.L/n/target)),min(1,(h-y)/6.91));
  }
}
function windows(f,y,h,n,rows,style,depth=.026){
  const panes=ceil(n/5);
  for(let j=0;j<panes;j++)style(face(f,f.L*j/panes,f.L*(j+1)/panes,y,h,depth));
  for(let i=0;i<=n;i++){
    const t=f.L*i/n;
    rib(b,f,t-.058,t+.058,y,h,depth-.036,depth+.097,steel);
  }
  for(let i=1;i<rows;i++){
    const t=y+(h-y)*i/rows;
    rib(b,f,0,f.L,t-.052,t+.05,depth-.012,depth+.131,pewter);
  }
}
// Independent glass leaves let the player see the pull bars, lintel
// and lit threshold even directly under an overhang.
function entranceBay(f,y,h,slot){
  // The handles and lit transom project beyond the glass. Cover the
  // full frame even when the camera approaches from a neighbouring bay.
  const at=(t,d)=>{
    const [u,,v]=f.at(t,0,d);
    return [u,v];
  };
  solid([at(-.068,-.06),at(f.L+.068,-.06),at(f.L+.068,.219),at(-.068,.219)],h);
  for(let i=0;i<4;i++){
    const l=f.L*i/4,r=f.L*(i+1)/4;
    doors[slot](face(f,l+.014,r-.014,y+.086,y+2.829,.031),i);
    rib(b,f,l-.052,l+.052,y,y+2.936,-.031,.112,pale);
    const x=i%2?l+.189:r-.189;
    rib(b,f,x-.023,x+.023,y+.727,y+1.655,.047,.209,steel);
  }
  rib(b,f,f.L-.045,f.L+.045,y,y+2.936,-.03,.112,pale);
  rib(b,f,0,f.L,y+2.798,y+3.04,.002,.14,ink);
  lit(face(f,0,f.L,y+2.922,y+2.973,.151),'warm');
  if(h>y+3.096)windows(f,y+3.031,h,4,1,foyer[2]);
}
function perimeter(P,y,h,c,skin){
  prism(b,P,y,h,c,{bottom:y>skirt});
  solid(P,h);
  if(skin)panels(P,f=>panel(f,max(y,-6.729),h-.024,skin));
}
function stripRoof(P,y,h,c,frame){
  prism(b,P,y,h,c,{bottom:true});
  panels(P,f=>panel(f,y+.036,h-.029,frame));
  solid(P,h,y);
}

// Sixteen radial bays follow the large hall. The line of glass above
// the balcony sits ahead of the ground floor. The sheltered walk runs
// between the basalt plinths of the columns and the door pulls.
const bay=i=>-162.675+i*46.751/16;
const rim=(i,r)=>lobby(bay(i),r);
const sill=entry+5.544,upper=sill+1.226,crown=entry+15.914,eaves=crown+3.563;
const doorR=155.824,outerR=158.073;
const courtDepth=3.374,narrowR=wideR-courtDepth;
const taper=i=>clamp((i-7)/3);
const pavement=i=>rim(i,wideR-courtDepth*taper(i));
function sector(i,a,d){
  return [rim(i,d),rim(i+1,d),rim(i+1,a),rim(i,a)];
}
function paving(P,y,c){
  plane(P,y);
  flat(b,P,y,c);
}
// Bands of granite follow the radius of the foyer. Bed joints line
// up with the next bay, even where the forecourt narrows at the trees.
const paverNoise=mulberry32(218568992);
const setts=sample(2,438,244,24,(i,j)=>{
  const z=clamp((j-1)/21)*2,u=clamp((i-1)/241)*12+(z>=1?.5:0);
  const joint=min(abs(u-round(u)),abs(z-round(z))*.55);
  const grain=9*paverNoise()-4+((floor(u)%12*7+floor(z)*5)%13)-6;
  const tint=grain+(joint<.039?-42:joint<.085?6:0);
  return [[191+tint,189+tint,184+tint]];
});
function colonnade(i){
  const inner=doorR-.091;
  const footprint=[pavement(i),pavement(i+1),rim(i+1,inner),rim(i,inner)];
  plane(footprint,entry);
  const edge=r=>[rim(i,r),rim(i+1,r)];
  const band=(a,d)=>{
    const [left,right]=edge(a),[p,q]=edge(d);
    setts([left,right,q,p].map(([x,z])=>[x,entry,z]));
  };
  const narrow=narrowR;
  for(let j=0;j<6;j++)band(inner+(narrow-inner)*j/6,inner+(narrow-inner)*(j+1)/6);
  // Each of the three tapered bays loses one full course.
  const full=min(3,max(0,9-i)),r=j=>narrow+courtDepth*j/3;
  for(let j=0;j<full;j++)band(r(j),r(j+1));
  if(i>=7&&i<10)flat(b,[...edge(r(full)),pavement(i)],entry,stone);
}
const bowl=[...march(16,t=>rim(16*t,doorR)),hall(98.957,-10.9),hall(46.936,-9.217),
  hall(44.748,35.697),hall(25.02,35.691),hall(25.022,41.161),hall(-18.154,41.24),[-24.731,22.36]];
prism(b,bowl,skirt,entry+14.82,steel,{roofHex:ash});
solid(bowl,entry+14.82);
for(let i=0;i<16;i++){
  const lower=wallFrame(rim(i,doorR),rim(i+1,doorR));
  const high=wallFrame(rim(i,outerR),rim(i+1,outerR));
  const outer=sector(i,150.34,outerR);
  if(i===5||i===6)entranceBay(lower,entry,sill,i-5);
  else if(i<13)windows(lower,entry+.087,sill,4,2,foyer[i%3]);
  else{
    panel(lower,entry-1.678,sill,granite);
    for(let j=0;j<2;j++){
      const t=1.274+4.032*j;
      rib(b,lower,t,t+1.351,entry+.51,sill-.803,-.016,.131,ink);
      foyer[2](face(lower,t+.08,t+1.271,entry+.59,sill-.883,.153));
    }
  }
  prism(b,outer,sill,eaves,ash,{bottom:true,roofHex:pewter});
  solid(outer,eaves,sill);
  panel(high,sill+.018,upper-.005,granite);
  foyer[i===5||i===6?1:i%3](face(high,.002,high.L-.002,upper,crown,.038));
  for(let j=0;j<6;j++){
    const t=j*high.L/6;
    rib(b,high,t-.041,t+.041,upper,crown,.022,.122,steel);
  }
  for(let j=0;j<=3;j++){
    const y=upper+(crown-upper)*j/3;
    rib(b,high,0,high.L,y-.047,y+.045,.01,.157,pewter,{ends:false});
  }
  panel(high,crown+.069,eaves-.084,granite);
  rib(b,high,0,high.L,eaves-.109,eaves+.036,-.056,.124,pale,{ends:false});
  const [p,q]=rim(i,157.331);
  column(p,q,entry-.166,sill,.384,pewter,.462);
  for(const d of [.245,.755]){
    const s=d*high.L;
    lit([high.at(s-.212,sill-.029,-.323),high.at(s+.212,sill-.029,-.323),
      high.at(s+.212,sill-.029,-1.897),high.at(s-.212,sill-.029,-1.897)],'warm');
  }
  colonnade(i);
}
const endPost=rim(16,157.331);
column(...endPost,entry-.194,sill,.399,pewter);
for(const i of [5,7]){
  const [p,q]=rim(i,157.331);
  solid(ellipse(p,q,.601,.601,12),entry+.292);
  lathe(b,p,q,[[.59,entry-.015],[.59,entry+.211],[.408,entry+.293]],ash,{sides:12});
}

// Place the braced saplings on the outer slope, leaving the ring and
// the two main doors clear. The kerb retains the downhill edge.
function leaves(u,y,v,r,h,c){
  addBlob(b,{x:u,y,z:v,rx:r,ry:h,rz:r*.932,sub:0,hex:c,seed:floor(rand()*1e7)});
}
function sapling(u,v,y,size){
  const wood=0x705648;
  rod([u,y-.154,v],[u+.048,y+4.723*size,v-.032],.089,wood);
  for(let i=0;i<3;i++){
    const c=cos(i*2*PI/3),s=sin(i*2*PI/3);
    rod([u+c*.501,y-.053,v+s*.501],[u+c*.132,y+1.768,v+s*.132],.042,0xa67d55);
    rod([u,y+2.654*size,v],[u+c*.881*size,y+4.48*size,v+s*.881*size],.056,wood);
    leaves(u+c*.721*size,y+(4.215+i*.424)*size,v+s*.721*size,1.12*size,1.364*size,
      [0x52704c,0x688345,0x748858][i]);
  }
  leaves(u,y+5.853*size,v,1.227*size,1.387*size,0x789759);
}
for(const [i,k,y,size]of [[1.95,.324,.872,1.13],[3,.248,.816,.894],[3.78,.243,.773,1.03],[7.9,.328,.331,1.058]]){
  const bed=(a,d)=>[rim(i-a,165.54-d),rim(i-a,165.54+d),rim(i+a,165.54+d),rim(i+a,165.54-d)];
  const edge=bed(k,.737);
  prism(b,edge,-4.297,y,ash,{roofHex:pale});
  flat(b,bed(k-.019,.584),y+.022,0x5c503e);
  solid(edge,y+.378);
  const [u,v]=rim(i,165.54);
  sapling(u,v,y,size);
  solid(ellipse(u,v,.539,.539,8),y+3.689);
  for(let j=-3;j<=3;j++){
    const [p,q]=rim(i+j*k*.275,165.567);
    leaves(p,y+.251,q,.555,.424+rand()*.14,j%2?0x516837:0x445938);
  }
}

// The stage house and the loading bays are turned 45 degrees relative
// to the gallery. Keep their roof plant below the light fly tower.
function theatre(a,d,v,w,y,h,c,style=pearl,solidBase=true){
  const P=rect(a,d,v,w).map(([u,t])=>hall(u,t));
  if(solidBase)perimeter(P,y,h,c,style);
  else stripRoof(P,y,h,c,style);
  mass(a,d,v,w,y,h,c,PI/4);
  return P;
}
function plant(p,y,s,ang=PI/4){
  const move=(u,v)=>[p[0]+u*cos(ang)+v*sin(ang),p[1]+v*cos(ang)-u*sin(ang)];
  const P=rect(-1.122*s,1.122*s,-.874*s,.874*s).map(a=>move(...a));
  prism(b,P,y-.081,y+1.424*s,pewter,{roofHex:pale});
  const f=wallFrame(P[0],P[1]);
  for(let i=0;i<4;i++){
    const k=y+(.246+.242*i)*s;
    quad(face(f,.081*s,f.L-.081*s,k,k+.12*s,.017),steel);
  }
  lathe(b,...p,[[.723*s,y+1.413*s],[.724*s,y+1.492*s],[.08*s,y+1.494*s]],ash,{sides:10});
}
theatre(-17.644,45.249,-9.177,36.186,skirt,entry+16.68,ash);
theatre(-13.742,40.412,-6.165,33.568,entry+16.485,entry+19.231,steel,dark,false);
const fly=theatre(-1.327,34.298,8.414,30.484,entry+19.147,top,pale,pearl,false);
const flyFace=wallFrame(fly[0],fly[1]);
rib(b,flyFace,0,flyFace.L,top-.491,top-.256,-.034,.197,white,{ends:false});
const title=flyFace.at(14.226,top-4.647,.153);
channelLetters(name,{x:title[0],y:title[1],z:title[2],h:1.412,hex:0x344155,
  weight:.106,dir:[-Math.SQRT1_2,Math.SQRT1_2],depth:.086,track:.19},'amber');
for(let i=0;i<5;i++)plant(hall(-9.442+8.272*i,1.546),entry+19.231,1.167);
for(let i=0;i<3;i++)plant(hall(38.002,10.604+6.754*i),entry+19.231,1.481);
const dock=theatre(-4.954,33.167,35.618,50.765,skirt,entry+12.604,ash,dark);
theatre(4.157,26.433,49.921,55.583,skirt,entry+8.728,slate,dark);
theatre(-17.343,3.911,35.322,41.009,skirt,entry+13.484,ash);
const rear=wallFrame(dock[2],dock[3]);
for(const a of [1.43,29.1,33.49]){
  rib(b,rear,a,a+3.594,1.96,7.513,-.04,.126,ink);
  for(let i=0;i<10;i++)quad(face(rear,a+.118,a+3.451,2.028+i*.531,2.479+i*.531,.142),slate);
}
for(const [a,d,v,w,h]of [[-25,-16,-15,27,16.312],[41.82,46.92,-8.616,22.401,12.697],
  [33,43,34.2,38.4,10.718]])theatre(a,d,v,w,skirt,h,ash,dark);

// The upper gallery faces the truck court. Keep the loading shutters
// clear and put the narrow service windows above them.
for(const [i,j]of [[3,0],[1,2],[2,3]]){
  const f=wallFrame(dock[i],dock[j]),n=floor((f.L-1.112)/3.014);
  for(let k=0;k<n;k++){
    const t=f.L*(k+.5)/n;
    quad(face(f,t-.958,t+.958,9.383,11.692,.081),ink);
    foyer[2](face(f,t-.853,t+.853,9.47,11.57,.101));
    quad(face(f,t-.072,t+.072,9.403,11.653,.114),steel);
  }
  rib(b,f,0,f.L,12.197,12.416,-.069,.26,ash,{ends:false});
}

// The north end returns at two angles. The ribbon stops at the seam
// and the narrow maintenance panes continue below the parapet.
{
  const f=wallFrame(rim(16,doorR),hall(98.957,-10.9));
  panel(f,-3.032,entry+14.773,dark,9);
  for(let i=0;i<4;i++){
    const h=entry+1.373+3.272*i;
    for(const t of [2.646,4.241,5.836,7.431]){
      rib(b,f,t,t+.945,h,h+1.631,.013,.143,ink);
      foyer[2](face(f,t+.089,t+.861,h+.093,h+1.525,.169));
    }
  }
  for(const u of [.126,f.L-.421])rib(b,f,u,u+.294,-2.87,entry+14.83,-.136,.163,pewter);
  const side=wallFrame(rim(16,outerR),rim(16,150.34));
  panel(side,sill+.019,eaves-.063,granite,9.661);
  for(const v of [upper,crown]){
    rib(b,side,0,side.L,v-.162,v,-.026,.144,pale,{ends:false});
  }
  for(let i=0;i<16;i++){
    const f=wallFrame(rim(i+1,150.34),rim(i,150.34));
    panel(f,entry+14.828,eaves-.102,pearl,8.364);
    rib(b,f,0,f.L,eaves-.113,eaves+.035,-.138,.112,pale,{ends:false});
  }
}

// The long lower wing narrows behind the arc. Its last panes stand
// over the service drive, where the stone piers carry the top band.
const tail=wallFrame(hall(99,-10.9),hall(46.936,-9.217));
panel(tail,-2,entry+14.77,pearl);
for(let i=0;i<3;i++)windows(tail,entry+.426+i*4.437,entry+3.284+i*4.437,16,2,foyer[2],.088);
for(let i=0;i<8;i++){
  const a=.495+i*7.264;
  rib(b,tail,a,a+.522,-2.174,entry+15.078,-.256,.363,white);
}
for(let i=0;i<4;i++)plant(hall(53+11.524*i,-15.426),entry+14.82,.898);
for(let i=0;i<8;i++){
  const p=rim(i*2+1,153.564);
  far.push(farBox(...p,7.707,16.131,-1.763,eaves+1.763,'#4c7788',ry,-bay(i*2+1)*deg));
}

// A second, lower entrance opens beneath the silver roof. In the view
// from the south one can look right through to the plaza behind it.
const gallery=.965,first=gallery+5.64,bridge=gallery+11.404,band=gallery+16.04;
const shellTop=gallery+21.466;
const tower=rect(-67.482,-62.417,16.742,31.327);
perimeter(tower,skirt,shellTop-.25,pewter,pearl);
for(let i=0;i<4;i++){
  const y=.782+i*5.046;
  lit(face(north(-67.482,-62.417,16.742),2.029,3.12,y,y+.482,.067),'shade');
}
const corner=rect(-80.33,-53.119,25.643,45.432);
prism(b,corner,skirt,first+.113,ink);
solid(corner,first+.113);
windows(west(25.643,45.432,-80.33),-2.16,first,9,2,foyer[2]);
windows(south(-80.33,-53.119,45.432),gallery+.034,first,12,2,foyer[0]);
windows(north(-80.33,-53.119,25.643),-1.867,first,12,2,foyer[2]);
windows(east(25.643,45.432,-53.119),gallery+.057,first,7,2,foyer[0]);
for(const v of [22.791,33.846,44.754])column(-82.75,v,-4.597,first,.367);
for(const a of [-76.29,-69.227,-59.136])column(a,22.796,-2.897,first,.35);
const wing=rect(-83.648,-52.259,21.427,46.304);
prism(b,wing,first,shellTop-.37,pewter,{bottom:true,roofHex:ash});
solid(wing,shellTop-.37,first);
panels(wing,f=>{
  for(const [a,d] of [[first,first+.478],[bridge-.296,bridge+1.694],[band-.081,band+2.074]])
    panel(f,a,d,pearl);
  for(const [a,d,n] of [[first+.486,bridge-.305,3],[bridge+1.704,band-.093,2],[band+2.085,shellTop-.402,2]]){
    windows(f,a,d,ceil(f.L/2.743),n,foyer[n-2],.041);
  }
});
mass(-83.648,-52.259,21.427,46.304,-3.814,shellTop,glassBlue);
const pass=rect(-52.322,-7.219,26.318,45.983);
prism(b,pass,bridge,shellTop-1.137,slate,{bottom:true,roofHex:ash});
solid(pass,shellTop-1.137,bridge);
mass(-52.322,-7.219,26.318,45.983,bridge,shellTop-1.137,slate);
for(const f of [south(-52.322,-7.219,45.983),north(-52.322,-7.219,26.318)]){
  panel(f,bridge,bridge+1.459,pearl);
  windows(f,bridge+1.478,band+.461,18,2,foyer[0]);
  panel(f,band+.474,shellTop-1.14,pearl);
  rib(b,f,1.137,1.483,bridge+.134,shellTop-1.198,.019,.436,steel);
}
for(let i=0;i<21;i++){
  const u=-52.149+2.203*i;
  quad(tile(u,u+.092,26.387,45.916,bridge-.018).reverse(),ink);
  if(i%2===0){
    for(const v of [28.827,34.287,39.747,44.016])
      lit(tile(u+.144,u+.471,v-.326,v+.326,bridge-.031).reverse(),'warm');
  }
}
perimeter(rect(-11.221,2.909,23.854,46.899),skirt,entry+19.284,slate,dark);
mass(-11.221,2.909,23.854,46.899,-1.601,entry+19.284,slate);

// Projecting museum room. Its south face rests on round pillars. The
// return behind them is glazed all the way down to the doors.
const westRoom=rect(-51.449,-34.711,7.512,32.293);
prism(b,westRoom,first-.253,bridge+.061,slate,{bottom:true});
solid(westRoom,bridge+.061,first-.253);
const galleryV=28.142;
perimeter(rect(-51.357,-36.105,7.6,galleryV),skirt,first-.149,ink);
for(const f of [north(-51.449,-34.711,7.512),south(-51.449,-34.711,32.293)]){
  windows(f,first+.122,bridge-.448,8,2,foyer[1]);
  panel(f,first-.253,first+.107,dark);
  panel(f,bridge-.441,bridge-.006,dark);
}
const roomEast=east(7.512,32.293,-34.711);
panel(roomEast,first-.22,bridge-.033,dark);
for(let i=0;i<13;i++){
  const t=.637+1.866*i,y=first+.367+(i%3)*.846;
  quad(face(roomEast,t,t+.541,y,y+2.541,.083),ink);
  lit(face(roomEast,t+.064,t+.465,y+.071,y+2.428,.094),i%3?'frost':'warm');
}
for(const a of [-50.157,-43.871,-35.697])column(a,31.471,gallery,first,.384);
for(const v of [9.3,16.697,24.159])column(-35.697,v,gallery,first,.451);
entranceBay(south(-47.324,-40.418,galleryV),gallery,first-.251,2);
windows(south(-51.357,-47.324,galleryV),gallery+.041,first-.268,2,2,foyer[1]);
windows(south(-40.418,-36.105,galleryV),gallery+.041,first-.268,2,2,foyer[1]);
windows(east(7.603,galleryV,-36.105),gallery+.044,first-.272,8,2,foyer[2]);
const galleryLights=Array.from({length:7},(_,i)=>-50.244+i*2.337);
for(const a of galleryLights)lit(tile(a,a+.387,29.142,29.641,first-.284).reverse(),'warm');
mass(-51.449,-34.711,7.512,32.293,gallery-.641,bridge,steel);


// The long metal roof rolls down towards the parking side. At the
// end of the bridge the last two purlins are exposed to the sky.
{
  const shell=(u,v)=>23.724-.027*(u+84)+.066*(46-v)-.0028*(v-29)**2+
    2.256*sin(PI*(u+85)/78);
  const westEdge=-85.706,width=75.542;
  const point=(i,j,h=0)=>{
    const u=westEdge+width*i/17;
    const v=18.482+31.212*j/7+.92*sin(i*PI/17);
    return [u,shell(u,v)+h,v];
  };
  const rim=(a,d)=>quad([point(...d,-.499),point(...a,-.499),point(...a),point(...d)],pale);
  for(let i=0;i<17;i++)for(let j=0;j<7;j++){
    if(i>=14&&j>=2&&j<=4)continue;
    const corners=h=>[point(i,j+1,h),point(i+1,j+1,h),point(i+1,j,h),point(i,j,h)];
    roofSkin(corners(0));
    quad(corners(-.499).reverse(),pewter);
    if(j===0||i>=14&&j===5)rim([i,j],[i+1,j]);
    if(j===6||i>=14&&j===1)rim([i+1,j+1],[i,j+1]);
    if(i===0)rim([i,j+1],[i,j]);
    if(i===16||i===13&&j>=2&&j<=4)rim([i+1,j],[i+1,j+1]);
  }
  for(const i of [14.18,15.45,16.68]){
    const [u,y]=point(i,4);
    const [,,a]=point(i,1),[,,d]=point(i,6);
    box(u-.227,u+.227,y-.967,y-.482,a,d,pale);
  }
  for(const i of [1.557,6.72,9.243,13.488,16.544]){
    const [u]=point(i,1);
    for(const v of [26.779,44.218]){
      const y=i<7?shellTop-.454:shellTop-1.232;
      box(u-.443,u+.443,y,shell(u,v)-.389,v-.355,v+.355,steel);
    }
  }
  for(const j of [2.118,4.886]){
    for(const [a,d]of [[14.18,15.45],[15.45,16.68]]){
      const [p,y,s]=point(a,j),[q,h,t]=point(d,j);
      const bottom=shellTop-1.184;
      rod([p,y-.861,s],[q,h-.861,t],.128,pale);
      rod([p,bottom,s],[q,h-.89,t],.097,pewter);
      rod([p,y-.89,s],[q,bottom,t],.097,pewter);
    }
  }
  // The visible edges overhang the wall, so the walking camera also
  // sees the strip of soffit outside the collision shape.
  viewWalls.push([westEdge,westEdge+width,18.482,50.626,20.082,26.925]);
}

// Both sides of the small hall are curved. The outer arc faces the main
// foyer, the shorter inner arc encloses the outdoor performance space.
const flank=i=>bend(-69.778+65.258*i/10,42.798);
const inside=i=>court(-78.472+69.41*i/10,24.31);
const crescent=[...march(10,t=>flank(t*10)),...march(10,t=>inside(10-10*t))];
const balcony=2.294,brow=8.58;
prism(b,crescent,skirt,brow,stone,{roofHex:pewter});
solid(crescent,brow);
for(let i=0;i<10;i++){
  const outer=wallFrame(flank(i),flank(i+1)),inward=wallFrame(inside(i+1),inside(i));
  for(const f of [outer,inward]){
    panel(f,-6.824,balcony,granite,5);
    foyer[2](face(f,.001,f.L-.001,balcony+.012,brow-1.123,.038));
    rib(b,f,0,f.L,brow-1.11,brow-.034,-.034,.087,stone,{ends:false});
    for(let j=0;j<2;j++){
      const d=j*f.L*.5;
      rib(b,f,d-.047,d+.047,balcony+.007,brow-1.123,-.01,.132,pewter);
    }
    rib(b,f,.012,f.L-.012,balcony+2.172,balcony+2.238,.023,.116,steel,{ends:false});
  }
  const m=inward.L*.5;
  rib(b,inward,m-.336,m+.336,-1.595,1.087,-.021,.09,ink);
  lit(face(inward,m-.288,m+.288,-1.538,1.017,.104),i%3?'frost':'lobby');
  const a=inside(i),d=inside(i+1);
  rod([a[0],brow+.682,a[1]],[d[0],brow+.682,d[1]],.027,steel);
  rod([a[0],brow,a[1]],[a[0],brow+.682,a[1]],.034,steel);
}
const lowFace=wallFrame(inside(0),flank(0));
panel(lowFace,-1.672,balcony,granite);
windows(lowFace,balcony,brow-1.102,6,2,foyer[2],.063);
const slice=(f,a,d)=>({L:d-a,at:(t,y,e)=>f.at(t+a,y,e)});
entranceBay(slice(lowFace,5.241,12.649),-6.474,-1.723,3);
for(const f of [slice(lowFace,0,5.241),slice(lowFace,12.649,lowFace.L)])
  windows(f,-6.284,-1.733,3,2,foyer[2]);
const join=wallFrame(flank(10),inside(10));
panel(join,-4.644,brow,granite);
perimeter(rect(-63.937,-50.616,16.092,23.014),skirt,brow-.172,stone,granite);
for(let i=0;i<5;i++){
  const a=inside(i*2+1),d=flank(i*2+1),angle=atan2(a[1]-d[1],d[0]-a[0]);
  far.push(farBox((a[0]+d[0])/2,(a[1]+d[1])/2,hypot(a[0]-d[0],a[1]-d[1]),8.46,
    -6.577,brow+6.577,'#857b79',ry,angle));
}

// Use the same pale stone as the gallery. Cut along complete groups
// of six courses so the joints follow each change of pitch without
// stretching a single patch from the door all the way to the road.
function apronStone(vertices){
  function clip(points,height,sign){
    const inside=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],d=points[(i+1)%points.length];
      const first=a[4]-height,last=d[4]-height;
      if(first*sign>=0)inside.push(a);
      if(first*last<0){
        const t=first/(first-last);
        inside.push([...a.slice(0,4).map((v,j)=>v+t*(d[j]-v)),height]);
      }
    }
    return inside;
  }
  const courses=vertices.map(p=>p[4]);
  for(let j=floor(min(...courses));j<max(...courses);j++){
    const strip=clip(clip(vertices,j,1),j+1,-1);
    for(let i=2;i<strip.length;i++){
      const face=[strip[0],strip[i-1],strip[i]];
      const [p,q,r]=face.map(pt=>pt.slice(0,3));
      if(!b.pushTri(BUCKET.WATER,p,q,r,0xffffff))throw Error('Degenerate paving stone');
      for(const [,,,u,v] of face)skin.uv.push((2.5+240*u)/512,(34.5+96*(v-j))/512);
    }
  }
}
// Each paving triangle supplies its own walking plane. The outside
// edge follows the falling ground instead of ending at a vertical lip.
function slope(P,Y,c,courses){
  const triangles=P.length===3?[[0,1,2]]:[[0,1,2],[0,2,3]];
  for(const [i,j,k]of triangles){
    const [x,z]=P[i],p=P[j][0]-x,q=P[j][1]-z,r=P[k][0]-x,t=P[k][1]-z;
    const m=p*t-q*r;
    const a=((Y[j]-Y[i])*t-(Y[k]-Y[i])*q)/m,d=((Y[k]-Y[i])*p-(Y[j]-Y[i])*r)/m;
    plane([P[i],P[j],P[k]],Y[i]-a*x-d*z,a,d);
    const pt=l=>[P[l][0],Y[l],P[l][1]];
    const order=[i,m>0?k:j,m>0?j:k];
    if(courses)apronStone(order.map(n=>[...pt(n),n===1||n===2?1:0,courses[n]]));
    else b.pushTri(0,...order.map(pt),c);
  }
}
function retain([x,v],y,[u,w],h){
  quad([[x,skirt,v],[x,y,v],[u,h,w],[u,skirt,w]],pewter);
}
const depth=[12.192,16.562,19.881,26.941,30.194,27.81,19.44,13.03,9.25,5.96,
  4.19,3.43,2.674,3.46,4.617,5.126,6.935];
const low=[-2.621,-3.275,-5.186,-7.119,-9.508,-9.873,-8.713,-7.814,-7.121,-6.683,
  -6.428,-6.365,-6.239,-5.967,-5.674,-4.988,-4.661];
// A shallow landing keeps ten courses of paving above the turf on
// the tree side. Meet the existing slopes at both ends of the landing.
const landingWidth=10*courtDepth/6;
const tie=i=>entry+(low[i]-entry)*landingWidth/depth[i];
const landing=[tie(0),.241,.201,.168,-.25,tie(5)];
const nearEdge=i=>({p:pavement(i),y:entry,v:1-taper(i)});
const landingEdge=i=>({p:rim(i,wideR+landingWidth),y:landing[i],v:1+landingWidth/courtDepth});
const farEdge=i=>({p:rim(i,wideR+depth[i]),y:low[i],v:1+depth[i]/courtDepth});
for(let i=0;i<16;i++){
  const rows=i+1<landing.length?[nearEdge,landingEdge,farEdge]:[nearEdge,farEdge];
  for(let j=1;j<rows.length;j++){
    const inner=rows[j-1],outer=rows[j];
    const P=[inner(i),inner(i+1),outer(i+1),outer(i)];
    slope(P.map(v=>v.p),P.map(v=>v.y),null,P.map(v=>v.v));
  }
}
const opened=pavement(0);
retain(rim(16,wideR+depth[16]),low[16],pavement(16),entry);
retain(pavement(16),entry,rim(16,doorR-.091),entry);
retain(opened,entry,rim(0,wideR+depth[0]),low[0]);
slope([opened,rim(0,doorR),[-24.202,19.463],[-34.689,19.463]],
  [entry,entry,gallery,gallery],walkway);
// Use the last strip below the door textures for the footprint of
// the seven soffit lights. Keep the landing on one continuous plane.
const galleryFloor=sample(2,499,254,12,(i,j)=>{
  const u=-53.271+42.081*clamp((i-1)/251),v=19.463+27.493*clamp((j-1)/9);
  let light=0;
  for(const a of galleryLights)
    light+=1/(1+((u-a-.1935)**2+(v-29.3915)**2)*.104)**2;
  const shade=clamp(1-max(0,abs(v-29.3915)-2)/5)*clamp(min(u+53.271,-34.711-u)/2.1);
  return [[193,192,187].map(c=>c-36*shade),[54*light,43*light,28*light]];
});
plane(rect(-53.271,-11.19,19.463,46.956),gallery);
galleryFloor(tile(-53.271,-11.19,19.463,46.956,gallery));
grade(-53.271,-34.689,7.561,19.463,gallery,walkway);
// The oblique lobby and the straight gallery leave a narrow V. Meet
// the slope at the corner so a step across the join has a floor.
{
  const end=[-34.689,19.463],corner=[-34.689,7.561],back=[-53.271,7.561];
  const t=(corner[1]-opened[1])/(end[1]-opened[1]);
  const meet=[opened[0]+t*(end[0]-opened[0]),corner[1]],y=entry+t*(gallery-entry);
  slope([corner,meet,end],[gallery,y,gallery],walkway);
  retain([back[0],31.418],gallery,back,gallery);
  retain(back,gallery,corner,gallery);
  retain(corner,gallery,meet,y);
  retain(meet,y,opened,entry);
}
grade(-24.202,-11.19,7.361,19.463,gallery,walkway);
const stair=-51.946,across=-20.481,head=46.956,going=.367,rise=.151;
// The shallow treads catch light from the cheeks and from the two
// central rails. Keep a darker joint behind each pale front edge.
const rails=[stair-.121,-39.127,-23.729,across+.121];
const treadStone=sample(258,499,252,12,(i,j)=>{
  const u=stair+(across-stair)*clamp((i-1)/249),t=clamp((j-1)/9);
  const r=min(...rails.map(a=>abs(u-a)));
  const tone=t<.1?-23:t>.85?29:0;
  const glow=86*(1-.24*t)/(1+(r*.82)**2)+12*t**3;
  return [[182+tone,167+tone,167+tone],[glow,.79*glow,.51*glow]];
});
let foot=head;
for(let j=1;j<=10;j++){
  const v=head+(j-1)*going,w=v+going,y=gallery-j*rise;
  plane(rect(stair,across,v,w),y);
  treadStone(tile(stair,across,v,w,y));
  quad(face(south(stair,across,v),0,across-stair,y,y+rise,0),ash);
  quad(face(south(stair,across,v),0,across-stair,y+rise-.031,y+rise,.009),pale);
  foot=w;
}
const bottom=gallery-10*rise;
grade(stair,across,foot,64.626,[bottom,bottom,-7.073,-8.926],walkway);
for(const [a,d,y,z]of [[-63.28,stair,-2.998,-9.556],[across,-11.195,-1.21,-6.891]]){
  const left=a===across;
  grade(a,d,head,foot,[gallery,gallery,left?y:bottom,left?bottom:y],pewter);
  grade(a,d,foot,64.626,left?[bottom,y,z,-7.073]:[y,bottom,-8.926,z],pewter);
  const u=left?d:a;
  if(left){
    retain([u,head],gallery,[u,foot],y);
    retain([u,foot],y,[u,64.626],z);
  }else{
    retain([u,64.626],z,[u,foot],y);
    retain([u,foot],y,[u,head],gallery);
  }
}
grade(-63.28,-53.271,31.418,head,[-1.492,gallery,gallery,gallery],ash);
retain([-63.28,head],gallery,[-63.28,31.418],-1.492);

// A low return at each end supports the stone cheeks. The handrails
// continue across the landing where the last tread meets the pavement.
for(const u of [stair-.117,across+.117]){
  const a=u-.229,d=u+.229;
  box(a+.024,d-.024,-4.987,gallery+.167,head-1.442,head+.051,ash);
  for(let j=0;j<10;j++){
    const v=head+j*going,y=gallery-j*rise;
    box(a,d,-4.462,y+.132,v,v+going,pewter);
    box(a-.022,d+.022,y+.132,y+.195,v,v+going,pale);
    if(j%2===0)lit(face(south(a,d,v),.119,.331,y+.039,y+.092,.013),'warm');
  }
  block(a,d,head-1.442,foot,gallery+.506);
}
for(const u of rails){
  const y=gallery+.984;
  for(let j=0;j<=10;j+=2){
    const z=head+j*going;
    rod([u,y-1.217-j*rise,z],[u,y-j*rise,z],.041,steel);
    if(u>stair&&u<across&&j<10){
      const low=gallery+.205-j*rise;
      box(u-.062,u+.062,low,low+.126,z-.057,z+.058,steel);
      lit(face(south(u-.049,u+.049,z+.061),0,.098,low+.026,low+.079,0),'warm');
    }
  }
  for(const h of [y,y-.372]){
    rod([u,h,head-.537],[u,h,head],.052,pewter);
    rod([u,h,head],[u,h-10*rise,foot],.052,pewter);
    rod([u,h-10*rise,foot],[u,h-10*rise,foot+.554],.052,pewter);
  }
  block(u-.067,u+.067,head-.554,foot+.554,y+.064);
}

// The stone border beneath the west gallery steps down to the drive.
// A narrow planting strip fills the space between the glazing and ramp.
for(const [u,a,d,y]of [[-71.562,-79.381,-63.731,-.378],[-57.773,-62.556,-53.841,.971]]){
  const p=rect(a,d,47.327,49.691);
  prism(b,p,-6.77,y,ash,{roofHex:pewter});
  flat(b,rect(a+.173,d-.173,47.463,49.512),y+.036,0x644c3a);
  solid(p,y+.45);
  const count=round((d-a)/1.28);
  for(let i=0;i<count;i++){
    const x=a+(i+.5)*(d-a)/count;
    leaves(x,y+.387,48.326,.812,.481+rand()*.311,i%2?0x4e6739:0x6b7f45);
  }
  sapling(u,48.578,y,1.033);
  solid(ellipse(u,48.578,.529,.529,8),y+3.183);
}

// Outdoor performance space in the crook of the small hall.
const stage=-4.314,seat=radial(-76.713,4.683);
const orchestra=rect(-84.406,-69.146,.018,12.472);
prism(b,orchestra,-9.181,stage,ash,{roofHex:walkway});
plane(orchestra,stage);
grade(-91.427,-84.406,.018,12.472,[-10.792,stage,stage,-8.075],walkway);
// The timber stage needs a visible rim next to the paving. Each board
// follows the elliptical outline right up to the joint with its neighbour.
function stageDeck(cx,cz,rx,rz,y){
  const section=t=>{
    const z=cz+rz*(2*t-1),q=rx*2*Math.sqrt(t*(1-t));
    return [[cx-q,z],[cx+q,z]];
  };
  const side=(a,d)=>quad([[a[0],y,a[1]],[d[0],y,d[1]],
    [d[0],y+.043,d[1]],[a[0],y+.043,a[1]]],0x683924);
  function span(a,d,color){
    const [p,q]=section(a),[r,s]=section(d);
    const top=a===0?[p,s,r]:d===1?[p,q,r]:[p,q,s,r];
    flat(b,top,y+.043,color);
    side(s,q);
    side(p,r);
  }
  const tones=[0xa46442,0xaf7251,0x995d40,0xa26442,0xac6946];
  for(let i=0;i<32;i++){
    const a=i/32,d=(i+1)/32,end=i===31?1:d-.002;
    span(a,end,tones[(i*3)%tones.length]);
    if(i<31)span(end,d,0x643c2c);
  }
}
stageDeck(-76.713,4.683,4.094,3.184,stage);
for(let i=0;i<6;i++){
  const a=7.624+i*1.284,d=a+1.284,y=stage+(i+1)*.322;
  const edge=m=>38.317+(159.653-38.317)*m;
  const row=[...march(14,t=>seat(edge(t),d)),...march(14,t=>seat(edge(1-t),a))];
  prism(b,row,-9.392+i*.072,y,0x988778,{roofHex:0xbfad95});
  for(let j=0;j<14;j++){
    const v=edge(j/14),w=edge((j+1)/14);
    const P=[seat(v,d),seat(w,d),seat(w,a),seat(v,a)];
    plane(P,y);
    // Two half-height steps interrupt each seating row. Keep the
    // boards off the aisles and end each step at the next radial edge.
    if(j===3||j===8||j===10){
      const mid=[seat(v,a-.642),seat(w,a-.642),seat(w,a),seat(v,a)];
      prism(b,mid,y-.398,y-.161,0xa89888,{roofHex:walkway});
      plane(mid,y-.161);
    }else{
      const plank=[seat(v+.054,a+.026),seat(v+.054,a+.379),
        seat(w-.054,a+.379),seat(w-.054,a+.026)];
      prism(b,plank,y-.012,y+.038,0x774531,{roofHex:0x83513a});
      if(i%2===0&&j%2===0){
        const f=wallFrame(seat(w,a),seat(v,a)),mid=f.L/2;
        lit(face(f,mid-.094,mid+.094,y-.227,y-.14,.036),'warm');
      }
    }
  }
}
// A planted border retains the upper tier and carries the three
// saplings along the outer edge of the outdoor seating.
{
  const edge=t=>51.27+87.58*t;
  const base=[...march(10,t=>seat(edge(t),17.569)),...march(10,t=>seat(edge(1-t),15.311))];
  prism(b,base,-8.147,stage+2.011,0x92857a,{roofHex:0x5c6a41});
  for(let i=0;i<10;i++){
    const a=edge(i/10),d=edge((i+1)/10);
    plane([seat(a,15.311),seat(a,17.569),seat(d,17.569),seat(d,15.311)],stage+2.011);
  }
  for(const [angle,s]of [[65.44,.953],[106.54,.884],[132.743,.942]]){
    const [u,v]=seat(angle,16.447),y=stage+2.013;
    solid(ellipse(u,v,.617,.617,8),y+3.5);
    sapling(u,v,y,s);
  }
}
paving(rect(-82.476,-76.547,-21.736,-3.483),-6.474,walkway);
slope([[-89.684,-21.736],[-82.476,-21.736],[-82.476,-3.483],[-92.287,-3.483]],
  [-13.176,-6.474,-6.474,-10.837],ash);

// The west door also reaches the stage by a short flight without a
// jump across the gap between the two plinths.
const westStart=-3.483,westEnd=.018,delta=(westEnd-westStart)/13;
const treadRise=(stage+6.474)/13;
for(let i=0;i<13;i++){
  const v=westStart+i*delta,y=-6.474+(i+1)*treadRise;
  const a=-82.476,d=-79.781;
  paving(rect(a,d,v,v+delta),y,walkway);
  retain([d,v],y,[d,v+delta],y);
  quad(face(north(a,d,v),0,d-a,y-treadRise,y,0),ash);
}
// Both graded triangles meet the same two corners as the stage apron.
// Keep the rail entirely outside the walking line on the narrow stair.
const cornerY=-6.474-(84.406-82.476)*(10.837-6.474)/(92.287-82.476);
slope([[-92.287,westStart],[-84.406,westStart],[-84.406,westEnd],[-91.427,westEnd]],
  [-10.837,cornerY,stage,-10.792],ash);
grade(-84.406,-82.476,westStart,westEnd,[cornerY,-6.474,stage,stage],pewter);
{
  const u=-82.927;
  for(let i=0;i<13;i++){
    const v=westStart+i*delta,y=-6.474+(i+1)*treadRise;
    box(u-.139,u+.139,-8.326,y+.173,v,v+delta,pewter);
    if(i%3===0){
      rod([u,y+.091,v+.062],[u,y+.995,v+.062],.047,steel);
      lit(face(north(u-.139,u+.139,v),.042,.236,y+.021,y+.116,.012),'warm');
    }
  }
  rod([u,-5.38,westStart-.162],[u,stage+1.148,westEnd+.185],.05,pale);
  block(u-.139,u+.139,westStart,westEnd,stage+1.15);
}

for(const [a,d,y,h,v]of [[-89.684,-82.476,-13.176,-6.474,-21.736],
  [-82.476,-76.547,-6.474,-6.474,-21.736]]){
  retain([a,v],y,[d,v],h);
}
retain([-76.547,-21.736],-6.474,[-76.547,westStart],-6.474);

await writeOffice({id,name,title:'Cheonan Arts Center',gu:'충남 천안시 동남구',
  x,z,ry,top,deck:entry,dem:122.8,groundOffset:[4,-2,0],plan,coll,plat,viewColl,viewWalls,far,
  treeOffset:[0,0],treeRadius:20.523,excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),radius:128,...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Curved lobby, stage house, gallery, bridge and outdoor seating generated by scripts/gen-cheonan-arts-center.mjs. OpenStreetMap contributors (ODbL), way 1144336892. Estimated levels, roof, facade, lighting and approach. See audit/regional-landmarks/cheonan-arts-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-22.12,-11.731,23.836,'로비'],[-14.328,-34.411,22.38,'대공연장'],[3.58,-52.17,19.983,'기둥'],
  [21.28,-65.37,16.94,'진입로'],[39.03,-76.324,17.814,'북단'],[53.21,-84.73,13.46,'끝벽'],
  [23.814,-28.113,21.82,'무대'],[8.111,-30.333,19.379,'객석'],
  [20.334,-1.139,21.934,'조명'],[43.535,-7.684,20.14,'측벽'],[45.31,13.841,17.473,'후문'],
  [25.34,20.332,22.464,'분장실'],[7.77,29.733,20.983,'하역장'],[-12.112,23.718,19.71,'연결동'],
  [-36.023,10.384,23.523,'통로'],[-39.758,32.351,21.552,'미술관'],[-33.469,53.753,20.838,'계단'],
  [-14.46,44.318,15.693,'계단참'],[-59.522,29.145,20.442,'서관'],[-75.419,34.381,19.273,'문화센터'],
  [-57.474,49.689,16.937,'서측'],[-75.622,7.636,19.918,'야외공연장'],[-60.331,-5.374,17.7,'소공연장'],
  [-76.536,-12.048,16.755,'아래층'],[-39.914,-21.591,15.818,'광장']
]);
