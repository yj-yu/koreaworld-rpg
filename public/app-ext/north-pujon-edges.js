import {rod} from './north-moorings.js';
import {line,half,side} from './north-pujon-track.js';
const {sin,cos}=Math;

// Small cloth pennants strung along the edge of the gardens. A
// painted stalk is an interpretation of the yellow in the fabric.
function markers(k,g){
  for(const s of side)for(let j=0;j<5;j++){
    const x=line(12.41)+(5.091+3.165*j)*s,z=12.318+.077*cos(j*13.41);
    const y=g(x,z),h=1.771+.107*cos(j*2.311+s);
    const p=(u,v,d=0)=>[x+.546*u+.105*v,y+h-.776*v+.071*sin(u*4+j),
      z+.079*sin(8.89*u+s+j+v)+.145*u+d];
    rod(k,[x,y-.093,z],p(0,-.037),.022,0x625340);
    for(let i=0;i<7;i++){
      const a=i/7,b=(i+1)/7,pigment=j%3?0xbf3228:0xb52e2d;
      k.face(p(a,1),p(b,1),p(b,0),p(a,0),i%3?pigment:0xd04233,null,.792);
      k.face(p(a,.962,.009),p(b,.962,.009),p(b,.914,.009),p(a,.914,.009),0xf5bf76);
    }
    const grain=0xffc05a;
    for(let i=0;i<3;i++){
      const v=.171+i*.168;
      for(const r of side)
        k.face(p(.42,v+.113,.066),p(.42+r*.151,v+.079,.077),
          p(.42+r*.192,v-.021,.089),null,grain);
    }
  }
}

export function* edges(k,g){
  markers(k,g);
  yield;
  let seed=812680668;
  const r=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  for(const s of side){
    for(let i=0;i<285;i++){
      const z=11.687+33.318*r(),x=line(z)+s*(half(z)+.067+.656*r());
      if(z>21.51&&z<23.947)continue;
      const y=g(x,z),h=.064+r()**2*.213,w=.137*r()+.039;
      for(let j=0;j<3;j++){
        const u=x+w*j*.38,v=z+w*sin(j*2),l=h*(.497+.752*r());
        const tone=[0x89803b,0x759035,0x717331,0x809343][i%4];
        k.face([u-w*.255,y-.056,v-.071],[u+w*.322,y-.041,v+.038],
          [u+w*(r()-.5),y+l,v-.151*r()],null,tone,null,.613);
      }
      if(i%64===0)yield;
    }
    for(let i=0;i<119;i++){
      const v=6.131+r()*39.761,d=half(v)+.065-r()**2*.832;
      const u=line(v)+s*d,h=g(u,v)+.074,w=.018+.087*r()**3;
      k.face([u-w,h,v],[u,h+w*.341,v+.641*w],[u+w,h,v],
        [u,h,v-.748*w],i%3?0xa68e6b:0xc8ad82);
    }
  }
}
