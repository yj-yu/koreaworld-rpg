// Landmark w1066389749. The widths, hand positions, spacing and elevations of
// the segments follow the mapped building parts. Facets and reliefs are estimates.
import { TEX, TAU, PI, cos, sin, tint } from './model-kit.mjs';
const stone=0xc6bcae, light=0xe2d9c7, gray=0xa19889, dark=0x635f57, red=0x974737;
const sides=[-1,1];
function band(m) {
  const n=72,point=(k,r,y)=>[r*sin(TAU*k/n),y,r*cos(TAU*k/n)];
  const inner=21,outer=25,base=3.7,top=9.2;
  for(let k=0;k<n;k++){
    const a=(r,y)=>point(k,r,y),b=(r,y)=>point(k+1,r,y);
    const c=tint(light,1-.051*Math.abs(sin(k*5.73)));
    // Three courses of 72 slabs. The central band carries raised gold letters.
    for(const [y,t,col] of [[base,4.28,stone],[4.28,8.61,c],[8.61,top,light]]){
      m.wall(a(outer,y),b(outer,y),a(outer,t),b(outer,t),col,TEX.stone,1,(t-y)/1.44);
      m.wall(b(inner,y),a(inner,y),b(inner,t),a(inner,t),stone,TEX.stone,1,(t-y)/1.44);
    }
    m.face(b(outer,top),b(inner,top),a(inner,top),a(outer,top),gray);
    m.face(b(outer,base),a(outer,base),a(inner,base),b(inner,base),dark);
    m.block([a(outer,0),b(outer,0),b(inner,0),a(inner,0)].map(p=>[p[0],p[2]]),top,base);
    if(m.near){
      for(const y of [base+.501,8.582])m.beam(a(25.02,y),b(25.02,y),.061,gray);
      // Dark sculptural panels inside the belt. Low-relief figures use
      // their actual stone colour. Keep the entire interior walkable.
      const u=(k+.5)*TAU/n;
      m.frame(20.934*sin(u),20.934*cos(u),PI-u,()=>{
        m.box(0,0,1.82,.134,4.15,8.81,0x857e71,TEX.stone,1.86,4.9);
        if(k%24<2)return;
        const f=sin(k*6.817),y=6.97+.41*f;
        m.ring(.106*f,.136,.655,.09,4.28,.732,.164,y,0x716c60,6,null);
        m.ring(.081*f,.144,.362,.167,y,.465,.267,y+.79,0x9d9582,7);
        m.ring(.081*f,.125,.493,.279,y+.548,.315,.193,y+.979,0x6e685a,7);
        m.beam([.12*f,y+.5,.38],[.075*f,y+.282,.51],.101,0xb6aa95);
        for(const s of sides){
          const arm=[s*.744,y-.718,.387],raised=(k%3===0||k%7===1)&&s===1;
          m.beam([s*.482,y-.211,.163],arm,.293,0xaaa38f);
          m.beam(arm,[s*(raised?.872:.133),y+(raised?.82:-.93),.367],.261,0xa09985);
        }
      });
    }
  }
  if(!m.near)return;
  // Lift each glyph clear of the cylindrical surface with a beveled frame.
  const count=27,step=.0835;
  for(let i=0;i<count;i++){
    const a=(i-(count-1)/2)*step;
    m.frame(25.072*sin(a),25.072*cos(a),-a,()=>{
      const u=i%16,v=Math.floor(i/16);
      const l=(u*16+.63)/256,r=(u*16+15.37)/256;
      const t=1-(189+v*35)/256,b=1-(213+v*35)/256;
      m.face([-.931,5.072,.074],[.931,5.072,.074],[.931,7.838,.074],[-.931,7.838,.074],
        0xffffff,TEX.screen,[[l,b],[r,b],[r,t],[l,t]]);
    });
  }
}
function base(m) {
  m.ring(0,0,35,35,-2.4,35,35,.074,light,72,0xcec6b7);
  m.ring(0,0,25.54,25.54,.08,25.54,25.54,1.504,stone,72,0xbbafa1);
  for(let i=0;i<18;i++){
    m.frame(0,0,i*PI/18,()=>m.tread(0,0,4.62,50.921,1.504));
  }
  // Three independent radial approaches. Corner overlaps stay within
  // the outermost corner of the next riser, so diagonal approaches work.
  for(const a of [0,TAU/3,2*TAU/3]){
    for(let i=-8;i<=8;i++){
      const r=a+i*PI/42;
      m.frame(0,0,r,()=>{
        for(let j=0;j<9;j++){
          const y=.074+(j+1)*.159,z=31.09-j*.661,w=z*.0753;
          const b=z+.337,c=z-.337;
          const p=[[-b*.03765,y,b],[b*.03765,y,b],[c*.03765,y,c],[-c*.03765,y,c]];
          m.face(...p,j%2?0xd4cdbf:0xcfc9ba);
          m.face([p[0][0],.079,b],[p[1][0],.079,b],p[1],p[0],light);
          m.tread(0,z,w+.023,.683,y);
          if(Math.abs(i)===8) {
            const u=i>0?1:0,v=i>0?2:3;
            m.face([p[u][0],.074,b],[p[v][0],.074,c],p[v],p[u],stone);
          }
        }
      });
    }
  }
}
// Sweep a skew prism between any two rings with equal vertex counts.
function volume(m,lower,upper,color,texture=TEX.stone,bay=2) {
  const n=lower.length;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=lower[i],b=lower[j],c=upper[j],d=upper[i];
    const cols=Math.hypot(b[0]-a[0],b[2]-a[2])/bay;
    m.wall(a,b,d,c,color,texture,cols,(d[1]-a[1])/1.15);
  }
  for(let i=2;i<n;i++){
    m.tri(upper[0],upper[i-1],upper[i],tint(color,1.04));
    m.tri(lower[0],lower[i],lower[i-1],tint(color,.74));
  }
}
const rim=(ring,y)=>ring.map(([x,z])=>[x,y,z]);
function hand(m,kind) {
  const shift=kind===0?1:-1;
  // Each of the three short granite piers meets the belt, and an inclined
  // forearm narrows from the outer foundation towards the hand at 15 m.
  const a=[[-5.87,10.78],[-4.82,13.61],[4.68,13.59],[5.83,10.91],[4.34,-2.13],[-4.29,-2.13]];
  const b=[[-3.53,4.33],[-3.41,8.411],[3.211,8.37],[3.59,4.48],[3.689,-2.2],[-3.51,-2.2]];
  volume(m,rim(a,1.452),rim(b,9.034),stone);
  m.block(a,9.034);
  const corners=[[-3.091,6.68],[-2.696,9.1],[2.748,9.021],[3.24,6.628],[2.406,2.575],[-2.433,2.557]];
  const tip=[[-3.187,1.76],[-2.112,4.51],[2.52,4.466],[3.512,1.731],[2.086,-.406],[-2.146,-.278]];
  volume(m,rim(corners,8.994),rim(tip,19.04),light);
  for(let k=0;k<4;k++){
    const y=14.93+k*2.013,r=1+.074*sin(k*1.4);
    const section=[[-2.879,1.29],[-2.86,-1.249],[-1.69,-2.71],[1.437,-2.854],[2.543,-1.925],[2.58,1.074]];
    const row=(v,s)=>section.map(([x,z])=>[x*r*s*shift,v,z*s-.094]);
    volume(m,row(y,.94),row(y+.282,1.031),gray);
    volume(m,row(y+.281,1.031),row(y+1.75,1.024),light);
    volume(m,row(y+1.75,1.024),row(y+2.022,.938),stone);
  }
  const palm=[[-3.499,-.51],[-2.76,3.654],[2.694,3.69],[3.578,.215]];
  volume(m,rim(palm,14.592),rim(palm.map(([x,z])=>[x*.903,z-.654]),22.67),stone);
  m.beam([3.11*shift,17.622,1.841],[2.706*shift,21.92,-.973],1.69,light,6);
  m.beam([2.71*shift,21.919,-1.061],[1.174*shift,22.114,-2.423],1.543,stone,6);
  // Six-sided tool handles, faceted heads and masonry course joints.
  m.ring(0,0,2.006,2.006,1.5,2.027,2.027,45.12,0xc9bfae,6,light,PI/6,TEX.stone,39);
  if(kind===0) {
    const head=[[-1.945,4.18],[1.947,4.18],[2.156,1.194],[1.806,-3.316],[1.467,-5.317],[-1.562,-5.314],[-1.984,-3.166],[-2.138,1.02]];
    const top=rim(head,49.865).map(([x,y,z])=>[x,y+(z<0?z*.618:.19),z]);
    volume(m,rim(head,45.058),top,light);
    m.ring(0,0,1.894,1.894,50.036,1.726,1.726,50.422,stone,6);
  } else if(kind===1) {
    m.ring(0,0,2.069,2.069,44.93,2.114,2.114,46.213,stone,6,light,PI/6,TEX.stone);
    m.ring(0,0,2.114,2.114,46.203,1.619,1.619,48.115,stone,6,null,PI/6,TEX.stone);
    m.ring(0,0,1.619,1.619,48.09,0,0,50.65,light,6,null,PI/6,TEX.stone);
  } else {
    const head=[[-1.204,3.068],[1.473,3.059],[1.846,2.255],[1.734,-4.389],[.79,-6.638],[-.98,-6.631],[-1.81,-4.303],[-1.942,2.185]];
    const blade=rim(head,47.313).map(([x,y,z])=>[x,y+(z>0?-.73:z*.11),z]);
    volume(m,blade,rim(head,50.443),light);
    const end=[[1.435,3.03],[-1.197,3.05],[-1.628,1.565],[1.689,1.877]];
    volume(m,rim(end.map(([x,z])=>[x*.771,z+.597]),44.48),rim(end,47.605),stone);
  }
}
// The red apartment wings frame the approach. The tagged physical heights
// take precedence where inferred floor-to-floor heights disagree with them.
function apartments(m,side) {
  const z=side<0?-188.24:-190.893;
  const parts=side<0?[[-127.39,-87.09,40,18],[-87.07,-66.584,26,11],[-66.56,-47.157,21,8]]:
    [[95.46,133.1,40,18],[74.181,95.456,26,11],[53.47,74.168,21,8]];
  for(const [lo,hi,h,rows] of parts){
    const u=(lo+hi)/2,w=hi-lo;
    m.box(u,z,w,16.117,-4,h+1.43,red,TEX.office,2.335,h/rows,0x735954);
    m.rect(u,z,w,16.3,h+1.45);
    for(let i=1,n=m.near?rows:Math.ceil(rows/2);i<=n;i++){
      const y=1.428+h*i/n;
      m.box(u,z+8.181,w,.74,y-.426,y,0xb35a48);
      if(m.near)m.box(u,z-8.191,w,.637,y-.356,y+.013,red);
    }
    m.box(u,z,w+.23,16.78,h+1.418,h+1.869,0xad5c4c,0,4,4,0x665e59);
    if(h!==40)continue;
    for(let k=-1;k<=1;k++)m.box(u+w*k*.329,z-2,4.1,5.11,41.79,43.478,0x9f5649);
    for(const s of sides){
      const x=u+s*8.171;
      for(const t of sides) {
        m.box(x+t*2.16,z+5.751,.142,.182,41.801,49.248,0x4f4e45);
        m.beam([x+t*2.16,42.1,z+1.514],[x+t*2.16,48.924,z+5.741],.136,0x514c47);
      }
      // Open sign frames with red channel letters on the two outer roofs.
      const word=side<0?(s<0?'백':'전'):(s<0?'백':'승');
      const bar=(a,b,c,d)=>m.beam([x+a,45.99+b,z+6.042],[x+c,45.99+d,z+6.042],.514,0xa02a26);
      const circle=(x,y,r)=>{
        const p=i=>[x+r*cos(i*TAU/12),y+r*sin(i*TAU/12)];
        for(let i=0;i<12;i++)bar(...p(i),...p(i+1));
      };
      if(word==='백') {
        for(const v of [-2.88,-.739,.725,2.47])bar(v,.367,v,3.01);
        for(const y of [.46,1.771])bar(-2.88,y,-.739,y);
        bar(.76,1.61,2.424,1.61);bar(-2.44,-.738,2.33,-.738);bar(2.33,-.738,2.33,-3.026);
      } else if(word==='전') {
        bar(-2.983,2.671,.583,2.671);bar(-1.267,2.624,-2.94,.206);bar(-1.43,2.288,.494,.256);
        bar(.306,1.489,2.127,1.489);bar(2.157,3.154,2.157,-1.112);
        bar(-1.836,-.471,-1.836,-2.645);bar(-1.905,-2.705,2.891,-2.705);
      } else {
        bar(0,3.201,-2.471,1.283);bar(-.267,2.876,2.622,1.266);
        bar(-3.234,.41,3.166,.41);circle(0,-1.692,1.252);
      }
    }
  }
}
export function founding(m) {
  base(m);
  band(m);
  for(const [k,x,z] of [[0,-8.992,5.396],[1,-.424,-10.162],[2,9.454,5.292]])
    m.frame(x,z,-Math.atan2(x,z),()=>hand(m,k));
  for(const s of sides)apartments(m,s);
}
