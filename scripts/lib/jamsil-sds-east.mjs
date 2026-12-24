// Hyanggun Tower A, Samsung SDS East Campus, 123 Olympic-ro 35-gil.
// Keep the entrance on the public walk between the two office towers.
// The footprint and the pin have different centres. Coordinates below
// are metres relative to the pin, in axes parallel to the long facade.
import {offices} from './jamsil-offices.mjs';
import {roofStairs} from './roof-stairs.mjs';

const first=10.6,step=4.1,garden=109,roof=125.4;
const west=-38,east=19.1,north=-33.7,south=5.9,cut=-6.68;
const lower=[west,east,north,south],upper=[west,cut,north,south];
const pewter=0x637886,ink=0x24394c,frost=0xacc1cb,stone=0xabaaa3;
const chalk=0xd7d6ce,shadow=0x535756,brass=0x967c57,wood=0xb0885b;

// A strip crosses over its neighbour, then narrows and recedes for the
// next course. Stagger the joints so the stone reads vertically on A.
function weave(k,w,start,end,count,seed){
  const width=(end-start)/count;
  for(let i=0;i<count;i++){
    const x=start+(i+.5)*width;
    for(let j=-(i*3+seed)%6;j<28;j+=6){
      const out=(i+Math.floor(j/6)+seed)%2===0;
      const y=first+Math.max(0,j)*step+.052;
      const h=Math.min(roof-1.01,first+(j+6)*step)-.045;
      const l=x-width*(out?.31:.14),r=x+width*(out?.19:.24);
      const d=out?.545:.316;
      w.extrusion(l,r,y,h,-.017,d,out?0xb7b4aa:0x8b8d89,0xc6c6bf,shadow);
      if(out)w.surface(l,l+.078,y,h,d+.014,chalk);
      k.detail(()=>{
        const a=y+3*step;
        if(a<h-.1)w.surface(l,r,a-.025,a+.025,d+.027,shadow);
      });
    }
  }
}

function glass(k,w,count,side,rows,y){
  const len=w.length,dx=len/count;
  const upperRows=rows===4;
  const height=upperRows?roof-1.01:garden;
  const u=side===1?10:side===3?6:side===2?4:0;
  const v=2+side*2+(upperRows?0:4);
  const trim=upperRows?(roof-height)/step:0;
  const pane=k.uv('office',u/42,(u+count)/42,(v+rows)/37,(v+trim)/37);
  w.surface(0,len,y,height,0,pane);
  for(let i=1;i<count;i++){
    const s=i*dx;
    w.surface(s-.042,s+.042,y,height,.038,pewter);
    if(i%5===0 && (side===1 || upperRows && side===3))
      w.extrusion(s-.092,s+.092,y+.012,height-.046,-.023,.248,frost,chalk);
  }
  for(let j=1;j<rows;j++){
    const a=y+step*j;
    w.surface(0,len,a-.45,a-.29,.059,ink);
    w.surface(0,len,a-.28,a-.216,.076,0x97acb6);
  }
}

function frame(k){
  // Approximate the registered 2,261 m² on the lower office floors.
  // The 27F terrace leaves 1,240 m² of offices on 28F through 30F.
  const main=k.tier(k.rect(...lower),first-.038,garden,0x858d83);
  const top=k.tier(k.rect(...upper),garden-.039,roof-1.01,0x838e89);
  for(const [i,w] of main.entries()){
    glass(k,w,i%2===0?38:26,i,24,first);
    w.surface(0,w.length,first-.038,first,0,pewter);
    glass(k,top[i],i%2===0?21:26,i,4,garden);
  }
  // Keep the ends of the stone wall in line with the stepped returns
  // in the twenty-corner street plan. The glass continues above 27F on the west.
  weave(k,main[0],0,18.45,10,0);
  weave(k,main[2],east-west-18.45,east-west,10,1);
  weave(k,main[3],0,south-north,20,2);
  for(const i of [0,2]){
    const w=main[i],x=i===0?18.88:east-west-18.88;
    w.extrusion(x-.37,x+.37,first-.02,roof-1.04,-.01,.61,stone,chalk,shadow);
    w.surface(x-.048,x+.048,first+.35,roof-1.38,.624,ink);
    // Two narrow stone shafts mark the outer jambs of the open crown.
    const s=i===0?w.length-1.22:1.22;
    w.extrusion(s-1.04,s+1.04,first-.03,garden,-.026,.49,stone,chalk,shadow);
    for(let j=0;j<24;j++){
      const a=first+j*step;
      w.surface(s-.55,s+.55,a+.077,a+step-.097,.504,j%3?shadow:pewter);
    }
    // Light silver fins on the projecting glass, paired with recessed
    // seams in the glazed lobby. No signage crosses the open garden.
    for(let j=0;j<4;j++){
      const t=25.5+j*8.1,m=i===0?t:w.length-t;
      w.extrusion(m-.088,m+.088,first+.15,garden-.13,-.024,.24,frost,chalk,pewter);
    }
  }
  k.border(k.rect(...lower),first-.16,first+.123,.324,pewter,frost,ink);
  k.border(k.rect(...lower),garden-.33,garden,.246,stone,chalk,shadow);
  // A covered lounge is set into the return at the back of the garden.
  const inside=top[1],mid=inside.length/2;
  inside.surface(mid-4.85,mid+4.85,garden,garden+3.46,.29,k.uv('lobby',0,1,1,.5));
  inside.extrusion(mid-5,mid+5,garden+3.43,garden+3.74,.012,1.26,pewter,frost,ink);
  for(let i=-4;i<=4;i++){
    const s=mid+i*1.207;
    inside.extrusion(s-.061,s+.061,garden-.046,garden+3.48,.274,.406,pewter,frost);
  }
  inside.cap(mid-4.8,mid+4.8,garden+3.41,1.1,.972,k.uv('light'));
  k.proxy(lower,6.5,garden,0x527697);
  k.proxy(upper,garden,roof-1.01,0x7c898e);
}

// The public walk runs along the west wall. Anchor the piers below
// grade, with two water troughs and short seats clear of the six doors.
function arcade(k){
  const centre=-13.84;
  const soffit=9.64;
  const eave=[-40.68,-38.32,-33.92,6.18];
  const front=k.box(eave,soffit,first-.025,stone,pewter)[3];
  front.surface(.08,front.length-.08,soffit+.12,soffit+.216,.021,k.uv('liner'));
  for(let i=0;i<23;i++){
    const x=front.length*(i+.5)/23;
    front.cap(x-.15,x+.15,soffit-.018,-.31,-2.27,brass);
    front.cap(x-.071,x+.071,soffit-.035,-.56,-.88,k.uv('light'));
  }
  for(const side of [-1,1]){
    for(const p of [7.79,18.6]){
      const z=centre+side*p;
      const pillar=[-40.24,-39.58,z-.41,z+.41];
      const faces=k.box(pillar,1.59,soffit+.027,0x8e8d87,stone);
      for(const w of faces){
        const m=w.length/2;
        w.surface(m-.057,m+.057,2.48,soffit,.015,shadow);
        k.detail(()=>{
          for(let h=3.16;h<soffit;h+=1.02)
            w.surface(0,w.length,h,h+.026,.028,pewter);
        });
      }
      faces[3].surface(.378,.442,3.27,soffit-.064,.031,k.uv('light'));
    }
    // Local paving reaches 2.73 m above the pin at the uphill pool.
    const high=side<0?3.09:2.78;
    const z=centre+side*11.28;
    const tray=[-39.96,-38.79,z-2.52,z+2.52];
    const w=k.box(tray,1.74,high,shadow,stone)[3];
    const wet=[-39.83,-38.92,z-2.39,z+2.39];
    k.roof(k.rect(...wet),high+.016,0x498487);
    w.surface(.15,w.length-.15,high-.14,high-.098,.019,k.uv('light'));
    k.detail(()=>{
      for(let i=0;i<14;i++){
        const s=.38+i*.315;
        const x=-.82+.163*Math.sin(6.32*i);
        w.cap(s,s+.026,high+.032,x,x+.29,i%2?0x78979a:0x8caeb1);
      }
    });
    const seatZ=centre+side*16.04,seat=side<0?2.85:2.71;
    k.box([-39.57,-38.99,seatZ-1.58,seatZ+1.58],1.78,seat,shadow,wood);
    for(let i=0;i<5;i++){
      const x=-39.642+i*.145;
      k.block(x,x+.126,seatZ-1.65,seatZ+1.65,seat-.022,seat+.056,i%2?wood:0xb89367);
    }
  }
}

// Low, spreading trees leave the view open under the deep roof.
// Each tuft grows from a branch. Vary their outline and leaf colours
// without a transparent material or a separate draw for foliage.
function tree(k,x,z,y,scale,turn){
  const cos=Math.cos(turn),sin=Math.sin(turn);
  const p=(u,v,h)=>[x+scale*(u*cos-v*sin),y+scale*h,z+scale*(v*cos+u*sin)];
  const trunk=0x614d3b;
  const limb=(a,b,r,R)=>{
    const ring=(q,t)=>k.circle(q[0],q[1],t,6).map(([u,v])=>p(u,v,q[2]));
    const A=ring(a,r),B=ring(b,R);
    for(let i=0;i<6;i++){
      const j=(i+1)%6;
      k.face([A[i],B[i],B[j],A[j]],i%2?trunk:0x786047);
    }
  };
  const fork=[.21,-.09,2.12],stem=[-.22,.18,3.78];
  limb([0,0,-.072],fork,.26,.18);
  limb(fork,stem,.18,.14);
  const leaves=[0x466e49,0x678343,0x839f52,0x588048,0x789749];
  const nodes=[[-1.9,.56,4.12,1.86],[.33,-1.55,4.89,2.13],
    [1.71,1.21,4.85,1.94],[-.47,.52,6.64,2.46]];
  for(const [i,[u,v,h,r]] of nodes.entries()){
    limb(i<2?fork:stem,[u,v,h],.104,.064);
    const ring=(t,dy)=>k.circle(u,v,t*r,8).map(([a,b],j)=>{
      const f=1+.15*Math.cos(2*j+i+turn);
      return p(u+(a-u)*f,v+(b-v)*f,h+r*dy+.27*Math.sin(j*2.7+turn));
    });
    const low=ring(.8,-.28),high=ring(1,.09);
    for(let j=0;j<8;j++){
      const m=(j+1)%8;
      k.face([p(u,v,h-r*.63),low[j],low[m]],0x354e36);
      k.face([low[j],high[j],high[m]],leaves[(i+j)%5]);
      k.face([low[j],high[m],low[m]],leaves[(3*i+j+1)%5]);
      k.face([high[j],p(u-.21,v+.11,h+r*.76),high[m]],leaves[2+(i+j)%3]);
    }
  }
  k.volume(k.circle(x,z,.28*scale,8),y,y+2.1*scale);
  k.volume(k.circle(x,z,3.31*scale,10),y+3.56*scale,y+7.79*scale);
}

function terrace(k){
  const lid=roof-1.01;
  for(const z of [north+.18,south-.18]){
    const pier=[16.84,18.92,z-.671,z+.671];
    for(const w of k.box(pier,garden-.04,lid+.05,stone,shadow)){
      const m=w.length/2;
      w.surface(m-.26,m+.26,garden+.018,lid-.51,.014,shadow);
      w.surface(m-.11,m+.11,garden+.06,lid-1.2,.029,k.uv('liner'));
    }
    k.proxy(pier,garden,lid,0xb0aca3);
  }
  const edges=k.sides(k.rect(...lower));
  const rail=(w,l,r)=>{
    k.edge(w,l,r,garden,1.08);
    w.surface(l,r,garden+.7,garden+.765,.052,k.uv('light'));
  };
  rail(edges[0],cut-west,16.84-west);
  rail(edges[2],east-16.84,east-cut);
  rail(edges[1],.86,south-north-.86);
  const beam=[16.83,18.99,north+.68,south-.68];
  k.box(beam,lid-.74,lid+.087,stone,shadow);
  k.proxy(beam,lid-.74,lid,0x999994);

  const ceiling=k.strip([cut,north],[east,north]);
  for(let i=0;i<17;i++){
    const a=1.34+i*1.288;
    ceiling.cap(a,a+.81,lid-.056,-.22,-39.38,i%2?0x846c55:0xa78764);
    if(i%3===1)for(const z of [-2.23,-34.04])
      ceiling.cap(a+.31,a+.5,lid-.074,z,z-3.33,k.uv('light'));
  }
  // A deck with two islands wraps around the lounge. The middle lane
  // is clear all the way from the office return to the eastern rail.
  const deck=[-5.31,16.24,-31.85,4.05];
  k.box(deck,garden-.04,garden+.15,shadow,wood);
  k.detail(()=>{
    for(let i=0;i<53;i++){
      const z=deck[2]+.1+i*.68;
      k.roof(k.rect(deck[0],deck[1],z,z+.024),garden+.165,0x78583d);
    }
  });
  for(const [i,z] of [-23.7,-4.13].entries()){
    const bed=[.37,13.49,z-3.35,z+3.35];
    for(const w of k.box(bed,garden+.11,garden+.91,stone,0x415b43)){
      w.surface(.13,w.length-.13,garden+.28,garden+.364,.014,k.uv('light'));
    }
    for(const e of [-1,1]){
      const t=z+e*3.46;
      k.box([1.26,12.6,t-.3,t+.3],garden+.57,garden+.81,shadow,0xc29d6c);
    }
    tree(k,3.94,z-.17,garden+.91,i===0?1.08:.86,1.16*i);
    tree(k,10.24,z+.21,garden+.91,i===0?.84:1.11,2.31+i);
  }
}

// Leave the lifted roof and its walk to the service equipment clear.
// The solar tables are estimates. Tilt the glass towards the south,
// meeting the shallow, wedge-shaped trays on both long edges.
function solar(k,left,right,z){
  const plan=k.rect(left,right,z,z+4.36);
  const low=roof+.24,high=roof+.88;
  const at=(x,d)=>[x,high+(low-high)*d/4.36,z+d];
  const under=([x,,v])=>[x,roof-.038,v];
  const top=plan.map(([x,q])=>at(x,q-z));
  for(let i=0;i<4;i++){
    const a=top[i],b=top[(i+1)%4];
    k.face([under(a),a,b,under(b)],pewter);
  }
  k.face([top[0],top[3],top[2],top[1]],frost);
  const n=Math.round((right-left)/1.66);
  const pane=(a,b,c,d,y,t)=>k.face([[a,c],[a,d],[b,d],[b,c]].map(([x,v])=>{
    const [u,h,w]=at(x,v);
    return [u,h+y,w];
  }),t);
  for(let i=0;i<n;i++){
    const a=left+i*(right-left)/n+.036,b=left+(i+1)*(right-left)/n-.036;
    for(const c of [.06,2.21]){
      pane(a,b,c,c+2.07,.018,i%3===1?0x25374b:0x324a60);
      k.detail(()=>pane(a,b,c+.99,c+1.016,.035,0x76859a));
    }
  }
  // Four strips keep a boot within about 8 cm of the inclined glass.
  for(let j=0;j<4;j++){
    const a=1.09*j,b=a+1.09;
    k.volume(k.rect(left,right,z+a,z+b),roof,at(left,(a+b)/2)[1]+.018);
  }
}

function lid(k,h){
  k.box(lower,roof-1.035,roof,0x576872,0x81908b);
  k.border(k.rect(...lower),roof-1,roof,.56,stone,chalk,shadow);
  for(const [i,w] of k.sides(k.rect(...lower)).entries()){
    const a=i%2?.24:0,b=w.length-a;
    k.edge(w,a,b,roof,1.05);
    w.surface(.16,w.length-.16,roof-.264,roof-.161,.576,k.uv('liner'));
  }
  const lift=[-32.67,-14.33,-21.25,-6.55];
  for(const [i,w] of k.box(lift,roof-.037,h,pewter,0x9eaea4).entries()){
    // Terminate the coping on either side of the stair opening.
    const start=i===1?3.68:.01;
    w.extrusion(start,w.length-.01,h-.31,h,-.01,.162,frost,chalk,pewter);
    w.surface(.9,w.length-.9,roof+.69,h-.58,.021,k.uv('vent'));
    for(const x of [.52,w.length-.52])
      w.surface(x-.06,x+.06,roof+.17,h-.27,.032,frost);
  }
  roofStairs(k,[lift[1],-19.2],[1,0],roof,h);
  for(const x of [-2.99,10.21]){
    k.plant(x,-13.9,10.36,5.74,roof,2.34);
    k.volume(k.rect(x-5.18,x+5.18,-16.77,-11.03),roof,roof+2.34);
  }
  for(const z of [-30.54,-1.69]){
    solar(k,-32.44,-12.32,z);
    solar(k,-8.02,14.84,z);
  }
  k.proxy(lower,roof-1.01,roof,0x989e99);
  k.proxy(lift,roof,h,0x879699);
  return [-23.5,-13.9];
}

export function sdsEast(site){
  const k=offices(site,first,10,true);
  arcade(k);
  frame(k);
  terrace(k);
  return k.finish(lid(k,site.h));
}
