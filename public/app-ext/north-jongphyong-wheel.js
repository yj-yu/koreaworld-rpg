import {rod} from './north-moorings.js';
const {sin,cos,PI}=Math;
export const chrome=0xd5d8d6,steel=0x879292,blue=0x14283f,rubber=0x20232a;
const rim=0xf0ead9,dim=0x52585b;

// The tyre, rim, drive covers and brake drums share a transverse axis.
export function lathe(q,x,y,profile,n=16,start=0,span=2*PI){
  for(let i=0;i<n;i++){
    const a=start+span*i/n,b=start+span*(i+1)/n;
    const p=([z,r],t)=>[x+cos(t)*r,y+sin(t)*r,z];
    for(let j=1;j<profile.length;j++){
      const l=profile[j-1],r=profile[j],col=l[2];
      if(!l[1])q.face(p(l,a),p(r,b),p(r,a),null,col);
      else if(!r[1])q.face(p(l,a),p(l,b),p(r,a),null,col);
      else q.face(p(l,a),p(l,b),p(r,b),p(r,a),col,null,.929);
    }
  }
}
export function* wheel(q,x,back){
  const y=.293,z=back?.046:.038;
  lathe(q,x,y,[
    [-z,.241,0x242320],[-z,.272,0x353534],[-z*.6,.288,0x252529],
    [0,.294,0x28292c],[z*.6,.288,0x353534],[z,.272,0x262627],
    [z,.241,0x373431],[z*.62,.224,dim],[-z*.62,.224,0x383735],[-z,.241]
  ],28);
  yield;
  lathe(q,x,y,[[-.022,.218,dim],[-.028,.239,chrome],[.028,.239,rim],
    [.023,.217,steel],[-.022,.218]],28);
  lathe(q,x,y,[[-.058,0,dim],[-.058,.04,steel],[-.045,.061,chrome],
    [.045,.061,steel],[.058,.04,dim],[.058,0]],14);
  lathe(q,x,y,[[-.111,0,rim],[-.111,.014,chrome],[.111,.014,rim],[.111,0]],8);
  yield;
  for(const s of [-1,1]){
    for(let i=0;i<16;i++){
      const a=PI*(i/8+s/32),b=a+(i%2?.798:-.798);
      rod(q,[x+cos(b)*.057,y+sin(b)*.057,s*.039],
        [x+cos(a)*.223,y+sin(a)*.223,s*.006],.00194,i%2?chrome:steel);
    }
    yield;
  }
  const sheet=back?blue:chrome;
  lathe(q,x,y,[[-.062,.308,steel],[-.062,.323,sheet],
    [-.038,.343,sheet],[.038,.343,sheet],[.062,.323,steel],
    [.062,.308,dim],[-.062,.308]],16,back?.066:.418,back?2.664:2.309);
  for(const s of [-1,1]){
    const z=s*.061;
    rod(q,[x,y,z],[x+(back?.286:-.254),.475,z],.0064,steel);
    if(!back)rod(q,[x,y,z],[x+.254,.48,z],.0054,chrome);
  }
  yield;
}
