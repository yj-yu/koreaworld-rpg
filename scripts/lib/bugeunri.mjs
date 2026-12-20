// Scale from https://ko.wikipedia.org/wiki/강화_부근리_지석묘
// Estimate the overhang, fracture on the low lip and common lean from
// commons:File:Ganghwa_Bugeun-ri_dolmen.jpg and File:Dolmen_at_Ganghwa_Island.jpg.
// Local +X faces the open chamber. The display mound keeps the feet above the DEM.
export function bugeunri(b) {
  const {sin,cos,abs,pow,sign,PI} = Math;
  const ground = .68;
  const point = (x,y,z) => [x-1.5,ground+y,z-1.5];
  function join(a,c,color) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      const tint=color(i);
      b.pushTri(0,a[i],c[i],a[j],tint);
      b.pushTri(0,c[i],c[j],a[j],tint);
    }
  }
  const ring=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*2*PI/n,i));
  const square=x=>sign(x)*pow(abs(x),.51);
  const surface=b.buckets[0];
  const start=surface.pos.length;
  let prev;
  // Keep the raised part inside the existing obstacle. The outer row
  // meets the paths below the local datum (park yOff = -0.25 m).
  for(const [r,y,color] of [[1,-.89,'#5d763c'],[.76,-.48,'#6c803e'],[.64,-.082,'#788848'],
      [.54,-.01,'#756040'],[.43,0,'#624633'],[0,0,'#49372a']]){
    const row=ring(40,a=>point(5.05*r*cos(a)*(1+.036*sin(5*a)),y,3.72*r*sin(a)*(1+.045*cos(7*a))));
    if(prev) join(prev,row,()=>color);
    prev=row;
  }
  function granite(i,k,shade){
    const light=shade*(.245+.048*sin(i*2.1+k)+.033*cos(4*i-3*k));
    return [light*1.14,light,light*(.8+.08*sin(i+k))];
  }
  // Broad split slabs, each tapering toward a smaller bearing surface.
  for(const side of [-1,1]){
    prev=null;
    for(let k=0;k<=8;k++){
      const t=k/8;
      const row=ring(24,(a,i)=>{
        const x=(1.93-.21*t)*square(cos(a))+.09*sin(i*7+side+k*.7)-.12*t;
        const z=side*.89+.27-.54*t+(.34-.09*t)*square(sin(a))+.045*sin(i*8+k*.65);
        return point(x,-.18+t*(1.68-.125*z+.03*sin(i*3)),z);
      });
      if(prev) join(prev,row,i=>granite(i+side,k,.44+.29*sin(t*PI)));
      else join(row.map(()=>point(0,-.18,side*.89+.27)),row,()=> '#665445');
      prev=row;
    }
    join(prev,prev.map(()=>point(0,1.52-.11*side,side*.89-.27)),()=> '#64594b');
  }
  // A thin bevel under the projecting lip, a broken seam and a sloping crown.
  const profile=[[0,1.4],[.48,1.41],[.77,1.44],[.91,1.55],[.99,1.73],
    [.993,1.83],[1,1.9],[.97,2.08],[.88,2.24],[.64,2.4],[.33,2.51],[.15,2.56],[.06,2.58],[0,2.6]];
  const rows=profile.map(([r,h],k)=>ring(48,(a,i)=>{
    const fault=Math.max(0,sin(a*2))**5;
    const wear=r*(1+.043*sin(5*a)+.023*cos(11*a)+.014*sin(17*a+k)-.08*fault*(k===5));
    const z=2.6*wear*square(sin(a));
    // Avoid radiating creases on the crown. Run the upper weathering
    // across the slab in metres, leaving the broken lip intact.
    const x=3.25*wear*square(cos(a));
    const wearY=k<8 ? .065*cos(3*a)+.035*sin(17*a+k)
      : .043*sin(1.9*x+1.3*z)+.019*sin(4.5*z-2.7*x)+.007*cos(9*x+6*z);
    return [x,h-.125*z+r*wearY,z];
  }));
  const bounds=[0,1,2].map(j=>{
    const v=rows.flat().map(p=>p[j]);
    return [Math.min(...v),Math.max(...v)];
  });
  // Keep the documented plan and total height after applying edge wear.
  const scale=(v,j)=>(v-bounds[j][0])/(bounds[j][1]-bounds[j][0]);
  prev=null;
  for(const [k,ringPoints] of rows.entries()){
    const row=ringPoints.map(([x,y,z])=>point(6.5*scale(x,0)-3.25,y*2.6/bounds[1][1],5.2*scale(z,2)-2.6));
    if(prev) join(prev,row,i=>k>=8 ? [.34,.297,.25] : granite(i,k,k<3?.34:k===5?.73:k<7?.83:1.21));
    prev=row;
  }

  // Blend adjacent split vertices, keeping some of the fracture faces.
  // This also removes the spoke pattern where triangles meet at the crown.
  const groups=new Map();
  for(let i=start;i<surface.pos.length;i+=3){
    const key=surface.pos.slice(i,i+3).map(x=>x.toFixed(5)).join(',');
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(i);
  }
  for(const indices of groups.values()){
    const [x,y,z]=surface.pos.slice(indices[0],indices[0]+3);
    const mix=y<ground+.02 || y>ground+2.27 ? .99 : .67;
    const tint=y>ground+2.10
      ? 1+.14*sin(4*x+3*z)*cos(7*z-2*x)+.08*sin(11*z-9*x)
      : 1+.18*sin(7*x+5*y)*cos(9*z-6*y)+.06*sin(29*z+17*x);
    for(const data of [surface.norm,surface.color]){
      for(let j=0;j<3;j++){
        const avg=indices.reduce((n,i)=>n+data[i+j],0)/indices.length;
        for(const i of indices) data[i+j]=((1-mix)*data[i+j]+mix*avg)*(data===surface.color?tint:1);
      }
    }
  }
}
