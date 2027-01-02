import {shaft} from './north-pegae-tube.js';
import {deep,hot,paint,pearl,rim,ink} from './north-sokhyon-paint.js';

export function cap(k,gl){
  // Round the corners past the rear door. Rear window set in rubber.
  for(const f of [-1,1]){
    const ends=[[1.241,-5.316],[1.186,-5.546],[1.049,-5.646],[.918,-5.66]];
    for(let j=0;j<ends.length-1;j++){
      const [z,x]=ends[j],[Z,X]=ends[j+1];
      const bands=[[.253,hot],[.677,paint],[1.257,hot],[1.398,paint],[1.545,ink],[2.832,paint],[2.98]];
      for(let i=0;i<bands.length-1;i++){
        const [l,col]=bands[i],h=bands[i+1][0];
        k.face([x,l,z*f],[x,h,z*f],[X,h,Z*f],[X,l,Z*f],col);
      }
    }
    k.box(-5.643,.929,f*1.027,.055,.546,.171,deep);
    for(const [i,col] of [0xf0ae14,hot,0xee3b2f,pearl].entries()){
      k.box(-5.68,1.108-i*.123,f*1.022,.037,.094,.124,col);
    }
    k.box(-5.644,2.709,.991*f,.064,.08,.139,hot);
    shaft(k,[-5.624,2.091,.682*f],[-5.747,2.16,.682*f],.113,ink,9,.102,true);
    shaft(k,[-5.737,2.15,.682*f],[-5.692,3.021,.658*f],.013,deep);
  }
  k.box(-5.572,.465,0,.165,.422,1.861,hot);
  k.box(-5.576,.984,0,.163,.632,1.845,paint);
  k.box(-5.584,1.332,0,.149,.139,1.85,hot);
  k.box(-5.584,1.489,0,.149,.185,1.86,paint);
  k.box(-5.602,2.813,0,.106,.321,1.858,ink);
  gl.face([-5.643,1.568,-.946],[-5.643,1.568,.946],[-5.643,2.658,.946],[-5.643,2.658,-.946],0x3b5f6d);
  k.box(-5.669,.928,0,.029,.352,1.293,ink);
  for(let j=-3;j<=3;j++)k.box(-5.691,.93+.047*j,0,.036,.025,1.266,pearl);
  k.box(-5.675,.51,0,.032,.164,.42,pearl);
  k.box(-5.697,.508,0,.026,.112,.368,0xb6c3c6);
  k.box(-.132,2.992,0,10.87,.178,2.388,paint);
  k.box(-.058,3.093,0,10.583,.098,2.081,0xcccfc7);
  k.box(-.155,3.217,0,4.637,.191,1.599,ink);
  k.box(-.138,3.351,0,4.411,.108,1.471,rim);
  for(let j=-10;j<=10;j++){
    k.box(j*.187,3.406,0,.063,.023,1.31,0x637578);
  }
}
