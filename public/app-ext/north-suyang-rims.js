// Two 26 inch wheels share the pavement slope. Mount each spoke on
// the opposite side of the hub from its neighbour.
const {sin,cos,PI,hypot}=Math,black=0x302f2d,chrome=0xa9afae;
export function stand(m,x,y,z,pitch){
  const at=([u,h,t=0])=>[x+u,y+h+u*pitch,z+t];
  const bar=rods(m,at);
  const run=(r,tone,...points)=>{
    for(let i=1;i<points.length;i++)bar(points[i-1],points[i],r,tone);
  };
  function wheel(u){
    function p(j,a,h=0){return [u+a*cos(j*PI/12),.335+a*sin(j*PI/12),h];}
    for(let i=0;i<24;i++){
      const q=(j,k)=>at(p(j,.308+.027*cos(k*PI/3),.029*sin(k*PI/3)));
      for(let k=0;k<6;k++)m.face([q(i,k),q(i+1,k),q(i+1,k+1),q(i,k+1)],k===3?0x5c5147:black,true);
      const r=(j,k)=>at(p(j,.285+k*.012,.012));
      m.face([r(i,1),r(i+1,1),r(i+1,0),r(i,0)],chrome,true);
      const side=i%2?1:-1;
      bar([u,.335,.04*side],p(i,.288),.0061,0x7c8485,3);
      if(i>1&&i<11){
        m.face([at(p(i,.363,-.04)),at(p(i+1,.363,-.04)),
          at(p(i+1,.363,.04)),at(p(i,.363,.04))],0x8b9996,true);
      }
    }
    bar([u,.335,-.081],[u,.335,.081],.033,0x73736b,8);
    bar(p(18,.244),p(18,.309),.009,black);
  }
  wheel(-.546);wheel(.546);
  return {run,bar};
}

export function rods(m,at){
  function bar(a,b,r,tone=chrome,n=5){
    const [dx,dy,dz]=b.map((v,i)=>v-a[i]),d=hypot(dx,dy,dz);
    const l=hypot(dx,dy),e=l?[-dy/l,dx/l,0]:[1,0,0];
    const f=[-dz*e[1]/d,dz*e[0]/d,(dx*e[1]-dy*e[0])/d];
    const q=(p,i)=>p.map((v,j)=>v+r*(e[j]*cos(i*2*PI/n)+f[j]*sin(i*2*PI/n)));
    for(let i=0;i<n;i++)m.face([q(a,i),q(a,i+1),q(b,i+1),q(b,i)].map(at),tone,true);
  }
  return bar;
}
