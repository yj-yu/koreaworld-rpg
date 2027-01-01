// Each apron sits within one small patch of measured ground.
// Local +Z follows the fall line on the path and faces the street in the lane.
import { rock } from './north-well-paint.js';
const {sin,cos,abs,PI,max}=Math;
const dirt=[6,390,244,116];

export function sandAndGravel(c,rand){
  c.save();c.translate(6,390);
  c.fillStyle='#948265';c.fillRect(-4,-4,252,124);
  for(let j=0;j<5600;j++){
    const x=rand()*250-3,y=rand()*123-3;
    c.fillStyle=j%3?'#caaf7f78':'#493c2c66';
    c.fillRect(x,y,.55+rand()*3,.55+rand()*1.7);
    if(j%26===0){
      c.fillStyle='#3a2c205c';c.fillRect(x-1,y,6,4);
      c.fillStyle=j%4?'#9b9585':'#c0a589';c.fillRect(x,y-1,4,3);
      c.fillStyle='#fff3d386';c.fillRect(x+1,y-.5,2,1);
    }
  }
  for(let j=0;j<13;j++){
    c.fillStyle='#2b21151b';c.fillRect(-1,106-j*4,246,8);
  }
  c.restore();
}

export function soften(g,kind){
  const field=kind==='field',lane=kind==='lane';
  const fall=field?-.05:lane ? .14:-.5284;
  const bank=lane?-.534:0,front=lane ? .291:field?0:.30;
  const scale=field?1.764:lane?1.332:1.157,deep=lane?1.059:1.203;
  const n=field?76:64;
  let seed=430498;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const fn=t=>{
    const a=sin(t),b=cos(t),r=field?1:1/max(abs(a),abs(b));
    const x=scale*a*r+bank,z=(field?scale:deep)*b*r+front;
    // Keep loose earth on the yard side of the lane. Leave a gap for the spout.
    const d=lane ? .10+.14*rand():.30+.38*rand()+.18*sin(7*t)**2;
    const at=(k,h)=>{
      const u=x+a*d*k,v=z+b*d*k;
      return [u,fall*v+h,v];
    };
    return {a,b,at,p:[at(-.14,.056),at(.44,.034),at(1,-.025)]};
  };
  const row=Array.from({length:n},(_,j)=>fn(2*PI*j/n));
  const green=[0x676437,0x817737,0xb2a64b,0x768137,0xb3aa5b,0x485527];
  const stone=[0xc2c0b5,0xc8a57a,0xd6d0b3,0xe3d1af];
  for(let j=0;j<n;j++){
    const {p,at,a,b}=row[j],q=row[(j+1)%n].p;
    for(let i=0;i<2;i++){
      // Split at the bends to preserve independent normals on the outer seam.
      const col=i?0xfff3d7:0xecdcb9;
      const art=[dirt[0]+(j%4)*60,dirt[1]+(1-i)*56,59,56];
      g.face(p[i],p[i+1],q[i+1],null,col,art);
      g.face(q[i+1],q[i],p[i],null,col,art);
    }
    if(field&&b>0&&abs(a)<.14)continue;
    for(let i=0;i<(lane?1:2);i++){
      const [u,y,v]=at(.06+.79*rand(),.038),w=.02+.061*rand();
      const point=k=>{
        const x=w*sin(k*1.256637),z=w*.79*cos(k*1.256637);
        return [u+x,y+fall*z-.075,v+z];
      };
      const head=[u+.017,y+w*.62,v-.016],tone=stone[(4*rand())|0];
      for(let k=0;k<5;k++)g.face(point(k),point(k+1),head,null,tone,rock,.75);
    }
    const sparse=lane ? .27:b>.61 ? .28:.92;
    if(rand()>sparse)continue;
    const h=lane ? .14:.22+rand()*.26;
    const [u,y,v]=at(.44+rand()*.39,0);
    for(let i=0;i<12;i++){
      const r=rand()*PI*2,dx=sin(r),dz=cos(r);
      const w=.008+.015*rand(),l=h*(.35+.6*rand()),bend=.19+rand()*.61;
      const x=u+.083*dx,z=v+.083*dz,t=y+fall*(z-v);
      const p=[x+w*dz,t-.055,z-w*dx],q=[x-w*dz,t-.055,z+w*dx];
      const top=[x+dx*l*bend,t+l,z+dz*l*bend];
      const tint=green[Math.floor(6*rand())];
      g.face(p,q,top,null,tint);
      g.face(q,p,top,null,tint);
    }
  }
}
