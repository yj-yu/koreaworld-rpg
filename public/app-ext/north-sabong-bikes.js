// Steel roadsters at the windows. Each axle sits on a sample of
// the same paving triangles the player and the side stand touch.
import {wheel,carrier,steel,iron} from './north-insam-wheels.js';
import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const sides=[-1,1],brown=0x573e35;
function triangle(k,paint,bar){
  const tube=(p,q,r,c=paint)=>rod(k,p,q,r,c);
  const stem=[.35,.816,0],seat=[-.184,.802,0],pedal=[-.031,.283,0];
  tube(pedal,seat,.024);
  tube(seat,[-.216,.913,0],.015,steel);
  tube(stem,[.411,.632,0],.026);
  tube(pedal,[.402,.664,0],.025);
  if(bar)tube(seat,stem,.022);
  else{
    const joint=[.084,.479,0];
    tube([-.085,.448,0],joint,.018);
    tube(joint,[.363,.774,0],.018);
  }
  tube(stem,[.303,1.008,0],.014,steel);
  for(const d of sides){
    const hub=[-.536,.341,d*.056];
    tube(hub,[-.182,.798,.014*d],.012);
    tube(hub,[-.031,.292,.046*d],.011);
    tube(hub,[-.69,.77,.077*d],.009,iron);
    tube([.536,.341,.057*d],[.448,.486,.046*d],.014);
    tube([.448,.486,.046*d],[.388,.668,.012*d],.018);
    tube([.305,1,.003*d],[.261,1.069,.184*d],.014,steel);
    tube([.261,1.069,.184*d],[.141,1.049,.237*d],.017,brown);
    const x=-.033+d*.146;
    tube([-.032,.286,.091*d],[x,.282,.091*d],.012,steel);
    k.box(x,.282,.135*d,.073,.034,.11,iron);
    k.box(x,.282,.192*d,.042,.017,.009,0xe6a435);
    tube([-.724,.768,.068*d],[-.324,.768,.068*d],.011,iron);
    tube([-.321,.768,.068*d],[-.171,.744,.023*d],.01,steel);
  }
  k.box(-.276,.306,.067,.558,.092,.027,paint);
  k.box(-.27,.326,.083,.489,.013,.006,0xccb991);
  k.box(-.028,.296,.072,.144,.142,.039,paint);
  k.box(-.237,.894,0,.17,.063,.173,brown);
  k.box(-.129,.909,0,.138,.031,.079,brown);
  for(let i=0;i<4;i++)k.box(-.703+i*.122,.768,0,.021,.019,.142,iron);
  tube([-.86,.458,0],[-.716,.767,0],.009,steel);
  k.box(-.854,.47,0,.03,.07,.077,0xd24736);
  tube([-.138,.294,-.029],[-.257,.031,-.257],.011,steel);
}

function parcels(k,n){
  const a=n===0?0x3c4a5b:0x8c5a43,band=0xc9b585;
  k.box(-.56,.873,0,.342,.195,.284,a);
  k.box(-.56,.969,0,.351,.06,.302,a);
  for(const d of sides)k.box(-.56+d*.096,.89,0,.018,.228,.311,band);
  if(n===0){
    k.box(.647,.956,.011,.175,.29,.225,0xd3be92);
    for(const d of sides)k.box(.657+d*.058,1.161,0,.014,.134,.016,band);
    k.box(.657,1.226,0,.128,.018,.02,band);
  }
}
export function* bicycles(k,block,west,east){
  const entries=[
    [-20.79,11.832,63,0x2b4641],[-19.68,11.961,69,0x583639],
    [-18.58,12.034,56,0x293d50],[8.265,11.457,152,0x82332e],
    [-9.746,-36.54,-52,0x315268],[-11.212,-36.556,-66,0x333331]
  ];
  let i=0;
  for(const [x,z,t,col] of entries){
    const a=t*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const read=z>0?west:east;
    const at=d=>read(x+d*c,z+d*s),p=at(-.536),q=at(.536),h=(p+q)*.5;
    const kit=frame(k,[x,h,z],t,.116,Math.atan((q-p)/1.072));
    block(x-.078*s,h,z+.078*c,1.814,.551,1.207,t);
    for(const d of sides){wheel(kit,d);yield;}
    triangle(kit,col,i%3!==2);
    if(i!==1&&i!==5)carrier(kit);
    if(i%2===0)parcels(kit,i);
    i++;
    yield;
  }
}
