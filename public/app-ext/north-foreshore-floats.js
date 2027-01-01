import {shaft,path} from './north-pegae-tube.js';
import {knot} from './north-foreshore-twine.js';
const {sin,cos,PI}=Math;

function seam(k,points,r){
  path(k,points,r,0xbf8f42,4);
}
const row=[
  [-1.472,.021],[-1.256,.013],[-1.029,.017],[-.854,.02],
  [-.728,.523],[-.671,.589],[-.545,.561],[-.41,.448],[-.16,.397],
  [.161,.413],[.312,.446],[.459,.376]
];
export const point=(i,j)=>{
  const a=j/8, [z,y]=row[i];
  return [.195+a*(i<3?1.84:1.24)+.086*cos(i*.742)+.038*sin(i*1.52-j*.18),
    y+.061*sin(j*2.52+i*.36)**2+.043*a*a,z+.094*a*a+.021*sin(j*.79-i*.622)];
};

export function net(k){
  // Fold the mesh over the gunwale and out on the sloping sand.
  // The red and white floats are reeved onto the thicker end rope.
  for(let i=1;i<row.length;i++)for(let j=1;j<=8;j++){
    k.face(point(i-1,j-1),point(i,j-1),point(i,j),point(i-1,j),0xffe076,knot);
  }
  for(const i of [0,6,row.length-1])seam(k,Array.from({length:9},(_,j)=>point(i,j)),.012);
  for(const j of [0,8])seam(k,row.map((_,i)=>point(i,j)),.011);
  for(let j=0;j<8;j++){
    const [x,y,z]=point(0,j+.5);
    shaft(k,[x-.063,y+.012,z],[x+.061,y+.012,z],.041,j%3?0xfff3bf:0xee4c27,6,.039,true);
  }
  for(let j=0;j<3;j++){
    const pts=[];
    for(let i=0;i<=14;i++){
      const a=2*PI*i/14;
      pts.push([-.816+(.249-j*.03)*cos(a),.159+.024*j,.159+.119*sin(a)]);
    }
    seam(k,pts,.018);
  }
}
