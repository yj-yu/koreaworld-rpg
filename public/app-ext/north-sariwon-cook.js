// A street cook works at the iron of the existing jijim shop.
// The green piping follows the serving window photo. The action is inferred.
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {playerFrame,limbs,face,shoes,skin} from './north-sariwon-people.js';
import {cake} from './north-sariwon-counter.js';

const {PI,sin,cos,min,max,floor}=Math;
const cotton=0xfffdf3,apron=0x252530,trim=0x61a155;
const x=-3.925,z=4.007;
const ease=t=>{const f=max(0,min(1,t));return f*f*(3-2*f);};

function uniform(kit){
  shoes(kit);
  rings(kit,[[.01,.462,0,.159,.226],[.006,.493,0,.158,.222,0x23252c],
    [.005,.837,0,.128,.182,0x383a46],[.017,.984,0,.114,.146,apron],
    [.04,1.129,0,.124,.153,cotton],[.051,1.236,0,.136,.18,cotton],
    [.053,1.327,0,.109,.199,cotton],[.062,1.374,0,.097,.134,cotton],
    [.065,1.396,0,.075,.097,cotton]],14);
  rings(kit,[[.048,1.375,0,.069,.067],[.045,1.426,0,.061,.058,skin],
    [.051,1.474,0,.064,.067,skin]],10);
  // The apron falls away from the knees. Pin the binding to the cloth.
  const layers=[
    [.531,.18,.212],[.861,.145,.184],[.978,.147,.168],
    [1.114,.178,.143],[1.203,.191,.12],[1.295,.181,.108]
  ];
  let last;
  for(const [y,u,w]of layers){
    const row=[];
    for(let i=0;i<=8;i++){
      const t=(i-4)*.321;
      row.push([.019+u*cos(t),y+.005*sin(5*t),w*sin(t)]);
    }
    if(last)for(let i=0;i<8;i++){
      kit.face(last[i],row[i],row[i+1],null,apron,null,.845);
      kit.face(last[i],row[i+1],last[i+1],null,i%2?apron:0x2c2a36,null,.86);
    }
    if(y===.978||y===1.295||y===.531){
      for(let j=0;j<8;j++)rod(kit,row[j],row[j+1],.008,trim);
    }
    if(last)for(const j of [0,8])rod(kit,last[j],row[j],.006,trim);
    last=row;
  }
  for(const s of [-1,1]){
    const strap=[.094,1.364,s*.142],neck=[.033,1.387,.113*s];
    rod(kit,[.128,1.264,.094*s],strap,.024,apron);
    rod(kit,strap,neck,.022,apron);
    rod(kit,neck,[-.062,1.229,.142*s],.016,apron);
    rod(kit,[-.065,1.229,.142*s],[-.108,.974,.066*s],.014,apron);
    rod(kit,[.096,.986,.154*s],[-.108,.97,.117*s],.013,apron);
    rod(kit,[-.108,.97,.117*s],[-.128,.97,0],.013,apron);
    rod(kit,[-.123,.97,.01*s],[-.16,.816,.037*s],.014,trim);
  }
  for(let i=0;i<3;i++){
    const p=[.141,.642+.039*i,.119];
    rod(kit,p,[.172,.674+.038*i,.077],.004,cotton);
  }
}

export function* cook(T,kit,groups){
  const body=playerFrame(T,kit,groups,'Cook',[x,0,z]);
  body.joint('Apron',0,0,0);
  uniform(kit);
  yield;
  body.joint('Head',.056,1.414,0);
  face(kit,0);
  const [left,right]=limbs(T,kit,body,1.298,cotton,true);
  body.joint('Bowl',0,0,0);
  kit.barrel(0,0,[[0,.059,0x375d8e],[.015,.065,cotton],[.067,.115,cotton],
    [.079,.124,0x355482],[.086,.128,0xe3d29f],[.086,.114,cotton],[.069,.104,0xf0c574]],13);
  rod(kit,[0,.056,0],[.036,.178,-.077],.008,0x9b6946);
  yield;
  // A shallow slotted turner. Its pivot is the top of the blade.
  body.joint('Turner',0,0,0);
  const steel=0xbcbfb9;
  kit.box(-.071,-.0021,0,.052,.004,.147,steel);
  kit.box(.085,-.0021,0,.022,.004,.141,steel);
  for(let i=-2;i<=2;i++)kit.box(.0145,-.0021,i*.031,.124,.004,.023,steel);
  rod(kit,[-.087,.005,0],[-.277,.086,0],.009,steel);
  rod(kit,[-.261,.076,0],[-.527,.19,0],.019,0x9c4728);
  for(const u of [.332,.508])rod(kit,[-u,u*.426-.04,.021],[-u,u*.426-.04,-.021],.005,steel);
  body.joint('Pancake',0,0,0);
  cake(kit,0,-.0095,0,.123,11,true);
  body.joint('Second',0,0,0);
  cake(kit,1.064,.798,-.121,.099,55);
  yield;
  return joints=>{
    const get=body.start(joints),h=get('Head'),pan=get('Pancake'),b=get('Bowl');
    const turn=get('Turner');
    return (ms,u,v)=>{
      // Slide under the cake, lift and release. Gravity sets the flight
      // time between the height of release and the surface of the iron.
      const time=ms*.001,loop=9.6,round=floor(time/loop),t=time-loop*round;
      const inPan=ease((t-2.45)/.95),up=ease((t-3.38)/.36);
      const duration=.444,age=t-3.74,f=max(0,min(1,age/duration));
      const away=ease((age+.012)/.339),down=ease((age-.313)/1.16);
      const raise=up*(1-away),advance=inPan*(1-away);
      const enter=ease(advance/.339);
      const edge=enter*(1-ease((advance-.478)/.327));
      const bx=.541+.367*advance+.025*sin(time*2)*(1-enter);
      const by=.805+.011*edge+.155*raise+(.069+.009*sin(time*3))*(1-enter);
      const bz=.166-.087*advance+.037*(away-down);
      turn.position.set(bx,by,bz);
      const lean=-.047*(1-enter)-.047*edge-.011*raise;
      turn.rotation.z=lean;
      right(get,bx-.462*cos(lean)-.162*sin(lean),
        by+.162*cos(lean)-.462*sin(lean),bz,lean+.173);
      // Tip the near edge to admit the steel, then level the cake.
      const tilt=ease((inPan-.224)/.197)*(1-ease((inPan-.538)/.253));
      const onBlade=.799+.007*ease((inPan-.254)/.242)+.014*tilt+.155*up;
      const lift=age<0?onBlade:.961-.162*f+4.905*duration**2*f*(1-f);
      pan.position.set(.908,lift+.0095,.079);
      pan.rotation.set((round%2+f)*PI,0,-.104*tilt,'ZXY');
      const breath=sin(time*3.09)*.008;
      left(get,.273,.896+breath,-.159,.24);
      b.position.set(.33,.918+breath,-.166);
      const look=Math.hypot(u-x,v-z)<3?ease((t-5.92)/.772)*ease((8.937-t)/.581):0;
      const glance=max(-.3,min(.995,Math.atan2(v-z,u-x)));
      h.rotation.set(0,-.095-.11*sin(.91*time)-glance*look,-.428+.258*look+.039*raise,'YXZ');
    };
  };
}
