// Cheongju, Bokdae. First phase on the west side of Daenong-ro.
// Plans by OpenStreetMap contributors (ODbL), 474623739, 474623740,
// 474623737, 474623730, 474623731, 475572774, 474623733, 474623734 and 474623735.
import {ShapeUtils,Vector2} from 'three';
import {edges} from './lib/residential-shell.mjs';
import {highriseAtlas} from './lib/highrise-atlas.mjs';
import {addQuad,addStrut,addPolyFrustum,mulberry32} from './lib/heritage-park-kit.mjs';

const id='cheongju-bokdae-west',anchor=[39523,102390],ground=63.50;
// Narrow links between footprints leave the neighbouring low buildings intact.
const outline=[
  [-125.7,-183.3],[-87.9,-184.7],[-89.0,-202.7],[-60.4,-204.5],[-58.6,-162.4],[-86.4,-161.1],[-87.6,-180.1],
  [-132.9,-178.3],[-148.0,-164.6],[-149.1,-124.5],[-127.0,-107.0],[-137.3,-96.6],[-84.8,-71.6],[-85.1,-82.2],
  [-60.3,-83.0],[-55.3,-62.3],[-60.1,-41.0],[-83.8,-40.3],[-84.6,-66.4],[-139.0,-92.2],[-149.7,-84.6],
  [-149.7,-43.6],[-126.9,-26.5],[-148.0,-8.8],[-141.2,43.5],[-134.9,37.2],[-114.9,57.5],[-127.3,67.2],
  [-93.8,84.0],[-94.0,74.3],[-66.4,73.7],[-66.3,54.3],[-55.6,54.3],[-55.7,78.4],[-19.1,74.4],
  [-28.6,64.2],[-3.7,47.4],[-3.1,25.6],[-25.1,-9.9],[1.9,-26.3],[24.3,11.1],[1.6,24.9],
  [0.8,53.5],[25.0,77.4],[4.1,99.2],[-15.6,78.1],[-23.6,80.9],[-18.8,94.5],[-58.6,92.9],
  [-59.7,117.1],[-93.0,117.8],[-93.7,89.3],[-128.4,71.9],[-147.3,88.1],[-166.3,68.9],[-145.4,47.7],
  [-151.6,-0.2],[-157.0,5.2],[-177.4,-15.2],[-154.3,-38.8],[-154.3,-75.5],[-176.9,-96.4],[-153.9,-119.6],
  [-153.0,-155.3],[-174.3,-176.2],[-145.0,-204.5],
];
// Centre, ground relative to the southeast ridge, floors, height, long axis,
// entrance face and its ground, then the local footprint. The third tower
// steps back at the northeast corner to keep a gap to the building next door.
const towers=[
  [-150,-180,-7.3,45,147,-0.76862,7,-6.777,
    [[-3.8,26.4],[-25.3,3.8],[5.0,-25.5],[25.7,-3.7],[20.4,1.4],[19.4,0.4],[14.4,5.2],[15.0,12.2],[5.4,13.1],[1.8,16.5],[4.1,18.8]]],
  [-72,-183,-7.19,45,147,1.50794,10,-6.328,
    [[-15.0,22.6],[-17.7,-20.3],[12.2,-22.2],[12.7,-14.5],[10.6,-14.4],[11.0,-7.1],[17.1,-0.4],[10.5,5.6],[10.8,10.5],[13.4,10.3],[14.1,21.2],[1.8,22.1],[1.6,19.5],[-6.9,20.0],[-6.8,22.1]]],
  [-152,-101,-4.34,45,147,-0.78858,7,-4.226,
    [[4.5,19.5],[-3.3,27.4],[-25.9,4.6],[5.4,-26.9],[18.93,-13.17],[18.76,-9.53],[22.71,-9.34],[26.0,-6.0],[13.9,6.1],[13.4,13.7],[6.5,13.2],[2.4,17.3]]],
  [-70,-62,-2.58,45,147,1.54078,5,-2.637,
    [[10.4,-21.7],[10.9,-6.2],[15.6,-0.3],[10.2,6.7],[10.6,21.7],[-14.5,22.4],[-15.8,-20.9]]],
  [-152,-21,-1.33,42,137,-0.79639,3,-1.298,
    [[-5.0,27.2],[-26.4,5.8],[5.1,-26.4],[26.1,-5.5],[18.8,2.0],[17.6,0.8],[13.1,5.4],[13.4,12.4],[3.8,12.9],[0.1,16.7],[2.7,19.4]]],
  [0,0,0.0,45,147,1.03038,5,-0.762,
    [[2.1,-27.2],[25.2,11.3],[0.1,26.6],[-4.6,26.1],[-25.2,-6.3],[-25.8,-10.2]]],
  [-141,63,1.89,37,121,-0.79001,3,1.924,
    [[-6.3,26.1],[-26.3,5.9],[6.1,-26.8],[27.1,-5.5],[19.2,2.4],[17.8,1.1],[13.1,5.8],[13.4,12.9],[3.3,13.4],[-0.1,16.8],[1.4,18.3]]],
  [-75,96,3.34,37,121,1.54853,9,3.282,
    [[17.2,-23.2],[17.4,-12.2],[14.8,-12.1],[14.9,-5.4],[20.4,-0.3],[13.9,6.9],[14.1,13.2],[15.8,13.1],[16.0,21.8],[-18.7,22.5],[-19.7,-22.4]]],
  [-2,71,2.64,42,137,0.81838,1,1.928,
    [[6.1,29.2],[-27.6,-6.8],[-5.1,-28.2],[3.1,-19.5],[2.5,-18.9],[8.4,-12.6],[16.8,-12.7],[16.9,-5.5],[28.0,6.4],[13.1,20.6],[14.1,21.6]]],
];
// Southern single-storey annex. Clip the west end to the eighth tower.
const wing=[
  [-18.17,95.2],[-57.49,93.17],[-60.19,90.67],[-59.58,83.77],[-57.71,83.7],[-57.91,72.91],[-67.11,73.11],
  [-67.02,53.62],[-54.94,53.66],[-55.05,77.7],[-37.67,77.77],[-37.66,72.67],[-30.8,72.7],[-30.81,77.8],
  [-25.61,77.83],[-18.12,85.52],
];

const cream=0xeeeae0,linen=0xded2bf,sand=0xc2a890,terra=0xaf6e58,clay=0x925746,
  walnut=0x654941,steel=0x52616b,indigo=0x3c4551,copper=0x8f6e56,dark=0x35343c;
const tau=2*Math.PI,basement=-11.63;
// 45 rows of balcony glazing. The peach stone base runs across the
// first three storeys. Stagger room lights, curtain openings and blinds.
const rng=mulberry32(102390);
const rooms=Array.from({length:45},()=>{
  const order=Array.from({length:11},(_,i)=>i);
  for(let i=10;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  const active=2+Math.floor(rng()*3);
  return order.map(n=>({lit:n<active,warm:rng()<.72,level:.71+.29*rng()}));
});
function paint(x,y){
  if(y>=360){
    if(y>=372){
      const u=x%16,v=y-372,joint=!u||!v;
      const k=joint?-44:3*(x>>4)%17+(v%2)*1.5;
      return [[171+k,104+k,77+k],[12,8,6]];
    }
    const v=y-360,s=x%12,frame=!s||!v||v===3||v===11;
    const k=(x*7)%13+17*Math.sin(x/5),lamp=.49+.32*Math.sin(x/24)**2;
    const glow=(x>>4)%4?[234,170,95]:[127,159,191];
    return [frame?[61,57,52]:[71+k,111+k,116+k],
      frame?[18,14,11]:glow.map(c=>c*lamp*(v>8?.55:1))];
  }
  const u=x%8,v=y%8,row=44-(y>>3),pane=x>>3,room=Math.floor((pane+1)/3);
  const unit=rooms[row][room];
  const blind=(pane*71+row*179+room*49+row*row*17)%53;
  const close=blind<7||blind<18&&v<5;
  const solid=v<2||v===7;
  if(solid){
    const shade=(!v?17:v===7?6:0)+(pane%6===1?4:0);
    return [(row<3?[182,119,95]:[250,247,243]).map(c=>c-shade),[17,15,14]];
  }
  if(!u||u===4&&pane%3===0)return [[92,93,89],[19,20,24]];
  const sky=.52*row+4*(pane%4)+3*(u%3)-(v===2?17:0)+(close?48:0);
  const color=[40,83,96].map(c=>c+sky);
  const tint=unit.warm?[255,197,122]:[182,207,236];
  const light=unit.lit&&blind>3;
  const shade=(v===6?.54:v===5?.79:.94)*(close?.43:1)*(u===7?.7:1);
  return [color,light?tint.map(c=>c*shade*unit.level):[12,22,28]];
}
const kit=highriseAtlas(anchor[1],{paint,trim:[233,182,116]});
const {b,face,litQuad}=kit,coll=[],far=[],walls=[];
const beam=(...args)=>addStrut(b,...args);
const quad=(...args)=>addQuad(b,...args);
function flat(path,y,c,up=true){
  const tris=ShapeUtils.triangulateShape(path.map(p=>new Vector2(...p)),[]);
  for(const tri of tris){
    if(up)tri.reverse();
    b.pushTri(0,...tri.map(i=>[path[i][0],y,path[i][1]]),c);
  }
}
const band=(p,l,r,y,h,d,c)=>quad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const lit=(p,l,r,y,h,d,c='trim')=>litQuad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const glaze=(p,l,r,y,h,d,x,v,w,t)=>face([p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d)],x,v,w,t);
function course(p,l,r,y,h,a,d,c){
  band(p,l,r,y,h,d,c);
  for(const t of [l,r])quad(p(t,y,a),p(t,y,d),p(t,h,d),p(t,h,a),c);
  for(const t of [y,h])quad(p(l,t,a),p(l,t,d),p(r,t,d),p(r,t,a),t===y?dark:c);
}

function wallsAt(shape,idx,base,deck,floors,entry,door){
  const occupied=base+4.48,top=deck-.42;
  const skirt=occupied+2*(top-occupied)/(floors-1);
  // Offset the upper floors on each face and wrap at a complete sill.
  // Keep the two stone floors above the entrance fixed.
  const rowHeight=(top-occupied)/(floors-1);
  function stack(p,l,r,d,x,width,k){
    const start=(idx*17+k*11)%42;
    const rows=floors-3,first=Math.min(42-start,rows);
    const seam=skirt+rowHeight*first;
    glaze(p,l,r,occupied,skirt,d,x,336,width,16);
    glaze(p,l,r,skirt,seam,d,x,(42-start-first)*8,width,8*first);
    if(first<rows)glaze(p,l,r,seam,top,d,x,(42-rows+first)*8,width,8*(rows-first));
  }
  edges(b,shape,(i,len,pos)=>{
    const p=(x,y,d=0)=>pos(x/len,y,d),m=len/2;
    const left=i===entry?door:base;
    const broad=len>19,back=len<5.07;
    const head=i%3===2?sand:linen;
    band(p,0,len,basement,base-1.18,0,walnut);
    band(p,0,len,base-1.18,occupied,0,terra);
    band(p,0,len,occupied,top,0,back?head:cream);
    band(p,0,len,top,deck,0,sand);
    band(p,0,len,occupied-.19,occupied+.24,.084,clay);
    band(p,0,len,skirt-.16,skirt+.09,.165,terra);
    band(p,0,len,deck-.53,deck+.24,.12,linen);
    if(back){
      if(len>2.93)band(p,.61,len-.62,occupied,top,.073,copper);
      return;
    }
    const n=Math.round(len/4.12);
    for(let j=0;j<n;j++){
      const l=(j+.067)*len/n,r=(j+.933)*len/n;
      const key=idx*103+i*29+j*19;
      if(key%5===0&&i!==entry){
        band(p,l+.21,r-.21,left+1.27,left+3.46,.047,steel);
        for(let k=0;k<5;k++)band(p,l+.23,r-.23,left+1.49+k*.37,left+1.6+k*.37,.19,walnut);
      }else{
        const a=key%3===0?.42:1.24;
        glaze(p,l,r,left+a,left+3.49,.077,(key%18)*12,360,36,12);
        band(p,l-.05,r+.05,left+a-.14,left+a,.22,clay);
      }
      band(p,r-.056,r+.086,left-.48,left+3.82,.113,sand);
    }
    if(i===entry)entrance(p,m,door,occupied);
    // Deep central pier and two projecting stacks of balcony windows.
    // Narrow returns face the lift and have their own window proportions.
    const cut=broad?Math.min(len*.066,2.07):0;
    const rim=broad?.66:.37;
    if(broad){
      band(p,m-cut,m+cut,occupied,top,.037,walnut);
      for(const s of [-1,1]){
        const c=m+s*.63;
        stack(p,c-.48,c+.48,.066,(idx*7+i*5)%32*8,8,i);
      }
      course(p,m-.144,m+.144,occupied,deck+.11,.04,.49,copper);
    }
    const stacks=broad?[[rim,m-cut],[m+cut,len-rim]]:[[rim,len-rim]];
    for(const [j,[l,r]] of stacks.entries()){
      const depth=broad?.54:.197;
      const bays=Math.max(1,Math.round((r-l)/1.65));
      const first=(idx*17+i*13+j*7)%(33-bays);
      stack(p,l,r,depth,first*8,bays*8,i+j);
      // Group casements behind pairs of vertical ceramic fins.
      const count=Math.max(1,Math.round((r-l)/6.85));
      for(let k=0;k<=count;k++){
        const x=l+k*(r-l)/count,edge=k===0||k===count;
        const a=x-(edge?.195:.14),d=x+(edge?.195:.14);
        if(edge)course(p,a,d,occupied,deck,0,depth+.11,cream);
        else band(p,a,d,occupied,deck,depth+.087,cream);
        band(p,a,d,i===entry?occupied:base-.68,skirt,depth+.119,terra);
        if(edge&&broad)band(p,d-.083,d,skirt,deck,depth+.13,copper);
      }
      for(const height of [skirt-.14,deck-.46]){
        const color=height<top?terra:sand;
        course(p,l-.24,r+.24,height,height+.18,.03,depth+.27,color);
      }
    }
    if(!broad)return;
    for(const x of [.34,len-.34]){
      band(p,x-.14,x+.14,base-1,skirt+.08,.27,clay);
      course(p,x-.1,x+.1,skirt,deck+.22,.08,.34,copper);
    }
    // Short posts and shaded rails on the terrace, seen against the roof.
    for(const h of [.33,1.13])band(p,.29,len-.29,deck+h-.082,deck+h,.084,steel);
    for(let j=0;j<=n;j++){
      const v=.36+j*(len-.72)/n;
      band(p,v-.07,v+.07,deck,deck+1.14,.132,copper);
    }
    quad(p(0,deck),p(0,deck,.75),p(len,deck,.75),p(len,deck),sand);
  });
}

function entrance(p,m,y,h){
  const u=(l,r,b,t,d,c)=>band(p,m+l,m+r,y+b,y+t,d,c);
  const l=(a,b,f,t,d,c)=>lit(p,m+a,m+b,y+f,y+t,d,c);
  u(-3.95,3.95,-1.2,3.55,.375,walnut);
  for(const n of [-1,1]){
    const x=n*1.295;
    l(x-1.23,x+1.23,.04,2.46,.424,'lobby');
    l(x-1.23,x+1.23,2.58,3.19,.442,'shop');
    u(x-.143,x+.143,0,2.49,.49,copper);
    u(n*.23-.055,n*.23+.055,.79,1.78,.578,walnut);
    course(p,m+n*3.48-.36,m+n*3.48+.36,y-1.18,h,.27,1.29,clay);
    l(n*3.47-.077,n*3.47+.077,.82,3.13,1.326,'trim');
    u(n*2.98-.14,n*2.98+.14,1.06,1.67,.46,indigo);
    l(n*2.98-.08,n*2.98+.08,1.41,1.58,.524,'steel');
    const a=m+n*3.41;
    const foot=[[a-.155,3.43],[a+.155,3.43],[a+.155,3.77],[a-.155,3.77]];
    coll.push({pts:foot.map(([s,t])=>{
      const [x,,z]=p(s,y,t);
      return [x,z];
    }),h:y+3.48,low:y-.93});
    course(p,a-.155,a+.155,y-.93,y+3.48,3.43,3.77,copper);
    u(n*3.41-.1,n*3.41+.1,2.35,3.38,3.81,sand);
    beam(p(a,y+2.66,3.6),p(a+n*.61,y+3.39,3.6),.071,walnut);
  }
  u(-2.67,2.67,-.67,.05,.59,clay);
  // Frosted privacy rails, threshold trim and recessed door pulls.
  u(-2.61,2.61,.23,.31,.503,copper);
  for(const side of [-1,1]){
    const c=side*1.29;
    u(c-.98,c+.98,1.27,1.33,.446,sand);
    u(c-.91,c+.91,1.39,1.412,.448,cream);
    u(c-.55,c+.55,.22,.254,.45,linen);
    l(3.41*side-.062,3.41*side+.062,.36,.86,3.81,'shop');
  }
  course(p,m-4.22,m+4.22,y+3.39,y+3.7,.04,4.1,copper);
  u(-4.235,4.235,3.45,3.6,4.16,linen);
  for(const t of [1.43,3.05])litQuad(p(m-3.06,y+3.354,t),p(m+3.06,y+3.354,t),
    p(m+3.06,y+3.354,t+.17),p(m-3.06,y+3.354,t+.17));
  // A lit row of brass ornaments over the door.
  u(-1.05,1.05,2.77,3.14,.501,walnut);
  for(let k=-3;k<=3;k++)l(.25*k-.062,.25*k+.062,2.88,3.04,.546,'trim');
}

// Work along the long axis of each tower, including the two oblique east roofs.
function roofAt(a,d,angle,deck,peak){
  const c=Math.cos(angle),s=Math.sin(angle);
  const p=(u,y,v)=>[a+c*u-s*v,y,d+s*u+c*v];
  function lid(l,r,f,t,y,color){
    quad(p(l,y,f),p(l,y,t),p(r,y,t),p(r,y,f),color);
  }
  function block(l,r,f,t,y,h,color){
    lid(l,r,f,t,h,color);
    for(const z of [f,t])quad(p(l,y,z),p(l,h,z),p(r,h,z),p(r,y,z),color);
    for(const x of [l,r])quad(p(x,y,f),p(x,h,f),p(x,h,t),p(x,y,t),color);
  }
  const lip=peak-.18;
  block(-8.28,8.28,-7.64,7.64,deck,lip-.49,linen);
  block(-9.62,9.62,-9.23,9.23,lip-.55,lip,sand);
  lid(-9.37,9.37,-8.98,8.98,lip+.019,0xb6aba0);
  lid(-8.33,8.33,-7.79,7.79,lip+.044,cream);
  lid(-8.12,8.12,-7.58,7.58,lip+.066,0xbfafa1);
  const h=lip+.098;
  const v=(j,r)=>p(r*Math.cos(j*tau/32),h,r*Math.sin(j*tau/32));
  for(let j=0;j<32;j++)quad(v(j,4.27),v(j+1,4.27),v(j+1,4.74),v(j,4.74),0xfffcf6);
  lid(-2.37,-1.56,-2.56,2.56,h,cream);
  lid(1.56,2.37,-2.56,2.56,h,cream);
  lid(-1.57,1.57,-.37,.37,h+.012,cream);
  for(const side of [-1,1]){
    const x=side*12.73;
    const wall=(u,y,v=0)=>p(side*(8.28+v),y,u);
    // Pair of louvred doors and the upper landing.
    band(wall,-3.23,3.23,deck,deck+3.69,.05,steel);
    for(let k=0;k<11;k++){
      const y=deck+.23+.3*k;
      band(wall,-3.08,3.08,y,y+.097,.097,indigo);
    }
    lit(wall,-3.32,3.32,deck+3.79,deck+3.96,.11,'shop');
    for(const j of [-1,1]){
      const z=6.9*j;
      block(x-.27,x+.27,z-.29,z+.29,deck,deck+5.03,sand);
      beam(p(x,deck+3.41,z),p(side*9.9,deck+4.95,z),.2,linen);
      const arm=(u,y,r=0)=>p(side*(12.73+r),y,z+u);
      lit(arm,-.073,.073,deck+.16,deck+4.51,.292,'steel');
    }
    block(x-1.32,x+1.32,-7.91,7.91,deck+4.93,deck+5.34,linen);
    for(const z of [-5.48,5.48]){
      const u=side*10.1;
      block(u-1.3,u+1.3,z-.83,z+.83,deck+4.93,deck+5.34,linen);
    }
    // Condenser groups beyond the outer beam and a small service hatch.
    for(const z of [-5.24,.06,5.36]){
      const u=side*16.31;
      block(u-1.56,u+1.56,z-1.62,z+1.62,deck,deck+1.58,linen);
      lid(u-1.24,u+1.24,z-1.34,z+1.34,deck+1.61,steel);
      for(let i=-2;i<=2;i++)lid(u-1.21,u+1.21,z+i*.49-.064,z+i*.49+.063,deck+1.655,sand);
    }
    // Blue edge panels beside the H, with four inset warning lights.
    if(side===1)for(let i=0;i<3;i++){
      const f=-7.92+i*5.32;
      lid(8.42,9.47,f,f+5.13,lip+.081,indigo);
    }
    for(const k of [-1,1]){
      const z=8.48*k,x=8.74*side;
      block(x-.18,x+.18,z-.19,z+.19,lip,peak-.018,steel);
      litQuad(p(x-.15,peak,z-.15),p(x-.15,peak,z+.15),p(x+.15,peak,z+.15),p(x+.15,peak,z-.15),'red');
      litQuad(p(x+side*.196,lip+.019,z-.156),p(x+side*.196,peak,z-.156),
        p(x+side*.196,peak,z+.156),p(x+side*.196,lip+.019,z+.156),'red');
    }
    const rail=(u,y,r=0)=>p(u,y,side*(9.23+r));
    lit(rail,-6.41,6.41,lip-.33,lip-.22,.046,'shop');
    const core=(u,y,r=0)=>p(u,y,side*(7.64+r));
    for(let i=-2;i<=2;i++)band(core,3*i-.12,3*i+.12,deck+.01,lip-.57,.11,sand);
  }
  const pts=[[-8.28,-7.64],[8.28,-7.64],[8.28,7.64],[-8.28,7.64]].map(([i,j])=>{
    const [x,,z]=p(i,deck,j);
    return [x,z];
  });
  coll.push({pts,low:deck,h:lip});
  far.push(['b',a,deck,d,19.24,peak-deck,18.46,-angle,sand]);
  walls.push(0);
}

// The gently inclined crossing between the four groves. Two strips
// share one plane and one collision outline to avoid a seam in the path.
const plat=[];
function garden(){
  const grade=(x,z)=>.035+.00326*x+.03756*z;
  const p=(x,z,y=0)=>[x,grade(x,z)+y,z];
  const path=[[-124,-3],[-79,-3],[-79,-34],[-73,-34],[-73,-3],[-33,-3],
    [-33,2],[-73,2],[-73,53],[-79,53],[-79,2],[-124,2]];
  function pave(l,r,f,t,c,h=0){
    quad(p(l,f,h),p(l,t,h),p(r,t,h),p(r,f,h),c);
  }
  plat.push({pts:path,slope:[.035,.03756,0,.00326,0]});
  for(let j=0;j<path.length;j++){
    const [x,z]=path[j],[a,d]=path[(j+1)%path.length];
    quad(p(x,z),p(x,z,-.39),p(a,d,-.39),p(a,d),copper);
  }
  for(const [x,r,z,t] of [[-124,-79,-3,2],[-79,-73,-34,53],[-73,-33,-3,2]]){
    pave(x,r,z,t,0xbd9f80);
    const u=r-x>10;
    for(const s of [.19,.47]){
      const w=s+.12;
      if(u){
        pave(x,r,z+s,z+w,sand,.016);pave(x,r,t-w,t-s,cream,.016);
      }else{
        pave(x+s,x+w,z,-3,cream,.015);pave(r-w,r-s,z,-3,cream,.015);
        pave(x+s,x+w,2,t,cream,.015);pave(r-w,r-s,2,t,cream,.015);
      }
    }
  }
  for(const z of [-29,-16,-3,10,23,36,49]){
    for(const x of [-78.5,-73.5]){
      litQuad(p(x-.16,z-.11,.029),p(x-.16,z+.11,.029),p(x+.16,z+.11,.029),p(x+.16,z-.11,.029),'shop');
    }
  }
  // Small groves with limestone edges and short wooden seats.
  const groves=[[-116,-15],[-95,-16],[-64,-21],[-51,-11],[-116,16],[-94,23],[-94,38],[-62.4,41.6]];
  for(const [i,[x,z]] of groves.entries()){
    const points=[],y=grade(x,z),shade=[0x546f42,0x486649,0x627d4a,0x697d50];
    const rim=(j,r,h)=>p(x+8.42*r*Math.cos(tau*j/12),z+4.75*r*Math.sin(tau*j/12),h);
    for(let j=0;j<12;j++){
      const k=j+1;
      const [a,,d]=rim(j,1,0);
      points.push([a,d]);
      b.pushTri(0,p(x,z,.46),rim(k,.957,.37),rim(j,.957,.37),shade[(i+j)%4]);
      quad(rim(j,1,-.39),rim(j,1,.43),rim(k,1,.43),rim(k,1,-.39),sand);
      quad(rim(j,1,.435),rim(j,.94,.435),rim(k,.94,.435),rim(k,1,.435),linen);
      if(z<0?(j===2||j===3):(j===8||j===9)){
        quad(rim(j,1,.453),rim(j,.86,.453),rim(k,.86,.453),rim(k,1,.453),copper);
        litQuad(rim(j,1.006,.19),rim(j,1.006,.263),rim(k,1.006,.263),rim(k,1.006,.19),'shop');
      }
    }
    coll.push({pts:points,low:y-.5,h:y+.65});
    // Keep lanterns inside the edging. Their warm glass picks out the
    // bench ends without a continuous luminous band across the paths.
    const u=x+[-3.64,2.75,-2.75,-2.75,-1.6,2.75,2.75,-1.22][i];
    const v=z+(z<0?3.2:-3.2),foot=grade(u,v);
    const pole=(t,r,k)=>[u+r*Math.cos(t*tau/4),foot+k,v+r*Math.sin(t*tau/4)];
    addPolyFrustum(b,{cx:u,cz:v,y0:foot+.29,y1:foot+2.87,r0:.177,r1:.102,
      sides:4,hex:walnut,capTop:false});
    for(let t=0;t<4;t++){
      litQuad(pole(t,.23,2.84),pole(t,.361,3.43),pole(t+1,.361,3.43),pole(t+1,.23,2.84),'trim');
      quad(pole(t,.54,3.43),pole(t,.12,3.68),pole(t+1,.12,3.68),pole(t+1,.54,3.43),steel);
      quad(pole(t,.28,2.77),pole(t,.28,2.86),pole(t+1,.28,2.86),pole(t+1,.28,2.77),copper);
    }
    quad(...[0,3,2,1].map(j=>pole(j,.12,3.68)),steel);
    for(const j of [-1,0,1]){
      const cx=x+j*4.41,cz=z+1.31*Math.sin(j*2.19+i*3.81),a=grade(cx,cz);
      const h=3.7+1.13*Math.cos(i*1.91+j),r=2.2+.61*Math.sin(j*2+i*2.57);
      if(Math.hypot(cx-u,cz-v)<r+.54)throw Error("Branches reach a path light");
      const stem=(y0,y1,r0,r1,hex,sides=5,capTop=false)=>addPolyFrustum(b,{
        cx,cz,y0:a+y0,y1:a+y1,r0,r1,sides,hex,capTop,capBot:false});
      stem(.29,h,.22,.145,walnut,4);
      stem(h-1.3,h+.46,.31,r,shade[(i+1-j)%4]);
      stem(h+.46,h+2.85,r,.5,shade[(i+2+j)%4],5,true);
    }
  }
}

// The low building turns north around the courtyard. Its angled western
// wall meets the tower, so the short inside edges need no projecting trim.
function annex(){
  const roof=9.15;
  flat(wing,roof,0x425b47);
  coll.push({pts:wing,h:roof,low:-1.36});
  edges(b,wing,(i,len,pos)=>{
    const p=(x,y,d=0)=>pos(x/len,y,d);
    band(p,0,len,-1.36,roof,0,clay);
    if(i>=1&&i<=5)return;
    course(p,-.07,len+.07,roof-.31,roof+.31,-.26,.28,linen);
    band(p,0,len,roof-.84,roof-.39,.099,steel);
    const bays=Math.max(1,Math.round(len/4.26));
    const y=i===0||i===15?3.52:i===6||i===7||i===8?2.21:2.74;
    for(let j=0;j<bays;j++){
      const l=(j+.086)*len/bays,r=(j+.914)*len/bays;
      glaze(p,l,r,y+.29,7.91,.137,(i*13+j*7)%18*12,360,36,12);
      band(p,l-.05,r+.05,y+.18,y+.33,.21,sand);
      for(const k of [0,1,2]){
        const x=l+(r-l)*.5*k;
        band(p,x-.073,x+.073,y+.26,7.99,.218,copper);
      }
      band(p,l,r,6.74,6.87,.205,walnut);
    }
    if(i===0||i===9){
      const m=len/2;
      course(p,m-4.53,m+4.53,7.04,7.39,0,2.86,walnut);
      lit(p,m-4.53,m+4.53,7.16,7.27,2.9);
      band(p,m-2.77,m+2.77,y-.72,6.94,.225,indigo);
      for(const s of [-1,1]){
        const u=m+s*1.22;
        lit(p,u-1.19,u+1.19,y-.27,6.48,.252,'shop');
        const c=m+s*2.62;
        course(p,c-.19,c+.19,y-1.11,7.02,.05,.53,walnut);
        band(p,m+.16*s-.075,m+.16*s+.075,y+.71,y+1.82,.308,copper);
        band(p,u-1.16,u+1.16,y+1.15,y+1.27,.286,linen);
        band(p,u-1.16,u+1.16,y+2.31,y+2.41,.288,copper);
        band(p,u-.069,u+.069,y-.13,6.49,.297,steel);
        lit(p,c-.064,c+.064,y+.37,6.32,.552,'trim');
        beam(p(c,6.26,.48),p(c,7.16,2.56),.109,steel);
      }
    }
  });
  // Stepped air intakes on the short arm, clear of the south parapet.
  for(const [x,z] of [[-59.1,57.31],[-59.1,61.04],[-59.1,64.77]]){
    const p=(u,y,d=0)=>[x+u,y,z+d];
    course(p,-1.6,1.6,roof,roof+.79,-1.29,1.29,sand);
    band(p,-1.3,1.3,roof+.18,roof+.66,1.32,indigo);
    for(let j=-3;j<=3;j++){
      const t=j*.31;
      quad(p(-1.43,roof+.814,t-.11),p(-1.43,roof+.814,t+.11),
        p(1.43,roof+.814,t+.11),p(1.43,roof+.814,t-.11),steel);
    }
  }
  for(const [x,z,w,l] of [[-61,64.18,12.15,21.14],[-39.17,85.87,38.33,16.16]]){
    far.push(['b',x,-1.36,z,w,roof+1.36,l,0,clay]);walls.push(0);
  }
}

for(const [i,[a,d,base,floors,height,angle,entry,door,pts]] of towers.entries()){
  const plan=pts.map(([x,z])=>[x+a,z+d]);
  const peak=base+height,deck=peak-8.96;
  flat(plan,deck,0x958b83);
  coll.push({pts:plan,h:deck,low:basement});
  wallsAt(plan,i,base,deck,floors,entry,door);
  far.push(['b',a,basement,d,floors===37?45.3:43.9,deck-basement,31.55,-angle,cream]);
  walls.push(1);
  roofAt(a,d,angle,deck,peak);
}
annex();
garden();

await kit.write({id,x:anchor[0],z:anchor[1],top:147,plat,coll,far,walls,plan:outline,radius:281,
  gu:'충북 청주시',dem:ground,treeRadius:17,name:'청주 신영지웰시티 1차',title:'Shinyoung Gwell City I, Cheongju',
  assetName:'West apartment towers in Bokdae-dong, Cheongju (청주 복대동 서쪽 주거동)',
  notes:'Original exterior by scripts/gen-cheongju-bokdae-west.mjs. Plans by OpenStreetMap contributors (ODbL). Placement of storeys, dimensions, facade and lighting estimated. See audit/regional-landmarks/cheongju-bokdae-west.md.'});
