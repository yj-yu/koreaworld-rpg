// Incheon Samsan World Gymnasium. The long metal return, glazed hall,
// sequence of roof lights and open lattice at each end follow public
// exterior and overhead views. Dimensions, materials, lighting and
// levels are estimates. OpenStreetMap contributors (ODbL), way 330610002.
import assert from 'node:assert/strict';
import {BUCKET,mulberry32} from './lib/heritage-park-kit.mjs';
import {inset,outward,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {signText} from './lib/hangul-mesh.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';

const id='samsan-world-gymnasium',name='삼산월드체육관';
const x=-21210,z=6533,ry=.052,deck=.861,skirt=-7.483;
const {abs,cos,sin,min,max,round,floor,PI}=Math;
const random=mulberry32(330610002);
const skin=civicGlass({seed:330610002,occupancy:.49,metal:.206,rough:.328,
  base:[49,81,99],amber:[[51,55,79],[196,218,255]]});
const {b,paint,entrance,setPixel,lit}=skin;
const {coll,viewColl,far,wall,block,body,distant,box,bar,quad,panel,up,
  front,back,right,lampText,doorBanks}=conventionKit(skin,ry,skirt);
const {grade,plat,project}=civicGrade(b,ry);
const iron=0x415057,slate=0x686f74,teal=0x3a5b68,glacier=0x80a5b2;
const zinc=0xbac4c6,silver=0xc0c4c1,pearl=0xf0ede7,porcelain=0xe4dfd1,rim=0x868b89;
const sand=0xcabfa9,stone=0xb7ada3,ash=0xabaaab,saffron=0xe5ad42,shadow=0x2b3035;
const pane=(f,a,d,y,h,t,c)=>quad(panel(f,a,d,y,h,t),c);
const ear=49.733,north=-42.508,south=35.331,turn=-27.421;
const lobby=front(turn,ear,south),park=right(north,south,ear);
const core=[[-49.752,north],[ear,north],[ear,south],[turn,south],[-61.304,23.614]];
const crest=32.418;
const west=v=>-59.792-(v+43.482)*.264;
const east=v=>77.873-(v+43.482)*.226;
const canopy=[[-59.792,-43.482],[77.873,-43.482],[east(36.893),36.893],
  [-28.114,36.893],[west(25.244),25.244]];

// The roof is open over the two end courts. The depth of each
// cantilever follows the skew of the outer fascia. Each truss ties
// back into the tall end wall at the shoe and the upper chord.
const frameWest=v=>core[0][0]+(core[4][0]-core[0][0])*(v-north)/(core[4][1]-north);
function lattice(side,finish,bays){
  const eastEnd=side>0,edge=eastEnd?east:west;
  const root=eastEnd?()=>ear:frameWest;
  const at=(v,t,y)=>[root(v)+(edge(v)-root(v))*t,y,v];
  const tip=crest-.561,heel=26.852;
  const first=north+.433;
  for(let i=0;i<=bays;i++){
    const v=first+(finish-first)*i/bays;
    const foot=root(v);
    const start=foot+side*.381,stop=edge(v)-side*.074;
    const length=abs(stop-start);
    const joint=(t,h)=>[start+(stop-start)*t,h,v];
    const low=t=>heel+(tip-heel-.462)*t;
    const base=foot-side*.106;
    box(min(base,start),max(base,start),heel-.376,heel+.398,v-.392,v+.392,iron);
    box(start-.269,start+.269,heel-.203,heel+.174,v-.269,v+.269,slate);
    bar(joint(0,heel),joint(1,low(1)),.196,pearl);
    bar(joint(0,tip),joint(1,tip),.142,zinc);
    const n=2*max(2,round(length/7));
    for(let j=0;j<n;j++){
      const u=j/n,w=(j+1)/n;
      bar(joint(u,j%2?low(u):tip),joint(w,j%2?tip:low(w)),.083,silver);
      if(j%2===0)bar(joint(u,low(u)),joint(u,tip),.069,pearl);
    }
    const lamp=joint(.293,low(.293));
    const [u,y]=lamp;
    box(u-.311,u+.311,y-.39,y-.091,v-.254,v+.254,iron);
    lit(up(u-.297,u+.297,v-.206,v+.206,y-.399).reverse(),'warm');
    // Narrow purlins leave the sky visible between the main spans.
    if(i===bays)continue;
    const next=first+(finish-first)*(i+1)/bays;
    for(let j=1;j<8;j++){
      const t=j/8;
      bar(at(v,t,tip+.117),at(next,t,tip+.117),.061,j%2?zinc:pearl);
    }
    for(const h of [tip,tip-.742])
      bar(at(v,.987,h),at(next,.987,h),.126,iron);
    const count=8;
    for(let j=0;j<count;j++){
      const p=v+(next-v)*j/count,q=v+(next-v)*(j+1)/count;
      bar(at(p,.987,j%2?tip-.742:tip),at(q,.987,j%2?tip:tip-.742),.047,silver);
    }
    if(i%2===0){
      bar(at(v,.021,tip-.064),at(next,.973,tip-.064),.031,slate);
      bar(at(next,.021,tip-.064),at(v,.973,tip-.064),.031,slate);
    }
  }
  const f=eastEnd?wallFrame(canopy[1],canopy[2]):wallFrame(canopy[4],canopy[0]);
  rib(b,f,0,f.L,crest-1.351,crest,-.362,.024,slate);
  pane(f,.016,f.L-.016,crest-1.208,crest-.184,.037,zinc);
  pane(f,.038,f.L-.038,crest-.147,crest-.027,.042,pearl);
}
lattice(1,35.293,9);
lattice(-1,23.602,7);
wall(inset(canopy,.061),crest,26.323);

// Continuous courses turn up above the long south window. Clamp
// the coordinates to the panel grid so the joints stay horizontal
// all the way to the taper at the end of the cantilever.
const faceZ=36.893;
const lip=[[-28.114,6.536],[-7.408,6.536],[-4.712,11.183],
  [56.756,27.016],[east(faceZ),crest]];
function facing(){
  const pitch=12,rows=15;
  for(let x=0;x<504;x++)for(let y=0;y<rows*pitch;y++){
    const i=floor(x/pitch),j=floor(y/pitch),s=x%pitch,t=y%pitch;
    const mirror=6*sin(i*.121+j*.09)+3*cos(i*2.175+j*.589)+3*random();
    const shade=s===0||t===0?-42:s===1||t===1?11:s===11||t===11?-5:0;
    const value=mirror+shade+(1-y/(rows*pitch))*14;
    const light=3+max(0,13-abs(i-32)*.77-abs(j-2)*3);
    setPixel(4+x,35+y,[204+value,199+value,187+value],[light,light*.913,light*.791]);
  }
  const mark=(u,y,w=0)=>[u,y,faceZ+w];
  const uv=(u,y)=>[(4.5+503*(u+28.114)/(east(faceZ)+28.114))/512,
    (35.5+179*(crest-y)/(crest-6.536))/512];
  for(let j=1;j<lip.length;j++){
    const [a,h]=lip[j-1],[d,y]=lip[j];
    const end=j===lip.length-1;
    const top=end?[a,crest]:[d,crest];
    const vertices=[[a,h],[d,y],top,...(end?[]:[[a,crest]])];
    const points=vertices.map(([u,k])=>mark(u,k));
    if(end)b.pushTri(BUCKET.WATER,...points,0xffffff);
    else b.pushQuad(BUCKET.WATER,...points,0xffffff);
    for(const v of vertices)skin.uv.push(...uv(...v));
    const inset=vertices.map(([u,k])=>mark(u,k,-.653)).reverse();
    if(end)b.pushTri(0,...inset,rim);
    else quad(inset,rim);
    quad([mark(a,h,-.653),mark(d,y,-.653),mark(d,y),mark(a,h)],slate);
    bar(mark(a,h,.016),mark(d,y,.016),.077,silver);
    bar(mark(a,h,-.551),mark(d,y,-.551),.098,iron);
    if(!end)quad([mark(a,crest),mark(d,crest),mark(d,crest,-.653),mark(a,crest,-.653)],zinc);
  }
  const [topX]=lip.at(-1);
  const end=lip.at(-2)[0];
  quad([mark(end,crest),mark(topX,crest),mark(topX,crest,-.653),mark(end,crest,-.653)],zinc);
  bar(mark(turn,crest-.106,.023),mark(topX,crest-.106,.023),.086,pearl);
  const neon={pushQuad(_k,...p){lit(p.slice(0,4),'amber');return true;}};
  const sign=(u,y,t)=>mark(u,y,t);
  signText(b,sign,'인천삼산월드체육관',35.877,27.314,1.834,{w:.136,d:.116,gap:.248,hex:slate});
  signText(neon,sign,'인천삼산월드체육관',35.842,27.384,1.834,{w:.126,d:.248,gap:.248});
  // Only the short return reaches the head of the entrance.
  wall(rect(lip[0][0],lip[1][0],35.19,37.013),crest,6.4);
  for(let i=2;i<lip.length;i++){
    const [a,y]=lip[i-1],[d,h]=lip[i];
    const count=max(1,round((d-a)/4));
    for(let j=0;j<count;j++){
      const u=a+j*(d-a)/count;
      wall(rect(u,u+(d-a)/count,35.23,37.27),crest,y+j*(h-y)/count-.136);
    }
  }
}
facing();

// Four banks of translucent roof panels step towards the north.
const roofTop=36.874;
function roof(){
  const y=crest-.338;
  body(inset(core,.137),26.239,y,stone,pearl);
  const ends=[-47.141,-36.712,-6.971,22.156,49.731];
  for(const [i,mid]of [15.32,4.754,-7.268,-20.883].entries()){
    const a=ends[i],d=ends[i+1];
    const bands=[north-.178,mid-11.582,mid-9.949,mid-4.731,mid-2.817,
      mid+.266,mid+2.237,mid+8.233,mid+10.096,south+.276];
    const span=v=>y+.173+(1-((v+3.5)/39.857)**2)*1.417;
    // Clip the last panel to the folded west corner. Keep the
    // bottom of the fascia and its sloping roof in the same plot.
    const edge=(u,v)=>min(v,36.202+(u+28.114)*.235);
    const top=(u,v)=>[u,span(v),edge(u,v)];
    for(let j=0;j<bands.length-1;j++){
      const v=bands[j],w=bands[j+1];
      const sheet=[top(a,v),top(a,w),top(d,w),top(d,v)];
      if([1,3,4,5,7].includes(j)){
        lit(sheet,j===4?'frost':'sky');
        for(let u=a+.737;u<d-.22;u+=1.483){
          const p=[u,span(v)+.012,v],q=[u,span(w)+.012,w];
          bar(p,q,.048,zinc);
        }
      }else quad(sheet,j%2?porcelain:pearl);
      for(const [u,h]of [[a,-1],[d,1]]){
        if(u!==ends[0]&&u!==ends.at(-1)&&h===1)continue;
        const side=[[u,y-.13,v],top(u,v),top(u,w),[u,y-.13,edge(u,w)]];
        quad(h===1?side:side.reverse(),rim);
        bar(top(u,v),top(u,w),.099,zinc);
      }
      bar(top(a,v),top(d,v),.104,i%2?zinc:silver);
      if(j===bands.length-2){
        quad([[a,y-.223,edge(a,w)],[d,y-.223,edge(d,w)],top(d,w),top(a,w)],pearl);
        bar(top(a,w),top(d,w),.086,zinc);
      }
      wall([[a,v],[d,v],[d,edge(d,w)],[a,edge(a,w)]],max(span(v),span(w))+.111,y-.202);
    }
  }
  // A raised rectangular plant enclosure and two banks of louvres.
  const a=-30.361,d=5.982,v=-37.907,w=-28.434;
  block(a,d,v,w,31.734,35.782,slate,silver);
  block(a+.934,d-.927,v+.667,w-.659,35.782,roofTop,rim,porcelain);
  for(const f of [front(a,d,w),back(a,d,v)]){
    pane(f,.364,f.L-.364,33.381,35.586,.024,shadow);
    for(let j=0;j<12;j++){
      const k=33.464+.181*j;
      rib(b,f,.351,f.L-.351,k,k+.056,.031,.163,j%2?rim:silver);
    }
    for(let j=0;j<9;j++){
      const k=.382+j*(f.L-.764)/8;
      rib(b,f,k-.123,k+.123,33.219,35.811,.043,.224,zinc);
    }
  }
  for(const u of [a-1.427,d+1.482]){
    for(let j=0;j<3;j++){
      const z=v+1.681+j*2.824;
      block(u-1.135,u+1.135,z-1.15,z+1.15,32.048,34.677,zinc,silver);
      quad(up(u-.813,u+.813,z-.803,z+.803,34.695),slate);
      for(let s=-3;s<=3;s++)
        quad(up(u-.746,u+.746,z+s*.211-.039,z+s*.211+.039,34.717),zinc);
    }
  }
  const end=wallFrame(canopy[3],canopy[4]);
  const rear=wallFrame(canopy[0],canopy[1]);
  // Return the fascia into the chamfer of the hall. The outer
  // portion is held by horizontal ties and diagonal braces.
  const inner=wallFrame(core[3],core[4]);
  const wing=[canopy[3],canopy[4],core[4],core[3]];
  const at=(p,h)=>[p[0],h,p[1]];
  quad(wing.map(p=>at(p,crest-.16)).reverse(),silver);
  for(const p of [6.73,17.161,26.484,crest-.372]){
    for(let i=0;i<=9;i++){
      const t=i/9;
      bar(inner.at(t*inner.L,p,-.106),end.at(t*end.L,p,-.482),.179,slate);
      if(t>.67&&p<26)
        bar(inner.at(t*inner.L,p+8.713,-.073),end.at(t*end.L,p+.023,-.518),.148,iron);
    }
  }
  wall(wing,crest,6.487);
  const ventL=9.169,ventR=20.31;
  pane(end,ventL,ventR,6.621,28.693,.046,iron);
  for(let j=0;j<=36;j++){
    const u=ventL+(ventR-ventL)*j/36;
    rib(b,end,u-.047,u+.047,6.572,28.841,.046,.261,j%4===0?zinc:rim,{ends:false});
  }
  for(let j=0;j<=6;j++){
    const h=6.673+j*3.678;
    rib(b,end,ventL-.069,ventR+.069,h-.06,h+.06,.046,.281,slate);
  }
  const point=(s,d)=>{const [x,,z]=end.at(s,0,d);return [x,z];};
  wall([point(ventL-.1,-.04),point(ventR+.1,-.04),point(ventR+.1,.295),point(ventL-.1,.295)],28.917,6.545);
  for(const [f,bottom]of [[end,6.536],[rear,26.807]]){
    rib(b,f,0,f.L,bottom,crest,-.636,0,sand);
    paint(panel(f,0,f.L,bottom+.025,crest-.021,.022),4,f===rear?507:255,35,f===rear?72:213);
    const k=f.at(0,0),l=f.at(f.L,0),r=f.at(0,0,-.636),s=f.at(f.L,0,-.636);
    wall([k,l,s,r].map(([x,,z])=>[x,z]),crest,bottom-.033);
  }
}
roof();

// A low wing ends in a round counter under a two-course metal
// canopy. Three broad curved windows turn towards the entrance court.
const boothX=-1.238,boothZ=40.738,boothR=3.817;
const lowWing=front(turn,boothX,boothZ);
function ticketOffice(){
  const u=boothX,v=boothZ;
  const h=deck+4.162,r=boothR;
  block(turn,u,south-.066,v,skirt,h+.774,sand,porcelain);
  block(turn-.254,u,35.316,v+1.215,h+.671,h+.911,slate,zinc);
  const drip=front(turn-.254,u,v+1.215);
  pane(drip,.036,drip.L-.036,h+.752,h+.861,.014,pearl);
  for(let j=0;j<6;j++){
    const a=turn+.271+j*3.833,d=a+3.216;
    const p=up(a,d,v+.411,v+.834,h+.648);
    quad(p.reverse(),iron);
    lit(up(a+.154,d-.154,v+.572,v+.711,h+.635).reverse(),'warm');
    bar([a,deck+4.275,v+.073],[a,deck+4.853,v+1.094],.042,rim);
  }
  for(let k=0;k<7;k++){
    const m=deck+.452+k*.645;
    pane(lowWing,.137,lowWing.L-.116,m,m+.022,.019,rim);
  }
  const signU=u+13.981;
  rib(b,lowWing,signU-4.365,signU+4.365,deck+3.306,h+.353,.042,.271,teal);
  lampText('삼산월드체육관',(s,y,t)=>lowWing.at(signU-s,y,t+.298),0,deck+3.483,.782);
  wall(rect(-18.378,-9.555,v-.034,v+.379),h+.393,deck+3.263);
  const ring=(rad,n=36)=>Array.from({length:n},(_,i)=>{
    const a=i*PI*2/n;return [u+rad*cos(a),v+rad*sin(a)];
  });
  const loop=ring(r);
  body(loop,skirt,h+.193,stone,slate);
  const around=(P,cb)=>P.forEach((p,i)=>cb(wallFrame(p,P[(i+1)%P.length]),i));
  around(loop,(f,i)=>{
    for(const y of [deck+.193,deck+.937,deck+2.896,deck+3.805])
      pane(f,0,f.L,y,y+.022,.012,slate);
    if(i%3===0)pane(f,.003,.032,deck,h,.017,rim);
    if(i<1||i>9)return;
    const j=i-1;
    const a=j%3===0?.059:0,d=f.L-(j%3===2?.059:0);
    const sill=deck+1.096;
    pane(f,a,d,sill-.081,deck+2.858,.037,iron);
    const s=j%3;
    paint(panel(f,a+.006,d-.006,sill+.037,deck+2.779,.061),90+s*14,104+s*14,259,273);
    if(!s)rib(b,f,.011,.099,sill,deck+2.874,.025,.146,silver);
    rib(b,f,0,f.L,sill-.157,sill,-.039,.42,silver,{ends:false});
    pane(f,0,f.L,sill-.147,sill-.081,.427,pearl);
    lit(panel(f,.05,f.L-.05,sill-.071,sill-.039,.431),'warm');
    if(s===1){
      rib(b,f,.087,f.L-.087,sill+.016,sill+.221,.078,.157,slate);
      pane(f,.129,f.L-.129,sill+.069,sill+.174,.17,shadow);
      for(let j=0;j<6;j++)pane(f,.197,f.L-.197,sill+.297+j*.041,sill+.319+j*.041,.153,zinc);
    }
  });
  const sill=ring(r+.481).slice(1,11);
  wall([[u,v],...sill],deck+1.146,deck+.886);
  const cap=ring(r+1.061);
  body(cap,h-.174,h+1.093,porcelain,zinc);
  body(ring(r+.986),h+1.093,h+1.174,slate,zinc);
  around(cap,(f,i)=>{
    pane(f,0,f.L,h+.398,h+.432,.011,slate);
    if(i%2===0)pane(f,.009,.038,h+.432,h+1.097,.017,rim);
    if(i%2===1)pane(f,.009,.038,h-.174,h+.398,.017,rim);
    if(i>11&&i<25)return;
    if(i%3===1){
      const under=(s,t)=>f.at(s,h-.19,t);
      lit([under(.084,-.305),under(f.L-.084,-.305),
        under(f.L-.084,-.589),under(.084,-.589)],'warm');
      bar(f.at(.136,h-.157,-.274),f.at(.136,h-.87,-1.138),.061,iron);
    }
  });
}
ticketOffice();

// Large, blue-green curtain walls. The reflected horizontal bands
// continue past the doors and hide the service floors of the hall.
// The two ends use opposite sections of the sky above the concourse.
function curtainTiles(){
  for(let i=0;i<36;i++)for(let j=0;j<15;j++){
    const room=(i%8)<5;
    const rail=j===4||j===8||j===12;
    const blind=j<3||j===10&&i%10>3;
    const gleam=11*cos(i*.272+.35)+7*random()+12*sin(j*.68);
    const window=room&&random()>.2;
    for(let k=0;k<14;k++)for(let l=0;l<8;l++){
      const seam=k===0||l===0;
      const ref=abs(cos((i+k/14)*.173+(j+l/8)*.029));
      const shade=ref>.95?13:ref<.34?-19:0;
      const post=k===7&&i%4===0;
      const inside=k>=3&&k<12&&l>1;
      const tone=gleam+shade+16*(1-l/8)-24*post-14*rail+11*blind;
      const tint=seam?[91,106,112]:[56+tone,92+tone,105+tone];
      const edge=rail&&l===6&&!post;
      const glow=seam?8:edge?104:blind?17:window&&inside?74+j*2:room?30:15;
      const warm=j>11||j>3&&(i>11&&i<29)&&j%4===1;
      setPixel(i*14+k+4,220+j*8+l,tint,warm?[glow*1.36,glow*1.17,glow*.79]:[glow*.68,glow,glow*1.23]);
    }
  }
}
function skinHall(){
  body(core,skirt,26.268,slate);
  for(const f of [lobby,park]){
    paint(panel(f,0,f.L,deck-.024,26.937,.038),4,507,220,339);
    for(let j=0;j<=15;j++){
      const h=deck+j*(26.937-deck)/15;
      if(j%4===3||j===0||j===15){
        rib(b,f,0,f.L,h-.064,h+.057,.041,.121,slate,{ends:false});
        pane(f,0,f.L,h+.018,h+.054,.128,silver);
      }else pane(f,0,f.L,h-.018,h+.018,.056,zinc);
    }
    for(let j=0;j<=36;j++){
      const u=f.L*j/36;
      if(j%4===0){
        rib(b,f,u-.061,u+.061,deck,26.932,.012,.129,slate);
        pane(f,u-.024,u+.024,deck,26.934,.143,zinc);
      }else pane(f,u-.022,u+.022,deck,26.93,.076,rim);
    }
    rib(b,f,-.093,f.L+.093,deck-.112,deck+.32,-.047,.142,iron);
    rib(b,f,0,f.L,26.873,27.167,.029,.237,zinc);
    wall([f.at(0,0,-.175),f.at(f.L,0,-.175),f.at(f.L,0,.161),f.at(0,0,.161)]
      .map(([x,,z])=>[x,z]),27.197);
  }
  // The corner reads as a narrow joint from both public approaches.
  block(ear-.162,ear+.116,south-.191,south+.126,deck,26.978,iron);
  const face=front(turn,ear,south+.057);
  for(let i=0;i<11;i++){
    const a=4.768+i*6.203;
    pane(face,a,a+3.063,deck+6.22,deck+6.284,.022,glacier);
  }
}
curtainTiles();
skinHall();

const banks=[
  ...[12.798,18.971,25.144,31.317].map(u=>[lobby,ear-u,4.702]),
  ...[8.221,14.061,19.901].map(v=>[park,v-north,4.377]),
  [lowWing,boothX+13.981,4.618],
];
function arrivals(){
  const maps=banks.map((_,slot)=>entrance({left:5+126*(slot%4),top:351+floor(slot/4)*41,
    leaves:4,slot,glow:.93-.041*(slot%4)}));
  const bank=doorBanks(maps,{iron,rim,pearl,silver});
  for(const [i,[f,u,w]]of banks.entries()){
    bank(f,u,w,deck,i,.045);
    if(f===lowWing)continue;
    const h=deck+3.246;
    rib(b,f,u-w/2-.147,u+w/2+.147,h,h+.587,.053,.267,teal);
    for(const side of [-1,1]){
      const p=u+side*(w*.5-.648);
      lit(panel(f,p-.219,p+.219,h+.232,h+.329,.281),'warm');
    }
    const n=i<4?i+1:7-i;
    for(let j=0;j<n;j++){
      const p=u+(j-.5*(n-1))*.218;
      lit(panel(f,p-.049,p+.049,h+.126,h+.452,.278),'white');
    }
    const point=(s,d)=>{
      const [a,,v]=f.at(s,0,d);
      return [a,v];
    };
    wall([point(u-w/2-.168,.023),point(u+w/2+.168,.023),
      point(u+w/2+.168,.417),point(u-w/2-.168,.417)],h+.613,h-.036);
  }
  for(const [f,min,max]of [[lobby,ear-34.889,ear-9.218],[park,4.899-north,23.193-north]]){
    const y=deck+3.938;
    rib(b,f,min,max,y,y+.258,-.132,1.413,slate);
    rib(b,f,min,max,y+.214,y+.314,1.277,1.494,silver);
    const n=round((max-min)/3);
    for(let j=0;j<n;j++){
      const a=min+j*(max-min)/n,d=min+(j+1)*(max-min)/n;
      lit([f.at(a+.122,y-.014,.835),f.at(d-.122,y-.014,.835),
        f.at(d-.122,y-.014,.613),f.at(a+.122,y-.014,.613)],'warm');
      bar(f.at(d-.176,y+.231,1.206),f.at(d-.176,y+1.316,.124),.031,zinc);
    }
    wall([f.at(min,0,0),f.at(max,0,0),f.at(max,0,1.538),f.at(min,0,1.538)]
      .map(([x,,z])=>[x,z]),y+.328,y-.127);
  }
}
arrivals();

// A single, level forecourt continues around to the east gates.
const walkEnd=64.274,head=51.761,foot=64.976,westCourt=-28.353;
const edgeL=10.768,edgeR=32.872,rise=.158,tread=.461;
const low=deck-5*rise;
// The west side meets slightly higher soil. The east apron falls
// another 12 cm. Keep both of its planes continuous at the diagonal.
const toe=head+5*tread,join=20.451,limit=62.732;
const lower=low-.12,upper=low+.21,blendAt=-3.161;
const rampY=(u,v)=>{
  const end=u>=edgeR?lower:low+(upper-low)*max(0,(blendAt-u)/(blendAt-westCourt));
  return deck+(end-deck)*min(1,max(0,(v-head)/(foot-head)));
};
const landing=(u,v)=>low+(lower-low)*min(1,max(0,min((u-join)/(edgeR-join),(v-toe)/(foot-toe))));
function paving(){
  // Dark aggregate bands with a paired joint at every fourth slab.
  // The lamp map for the paving is below the two rows of doors.
  for(let i=0;i<512;i++)for(let j=0;j<64;j++){
    const a=i%16,s=j%16;
    const joint=a===0||s===0;
    const strip=(i%128)<8;
    const tone=173+(strip?-34:0)+(joint?-26:a===1||s===1?8:0)
      +8*random()+7*cos(floor(i/16)*1.724+floor(j/16)*.904);
    const n=strip?7:10;
    setPixel(i,444+j,[tone+7,tone+3,tone-5],[n,n*.94,n*.796]);
  }
  function path(a,d,v,w,y,fold=false){
    const n=fold?1:max(1,round((d-a)/33)),m=fold?1:max(1,round((w-v)/7.698));
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const r=a+(d-a)*i/n,s=a+(d-a)*(i+1)/n;
      const start=v+(w-v)*j/m,end=v+(w-v)*(j+1)/m;
      const h=(u,t)=>typeof y==='function'?y(u,t):y;
      grade(r,s,start,end,[h(r,start),h(s,start),h(s,end),h(r,end)],
        (A,D,C,B)=>{
          // Keep the same A-C diagonal as the two walking planes.
          // Starting on D here would lift the opposite corner.
          assert.ok(b.pushQuad(BUCKET.WATER,A,D,C,B,0xffffff));
          const left=1.5/512,right=(min(510,round((s-r)*14.667))+.5)/512;
          const top=445.5/512,bottom=506.5/512;
          skin.uv.push(left,top,left,bottom,right,bottom,right,top);
        });
    }
  }
  path(westCourt,walkEnd,35.002,head,deck);
  path(ear-.197,walkEnd,-32.862,35.002,deck);
  path(westCourt,blendAt,head,foot,rampY,true);
  path(blendAt,edgeL,head,foot,rampY);
  path(edgeR,walkEnd,head,foot,rampY);
  path(edgeL,join,toe,foot,low);
  path(join,edgeR,toe,foot,landing,true);
  const mid=(edgeL+edgeR)/2;
  for(let i=0;i<5;i++){
    const v=head+i*tread,w=v+tread,y=deck-i*rise;
    grade(edgeL,edgeR,v,w,y,stone);
    const face=front(edgeL,edgeR,w),width=edgeR-edgeL;
    pane(face,0,width,y-rise-.012,y,0,slate);
    quad(up(edgeL,edgeR,w-.106,w-.018,y+.007),i===4||i===0?saffron:pearl);
    for(let j=0;j<12;j++){
      const u=.921+j*(width-1.842)/11;
      if(i%2===0)lit(panel(face,u-.193,u+.193,y-.099,y-.046,.012),'warm');
    }
  }
  // A middle rail splits the two pairs of door banks. The two
  // side rails separate the stepped and sloping paving surfaces.
  for(const x of [edgeL,mid,edgeR]){
    const y=deck+1.024,stride=5*tread;
    const pole=(v,h)=>[x,h,head+v];
    for(const [v,H]of [[-.309,deck],[stride+.344,low]]){
      bar(pole(v,H-.012),pole(v,H+1.022),.061,iron);
      box(x-.097,x+.097,H-.015,H+.107,head+v-.102,head+v+.102,zinc);
    }
    for(const offset of [0,-.42]){
      bar(pole(-.407,y+offset),pole(0,y+offset),.054,silver);
      bar(pole(0,y+offset),pole(stride,low+1.024+offset),.054,silver);
      bar(pole(stride,low+1.024+offset),pole(stride+.413,low+1.024+offset),.054,silver);
    }
    wall(rect(x-.117,x+.117,head-.422,head+stride+.423),y+.086);
    if(x!==mid){
      const side=(t,d)=>[x+d,t,head+stride];
      const at=h=>[x+h,deck,head];
      const level=rampY(x,toe);
      for(const h of [-.083,.083]){
        const pts=[at(h),side(low-.022,h),side(level,h)];
        b.pushTri(0,...(h>0?pts.reverse():pts),rim);
      }
      // The upper ramp is still well above the lower landing.
      // Continue the retaining strip to where both levels meet.
      const atRamp=(v,d=0,h=0)=>[x+d,rampY(x,v)+h,v];
      const atBase=(v,d)=>[x+d,landing(x,v)-.024,v];
      const end=limit+.087;
      for(const d of [-.083,.083]){
        const pts=[atBase(toe,d),atBase(end,d),atRamp(end,d),atRamp(toe,d)];
        quad(d>0?pts.reverse():pts,rim);
      }
      quad([atRamp(toe,-.083),atRamp(end,-.083),atRamp(end,.083),atRamp(toe,.083)],stone);
      quad([atBase(end,-.083),atBase(end,.083),atRamp(end,.083),atRamp(end,-.083)],rim);
      bar(atRamp(head,0,1.024),atRamp(toe,0,1.021),.063,zinc);
      for(let j=0;j<=4;j++){
        const v=toe+(limit-toe)*j/4;
        bar(atRamp(v,0,-.014),atRamp(v,0,1.021),.064,iron);
        if(j===4)continue;
        const w=v+(limit-toe)/4;
        for(const h of [.423,.717,1.021])
          bar(atRamp(v,0,h),atRamp(w,0,h),h>1?.063:.036,zinc);
      }
      wall(rect(x-.117,x+.117,toe,end),level+1.12);
    }
  }
}
paving();

// The plinth retains the high edge of the forecourt. Keep the
// south approach open, with a clear path across the stair landing.
function parapet(){
  const curb=-32.862;
  box(ear-.13,walkEnd,skirt,deck-.025,curb,35.002,rim);
  box(westCourt,walkEnd,skirt,deck-.026,35.002,head,rim);
  box(westCourt,walkEnd,skirt,lower-.021,head,foot,slate);
  function guard(a,d,y,Y){
    const f=wallFrame(a,d);
    const at=(t,h,s=0)=>f.at(t*f.L,y+(Y-y)*t+h,s);
    const ps=[a,d,...[at(1,0,-.277),at(0,0,-.277)].map(([x,,v])=>[x,v])];
    wall(ps,max(y,Y)+1.147);
    quad([at(1,.0),at(0,.0),at(0,.409),at(1,.409)],stone);
    quad([at(0,.0,-.272),at(1,.0,-.272),at(1,.409,-.272),at(0,.409,-.272)],ash);
    quad([at(0,.409),at(0,.409,-.272),at(1,.409,-.272),at(1,.409)],zinc);
    quad([at(1,-3.907,.017),at(0,-3.907,.017),at(0,.01,.017),at(1,.01,.017)],stone);
    for(const k of [0,1]){
      const cap=[at(k,-.006),at(k,.409),at(k,.409,-.272),at(k,-.006,-.272)];
      quad(k?cap:cap.reverse(),zinc);
    }
    for(const h of [.607,.846,1.103])
      bar(at(0,h,-.136),at(1,h,-.136),h>1?.063:.032,slate);
    const n=max(1,round(f.L/2.731));
    for(let i=0;i<=n;i++){
      bar(at(i/n,.353,-.136),at(i/n,1.117,-.136),.068,silver);
      if(i===n||i%2)continue;
      const l=(i+.391)/n,r=(i+.609)/n;
      lit([at(l,.172,-.287),at(r,.172,-.287),at(r,.321,-.287),at(l,.321,-.287)],'warm');
    }
  }
  guard([ear,curb],[walkEnd,curb],deck,deck);
  guard([walkEnd,curb],[walkEnd,head],deck,deck);
  guard([walkEnd,head],[walkEnd,foot],deck,lower);
  guard([walkEnd,foot],[46.817,foot],lower,lower);
  guard([blendAt,foot],[westCourt,foot],low,upper);
  guard([westCourt,foot],[westCourt,head],upper,deck);
  guard([westCourt,head],[westCourt,35.002],deck,deck);
}
parapet();

// The public side is glass. Set the loading shutters and mechanical
// floors into a quieter, jointed elevation at the north service court.
function serviceFaces(){
  const street=wallFrame(core[4],core[0]),rear=back(core[0][0],ear,north);
  const shield=(f,a,d,depth,y,h)=>{
    const p=(u,t)=>{
      const [x,,z]=f.at(u,0,t);
      return [x,z];
    };
    wall([p(a,-.05),p(d,-.05),p(d,depth),p(a,depth)],h,y);
  };
  for(const f of [rear,street]){
    const n=f===rear?12:8;
    const width=f.L/n;
    const courses=[[-5.853,5.276],[5.285,9.947],[9.958,14.176],[14.184,18.39],[18.398,26.321]];
    for(const [i,[y,h]]of courses.entries()){
      if(i===0){
        pane(f,.004,f.L-.004,y,h,.03,stone);
        for(let k=0;k<10;k++)
          pane(f,0,f.L,y+.121+k*1.128,y+.166+k*1.128,.044,slate);
      }else if(i===4){
        paint(panel(f,0,f.L,y,h,.034),4,507,39,113);
      }else{
        for(let j=0;j<n;j++){
          const s=4+(j%6)*84;
          paint(panel(f,j*width,(j+1)*width,y,h,.023),s,s+83,229+24*i,253+24*i);
        }
      }
      rib(b,f,0,f.L,h-.177,h+.127,.023,.323,i===0?silver:slate);
      pane(f,0,f.L,h-.139,h-.016,.332,zinc);
    }
    for(let j=0;j<=n;j++){
      const u=.216+(f.L-.432)*j/n;
      rib(b,f,u-.181,u+.181,-5.937,26.352,.037,.26,ash);
      rib(b,f,u-.103,u+.103,5.131,18.499,.26,.387,zinc);
    }
    shield(f,-.022,f.L+.022,.396,undefined,26.365);
    // Breaks between the exhaust banks show their depth in profile.
    for(let j=0;j<n;j+=2){
      const a=j*width+.614,d=a+width*1.83;
      const y=19.831,h=24.714;
      rib(b,f,a,d,y,h,.075,.474,iron);
      pane(f,a+.198,d-.198,y+.197,h-.197,.483,shadow);
      for(let j=0;j<15;j++){
        const t=y+.224+j*.294;
        pane(f,a+.168,d-.168,t,t+.132,.491,slate);
        quad([f.at(d-.168,t+.046,.638),f.at(a+.168,t+.046,.638),
          f.at(a+.168,t+.132,.49),f.at(d-.168,t+.132,.49)],zinc);
      }
      for(const u of [a+.102,d-.102,(a+d)/2])
        rib(b,f,u-.055,u+.055,y+.073,h-.073,.369,.658,rim);
      shield(f,a,d,.669,y-.041,h+.056);
    }
  }

  for(let j=0;j<3;j++){
    const c=rear.L*(4.5+j)/12;
    const a=c-3.149,d=c+3.149;
    rib(b,rear,a,d,-4.862,3.367,.023,.331,iron);
    pane(rear,a+.216,d-.216,-4.817,3.042,.346,slate);
    for(let j=0;j<27;j++){
      const v=-4.427+j*.273;
      pane(rear,a+.231,d-.231,v,v+.168,.354,rim);
    }
    for(const u of [a+.137,d-.137]){
      rib(b,rear,u-.163,u+.163,-4.542,3.166,.178,.547,zinc);
      for(let j=0;j<6;j++){
        const h=-3.526+j*.678;
        pane(rear,u-.15,u+.15,h,h+.183,.556,saffron);
      }
    }
    rib(b,rear,a-.168,d+.168,3.239,3.791,.098,1.131,slate);
    lit(panel(rear,c-.736,c+.736,3.436,3.599,1.144),'warm');
    shield(rear,a-.086,d+.086,.571,undefined,3.345);
    shield(rear,a-.173,d+.173,1.168,3.223,3.829);
  }
}
serviceFaces();

// Use the undisturbed point on the plaza as the vertical reference.
// The southern grid only cuts high terrain. The low north edge and
// the adjacent football pitch stay at the original height.
function terrace(){
  const home=81+61*105,cells=[];
  for(const row of [-1,0,1]){
    for(let col=0;col<=7;col++){
      const delta=row*105+col;
      if(delta)cells.push([delta,col>=3?-1:0]);
    }
  }
  writeLandmarkPads([[-22,6,home,cells,1,[],[],null,[],1]]);
}
terrace();

function skyline(){
  distant(-49.75,ear,north,south,skirt,26.338,teal);
  distant(-50.084,ear,north,south,26.338,crest,porcelain);
  for(let j=0;j<5;j++){
    const v=north+(23.637-north)*j/5,w=north+(23.637-north)*(j+1)/5;
    distant(frameWest((v+w)/2),-49.61,v,w,skirt,crest,silver);
    distant(west((v+w)/2),frameWest(v),v,w,crest-1.037,crest,rim);
  }
  for(let j=0;j<5;j++){
    const v=north+(south-north)*j/5,w=north+(south-north)*(j+1)/5;
    distant(ear,east((v+w)*.5),v,w,crest-1.234,crest,slate);
  }
  distant(-46.988,ear,-26,21,crest,33.721,pearl);
  distant(-29.83,5.789,-37,-28,33.322,roofTop,zinc);
  distant(turn,boothX,south,boothZ,skirt,deck+4.922,sand);
  distant(boothX-3.343,boothX+3.343,boothZ-3.27,boothZ+3.27,skirt,deck+5.336,zinc);
  distant(westCourt,walkEnd,35.033,foot,skirt,lower,stone);
}
skyline();

const plot=project(outward([[-61.403,-44.827],[79.318,-44.827],
  [65.311,28.083],[65.311,65.91],[-29.217,65.91],[-29.217,38.171],
  [-79.082,26.043]]));
await writeOffice({
  id,name,title:'Samsan World Gymnasium',gu:'인천광역시 부평구',x,z,ry,
  top:roofTop,deck,dem:7.5,groundOffset:[0,57,0],plan:plot,radius:96,
  coll,viewColl,plat,far,walls:far.map(()=>0),treeRadius:43.627,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,excludeUnderstory:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Samsan World Gymnasium in Incheon. Generated by scripts/gen-samsan-world-gymnasium.mjs. OpenStreetMap contributors (ODbL), way 330610002. Estimated metal fascia, daylight strips, open trusses, canopy, ticket windows, door banks, lights, ramp and stair heights.',
});
clearLandmarkTrees({name,x,z,ry},[
  [-47.723,-31.68,14.716,'북서쪽 모서리'],[-29.38,-36.511,12.646,'북쪽 외벽 서편'],
  [28.991,-36.794,12.833,'북쪽 외벽 동편'],[50.963,-32.954,16.231,'북동쪽 모서리'],
  [-57.038,-11.071,15.431,'서쪽 지붕 북편'],[-59.792,9.741,16.271,'서쪽 지붕 남편'],
  [-56.323,22.729,11.921,'서쪽 전면'],[-41.511,28.244,13.534,'남서쪽 모서리'],
  [-20.913,39.471,15.569,'낮은 출입구'],[-17.121,56.083,14.892,'서쪽 경사로'],
  [.261,43.972,15.262,'매표소'],[1.938,56.702,13.815,'계단 서편'],
  [19.285,56.763,14.334,'계단'],[36.729,54.492,16.426,'계단 동편'],
  [21.846,39.285,13.274,'정문'],[41.876,37.876,15.773,'광장 모서리'],
  [54.699,55.113,15.347,'동쪽 경사로'],[56.046,35.721,14.474,'동쪽 광장'],
  [55.523,16.827,15.758,'동쪽 출입구'],[56.268,-1.192,14.259,'동쪽 회랑'],
  [56.774,-17.658,14.701,'동쪽 회랑 북편'],
]);
