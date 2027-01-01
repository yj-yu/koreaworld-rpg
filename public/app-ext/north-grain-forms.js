// Local coordinates in metres, negative Z faces the passing lane.
import { bag, reed, straw, string } from './north-grain-paint.js';
const {PI,sin,cos,hypot}=Math,white=0xffffff;

export function table(g,x,y,z,w,d,color,art,tilt=0){
  const a=x-w/2,b=x+w/2,f=z+d/2,r=z-d/2;
  g.face([a,y-tilt,f],[b,y+tilt,f],[b,y+tilt,r],[a,y-tilt,r],color,art);
}

// Taper each pole on its own axis. Keep a continuous strip of grain
// across its faces, including the long handle of the bamboo rake.
export function rod(g,p,q,r,end,col,art,n=5,cap=false){
  let x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2];
  const d=hypot(x,y,z);
  x/=d;y/=d;z/=d;
  const h=hypot(x,z);
  const a=h?z/h:1,b=h?-x/h:0;
  const ring=(o,l,i)=>{
    const u=l*cos(2*PI*i/n),v=l*sin(2*PI*i/n);
    return [o[0]+a*u+y*b*v,o[1]+(z*a-x*b)*v,o[2]+b*u-y*a*v];
  };
  for(let i=0;i<n;i++){
    const f=ring(p,r,i),s=ring(p,r,i+1),t=ring(q,end,i+1),l=ring(q,end,i);
    const uv=art&&[art[0]+i*art[2]/n,art[1],art[2]/n,art[3]];
    if(end){
      g.face(f,s,t,l,col,uv,.76);
      if(cap)g.face(q,l,t,null,col,uv);
    }else g.face(f,s,q,null,col,uv,.77);
  }
}

export function basket(g){
  // The inside is a second, darker strip, ending at the woven floor.
  for(const [a,b,x,z,col] of [
    [-.007,.258,.165,.24,white],[.258,.273,.24,.23,0x916536],
    [.273,.257,.23,.215,0xc29155],[.257,.041,.215,.155,0x987344]
  ])rod(g,[0,a,0],[0,b,0],x,z,col,reed,10);
  rod(g,[0,.035,0],[0,.043,0],.158,.156,0x88633f,reed,10,true);
  for(const sign of [-1,1]){
    let p=[-.092,.24,.2*sign];
    for(let i=1;i<=5;i++){
      const t=i*PI/5,q=[-.092*cos(t),.24+.15*sin(t),sign*(.2+.019*sin(t))];
      rod(g,p,q,.012,.012,0xa67539,null,4);
      p=q;
    }
  }
}

// The sewn ends are narrower than the bulging centre. Press flat
// the underside and let the two short ends tip back up.
export function sack(g,tone=white){
  const rings=[[-.456,.46,.1],[-.33,.94,.84],[-.025,1,.99],[.337,.93,.84],[.444,.58,.21]];
  const make=(j,k)=>{
    const [x,w,h]=rings[j],a=k*PI*.25;
    const y=sin(a)*(.128+.01*cos(3*a))*h;
    return [x,.114+Math.max(-.109,y)+(j===0?.031:j===4?.021:0),cos(a)*.235*w];
  };
  for(let i=0;i<8;i++){
    for(let j=0;j<4;j++){
      const [x,y,w,h]=bag;
      const art=[x+j*w/4,y+i*h/8,w/4,h/8];
      g.face(make(j,i),make(j+1,i),make(j+1,i+1),make(j,i+1),tone,art,i<4?.95:.64);
    }
    for(const end of [0,4]){
      const c=make(end,0);c[2]=0;
      g.face(c,make(end,end?i+1:i),make(end,end?i:i+1),null,0xb6a587);
    }
  }
  for(const x of [-.456,.444])g.box(x,.134,0,.024,.032,.271,0xcdb892);
}

export function sheaf(g,scale=1){
  function shaft(a,b,r,t,col,art,n=8){
    rod(g,[0,a*scale,0],[.008,b*scale,.015],r*scale,t*scale,col,art,n);
  }
  shaft(-.016,.436,.252,.093,0xdebf83,straw);
  shaft(.431,.874,.095,.154,white,straw);
  shaft(.412,.473,.107,.1,white,string);
  rod(g,[.008,.874*scale,.015],[.018,.954*scale,.003],.154*scale,0,0xffdb7a,straw,8);
  for(let i=0;i<10;i++){
    const a=i*2.399963,u=cos(a)*scale,v=sin(a)*scale;
    const y=(.78+.113*(i%3))*scale;
    const p=[u*.074,.48*scale,v*.074],q=[u*.192,y,v*.192];
    rod(g,p,q,.014,.036,i%3?0xe5bb62:0xba883c,null,3);
    rod(g,q,[.26*u,y-.08*scale,.26*v],.036,0,0xd9a14a,null,3);
  }
}
