import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';

// Pleated gussets, a clasp and two arches turning into the palm.
export function parcel(k){
  const tan=0x9e7257,hide=0x6d4e40,seam=0xd49c68;
  k.box(0,-.299,0,.133,.239,.367,hide);
  for(const d of [-1,1]){
    k.box(d*.069,-.309,0,.032,.222,.362,tan);
    for(let j=-2;j<=2;j++){
      k.box(d*.088,-.309,j*.067,.008,.207,.04,0xa67c58);
      for(let i=-2;i<=2;i++)k.box(d*.094,-.309+i*.04,j*.067,.007,.016,.021,0xba8a61);
    }
    k.box(d*.067,-.187,0,.052,.043,.389,hide);
    k.box(d*.089,-.203,0,.009,.008,.369,seam);
    k.box(d*.094,-.203,0,.021,.034,.044,0xc89c47);
    const at=t=>[d*(.073-.047*Math.sin(t)),-.172+.181*Math.sin(t),.132*Math.cos(t)];
    for(let i=0;i<12;i++)rod(k,at(Math.PI*i/12),at(Math.PI*(i+1)/12),.011,hide);
    for(const s of [-1,1])k.box(d*.073,-.193,s*.132,.046,.078,.03,hide);
  }
  k.box(0,-.419,0,.168,.023,.386,0x543c34);
  for(let i=0;i<2;i++)rings(k,[[0,-.2,0,.022,.036],[0,-.122,.019,.021,.044,0x6d9b48],
    [.061*i-.027,-.058,.107,.019,.043,i?0x28583a:0x4d7d37]],6);
}
