// One mapped hotel. Use the tile's contour on both sides of the
// connecting hall. Only the forecourt needs its own close mesh.
import homes from './north-homes.js';
import { hotel, run, level, posts, shaft, shaftWidth, lobby, canopy, deck, roof } from './north-huichon-form.js';
export default Object.assign(draw,homes);

const {abs,min,max,hypot,fround,round}=Math;
const {x,z,y,angle}=hotel,rad=angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
const at=(u,t,v)=>[fround(x+u*c-v*s),fround(y+t),fround(z+u*s+v*c)];
const outline=[[-19.74,-13.99],[-19.4,.03],[19.38,-.03],[19.38,-3.07],[38.33,-3.02],
  [37.93,-18.24],[26.42,-18.26],[26.14,-29.11],[25.7,-51.57],[-4.88,-51.58],
  [-4.61,-39.02],[17.47,-38.95],[18.09,-14.05]];
const rgb=n=>[n>>16,n>>8&255,n&255].map(q=>(q/255)**2.2);
const clay=rgb(0xa86961),claret=rgb(0x89504f),salmon=rgb(0xecac9a),pink=rgb(0xf1b6a8);
const rose=rgb(0xe7a398),tile=rgb(0x975b54),stucco=rgb(0xe0bca9),lime=rgb(0xf7eee3);
const marble=rgb(0xe2e3de),stone=rgb(0xae9e86),smoke=rgb(0x726f69),grey=rgb(0x807c73);
const blue=rgb(0x334076),slate=rgb(0x446275),pane=rgb(0x5c7781),iron=rgb(0x384448);
const sky=rgb(0x4686a9),navy=rgb(0x183952),cyan=rgb(0x316587);
const glass=rgb(0x243538),silver=rgb(0xc2cdd1),umber=rgb(0x6b5140);
const fabric=[0xe4dfc7,0xc1ccbd,0xded6c7,0x9fbabd,0xdac7b3,0xeee8de].map(rgb);

function draw(...args){
  const [{pts,k,h,hEst},W,D,coll,base,,,box,quad,earcut]=args;
  if(k!==1||!hEst||h!==20.5||pts.length!==26)return homes(...args);
  const xs=[],zs=[],local=[];
  for(let j=0;j<outline.length;j++){
    const a=pts[j*2],b=pts[j*2+1],u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    if(abs(u-outline[j][0])>.11||abs(v-outline[j][1])>.11)return homes(...args);
    xs.push(a);zs.push(b);local.push([u,v]);
  }
  const block=(B,u,t,v,w,h,d,col)=>B&&box(B,...at(u,t,v),w,h,d,col,c,s,5000,true);
  const g={W,D,quad,block,win:0};
  const bottom=min(-.57,base-y-.112);
  for(let j=0;j<local.length;j++){
    const [l,d]=local[j],[r,e]=local[(j+1)%local.length],w=hypot(r-l,e-d);
    const {sheet,window}=wall(g,l,d,(r-l)/w,(e-d)/w);
    const front=j===1||j===3;
    sheet(W,w/2,bottom,w,roof-bottom,0,front?salmon:stucco);
    sheet(W,w/2,bottom,w,.68-bottom,.04,smoke);
    sheet(W,w/2,.68,w,5.17,.043,stone);
    sheet(W,w/2,5.14,w,.866,.084,front?blue:tile);
    sheet(W,w/2,16.45,w,1.09,.041,clay);
    sheet(D,w/2,17.38,w,.12,.159,lime);
    if(front||w<2.29||j===7)continue;
    const bays=round(w/3.72);
    for(let i=0;i<bays;i++){
      const q=w*(i+.5)/bays,width=min(1.8,w/bays*.5);
      window(q,2.15,width,2.52,31*j+i);
      for(let n=0;n<3;n++)window(q,level(n)+1.04,width,1.68,91*n+31*j+i);
    }
  }
  const tri=earcut(pts);
  for(let j=0;j<tri.length;j+=3){
    const q=[tri[j],tri[j+1],tri[j+2]].map(i=>[xs[i],y+roof,zs[i]]);
    quad(W,q,0,1,0,smoke,5000);
  }
  for(let j=0;j<run.length;j++)rooms(g,j);
  entry(g,bottom);
  if(!D)return true;
  coll.push({pts,k,top:y+roof,x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),
    gw:false,win:g.win,proceduralFacade:0});
  const hit=(u,v,w,d,top,under)=>{
    const q=[],a=[],b=[];
    for(const [l,r]of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      const [p,,t]=at(u+l*w/2,0,v+r*d/2);
      q.push(p,t);a.push(p);b.push(t);
    }
    const h={pts:new Float32Array(q),x0:min(...a),x1:max(...a),z0:min(...b),z1:max(...b),
      top:y+top,k,gw:false,win:0,proceduralFacade:0};
    if(under!=null)Object.assign(h,{bx:h.x0,bz:h.z0,rt:y+under});
    coll.push(h);
  };
  hit(shaft,-2.71,shaftWidth,7.9,20.5);
  hit(lobby,2.39,12.66,5.41,canopy+1.48,canopy);
  for(const p of posts)hit(p,3.784,.327,.327,canopy);
  hit(lobby,.155,7.41,.485,canopy);
  return true;
}

// One lamp index per aperture even when the close shutters are gone.
function wall(g,u,v,a=1,b=0){
  const {W,D,quad}=g;
  const nx=-b*c-a*s,nz=a*c-b*s;
  const point=(x,y,d)=>at(u+a*x-b*d,y,v+b*x+a*d);
  function sheet(B,x,y,w,h,d,color){
    if(!B)return;
    const l=x-w/2,r=x+w/2;
    quad(B,[point(l,y,d),point(r,y,d),point(r,y+h,d),point(l,y+h,d)],nx,0,nz,color,5000);
  }
  function window(x,y,w,h,seed,door=false){
    const slot=g.win++,tint=seed%3?pane:slate;
    const p=(i,j)=>W.v(...point(x+w*(i-.5),y+h*j,.177),nx,0,nz,tint,
      7020,slot+.16+i*.68,7853.15+j*.69);
    sheet(W,x,y-.101,w+.196,h+.216,.105,lime);
    W.q(p(0,0),p(1,0),p(1,1),p(0,1));
    if(!D)return;
    const fold=(seed%5===1 ? .352 :.065+(seed%4)*.041)*w;
    if(seed%9!==2)for(const k of [-1,1])sheet(D,x+k*(w-fold)/2,y,fold,h,.218,fabric[seed%6]);
    sheet(D,x,y+h*.812,w,.057,.258,marble);
    sheet(D,x+(door?w*.088:0),y,.063,h*.817,.266,marble);
    if(!door)sheet(D,x,y-.126,w+.297,.082,.221,silver);
  }
  return {sheet,window};
}

// The dark edge of each slab stops at the blue stair. The return on
// the right has six shorter balconies set one bay further inland.
function rooms(g,j){
  const {block,W,D}=g;
  const [left,z,pitch,count]=run[j],w=pitch*count,x=left+w*.5;
  const {window,sheet}=wall(g,0,z);
  block(W,x,16.28,z+.632,w+.36,.24,1.62,lime);
  block(W,x,16.52,z+.632,w+.35,roof-16.52,1.62,tile);
  block(D,x,16.64,z+1.48,w+.42,.081,.16,marble);
  block(D,x,16.81,z+1.48,w+.42,.11,.16,marble);
  for(let floor=0;floor<3;floor++){
    const t=level(floor);
    block(W,x,t-.21,z+.69,w+.32,.254,1.57,marble);
    block(W,x,t+.044,z+.69,w+.32,.389,1.57,claret);
    block(D,x,t+.437,z+1.39,w+.09,.032,.152,silver);
    block(D,x,t+.99,z+1.391,w+.08,.049,.054,silver);
    for(let i=0;i<=count;i++){
      const u=left+pitch*i;
      block(W,u,t+.43,z+.612,.214,2.715,1.398,(i+floor)%3?pink:rose);
      if(i===count)break;
      const l=u+pitch*.5;
      window(l,t+.61,1.637,2.15,37*floor+i+7*j,true);
      for(const k of [-1,0,1])sheet(D,l+k*.938,t+.453,.033,.546,1.407,silver);
    }
  }
  for(let i=0;i<count;i++){
    const u=left+pitch*(i+.5);
    if(j===0&&abs(u-lobby)<4.53)continue;
    window(u,2.13,2.27,2.57,36+i);
    block(W,u-pitch/2,0,z+.052,.287,5.969,.483,marble);
    block(D,u-pitch/2,5.44,z+.259,.48,.527,.33,stone);
  }
}

function entry(g,bottom){
  const {block,W,D}=g,{sheet,window}=wall(g,0,0);
  sheet(W,15.846,0,7.05,roof,.071,clay);
  for(let j=0;j<3;j++)window(17.97,level(j)+1.084,1.628,1.616,99+j);
  window(17.97,2.233,1.91,2.37,157);
  block(W,shaft,bottom,-2.722,shaftWidth,20.5-bottom,7.92,navy);
  for(let i=0;i<10;i++){
    const t=.84+i*1.961;
    sheet(W,shaft,t,shaftWidth-.047,1.924,1.268,i<2?navy:i<6?cyan:sky);
  }
  for(let i=-1;i<=1;i++)sheet(D,shaft+i*1.066,.92,.034,19.524,1.31,slate);
  // Level returns over the lower windows and a shadowed entry.
  block(W,lobby,bottom,.105,7.429,canopy-bottom,.5,iron);
  block(W,lobby,canopy,2.415,12.654,.816,5.344,silver);
  block(W,lobby,canopy+.816,4.895,12.638,.656,.365,marble);
  for(const u of posts)block(W,u,deck-.02,3.784,.324,canopy-deck+.02,.324,marble);
  block(W,lobby,bottom,1.985,10.846,deck-bottom,4.013,grey);
  sheet(W,lobby,deck,7.044,3.65,.413,glass);
  sheet(W,lobby,4.15,7.12,.141,.474,umber);
  for(const x of [-2.38,-1.16,1.16,2.38])sheet(W,lobby+x,deck,.116,3.76,.45,smoke);
}
