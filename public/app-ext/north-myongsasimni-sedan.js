import {sides,steel,trim} from './north-myongsasimni-enamel.js';
import {wheels} from './north-myongsasimni-alloy.js';
import {rod} from './north-moorings.js';

const black=0x1d2229,rubber=0x17191b,body=0x2b2e35,gloss=0x464a52;
const tint=0x354654,chrome=0xb7bcc0;
function skin(k,d){
  // Half stations for the rounded nose, bonnet, windscreen and roof.
  const profile=[[-2.519,.474,.776,black],[-2.423,.946,.881,gloss],
    [-2.054,1.018,.887,black],[-1.391,1.487,.744,tint],
    [-1.14,1.544,.719,gloss],[-.628,1.579,.702,body],
    [.104,1.553,.712,body],[.435,1.486,.759,gloss],
    [1.183,.994,.873,0x567080],[1.702,.956,.875,gloss],
    [2.231,.877,.843,body],[2.476,.713,.773,gloss],[2.552,.514,.746,black]];
  let prev;
  for(const [x,y,z,c] of profile){
    const row=[[x,y,0],[x,y-.009,z*.812*d],[x,y-.056,z*d]];
    if(prev)for(let i=0;i<2;i++)k.face(prev[i],prev[i+1],row[i+1],row[i],c,null,.83);
    if(prev&&x>=-1.391&&x<=1.183){
      const q=([u,h])=>[u,h-.019,d*(.889-.281*(h-.981))];
      k.face(prev[2],row[2],q(row[2]),q(prev[2]),chrome);
    }
    prev=row;
  }
  const pane=(x,y)=>[x,y,d*(.889-.281*(y-.962))];
  const frame=[[-2.054,.962],[-1.391,1.431],[-1.14,1.488],[-.628,1.523],
    [.104,1.497],[.435,1.43],[1.183,.938]];
  for(let i=1;i<frame.length;i++){
    const [x,y]=frame[i-1],[u,v]=frame[i];
    k.face(pane(x,.905),pane(u,.905),pane(u,v),pane(x,y),black);
    rod(k,pane(x,y),pane(u,v),.019,chrome);
  }
  for(const [x,u,a,b,h]of [[-1.864,-.556,-1.282,-.588,1.435],
    [-.468,.312,-.485,.306,1.465],[.329,1.045,.338,.42,1.403]]){
    const p=(x,y)=>[x,y,pane(x,y)[2]+.023*d];
    k.face(p(x,.969),p(u,.969),p(u+(b-u)*.6,.969+(h-.969)*.6),
      p(x+(a-x)*.6,.969+(h-.969)*.6),tint,null,.583);
    k.face(p(x+(a-x)*.6,.969+(h-.969)*.6),p(u+(b-u)*.6,.969+(h-.969)*.6),
      p(b,h),p(a,h),0x5a737f,null,.895);
  }
  rod(k,pane(-2.053,.939),pane(1.193,.939),.023,chrome);
  k.box(.881,1.048,d*.947,.182,.075,.176,black);
  k.box(.844,1.096,d*1.041,.191,.136,.184,body);
  k.box(.749,1.097,d*1.041,.012,.089,.153,steel);
}

function flank(k,d){
  const arch=(x,i,r)=>[x+r*Math.cos(i*Math.PI/10),.353+r*Math.sin(i*Math.PI/10),d*.947];
  const belt=x=>[x,.824,d*.92];
  const xs=[-2.438,2.423],axles=[-1.554,1.531];
  for(const x of axles){
    for(let i=0;i<10;i++){
      const a=arch(x,i,.408),b=arch(x,i+1,.408);
      k.face(a,b,belt(b[0]),belt(a[0]),body,null,.835);
      k.face(arch(x,i,.384),arch(x,i+1,.384),b,a,black);
      k.face(arch(x,i,.384),arch(x,i+1,.384),[b[0],b[1],d*.621],[a[0],a[1],d*.621],rubber);
    }
  }
  for(const [x,b]of [[xs[0],-1.962],[-1.146,1.123],[1.939,xs[1]]]){
    k.face([x,.244,d*.941],[b,.244,d*.941],belt(b),belt(x),body,null,.66);
    k.box((x+b)*.5,.287,d*.934,b-x,.071,.051,black);
    k.box((x+b)*.5,.331,d*.949,b-x,.022,.022,chrome);
  }
  const rim=[[-2.438,.893,.869],[-2.054,.962,.887],[1.183,.938,.873],
    [1.702,.9,.875],[2.231,.821,.843],[2.433,.731,.801]];
  for(let i=1;i<rim.length;i++){
    const [x,h,a]=rim[i-1],[u,t,b]=rim[i];
    k.face(belt(x),belt(u),[u,t,b*d],[x,h,a*d],gloss);
  }
  for(const x of [-.53,1.035]){
    rod(k,[x,.327,.955*d],[x,.851,.925*d],.009,rubber);
    rod(k,[x,.851,.925*d],[x,.943,.899*d],.009,rubber);
  }
  for(const x of [-1.046,-.393]){
    k.box(x,.806,d*.94,.169,.031,.036,steel);
    k.box(x,.756,d*.924,.177,.016,.027,black);
  }
  for(const s of sides){
    const x=s*2.439;
    k.box(x,.398,d*.552,.181,.323,.648,black);
    k.box(x,.336,d*.585,.187,.051,.683,chrome);
  }
  function head(a,b,v,w,c,depth=0){
    const at=(x,y)=>[2.562-.073*x+depth,y-.034*x,d*(.431+.466*x)];
    k.face(at(a,v),at(b,v),at(b,w),at(a,w),c,null,.793);
  }
  k.box(2.426,.601,d*.668,.114,.227,.482,black);
  head(0,1,.52,.767,rubber);
  head(.036,.893,.556,.746,steel,.018);
  head(.068,.812,.597,.715,trim,.032);
  head(.806,.944,.563,.726,0xe28f39,.039);
  for(let j=0;j<3;j++)head(.164+j*.226,.193+j*.226,.604,.711,0xc9c7c2,.047);
  k.face([2.234,.821,d*.841],[2.432,.743,d*.914],[2.486,.682,d*.759],
    [2.234,.858,d*.732],gloss);
  k.face([2.435,.721,d*.912],[2.484,.722,d*.857],[2.464,.489,d*.867],
    [2.435,.473,d*.921],steel);
  k.face([-2.431,.891,d*.91],[-2.041,.958,d*.897],[-2.012,.871,d*.92],
    [-2.445,.811,d*.921],body);
  k.box(-2.507,.688,d*.628,.039,.112,.391,0x81241c);
  rod(k,[1.183,1.019,d*.631],[1.061,1.102,d*.163],.012,rubber);
  rod(k,[1.138,1.05,d*.766],[1.067,1.091,d*.101],.014,rubber);
  k.box(-2.454,.733,d*.658,.108,.219,.454,0xab3023);
  k.box(-2.497,.762,d*.621,.083,.052,.341,0xf9c49b);
}
export function* sedan(k,block){
  const x=-6.878,v=22.664;
  k.place(x,.162,v,0);
  k.box(0,.014,0,4.86,.018,1.775,0x57534d);
  k.box(0,.233,0,3.424,.075,1.252,black);
  k.box(0,.514,0,4.921,.583,1.306,rubber);
  for(const d of sides){
    skin(k,d);
    flank(k,d);
    k.box(d*2.489,.408,0,.121,.364,1.533,black);
    k.box(d*2.561,.41,0,.022,.141,.463,0x304b6a);
    k.box(d*2.574,.422,.046,.012,.031,.281,steel);
    yield;
  }
  k.box(2.509,.631,0,.072,.238,.895,chrome);
  k.box(2.55,.308,0,.026,.081,.983,rubber);
  for(const d of sides){
    k.box(2.532,.332,.713*d,.063,.078,.226,0xb7b7ac);
    k.box(2.535,.492,d*.584,.036,.027,.574,chrome);
    k.box(-2.487,.877,.664*d,.027,.016,.374,0xe3805c);
    k.box(-2.506,.216,d*.632,.156,.071,.134,0x5b5e65);
    k.box(-2.589,.218,d*.632,.017,.046,.094,rubber);
  }
  for(let j=-2;j<=2;j++)k.box(2.551,.631+j*.042,0,.017,.024,.868,black);
  k.box(-2.485,.698,0,.041,.292,1.23,body);
  k.box(-2.518,.737,0,.02,.049,1.456,chrome);
  yield* wheels(k);
  k.place(0,0,0,0);
  block(x,0,v,5.109,1.956,1.759);
}
