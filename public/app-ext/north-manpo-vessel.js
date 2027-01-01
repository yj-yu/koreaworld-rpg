import { rod } from './north-moorings.js';
import { lathe, iron, ink, rust, deep, band, bark, glint, sides } from './north-manpo-parts.js';
import { head, lip } from './north-manpo-tray.js';

// The scorched lid, ring and hand wheel are visible in the
// Chongsan-ri reference. The back of the vessel is an estimate.
export const mouth=[-.421,2.708,-.634];
const [x,,z]=mouth;
const soot=0x343336,dust=0x5d504b,umber=0x694536;
export function* vessel(k){
  k.barrel(x,z,[[lip,.292,iron],[1.429,.324,bark],[1.873,.324,ink],
    [1.916,.381,dust],[1.987,.381,band],[2.007,.37,soot],
    [2.445,.37,iron],[2.456,.381,soot],[2.521,.381,ink],[2.555,.318,ink],
    [2.561,.311,bark],[2.618,.308,soot],[2.687,.241,ink],[2.697,.202,band]],22);
  // Narrow streaks on the ribs. Stop above the lower hoop.
  const at=(a,y,r)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
  for(let j=0;j<22;j++){
    const a=j*Math.PI/11;
    if(j%3){
      const r=.371;
      const start=2.033+.122*Math.sin(3.63*j)**2;
      k.face(at(a+.085,start,r),at(a+.145,start+.023,r),at(a+.226,2.44,r),
        at(a+.071,2.44,r),j%2?umber:dust,null,.66);
    }
    if(!(j%2)){
      rod(k,at(a,2.475,.38),at(a,2.475,.406),.014,iron);
      rod(k,at(a,1.938,.38),at(a,1.938,.403),.013,rust);
    }
  }
  yield;
  for(const s of sides){
    k.box(x,2.56,z+s*.337,.09,.115,.078,iron);
    k.box(x-.021,2.301,z+s*.382,.053,.218,.031,ink);
    rod(k,[x,2.573,z+s*.244],[x,2.391,z+s*.396],.021,band);
  }
  k.box(x,2.718,z,.183,.052,.036,bark);
  for(const d of [-.067,.067])k.box(x+d,2.681,z,.025,.092,.026,bark);
  const hub=z-.361;
  lathe(k,x,2.224,hub,[[0,0,dust],[0,.039,iron],[-.094,.039,dust],
    [-.094,.059,ink],[-.139,.059,iron],[-.139,0]],10);
  const p=j=>[x+.164*Math.sin(j*Math.PI/9),2.224+.164*Math.cos(j*Math.PI/9),hub-.113];
  for(let j=0;j<18;j++){
    rod(k,p(j),p(j+1),.011,band);
    if(!(j%6))rod(k,[x,2.224,hub-.113],p(j),.008,iron);
  }
  k.box(x,2.22,hub-.143,.051,.051,.022,deep);
  k.box(head-.076,1.612,-.066,.085,.573,.078,iron);
  k.box(head-.069,1.951,-.066,.109,.103,.093,glint);
}
