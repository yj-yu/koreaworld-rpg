import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {sides} from './north-chongjin-yard-paint.js';
import {ends,scarf} from './north-chongjin-kerchief.js';
import {fist} from './north-chongjin-workday.js';

const coat=0x883f32,hem=0x65332c,welt=0xb16148;
function jacket(k){
  rings(k,[[0,-.066,.002,.223,.181],[0,-.031,.001,.214,.173,hem],
    [0,.057,-.003,.199,.16,coat],[0,.127,.001,.169,.129,coat],
    [0,.285,.03,.194,.142,coat],[0,.382,.022,.208,.139,coat],
    [0,.443,0,.164,.107,coat],[0,.486,.002,.105,.096,hem],
    [0,.508,0,.102,.082,coat]],16);
  for(const d of sides){
    const x=.121*d;
    rod(k,[x,.142,.104],[d*.136,.228,.126],.008,welt);
    k.face([x,.156,.115],[d*.152,.183,.101],[d*.154,.24,.112],
      [d*.073,.209,.149],hem);
    k.face([.104*d,.489,.041],[.129*d,.416,.097],[0,.352,.18],
      [0,.457,.109],hem);
  }
  for(const [h,z] of [[.007,.146],[.09,.136],[.174,.157],[.258,.171],[.342,.17]]){
    k.box(-.017,h,z,.011,.014,.008,0xb69268);
  }
}
function boots(k){
  const rubber=0x2a374f;
  rings(k,[[0,-.403,0,.077,.084],[0,-.365,0,.079,.087,rubber],
    [0,-.199,-.006,.084,.092,0x334562],[0,-.174,-.006,.096,.097,0x44557b],
    [0,-.151,-.006,.091,.098,rubber]],10);
}
export function* outerwear(k,add){
  add('coat');jacket(k);
  add('hood');yield* scarf(k);
  add('ties');ends(k);
  for(const d of sides){
    add('boot'+d);boots(k);
    add('shoe'+d);
    const b=frame(k,[0,-.012,0]);
    rings(b,[[0,-.078,.034,.054,.102],[0,-.038,.046,.062,.127,0x354361],
      [0,.022,.014,.061,.096,0x314364],[0,.058,0,.057,.059,0x384367]],10);
    add('upper'+d);
    rings(k,[[0,-.32,0,.077,.079],[0,-.152,0,.093,.098,coat],
      [0,.029,0,.097,.106,coat],[0,.079,0,.064,.082,coat]],10);
    add('lower'+d);
    rings(k,[[0,-.272,0,.059,.056],[0,-.22,0,.066,.068,hem],
      [0,-.118,0,.079,.081,coat],[0,.04,0,.074,.079,coat]],9);
    add('mitten'+d);fist(k,d,true);
    yield;
  }
}
