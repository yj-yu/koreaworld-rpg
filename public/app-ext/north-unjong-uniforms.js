// Two different summer uniforms. The blue cuffs reach to the wrist.
import {frame,portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {heels} from './north-pedestrian.js';

const sides=[-1,1],cord=0x41415a;

function blouse(k,skin,col,trim,blue){
  const skirt=blue?0x33354a:0x2b3040;
  for(const n of sides){
    const x=(blue?.126:.112)*n,z=(blue?.029:-.058)*n;
    heels(frame(k,[x,0,z],90-8*n),[0,0,0]);
    rings(k,[[x,.071,z,.043,.047],[x,.133,z,.041,.042,skin],
      [x,.308,z,.071,.065,skin],[n*.103,.451,.029+z,.064,.063,skin],
      [n*.111,.57,z,.083,.081,skin]],8);
  }
  rings(k,[[0,.478,0,.241,.177],[0,.512,0,.238,.175,cord],
    [0,.802,-.018,.219,.159,skirt],[0,.878,-.02,.211,.163,skirt],
    [0,.995,0,.165,.114,skirt],[0,1.014,0,.167,.113,cord]],14);
  rings(k,[[0,1.004,0,.161,.108],[0,1.027,0,.176,.129,trim],
    [0,1.074,.012,.172,.126,col],[0,1.17,.029,.188,.144,col],
    [0,1.254,.032,.202,.15,col],[0,1.33,.016,.204,.128,col],
    [0,1.366,.016,.165,.101,col],[0,1.387,.018,.073,.075,col],
    [0,1.441,.041,.069,.076,skin]],12);
  for(const n of sides){
    const point=[.074*n,1.385,.066];
    k.face(point,[0,1.286,.184],[.093*n,1.313,.154],[.126*n,1.374,.084],trim);
    k.face(point,[0,1.402,.099],[0,1.286,.184],null,skin);
    k.face([.157*n,1.084,.079],[.117*n,1.047,.105],[.174*n,1.048,.03],null,trim);
  }
  for(const [v,y]of [[.181,1.262],[.176,1.195],[.158,1.128],[.137,1.063]])
    k.box(0,y,v,.014,.014,.012,blue?0xe4e4d4:0xa5a59e);
  const pin=frame(k,[.107,1.249,.166],-20);
  pin.box(0,0,0,.072,.027,.008,blue?0x454866:0x40677a);
  pin.box(0,.003,.005,.051,.009,.003,0xeadebf);
}

export function* staff(k,part,i,x){
  const blue=i===0,skin=blue?0xcf8e69:0xda9e7b;
  const col=blue?0xacc5e9:0xf6f5e9,trim=blue?0x829dc7:0xcbd4d9;
  part('uniform'+i,[0,0,0]);
  blouse(frame(k,[x,0,0]),skin,col,trim,blue);
  part('head'+i,[x,1.403,.039]);
  const head={face(a,b,c,d,...detail){
    k.face(a,b,c,null,...detail);
    if(d)k.face(a,c,d,null,...detail);
  }};
  portrait(frame(head,[x,1.509,.058],0,-.065),skin,i);
  yield;
  for(const n of sides){
    const tag=i+'_'+n,u=x+n*.198,z=.028;
    part('arm'+tag,[u,1.301,z]);
    rings(k,[[u,.959,z,.048,.051],[u,1.014,z,.06,.062,blue?col:skin],
      [u,1.115,z,.061,.068,blue?col:skin],[u,1.122,z,.084,.084,col],
      [u,1.154,z,.085,.087,trim],[u,1.272,z,.083,.085,col],
      [u,1.33,z,.067,.072,col],[u,1.351,z,.035,.04,col]],8);
    part('wrist'+tag,[0,0,0]);
    rings(k,[[0,-.281,0,.037,.035],[0,-.252,0,.045,.044,blue?trim:skin],
      [0,-.226,0,.046,.046,blue?trim:skin],[0,-.112,0,.059,.058,blue?col:skin],
      [0,-.038,0,.06,.06,blue?col:skin],[0,.037,0,.048,.052,blue?col:skin]],8);
    part('palm'+tag,[0,0,0]);
    rings(k,[[0,-.036,.022,.026,.04],[0,-.011,.027,.044,.068,skin],
      [0,.024,.022,.042,.057,skin],[0,.036,.003,.027,.031,skin]],7);
    k.box(-n*.037,.009,.048,.029,.038,.076,skin);
    for(let j=0;j<3;j++)k.box(.022*(j-1),-.008,.099,.021,.029,.049-.006*Math.abs(j-1),skin);
  }
}
