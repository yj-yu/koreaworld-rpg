import {frame,portrait} from './north-kimchaek-kit.js';
import {rings,arm} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {heels} from './north-pedestrian.js';

export const skin=0xe5ae8c;
const hair=0x271f1d,denim=0x292d3c;
export const coats=[0xc9222b,0x333445,0xa52f3e,0x2b5263,0x966379,0x5f6257,0xb64c44];
const trim=[0x8b2530,0x292736,0x76212b,0x213e4b,0x684257,0x414640,0x7e362c];
export function dress(k,style,close){
  const c=coats[style],d=trim[style];
  const hem=style===1||style===5 ? .79 : .694;
  const body=[
    [0,hem,0,.196,.151],[0,.827,0,.199,.15,d],[0,1.042,.022,.161,.133,c],
    [0,1.266,.023,.194,.142,c],[0,1.331,.027,.183,.105,c],
    [0,1.392,.039,.084,.086,d],[0,1.52,.048,.064,.062,skin]
  ];
  rings(k,body,close?11:6);
  if(close){
    rod(k,[0,.768,.148],[0,1.354,.159],.008,0xe1cdc3);
    for(const s of [-1,1]){
      rod(k,[.084*s,.823,.141],[.151*s,.94,.106],.016,d);
      k.face([0,1.225,.176],[s*.16,1.355,.096],
        [.091*s,1.41,.126],[0,1.364,.157],d);
    }
    for(const h of [.773,.977,1.18])k.box(.019,h,.16,.019,.021,.014,0xcab69e);
  }
  for(const s of [-1,1]){
    const x=s*.098,z=s*(style%2?.084:-.075);
    if(close){
      heels(frame(k,[x,0,z],90-6*s),[0,0,0]);
      rings(k,[[x,.096,z,.066,.073],[x,.14,z,.083,.085,denim],
        [x,.46,z*.58+.029,.087,.093,denim],[x*.85,.857,0,.097,.117,denim]],8);
    }else{
      k.box(x,.424,z*.41,.152,.724,.164,denim);
      k.box(x,.046,z*.47+.031,.136,.092,.249,0x272123);
    }
  }
}

export function profile(p,i){
  const q=frame(p,[0,1.529,.052],(i%3-1)*13,.127);
  rings(q,[[0,-.116,.022,.043,.052],[0,.022,.008,.108,.107,skin],
    [0,.077,-.013,.114,.119,hair],[0,.14,-.028,.066,.077,hair]],7);
  q.box(0,-.001,-.061,.191,.153,.126,hair);
  for(const s of [-1,1])q.box(.044*s,-.012,.094,.026,.012,.011,hair);
  if(i%3===0){
    q.box(0,.102,.074,.236,.04,.171,0x33445c);
  }else if(i%3===2)q.box(0,.035,-.161,.113,.113,.1,0x2d211f);
}

export function satchel(p,s){
  const x=s*.319;
  for(const d of [-1,1])rod(p,[x,.631,.12+d*.111],[s*.298,.822,.12],.013,0x714331);
  p.box(x,.488,.12,.12,.308,.337,0x834636);
  p.box(x,.585,.12,.145,.098,.34,0xb07050);
  p.box(x+s*.076,.531,.12,.017,.081,.057,0xefbe68);
}

export function partner(k,i){
  portrait(k,skin,i);
  if(i===1){
    rings(k,[[0,.036,-.026,.095,.103],[0,.082,-.026,.116,.121,hair],
      [0,.131,-.031,.089,.097,0x231c1e],[0,.156,-.044,.043,.046,hair]],12);
    const comb=frame(k,[-.102,.062,.004],-76,0,.24);
    comb.box(0,0,0,.062,.011,.009,0xb58862);
    comb.box(.023,.008,.002,.014,.019,.009,0xd2b693);
  }
}
export function otherHand(p,i){
  arm(p,[-.174,1.302,.035],i?[-.298,.822,.12]:[-.237,1.109,.333],-1,coats[i],skin);
  if(i)satchel(p,-1);
}
