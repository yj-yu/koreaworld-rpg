// A fictitious yard number. Leave a gap under each joint in
// the tail boards. The small blue plates repeat the same digits.
const strokes=['abged','abgcd','abc','fgbc'];
const paint=[
  [0,4,3.1,.7],[1.44,2,.64,3.27],[1.44,-2,.64,3.27],
  [0,-4,3.1,.7],[-1.44,-2,.64,3.27],[-1.44,2,.64,3.27],[0,0,2.83,.73]
];
function serial(k,x,y,unit,large=false){
  const direction=x<0?1:-1;
  for(let i=0;i<4;i++){
    const centre=(i-1.5)*4.62+(i>1?.47:-.47);
    for(const ch of strokes[i]){
      const [dx,dy,w,h]=paint[ch.charCodeAt(0)-97];
      const a=y+unit*(dy-h/2),b=a+unit*h;
      const v=d=>direction*(centre+dx+d)*unit;
      const point=(z,r)=>[x,r,v(z)];
      function swipe(lo,hi){
        if(hi-lo<.0008)return;
        const tone=large&&i%2?0xb4b5a0:0xd1d2bc;
        k.face(point(-w/2,lo),point(w/2,lo),point(w/2,hi),point(-w/2,hi),tone,null,large?.72:.96);
      }
      if(large)for(let j=0;j<4;j++){
        const row=1.34+j*.157;
        swipe(Math.max(a,row-.068),Math.min(b,row+.068));
      }
      else swipe(a,b);
    }
  }
}

export function* fleet(k,tail){
  serial(k,tail-.056,1.605,.04,true);
  serial(k,tail+.05,1.04,.012);
  serial(k,3.581,.689,.012);
  yield;
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const mid=tail+.714+1.267*j;
      for(let i=0;i<14;i++){
        const seed=i*9+j*13+s;
        const x=mid+.481*Math.sin(3.74*seed),y=1.553+.143*Math.sin(.74*seed);
        const w=.007+.04*Math.cos(seed)**2,h=.003+.005*Math.sin(seed)**2;
        const z=1.188*s;
        k.face([x-w,y,z],[x+w,y-.003,z],[x+w*.26,y+h,z],null,i%3?0x7b806f:0x78523f);
      }
      const z=s*1.216;
      for(let i=0;i<7;i++){
        const x=mid+.436*Math.cos(i*3+s+7*j);
        k.face([x-.072,1.928,z],[x+.093,1.923,z],[x+.005,1.931,z],null,0xa79c83);
      }
    }
    yield;
  }
}
