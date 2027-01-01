import { level } from './north-haean-grass.js';

// Bake contact shading into the existing colour attribute. No extra
// material or overlaid ground plane is needed at grazing angles.
export function soften(geo,centre,plots){
  const {position,color}=geo.attributes;
  const basis=plots.map(({x,y,z,angle,kind})=>{
    const t=angle*Math.PI/180;
    return {x:x-centre.x,y,z:z-centre.z,kind,c:Math.cos(t),s:Math.sin(t)};
  });
  for(let i=0;i<position.count;i++){
    const p=position.getX(i),q=position.getZ(i);
    const {x,y,z,c,s,kind}=basis[p>0?0:1];
    const u=(p-x)*c+(q-z)*s,v=(q-z)*c-(p-x)*s;
    const h=position.getY(i)-y-level(kind,u,v);
    const card=color.array;
    let gain=1;
    if(kind==='notes'){
      if(h<.059){
        for(const k of [-4.4,-3.09,-1.77,-.43,2.14,3.83]){
          gain*=1-.81*Math.exp(-((u-k)**2+v*v)*2.95);
        }
        gain*=1-.42*Math.exp(-Math.max(0,1.345-Math.abs(v))*14);
      }else if(h<2.95){
        gain=.57+.43*Math.min(h/2.21,1);
      }
    }else if(h<.026){
      const centreline=(Math.abs(u)-.835)**2;
      const dip=Math.exp(-centreline*9-(v-.084)**2*1.37);
      gain=.797-.148*dip;
      for(const k of [-1.67,0,1.67])gain*=1-.65*Math.exp(-((u-k)**2+v*v)*11);
    }
    for(let j=0;j<3;j++)card[i*3+j]=Math.round(card[i*3+j]*gain);
  }
}
