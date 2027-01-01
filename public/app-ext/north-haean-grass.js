import { turf, sand, worn, wood, stone } from './north-haean-sheet.js';

// Measured along the two plots. Only the far end of the east kerb
// crosses a second terrain slope.
export function level(kind,x,z){
  return kind==='notes'?-.00994*x-.00116*z-.01*Math.max(0,x-3.35+.116*z):.00994*z-.00116*x;
}

export function tread(kind,x,z){
  if(kind==='notes'&&Math.abs(x)<=5.71&&Math.abs(z)<=1.485){
    const lip=Math.abs(x)>=5.57||Math.abs(z)>=1.345;
    return level(kind,x,z)+(lip ? .112 : .047);
  }
}

function block(g,kind,x,z,w,d,high,col,art){
  const corners=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]];
  const ring=h=>corners.map(([a,b])=>[a,level(kind,a,b)+h,b]);
  const top=ring(high),base=ring(-.072);
  g.face(...top,col,art);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    g.face(base[i],base[j],top[j],top[i],col,worn,.49);
  }
}

function meadow(g){
  for(let i=0;i<10;i++){
    const x=(i-4.5)*1.114;
    for(let j=0;j<5;j++)for(let k=0;k<10;k++){
      const u=x+(j-2)*.2228,v=(k-4.5)*.2692;
      const p=(a,b)=>[a,level('notes',a,b)+.047,b];
      const l=u-.1114,r=u+.1114,f=v+.1346,b=v-.1346;
      const card=[326+j*36,60+k*9,36,9];
      g.face(p(l,f),p(r,f),p(r,b),p(l,b),0xd6e1c0,card);
    }
    for(const s of [-1,1])block(g,'notes',x,1.415*s,1.108,.14,.112,0xefe8d8,stone);
  }
  for(const x of [-5.64,5.64])for(let j=-1;j<=1;j++){
    block(g,'notes',x,.99*j,.14,.985,.112,j?0xe6decc:0xf0eadd,stone);
  }
  let seed=461;
  const random=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
  for(let i=0;i<243;i++){
    const x=random()*10.96-5.48,z=2.55*random()-1.275;
    const y=level('notes',x,z)+.045;
    const a=random()*Math.PI,u=.028*Math.sin(a),v=.028*Math.cos(a);
    const h=.025+.059*random(),col=i%5?0x829445:0xbdb95f;
    for(const d of [-1,1]){
      g.face([x-u*d,y,z-v*d],[x+u*d,y,z+v*d],[x+v*.9,y+h,z-u*.9],null,col,null,.54);
    }
  }
}

function dust(g){
  // Fan the footprints out into the approach. The patch is a single
  // strip of compacted soil with a slightly ragged boundary.
  const height=(x,z)=>level('swings',x,z)+.014;
  const point=(i,j)=>{
    const a=-1.99+3.96*i/18;
    const b=-1.64+3.42*j/19;
    const seed=Math.sin(i*22.42+j*37.33);
    const x=a*(1-.044*b*b)+.031*seed;
    const z=b*(1-.033*a*a)+.085*Math.sin(a*4.65)+seed*.034;
    return [x,height(x,z),z];
  };
  for(let i=0;i<18;i++)for(let j=0;j<19;j++){
    const p=point(i,j),q=point(i+1,j);
    const a=[326+i*7.33,162+j*4.62,7.33,4.62];
    g.face(point(i,j+1),point(i+1,j+1),q,p,0xeeeade,a);
  }
  for(let j=0;j<115;j++){
    const t=j*2.39,d=j%7;
    const r=.56+.047*d;
    const x=(j%2?-.835:.835)+Math.cos(t)*r;
    const z=.19+2*Math.sin(t)*r;
    const h=height(x,z)+.003;
    const w=.009+d*.003;
    g.face([x-w,h,z+.013],[x+w,h,z+.01],[x,h+.007,z-.017],null,
      j%2?0x897455:0xcbb58c);
  }
}

export function clearing(g,kind){
  if(kind==='notes')meadow(g);
  else dust(g);
}

function slat(g,j){
  const h=.429,z=j*.101,left=-1.0285,right=1.0285;
  const a=[left,h-.0275,z+.045],b=[right,h-.0275,z+.045];
  const c=[right,h+.0275,z+.045],d=[left,h+.0275,z+.045];
  const e=[left,h-.0275,z-.045],f=[right,h-.0275,z-.045];
  const k=[right,h+.0275,z-.045],l=[left,h+.0275,z-.045];
  const tint=j%2?0xf2dfc1:0xfaf1df;
  g.face(a,b,c,d,tint,wood,.82);
  g.face(d,c,k,l,tint,wood);
  g.face(f,e,l,k,tint,wood,.82);
  g.face(a,e,f,b,0x88643f);
  g.face(e,a,d,l,0x9b693e);
  g.face(b,f,k,c,0xb47f51);
  for(const u of [-.706,.706])g.barrel(u,z,[[.456,.009,0x635d4e],[.46,.009]],6);
}

function apron(g,kind,x,z){
  const oak=kind==='swings';
  const h=(u,v)=>[x+u,level(kind,x+u,z+v)+.014,z+v];
  const ends=[-1.21,-.98,-.64,.01,.61,.977,1.215];
  for(let i=0;i+1<ends.length;i++){
    const a=ends[i]+.003,b=ends[i+1]-.003;
    for(const v of [-.15,.354]){
      const light=v>0?0xebdfc4:0xb8af98;
      g.face(h(a,v+.248),h(b,v+.248),h(b,v-.248),h(a,v-.248),
        i===1||i===4?0xb4a792:light,oak?sand:worn);
    }
  }
  for(let j=0;j<67;j++){
    const t=2.39*j;
    const u=Math.sin(t)*(1.25+.034*(j%5)),v=Math.cos(t)*.598;
    const [a,y,b]=h(u,v);
    const size=.019+.007*(j%3);
    for(const s of [-1,1])g.face([a-s*.017,y-.024,b+s*.011],[a+s*.017,y-.024,b-s*.011],
      [a+Math.sin(j)*.029,y+size,b+.012],null,j%3?0x85894c:0xa9a05d,null,.56);
  }
}

export function bench(g,kind,put,stop){
  const oak=kind==='swings',x=oak?4.785:7.362,z=oak?-.21:.36,h=level(kind,x,z);
  put(0,0,0);apron(g,kind,x,z);
  put(x,h,z);
  for(const j of [-.706,.706]){
    g.box(j,.012,0,.324,.14,.647,0x9f917b,worn);
    g.box(j,.225,0,.19,.326,.429,0xbdb299,worn,.68);
    g.box(j,.365,0,.257,.067,.542,oak?0x456352:0xcabfa6,stone);
  }
  if(oak){
    for(const u of [-.805,.805])g.box(u,.615,-.217,.062,.661,.06,0x375543);
    for(let i=-2;i<=2;i++)slat(g,i);
    for(let i=0;i<3;i++)g.box(0,.65+i*.119,-.166,2.057,.1,.046,0xffffff,wood);
    for(const u of [-.805,.805])for(let i=0;i<3;i++)g.box(u,.65+i*.119,-.141,.017,.017,.01,0xa39880);
  }else{
    g.box(0,.419,0,2.116,.086,.516,0xefe5ce,worn);
    g.box(0,.466,0,2.072,.013,.496,0xf3ecdc,stone);
  }
  stop(x,z,1.031,oak ? .944 : .492,.26);
}
