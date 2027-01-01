// United Nations Peace Memorial Hall, Busan. The entrance court,
// folded glazing and upper walk were studied from the operator's
// plans and outdoor views. Dimensions and grading are estimates.
// Footprint based on the lot mapped as OpenStreetMap way 1052169463
// (OpenStreetMap contributors, ODbL).
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {prism,parapet,flat,farBox,toWorld,toLocal} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {memorialCourt,memorialPalette} from './lib/memorial-court.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=186648,z=270925,ry=2.71614,deck=1.18,skirt=-14,top=30.78,roof=18.81;
const facade=civicGlass({seed:1052169463,base:[7,81,124],occupancy:.32,rough:.19,metal:.33});
const {b,lit,glass}=facade;
const rng=mulberry32(1052169463);
const {zinc,coal,lead,black,brass,granite,ash,chalk,ivory,fog,pewter,steel,silver,leaf,ink,basalt,slate,wood}=memorialPalette;
const {coll,plat,projected,face,beam,pole,wall,solid,elevation,court,along,surface,paving,rail,stair}
  =memorialCourt(facade,ry,skirt);
const viewColl=[];
// The exclusion follows the outside of the walls and paths in world
// axes so the parking grid cannot run under the stairs or the plaza.
const plan=[
  [-27.9,-34.82],[-26.56,-26.51],[-27.54,-26.36],[-26.81,-21.81],[-25.62,-22.01],
  [-26.68,-20.99],[-25.94,-16.38],[-25.34,-16.47],[-22.43,12.25],[-20.29,23.32],
  [-15.33,27.48],[-15.3,34.38],[-13.02,34.37],[-12.4,42.43],[-0.54,47.44],
  [14.93,42.62],[19.16,46.96],[29.38,45.07],[29.94,36.04],[29.23,31.57],
  [29.17,17.21],[31.07,17.21],[30.96,-4.6],[29.52,-16.05],[35.27,-31.22],
  [28.73,-33.7],[29.53,-35.47],[26.39,-36.9],[27.53,-39.4],[21.4,-42.18],
  [30.21,-62.11],[15.5,-68.77],[6.33,-49.01],[-0.4,-52.06],[-1.62,-49.36],
  [-8.29,-52.38],[-11.92,-44.37],[-17.3,-46.7],[-18.05,-45.04],[-26.25,-45.89],
  [-27.71,-37.5],[-27.41,-34.82]
];
const body=court.plan;
const oyster=0xc3bcad,clay=0xb67657,redstone=0x9e5d46,sky=0x51869a;
const fleet=0x233d54,blue=0x255d83,umbra=0x243b4b,pine=0x3c5e42;

// The stepped site faces the valley. On the surveyed hill the
// untouched terrain rises through the plaza and terraces. Estimate
// the cut only inside this tile, referenced to the lower approach.
// Leave the offline surface, water and lower samples as they are.
function forecourtGrade(){
  const ref=9413,cells=[];
  for(let j=87;j<=98;j++)for(let i=62;i<=72;i++){
    const q=j*105+i;
    const dx=186000+(i-2)*10-x,dz=270000+(j-2)*10-z;
    const [u,v]=toLocal(dx,dz,ry);
    if(q===ref||v< -27||v>53.31||u< -27.76||u>35.15)continue;
    // Preserve the residential road behind the upper terrace,
    // including the cells that feed its verges.
    if(u>=14&&v<=6.5)continue;
    // Allow for the diagonal of each ten metre ground cell. The
    // flag bases and the pavement below the overhang sit inside it.
    const edge=v>=14&&v<=42;
    const outside=edge?Math.max(0,-u-13.58,u-34.85):Math.max(0,-u-6.14,u-21.62);
    // Keep a shoulder under the exhibition wing. It steps the cut
    // towards the uphill cells, out of view from the paved apron.
    const rear=Math.max(0,(u>22?19.17:u>11.6?13.21:11.73)-v);
    const back=Math.min(15.31,1.115*rear);
    const hill=1.01*outside+back+.63*Math.max(0,-v-12.1);
    const y=3.6+hill-.056*Math.max(0,v-27);
    if(y<21.8)cells.push([q-ref,Math.round(y*10)]);
  }
  const row=[186,270,ref,cells,1,[],[],null,[],true];
  writeLandmarkPads([row]);
}
forecourtGrade();

// Roof lines converge at the northeast corner over the entry court.
// The projecting terracotta hall follows the diagonal, not the axis
// of the doors. It sits above the darker set-back wall below.
const tip=[14.86,30.94],corner=[38.87,19.94],heel=[15.31,-15.61];
const prow=elevation(tip,corner),inside=elevation(heel,tip),road=elevation(corner,heel);
const wedge=[tip,corner,heel];
const cloud=0x8cadbf;
function curtain(f,l,r,y,h,d,n,rows,seed=2,slope=0){
  const {P,Q,tile}=f;
  const H=t=>h+slope*(t-l);
  const p=(u,v)=>P(u,v,d);
  const edge=(u,y,h,dep,w,c)=>tile(u-w,u+w,y,h,dep,c);
  for(let i=0;i<n;i++){
    const a=l+(r-l)*i/n,b=l+(r-l)*(i+1)/n;
    const down=y+.124;
    glass([p(a,down),p(b,down),p(b,H(b)),p(a,H(a))],1,rows,(i+seed)%62,13+seed%9);
    if(i%3===1)lit([P(a,H(a)-1.71,d+.017),P(b,H(b)-1.71,d+.017),
      P(b,H(b)-.081,d+.017),P(a,H(a)-.081,d+.017)],i%2?'sky':'frost');
    edge(a,y,H(a)+.063,d+.043,.052,fleet);
    if(i%4===0)edge(a-.032,y,H(a),d+.068,.018,cloud);
  }
  edge(r,y,H(r),d+.04,.052,umbra);
  for(let j=0;j<=rows;j++){
    const t=j/rows,A=y+(H(l)-y)*t,B=y+(H(r)-y)*t,q=d+.094;
    face([P(l,A-.054,q),P(r,B-.054,q),P(r,B+.054,q),P(l,A+.054,q)],umbra);
    if(j>0&&j%2===0){
      const a=q+.016;
      face([P(l,A-.136,a),P(r,B-.136,a),P(r,B-.071,a),P(l,A-.071,a)],sky);
    }
  }
}

// The planted triangular roof sits within the glass rim. A strip
// of timber continues along it towards the observation shaft.
{
  const base=[[15.35,29.28],[37.79,18.65],[15.56,-14.91]];
  solid(base,skirt,5.69,basalt);
  solid(wedge,5.67,roof,umbra,leaf);
  curtain(prow,0,prow.L,5.71,roof,.031,15,6);
  curtain(inside,0,inside.L,5.71,roof,.045,26,6,7);
  curtain(road,0,road.L,5.71,roof,.042,24,6,21);
  for(const f of [inside,prow,road]){
    f.block(0,f.L,roof-.14,roof+.13,-.24,.103,ivory);
    f.block(0,f.L,5.59,5.79,-.32,.121,ash);
    f.tile(0,f.L,5.61,5.66,.168,slate);
  }
  const inset=wedge.map(([u,v])=>[23.14+.88*(u-23.14),11.76+.88*(v-11.76)]);
  parapet(b,inset,roof,.48,ivory,{t:.19,copeHex:chalk});
  flat(b,[[17.66,-7.26],[17.36,22.45],[21.73,20.36],[20.17,-3.11]],roof+.018,wood);
  for(let i=0;i<21;i++){
    const a=-3.04+i*1.02;
    flat(b,[[17.73,a],[17.73,a+.04],[20.04,a+.04],[20.04,a]],roof+.034,0x563b32);
  }
}

{
  const f=prow,{P,screen,tile,word,plan,block}=f;
  const A=1.63,B=20.06,C=1.92,D=5.33,H=15.04;
  solid(plan(A,B,-2.43,C),D,H,redstone,granite);
  const tones=[0xc48462,0xbd7a56,0xc27e5c,0xc0815b,0xbd7c5a,0xb97859];
  function brick(g,l,r,v,n){
    for(let i=0;i<n;i++)for(let j=0;j<14;j++){
      const x=l+(r-l)*i/n,y=D+.033+(H-D)*j/14;
      g.tile(x+.016,x+(r-l)/n-.016,y,y+.651,v,tones[(rng()*tones.length)|0]);
    }
  }
  brick(f,A,B,C+.026,12);
  const edge=elevation(f.point(A,-1.36),f.point(A,C));
  const farEdge=elevation(f.point(B,C),f.point(B,-1.28));
  brick(edge,0,edge.L,.024,3);
  brick(farEdge,0,farEdge.L,.024,3);
  const L=7.15,R=17.08,y=7.74,h=11.67;
  tile(L-.17,R+.17,y-.15,h+.15,C+.047,coal);
  screen(L,R,y,h,C+.064,7,2,29,14);
  for(let i=0;i<7;i++){
    const u=L+i*(R-L)/7;
    lit(f.Q(u+.063,u+1.347,y+.07,y+1.34,C+.171),i%3?'shade':'frost');
    tile(u-.061,u+.043,y,h,C+.195,silver);
  }
  tile(L,R,y+1.35,y+1.49,C+.211,silver);
  for(const [l,r] of [[L-.171,L-.073],[R+.073,R+.171]]){
    block(l,r,y-.13,h+.15,C+.06,C+.294,ash);
  }
  for(const a of [y-.15,h+.04])block(L-.15,R+.15,a,a+.114,C+.043,C+.296,granite);
  // Shadow letters against the masonry carry the name. No emblem.
  word('유엔평화기념관',7.15,13.43,C+.103,.991,ink,.086,.162);
  word('유엔평화기념관',7.06,13.53,C+.197,.991,chalk,.086,.114,true);
  tile(A,B,D-.024,D+.044,C+.083,clay);
  for(const t of [3.76,11.64,18.05]){
    lit([P(t,D-.021,C-.57),P(t+.46,D-.021,C-.57),
      P(t+.46,D-.021,C-1.06),P(t,D-.021,C-1.06)].reverse(),'warm');
  }
}

// Several low roofs step up from the forecourt towards the tower.
// The clear span between the masonry pier and the long blue wall
// is the sheltered part of the approach.
const lower=5.57,middle=8.69,plinth=12.04,terrace=17.91,door=19.82;
{
  const {Q,tile,P,block,screen,word}=court;
  viewColl.push(coll.length);
  solid(body(-8.05,15.38,5.82,door),skirt,lower,pewter);
  solid(body(-8.05,15.39,5.82,16.71),lower-.04,middle,umbra);
  // The upper roofs meet at the same joint as their walls. The
  // flag ledge and the porch start at the outer edge of each roof.
  solid(body(-8.05,15.4,5.83,10.61),middle-.04,plinth,ash);
  solid(body(-7.94,15.33,-1.23,5.83),skirt,plinth,fog);
  solid(body(-.19,12.86,.18,.36),plinth,terrace,ash);
  solid(body(-6.61,-1.66,19.79,25.41),skirt,11.67,slate);
  solid(body(-8.13,-1.55,7.26,21.49),skirt,11.65,ash);
  const corners=[elevation([-6.61,25.41],[-1.66,25.41]),elevation([-1.66,25.41],[-1.66,19.82])];
  for(const f of corners){
    for(let j=0;j<18;j++){
      const y=deck+.577*j;
      for(let i=0;i<3;i++){
        const a=f.L*i/3;
        f.tile(a+.014,a+f.L/3-.014,y+.019,y+.573,.035,[oyster,granite,0xbcb5ab][(j+i*2)%3]);
      }
      if(j%3===1){
        f.tile(f.L-1.79,f.L-.129,y+.09,y+.452,.066,lead);
        f.tile(f.L-1.67,f.L-.13,y+.19,y+.4,.105,fleet);
      }
    }
    f.block(-.026,f.L+.026,11.52,11.83,-.29,.12,granite);
    f.tile(0,f.L,11.71,11.81,.137,slate);
  }
  for(let i=0;i<12;i++){
    const a=-6.59+.407*i;
    face([P(a,11.85,24.86),P(a+.375,11.85,24.86),P(a+.375,12.61,19.27),P(a,12.61,19.27)],i%2?blue:fleet);
  }
  // Two door frames sit inside a stone portal. The return has smaller
  // panes below the blue ribbon and a row of shaded vertical fins.
  screen(-1.49,14.71,deck+.08,4.82,door+.067,16,2,37,1);
  for(const [a,d] of [[3.56,4.36],[8.93,9.73]])block(a,d,deck,4.99,door+.12,20.43,fog);
  block(4.36,8.93,4.21,4.96,door+.12,20.43,chalk);
  const pane=facade.entrance({left:300,top:74,leaves:4,slot:2,glow:.62});
  for(let j=0;j<4;j++){
    const l=4.37+1.137*j;
    pane(Q(l+.036,l+1.098,deck+.1,4.17,20.154),j);
    tile(l-.017,l+.036,deck,4.24,20.199,silver);
    tile(l+.038,l+1.12,2.24,2.33,20.219,ash);
    if(j===1||j===2){
      const u=l+(j===1?.974:.127);
      beam(P(u,1.85,20.31),P(u,3.02,20.31),.041,silver);
      for(const h of [1.971,2.877])beam(P(u,h,20.139),P(u,h,20.31),.031,steel);
    }
  }
  for(let i=0;i<6;i++){
    const l=9.97+.787*i;
    block(l,l+.696,deck,3.17,20,20.48,fleet);
    lit(Q(l+.102,l+.593,1.44,2.87,20.508),'sky');
    tile(l+.147,l+.551,2.55,2.64,20.526,silver);
  }
  // The vestibule sits in deep shade below the glass wing.
  for(const u of [4.19,9.1])lit(Q(u-.041,u+.041,deck+.29,4.44,20.446),'warm');
  lit(Q(4.231,9.059,4.341,4.439,20.446),'warm');
  viewColl.push(coll.length,coll.length+1);
  wall(body(3.57,9.73,19.8,20.43),4.93,deck);
  wall(body(9.94,14.72,19.8,20.49),3.19,deck);
  for(const [l,r] of [[-1.66,3.48],[9.72,14.78]]){
    for(let i=0;i<6;i++){
      const a=l+(r-l)*i/6;
      tile(a,a+.059,deck+.041,4.83,19.981,coal);
    }
  }
  viewColl.push(coll.length);
  solid(body(-1.69,15.48,door,24.87),4.77,lower,fog);
  tile(-1.67,15.38,4.83,5.07,24.889,granite);
  for(let i=0;i<15;i++){
    const a=-1.35+i*1.119;
    block(a,a+.057,4.704,4.78,20.07,24.74,slate);
    lit([P(a-.091,4.69,23.54),P(a+.135,4.69,23.54),P(a+.135,4.69,23.12),P(a-.091,4.69,23.12)].reverse(),'warm');
  }
  block(3.85,9.178,4.914,5.512,24.864,24.962,ink);
  word('유엔평화기념관',6.506,5.045,24.985,.424,chalk,.12,.145,true);
  tile(-1.61,15.34,5.52,5.568,24.93,steel);
  screen(-1.48,15.01,lower+.07,7.72,16.796,17,1,18,3);
  block(-1.66,15.21,7.74,middle,16.71,18.72,ivory);
  for(let j=0;j<3;j++){
    const u=4.7+1.873*j;
    pole(u,18.15,middle,middle+6.74,.065,.038,silver);
  }
  for(let i=0;i<9;i++){
    const a=.63+1.482*i;
    tile(a,a+1.414,8.72,11.66,10.68,granite);
    tile(a+.052,a+.819,10.13+(i%2)*.629,10.31+(i%2)*.629,10.703,slate);
  }
  for(let i=0;i<13;i++){
    const a=-1.56+1.279*i;
    beam(P(a,lower,24.69),P(a,6.42,24.69),.034,silver);
    beam(P(a,middle,18.56),P(a,9.54,18.56),.034,silver);
  }
  for(const [h,v] of [[6.44,24.69],[9.56,18.56]]){
    for(const H of [h-.48,h])beam(P(-1.57,H,v),P(14.99,H,v),.038,silver);
  }
}

// The long wing on the Peace Road side is lower than the tower.
// The floor diagrams put the solar canopy beyond the upper entrance.
const high=20.93;
const yard=elevation([7.42,-19.42],[-23.41,-5.27]);
{
  const q=[[-8.15,7.81],[-16.05,7.81],[-23.41,-5.27],[1.81,-17.41],[15.14,-7.39],
    [15.41,.18],[-7.94,.18]];
  solid(q,skirt,terrace,slate,granite);
  const g=[[-8.15,7.81],[-16.05,7.81],[-23.41,-5.27],[1.81,-17.41],
    [1.84,-.08],[-7.95,-.09]];
  solid(g,terrace,high,pewter,leaf);
  flat(b,[[1.07,-16.1],[-21.58,-5.17],[-19.6,-3.87],[1.06,-13.69]],high+.036,wood);
  for(const f of [elevation(g[2],g[1]),elevation(g[1],g[0])]){
    const {L,block}=f;
    block(0,L,high-.18,high+.17,-.26,.11,ivory);
    curtain(f,0,L,10.84,high-.13,.037,Math.ceil(L/1.566),5,18);
    for(let i=0;i<5;i++){
      const a=i*L/5;
      block(a,a+.104,10.71,high-.16,.081,.33,zinc);
    }
  }
  const f=elevation([-8.13,7.26],[-8.13,21.46]);
  for(let i=0;i<8;i++){
    const a=i*1.77;
    f.tile(a,a+1.714,1.19,11.64,.057,i%2?oyster:granite);
  }
  for(let j=0;j<8;j++)f.tile(0,14.17,1.97+j*1.18,2.014+j*1.18,.082,slate);
  // End wall wraps behind the shaft so the suspended gallery has
  // a continuous support even when the elevation tile is absent.
  // Share the roof seam between the zinc and slate wings.
  solid([q[3],[1.81,-17.51],[15.14,-17.51],q[4]],skirt,terrace,zinc,granite);
  const low=elevation([1.83,-.11],[-7.96,-.11]);
  low.screen(.063,low.L-.06,13.11,17.79,.047,7,2,26,11);
}

// Five exposed folds on each side lean towards the plaza, then
// return as they reach the canopy. The narrow face looks out across
// the planted roof. The open eye-level band preserves the view.
const gallery=25.47,shaft=1.86,cap=10.44;
{
  const {P,block,tile}=court;
  const span=16.77;
  const levels=[[terrace,-.32],[21.16,.74],[gallery,-.39],[26.54,-.66],[28.33,-1.12],[30.43,-1.67]];
  const corners=(a,d)=>[a[1]-span,d[1]-span,d[1],a[1]];
  for(let i=1;i<levels.length;i++){
    const p=levels[i-1],q=levels[i];
    const [a,v]=p,[d,w]=q;
    const [V,W]=corners(p,q);
    for(const u of [shaft,cap]){
      // Admission to the observation room is through the bay at
      // the stair head. Retain the rib on the outside of the opening.
      const door=u===cap&&(i===3||i===4);
      const A=door?-4.18:v,B=door?-4.18:w;
      const Q=[P(u,a,V),P(u,a,A),P(u,d,B),P(u,d,W)];
      glass(u===shaft?Q:Q.reverse(),door?7:10,i===1||i===2?2:1,11,22+i);
      const n=i<=2?7:5;
      for(let k=0;k<=n;k++){
        const pos=t=>t-span*k/n;
        const l=pos(v),r=pos(w);
        if(door&&r> -4.01)continue;
        beam(P(u,a,l),P(u,d,r),.064,fleet);
      }
      beam(P(u,a,V),P(u,a,A),.077,zinc);
    }
    if(i!==3&&i!==4){
      glass([P(shaft,a,v),P(cap,a,v),P(cap,d,w),P(shaft,d,w)],5,i<3?2:1,8,20+i);
    }
    glass([P(cap,a,V),P(shaft,a,V),P(shaft,d,W),P(cap,d,W)],5,2,7,12+i);
    for(let j=0;j<=5;j++){
      const t=shaft+(cap-shaft)*j/5;
      beam(P(t,a,v),P(t,d,w),j===0||j===5?.109:.051,umbra);
    }
    beam(P(shaft,a,v),P(cap,a,v),.071,silver);
  }
  for(const [u,r] of [[shaft-.12,-1],[cap+.12,1]]){
    for(let k=0;k<6;k++){
      const v=-.34-span*k/5;
      const path=[[terrace,v],[21.16,v+1.06],[top,v-1.43]];
      for(let i=0;i<2;i++){
        const [h,l]=path[i],[y,d]=path[i+1];
        const edge=(j,s)=>[u+r*j,s?y:h,(s?d:l)+.249];
        const strip=[edge(0,0),edge(.541,0),edge(.541,1),edge(0,1)];
        const back=strip.map(([u,h,v])=>P(u,h,v-.489));
        face(r===1?strip:strip.toReversed(),fog);
        face(r===1?back.toReversed():back,granite);
        const fin=[strip[1],back[1],back[2],strip[2]];
        face(r===1?fin:fin.reverse(),chalk);
        if(i===1)face([strip[3],strip[2],back[2],back[3]],ivory);
      }
    }
  }
  block(shaft-.2,cap+.2,30.34,top,-18.71,-1.13,ivory);
  block(shaft+.019,cap-.019,gallery-.31,gallery,-18.21,-.51,slate);
  block(shaft+.066,cap-.066,gallery-.04,gallery+.017,-17.63,-.76,granite);
  surface(court,shaft,cap,-17.54,-.73,gallery);
  wall(body(shaft,cap,-17.91,.76),gallery,terrace-.02);
  wall(body(shaft-.09,shaft+.12,-17.61,-.79),30.36,gallery);
  wall(body(cap-.12,cap+.09,-17.98,-4.18),30.36,gallery);
  wall(body(shaft,cap,-17.82,-17.54),30.36,gallery);
  wall(body(shaft,cap,-1.33,-.67),30.36,gallery);
  wall(body(shaft,cap,-17.75,-1.03),top,30.34);
  for(const v of [-3.18,-8.68,-14.11]){
    lit([P(shaft+.51,30.31,v),P(cap-.51,30.31,v),P(cap-.51,30.31,v-.162),P(shaft+.51,30.31,v-.162)].reverse(),'warm');
  }
  // At the front the safety glass is clear, with the dark kick
  // plate below the line of sight from the deck to the map below.
  tile(shaft+.08,cap-.08,gallery,25.712,-.736,umbra);
  beam(P(shaft,25.72,-.725),P(cap,25.72,-.725),.048,pewter);
  beam(P(shaft,26.535,-.834),P(cap,26.535,-.834),.041,silver);
}

// Leave room between the flag line and the door. The front walk
// joins a stair just beyond the circle in the paving.
{
  paving(court,-1.61,15.21,19.81,25.49,deck,granite);
  paving(court,-8.19,29.31,25.49,34.86,deck,granite);
  paving(court,29.31,33.84,26.58,34.86,deck,granite);
  paving(court,-8.19,21.23,34.86,46.63,deck,granite);
  // The covered passage has darker paving at the threshold.
  const {P}=court;
  const stripe=(l,r,a,d,h,c)=>face([P(l,h,d),P(r,h,d),P(r,h,a),P(l,h,a)],c);
  for(let i=0;i<26;i++){
    const l=-8.02+i*1.467;
    if(l>=29.31)break;
    stripe(l,l+.024,l< -1.57||l>15.14?25.53:19.93,l>21.16?34.83:46.59,deck+.005,ash);
  }
  for(let j=0;j<27;j++){
    const a=20.23+j*.986;
    stripe(a<25.53?-1.61:-8.18,a<25.53?15.11:a<34.84?29.29:21.17,a,a+.024,deck+.006,ash);
  }
  stripe(4.24,9.04,20.45,20.71,deck+.012,zinc);
  for(const [l,r] of [[9.42,9.62],[9.77,9.87]]){
    stripe(l,r,20.36,32.57,deck+.016,0xc2954a);
  }
  stripe(9.42,21.52,32.57,32.87,deck+.016,0xc2954a);
  stripe(21.24,21.52,32.57,34.83,deck+.016,0xc2954a);
}

// A stone apron follows the last part of the slope. The bottom
// tread meets the higher of the two ground meshes just above it.
const left=-1.26,right=13.64,foot=-7.92;
paving(court,left,right,65.39,68.42,foot,slate,0,-.84);
stair(left,right,65.39,46.63,foot,deck,3,18,1.12);
// Recessed guidance lights leave the centre of each riser in stone.
// Mark the foot, head and turns. Narrower strips continue between them.
{
  const span=(65.39-46.63-2*1.12)/3,rise=(deck-foot)/54;
  for(let i=0;i<3;i++)for(const j of [0,6,12,17]){
    const v=65.39-i*(span+1.12)-span*j/18;
    const y=foot+rise*(18*i+j+.5),r=j===0||j===17?.239:.159;
    for(const u of [left+.7,right-.7])lit(court.Q(u-r,u+r,y-.066,y-.02,v+.019),'amber');
  }
}
for(const [l,r] of [[-8.11,left],[right,21.09]]){
  rail(court,l,r,46.51,deck,deck,{foot:.27});
}
rail(along,-46.48,-34.92,21.11,deck,deck,{foot:.27});
rail(court,21.13,33.23,34.75,deck,deck,{foot:.27});
rail(along,-46.53,-43.72,-8.07,deck,deck,{foot:.27});

// The Peace Road turns at two landings beside the glass wing. Lay
// two courses of flagstones through the middle, with wood stairs
// above them. Walkable outlines meet at the cuts across the path.
function rise(f,a,d,w,y,Y,n,{stone=false,open=false}={}){
  const {P,plan}=f,D=(d-a)/n,h=(Y-y)/n;
  const H=u=>y+(Y-y)*(u-a)/(d-a);
  const oak=0x77503a;
  surface(f,a,d,-w,w,y,h/D);
  function span(l,r,low,high,t,c){
    face([P(l,low,t),P(r,high,t),P(r,high-.26,t),P(l,low-.26,t)],c);
  }
  for(let i=0;i<n;i++){
    const l=a+D*i,r=l+D,k=y+h*(i+.5);
    const side=(u,lo,hi,c)=>face([P(u,lo,-w),P(u,lo,w),P(u,hi,w),P(u,hi,-w)],c);
    side(l,i?k-h:y,k,stone?slate:0x4b3530);
    if(i%(open?3:5)===0||i===n-1){
      const s=l-.019,r=i===0||i===n-1?.207:.148;
      for(const v of [-w+.443,w-.443]){
        lit([P(s,k-.066,v-r),P(s,k-.066,v+r),P(s,k-.02,v+r),P(s,k-.02,v-r)],'amber');
      }
    }
    face([P(l,k,w),P(r,k,w),P(r,k,-w),P(l,k,-w)],stone?0x7d784d:i%3?wood:oak);
    if(stone){
      const joint=rng()*.31-.18;
      for(const [u,v] of [[-w+.16,joint-.023],[joint+.023,w-.16]]){
        face([P(l+.018,k+.016,v),P(r-.018,k+.016,v),P(r-.018,k+.016,u),P(l+.018,k+.016,u)],
          rng()<.4?oyster:granite);
      }
    }else{
      side(l-.004,k-.035,k,i%6===0?brass:0xa87955);
    }
  }
  // Each flight meets a solid landing. Its front edge already
  // spans the half riser above the last tread.
  const [x,z]=f.point(a),[X,Z]=f.point(a+1);
  const top=(u,v)=>H(a+(u-x)*(X-x)+(v-z)*(Z-z));
  // Fascia down the sides meets the irregular bank. The exposed
  // stair beside the shaft has an underside instead of a bank.
  if(open){
    for(const t of [-w,w])span(a,d,y+.05,Y+.05,t,zinc);
    face([P(a,y-.21,-w),P(d,Y-.21,-w),P(d,Y-.21,w),P(a,y-.21,w)],slate);
  }else{
    prism(b,plan(a,d,-w,w),skirt,(u,v)=>top(u,v)-.119,stone?0x76764a:0x635347,{top:false});
  }
  for(const sign of [-1,1]){
    const v=w*sign;
    if(!stone)rail(f,a,d,v,y,Y,{foot:.127,step:1.94,colour:open?ink:oak});
    else{
      const count=Math.ceil((d-a)/2.24);
      for(let i=0;i<=count;i++){
        const l=a+(d-a)*i/count,r=l+(d-a)/count;
        beam(P(l,H(l)-.19,v),P(l,H(l)+1.173,v),.095,oak);
        if(i===count)break;
        for(const k of [.48,.987]){
          const mid=P((l+r)/2,H((l+r)/2)+k-.139,v);
          beam(P(l,H(l)+k,v),mid,.027,oyster);
          beam(mid,P(r,H(r)+k,v),.027,oyster);
        }
      }
      wall(plan(a,d,v-.101,v+.101),Math.max(y,Y)+1.16);
    }
  }
}

function turnPad(A,D,y,c){
  const outline=[A[0],D[0],D[1],A[1]];
  prism(b,outline,skirt,y,slate,{roofHex:c});
  plat.push({pts:projected(outline),slope:[y,0,0,0]});
  for(let i=0;i<2;i++){
    const f=elevation(A[i],D[i]);
    rail(f,0,f.L,0,y,y,{foot:.13,colour:wood});
  }
}

{
  const w=1.434,start=[-10.1,41.68],mid=[-11.23,23.94];
  const bend=yard.point(36.63,-18.45),end=yard.point(36.63,2.05);
  const f=elevation(start,mid),g=elevation(mid,bend),q=elevation(bend,end);
  const across=(s,u)=>[s.point(u,-w),s.point(u,w)];
  paving(court,-11.64,-8.19,41.47,43.88,deck,granite);
  rail(court,-11.57,-8.19,43.76,deck,deck,{foot:.121,colour:wood});
  rail(along,-43.73,-41.65,-11.54,deck,deck,{foot:.121,colour:wood});
  rise(f,0,7.84,w,deck,4.621,20);
  paving(f,7.84,8.89,-w,w,4.621,granite);
  for(const v of [-w,w])rail(f,7.84,8.89,v,4.621,4.621,{foot:.121,colour:wood});
  rise(f,8.89,f.L-.97,w,4.621,8.063,20);
  turnPad(across(f,f.L-.97),across(g,.97),8.063,granite);
  rise(g,.97,g.L-.91,w,8.063,11.66,22,{stone:true});
  turnPad(across(g,g.L-.91),across(q,.91),11.66,granite);
  for(let i=0;i<3;i++){
    const y=11.66+3.09*i,a=.91+6.88*i,d=i===2?q.L:a+5.83;
    rise(q,a,d,w,y,y+3.09,18);
    if(i===2)break;
    paving(q,d,d+1.05,-w,w,y+3.09,granite);
    for(const t of [-w,w])rail(q,d,d+1.05,t,y+3.09,y+3.09,{foot:.125,colour:wood});
  }
}

// The upper entrance faces two banks of solar panels separated by
// an open lane. A slot between the canopy and the glass tower leads
// to the last two flights. The exact circulation is an estimate.
{
  const {P,point,plan,block}=yard;
  const paint=(l,r,a,d,c,y=.016)=>face([
    P(l,high+y,d),P(r,high+y,d),P(r,high+y,a),P(l,high+y,a)
  ],c);
  const ledge=(f,l,r,v)=>{
    f.block(l,r,high,high+1.061,v-.1,v+.1,fog);
    f.block(l,r,high+1.061,high+1.13,v-.14,v+.141,zinc);
    wall(f.plan(l,r,v-.11,v+.11),high+1.16);
  };
  const edge=(A,B)=>{
    const f=elevation(A,B);
    ledge(f,0,f.L,0);
  };
  paving(yard,0,34,0,16.36,high,granite);
  paving(yard,34,38.33,2.05,7.62,high,granite);
  ledge(yard,0,34,16.26);
  edge(point(.13,5.44),point(.13,16.25));
  edge(point(33.89,7.52),point(33.89,16.25));
  ledge(yard,33.86,38.24,7.53);
  ledge(yard,34,35.21,2.14);
  edge(point(38.19,2.05),point(38.19,7.51));
  edge(point(33.91,.08),point(33.91,2.15));
  ledge(yard,6.47,33.95,.105);
  const bridge=[point(0,0),point(0,5.44),[11.37,-22.91],[14.62,-19.72],
    [14.62,-17.51],[11.27,-17.51],[10.64,-18.11]];
  prism(b,bridge,skirt,high,ash,{roofHex:granite});
  plat.push({pts:projected(bridge),slope:[high,0,0,0]});
  for(const [a,d] of [[1,2],[2,3],[3,4],[5,6]])edge(bridge[a],bridge[d]);
  // The narrow gap at the back of the tower is a raised bed.
  const gap=[point(7.42,0),point(0,0),bridge[6],[10.44,-16.55],[.17,-15.31]];
  solid(gap,skirt,high+.327,ash,pine);
  for(let i=0;i<44;i++){
    const t=.47+i*.762;
    paint(t,t+.022,5.13,11.42,ash,.006);
  }
  for(let i=0;i<13;i++){
    const v=5.791+i*.388;
    paint(.3,33.81,v,v+.018,slate,.009);
  }
  for(let i=0;i<60;i++){
    const x=.84+rng()*32,v=5.71+rng()*4.93;
    paint(x,x+.397,v,v+.192,i%3?ash:clay,.011);
  }
  for(let row=0;row<2;row++){
    const a=row?11.24:.48,d=a+4.73;
    const H=v=>high+3.84+(v-a)*.105;
    const corners=(l,r,s,t,k)=>[P(l,H(t)+k,t),P(r,H(t)+k,t),P(r,H(s)+k,s),P(l,H(s)+k,s)];
    paint(.7,33.23,a,d,0x408477,.023);
    for(let i=0;i<14;i++){
      const t=.754+i*2.49;
      paint(t,t+.085,a,d,ivory,.034);
      if(i===13)break;
      const v=row?d-.921:a+.81;
      for(const x of [t+.45,t+1.47])block(x,x+.675,high+.023,high+.165,v,v+.194,0x8f675e);
    }
    for(let j=0;j<15;j++){
      const v=a+j*.323;
      paint(.761,33.14,v,v+.031,0x49756a,.031);
    }
    // Let both the sloping panel field and its supporting beams
    // read from the hill. Keep the underside light from the bays.
    face(corners(.45,33.41,a,d,0),lead);
    face(corners(.45,33.41,a,d,-.171).reverse(),fog);
    wall(plan(.45,33.41,a,d),H(d)+.07,H(a)-.191);
    for(let j=0;j<4;j++){
      for(let i=0;i<27;i++){
        const t=.483+i*1.219,v=a+.033+j*1.167;
        face(corners(t,t+1.169,v,v+1.103,.019),(i+j)%4?0x204477:0x31537f);
      }
    }
    for(let j=0;j<=8;j++){
      const v=a+j*(d-a)/8;
      block(.46,33.42,H(v)-.218,H(v)-.169,v-.028,v+.028,pewter);
    }
    for(const v of [a,d]){
      block(.41,33.48,H(v)-.199,H(v)+.047,v-.037,v+.037,silver);
    }
    for(let i=0;i<=6;i++){
      const t=i===0?.49:.86+i*4.993;
      beam(P(t,H(a)-.246,a),P(t,H(d)-.246,d),.121,steel);
      const v=row?a+.59:d-.59;
      block(t-.1,t+.1,high,H(v)-.24,v-.14,v+.14,silver);
      block(t-.122,t+.122,high+.01,high+.86,v-.149,v+.149,ink);
      wall(plan(t-.126,t+.126,v-.151,v+.151),H(v)-.19,high);
      if(i%2===0){
        const u=t+.31,h=H(v)-.41;
        lit([P(u,h,v),P(u+1.08,h,v),P(u+1.08,h,v+.14),P(u,h,v+.14)],'white');
      }
    }
  }
}

{
  const f=elevation([12.945,-17.51],[12.945,-4.21]);
  const w=1.675,y=high+2.27;
  rise(f,0,6.04,w,high,y,13,{open:true});
  f.block(6.04,7.26,y-.28,y,-w,w,granite);
  surface(f,6.04,7.26,-w,w,y);
  wall(f.plan(6.04,7.26,-w,w),y,y-.28);
  for(const t of [-w,w])rail(f,6.04,7.26,t,y,y,{foot:.127});
  rise(f,7.26,13.3,w,y,gallery,13,{open:true});
  court.block(cap,14.62,gallery-.28,gallery,-4.21,-1.41,granite);
  surface(court,cap,14.62,-4.21,-1.41,gallery);
  wall(body(cap,14.62,-4.21,-1.41),gallery,gallery-.28);
  for(const v of [-10.86,-1.72]){
    court.block(13.94,14.3,terrace-.04,v< -6?y-.26:gallery-.28,v-.18,v+.18,pewter);
  }
  rail(court,cap,14.52,-1.52,gallery,gallery,{foot:.21});
  rail(along,1.45,4.21,14.54,gallery,gallery,{foot:.21});
  rail(court,cap,11.26,-4.13,gallery,gallery,{foot:.21});
  // Cap the ends where the sloping handrails meet the wider landing.
  for(const [u,v] of [[11.27,-4.17],[14.58,-4.21],[14.54,-1.505]])
    prism(b,body(u-.076,u+.076,v-.076,v+.076),gallery+.084,gallery+1.18,ink,{roofHex:silver});
}

// The paving is a map set in two kinds of stone. Project an
// approximate outline of the continents about the north pole, then
// carry the joints of the surrounding paving through the inlay.
{
  const u=6.43,v=38.73,R=6.163,sea=0xd5d3cc,land=0x898481;
  const polar=(r,a)=>[u+r*Math.sin(a),v+r*Math.cos(a)];
  const circle=(r,n=72)=>Array.from({length:n},(_,i)=>polar(r,i*Math.PI*2/n));
  const base=deck+.011;
  flat(b,circle(7.24),base,0xa39d94);
  flat(b,circle(6.97),base+.003,0xc5bfb5);
  flat(b,circle(R),base+.006,sea);
  const region=(a,col=land)=>{
    const outline=[];
    for(let i=0;i<a.length;i+=2)outline.push(polar(R*(90-a[i+1])/149,(a[i]-9)*Math.PI/180));
    flat(b,outline,base+.011,col);
  };
  region([-18,15,-9,30,0,36,11,36,22,31,31,32,42,12,52,11,41,-2,40,-12,34,-21,
    31,-29,19,-35,12,-18,9,-1,7,4,0,5,-10,5,-17,12]);
  region([44,-23,48,-26,51,-15,47,-17]);
  region([-10,36,-9,44,0,44,-5,49,8,56,16,55,26,60,15,67,8,57,4,62,20,71,
    36,68,42,65,66,69,83,74,101,77,119,73,145,73,161,69,179,67,174,61,164,62,
    156,51,161,61,145,55,136,55,133,44,128,41,126,34,124,40,118,38,
    122,31,116,23,108,21,108,12,104,10,100,15,103,3,97,7,94,17,90,22,81,16,
    77,8,72,20,61,25,54,27,56,23,47,14,43,12,33,29,35,37,28,36,29,42,
    24,41,23,36,13,45,17,39,14,40,8,44,1,41,-1,37]);
  region([129,32,137,37,141,43,142,39,136,34]);
  region([96,5,105,-4,104,-6,99,-2]);
  region([106,-6,115,-8,112,-9,105,-8]);
  region([109,1,118,7,119,0,113,-4]);
  region([120,18,124,15,126,7,123,9]);
  region([131,-2,145,-5,149,-10,138,-8]);
  region([113,-23,124,-14,130,-12,138,-17,142,-11,154,-27,150,-37,144,-39,136,-33,129,-32,116,-35]);
  region([166,-46,174,-41,178,-37,177,-42,169,-47]);
  region([-168,65,-153,71,-141,69,-124,70,-112,68,-95,72,-88,68,-94,57,-83,52,
    -78,63,-68,60,-60,52,-55,49,-65,48,-71,42,-77,36,-81,31,-80,25,-84,29,
    -89,29,-96,26,-93,18,-87,21,-87,16,-83,15,-82,9,-78,9,-83,8,-88,13,
    -100,16,-107,23,-114,32,-117,32,-123,39,-125,50,-133,56,-145,61,-152,58,-166,55,-158,61]);
  region([-78,8,-72,12,-61,10,-50,1,-45,-3,-35,-6,-39,-16,-42,-23,-50,-27,
    -53,-34,-63,-42,-67,-52,-64,-55,-73,-53,-75,-42,-71,-29,-71,-18,-81,-6,-80,2]);
  region([-55,60,-45,61,-19,71,-15,79,-39,84,-64,81,-53,71]);
  region([-76,62,-62,70,-79,74,-86,69]);
  region([-6,50,2,52,-3,59,-6,58,-4,53]);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    flat(b,[polar(R+.01,a),polar(7.24,a),polar(7.24,a+.006),polar(R+.01,a+.006)],base+.013,ash);
  }
  for(let i=0;i<14;i++){
    const t=(i-6.5)*.939,k=Math.sqrt(R*R-t*t);
    flat(b,body(u-k,u+k,v+t,v+t+.012),base+.013,0xb3afa6);
    flat(b,body(u+t,u+t+.012,v-k,v+k),base+.013,0xb3afa6);
  }
}

// Model the rhythm and folds of the flags. Stripes suggest the
// colours in the outdoor view. Seals and fine emblems are omitted.
{
  const red=0xb02e37,white=0xf4f1e8,navy=0x203a73,green=0x21674b,yellow=0xf8c644;
  const hues=[[navy,white,red],[red,red,red],[red,white,navy,navy,white,red],
    [green,yellow,red],[navy,white,navy,white,navy,white,navy],[0x286cb0,yellow,0x286cb0],
    [red,white,red],[red,white,navy,white,red],[yellow,yellow,navy,red],[red,white,0x558aa8],
    [green,white,red],[black,yellow,red],[red,white,navy],[0xdf8926,white,green],
    [0x3d69ab,red],[red,white,red,white,red,white,red]];
  function cloth(u,v,y,col,n,vertical=false,w=1.294,h=.83){
    const P=(s,t)=>[u+s*w*(.47+.061*Math.sin(n))+.084*Math.sin(s*7.31+n),
      y-h*t-s*.337+.061*Math.sin(s*6.67+n*3.3),v-s*w*.817-.058*t];
    for(let i=0;i<col.length;i++){
      const a=i/col.length,d=(i+1)/col.length;
      for(let j=0;j<4;j++){
        const l=j/4,r=l+.25;
        const Q=(x,y)=>vertical?P(a+x*(d-a),y):P(x,a+y*(d-a));
        face([Q(l,1),Q(r,1),Q(r,0),Q(l,0)],col[i]);
      }
    }
  }
  const f=elevation([-7.69,40.89],[-7.69,25.61]);
  const {L,tile,block}=f;
  solid(f.plan(0,L,-.47,.01),skirt,5.46,ash);
  for(let i=0;i<10;i++){
    const l=i*L/10;
    for(let j=0;j<5;j++){
      const h=deck+j*.84;
      tile(l,l+1.497,h+.02,h+.817,.034,j%2?fog:0xcac7bf);
    }
  }
  block(0,L,5.46,5.57,-.52,.097,zinc);
  solid(body(-7.74,-6.426,25.58,40.96),skirt,1.46,granite);
  for(let i=0;i<hues.length;i++){
    const v=40.42-i*.952;
    beam([-6.98,1.449,v],[-6.98,10.16,v],.064,silver);
    court.block(-7.124,-6.854,1.437,1.78,v-.144,v+.144,zinc);
    cloth(-6.969,v,10.01,hues[i],i,[0,10,11].includes(i));
  }
  for(let j=0;j<3;j++)cloth(4.713+1.873*j,18.15,15.19,
    [[0x3986bd],[ivory],[0x70b6d2]][j],j,false,1.35,.945);
}

// Trees within the model replace the procedural forest culled from
// the path. Low spreading crowns echo the pines on the two banks.
function foliage(u,v,y,w,h,d,colour,sub=0){
  addBlob(b,{x:u,z:v,y,rx:w,ry:h,rz:d,seed:1+Math.floor(rng()*1e6),sub,
    hex:colour,jit:.12,flattenBottom:.81});
}
function tree(u,v,y,h,r){
  const trunk=0x64483b;
  const a=[u,y-.27,v],m=[u+.26,y+h*.39,v-.19],q=[u-.11,y+h*.76,v+.28];
  beam(a,m,.166,trunk);
  beam(m,q,.148,trunk);
  for(let i=0;i<5;i++){
    const t=2.41*i+.29,x=u+Math.sin(t)*r,z=v+Math.cos(t)*r;
    const k=y+h*(.71+i*.043);
    beam(i>2?q:m,[x,k,z],.081,trunk);
    foliage(x,z,k+.1,r*.995,r*.527,r*.879,i%2?0x345834:0x42663b);
  }
  foliage(u,v,y+h,r*1.026,r*.625,r*1.03,0x51763b,1);
  wall(body(u-.19,u+.22,v-.181,v+.184),y+h*.88,y-.23);
}
function lantern(u,v,y,a,h=4.95){
  const p=(r,z)=>[u+r*Math.cos(a),y+z,v+r*Math.sin(a)];
  beam(p(0,-.132),p(0,h),.088,lead);
  beam(p(0,h),p(.67,h+.123),.073,ink);
  pole(u,v,y,y+.493,.16,.151,coal,6);
  const f=elevation([u,v],[u+Math.cos(a),v+Math.sin(a)]);
  f.block(.32,.97,y+h+.019,y+h+.213,-.151,.151,lead);
  const k=y+h+.005;
  lit([f.P(.34,k,-.138),f.P(.955,k,-.138),f.P(.955,k,.138),f.P(.34,k,.138)],'warm');
  wall(body(u-.154,u+.154,v-.154,v+.154),y+h,y-.08);
}
{
  const {block}=court;
  // A low bed meets the corner of the south wing. Paving grids
  // under the projecting wall let grass grow through the gaps.
  solid(body(21.24,28.55,34.86,43.67),skirt,deck+.438,ash,0x777c48);
  block(21.19,21.47,deck+.393,deck+.537,34.96,43.69,granite);
  block(21.18,28.61,deck+.39,deck+.531,43.42,43.71,granite);
  tree(26.38,36.84,deck+.47,8.23,1.62);
  tree(27.21,40.88,deck+.46,6.37,1.42);
  for(let i=0;i<18;i++){
    const u=21.88+rng()*5.96,v=35.52+rng()*7.19;
    foliage(u,v,deck+.59,.42+rng()*.54,.37+rng()*.36,.51+rng()*.54,[0x7e9045,0x4c7238,0x758734][i%3]);
  }
  // The return wall behind the pines continues to the hall.
  solid(body(33.21,34.41,25.58,34.77),skirt,4.78,fog);
  block(33.12,34.47,4.78,4.927,25.56,34.78,steel);
  const w=elevation([33.21,25.62],[33.21,34.77]);
  for(let k=0;k<4;k++){
    const a=deck+.12+k*.856;
    w.tile(0,w.L,a,a+.039,.016,ash);
  }
  for(let j=0;j<8;j++){
    const t=.46+1.173*j;
    w.tile(t,t+.032,deck+.14,4.78,.022,ash);
    foliage(33.61,25.81+t,5.037,.56,.51,.83,0x58713e);
  }
  for(let i=0;i<7;i++){
    const x=16.88+i*2.285,d=30.94-(x-14.86)*.458;
    const a=Math.max(25.71,d+.31);
    flat(b,body(x,x+2.18,a,31.61),deck+.014,0x6f8245);
    for(let j=0;j<5;j++){
      const t=x+.02+j*.431;
      flat(b,body(t,t+.063,a,31.62),deck+.019,ash);
    }
    for(let z=a;z<31.48;z+=.37){
      flat(b,body(x,x+2.179,z,z+.041),deck+.024,granite);
    }
  }
  for(const u of [16.14,16.56,16.98]){
    pole(u,31.17,deck,deck+.92,.103,.084,0xb94f2d,6);
    pole(u,31.17,deck+.61,deck+.76,.102,.093,chalk,6);
    wall(body(u-.09,u+.09,31.07,31.28),deck+.92);
  }
  lantern(-6.05,26.29,deck,.37);
  lantern(15.39,31.18,deck,.81);
  lantern(32.62,33.79,deck,-2.38);
  lantern(18.28,45.93,deck,Math.PI);
  lantern(-5.21,45.88,deck,.22);
}

// Match the three runs of Peace Road with a planted bank. As the
// path climbs, split the exposed height between a slope and a
// battered stone retaining wall. The terrace widths are estimates.
{
  // Tuck the end faces inside the lower apron and the upper
  // retaining wall. The soil can rise behind the masonry.
  const bends=[[-10.1,41.79],[-11.23,23.94],yard.point(36.63,-18.45),yard.point(36.63,2.18)];
  const levels=[deck-.29,7.87,11.31,20.71];
  const normals=bends.slice(1).map(([x,z],i)=>{
    const [u,v]=bends[i],len=Math.hypot(x-u,z-v);
    return [(v-z)/len,(x-u)/len];
  });
  // Both flights use the same section at a landing. Intersect the
  // two offset lines so the stone, soil and collision meet there.
  function joint(i){
    const a=normals[i-1],b=normals[i];
    if(!a||!b)return a??b;
    const q=1+a[0]*b[0]+a[1]*b[1];
    return [(a[0]+b[0])/q,(a[1]+b[1])/q];
  }
  function bank(index){
    const A=bends[index],B=bends[index+1],l=levels[index],r=levels[index+1];
    const m=joint(index),n=joint(index+1),L=Math.hypot(B[0]-A[0],B[1]-A[1]);
    const lerp=(a,b,t)=>a*(1-t/L)+b*t/L;
    const P=(t,y,d)=>[lerp(A[0],B[0],t)+d*lerp(m[0],n[0],t),y,
      lerp(A[1],B[1],t)+d*lerp(m[1],n[1],t)];
    const point=(t,d)=>{const [x,,z]=P(t,0,d);return [x,z]};
    const close=t=>lerp(l,r,t);
    const far=t=>close(t)-.33;
    const toe=t=>Math.max(-.47,Math.min(5.91,close(t)*.545-1.64));
    const cap=t=>Math.max(toe(t)+.491,far(t)-Math.min(6.22,(far(t)-toe(t))*.614));
    const profile=t=>[
      P(t,close(t),-1.41), P(t,far(t),-4.27),
      P(t,cap(t),-7.93), P(t,cap(t)+.055,-8.26),
      P(t,cap(t)-.155,-8.3), P(t,toe(t),-8.76),
      P(t,toe(t)-1.47,-10.44), P(t,-1.16,-11.72)
    ];
    const colour=[0x708649,0x5b733e,granite,ash,0x847e71,0x626f42,0x55653a];
    for(let i=0;i<12;i++){
      const a=i*L/12,d=(i+1)*L/12;
      const A=profile(a),B=profile(d);
      for(let j=0;j<colour.length;j++){
        face([A[j],B[j],B[j+1],A[j+1]],j===1&&i%3?0x637c40:colour[j]);
      }
      // The wall leans back towards the stairs. Follow its batter
      // with both the bed joints and the narrower vertical joints.
      const seam=(t,w)=>P(t,(1-w)*(cap(t)-.155)+w*toe(t),-8.323-w*.46);
      const slice=(x,y,w,k)=>face([seam(x,w),seam(y,w),seam(y,k),seam(x,k)],basalt);
      for(let j=1;j<6;j++)slice(a,d,j/6,j/6+.008);
      slice(a,a+.029,.008,.995);
      if(i%2===0){
        const t=(d+a)*.5+L/24;
        const [u,v]=point(t,-2.48);
        foliage(u,v,close(t)+.14,.93,.61,L*.115,[0x435e2b,0x67793f,0x728636][i%3]);
        const [x,z]=point(t+Math.sin(i*2.49)*.76,-6.08);
        foliage(x,z,.5*(far(t)+cap(t))+.16,.73+.215*Math.sin(t),.63,1.07+.37*Math.sin(2*t),i%4?0x587336:0x426031);
      }
    }
    // Only the first and last sections are exposed.
    for(const u of [0,L]){
      if(u===0?index>0:index<2)continue;
      const rib=profile(u);
      for(let i=0;i<rib.length-1;i++){
        const [x,y,z]=rib[i],[X,Y,Z]=rib[i+1];
        face([[x,y,z],[X,Y,Z],[X,skirt,Z],[x,skirt,z]],i===4?ash:0x61733b);
      }
    }
    wall([point(0,-8.58),point(L,-8.58),point(L,-1.52),point(0,-1.52)],r);
    for(const t of [.22,.72]){
      const [u,v]=point(L*t,-3.38);
      tree(u,v,far(L*t)-.04,5.21+t*1.78,1.12);
    }
  }
  for(let i=0;i<3;i++)bank(i);
}

// The ground under the west parking bays falls away faster than
// under the east end. Return the retaining walls in two lifts with
// a planted terrace between them. Do not extend the rear footprint
// into the residential road.
{
  const {point}=yard;
  function retaining(p,q,width,h,n,max=high){
    const f=elevation(p,q),{L,tile,block}=f;
    for(let j=1;j<6;j++){
      const y=h+(max-h)*j/6;
      tile(0,L,y,y+.04,.027,slate);
    }
    block(.027,L-.027,max-.311,max-.12,0,.161,fog);
    block(.027,L-.027,h+.011,h+.233,0,.214,ash);
    solid(f.plan(0,L,0,width),skirt,h,0x817c75,0x708345);
    block(-.032,L+.032,h-.162,h+.101,width-.25,width+.033,granite);
    for(let j=0;j<7;j++){
      const y=h-.65-j*1.11;
      tile(0,L,y,y+.042,width+.024,basalt);
    }
    for(let i=0;i<n;i++){
      const a=i*L/n,d=(i+.5)*L/n;
      tile(a,a+.039,h+.151,max-.122,.03,basalt);
      tile(a,a+.041,h-8.17,h-.136,width+.021,slate);
      tile(d-.119,d+.119,h+1.741,h+1.854,.038,ink);
      const [x,z]=f.point(d,width*.489);
      foliage(x,z,h+.284,1.04,.691,1.18,i%2?0x476144:0x617b49);
    }
  }
  retaining(point(38.33,7.62),point(38.33,2.05),4.98,14.24,2);
  retaining(point(34,16.36),point(34,7.62),4.33,14.24,4);
  retaining(point(38.33,16.36),point(38.33,7.62),4.98,9.37,4,14.24);
  retaining(point(0,16.36),point(34,16.36),2.77,15.92,12);
}

// Seen from the rising residential road, the dark glass turns
// into narrow bays divided by pale piers. On the inside of that
// corner the footpath and the grass roof are visible from above.
{
  const {L,plan,block,tile,P}=road;
  for(let i=0;i<7;i++){
    const a=L-.35-i*3.53,l=a-2.21;
    block(l,a,5.45,roof+.16,.096,.426,i%2?fog:oyster);
    tile(l+.039,l+.163,5.82,roof+.017,.446,chalk);
    for(let j=0;j<9;j++){
      const y=6.01+j*1.423;
      tile(l+.031,a-.03,y,y+.021,.45,ash);
    }
    wall(plan(l,a,.07,.411),roof+.16,5.47);
  }
  // Two projecting window hoods, set at different heights.
  for(const [u,y] of [[8.31,12.19],[13.82,15.28]]){
    block(u,u+3.36,y,y+.115,.103,.993,zinc);
    for(const x of [u+.18,u+3.18])beam(P(x,y,.944),P(x,y+.733,.153),.038,silver);
    wall(plan(u,u+3.36,.102,.993),y+.128,y);
  }
  const base=elevation([15.35,29.28],[37.79,18.65]);
  for(let i=0;i<8;i++){
    const t=i*.493+deck+.18;
    base.tile(.08,base.L-.03,t,t+.021,.058,slate);
  }
  for(let i=0;i<14;i++){
    const u=.39+i*1.727;
    base.tile(u,u+.019,deck+.14,5.32,.055,slate);
  }
  for(const u of [6.64,13.37]){
    base.tile(u,u+2.21,deck+.28,deck+.971,.073,zinc);
    for(let j=0;j<7;j++){
      const y=deck+.32+j*.091;
      base.tile(u+.046,u+2.17,y,y+.046,.095,steel);
    }
  }
  flat(b,[[20.11,6.38],[20.11,8.16],[28.59,5.15],[27.61,3.64]],roof+.031,wood);
  for(const [x,z,w,d] of [[19.65,12.8,2.35,.62],[24.81,16.28,.72,2.31],[22.21,8.91,.72,1.92]]){
    court.block(x,x+w,roof+.02,roof+.392,z,z+d,0x6b4c3b);
    court.block(x-.016,x+w+.032,roof+.39,roof+.475,z-.041,z+d+.016,wood);
  }
  for(let i=0;i<9;i++)foliage(24.06+rng()*5.79,13.41+rng()*4.64,roof+.019,.36,.204,.43,0x758444);
}

// Inside the lookout, use the spacing of the ribs to set out a
// light ceiling grid and a narrow perimeter strip on the floor.
{
  const {P,block}=court;
  const line=(l,r,a,d,y,c)=>flat(b,body(l,r,a,d),y,c);
  for(let i=0;i<14;i++){
    const u=shaft+.26+i*.616;
    line(u,u+.023,-17.49,-.84,gallery+.023,pewter);
  }
  for(let i=0;i<26;i++){
    const v=-17.23+i*.644;
    line(shaft+.169,cap-.169,v,v+.028,gallery+.024,ash);
  }
  for(const [l,r] of [[shaft+.12,shaft+.31],[cap-.317,cap-.125]]){
    line(l,r,-17.38,-4.17,gallery+.026,zinc);
  }
  for(let i=0;i<6;i++){
    const v=-1.95-i*2.81;
    block(shaft+.066,cap-.066,30.14,30.325,v-.063,v+.061,ash);
    for(let j=0;j<3;j++){
      const u=shaft+.882+j*2.616;
      lit([P(u,30.131,v-.05),P(u+1.521,30.131,v-.05),P(u+1.521,30.131,v+.049),P(u,30.131,v+.049)],'white');
    }
  }
  for(const u of [2.41,9.29]){
    block(u,u+.556,gallery+.012,gallery+.495,-14.55,-8.46,0x715042);
    for(let i=0;i<4;i++){
      const x=u+.145*i;
      block(x,x+.125,gallery+.495,gallery+.564,-14.64,-8.37,wood);
    }
    wall(body(u,u+.566,-14.64,-8.37),gallery+.571,gallery);
  }
  line(2.01,10.12,-1.43,-1.19,gallery+.029,steel);
}
function mass(l,r,a,d,y,h,col){
  return farBox((l+r)/2,(a+d)/2,r-l,d-a,y,h-y,col,ry);
}
const far=[
  mass(-7.71,14.74,-8.53,20.02,skirt,6.09,'#b4ada3'),
  mass(-21.49,14.86,-15.67,6.24,skirt,15.38,'#537381'),
  mass(15.23,25.54,-1.34,26.32,skirt,roof,'#306684'),
  mass(24.45,33.62,10.18,23.51,skirt,17.83,'#497b95'),
  farBox(...prow.point(10.84,-.26),18.43,4.35,5.33,9.71,'#b67657',ry,.46365),
  mass(1.91,10.52,-17.42,-.32,14.1,top,'#85a1af'),
];
const name='유엔평화기념관';
await writeOffice({id:'busan-un-peace',name,title:'United Nations Peace Memorial Hall',
  gu:'부산 남구',x,z,ry,top,deck,dem:65.1,groundOffset:[3,-22,0],
  treeOffset:toWorld(0,10,ry),treeRadius:36,plan,excludeYards:true,preserveYardRows:true,coll,plat,viewColl,far,walls:far.map(()=>0),radius:95,
  // A close camera rises below the fins and recessed lights at 4.69 m.
  viewWalls:[[-1.69,15.48,door,24.87,4.59,lower]],
  ...facade,shareVertices:true,repeatedPixels:true,glassShadow:true,
  notes:'Original folded glazing, exhibition wings, observation tower and plaza built by scripts/gen-busan-un-peace.mjs. OpenStreetMap contributors, ODbL, way 1052169463. Estimated height, grade, circulation and facade. See audit/regional-landmarks/busan-un-peace.md.'});

// Follow the wings and paths down the slope. Extending the central
// clearing to the foot of the stairs would remove the hillside trees.
clearLandmarkTrees({name,x,z,ry},[
  [-22,-7,24.2,'상부 마당'],
  [-5.6,-22.6,21.3,'뒤뜰'],
  [11,-16,11.9,'전망대 아래'],
  [21,25,24.6,'전시동'],
  [-16,26,22.2,'평화의 길'],
  [6,42,19,'세계 지도 광장'],
  [6,62,15,'진입 계단'],
]);
