// Dangjin City Hall. OpenStreetMap contributors (ODbL), way 1079657962.
// The chamber, piers, ground levels and folds in the glazing are estimates.
// In this frame +v points east across the public garden, +u points north.
import {addBlob,addBox,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,lathe,letters,outward,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {sin,cos,PI,round,min,max,hypot,floor,ceil}=Math;
const id='dangjin-city-hall',name='당진시청',ry=PI/2,x=-29302,z=75088;
const rng=mulberry32(1079657962);
const skin=civicGlass({seed:3656151978,base:[16,70,121],occupancy:.26,rough:.22,metal:.28,
  amber:[[14,65,153],[59,139,246]]});
const {b,lit,setPixel,paint,entrance,channelLetters}=skin;
const {grade,plat,project}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[],far=[];
const deck=1.46,skirt=-17.746,lobby=deck+5.171,soffit=deck+11.436;
const storey=4.659,roof=soffit+storey*6,top=47.619;
const stone=0xd9c9ad,pale=0xf0dfc5,ochre=0xb0a184,ivory=0xe5e3dd;
const seam=0x969798,steel=0xaeb8c5,silver=0xc4c9cc,iron=0x4a515e;
const ink=0x182e4c,blue=0x375b82,navy=0x173761,cyan=0x789db7;
const grey=0xb7b0a5,cream=0xd7ccbb,brick=0xbd8172;
const quad=(p,c)=>b.pushQuad(0,...p,c);
const box=(...a)=>addBox(b,...a);
const bar=(p,q,r,c)=>addStrut(b,p,q,r,c);
const panel=(f,a,d,y,h,t)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
const slab=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
const front=(a,d,v)=>wallFrame([d,v],[a,v]);
const point=(f,u,t=0)=>{
  const [a,,v]=f.at(u,0,t);
  return [a,v];
};
function wall(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
function mass(P,y,h,c,cap=grey){
  prism(b,P,y,h,c,{bottom:y>skirt,roofHex:cap});
  wall(P,h,y===skirt?undefined:y);
}
function strip(f,a,d,y,h,p,q,c){
  rib(b,f,a,d,y,h,p,q,c,{under:y>skirt});
  wall([point(f,a,p),point(f,d,p),point(f,d,q),point(f,a,q)],h,y===skirt?undefined:y);
}
function skyline(u,d,v,w,y,h,c){
  far.push(farBox((u+d)/2,(v+w)/2,d-u,w-v,y,h-y,c,ry));
}

// The north end crosses the 75 km terrain boundary. Repeat every
// shared vertex on both tiles. Blend the two courts into the rising
// park, leaving the surrounding roads and the lower car park alone.
// Rows are design elevations, 40 m apart from west to east. Each row
// runs south to north. The coarser offline ground is already level.
{
  const rows=[],level=43.6;
  const banks=[
    [22,22,27,32,37,40,42],
    [22,23,30,35,41,46,51],
    [29,31,34,38,44,50,56],
    [33,36,39,42,47,53,60],
    [40,42,45,48,52,58,62],
    [48,52,54,54,60,66,69],
    [52,55,55,55,61,66,69],
  ];
  for(const tile of [74,75]){
    const q=(tile===74?101:3)*105+72,cells=[];
    for(let j=0;j<105;j++)for(let i=62;i<=84;i++){
      const u=z-(tile*1000+(j-2)*10),v=-30000+(i-2)*10-x;
      if(u < -122||u>118)continue;
      const a=(u+122)/40,d=(v+98)/40,k=min(5,floor(a)),l=floor(d);
      const along=row=>row[k]+(row[k+1]-row[k])*(a-k);
      const bank=along(banks[l])*(1-d+l)+along(banks[l+1])*(d-l)-level;
      const west=hypot(max(0,-58-u,u-67),max(0,-28-v,v-18));
      const east=hypot(max(0,-34-u,u-26),max(0,v-83,-2-v));
      const run=min(west,east);
      if(run>62)continue;
      const court=.004*v+.005*u-.104*min(29,max(0,-31-u))-.108*min(14,max(0,-18-v));
      const y=court+max(-.286*run,min(.364*run,bank-court));
      cells.push([j*105+i-q,round(y*10)]);
    }
    rows.push([-30,tile,q,cells,true,[],[],level]);
  }
  writeLandmarkPads(rows);
}

// Six storeys of curtain wall. Reflection runs across the mullions.
// Rows at the base have deeper shadows under the projecting lip.
// Several workstations share a blind and a pool of light at night.
for(let j=0;j<6;j++)for(let i=0;i<42;i++){
  const shade=round(3+11*rng()),glass=5*rng(),room=floor((i+2*j)/4);
  const on=(room*17+j*31)%13<4||rng()<.134;
  const colour=(room+j)%3===2?[171,205,240]:[250,204,144];
  for(let v=0;v<40;v++)for(let u=0;u<12;u++){
    const a=i*12+u,t=(5-j)*40+v;
    const rail=v===30||v===18,frame=!u||!v||u===11&&v<7;
    const sky=17*cos(.013*a+.002*t)+7*sin(.043*a-.005*t);
    const tint=sky+glass+24-v*.529-t*.118+(v<shade?13-4*(v%2):0);
    let day=[18+tint*.44,73+tint,118+1.15*tint],night=[2,5,14];
    if(on&&v>4&&v<32)night=colour.map(k=>k*(v<shade?.34:v<12?.85:v>27?.35:.63));
    if(rail||frame||v>31){
      const h=frame?0:rail?13:9+tint*.56;
      day=[11+h*.41,36+h*.79,59+h];
      night=[1,4,9];
    }
    setPixel(4+a,34+j*40+v,day,night);
  }
}
// Sandstone courses and long strips of darker glass beneath the offices.
for(let i=0;i<500;i++)for(let j=0;j<68;j++){
  const a=i/25|0,c=j/17|0,shade=2.1*sin(a*5.65+c*1.42)+1.6*rng();
  const t=shade-(i%25&&j%17?0:22);
  setPixel(i+4,j+280,[224+t,210+t,186+t],[0,0,0]);
}
for(let i=0;i<32;i++)for(let j=0;j<3;j++){
  const light=rng()<.36,reflect=7+rng()*9;
  for(let v=0;v<33;v++)for(let u=0;u<15;u++){
    const k=reflect+11*cos(.617*i+.04*v)+12*(v<9)+4*sin(v*.534);
    const day=[15+k*.52,57+k,92+k],night=light?[172,163,143]:[3,6,10];
    const bar=!u||!v||v===32||v===24;
    setPixel(6+i*15+u,355+j*33+v,bar?[26,53,71]:day,bar?[0,0,0]:night);
  }
}
const gates=[0,1].map(slot=>entrance({left:2+slot*129,top:468,slot,leaves:4,glow:.91}));
function pane(f,a,d,y,h,n,rows=1,t=.048){
  const i=floor((33-n)*rng()),j=floor((4-rows)*rng());
  paint(panel(f,a,d,y,h,t),6+15*i,5+15*(i+n),355+33*j,354+33*(j+rows));
}
function clad(f,y,h,t=.017){
  const n=ceil(f.L/21.561),m=ceil((h-y)/3.992);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)
    paint(panel(f,f.L*i/n,f.L*(i+1)/n,y+(h-y)*j/m,y+(h-y)*(j+1)/m,t),4,503,280,347);
}
function doorway(f,slot){
  const [a,v]=point(f,f.L),[d]=point(f,0),width=f.L/4;
  // The transom over the main entrance continues up to the canopy.
  const head=slot===0?deck+4.371:deck+3.394;
  viewWalls.push([a-.061,d+.061,v+.009,v+.273,deck+.014,head]);
  strip(f,-.041,f.L+.041,skirt,deck+3.307,-.085,.057,ink);
  for(let i=0;i<4;i++){
    const p=i*width,s=p+width,w=i%2?p+.149:s-.149;
    gates[slot](panel(f,p+.047,s-.047,deck+.027,deck+2.867,.098),i);
    rib(b,f,w-.029,w+.029,deck+.848,deck+1.923,.117,.219,steel);
    quad(panel(f,p+.048,s-.048,deck+1.274,deck+1.329,.129),silver);
    quad(panel(f,p+.042,s-.042,deck+.072,deck+.173,.139),seam);
  }
  for(let i=0;i<=4;i++)
    rib(b,f,i*width-.043,i*width+.043,deck+.015,deck+2.91,.057,.162,steel);
  rib(b,f,-.042,f.L+.042,deck+2.912,deck+3.313,.027,.246,iron);
  lit(panel(f,.116,f.L-.116,deck+3.1,deck+3.163,.265),'warm');
}

// The glazed bar is widest at the third office floor. Each station
// gives the plan of one fold: along the building, rear edge, front edge.
// The two vertical creases lean in opposite directions as they rise.
const stations=[[-73.698,-35.645,-9.529],[-62.117,-37.363,-6.751],
  [-49.26,-34.947,-3.694],[-33.922,-31.572,.712],[-15.973,-30.92,6.461],
  [1.521,-29.957,11.901],[19.473,-28.721,8.215],[37.328,-27.18,4.519],
  [53.904,-26.148,1.427],[69.031,-27.078,.558],[86.033,-26.992,-1.216]];
const last=stations.length-1,spread=[-1.714,-.667,.545,1.529,.553,-.626,-1.984];
function corner(i,k,side,t=0){
  const [u,v,w]=stations[i],s=spread[k];
  const taper=(i/last-.5)*2.089*(s-1.529);
  const lean=(k-3)*(i===2?-1.883:i===7?.592:0);
  return [u+taper+lean,side>0?w+s+t:v-s*.33-t];
}
function outline(k){
  const row=side=>stations.map((_,i)=>corner(i,k,side));
  return [...row(-1),...row(1).reverse()];
}
flat(b,outline(0),soffit,iron,{up:false});
flat(b,outline(6),roof,grey);
wall(outline(3),roof,soffit);
const blend=(a,b,f)=>a+(b-a)*f;
for(const side of [1,-1])for(let i=0;i<last;i++)for(let k=0;k<6;k++){
  const y=soffit+k*storey;
  const at=(s,h,t=0)=>{
    const a=corner(i,k,side,t),b=corner(i+1,k,side,t);
    const c=corner(i,k+1,side,t),d=corner(i+1,k+1,side,t);
    const p=w=>blend(blend(a[w],b[w],s),blend(c[w],d[w],s),h);
    return [p(0),y+storey*h,p(1)];
  };
  const edge=(a,d,p,q,t)=>{
    const l=side>0?a:d,r=a+d-l;
    return [at(l,p,t),at(r,p,t),at(r,q,t),at(l,q,t)];
  };
  const n=round((stations[i+1][0]-stations[i][0])/1.526);
  const first=(i*11+(side>0?0:17))%(42-n);
  paint(edge(0,1,0,1,0),4+first*12,3+(first+n)*12,34+(5-k)*40,73+(5-k)*40);
  // Alternate open glazing with a continuous horizontal sun blade.
  // The outer lip catches the sun from above and the road lights below.
  const depth=side>0?(k>=3?.864:k===2?.561:.285):.281;
  if(side>0&&k===1&&i>1&&i<6){
    quad(edge(0,1,.668,.834,.072),ink);
    quad(edge(0,1,.84,.872,.074),cyan);
  }
  quad(edge(0,1,.012,.162,.042),k%3?navy:blue);
  quad(edge(0,1,.152,.197,depth),k>=2?steel:cyan);
  const a=side===1?0:1,d=1-a;
  quad([at(a,.197,depth),at(d,.197,depth),at(d,.197,.015),at(a,.197,.015)],silver);
  quad([at(a,.152,.016),at(d,.152,.016),at(d,.152,depth),at(a,.152,depth)],iron);
  for(let j=1;j<n;j++){
    const u=j/n,w=.018/n;
    quad(edge(u-w,u+w,.177,.989,.047),side>0?blue:ink);
    if(side>0&&k>=3&&j%2===0)
      bar(at(u,.143,.142),at(u,.143,depth-.029),.035,steel);
  }
  // The last storey leans back from the road. Lay the strokes on
  // the same surface as the glass, across both faces of the fold.
  if(side>0&&k===5&&(i===4||i===5)){
    quad(edge(0,1,.271,.962,.128),navy);
    quad(edge(0,1,.259,.271,.146),silver);
    for(const [j,s]of [.264,.736].entries()){
      const lift=([u,v])=>at(s+u/17.6,.325+v/storey,.182);
      letters({pushQuad(_,a,d,c,e){lit([a,d,c,e].map(lift),'white');}},
        name[2*(i-4)+j],{y:0,h:2.487,depth:0,weight:.113});
    }
  }
  if(side>0&&k>=2&&k<5&&i>1&&i<7){
    for(let j=0;j<8;j++){
      const u=j/8+.009;
      quad(edge(u,u+.099,.824,.987,.084),ink);
    }
  }
  if(i===2||i===7||i===0||i===last-1){
    const u=i===last-1?1:0;
    bar(at(u,0,.107),at(u,1,.107),i===7?.273:.124,i===7?silver:steel);
  }
}
// The narrow, stepped silver trim at the north end turns a corner
// on its way up the folded glass. Follow the change of slope at each
// slab so the rail meets the mullions even where the upper floors lean.
{
  const joints=[[8.093,.424],[8.743,1],[8.911,1.852],[9,1.852],
    [9.35,1.852],[9.37,2],[9.417,2.534],[9.683,2.534],
    [9.683,3],[9.683,4],[9.683,5],[9.683,5.956]].map(([u,y])=>{
    const i=floor(u),k=floor(y);
    const a=corner(i,k,1),d=corner(i+1,k,1),p=corner(i,k+1,1),q=corner(i+1,k+1,1);
    const w=j=>blend(blend(a[j],d[j],u-i),blend(p[j],q[j],u-i),y-k);
    return [w(0),soffit+y*storey,w(1)+.062];
  });
  for(let i=1;i<joints.length;i++)bar(joints[i-1],joints[i],.106,silver);
}
for(const i of [0,last])for(let k=0;k<6;k++){
  const side=i?1:-1,y=soffit+k*storey;
  const p=(s,l)=>{
    const [u,v]=corner(i,k+l,s);
    return [u,y+storey*l,v];
  };
  const f=[p(side,0),p(-side,0),p(-side,1),p(side,1)];
  paint(f,111,301,34+(5-k)*40,73+(5-k)*40);
  bar(f[0],f[1],.096,steel);
}
// The eaves curve over two banks of roof plant. Stop the barrel
// roofs either side of the narrow access bridge at the high point.
for(const [a,d,v,w,h]of [[-41.713,33.019,-21.88,-1.076,2.611],[38.811,70.33,-21.507,-5.816,2.037]]){
  const pointAt=(u,i)=>{
    const angle=PI*i/16;
    return [u,roof-.059+h*sin(angle),(v+w)/2-(w-v)*.5*cos(angle)];
  };
  for(let i=0;i<16;i++){
    const A=pointAt(a,i),B=pointAt(d,i),C=pointAt(d,i+1),D=pointAt(a,i+1);
    quad([A,D,C,B],i%3===1?0xabb2bf:0xb8bfca);
    if(i>0){
      b.pushTri(0,pointAt(a,0),D,A,steel);
      b.pushTri(0,pointAt(d,0),B,C,steel);
    }
  }
  for(let u=a+1.423;u<d;u+=6.433)for(let i=0;i<16;i++){
    const seamAt=(w,j)=>{
      const [x,y,z]=pointAt(w,j);
      return [x,y+.043,z];
    };
    quad([seamAt(u,i),seamAt(u,i+1),seamAt(u+.084,i+1),seamAt(u+.084,i)],steel);
  }
}
for(let i=0;i<4;i++){
  const u=-63.446+i*4.921,v=-20.815;
  box(u-1.864,u+1.864,roof-.149,roof+1.321,v-3.104,v+3.104,steel);
  for(const k of [-1,1]){
    const P=ellipse(u,v+k*1.51,1.237,1.237,12);
    prism(b,P,roof+1.313,roof+1.541,iron);
    flat(b,ellipse(u,v+k*1.51,1.052,1.052,12),roof+1.568,ink);
  }
}
box(36.245,36.972,roof-.179,roof+1.342,-13.343,-12.58,steel);
bar([36.611,roof+.741,-12.932],[36.611,top-.194,-12.932],.094,silver);
for(let j=0;j<4;j++){
  const s=rect(36.452,36.773,-13.085,-12.779);
  const a=wallFrame(s[j],s[(j+1)%4]);
  lit(panel(a,.001,a.L-.001,top-.35,top,0),'red');
}
skyline(-71.296,-30.894,-34.113,-6.673,soffit,roof,'#28597d');
skyline(-30.946,38.174,-28.998,6.53,soffit,roof,'#2e658a');
skyline(38.122,84.554,-26.265,.417,soffit,roof,'#20446a');
skyline(-40.914,31.398,-21.255,-1.372,roof,roof+2.385,'#9ca8b2');
skyline(36.287,36.961,-13.278,-12.597,roof,top,'#bdc6cd');

// Long columns carry the projecting northern corner over the garden.
// The two low wings stop either side of a passage through to the west.
function pillar(u,v,r,y,h){
  mass(ellipse(u,v,r,r,16),y,h,ivory);
  prism(b,ellipse(u,v,r+.131,r+.131,16),h-.498,h-.019,seam);
}
for(const p of [[71.458,-6.772],[79.227,-8.371],[76.866,-20.448],[62.914,-22.478],
  [22.944,-21.748],[20.287,3.443],[7.769,-6.719],[11.722,-27.563],
  [-63.786,-15.361],[-61.829,-29.761]]){
  pillar(...p,.977,skirt,soffit+.061);
}
function slots(f,n,from,to,y,h){
  for(let i=0;i<n;i++){
    const a=from+(to-from)*i/n,d=a+(to-from)/n;
    const l=a+.411,r=d-.411;
    // A flush stone reveal behind two projecting jambs. Each jamb
    // closes an end of the sill, including the side seen along the wall.
    quad(panel(f,l-.212,r+.212,y-.136,h+.158,.036),ochre);
    pane(f,l,r,y,h,1,1,.094);
    for(const u of [l-.042,r-.032])
      rib(b,f,u,u+.074,y-.17,h+.14,.013,.361,pale);
    rib(b,f,l+.032,r-.032,y-.127,y,.018,.296,ivory,{ends:false});
  }
}
const core=rect(29.619,52.938,-25.533,5.063);
mass(core,skirt,soffit+.017,stone);
for(let i=0;i<4;i++){
  const f=wallFrame(core[i],core[(i+1)%4]);
  clad(f,deck-.435,soffit-.257);
  const n=round(f.L/2.674);
  for(const [y,h]of [[deck+.924,lobby-.361],[lobby+.926,soffit-1.219]])
    slots(f,n,.721,f.L-.729,y,h);
  rib(b,f,-.041,f.L+.037,soffit-.467,soffit-.175,-.174,.28,ivory);
}
skyline(29.65,52.881,-25.529,5.063,deck,soffit,'#dfceb3');

// Stone returns enclose the south lobby. Its front steps out under
// the eaves to a metal canopy, with the outer posts outside the doors.
const desk=-41.877,face=-6.566;
const mainLights=[],councilLights=[];
const lower=[[-58.262,-35.877],[-33.13,-30.634],[1.523,-29.387],[1.619,9.716],
  [-28.738,8.092],[-31.288,face],[-58.291,face]];
mass(lower,skirt,soffit+.012,stone);
for(const i of [0,1,2,4,6]){
  const f=wallFrame(lower[i],lower[(i+1)%lower.length]);
  clad(f,deck-6.266,soffit-.243);
  for(let j=0;j<2;j++){
    const y=(j?lobby:deck)+.907;
    const m=ceil(f.L/13.884);
    for(let k=0;k<m;k++){
      const a=k*f.L/m+.651,d=(k+1)*f.L/m-.678;
      pane(f,a,d,y,y+3.219,round((d-a)/1.317),1,.076);
      rib(b,f,a-.084,d+.085,y+3.231,y+3.447,-.056,.536,ivory);
      rib(b,f,a-.145,d+.135,y-.171,y-.01,-.047,.206,ochre);
    }
  }
  for(let j=1;j<6;j++){
    const y=deck-j*1.123;
    quad(panel(f,0,f.L,y,y+.074,.078),ochre);
  }
}
const office=front(-58.291,-31.288,face);
clad(office,deck-5.718,soffit-.112);
pane(office,1.076,office.L-1.108,lobby+.211,soffit-1.453,23,1,.065);
rib(b,office,.881,office.L-.886,lobby+.018,lobby+.199,.043,.337,iron);
for(const [a,d]of [[-57.224,desk-3.126],[desk+3.125,-32.144]]){
  const f=front(a,d,face);
  pane(f,0,f.L,deck+.146,lobby-.683,round(f.L/1.183),1,.081);
  for(let i=1;i<f.L/2;i++)rib(b,f,i*2-.045,i*2+.045,deck+.018,lobby-.512,.027,.168,iron);
}
doorway(front(desk-3.117,desk+3.117,face),0);
pane(front(desk-3.128,desk+3.128,face),.024,6.227,deck+3.311,lobby-.715,4,1,.078);
{
  const edge=1.188,y=deck+4.285;
  mass(rect(desk-6.21,desk+6.211,face-.318,edge),y,y+.354,iron,steel);
  for(const u of [desk-5.38,desk+5.38]){
    pillar(u,edge-.863,.319,skirt,y+.05);
    for(const v of [-4.724,-2.644,-.564]){
      lit(slab(u-.127,u+.127,v-.684,v+.684,y-.026).reverse(),'warm');
      mainLights.push([u,v]);
    }
  }
  for(let i=0;i<=12;i++){
    const u=desk-6.049+i*1.009;
    box(u-.032,u+.032,y+.351,y+.422,face+.225,edge+.016,silver);
  }
}
skyline(-57.698,-30.642,-32.613,face,deck,soffit,'#d6c4a4');
skyline(-30.574,1.521,-29.321,8.07,deck,soffit,'#dbc9ad');

// The council wing follows the drive at an angle. Recessed glazing
// below the chamber leaves a walk behind the line of stone piers.
// The front doors face the garden under a shallow, level canopy.
const hall=-7.913,gate=68.951,base=deck+3.853,rim=deck+14.047;
const chamber=[[-31.708,6.851],[.409,7.374],[6.275,72.363],[-21.684,72.363]];
const foyer=[[-28.831,6.563],[-2.493,6.311],[3.364,gate],[-19.317,gate]];
mass(chamber,base,rim,stone,silver);
mass(foyer,skirt,base+.023,iron);
for(let i=1;i<=3;i+=2){
  const f=wallFrame(chamber[i],chamber[(i+1)%4]);
  const g=wallFrame(foyer[i],foyer[(i+1)%4]);
  clad(f,base+.117,rim-.364);
  rib(b,f,-.087,f.L+.123,rim-.323,rim+.108,-.177,.256,pale);
  rib(b,f,-.069,f.L+.068,base-.065,base+.227,-.058,.267,ochre);
  const a=i===1?28.617:1.219,d=i===1?f.L-1.335:f.L-28.728;
  for(const [y,h]of [[base+1.274,base+5.322],[base+6.095,rim-1.113]])
    slots(f,10,a,d,y,h);
  const start=i===1?2.106:d+1.271,end=i===1?a-1.417:f.L-1.967;
  pane(f,start,end,base+1.182,rim-1.207,19,2,.087);
  for(let j=0;j<=15;j++){
    const u=blend(start,end,j/15);
    rib(b,f,u-.095,u+.095,base+1.081,rim-.998,.058,.573,j%3?ivory:steel);
  }
  for(let j=0;j<8;j++){
    const a=j*g.L/8+.091,d=(j+1)*g.L/8-.109;
    pane(g,a,d,deck+.166,base-.138,6,1,.069);
    if(!j)continue;
    const u=j*f.L/8;
    strip(f,u-.311,u+.311,skirt,base+.083,-1.309,-.682,ivory);
    lit(panel(g,d-.86,d-.149,base-.448,base-.317,.113),'warm');
  }
}
const council=front(-21.684,6.275,72.363);
clad(council,base+.014,rim-.059);
// The stone return carries the council name in five raised blue
// letters. Read from the cornice down towards the entrance.
for(const [i,text]of [...'당진시의회'].entries())
  channelLetters(text,{x:6.275-2.374,y:rim-1.229-1.328-1.608*i,z:72.377,
    h:1.328,weight:.132,depth:.108,hex:navy},'amber');
pane(council,5.171,council.L-4.411,base+1.173,rim-.327,13,3,.107);
for(let j=0;j<=13;j++){
  const u=blend(5.171,council.L-4.411,j/13);
  rib(b,council,u-.041,u+.041,base+1.037,rim-.118,.079,.21,iron);
}
for(let j=0;j<=5;j++){
  const y=blend(base+1.139,rim-.3,j/5);
  rib(b,council,5.106,council.L-4.363,y-.036,y+.036,.041,.182,iron);
}
rib(b,council,-.118,council.L+.102,rim-.152,rim+.189,-.342,.315,ivory);
rib(b,council,5.084,council.L-4.311,base+.962,base+1.124,-.18,.473,ochre);
for(const [u,d]of [[-19.288,hall-3.039],[hall+3.039,3.349]]){
  const f=front(u,d,gate);
  pane(f,0,f.L,deck+.108,base-.107,6,1,.077);
  rib(b,f,.083,f.L-.115,deck+2.597,deck+2.706,.044,.221,steel);
}
doorway(front(hall-3.021,hall+3.021,gate),1);
for(let j=0;j<2;j++){
  const s=j?1:-1;
  pillar(hall+s*12.622,71.173,.397,skirt,base+.034);
  pillar(hall+s*4.396,73.168,.353,skirt,deck+3.608);
}
mass(rect(hall-5.827,hall+5.827,gate-.118,74.487),deck+3.546,deck+3.808,steel,silver);
// Leave room for the lens below the lights on the council canopy.
viewWalls.push([hall-5.873,hall+5.873,gate-.152,74.565,deck+3.435,deck+3.86]);
for(const u of [hall-4.947,hall-2.577,hall,hall+2.577,hall+4.947]){
  lit(slab(u-.181,u+.181,69.972,73.676,deck+3.519).reverse(),'warm');
  councilLights.push([u,71.824]);
}
skyline(-28.199,-2.416,8.416,34.414,deck,base,'#65727b');
skyline(-24.651,.988,34.287,gate,deck,base,'#627782');
skyline(-29.677,1.419,8.027,38.14,base,rim,'#d8c4a2');
skyline(-23.893,5.792,38.102,72.163,base,rim,'#decfaa');

// The chamber has a shallow oval roof and two angled banks of panels
// over the narrower joint. Keep the white rim clear of the parapet.
lathe(b,-10.162,51.781,[[8.826,rim-.073],[9.327,rim+1.267],
  [9.413,rim+1.436],[10.147,rim+1.654],[10.162,rim+1.919],
  [8.833,rim+2.229],[3.225,rim+2.497],[.141,rim+2.507]],
  pale,{sides:32,sz:1.577});
flat(b,ellipse(-10.162,51.781,.141,.141*1.577,32),rim+2.507,pale);
for(const s of [-1,1])for(let i=0;i<8;i++){
  const u=-23.494+i*3.112+s*.271;
  const start=s>0?29.316:22.441;
  const p=(a,t)=>[a,rim+.193+.763*t,start+4.247*t];
  if(!i)for(const t of [.123,.859]){
    const v=start+4.247*t;
    box(u+.157,u+24.546,rim-.047,rim+.198+t*.763,v-.093,v+.094,iron);
  }
  quad([p(u,0),p(u,1),p(u+2.923,1),p(u+2.923,0)],blue);
  for(let j=0;j<6;j++){
    const x=u+.011+j*.571;
    quad([[x,rim+.201,start],[x,rim+.969,start+4.247],
      [x+.046,rim+.969,start+4.247],[x+.046,rim+.201,start]],steel);
  }
}
skyline(-19.064,-1.326,39.25,64.283,rim,rim+2.253,'#d4cab3');

// Beneath the office bar, long light strips mark the clear route
// between the east garden and the service lane at the back.
for(const u of [4.462,14.142,26.453]){
  const edge=u>25?4.329:6.048;
  for(let j=0;j<6;j++){
    const v=edge-1.917-j*5.573;
    lit(slab(u-.103,u+.103,v-1.459,v+1.454,soffit-.058).reverse(),'warm');
  }
  box(u-.157,u+.157,soffit-.051,soffit+.073,-26.613,edge,steel);
}

// A pair of flat paving patches leave the grade, the joints and
// the public path in place. The long canopy lights fall on the
// stones beneath each porch. Use the free strip beside the doors.
function apron(a,d,v,w,p,q,s,t,x,lamps){
  const width=113,height=48;
  for(let i=0;i<=width;i++)for(let j=0;j<=height;j++){
    const u=blend(p,q,i/width),z=blend(s,t,j/height);
    const fade=min(1,(u-p)/2,(q-u)/2,(z-s)/1.4,(t-z)/2);
    let light=0;
    for(const [m,n]of lamps)
      light+=1/(1+.324*(u-m)**2+.208*(z-n)**2)**2;
    light*=fade;
    setPixel(x+i,459+j,[215,204,187],[91*light,64*light,36*light]);
  }
  return ()=>{
    for(const [l,r,f,g]of [[a,d,v,s],[a,d,t,w],[a,p,s,t],[q,d,s,t]])
      quad(slab(l,r,f,g,deck),cream);
    paint(slab(p,q,s,t,deck),x,x+width,459,459+height);
  };
}
// The public square is level. Its west and south banks descend into
// the lower car park. Leave the rear entrance open below the glass
// bridge. Each patch supplies the exact diagonal used underfoot.
const U=[-83.372,-61.913,-51.617,-33.116,24.618,57.667,77.58];
const V=[-54.44,-32.391,-18.844,12.953,34.249,79.385,99.646];
const gradeY=[
  [-16.366,-14.129,-13.134,-11.013,-8.921,-4.761,-3.716],
  [-14.752,-8.447,-3.518,-1.876,.013,.761,-2.096],
  [-12.536,-1.927,deck,deck,deck,deck,-2.066],
  [-11.168,-.964,deck,deck,deck,deck,-1.995],
  [-8.282,-2.525,-.554,deck,deck,.133,-1.216],
  [-2.497,-1.917,-.661,deck,deck,-.624,-1.368],
  [-1.631,-1.169,-.927,-1.328,-.931,-1.825,-2.034],
];
for(let j=0;j<V.length-1;j++)for(let i=0;i<U.length-1;i++){
  const a=gradeY[j],d=gradeY[j+1];
  const green=0x879269;
  if(i===2&&j>=3){
    // The drive between the two halls turns into the bank. Keep the
    // crossfall off the centre of the path. Meet both garden edges
    // at their own level, without a ledge where the path begins.
    const edge=[U[i],desk-4.68,desk-4.38,desk+4.38,desk+4.68,U[i+1]];
    const row=(k,t)=>{
      const y=gradeY[k];
      if(!t)return y[i];
      if(t===5)return y[i+1];
      if(k===6)return blend(y[i],y[i+1],(edge[t]-U[i])/(U[i+1]-U[i]));
      return [deck,.887,.926][k-3];
    };
    for(let n=0;n<5;n++){
      const q=n+1;
      grade(edge[n],edge[q],V[j],V[j+1],[row(j,n),row(j,q),row(j+1,q),row(j+1,n)],
        n===0||n===4?green:n===2?grey:ivory);
    }
    continue;
  }
  let c=i===0||i===5||j===5||j>=3&&(i===1||i===4)?green:j===0?grey:cream;
  if(i===2&&j===2)c=apron(U[i],U[i+1],V[j],V[j+1],desk-8.33,desk+8.33,face-.038,3.104,269,mainLights);
  if(i===3&&j===4)c=apron(U[i],U[i+1],V[j],V[j+1],hall-7.604,hall+7.604,gate-.043,76.183,392,councilLights);
  grade(U[i],U[i+1],V[j],V[j+1],[a[i],a[i+1],d[i+1],d[i]],c);
}
for(const [a,d,v,w]of [[-51.52,-33.192,-5.331,12.891],[-33.06,24.56,12.986,79.222],
  [2.437,28.822,-18.657,12.788],[29.614,57.612,5.417,12.892]]){
  for(let u=a;u<d-.08;u+=1.886)
    quad(slab(u,u+.048,v,w,deck+.019),grey);
  for(let z=v+.169;z<w-.081;z+=2.416)
    quad(slab(a,d,z,z+.053,deck+.031),grey);
}
for(const [a,d,v]of [[desk-4.772,desk+4.772,.879],[hall-4.154,hall+4.154,74.182]]){
  for(let j=0;j<4;j++)
    quad(slab(a,d,v+j*.919,v+j*.919+.412,deck+.048),j%2?grey:ivory);
}
// A band of warm-coloured paving runs beneath the opening in the
// centre. The bend towards the council follows the edge of the lawn.
const walk=[[15.74,-18.787],[15.74,19.18],[16.325,29.661],[13.123,51.324],
  [11.241,61.84],[7.741,73.763],[3.122,76.321],[-3.473,76.85]];
for(let i=0;i<walk.length-1;i++){
  const [u,v]=walk[i],[d,w]=walk[i+1];
  const axis=j=>{
    const a=walk[max(0,j-1)],b=walk[min(walk.length-1,j+1)];
    const l=hypot(a[0]-b[0],a[1]-b[1]);
    return [(b[1]-a[1])/l,(a[0]-b[0])/l];
  };
  const [s,t]=axis(i),[p,q]=axis(i+1);
  for(const [r,h,c]of [[1.688,deck+.044,grey],[1.413,deck+.059,brick]]){
    quad([[u-s*r,h,v-t*r],[d-p*r,h,w-q*r],[d+p*r,h,w+q*r],[u+s*r,h,v+t*r]],c);
  }
}

// A shallow field of blue paving beside the warm path. Small steel
// drains at the seams sit flush so the whole court stays walkable.
{
  const u=9.159,v=29.143;
  for(const [r,y,c]of [[6.38,.039,pale],[5.996,.048,steel],[5.621,.056,0x5392a3]]){
    flat(b,ellipse(u,v,r,1.384*r,36),deck+y,c);
  }
  for(let j=0;j<24;j++){
    const t=j*PI/12;
    const p=(r,a,h)=>[u+r*cos(t+a),deck+h,v+1.384*r*sin(t+a)];
    for(const [a,d,k,c,h]of [[1.786,3.184,.112,0x65a6b7,.063],[3.355,5.52,.012,0x96b9c5,.068],
        [5.747,5.898,.043,iron,.055]])
      quad([p(a,-k,h),p(a,k,h),p(d,k,h),p(d,-k,h)],c);
    if(j%2===0)lit([p(5.153,-.017,.072),p(5.153,.017,.072),
      p(5.306,.017,.072),p(5.306,-.017,.072)],'frost');
  }
}
const bark=0x644937;
function leaves(u,v,y,a,d,h,c){
  addBlob(b,{x:u,z:v,y,rx:a,rz:d,ry:h,hex:c,sub:0,jit:.153,seed:floor(rng()*1e6)});
}
// Low spreading pines and azaleas frame the two entrances. The trunks
// and raised kerbs stop pedestrians. Clear the view below the crowns.
function planter(u,v,a,d,r){
  const P=ellipse(u,v,a,d,18);
  prism(b,P,deck-.061,deck+.254,grey,{roofHex:0x70804a});
  wall(P,deck+.254);
  const base=deck+.237,elbow=[u-.269*r,base+2.73*r,v+.211*r];
  bar([u,base,v],elbow,.199*r,bark);
  wall(ellipse(u,v,.476,.476,8),base+5.331*r,deck+.208);
  for(let j=0;j<7;j++){
    const t=j*2.409,d=j===6?.38:1.39+.59*rng();
    const x=u+r*(d*cos(t)-.111),z=v+r*(d*sin(t)+.19);
    const h=base+(j===6?5.387:3.415+.265*j)*r;
    bar(elbow,[x,h,z],.106*r,bark);
    leaves(x,z,h,(1.209+.516*rng())*r,(1.294+.405*rng())*r,.686*r,
      [0x396039,0x486b3b,0x588339][j%3]);
  }
  for(let i=0;i<12;i++){
    const t=i*PI/6;
    leaves(u+(a-.813)*cos(t),v+(d-.956)*sin(t),deck+.598,
      .92,1.13,.577,i%3===0?0xb15064:i%2?0x597842:0x68864e);
  }
}
for(const p of [[-48.829,6.118,2.308,4.266,.928],[-35.967,5.647,2.597,4.272,.897],
  [6.57,45.178,2.277,4.448,1.056],[21.213,34.145,2.674,6.352,1.226],
  [19.556,60.65,3.686,7.317,1.063],[-24.936,75.131,3.172,3.427,.938],
  [51.226,9.57,4.731,2.572,1.071]])planter(...p);
for(const [u,v]of [[20.037,22.648],[5.654,39.214],[18.447,50.864],[17.846,70.384]]){
  const a=u-.371,d=u+.371,t=deck+.513;
  for(const w of [v-1.118,v+1.118])box(a+.094,d-.097,deck-.037,t-.081,w-.139,w+.139,iron);
  for(let i=0;i<4;i++)box(a+.19*i,a+.19*i+.168,t-.104,t,v-1.512,v+1.512,0x976440);
  wall(rect(a,d,v-1.512,v+1.512),t);
}
for(const [u,v]of [[-35.431,11.216],[-49.317,11.851],[21.729,15.681],
  [20.866,44.586],[19.23,76.422],[-17.251,75.666],[7.227,63.153]]){
  const P=rect(u-.172,u+.172,v-.172,v+.172);
  mass(P,skirt,deck+.847,iron);
  for(let j=0;j<4;j++){
    const f=wallFrame(P[j],P[(j+1)%4]);
    lit(panel(f,.034,f.L-.034,deck+.479,deck+.734,.016),'warm');
  }
  box(u-.198,u+.198,deck+.819,deck+.885,v-.198,v+.198,steel);
}

// Follow the projecting glass at the north corner. Keep the rear
// service lane and the foot of the park outside the replacement.
const plan=project([[-84.761,-55.417],[87.744,-55.417],
  [87.744,31.751],[78.859,31.751],[78.859,100.871],[-84.761,100.871]]);
await writeOffice({id,name,title:'Dangjin City Hall',gu:'충남 당진시',
  x,z,ry,top,deck,dem:43.6,plan,coll,plat,viewColl,viewWalls,far,
  walls:far.map(()=>0),radius:140,treeRadius:22.587,treeOffset:[0,0],
  // The public toilet across the service lane shares the search circle.
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Dangjin City Hall and the council wing. Generated by scripts/gen-dangjin-city-hall.mjs. OpenStreetMap contributors (ODbL), way 1079657962. Heights, glass, paving, landscaping and roof details are estimates. See audit/regional-landmarks/dangjin-city-hall.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-61.322,-24.318,21.893,'남측 기둥'],[-34.311,-22.328,21.873,'남관'],
  [-6.925,-21.113,22.518,'중앙'],[23.556,-19.794,21.174,'통로'],
  [50.341,-17.844,20.778,'북관'],[73.033,-14.929,20.438,'북측 기둥'],
  [-50.231,2.388,21.462,'현관'],[-24.273,5.711,20.921,'연결동'],
  [25.273,7.687,20.776,'중정'],[50.746,6.726,20.618,'북쪽 정원'],
  [-21.622,32.128,21.637,'의회 남측'],[5.381,32.245,21.531,'의회 정원'],
  [-16.644,55.897,21.144,'본회의장'],[10.317,57.311,21.915,'의회 북측'],
  [-11.311,75.243,21.917,'의회 입구'],
  [12.196,81.357,7.419,'광장 경계'],[-42.112,30.665,11.174,'남측 진입로'],
  [-41.72,46.45,10.973,'남측 보도'],[-41.667,61.542,10.117,'남쪽 경사로'],
  [-41.997,76.615,10.636,'남측 화단'],[-41.676,92.837,10.747,'남측 길목']
]);
