// Ground, flags and pines before a finely detailed public building.
import { hash } from './namsan-hotels.mjs';

const {floor,round,min,max,cos,sin,PI}=Math;

// k: civicKit, G(x,z): height of the ground above the foot of the model.
export function civicYard(k,G) {
  const {uv,face,drum,beam,detail}=k;
  // Paving that follows the ground, on a grid of a third of the 10 m elevation grid. ring in model metres.
  function paving(ring,name,lift=.05) {
    const inside=(a,b)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [c,d]=ring[i],[e,f]=ring[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
    const step=10/3, r3=v=>round(v*1e3)/1e3, at=(x,z)=>[x,G(x,z)+lift,z], xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]), c=uv(name,0,.55,.55,0);
    for(let i=floor(min(...xs)/10)*3;i*step<max(...xs);i++)for(let j=floor(min(...zs)/10)*3;j*step<max(...zs);j++) {
      const x=r3(i*step),z=r3(j*step),X=r3((i+1)*step),Z=r3((j+1)*step);
      if(![[x,z],[X,z],[x,Z],[X,Z]].every(p=>inside(...p)))continue;
      const p=at(x,z),q=at(X,z),r=at(x,Z),s=at(X,Z);
      face([p,r,q],[c[1],c[0],c[2]]); face([q,r,s],[c[2],c[0],c[3]]);
    }
  }
  // Grass on a slope: from a to b and from d to e in the frame of the site. at(a,d) gives model metres.
  function lawn(at,[a,b,d,e],step=2.6) {
    const m=round((b-a)/step),n=round((e-d)/step), p=(i,j)=>{const [x,z]=at(a+(b-a)*i/m,d+(e-d)*j/n);return [x,G(x,z)+.1,z];};
    for(let i=0;i<m;i++)for(let j=0;j<n;j++){const u=(i%3)*.2,v=(j%3)*.2,c=uv('leaves',u,u+.2,v+.2,v);face([p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j)],c);}
  }
  function flag([x,z],name,tall=9,pole='trim') {
    const y=G(x,z), Y=y+tall-1.5, f=[[0,0],[.55,.16],[1.1,-.04],[1.6,.12]], c=uv(name);
    drum(x,z,y-.2,y+tall,.06,.04,pole,'',6); drum(x,z,y-.2,y+.4,.25,.2,pole,pole,8);
    for(let q=0;q<3;q++) {
      const [a,b]=[f[q],f[q+1]], v=[[x+a[0],Y,z+a[1]],[x+a[0],Y+1.1,z+a[1]],[x+b[0],Y+1.05,z+b[1]],[x+b[0],Y-.05,z+b[1]]];
      face(v,c); face([...v].reverse(),c);
    }
  }
  // One flat cushion of needles.
  function pad(x,y,z,R,h,seed) {
    const n=9, at=(i,q,v)=>{const f=2*PI*i/n,e=R*q*(.82+.34*hash(i%n+seed*5,3));return [x+e*cos(f),y+h*v*(.85+.3*hash(i%n,seed)),z+e*sin(f)];}, c=uv('leaves',0,.45,.45,0);
    for(let i=0;i<n;i++) {
      const [a,b,d,e]=[at(i,.62,.86),at(i+1,.62,.86),at(i,1,.32),at(i+1,1,.32)], t=[x,y+h*1.05,z], u=[x,y+h*.1,z];
      face([t,b,a],[c[1],c[0],c[3]]); face([a,b,e,d],c); face([u,d,e],uv('leaves',.5,.7,.7,.5).slice(0,3));
    }
  }
  // Old pine that leans, h metres high, on wooden props. Needs the colour 'bark'.
  function pine([x,z],h,n) {
    const y=G(x,z), t=n*2.1, p=[[x,y-.3,z],[x+.5*cos(t),y+h*.3,z+.5*sin(t)],[x+1.1*cos(t+.8),y+h*.62,z+1.1*sin(t+.8)],[x+.7*cos(t+1.6),y+h*.9,z+.7*sin(t+1.6)]];
    for(let i=0;i<3;i++)beam(p[i],p[i+1],.42-.09*i,'bark',7);
    for(let i=0;i<7;i++) {
      const f=t+i*2.4,q=i?1.1+1.3*hash(i,n):.2,Q=y+h*(i?.6+.06*i:.97),cx=p[2][0]+q*cos(f),cz=p[2][2]+q*sin(f);
      if(i)beam([p[2][0],y+h*(.52+.055*i),p[2][2]],[cx,Q+.1,cz],.13,'bark',4);
      pad(cx,Q-.25,cz,(1.05+.5*hash(n,i))*1.15,.95,n*7+i);
    }
    detail(()=>{for(let i=0;i<3;i++){const f=t+i*2.09,a=x+1.5*cos(f),b=z+1.5*sin(f);beam([a,G(a,b),b],[p[1][0],y+h*.32,p[1][2]],.08,'bark',4);}});
  }
  return {paving,lawn,flag,pine};
}
