// All the turned parts share one batch. Profiles run from the inside
// edge over the rim and back down the outside face to the hub.
export const pair=[-1,1];
export const rust=0x865338,soil=0x8a7350,wet=0x625342,edge=0xc7b483;
export const iron=0x353333,alloy=0x656564,nut=0xada694;
const {PI,cos,sin,hypot,abs}=Math;
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=v=>{const d=hypot(...v);return v.map(x=>x/d);};

export function forge(k){
  const {face}=k;
  function strut(a,b,w,h,color,ref){
    const n=unit(b.map((v,i)=>v-a[i]));
    const u=unit(cross(ref||(abs(n[0])<.91?[1,0,0]:[0,1,0]),n));
    const v=cross(n,u);
    // h follows the reference vector. All cross sections are closed.
    const points=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(
      ([s,t])=>p.map((x,i)=>x+.5*(s*w*u[i]+t*h*v[i])));
    const p=points(a),q=points(b);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(p[i],p[j],q[j],q[i],color,null,.86);
    }
    face(p[0],p[3],p[2],p[1],color);face(...q,color);
  }

  function pipe(a,b,r,color,steps=7,end=color){
    const n=unit(b.map((v,i)=>v-a[i]));
    const u=unit(cross(abs(n[0])<.91?[1,0,0]:[0,1,0],n)),v=cross(n,u);
    const pt=(p,j)=>p.map((x,i)=>x+r*(cos(2*PI*j/steps)*u[i]+sin(2*PI*j/steps)*v[i]));
    for(let i=0;i<steps;i++){
      const p=pt(a,i),q=pt(a,i+1),f=pt(b,i),g=pt(b,i+1);
      face(p,q,g,f,color,null,.85);
      if(end!==false){
        face(a,q,p,null,color);
        face(b,f,g,null,end);
      }
    }
  }

  function spindle(x,y,z,side,profile,steps=20){
    for(let i=0;i<steps;i++){
      const p=(j,d=0)=>{
        const [u,r]=profile[j],t=side*2*PI*(i+d)/steps;
        return [x+u*side,y+r*cos(t),z+r*sin(t)];
      };
      for(let j=1;j<profile.length;j++){
        const c=profile[j-1][2];
        if(!profile[j][1])face(p(j),p(j-1),p(j-1,1),null,c);
        else if(!profile[j-1][1])face(p(j-1),p(j,1),p(j),null,c);
        else face(p(j-1),p(j-1,1),p(j,1),p(j),c);
      }
    }
  }
  return {...k,strut,pipe,spindle};
}
