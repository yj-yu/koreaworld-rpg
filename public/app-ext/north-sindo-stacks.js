// A sheaf leans toward its tie. Vary the cut ends independently so
// stacked bundles have a ragged silhouette, even from the bridge.
import {random,cane,thin,mud,plume} from './north-sindo-paint.js';
import {rod} from './north-moorings.js';

const {PI,sin,cos}=Math;
function sheaf(kit,x,y,z,r,h,tilt,seed){
  const ring=(f,rho,d=0)=>Array.from({length:9},(_,j)=>{
    const a=-j*PI*2/9,w=r*rho*(.923+seed()*.165);
    return [x+w*cos(a)+f*tilt,y+h*f+d*seed(),z+w*sin(a)];
  });
  const layers=[ring(-.051,.997),ring(.177,.875),ring(.642,.417),ring(.659,.51),
    ring(.682,.526),ring(.695,.413),ring(.922,.578,.108)];
  for(let i=0;i<9;i++){
    const j=(i+1)%9;
    for(let k=1;k<layers.length;k++){
      const a=layers[k-1],b=layers[k];
      const tie=k>2&&k<6;
      kit.face(a[i],a[j],b[j],b[i],tie?0x735c35:i%3?0xf5e7c9:0xe5dbb4,
        tie?null:[cane[0]+i*6,cane[1],23,cane[3]],.842);
    }
    const row=layers[6];
    kit.face(row[i],row[j],[x+tilt,y+.951*h,z],null,0xb58f55);
    const a=layers[5][j],b=row[j];
    const q=[b[0]*1.25-.25*a[0],b[1]+.171*seed()+.127,b[2]*1.25-.25*a[2]];
    rod(kit,a,q,.0085,i%2?0xd9b270:0xac9152);
  }
  for(let i=0;i<3;i++){
    const a=i*PI/3;
    const p=t=>[x+tilt+t*r*cos(a),y+h*.741,z+t*r*sin(a)];
    const lo=p(-1),hi=p(1);
    kit.face(lo,hi,[hi[0],hi[1]+.879,hi[2]],[lo[0],lo[1]+.879,lo[2]],0xf5dfc1,plume);
  }
}

export function* stacks(kit,ground,block,winter){
  const seed=random(843);
  for(const [u,v,n]of [[-14.782,-14.038,5],[-16.357,-21.448,4],
    [-21.49,-24.046,6],[-13.06,-29.472,3],[-21.312,-34.073,6]]){
    for(let i=0;i<n;i++){
      const a=i*PI*2/n,rx=cos(a),rz=sin(a);
      const d=.704+seed()*.229,x=u+d*rx,z=v+d*rz;
      const h=1.974+seed()*.436;
      sheaf(kit,x,ground(x,z),z,.506+seed()*.104,h,-rx*.476,seed);
      block(x,z,.455,.452,h,0,winter);
      if(i%2===1)yield;
    }
    block(u,v,.338,.341,2,0,winter);
  }
  // Short, separated stalks and a few lengths lying in the stubble.
  for(let j=0;j<23;j++){
    for(let i=0;i<7;i++){
      const x=-12.166-i*2.121,z=-10.564-j*1.25;
      const y=ground(x,z);
      kit.place(x,y,z,seed()*97);
      kit.front(0,.171,0,1.643+seed()*.472,.292+seed()*.113,0xe9ca87,thin);
      kit.place(x,y,z,0);
      if(seed()<.195)rod(kit,[-.903,.086,.169],[.809,.134,.626],.016,0xe4bf76);
    }
    if(j%5===0)yield;
  }
  kit.place(0,0,0,0);
}

export function* earth(kit,ground){
  for(let j=0;j<23;j++){
    for(let i=0;i<7;i++){
      const p=(a,b)=>{
        const u=-11.106-2.121*a+.166*sin(b*3.12+a*2.251);
        const v=-9.939-1.25*b+.244*cos(a*4.336+b*.37);
        return [u,ground(u,v)+.064,v];
      };
      kit.face(p(i+1,j),p(i,j),p(i,j+1),p(i+1,j+1),i%3?0xdac291:0xd2bc91,mud);
    }
    if(j%6===0)yield;
  }
}
