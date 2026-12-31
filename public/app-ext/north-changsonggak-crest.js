import {rod} from './north-moorings.js';
import {halls,planes} from './north-changsonggak-roof.js';

const lead=0x354a46,moss=0x628478,green=0x476c62;

export function* crest(k){
  for(const section of halls){
    const [u,v,,,,,,turn]=section;
    const sides=planes(section);
    for(const {point,end}of sides){
      if(end)continue;
      for(const s of [-1,1]){
        let last=point(s,-.056,.371);
        for(const [f,h]of [[0,.175],[.36,.161],[.723,.146],[1,.199]]){
          const p=point(s,f,h);
          rod(k,last,p,.112,lead);
          last=p;
        }
        const p=point(s,-.056,.371);
        k.barrel(p[0],p[2],[[p[1]-.153,.111,moss],[p[1]+.084,.153,green],[p[1]+.149,.049]],6);
      }
    }
    const point=sides[1].point;
    const cap=(j,y)=>{
      const p=point(j,1,y);
      p[turn?0:2]=turn?u:v;
      return p;
    };
    for(const s of [-1,1]){
      let last=cap(0,.124);
      for(const t of [.576,.861,1,1.038]){
        const p=cap(t*s,t>1?.297:.124);
        rod(k,last,p,.167,moss);
        last=p;
      }
      // Stacked end cap and small crest above the upturned ridge.
      const [a,h,b]=last;
      k.barrel(a,b,[[h-.233,.237,lead],[h+.182,.294,green],
        [h+.327,.342,lead],[h+.431,.238,moss],[h+.48,.112]],8);
      k.box(a,h+.094,b,turn?.691:.076,.242,turn?.076:.691,lead);
    }
    yield;
  }
}
