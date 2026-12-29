// National Folk Museum of Korea, Paju. OSM way 1034082931
// (OpenStreetMap contributors, ODbL). Long rear range, two forward
// stacks and an inset lantern. Local +z faces the lawn, to the NW.
import {addBlob,addBox,addStrut,BUCKET,mulberry32} from './lib/heritage-park-kit.mjs';
import {farBox,letters,parapet,prism,rect,rib,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const name='국립민속박물관 파주',x=-25071,z=-24437,ry=-2.2991;
const mid=2.39,entry=20.91,base=-5.67,step=2.33,foot=1.28,high=19.02,top=19.53;
const back=-15.53,join=4.81,left=-13.91,right=18.69,face=28.76;
const lo=-62.1,hi=63.76,lower=14.38,gable=18.47,lobby=18.81;
const wings=[[-33.01,left],[right,37.79]];
const project=P=>P.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
// The detached pavilion just beyond the steps starts at v=41.62.
// Keep it outside both the building exclusion and the graded apron.
const plan=project(rect(-78.91,76.83,-18.89,40.68));
const facade=civicGlass({seed:1034082931,base:[44,65,74],rough:.201,metal:.18,occupancy:.22});
const {b,uv,day,night,glass,lit,entrance}=facade,random=mulberry32(1034082931);
const viewWalls=[],viewColl=[],coll=[],plat=[];
const coal=0x23292c,ink=0x191f21,iron=0x343b3e,zinc=0x5e676a,edge=0x80898b;
const steel=0x9ba9ad,stone=0xb2a999,concrete=0xa79e92,slate=0x686d6c,silver=0xc5cecb;
const pale=0xd2cbbd,brick=0x705449,roof=0x9a9b95,moss=0x7c9254;
const box=(...a)=>addBox(b,...a),bar=(a,d,r,c=steel)=>addStrut(b,a,d,r,c);
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const tile=(a,d,p,q,y)=>[[a,y,q],[d,y,q],[d,y,p],[a,y,p]];
const quad=(pts,c)=>b.pushQuad(0,...pts,c);
function solid(a,d,p,q,h,low){
  viewColl.push(coll.length);
  coll.push({pts:rect(a,d,p,q),h,low});
}
function block(a,d,p,q,y,h,c,r=c){
  prism(b,rect(a,d,p,q),y,h,c,{roofHex:r,bottom:y>0});
  solid(a,d,p,q,h,y>0?y:undefined);
}

// Walk and draw on the same planes. The apron tapers into the hill
// on three sides and goes beneath the front edge of the stacks.
function grade(a,d,p,q,y,c=stone,end=y,across=false){
  const du=across?(end-y)/(d-a):0,dv=across?0:(end-y)/(q-p);
  const [dx,dz]=toWorld(du,dv,ry);
  plat.push({pts:project(rect(a,d,p,q)),slope:[y-du*a-dv*p,dz,0,dx]});
  quad([[a,across?y:end,q],[d,end,q],[d,across?end:y,p],[a,y,p]],c);
}
const stair=9.01,level=12.01,reach=26.23,begin=29.59,run=.43,toe=begin+6*run;
const walk=33.83,end=40.13;
function verge(a,d,p,q,r,s,t,u){
  function facet(P,U,V,W,dh,dv){
    const [dx,dz]=toWorld(dh,dv,ry);
    plat.push({pts:project(P),slope:[U[1]-dh*U[0]-dv*U[2],dz,0,dx]});
    b.pushTri(0,U,W,V,moss);
  }
  const [A,B,C,D]=rect(a,d,p,q),R=[a,r,p],S=[d,s,p],T=[d,t,q],U=[a,u,q];
  facet([A,B,C],R,S,T,(s-r)/(d-a),(t-s)/(q-p));
  facet([A,C,D],R,T,U,(t-u)/(d-a),(u-r)/(q-p));
}
const height=u=>step-(step-foot)*Math.max(0,Math.min(1,(Math.abs(u-mid)-level)/(reach-level)));
grade(mid-level,mid+level,entry-.31,begin,step);
for(let i=0;i<6;i++){
  const h=step-.175*i,v=begin+i*run;
  grade(mid-stair,mid+stair,v,v+run,h,i%2?stone:concrete);
  quad(front(mid-stair,mid+stair,h-.175,h,v+run),slate);
  quad(tile(mid-stair,mid+stair,v+.352,v+.409,h+.007),pale);
}
for(const sign of [-1,1]){
  const at=u=>mid+sign*u;
  const range=(u,v)=>sign>0?[at(u),at(v)]:[at(v),at(u)];
  // The side ramps cross the frontage at 1:13.5. Leave a 3 m turning
  // landing at their heads and a flat passage below the last riser.
  for(const [u,v] of [[stair,level],[level,reach]]){
    const [a,d]=range(u,v),y=height(a),h=height(d);
    grade(a,d,begin,toe,y,concrete,h,true);
    quad([[a,foot-.12,toe],[d,foot-.12,toe],[d,h,toe],[a,y,toe]],concrete);
    if(u===level){
      const [s,t]=range(level,16.3),[m,n]=range(16.3,reach);
      grade(s,t,entry-.31,begin,height(s),stone,height(t),true);
      grade(m,n,face-.16,begin,height(m),concrete,height(n),true);
    }
  }
  const outer=sign<0?64.49:61.37;
  const [a,d]=range(reach,35.4);
  grade(a,d,face-.16,toe,foot);
  const [k,l]=range(35.4,outer),[e,f]=range(outer,outer+10.58);
  const h=sign<0?foot:1.99;
  grade(k,l,join-.17,18.71,h,stone,foot);
  grade(k,l,18.71,toe,foot);
  const levels=[[-6.6,-2.58],[join-.17,h],[18.71,foot],[walk,foot],[end,-1.79]];
  for(let i=1;i<levels.length;i++){
    const [p,m]=levels[i-1],[q,n]=levels[i];
    const t=-2.91;
    if(sign<0)verge(e,f,p,q,t,m,n,t);
    else verge(e,f,p,q,m,t,t,n);
  }
}
grade(lo,hi,toe,walk,foot);
grade(lo,hi,walk,end,foot,stone,-1.79);

// Folded steel nosings along the open sides. The two short returns
// close the exposed ends of the upper landing without cutting across
// the approach from the lawn.
for(const offset of [-stair,-3,3,stair]){
  const u=mid+offset;
  const w=Math.abs(offset)===stair?.106:.052;
  const head=begin+.231,tail=toe+.151;
  for(const h of [.69,.94]){
    bar([u-w,step+h,head],[u-w,foot+h,tail],.03);
    bar([u+w,step+h,head],[u+w,foot+h,tail],.03);
  }
  for(let j=0;j<=3;j++){
    const v=head+(tail-head)*j/3,y=step-.35*j;
    box(u-.042,u+.042,y-.137,y+.957,v-.049,v+.049,zinc);
    box(u-w-.04,u+w+.04,y+.87,y+.916,v-.031,v+.031,steel);
  }
  solid(u-w-.028,u+w+.028,head-.067,tail+.088,step+.94,foot-.25);
  if(Math.abs(offset)!==stair)continue;
  const s=Math.sign(offset),start=u+.101*s,finish=mid+s*reach;
  box(start-.091,start+.091,foot-.153,step+.076,begin+.01,toe+.047,concrete);
  solid(start-.091,start+.091,begin+.01,toe+.047,step+.113,foot-.16);
  // Each rail bends on the change of grade at the head of the ramp.
  for(const [a,d,n] of [[start,mid+s*level,2],[mid+s*level,finish,9]]){
    for(const h of [.51,.978])bar([a,height(a)+h,toe-.065],[d,height(d)+h,toe-.065],.033);
    for(let i=0;i<n;i++){
      const k=a+(d-a)*i/n;
      box(k-.035,k+.035,height(k)-.02,height(k)+1.013,toe-.104,toe-.025,zinc);
    }
    const k=Math.min(a,d),m=Math.max(a,d);
    solid(k,m,toe-.119,toe+.018,Math.max(height(a),height(d))+.992,foot-.05);
    quad(front(k,m,foot-.078,foot-.021,toe+.011),slate);
    for(let i=1;i<=n;i++){
      const u=a+(d-a)*i/n,y=height(u);
      quad(front(u-.012,u+.012,foot-.089,y,toe+.011),slate);
      quad(front(u-.029,u+.029,y-.125,y-.067,toe+.014),zinc);
    }
  }
  box(finish-.044,finish+.044,foot-.091,foot+1.024,toe-.126,toe-.009,iron);
}
for(let i=-10;i<=10;i++){
  const u=mid+i*.857;
  quad(tile(u-.008,u+.008,entry+.231,begin,step+.009),0x99958d);
}
for(let i=0;i<8;i++){
  const v=entry+.211+i*1.081;
  quad(tile(mid-stair,mid+stair,v,v+.018,step+.011),0x958e85);
}
// Multiple independent guidance strips lead to the door groups.
for(const offset of [-6,0,6]){
  const u=mid+offset;
  for(const v of [entry+.693,begin-.477,toe+.41]){
    for(let i=-2;i<=2;i++)quad(tile(u+i*.337-.159,u+i*.337+.159,v-.148,v+.147,
      (v<toe?step:foot)+.019),0xc1a467);
  }
}

// Quiet stone bands cross the two terraces. A row of joint lines
// follows the upper change of grade. Avoid strips floating above a
// lower-resolution tile, in particular at the eastern end.
for(const s of [-1,1]){
  const n=s<0?64.49:61.37;
  const Y=v=>foot+(s>0?.71:0)*Math.max(0,(18.71-v)/14.07);
  const [a,d]=[mid+s*35.44,mid+s*n].sort((a,b)=>a-b);
  function inset(a,d,p,q,c,dy=.013){
    quad([[a,Y(q)+dy,q],[d,Y(q)+dy,q],[d,Y(p)+dy,p],[a,Y(p)+dy,p]],c);
  }
  for(let i=0;i<13;i++){
    const u=a+(d-a)*(i+.5)/13;
    for(const [p,q] of [[5.28,18.71],[18.71,walk]]){
      inset(u-.021,u+.019,p,q,0x807e75);
      if(i%3===0)inset(u+.019,u+.234,p,q,0x948d80);
    }
  }
  for(let i=0;i<=22;i++){
    const v=5.451+1.251*i;
    inset(a,d,v,v+(i%6?.028:.292),i%6?0x807e75:slate,.018);
  }
  // Keep a clear route between the rim seats and the glazing.
  for(const c of [mid+43.08*s,mid+49.632*s,mid+57.16*s]){
    const p=23.814,q=25.591,r=1.569;
    prism(b,rect(c-r,c+r,p,q),foot-.045,foot+.384,slate);
    // The foot collider samples half a metre above the pavement.
    // Include the timber seat, not just the lower concrete base.
    solid(c-r,c+r,p,q,foot+.517,foot-.045);
    solid(c-r+.198,c+r-.198,p+.201,q-.432,foot+1.081,foot+.481);
    box(c-r+.006,c+r-.006,foot+.369,foot+.449,p+.021,q-.016,pale);
    box(c-r+.198,c+r-.198,foot+.398,foot+.482,p+.201,q-.432,0x514636);
    for(let j=0;j<4;j++)box(c-r+.018,c+r-.018,foot+.439,foot+.517,
      q-.411+j*.107,q-.317+j*.107,j%2?0x956446:0x80593e);
    for(let j=0;j<6;j++){
      addBlob(b,{x:c-1.14+j*.456,y:foot+.689,z:p+.736+.308*(random()-.5),
        rx:.375,ry:.379+.423*random(),rz:.587,sub:1,seed:47731+j,
        midHex:[0x737e43,0x536939,0x6e8448][j%3]});
    }
  }
}
// Stone joints and slab edges continue down the front apron.
for(let j=-32;j<=30;j++){
  const u=mid+j*1.932;
  quad(tile(u,u+.024,toe,walk,foot+.012),0x756f6a);
  quad([[u,-1.777,end],[u+.024,-1.777,end],[u+.024,foot+.013,walk],[u,foot+.013,walk]],slate);
}
for(const v of [32.49,33.57])quad(tile(lo+.056,hi-.041,v,v+.063,foot+.021),slate);

// The lighter range behind the two projecting bookends is one bay
// lower. At the west end the open corner is framed, not glazed.
block(lo,hi,back,join,base,lower-.32,brick,roof);
parapet(b,rect(lo,hi,back,join),lower-.32,.32,iron,{t:.286,copeHex:zinc});
for(const [a,d] of wings){
  block(a,d,join-.16,face,base,high-.467,ink,roof);
  parapet(b,rect(a,d,join-.16,face),high-.467,.467,iron,{t:.292,copeHex:zinc});
  box(a-.266,d+.266,high-.663,high-.107,face-.091,face+.572,iron);
  box(a-.277,d+.277,high-.149,high-.087,face-.094,face+.584,zinc);
  box(a-.073,d+.073,foot-.49,step+.315,face-.049,face+.431,slate);
}
block(left+.003,right-.003,join-.329,entry,base,lobby-.373,ink,roof);
parapet(b,rect(left+.003,right-.003,join-.329,entry),lobby-.373,.373,zinc,{t:.291});
block(-66.48,-65.53,back+.011,join,base,lower-.537,iron);
block(-65.54,lo+.002,back+.069,join,lower-.612,lower-.044,coal);
block(-65.53,lo,back+.43,join-.494,base,9.019,brick,zinc);
box(-66.61,lo+.203,lower-.487,lower+.037,join,join+.56,zinc);

// Paint into the two existing glass maps. The long wall, the upper
// screens, the brickwork and the sliding leaves have separate UVs.
// Keep the last 30 rows at the bottom for the ordinary rear windows.
function pixel(x,y,base,glow){
  const k=4*(512*y+x);
  for(let i=0;i<3;i++){
    day.data[k+i]=Math.max(0,Math.min(255,Math.round(base[i])));
    night.data[k+i]=Math.max(0,Math.min(255,Math.round(glow[i])));
  }
}
function panel(P,a,y,d,h){
  if(!b.pushQuad(BUCKET.WATER,...P,0xffffff))throw Error('Empty display');
  uv.push(a/512,h/512,d/512,h/512,d/512,y/512,a/512,y/512);
}
// Three illuminated stacks seen behind the glass in the evenings.
// Small silhouettes vary between long-necked bottles, bowls and jars.
const pots=Array.from({length:3*9*5},()=>Math.floor(6*random()));
for(let j=0;j<202;j++)for(let i=0;i<412;i++){
  const u=i/412,t=j/202;
  const g=(u-.5)*6+1.5,n=Math.floor(g),v=(g-n-.094)/.812;
  const y=(t-.158)*11.61,k=Math.floor(y);
  const tower=n>=0&&n<3&&v>=0&&v<1&&k>=0&&k<9;
  const light=.66+.199*Math.cos(13*u+6*t)+.04*Math.cos(57*u-8*t);
  const screen=Math.abs(u-.5)>.29,blind=screen?i%2*8+11:0;
  let warm=light*(t<.11?.74:t<.83?.62:.39),ink=0;
  if(tower){
    const l=v*5,r=Math.floor(l),form=pots[(n*9+k)*5+r];
    const X=Math.abs(l-r-.5),Y=y-k;
    const neck=form===0?.17:form===1?.10:.4;
    const v0=form===1?.04:form===4?.45:.23;
    const jar=Y>v0&&Y<.91&&X<(Y<.41?neck:
      (.315+.054*(form%3))*Math.sqrt(Math.max(0,1-((Y-.65)/.37)**2)));
    const grid=X>.456||Y<.083||Y>.936||k===4;
    warm=grid?.117:jar?.223+.065*form:1.09-.268*Y;
    ink=grid?-32:jar?-18:11;
  }
  const band=t>.444&&t<.518;
  if(band)warm*=.39;
  if(t<.102&&Math.abs((u*11)%1-.4)<.244&&t>.078)warm=1.12;
  const cast=54+75*(1-t)+14*Math.cos(4*u-t)+13*Math.cos(10*t+u*6)+ink+blind;
  const dayTone=[cast+13,cast+25,cast+29],nightTone=[255*warm,194*warm,102*warm];
  // Original perforated window graphic. The handles, rim, pale jar and
  // the two smaller silhouettes are new drawings. No exhibition artwork.
  const X=(i-206)/41,Y=(j-18)/113;
  if(Math.abs(X)<1&&Y>=0&&Y<1){
    let dye=[32,56,65];
    if(Math.hypot((X+.381)*41,(Y-.331)*113)<18.9)dye=[215,145,77];
    if(Math.abs(X)>.91||Y<.033||Y>.947)dye=[125,160,144];
    if(Y>.762&&Y<.781)dye=[211,175,112];
    if(Y>.222&&Y<.273&&Math.abs(X-.112)<.173||
        Y>.261&&Y<.740&&Math.hypot((X-.112)/.531,(Y-.507)/.251)<1||
        Y>.707&&Y<.754&&Math.abs(X-.112)<.218)dye=X<.301?[239,229,199]:[201,207,183];
    if(Y>.617&&Y<.754&&Math.abs(X+.523)<.236*(1.02-(Y-.617)*3.27))dye=[147,179,147];
    if(Math.abs(X-.63)<.091&&Y>.483&&Y<.588||
        Math.abs(X-.63)<.175&&Y>.566&&Y<.754)dye=[186,106,62];
    if(Y>.824&&Y<.89&&Math.abs(X)<.733&&i%9<4)dye=[196,162,98];
    for(let n=0;n<3;n++){
      dayTone[n]=.736*dye[n]+.264*dayTone[n];
      nightTone[n]=.316*dye[n]+.684*nightTone[n];
    }
  }
  pixel(2+i,36+j,dayTone,nightTone);
}
// Four neighbouring panes, each with a different view through the
// lower louvres. The tops catch the pale sky above the dark trees.
for(let i=0;i<168;i++)for(let j=0;j<196;j++){
  const bay=Math.floor(i/42),u=i%42/42,v=j/196;
  const bar=u<.057||u>.945,screen=v>.418,lit=(bay===1||bay===2)&&v<.71;
  const horizon=.306+.061*Math.sin(i*.093)+.014*Math.cos(i*.45);
  const value=bar?25:screen?41+(i%3===1?17:0)+6*Math.sin(i/17)+7*(v<.71):
    122-36*v+13*Math.cos(i*.172)-47*(v>horizon)+4*(i%2);
  const q=bar?.027:lit?(screen?i%3===1?.17:.295:.717):.048;
  pixel(i+1,j+245,[value,value+(screen?19:12),value+21],[251*q,205*q,124*q]);
}
for(let j=0;j<196;j++)for(let i=0;i<128;i++){
  const row=Math.floor(j/7),head=(i+row%2*10)%20;
  const t=j%7===0||!head?91:44+(row*29+Math.floor((i+row%2*10)/20)*7)%17;
  pixel(181+i,245+j,[t+5,t+3,t],[2,3,4]);
}

// Double flanges and a dark web make the mullions read at a grazing
// angle. The brick panels skip the transoms so the piers run unbroken.
function lattice(p,q,n,y,h,mode){
  const f=wallFrame(p,q),w=f.L/n;
  const detail=mode==='stack',centre=mode==='court',r=detail?.382:.242;
  const wall=(a,d,y,h,t)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
  const span=h-y;
  for(let j=0;j<n;j++){
    const k=j*w,m=(j+1)*w,i=(n-j)%4;
    const blank=mode==='brick'&&(j%5===2||j%8===0);
    const corners=wall(k,m,y,h,.089);
    if(blank){
      for(let l=0;l<4;l++)
        panel(wall(k,m,y+span*l/4,y+span*(l+1)/4,.089),181.5,245.5,308.5,440.5);
    }else{
      panel(corners,1.5+i*42,245.5,42.5+i*42,440.5);
      for(const s of [.127,.311,.584,.788,.896]){
        const d=y+s*span;
        quad(wall(k,m,d-.034,d+.033,.119),ink);
      }
      for(const s of [k+.188,m-.188])quad(wall(s-.023,s+.023,y,h,.123),iron);
    }
    // Separate dark metal transoms at the sill, belt and clerestory.
    if(blank)continue;
    for(const t of [0,.302,.593,.981]){
      const c=y+span*t;
      if(detail||centre){
        rib(b,f,k+.068,m-.068,c,c+.226,.056,r-.104,coal,{ends:false});
        quad(wall(k+.071,m-.071,c+.042,c+.083,r-.093),zinc);
      }else quad(wall(k,m,c,c+.191,r-.114),coal);
    }
  }
  for(let j=0;j<=n;j++){
    const k=j*w;
    rib(b,f,k-.103,k+.103,y-.14,h+.036,-.027,r,coal);
    if(detail||centre){
      rib(b,f,k-.147,k+.147,y+.001,h+.014,r-.044,r+.032,iron,{ends:false});
      quad(wall(k-.127,k-.074,y+.002,h-.007,r+.041),zinc);
      quad(wall(k+.026,k+.088,y+.002,h-.007,r+.043),ink);
    }
  }
  rib(b,f,-.139,f.L+.139,h-.032,h+.072,.019,r+.051,zinc);
  rib(b,f,-.147,f.L+.147,y-.214,y-.027,.026,r+.052,iron);
}
for(const [a,d] of wings){
  lattice([d,face],[a,face],9,step+.326,gable,'stack');
  lattice([a,face],[a,join+.018],11,step+.18,gable,a===right?'court':'brick');
  lattice([d,join+.018],[d,face],11,step+.18,gable,d===left?'court':'brick');
  for(const u of [a,d]){
    box(u-.264,u+.246,gable-.11,high-.053,join,face+.382,iron);
    box(u-.256,u+.261,foot-.39,step+.387,join,face+.35,slate);
  }
  viewWalls.push([a-.345,d+.345,face-.11,face+.58,foot-.27,high],
    [a-.384,a+.073,join,face,foot-.27,high],[d-.075,d+.384,join,face,foot-.27,high]);
}
lattice([wings[0][0],join],[lo,join],15,step+.12,lower-.672,'brick');
lattice([hi,join],[wings[1][1],join],13,step+.12,lower-.672,'brick');
lattice([hi,back],[hi,join],10,step+.087,lower-.573,'brick');
for(const [a,d,y,h] of [[-66.39,-65.61,.59,lower-.68],[-65.51,lo+.062,4.78,9.04]]){
  const v=a< -66?join+.061:join-.411;
  for(let j=0;j<4;j++)panel(front(a,d,y+(h-y)*j/4,y+(h-y)*(j+1)/4,v),181.5,245.5,307.5,440.5);
  for(const u of [a,d])box(u-.081,u+.081,y,h,v-.113,v+.129,coal);
}
for(let j=0;j<2;j++){
  const u=-65.46+1.709*j;
  panel(front(u,u+1.491,1.68,4.761,join-.403),43.5,334,84.5,439);
  for(const y of [1.64,2.64,4.641])box(u,u+1.48,y,y+.113,join-.501,join-.281,iron);
}
for(let j=0;j<16;j++){
  const u=lo+j*(hi-lo)/16,d=lo+(j+1)*(hi-lo)/16;
  const f=wallFrame([u,back],[d,back]);
  rib(b,f,-.171,.174,.7,lower-.21,-.023,.312,coal);
  for(const y of [3.17,8.94]){
    if((j+Math.floor(y))%5===1)continue;
    glass(front(d-.619,u+.619,y,y+3.917,back-.061),5,1,j*5%57,0);
    for(const k of [y-.129,y+3.849])rib(b,f,.557,f.L-.557,k,k+.204,.012,.256,iron);
  }
}

// The steel fins stand proud of the lantern and pass above the
// parapet. From the side the central panes are clearly set back.
panel(front(left+.018,right-.018,step+.014,lobby-.264,entry+.055),3,37,413,237);
const pitch=1.811;
for(let j=-9;j<=9;j++){
  const u=mid+j*pitch;
  box(u-.042,u+.042,step,lobby-.149,entry+.029,entry+.132,iron);
  if(Math.abs(j)<2||Math.abs(j)>7)continue;
  const y=Math.abs(j)<6?step+4.971:step;
  box(u-.193,u+.193,y,top-.031,entry+.146,entry+.263,iron);
  box(u-.102,u+.102,y,top-.092,entry+.236,entry+1.169,coal);
  box(u-.184,u+.184,y,top,entry+1.141,entry+1.284,iron);
  quad(front(u-.152,u-.092,y+.066,top-.064,entry+1.294),edge);
  for(let k=0;k<6;k++){
    const h=step+1.097+2.619*k;
    if(h<y)continue;
    box(u-.241,u+.238,h,h+.097,entry+.33,entry+.874,zinc);
  }
  solid(u-.183,u+.183,entry+.029,entry+1.295,top,y);
}
for(let j=0;j<12;j++){
  const h=step+1.33*(j+1);
  box(left+.021,right-.021,h,h+.047,entry+.057,entry+.114,zinc);
}
box(left+.126,right-.126,lobby-.351,lobby+.045,entry-.097,entry+.216,iron);
const doorPitch=4.29,leaf=1.654;
for(let j=-1;j<=1;j++){
  const u=mid+j*doorPitch,a=u-leaf,d=u+leaf;
  const panes=entrance({left:2+127*(j+1),top:445,leaves:2,slot:j+2,glow:.665});
  for(let k=0;k<2;k++){
    const m=a+k*leaf,n=m+leaf;
    panes(front(m,n,step+.014,step+2.657,entry+.202),k);
    for(const h of [.141,2.443])box(m,n,step+h,step+h+.054,entry+.191,entry+.288,iron);
    quad(front(m,n,step+1.018,step+1.097,entry+.215),edge);
    for(let l=0;l<8;l++){
      const t=m+.091+.197*l;
      quad(front(t,t+.095,step+1.031,step+1.082,entry+.221),silver);
    }
    const h=k?m+.142:n-.142;
    for(const y of [.751,1.28])box(h-.03,h+.03,step+y,step+y+.031,entry+.207,entry+.39,zinc);
    box(h-.029,h+.029,step+.699,step+1.371,entry+.363,entry+.416,silver);
  }
  for(const k of [a,u,d])box(k-.054,k+.054,step,step+2.721,entry+.042,entry+.294,iron);
  box(a-.212,d+.212,step+2.624,step+2.895,entry+.027,entry+.39,zinc);
  lit(front(u-.087,u+.087,step+2.692,step+2.787,entry+.407),'amber');
  viewWalls.push([a-.224,d+.224,entry,entry+.422,step,step+2.90]);
}
viewWalls.push([left,right,entry,entry+.176,step,lobby]);

// A recessed line of downlights, graphite fascia and two end posts
// shade the three pairs of doors.
const eave=26.63,lintel=step+4.68;
block(mid-9.44,mid+9.44,entry-.059,eave,lintel,lintel+.49,iron,zinc);
box(mid-9.495,mid+9.495,lintel-.021,lintel+.636,eave-.119,eave+.056,coal);
box(mid-9.512,mid+9.512,lintel+.578,lintel+.665,eave-.15,eave+.072,edge);
viewWalls.push([mid-9.53,mid+9.53,entry,eave+.12,lintel-.039,lintel+.669]);
for(const s of [-1,1]){
  const u=mid+9.12*s;
  block(u-.161,u+.161,eave-.574,eave-.219,step-.012,lintel,coal);
  box(u-.208,u+.208,step,step+.231,eave-.611,eave-.179,slate);
  box(u-.088,u+.088,step+.226,lintel,eave-.262,eave-.193,zinc);
  solid(u-.223,u+.223,eave-.628,eave-.177,step+.231,step-.13);
}
for(let j=0;j<=10;j++){
  const u=mid+1.686*(j-5);
  box(u-.035,u+.035,lintel-.063,lintel+.007,entry+.04,eave-.09,zinc);
  for(const v of [entry+.892,eave-.855]){
    const light=tile(u-.158,u+.158,v-.066,v+.066,lintel-.079);
    lit(light.reverse(),'warm');
  }
}
letters(b,name,{x:mid-6.4,y:lintel+.116,z:eave+.083,h:.373,hex:0xf1eee0,
  weight:.119,depth:.074,track:.17});
// Low service cores and vents are below the parapet of the stacks.
for(const u of [-43.5,40.91]){
  box(u-6.84,u+6.84,lower-.373,lower+1.35,-12.49,-4.32,zinc);
  box(u-6.98,u+6.98,lower+1.309,lower+1.478,-12.58,-4.16,roof);
  for(let i=0;i<7;i++)quad(front(u-5.71,u+5.71,lower+.071+i*.136,lower+.144+i*.136,-4.307),ink);
}
const far=[
  farBox(-.58,-5.36,131.78,20.34,base,lower-base,'#404749',ry),
  ...wings.map(([a,d])=>farBox((a+d)/2,(face+join)/2,d-a,face-join,base,high-base,'#323d41',ry)),
  farBox(mid,(entry+join)/2,right-left,entry-join,base,lobby-base,'#97a8ab',ry),
  farBox(mid,23.79,18.99,5.81,lintel,.65,'#303638',ry),
  ...[-6,-4,-2,2,4,6].map(i=>farBox(mid+i*pitch,entry+.61,.323,1.26,
    lintel+.5,top-lintel-.5,'#343a3c',ry)),
];
await writeOffice({id:'paju-folk-archive',name,title:'National Folk Museum of Korea, Paju',
  gu:'경기 파주시',x,z,ry,dem:19.25,top,deck:lower,groundOffset:[...toWorld(mid,entry,ry),0],
  plan,coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),radius:88,
  treeRadius:24.89,treeOffset:toWorld(mid,23.91,ry),excludeYards:true,preserveYardRows:true,
  ...facade,shareVertices:true,packColors:true,glassShadow:true,
  notes:'Original model, screens and painted display cabinets by scripts/gen-paju-folk-archive.mjs. OpenStreetMap contributors (ODbL), way 1034082931. Exterior, roof, shelving, finishes and site levels estimated. See audit/regional-landmarks/paju-folk-archive.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-52.1,-5.6,16.76,'서쪽'],[-34.33,-5.73,16.28,'서고'],[-10.98,-5.41,16.23,'후면'],
  [14.09,-5.86,17.02,'중앙'],[36.32,-5.37,16.59,'동고'],[53.7,-5.02,15.98,'동쪽'],
  [-23.54,17.49,16.21,'자료동'],[28.31,17.66,16.34,'전시동'],
  [-19.19,29.13,8.78,'우회로'],[23.72,29.28,8.64,'경사로'],
  [-70.06,5.82,4.82,'열주'],[-64.34,15.34,5.79,'북서쪽 진입로'],
  [-60.33,28.38,6.62,'돌마당'],[-69.18,33.54,4.94,'잔디 경계'],
  [-47.87,34.93,3.61,'인도'],[-39.73,25.81,4.67,'휴게석']
]);
