// The inferred apartment inside w1112243829 is a covered market.
// The blue roofs, masonry perimeter and stalls belong to the same
// tile as that volume. The display adds wares only at walking range.
import homes from './north-homes.js';

export default Object.assign(draw,homes);
const {abs,cos,sin,PI,hypot,min,max,fround}=Math;
const X=198152,Z=-517259,Y=465.5,a=35.10167*PI/180,c=cos(a),s=sin(a);
const lot=[[-24.27,-4.45],[41.18,3.45],[39.22,19.99],[-26.22,12.09]];
const aisles=[[-30.21,-15.06],[-12.31,-3.01],[2.97,12.25],[15.04,29.16]];
const sides=[-1,1],plain=5000;
const rgb=n=>[n>>16,n>>8&255,n&255].map(v=>(v/255)**2.2);
const sheets=[0x507da7,0x416e9e,0x4875a1,0x5182ac].map(rgb);
const ridge=rgb(0x90b6cd),steel=rgb(0x6b858a),edge=rgb(0x35596c),light=rgb(0xb6c9ce);
const wash=rgb(0xe0ddcb),basecoat=rgb(0x809593),stone=rgb(0x8a8a7e);
const paint=[0x70a49c,0xa89b81,0x94aeab,0x859a9f,0x968475].map(rgb);

function draw(...args){
  const [b,W,D,coll,base,,,box,quad]=args;
  const {pts,h,k,hEst}=b;
  if(k!==0||h!==15.5||!hEst||pts.length!==8)return homes(...args);
  for(const [i,[u,v]] of lot.entries()){
    if(abs(pts[2*i]-X-u*c+v*s)>.14||abs(pts[2*i+1]-Z-u*s-v*c)>.14)return homes(...args);
  }
  const at=(u,t,v)=>[fround(X+u*c-v*s),fround(Y+t),fround(Z+u*s+v*c)];
  const solid=(B,x,y,z,w,h,d,col)=>box(B,...at(x,y,z),w,h,d,col,c,s,plain,y>0);
  function panel(B,p,i,j,k,col){
    const d=hypot(i,j,k);
    quad(B,p.map(q=>at(...q)),(c*i-s*k)/d,j/d,(s*i+c*k)/d,col,plain);
  }
  function block(x,z,w,d,top,bottom){
    if(!D)return;
    const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2;
    const pts=new Float32Array(8),xx=[],zz=[];
    for(const [i,[u,v]] of [[l,b],[l,f],[r,f],[r,b]].entries()){
      const [p,,q]=at(u,0,v);
      pts[2*i]=p;pts[2*i+1]=q;xx.push(p);zz.push(q);
    }
    const hit={pts,x0:min(...xx),x1:max(...xx),z0:min(...zz),z1:max(...zz),
      k:1,top:Y+top,gw:false,win:0,proceduralFacade:0};
    if(bottom!=null)Object.assign(hit,{bx:hit.x0,bz:hit.z0,rt:Y+bottom});
    coll.push(hit);
  }
  const g={W,D,solid,panel,block};
  boundary(g,min(base-Y,-.39));
  for(let i=0;i<7;i++){
    const z=-28.5+i*8.4;
    canopy(g,z,i);
    for(const [j,[l,r]] of aisles.entries())counter(g,l,r,z,paint[(i+3*j)%5]);
  }
  return true;
}

// Leave gaps on the long sides for the cart lane, and separate
// entrances towards the street and the embankment.
function boundary({solid,block,W,D},low){
  function wall(x,z,w,d,h){
    solid(W,x,low,z,w,h-low,d,wash);
    solid(W,x,h-.08,z,w+.15,.127,d+.15,steel);
    if(D)solid(D,x,low,z,w+.068,.654-low,d+.068,basecoat);
    block(x,z,w,d,h+.047);
  }
  for(const n of sides){
    const x=n<0?-33.24:32.68;
    for(const [l,r] of [[-35.2,-10.89],[-4.85,27.7]])
      wall(x,(l+r)*.5,.289,r-l,2.319);
    const end=n<0?33.37:32.81;
    for(const [v,w] of [[-35.31,2.86],[27.81,3.67]])wall(n*(w+end)/2,v,end-w,.283,2.519);
    for(const [v,x0] of [[-35.31,2.899],[27.81,3.684]]){
      const height=v<0?2.87:4.31;
      solid(W,n*x0,low,v,.585,height-low,.723,wash);
      block(n*x0,v,.585,.723,height);
      if(!D)continue;
      solid(D,n*x0,.02,v,.701,.492,.827,stone);
      solid(D,n*x0,height-.164,v,.773,.237,.889,edge);
      solid(D,n*x0,height+.073,v,.845,.081,.968,light);
    }
  }
  solid(W,0,3.741,27.81,9.211,.595,1.29,edge);
  solid(W,0,4.336,27.81,9.407,.125,1.514,light);
  block(0,27.81,9.407,1.514,4.461,3.741);
  if(!D)return;
  for(const n of sides){
    const x=n*6.443;
    solid(D,x,.062,28.086,4.802,.182,.146,edge);
    solid(D,x,2.069,28.086,4.802,.09,.146,edge);
    for(let j=0;j<17;j++)solid(D,x+(j-8)*.286,.23,28.091,.061,1.848,.074,steel);
  }
}

// Each pair of opposing metal slopes drains into a valley. Thin
// translucent strips across the run sit above the two narrow aisles.
// The undersides are darker and remain visible from inside.
function canopy({solid,panel,block,W,D},z,i){
  const a=-33.8,b=33.27,peak=4.736,eave=3.724;
  const edges=[a,-26.7,-19.45,-14.33,-13.11,-6.4,3.91,13.01,14.28,20.77,27.24,b];
  for(const n of sides){
    const far=z+n*4.14;
    function sheet(B,x0,x1,y0,y1,z0,z1,top,bottom){
      const q=[[x0,y0,z0],[x0,y1,z1],[x1,y1,z1],[x1,y0,z0]];
      if(n<0)q.reverse();
      panel(B,q,0,abs(z1-z0),n*(y0-y1),top);
      if(D)panel(D,q.reverse().map(([x,y,z])=>[x,y-.084,z]),0,-abs(z1-z0),n*(y1-y0),bottom);
    }
    for(let j=1;j<edges.length;j++){
      const glass=j===4||j===8;
      sheet(W,edges[j-1],edges[j],peak,eave,z,far,
        glass?light:sheets[(i+Math.trunc(j*.53)+(n>0?1:0))%4],glass?wash:basecoat);
    }
    if(!D)continue;
    // Exposed seams, spar ties and the white end caps cast shadows
    // on the plaster walls. Use flat strips rather than extra tubes.
    for(let j=0;j<29;j++){
      const x=a+.42+2.37*j;
      if(abs(abs(x)-13.7)<.78)continue;
      const q=[[x,peak+.035,z],[x,eave+.035,far],[x+.074,eave+.035,far],[x+.074,peak+.035,z]];
      if(n<0)q.reverse();
      panel(D,q,0,4.14,n*(peak-eave),ridge);
    }
    for(const x of [a,b,-30.07,-15.2,-12.17,-3.15,3.11,12.11,15.18,29.02]){
      const q=[[x,peak-.084,z],[x,peak-.231,z],[x,eave-.231,far],[x,eave-.084,far]];
      panel(D,q,1,0,0,steel);
      panel(D,q.reverse(),-1,0,0,edge);
    }
  }
  solid(W,-.265,eave-.193,z,67.07,.168,.223,edge);
  solid(W,-.265,eave-.17,z-4.19,67.07,.219,.158,steel);
  if(i===6)solid(W,-.265,eave-.17,z+4.19,67.07,.219,.158,steel);
  solid(W,-.265,peak-.072,z,67.07,.144,.381,ridge);
  block(-.265,z,67.07,8.399,peak+.072,eave-.24);
}

function counter({solid,panel,W,D,block},l,r,z,col){
  const x=(l+r)/2,w=r-l;
  solid(W,x,-.131,z,w,1.008,1.94,col);
  block(x,z,w+.094,2.038,.92);
  for(const u of [l+.14,r-.14]){
    solid(W,u,.877,z,.153,3.772,.177,steel);
    block(u,z,.153,.177,4.649);
  }
  if(!D)return;
  solid(D,x,.866,z,w+.094,.067,2.038,wash);
  for(const n of sides){
    const v=z+n*.992;
    const a=x-n*(w+.034)*.5,b=x+n*(w+.034)*.5;
    panel(D,[[a,.175,v],[b,.175,v],[b,.261,v],[a,.261,v]],0,0,n,stone);
  }
  solid(D,x,2.37,z,w,.094,.111,steel);
  for(let i=1;i<w/2.7;i++){
    const u=l+2.7*i;
    for(const n of sides){
      const v=z+n*.997,a=u-n*.038,b=u+n*.038;
      panel(D,[[a,.268,v],[b,.268,v],[b,.878,v],[a,.878,v]],0,0,n,basecoat);
    }
  }
}
