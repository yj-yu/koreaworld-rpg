import {rod} from './north-moorings.js';

// A canvas parcel slumped against the post and its blue wrapping.
// Raised seams follow the sag in each fold.
function parcel(k){
  const olive=0x62583b,moss=0x423d2e;
  const layers=[
    [.499,-2.193,.177,.158],[.562,-2.181,.199,.19],
    [.821,-2.221,.168,.151],[.923,-2.252,.126,.123]
  ];
  const p=(i,j)=>{
    const [y,x,a,b]=layers[j],t=(i%8+.5)*Math.PI*.25;
    return [x+a*Math.cos(t),y,b*Math.sin(t)];
  };
  for(let i=0;i<8;i++){
    for(let l=0;l<3;l++)k.face(p(i,l),p(i,l+1),p(i+1,l+1),p(i+1,l),i%3?olive:moss,null,.73);
    k.face(p(i,3),[-2.256,.942,0],p(i+1,3),null,moss);
  }
  for(const z of [-1,1]){
    rod(k,[-2.344,.89,z*.086],[-2.203,.999,z*.047],.016,moss);
    rod(k,[-2.203,.999,z*.047],[-2.134,.875,z*.094],.016,moss);
  }
  const ends=[
    [-2.413,.403,.238],[-2.384,.594,.182],[-2.408,.818,.155],
    [-2.37,.936,.128],[-2.382,.934,-.146],[-2.411,.54,-.21]
  ];
  function hem(i,t){
    const [x,y,z]=ends[i];
    return [x+t*(.137+.039*(i%2)),y+.042*t*(i<3?1:-.19),z+(t===.56?.021:0)];
  }
  for(let i=1;i<ends.length;i++){
    for(const [a,b,col]of [[0,.56,0xb9dbe1],[.56,.89,0xaacabf],[.89,1,0x47869e]]){
      const q=[hem(i-1,a),hem(i-1,b),hem(i,b),hem(i,a)];
      k.face(...q,col);
    }
  }
}

export function verge(k,floor){
  parcel(k);
  shoulder(k,floor);
  for(const [x,z,h]of [[-1.861,-.243,.35],[-1.469,-.227,.19],[-2.937,.083,.16],
    [.986,-.168,.124],[1.476,-.296,.214],[1.881,-.269,.238],[2.923,.215,.158]]){
    const y=floor(x,z)-.041;
    for(let i=0;i<6;i++){
      const p=x+(i-2.5)*.041,d=z+.043*Math.cos(x*13+i*7),r=p+(i-2.36)*(.05+.023*Math.sin(7*x));
      const a=[p-.038,y,d],b=[p+.038,y,d+.064],c=[r,y+h*(i%2?.84:1.22),d-.075*(i%3)];
      const tone=[0x708432,0x8a9a44,0x576628][i%3];
      k.face(a,b,c,null,tone,null,.46);
    }
  }
}
// The crushed stone is independent of the two level concrete sockets.
function shoulder(k,floor){
  for(let i=0;i<27;i++){
    const x=3.26*Math.sin(3.73*(i+1)),z=.46+Math.sin(i*5.39)*.73;
    const r=.043+.013*(i%5),y=floor(x,z),tone=[0x7b7161,0xc6b59b,0x9a8d73][i%3];
    const p=[x+.43*r,y+r*.48,z-.32*r],a=[x-r,y-.04,z+.8*r];
    const b=[x-.61*r,y-.024,z-r],c=[x+r,y-.03,z+.41*r];
    k.face(a,p,b,null,tone);k.face(b,p,c,null,tone);k.face(c,p,a,null,tone);
  }
  for(const z of [-.178,.069,.135]){
    for(const x of [-1.97,-1.078,.42,1.62]){
      const t=z<0?.21:.36;
      k.face([x,.494,z],[x+t,.494,z-.007],[x+t*1.52,.494,z+.009],null,
        x<0?0x653d29:0xa8784c);
    }
  }
}
