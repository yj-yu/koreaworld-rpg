import {glyph} from './north-fuel-glyph.js';

export const title=[5,5,391,78];
export const petrol=[404,5,35,112],diesel=[447,5,35,112];
const {floor}=Math;
function enamel(u,v,g){
  const a=5.171*u-.085,i=floor(a);
  if(i<0||i>=5)return [146,34,24,0];
  const x=(a-i)*15.71-1.8,y=v*16-2;
  const d=glyph('연유판매소'[i],x,y);
  const t=g*.43+17*(1-v);
  if(d<.664)return [158+t,22+t,31+t];
  if(d<1.054)return [234+t,221+t,190+t];
  if(glyph('연유판매소'[i],x-.163,y-.162)<1.143)return [66,39,38];
  return [228,205,163,0];
}
function face(word){
  return (u,v,g)=>{
    const f=v*3,j=floor(f);
    const d=glyph(word[j],u*14-1,(f-j)*14-1);
    return d<.633?[248,233,205]:[23+g,32+g,36+g];
  };
}
export function* signs(paint){
  yield* paint(title,enamel);
  yield* paint(petrol,face('휘발유'));
  yield* paint(diesel,face('디젤유'));
}
