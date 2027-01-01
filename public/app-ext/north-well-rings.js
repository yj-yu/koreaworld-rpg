import { rod } from './north-moorings.js';
import { cast, plank, rock, water } from './north-well-paint.js';
import { band, block, coil, pail, white } from './north-well-forms.js';
import { topAt } from './north-well-landings.js';
const {sin,PI}=Math;

function lid(g,put,y){
  put(.04,y,-.266,-8);
  // Three boards held by two transverse battens. Small gaps expose
  // wet stone. Each end of a batten has its own pair of nails.
  for(let j=-1;j<=1;j++){
    const z=j*.166,w=[1.535,1.611,1.634][j+1],x=j*.036;
    const p=[x-w/2,.039,z+.079],q=[x+w/2,.039,z+.079];
    const r=[q[0],.039,z-.079],s=[p[0],.039,z-.079];
    g.face(p,q,r,s,j?0xc2b7ac:white,plank);
    for(const [a,b] of [[p,q],[q,r],[r,s],[s,p]])
      g.face([a[0],0,a[2]],[b[0],0,b[2]],b,a,0x926e4f,plank);
    g.face([p[0],0,r[2]],[q[0],0,r[2]],[q[0],0,p[2]],[p[0],0,p[2]],0x61432f);
  }
  for(const sign of [-1,1]){
    const x=sign*.548;
    g.box(x,.062,0,.077,.046,.466,0xac7a4e,plank);
    for(const v of [-.17,0,.17])g.barrel(x,v,[[.083,.01,0x41372f],[.09,.01]],5);
  }
  put(-.209,y+.04,-.313,0);coil(g);
  for(const s of [-1,1]){
    // A bight drops from the two outer turns into the well.
    const a=s*.016,p=[.027+a,.022,.131],q=[.11+a,.005,.277];
    rod(g,p,q,.011,0xa97639);
    rod(g,q,[.166+a,-.876,.372],.01,0x8c603b);
  }
}

export function fieldRing(g,put,stop){
  put(0,0,0);
  band(g,32,[
    [.087,.742,0x6e6258],[.186,.74,white,cast],[.854,.717,0x897660],
    [.871,.754,0x917558],[.933,.75,0xc0b09c,cast],[.944,.722,white,cast],
    [.941,.574,0x796954],[.873,.572,0x4d4737,rock],
    [.43,.576,0x282820],[.081,.572]
  ],0x91aaa4,water);
  for(let i=0;i<12;i++){
    const x=PI*i/6;
    g.barrel(.742*sin(x),.742*sin(x+PI/2),[[.887,.013,0x745138],[.913,.012]],6);
  }
  stop(0,0,1.5,1.5,1.026);
  lid(g,put,.942);
  for(const [i,u,v,shade] of [[0,-1.15,.194,0xf35113],[1,-1.137,.631,0xff761c]]){
    put(u,.131,v,i?-24:14);pail(g,shade,i===1,i?1.12:1.037);
    stop(u,v,.357,.357,.655);
  }
}

export function pathRing(g,put,stop){
  put(0,0,0);
  // Stagger the joints. The narrow mortar cylinder also closes the
  // spaces between stones on the low side of the path.
  band(g,24,[[-.431,.592,0x796f5e,rock],[.752,.592,0x756f5d],
    [.758,.469,0x3e4135],[-.118,.469]],0x96b8b4,water);
  const colors=[0xc5bdad,0xe4d9bb,0xe7e0cd,0x979893,0xacac94,0xdfddcc];
  for(let j=0;j<5;j++){
    const n=[11,10,13,12,11][j],s=2*PI/n,y=-.312+.229*j;
    for(let i=0;i<n;i++){
      const a=i*s+j*1.535,chip=.009*sin(8.16*(i+j*5));
      const radius=.651-j*.01+.018*sin(i*5.35+j*3.45);
      block(g,a+.004,a+s-.004,radius,.452,y,y+.22,colors[(i+3*j)%6],chip);
    }
  }
  for(let j=0;j<13;j++){
    const a=j*PI*2/13;
    block(g,a+.003,a+PI*2/13-.003,.668,.427,.826,.911,colors[1+(j%2)],.004*sin(j));
  }
  stop(0,0,1.32,1.32,.924);
  lid(g,put,.912);
  for(const [u,v,col] of [[-.841,.456,white],[.919,-.147,0x7194a7]]){
    put(u,topAt('path',u,v),v,u>0?26:-16);pail(g,col,false,.849);
    stop(u,v,.281,.281,topAt('path',u,v)+.43);
  }
}
