// The central apron is worn almost bare. Allow the grass to creep
// back in at the gate posts, the wall foot and between the ruts.
import {sides,stop} from './north-insam-beds.js';
import {dirt,seed} from './north-insam-paint.js';

function apron(k,read){
  const r=seed(70038);
  for(let i=0;i<20;i++)for(let j=0;j<6;j++){
    const point=(a,b)=>{
      const u=a*.569-17.912;
      const v=b*.723-1.671;
      const x=u+.251*Math.cos(v*2.7+u*2.285);
      const z=v+.11*Math.sin(u*3.32+v);
      return [x,read(x,z)+.026,z];
    };
    const p=point(i+.5,j+.5);
    if((p[0]+12.21)**2*.029+p[2]**2*.149>1+r()*.342)continue;
    const c=[0xcdaf8b,0xd4b993,0xcdb591,0xc8b18f][Math.floor(4*r())];
    k.face(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),c,dirt);
  }
}

export function* yard(k,read,path){
  apron(k,read);
  const r=seed(38217);
  for(const d of sides){
    for(let i=0;i<67;i++){
      const p=(j,t)=>{
        const x=-26.918+.464*j;
        const z=4.181+d*.683+.107*Math.sin(x*.48)+t*(.087+.026*Math.sin(x*1.521));
        return [x,path.cross(x,z)+.009,z];
      };
      const shade=r()<.5?0xaa8f68:0xb29872;
      if(r()<.059)continue;
      k.face(p(i,0),p(i,1),p(i+1,1),p(i+1,0),shade,dirt);
    }
    yield;
  }
  // Gravel follows the wheel tracks. Keep the bench legs clear
  // and leave a worn patch in front of the two people.
  for(let i=0;i<342;i++){
    const u=-26.619+33.21*r(),d=i%2?1:-1;
    const v=i<95?1.8*r()-.762:4.17+d*(.869+1.061*r());
    if(i<95&&Math.abs(u-stop)<2.26)continue;
    const h=(path.cross(u,v)??read(u,v))+.017;
    const t=.027+r()*.085;
    k.face([u-t,h,v],[u,h+.016,v+.57*t],[u+.822*t,h,v],
      [u+.14*t,h+.014,v-.672*t],i%3?0xa6906f:0xb59f7b);
    if(i%64===0)yield;
  }
}
