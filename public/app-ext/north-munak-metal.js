import {lime} from './north-munak-swatch.js';

const steel=0x82888a,grey=0x5d666c;
export function hood(k,x,y,z){
  const w=.181;
  for(const d of [-1,1]){
    k.face([x+d*w,y,z],[x+d*w,y,z+.261],[x+d*w,y+.306,z+.124],
      [x+d*w,y+.306,z],grey);
    k.face([x+d*w,y,z+.261],[x+d*w,y+.223,z+.261],
      [x+d*w,y+.306,z+.124],null,grey);
  }
  k.front(x,y+.111,z+.261,w*2,.222,steel,null,.719);
  k.face([x-w,y+.222,z+.261],[x+w,y+.222,z+.261],[x+w,y+.306,z+.124],
    [x-w,y+.306,z+.124],0x8d9596);
  k.box(x,y+.31,z+.063,2*w+.014,.011,.132,0x899295);
  for(const d of [-1,1])k.front(x+d*.143,y+.194,z+.264,.02,.024,grey);
}
// The small arch at the edge of the drying deck shelters an opening.
export function vent(k){
  const x=-9.488,z=3.872;
  k.box(x,3.332,z,.664,.235,.774,0xa39784,lime);
  for(const d of [-1,1])k.box(x+.232*d,3.514,z,.081,.23,.588,0x917660);
  const rim=(i,d,w)=>{
    const a=i*Math.PI/12;
    return [x+w*Math.cos(a),3.587+w*.793*Math.sin(a),z+d*.362];
  };
  for(let i=0;i<12;i++){
    const trim=i<3?grey:0x4b5355;
    k.face(rim(i,1,.354),rim(i,-1,.354),rim(i+1,-1,.354),rim(i+1,1,.354),trim);
    for(const d of [-1,1])k.face(rim(i,d,.333),rim(i,d,.354),
      rim(i+1,d,.354),rim(i+1,d,.333),0x45464a);
  }
}
