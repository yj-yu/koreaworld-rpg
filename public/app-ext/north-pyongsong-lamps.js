import {lathe} from './north-pyongsong-tyres.js';

const steel=0xa6aba5,rim=0xe7e3cf,glass=0xebeccf;
const coal=0x212728,yellow=0xdc9637,black=0x141b1e;
export function* lamps(q,{h,i,band,paint,rake}){
  const high=i===1,green=high?0x396052:0x24435b;
  q.box(0,.87,.035,2.279,.517,.076,paint);
  q.box(0,.67,.088,2.304,.237,.088,green);
  const y=high?.709:.842;
  q.box(0,.497,.108,2.404,.226,.207,green);
  q.box(0,.409,.219,2.398,.061,.029,steel);
  q.box(0,.479,.221,1.347,.079,.037,coal);
  q.box(0,.605,.227,.402,.156,.052,high?0x325259:0x696458);
  q.box(0,1.011,.092,.452,.096,.041,high?band:steel);
  q.box(0,1.01,.118,.166,.053,.035,rim);
  q.box(0,y,.141,1.024,.192,.053,black);
  for(let n=-6;n<=6;n++)q.box(.073*n,y,.173,.019,.178,.015,steel);
  yield;
  for(const s of [-1,1]){
    q.box(s*.885,y,.128,.618,.258,.042,high?black:steel);
    q.box(s*1.134,y,.169,.084,.188,.054,yellow);
    q.box(s*.862,.468,.219,.244,.079,.034,rim);
    for(const j of [0,1]){
      if(high){
        lathe(q,[[.123,.101,steel],[.159,.114,rim],[.182,.101,black],
          [.187,.082,glass],[.202,.043,rim],[.202,0]],12,s*(.716+.243*j),y);
      }else{
        q.box(s*(.725+.232*j),y,.168,.207,.164,.036,black);
        q.box(s*(.725+.232*j),y,.197,.185,.135,.033,j?0xe4d9ad:glass);
      }
      q.box(s*(.763+j*.14),h-.135,.015-rake,.085,.056,.061,yellow);
    }
    yield;
  }
}
