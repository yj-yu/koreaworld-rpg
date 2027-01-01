// The middle vein is soft. Each side keeps its own grip as
// the higher hand rolls it back over the filling.
export function fold(k,right){
  const tip=right?0xbb3b19:0xf19226;
  const p=(x,z,h)=>[x,h,z];
  const edge=(u,v,i)=>p(u,v*(right?.051:.042),
    .013*v*v+.008*Math.cos(i*2.314+v)+.012*(1-u)*(1-u));
  for(let j=-2;j<2;j++){
    const v=j*.5,w=v+.5;
    k.face(edge(-.344,v,1),edge(-.319,w,1),edge(.391,w,2),edge(.391,v,2),tip);
    k.face(edge(.391,v,2),edge(.391,w,2),edge(1.016,w,3),edge(1.016,v,3),j?0xf07225:0xffc85e);
  }
  k.face(p(-.223,-.007,.014),p(-.223,.008,.014),p(.953,.005,.008),p(.953,-.006,.008),0xffdc83);
}
