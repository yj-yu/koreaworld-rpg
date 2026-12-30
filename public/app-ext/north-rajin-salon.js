// Mirrors, ornaments, capes and chairs follow the photograph inside a
// Rajin barbershop. The room, row length and street address are inferred.
import {rod} from './north-moorings.js';
import {silver,bulb,cloth,curtain} from './north-rajin-paint.js';
const cream=0xe3e7d6,melon=0x95c9bb,mint=0xd7eee2;
const steel=0x9da9ab,glint=0xe9e7db,grey=0x555e62,leather=0x332d2a,pipe=0x61524b;
const red=0xbf3c38,blue=0x365582,oak=0x804330;
const sides=[-1,1];
export const seat=[7.306,-1.398,164];

function bouquet(k,x,y,z,j){
  const bloom=j%2?0xcf7690:0xf8efdd;
  k.barrel(x,z,[[y-.009,.079,cream],[y+.132,.147,mint],[y+.247,.12]],7);
  for(let i=0;i<8;i++){
    const a=i*2.369,t=Math.cos(a)*.276;
    const h=y+.27+.131*Math.sin(8.72*i),v=z+.116*Math.sin(a);
    k.face([x,y+.184,z],[x+t*.93-.067,h,v],[x+t*1.16,h+.116,v-.054],
      [x+t+.057,h,v+.05],i%2?0x366741:0x668241);
    if(i%3)k.face([x+t-.061,h,v+.08],[x+t,h-.057,v+.067],
      [x+t+.079,h+.022,v+.084],[x+t+.019,h+.061,v+.047],bloom);
  }
}

function vanity(k,x,j){
  const {box,front}=k;
  box(x,1.037,-3.704,2.364,.08,.847,0x4c4545);
  box(x,.94,-3.703,2.358,.068,.851,glint);
  for(const d of sides){
    const u=x+d*.838;
    box(u,.518,-3.767,.675,.814,.63,cream);
    box(u,.551,-3.428,.517,.675,.076,0xf3f0e9);
    box(u-.135*d,.701,-3.363,.036,.184,.048,leather);
  }
  box(x,1.911,-4.065,2.312,1.694,.117,grey);
  front(x,1.904,-3.994,2.249,1.633,0xffffff,silver);
  for(const s of sides){
    box(x+s*1.146,1.916,-3.98,.053,1.716,.078,steel);
    box(x+s*1.064,1.911,-3.966,.045,1.616,.019,cream);
  }
  box(x,2.767,-4,2.363,.081,.158,cream);
  box(x,2.733,-3.909,1.579,.067,.052,0xffffff,bulb);
  bouquet(k,x-.979,2.794,-3.926,j);
  // Comb holder, folded towel, pomade and a pair of spray bottles.
  box(x-.299,1.144,-3.738,.385,.128,.32,cream,cloth);
  k.barrel(x-.908,-3.562,[[1.076,.082,grey],[1.233,.094]],7);
  for(let i=0;i<5;i++){
    const u=x-.906+i*.028-.054;
    rod(k,[u,1.153,-3.562],[u+i*.015-.028,1.372+.02*(i%3),-3.572],.01,i%2?leather:steel);
  }
  for(let i=0;i<4;i++){
    const u=x+.306+i*.204;
    k.barrel(u,-3.634,[[1.074,.078,blue],[1.201,.078,cream],[1.232,.065,red],[1.255,.062]],6);
    if(i%2===0){
      box(u,1.292,-3.637,.064,.117,.067,cream);
      box(u+.047,1.35,-3.637,.156,.035,.044,grey);
    }
  }
}

function chair(k,x,z,a){
  k.place(x,.097,z,a);
  k.barrel(0,0,[[0,.316,grey],[.054,.311,glint],[.116,.097,grey],
    [.293,.084,steel],[.352,.201,pipe],[.402,.256]],12);
  for(const s of sides){
    const u=s*.266;
    k.box(u,.581,0,.102,.147,.523,leather);
    k.box(u,.661,.023,.098,.041,.526,pipe);
    k.box(u,.515,0,.076,.022,.48,glint);
    rod(k,[u,.396,-.177],[u,.583,-.186],.018,steel);
    rod(k,[u,.392,.156],[u,.578,.186],.02,steel);
    rod(k,[u*.57,.371,.22],[u*.57,.138,.554],.021,glint);
    rod(k,[u*.57,.138,.554],[u*.57,.138,.71],.021,grey);
  }
  k.box(0,.147,.639,.452,.039,.194,grey);
  k.box(0,.431,0,.498,.113,.482,leather);
  k.box(0,.729,-.219,.461,.559,.113,leather);
  k.box(0,.726,-.281,.379,.059,.021,steel);
  k.box(0,.731,-.299,.284,.101,.032,grey);
  k.box(0,.779,-.164,.42,.437,.066,0x463a34);
  k.box(0,1.004,-.212,.365,.055,.116,pipe);
  k.place(0,0,0,0);
}

// Cloth on the back wall and a short line of paper pennants across
// the end mirror. Keep the rosettes off the silvered part.
function flag(k,x,y,z){
  const {front}=k;
  front(x,y,z,.273,.515,red);
  for(const s of sides){
    front(x+s*.103,y,z+.008,.067,.515,cream);
    front(x+s*.109,y,z+.016,.051,.515,blue);
  }
  const v=z+.024;
  for(let j=0;j<8;j++){
    const point=i=>[x+.053*Math.cos(i*Math.PI/4),y+.084+.056*Math.sin(i*Math.PI/4),v];
    k.face([x,y+.084,v],point(j),point(j+1),null,cream);
  }
}
function endWall(k,near){
  const {front,box}=k;
  box(0,2.128,0,8.612,4.101,.112,melon);
  box(0,.539,.061,8.612,.914,.054,0x6faba0);
  box(0,1.009,.103,8.596,.082,.071,cream);
  const u=near ? .139 : .882;
  box(u,1.976,.135,2.621,1.736,.063,grey);
  front(u,1.981,.177,2.546,1.648,0xffffff,silver);
  box(u,1.094,.156,2.677,.056,.205,cream);
  for(const s of sides){
    box(u+s*1.291,2.018,.178,.039,1.682,.042,steel);
    box(u+s*1.477,1.617,.121,.205,.341,.074,cream);
  }
  box(u,2.873,.134,2.712,.108,.158,cream);
  box(u,2.853,.211,1.398,.071,.033,0xffffff,bulb);
  bouquet(k,u+.966,2.929,.128,1);
  box(0,3.623,.113,8.133,.034,.041,oak);
  for(let j=-4;j<=4;j++)flag(k,j*.84,3.357,.127);
  const x=near?-2.469:-1.923;
  box(x,1.966,.108,1.044,1.564,.063,oak);
  front(x,1.967,.155,.951,1.461,0xffffed);
  front(x,2.488,.17,.558,.106,red);
  for(let j=0;j<12;j++){
    front(x,2.296-.072*j,.186,j%4?.718:.483,j%4?.011:.026,j%4?grey:red);
  }
  for(const t of sides)for(const s of sides){
    const d=x+s*.493,h=1.966+t*.745;
    box(d,h,.167,.116,.126,.046,red);
  }
}

export function* haircuts(k,block){
  const {box,front}=k;
  for(const t of sides){
    k.place(t===1?2.021:23.867,0,0,-90*t);
    endWall(k,t===1);
    k.place(0,0,0,0);
    yield;
  }
  box(13.016,2.07,-4.201,21.994,4.071,.13,melon);
  for(let i=0;i<4;i++){
    const x=seat[0]+i*4.03,z=seat[1]-.074*(i%2),a=seat[2]+[0,27,11,-8][i];
    vanity(k,x,i);block(x,-3.722,2.36,.819,1.159);
    chair(k,x,z,a);
    block(x,z,.643,.6,1.129,a);
    const r=a*Math.PI/180;
    block(x-.466*Math.sin(r),z+.466*Math.cos(r),.484,.543,.365,a);
    yield;
  }
  box(13.39,3.739,-3.996,16.417,.032,.047,oak);
  for(let j=0;j<18;j++){
    const x=5.694+j*.903;
    flag(k,x,3.473+.008*Math.cos(j*4.13),-3.958);
  }
  for(const x of [5.217,9.231,13.337,17.28,21.376]){
    box(x,2.12,-4.088,.893,1.263,.097,oak);
    box(x,2.121,-4.019,.806,1.174,.05,0xf7ddab);
    box(x,2.563,-3.977,.501,.082,.049,red);
    for(let i=0;i<6;i++)front(x,2.374-i*.128,-3.977,i%3?.653:.594,.023,grey);
    for(const s of sides)box(x+s*.441,2.729,-3.961,.118,.129,.139,red);
  }
  block(3.381,-3.623,2.07,1.089,2.74);
  box(3.374,1.385,-3.575,2.01,2.562,1.04,oak);
  for(const s of sides)front(3.381+s*.457,1.367,-3.034,.923,2.415,cream,curtain);
  box(22.651,1.557,-3.634,1.931,2.906,.979,cream);
  block(22.641,-3.614,1.956,1.035,3.044);
  for(let i=0;i<6;i++)front(22.646,.517+.428*i,-3.124,1.824,.361,mint,cloth);
  yield;
  // Waiting bench faces the empty chairs.
  for(const u of [10.206,16.334]){
    block(u,3.336,5.102,.864,1.12);
    box(u,.481,3.336,5.09,.237,.779,oak);
    box(u,.914,3.687,5.063,.654,.126,pipe);
    for(let i=-2;i<=2;i++){
      box(u+i,.632,3.314,.966,.148,.701,i%2?leather:pipe);
      box(u+i,.992,3.611,.969,.435,.107,leather);
    }
    for(const s of [-2,0,2])box(u+s,.26,3.37,.171,.34,.726,pipe);
  }
}
