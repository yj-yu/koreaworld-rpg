import {sides,trim,grey,ink,steel,support,pierX,blue} from './north-myongsasimni-enamel.js';
import {lamp,slats,panes,band} from './north-myongsasimni-finish.js';
import {rod} from './north-moorings.js';

function frame(k,x,v){
  k.box(x,.627,v,.773,.991,.854,grey);
  k.box(x,1.215,v,.683,.184,.728,blue);
  k.box(x,7.683,v,.914,.227,.913,steel);
  for(const d of sides){
    rod(k,[x,6.533,v],[x+3.028*d,8.432,v],.116,trim);
    rod(k,[x,7.587,v],[x,8.461,v+3.789*d],.128,grey);
  }
}
function girder(k,x,z,n){
  const a=z< -55?-60.174:z-2.943;
  k.box(x,8.384,z,19.293,.36,.312,grey);
  k.box(x,8.181,z,19.312,.085,.748,steel);
  for(let j=0;j<3;j++){
    const q=x+6.427*(j-1);
    k.box(q,8.472,a,2.525,.279,.388,grey);
    k.face([q-1.116,8.318,a-.134],[q+1.116,8.318,a-.134],
      [q+1.116,8.318,a+.134],[q-1.116,8.318,a+.134],0xfff9e3,lamp);
  }
  if(!n)return;
  for(const d of sides){
    const u=x+d*2.317;
    k.box(u,7.323,z,.032,1.676,.039,ink);
  }
  k.box(x,6.331,z,5.537,.843,.148,trim);
  for(const d of sides){
    k.place(x,6.331,z,d>0?0:180);
    k.front(0,0,.089,5.474,.792,0xffffff,band);
  }
  k.place(0,0,0,0);
}
export function* trusses(k){
  k.place(0,0,0,0);
  for(let i=-7;i<=7;i++){
    const x=i*19.319;
    for(const v of support){
      if(v>-14&&Math.abs(x)<41)continue;
      girder(k,x,v,i%3===0);
    }
    for(const d of sides)k.box(x,8.712,-32.19+d*29.832,19.326,.391,.317,steel);
    yield;
  }
  for(const d of sides){
    for(let j=0;j<8;j++){
      const x=pierX(j)*d;
      for(const z of support){
        if(z>-14&&Math.abs(x)<45)continue;
        frame(k,x,z);
      }
      k.box(x,8.526,-32.637,.348,.411,58.526,steel);
      yield;
    }
  }
  const rear=-52.871;
  for(const d of sides){
    k.place(-3.45+d*37.622,0,(rear+13.524)*.5,-d*90);
    for(let j=0;j<10;j++){
      const u=-29.741+6.62*j;
      k.front(u,14.616,.048,6.579,7.409,0xd9ecf1,panes);
      k.front(u,19.117,.049,6.594,1.535,trim,slats);
      k.box(u+3.293,14.589,.146,.141,8.106,.264,trim);
    }
    yield;
  }
  k.place(-3.45,0,rear,180);
  for(let i=0;i<12;i++){
    const x=(i-5.5)*6.233;
    k.front(x,14.232,.134,6.217,8.107,0xc4ddea,panes);
    k.box(x-3.11,14.204,.28,.168,8.327,.342,trim);
    k.front(x,19.111,.14,6.224,1.552,0xf9f9ee,slats);
    k.front(x,9.994,.14,6.222,.939,blue);
    if(i%4===0)yield;
  }
}
