import {rod} from './north-moorings.js';
import {flecks} from './north-tongchon-ceramics.js';

function medallion(k,u,y,z){
  const h=y+.54;
  k.box(u,h,z,1.794,.844,.107,0x758a89);
  k.front(u,h,z+.061,1.584,.711,0x879d99,flecks);
  for(const d of [-1,1]){
    k.box(u+d*.885,h,z,.091,.832,.16,0xede8dc);
    k.box(u,h+d*.419,z,1.836,.072,.187,0xd1cbb9);
  }
  // A low relief on a green-grey field. Set the tips of the petals
  // back into the panel and keep the centre proud of the leaves.
  const pt=(a,r,b)=>[u+.491*r*Math.cos(a),h+.317*r*Math.sin(a),z+b];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,l=pt(a-.261,.632,.15),r=pt(a+.261,.632,.156);
    const bud=pt(a,.215,.211),nose=pt(a,1,.088),ridge=pt(a,.776,.224);
    k.face(bud,l,ridge,null,0xcbc6b1);k.face(bud,ridge,r,null,0xece5d3);
    k.face(l,nose,ridge,null,0xd9d3bf);k.face(ridge,nose,r,null,0xf1ecde);
    k.face([u,h,z+.256],pt(a-.318,.231,.219),pt(a+.318,.231,.219),null,0xb4a485);
  }
}
export function balcony(k,x,y,z,i,j){
  k.box(x,y+.061,z+.221,2.354,.169,.921,0xc1baad);
  for(const d of [-1,1]){
    k.box(x+d*1.029,y+1.567,z+.147,.17,2.934,.464,0xe8e4d8);
    k.box(x+d*.982,y+.548,z+.389,.126,.817,.547,0xc3bcb1);
  }
  k.box(x,y+1.015,z+.517,2.207,.099,.239,0xe2dcc9);
  k.box(x,y+2.862,z+.153,2.291,.145,.49,0xada692);
  k.box(x,y+1.862,z+.127,.081,1.736,.106,0x797b72);
  medallion(k,x,y,z+.546);
  if((i+2*j)%5===0)return;
  rod(k,[x-.983,y+1.957,z+.411],[x+1.026,y+1.913,z+.422],.015,0x666661);
  const tones=[0xa49d92,0x725565,0x68747c,0x5f8282,0xe3d3c8,0x525555];
  for(let p=0;p<2;p++){
    const u=x-.379+p*.815,col=tones[(i+p+j)%tones.length];
    const top=y+1.968-p*.028,h=top-.502-.245*((p+i)%2);
    for(let q=0;q<6;q++){
      const t=q*.104,off=q%2?.063:0;
      k.face([u+t-.31,h+.021*off,z+.501+off],[u+t-.206,h,z+.564-off],
        [u+t-.206,top,z+.439-off*.43],[u+t-.31,top,z+.412+off*.43],col,null,.775);
    }
    for(const d of [-1,1])k.box(u+d*.225,top,z+.453,.039,.106,.054,0xa3865f);
  }
}
