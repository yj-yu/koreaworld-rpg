// The needle clusters at the ends share a transparency cutout.
// Keep the trunk, forks and inner whorls as solid geometry.
export const spray=[334,5,173,94];

export function* needles(g,rand){
  g.clearRect(330,1,181,102);
  function brush(x,y,u,v,w,c){
    const n=Math.hypot(u-x,v-y),a=w*(y-v)/n,b=w*(u-x)/n;
    g.fillStyle=c;
    g.beginPath();g.moveTo(x+a,y+b);g.lineTo(u,v);g.lineTo(x-a,y-b);g.fill();
  }
  const tone=['#9baca0','#e0e2c6','#fffce7','#b7c6a3','#dfebd1','#c7caba'];
  for(let i=-5;i<=5;i++){
    const m=421+15*i,v=11+Math.abs(i)*5.8+rand()*10;
    const x=421+i*4.676;
    brush(x,99,m,v,5.6,'#8e745e');
    for(let j=0;j<17;j++){
      const t=j/17,u=x+t*(m-x),y=98+t*(v-98);
      const a=4+12*rand(),b=5+rand()*8;
      brush(u,y+3,u+(j%2?1:-1)*a,y-b,2.77+rand()*3.9,tone[j%6]);
      brush(u,y,u+9*(rand()-.5),y-b-4,2.17+rand()*2.6,tone[(j+1)%6]);
    }
    yield;
  }
}

export function branches(k,a,b,r,y,h,ink,sway){
  const depth=r*(1.204+sway*.137);
  const width=r*(.493+sway*.137);
  const point=(u,t,j)=>[a*t+b*u,y+j,b*t-a*u];
  const p=(side,t)=>point(side*width,t?depth:r*.311,t?h*(.072*sway-.04):.147*h);
  // A shallow tent, low at its outer edges and higher on the twig.
  const root=point(0,r*.244,h*.197),tip=point(0,depth*1.042,h*.043);
  k.face(p(-1,1),tip,root,p(-1,0),ink,[334,98,86,-92],.822);
  k.face(tip,p(1,1),p(1,0),root,ink,[420,98,86,-92],.822);
}
