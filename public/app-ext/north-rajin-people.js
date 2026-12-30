// Anonymous customer and barber. Local +z faces the mirror. The apron
// hangs from the collar over the chair arms and the customer's knees.
import {frame,portrait} from './north-kimchaek-kit.js';
import {heels} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const {cos,sin,PI,max}=Math;
const mint=0xbadfda,pale=0xdcf1ed,shadow=0x84bcb8,slate=0x353d44;
const linen=0xf7f6f1,stitch=0xb7c2cc,ink=0x272530,skin=0xcb8968;
const steel=0xbecac7,black=0x242429,teeth=0x565456;
const both=[-1,1];

function seated(k){
  for(const s of both){
    const x=s*.121;
    heels(frame(k,[x,.166,.594],90-s*6),[0,0,0]);
    rings(k,[[x,.235,.591,.065,.063],[x,.281,.568,.077,.081,slate],
      [x,.519,.434,.091,.091,slate],[x,.572,.396,.084,.093,slate]],7);
    k.box(x,.561,.179,.19,.137,.472,slate);
  }
  // Vary the arc length over the knees, leaving the foot plate visible.
  const n=24;
  let prev;
  for(const [h,axis,w,d,fold,col] of [
    [.701,.118,.393,.632,.031],[.814,.125,.367,.584,.028,mint],
    [.946,.09,.292,.294,.033,pale],[1.04,.046,.235,.164,.021,mint],
    [1.097,.051,.119,.112,.016,pale],[1.121,.059,.082,.097,.003,shadow]
  ]){
    const row=[];
    for(let i=0;i<n;i++){
      const a=-2*PI*i/n,v=sin(a),u=cos(a);
      const drape=fold*(.58*cos(8*a)+.42*sin(11*a));
      const lift=h<.9?max(0,v)**2*(h<.8?.327:.147):0;
      const side=h<.8?.07*u*u:0;
      row.push([(w+drape)*u,h-lift-side-drape,axis+(d+drape)*v]);
    }
    if(prev)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      k.face(prev[i],prev[j],row[j],row[i],col);
    }
    prev=row;
  }
  rings(k,[[0,1.087,.042,.073,.071],[0,1.147,.067,.067,.074,skin],
    [0,1.189,.072,.064,.062,skin]],9);
  for(const s of both){
    rod(k,[0,1.104,-.044],[s*.036,1.026,-.085],.008,stitch);
    rod(k,[0,1.098,-.042],[s*.046,1.098,-.061],.011,pale);
  }
}

function barber(k){
  rings(k,[[0,-.162,0,.238,.17],[0,.063,0,.213,.151,linen],
    [0,.237,.012,.169,.126,0xe3e6ec],[0,.393,.012,.215,.133,linen],
    [0,.472,0,.209,.114,linen],[0,.508,0,.127,.101,linen]],10);
  rings(k,[[0,.473,0,.067,.073],[0,.529,.009,.054,.065,skin],
    [0,.57,.021,.064,.079,skin]],8);
  k.face([0,.312,.166],[.119,.48,.106],[0,.502,.119],[-.119,.48,.106],ink);
  for(const d of both){
    k.face([0,.296,.171],[.146*d,.419,.107],[.071*d,.518,.102],
      [.087*d,.48,.126],0xeceeee);
    k.box(d*.098,.005,.149,.129,.132,.032,0xe4e6e7);
    k.box(d*.098,.072,.158,.127,.017,.041,stitch);
  }
  for(let j=0;j<4;j++)k.box(.026,.331-j*.128,.167,.015,.014,.012,stitch);
}

function tools(k,side){
  if(side>0){
    // Teeth across the back and a short tapered handle.
    k.box(0,.011,0,.012,.023,.196,black);
    for(let j=0;j<13;j++)k.box(0,-.005,.078-j*.009,.009,.027,.004,teeth);
    rod(k,[.018,0,-.068],[.076,-.065,-.1],.024,skin);
    k.box(.013,-.001,-.059,.042,.059,.068,skin);
    k.box(-.007,.012,-.055,.016,.023,.051,0xd99f7c);
  }else{
    // Clipper blade, slide and a thumb along the housing.
    k.box(0,-.006,-.011,.051,.012,.019,steel);
    k.box(0,-.026,-.025,.05,.047,.027,teeth);
    k.box(0,-.084,-.041,.049,.124,.048,0x403e43);
    k.box(0,-.06,-.069,.042,.058,.016,steel);
    for(let j=-3;j<=3;j++)k.box(.0061*j,0,-.004,.0038,.008,.012,0xe8edeb);
    k.box(-.016,-.092,-.044,.079,.08,.066,skin);
    k.box(.021,-.089,-.067,.021,.043,.035,0xd89b7b);
    rod(k,[-.026,-.109,-.064],[-.059,-.141,-.101],.028,skin);
  }
}

export function* figures(k,part){
  part('chair');seated(k);
  yield;
  part('guest');portrait(k,0xb77b60,2);
  yield;
  part('legs');
  for(const d of both){
    const x=.138*d,z=-.662+.041*d;
    heels(frame(k,[x,0,z],90-d*11),[0,0,0]);
    rings(k,[[x,.082,z,.076,.077],[x,.247,z,.078,.072,stitch],
      [x,.417,z+.037,.084,.084,0xe6e8eb],[x,.467,z+.029,.092,.089,linen],
      [.108*d,.783,-.662,.12,.132,linen]],8);
  }
  part('blouse');barber(k);
  yield;
  part('barber');portrait(k,skin,0);
  for(const d of both){
    part('upper'+d);
    rings(k,[[0,-.315,0,.062,.063],[0,-.202,0,.078,.068,0xe6e6eb],
      [0,-.061,0,.089,.088,linen],[0,.027,0,.071,.069,linen],
      [0,.067,0,.033,.034,linen]],7);
    part('fore'+d);
    rings(k,[[0,-.281,0,.033,.033],[0,-.24,0,.036,.035,skin],
      [0,-.238,0,.054,.056,stitch],[0,-.192,0,.062,.064,linen],
      [0,-.037,0,.067,.07,linen],[0,.042,0,.047,.047,stitch]],8);
    part(d>0?'comb':'blade');tools(k,d);
    yield;
  }
}
