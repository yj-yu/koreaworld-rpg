import {wood} from './north-jangja-paint.js';
import {rod} from './north-moorings.js';
import {side,high} from './north-jangja-berth.js';

const iron=0x3f5356,pine=0xad7551,slat=0xdfaa77,chalk=0xe7d6b7;
export const row=38.264;
const y=high,z=row;
const stops=[-38.416,-17.192,2.243,22.226,32.169,45.632];
export const shrubs=stops.map((x,i)=>x+(i%2?1:-1)*1.896);

function seat(k,x){
  for(const s of side){
    const u=x+s*.882;
    for(const d of side){
      k.box(u,y+.227,z+.192*d,.078,.454,.076,iron);
      k.box(u,y+.042,z+.192*d,.161,.094,.119,iron);
    }
    k.box(u,y+.392,z,.086,.094,.617,iron);
    const a=[u,y+.432,z-.236],b=[u,y+.92,z-.366];
    rod(k,a,b,.039,iron);
    k.box(u,y+.539,z+.221,.049,.238,.056,iron);
    k.box(u,y+.655,z-.011,.094,.046,.561,iron);
    k.box(u,y+.678,z-.006,.105,.031,.548,pine,wood);
  }
  for(let i=0;i<5;i++)
    k.box(x,y+.46,z-.184+.106*i,2.283,.066,.098,i%2?pine:slat,wood);
  for(let j=0;j<3;j++)
    k.box(x,y+.581+j*.137,z-.218-j*.039,2.263,.117,.071,j%2?slat:pine,wood);
}

export function* benches(k,block){
  for(let i=0;i<stops.length;i++){
    const x=stops[i],a=shrubs[i];
    seat(k,x);
    k.barrel(a,z,[[y,.385,0x756f6b],[y+.112,.344,chalk],[y+.178,.334,0x938374],
      [y+.432,.491,chalk],[y+.464,.51,0xa4876f],[y+.488,.511,chalk],
      [y+.583,.526,0x86705d],[y+.583,.436,0x513d32],[y+.521,.413]],10);
    for(let j=0;j<7;j++){
      const u=a+.263*Math.cos(j*2.39),v=z+.243*Math.sin(j*2.39);
      rod(k,[a,y+.514,z],[u,y+.778+.044*(j%3),v],.018,0x584336);
    }
    block(x,y-.108,z,2.286,.726,1.155);
    block(a,y-.108,z,1.018,.977,1.201);
    yield;
  }
}
