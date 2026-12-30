// Woven creels stay nearly level as the picker bends. The plait
// at the mouth is also visible from inside an empty one.
import {rod} from './north-moorings.js';
import {cane} from './north-tungam-paint.js';
import {blade} from './north-tungam-tips.js';

const {cos,sin,PI}=Math;
const reed=0xe2ad5b,inside=0x90622f;
export function basket(k,n,painted=false){
  const point=(i,h,r)=>{
    const a=i*PI*2/n;
    return [r*cos(a),h,r*sin(a)*.855];
  };
  for(let i=0;i<n;i++){
    const a=i+1;
    if(painted){
      k.face(point(i,-.353,.116),point(a,-.353,.116),point(a,0,.19),
        point(i,0,.19),0xffefbd,cane,.647);
    }else{
      for(let j=0;j<5;j++){
        const y=-.351+j*.0685,r=.113+j*.014;
        const col=(i+j)%2?0xf1c578:0xc5813c;
        k.face(point(i,y,r),point(a,y,r),point(a,y+.07,r+.014),
          point(i,y+.07,r+.014),col,null,.761);
      }
    }
    k.face(point(a,-.344,.112),point(i,-.344,.112),
      point(i,-.016,.174),point(a,-.016,.174),inside,null,.366);
    k.face(point(i,-.022,.193),point(i,.004,.193),
      point(a,.004,.193),point(a,-.022,.193),i%2?reed:0xa57537);
    k.face(point(i,.004,.193),point(i,-.016,.173),
      point(a,-.016,.173),point(a,.004,.193),0xffdd91);
    k.face(point(i,-.351,.117),point(a,-.351,.117),[0,-.351,0],null,inside);
  }
}
export function leafLoad(k,n){
  const pt=i=>[.164*cos(i*PI/6),-.076,.132*sin(i*PI/6)];
  for(let i=0;i<12;i++)k.face(pt(i),pt(i+1),[0,-.035,0],null,0x375620);
  for(let i=0;i<n;i++){
    const a=i*2.4,b=i*.76,r=.081*(.3+(i%8)/9);
    blade(k,r*cos(a),-.063,r*sin(a),.076,b,i%2?0x8db146:0x64882f,.52+i%5*.113);
  }
}
export function strap(k,d){
  for(const s of [-1,1]){
    const a=[-.148*d,.349,.116*s],b=[-.028*d,.251,.196*s];
    const p=[.217*d,.107,.13*s+.122];
    rod(k,a,b,.018,0x9e7438);
    rod(k,b,p,.018,0xbe9e66);
    rod(k,p,[.289*d,.048,.143*s+.191],.015,0x9e7438);
  }
}
