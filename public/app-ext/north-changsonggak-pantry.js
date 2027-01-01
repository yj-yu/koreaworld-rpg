import {frame} from './north-kimchaek-kit.js';
import {pan,roll} from './north-changsonggak-bread.js';

// Rows of small glass jars with pale labels and alternating lids.
function jar(k,x,h,z,n){
  const jam=[0x762328,0xbb5c21,0x832d23,0x5d2518][n%4];
  const cap=n%3?0xc33627:0xf2e4b5;
  const paper=n%3?0xe5c778:0xe8e0c9;
  for(let j=0;j<8;j++){
    const pt=(y,r,i)=>{
      const a=(j+i)*Math.PI/4;
      return [x+r*Math.cos(a),h+y,z-r*Math.sin(a)];
    };
    const band=(b,t,w,d,c)=>k.face(pt(b,w,0),pt(b,w,1),pt(t,d,1),pt(t,d,0),c);
    band(0,.097,.045,.045,jam);
    band(.097,.114,.045,.037,0xdfb591);
    band(.114,.132,.042,.042,cap);
    k.face([x,h+.132,z],pt(.132,.042,0),pt(.132,.042,1),null,cap);
    if(j===5||j===6)band(.027,.082,.048,.048,paper);
  }
  k.face([x-.016,h+.038,z+.047],[x+.017,h+.038,z+.047],
    [x+.012,h+.059,z+.049],[x-.012,h+.059,z+.049],jam);
}
export function* stock(k){
  for(const s of [-1,1]){
    const x=1.023*s;
    const f=frame(k,[x,.923,.647]);
    pan(f,1.043,.528);
    if(s>0){
      for(let j=0;j<3;j++){
        for(let i=0;i<7;i++)jar(f,(i-3)*.139,.014,(j-1)*.168,i+2*j);
        yield;
      }
    }else{
      for(let i=0;i<4;i++){
        for(let j=0;j<5;j++)roll(f,(j-2)*.188,.014,(i-1.5)*.117,(i+j)%4===1);
        yield;
      }
    }
    for(const u of [x-.508,x+.508]){
      f.box(u-x,.157,-.243,.025,.284,.024,0x97a9ab);
      f.box(u-x,.117,.248,.025,.211,.023,0x97a9ab);
    }
    const a=[-.506,.296,-.241],b=[.506,.296,-.241];
    const c=[.506,.217,.253],d=[-.506,.217,.253];
    for(const [p,q]of [[a,d],[b,c]]){
      const down=([x,y,z])=>[x,y-.015,z];
      f.face(p,q,down(q),down(p),0xacc2c5);
    }
    f.box(0,.299,-.241,1.038,.024,.027,0xcedeec);
    f.box(0,.221,.251,1.038,.021,.025,0xe5e4d4);
  }
}
