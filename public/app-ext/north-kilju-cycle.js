// A utility bicycle. The rear rack carries a parcel tied down with
// string. The fork and the two brakes stay still as each wheel turns.
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
const {cos,sin,PI}=Math,black=0x1e2022,iron=0x5c5f5b,rim=0xb7bdb4;
const both=[-1,1],tau=2*PI;
export const R=.342,axle=.529,hub=-.066,crank=.319,arm=.163;
function hoop(k,x,y,z,r,w,d,col,n){
  const p=(i,j,t)=>[x+(r+j)*cos(tau*i/n),y+(r+j)*sin(tau*i/n),z+t];
  for(let i=0;i<n;i++){
    k.face(p(i,w,d),p(i+1,w,d),p(i+1,w,-d),p(i,w,-d),col);
    for(const t of [-d,d]) k.face(p(i,-w,t),p(i+1,-w,t),p(i+1,w,t),p(i,w,t),col);
  }
}
function wheel(k){
  hoop(k,0,0,0,R-.019,.019,.019,black,24);
  hoop(k,0,0,0,R-.043,.006,.015,rim,24);
  rod(k,[0,0,-.051],[0,0,.051],.024,iron);
  for(let i=0;i<14;i++){
    const t=i*tau/14;
    rod(k,[0,0,i%2?.024:-.024],[.305*cos(t),.305*sin(t),0],.00147,rim);
  }
  k.box(.234,0,0,.047,.026,.014,0xe4a534);
}
export function bicycle(k,part,second,bag,paint=second?0x394c49:0x4f3632){
  const joint=[hub,crank,0],seat=[-.171,.817,0],neck=[.397,.893,0];
  rod(k,joint,seat,.018,paint);
  rod(k,joint,[.43,.741,0],.017,paint);
  rod(k,seat,second?[.429,.768,0]:neck,.016,paint);
  rod(k,[.43,.727,0],neck,.022,paint);
  rod(k,seat,[-.191,.917,0],.014,rim);
  rings(k,[[-.17,.892,0,.092,.068],[-.171,.913,0,.126,.086,black],
    [-.165,.943,0,.105,.081,0x483b32]],10);
  rod(k,neck,[.384,1.046,0],.013,rim);
  rod(k,[.384,1.046,-.177],[.384,1.046,.177],.012,rim);
  for(const s of both){
    const rear=[-axle,R,s*.056],front=[axle,R,s*.054];
    rod(k,rear,[hub,crank,s*.044],.011,paint);rod(k,rear,seat,.009,paint);
    rod(k,front,[.434,.702,s*.039],.012,paint);
    rod(k,[.434,.702,s*.039],[.43,.739,0],.014,paint);
    rod(k,rear,[-.608,.742,s*.061],.008,iron);
    rod(k,[-.72,.742,s*.066],[-.244,.742,s*.066],.008,iron);
    rod(k,[.384,1.046,.177*s],[.334,1.084,.231*s],.011,rim);
    rod(k,[.334,1.084,.228*s],[.237,1.084,.26*s],.015,black);
    rod(k,[.316,1.048,.205*s],[.247,1.043,.247*s],.004,iron);
    for(let i=0;i<12;i++){
      const angle=t=>(s===1?.124:.214)+2.771*t/12;
      const p=(j,a)=>[s*axle+.372*cos(angle(j)),R+.372*sin(angle(j)),a];
      k.face(p(i,-.036),p(i+1,-.036),p(i+1,.036),p(i,.036),paint);
    }
    rod(k,[hub,crank+.097*s,.061],[-axle,R+.034*s,.061],.004,iron);
  }
  k.box(-.476,.745,0,.433,.024,.146,iron);
  k.box(-.743,.721,0,.042,.066,.086,0xb9342d);
  if(second){
    k.box(-.504,.857,0,.344,.196,.348,0xaf864f);
    k.box(-.504,.938,0,.351,.053,.358,0xd8af73);
    for(const s of both)k.box(-.504+s*.114,.859,0,.017,.221,.366,0x6f5340);
    k.box(-.504,.969,.041,.36,.011,.013,0xe3c89a);
  }else{
    k.box(.58,.874,0,.187,.021,.298,0x63645e);
    for(const s of both){
      for(let j=0;j<4;j++){
        const x=.479+.069*j;
        rod(k,[x,.89,.141*s],[x+.022,.999,.161*s],.004,iron);
      }
      rod(k,[.475,.999,.161*s],[.714,.999,.161*s],.007,iron);
      const x=s<0?.475:.714;
      rod(k,[x,.999,-.161],[x,.999,.161],.007,iron);
    }
    rings(k,[[.579,.886,0,.079,.09],[.585,.944,0,.094,.135,bag?.base??0x918573],
      [.587,1.049,0,.085,.105,bag?.body??0x7d7763],[.606,1.063,0,.057,.061,bag?.knot??0x6d6a5a]],8);
  }
  for(const s of both){part('rim'+s);wheel(k);}
  part('pedals');
  hoop(k,0,0,.063,.091,.012,.006,iron,16);
  for(const s of both)rod(k,[0,0,s*.072],[arm*s,0,s*.099],.011,rim);
}
