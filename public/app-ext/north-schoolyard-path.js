// A worn strip runs in from the farm lane. It widens at the gate
// and fades into the schoolyard itself.
export function paths(k,ground){
  let seed=930;
  const rand=()=>((seed=Math.imul(1103515245,seed)+12345)>>>0)/4294967296;
  for(const side of [-1,1]){
    const point=(i,t,r)=>{
      const z=89-i*.772;
      const x=.15-2.21*(Math.max(0,z-74)/15)**2+.413*Math.sin(z*.18);
      const w=1.112+.272*Math.cos(z*.142)+Math.max(0,1-Math.abs(z-74)*.253);
      const u=x+side*(w*t+r)*Math.max(.016,Math.min(1,(56-i)/15));
      return [u,ground(u,z)+.036,z];
    };
    let prev;
    for(let i=0;i<=56;i++){
      const r=rand()*.237-.118;
      const pts=[point(i,0,0),point(i,.843,r),point(i,1,r+.242*rand())];
      if(i){
        const left=side===-1?pts:prev,right=side===-1?prev:pts;
        k.face(left[0],left[1],right[1],right[0],0xb9a67e,null,.98+.014*rand());
        k.face(left[1],left[2],right[2],right[1],0xafa079,null,.957+.036*rand());
      }
      prev=pts;
    }
    for(let i=0;i<58;i++){
      const [x,,z]=point(i*.817,.638+.867*rand(),.222*rand());
      const p=(u,v)=>[x+u,ground(x+u,z+v)+.046,z+v];
      const w=.057+.129*rand();
      k.face(p(-w,0),p(-w*.5,-w*.83),p(w,.048),p(.017,w*.73),i%3?0xb5a283:0xa7997e);
    }
  }
  for(let j=0;j<28;j++){
    const z=84.6-j*.984,x=.227-.021*Math.max(0,z-75)**2+(j%2?.117:-.081);
    const dx=j%2?.078:-.073;
    for(let k0=0;k0<2;k0++){
      const d=k0?.112:0;
      k.face([x,ground(x,z)+.055,z-d],[x+dx,ground(x+dx,z)+.055,z-d],
        [x+dx,ground(x+dx,z-.15)+.064,z-d-.093],[x,ground(x,z-.15)+.064,z-d-.093],0x9e8f72);
    }
  }
  // A few long bare patches under the bars, short heel scuffs at
  // the slide and benches, then tufts of dry grass along the walls.
  function patch(x,z,w,d,color){
    const h=.017+.009*rand();
    const pt=(u,v)=>[u,ground(u,v)+h,v],mid=pt(x,z);
    let last=pt(x+w*.81,z);
    for(let j=1;j<=8;j++){
      const t=j*Math.PI/4,r=j===8?.81:.51+.55*rand();
      const p=pt(x+w*r*Math.cos(t),z+d*r*Math.sin(t));
      k.face(mid,p,last,null,color,null,.982+.041*rand());
      last=p;
    }
  }
  for(const [x,z,w,d] of [[-31.6,12.7,.83,.53],[-29.3,12.63,1.17,.57],
    [-27.1,12.89,.92,.44],[-23.57,15.1,1.318,2.22],[36.7,25.58,3.07,1.274],
    [21.297,23.31,1.137,.717],[-12.67,5.06,1.423,.416],[12.5,5.058,1.224,.446],
    [26.715,23.77,1.16,.917],[-39.1,32.147,1.637,1.083]]){
    patch(x,z,w,d,0xac9268);
    for(let j=0;j<3;j++)patch(x+(rand()-.5)*2*w,z+(rand()-.5)*2*d,.156+.599*rand(),.123+.277*rand(),0xb19b76);
  }
  for(let j=0;j<21;j++){
    const x=-34+78*rand(),z=22+42*rand();
    if(Math.abs(x)>3)patch(x,z,.35+1.56*rand(),.214+.43*rand(),j%3?0xb69d74:0xc3a779);
  }
  for(const [u,v,x,z] of [[-38.7,-8,-38.7,28.6],[-38.7,35.5,-38.79,69.78],
    [49.23,-8,49.93,62.38],[49.92,62.29,34.12,73.01],[34.12,73.02,5,73.687],[-5,73.44,-38.73,69.47]]){
    const n=Math.ceil(Math.hypot(x-u,z-v)*.171);
    for(let j=0;j<n;j++){
      const t=(j+.1+.8*rand())/n,a=u+(x-u)*t,b=v+(z-v)*t;
      patch(a,b,.534+1.018*rand(),.481+.916*rand(),j%2?0xa39a6a:0xa9a36a);
      for(let m=-2;m<=2;m++){
        const r=a+.713*rand()-.325,s=b+.628*rand()-.38,y=ground(r,s);
        const height=.081+.204*rand();
        k.face([r-.04,y-.02,s],[r+.061*m,y+height,s+.129*rand()],[r+.04,y-.02,s+.026*m],
          null,m%2?0x8b9046:0xb2a96e,null,.88);
      }
    }
  }
}
