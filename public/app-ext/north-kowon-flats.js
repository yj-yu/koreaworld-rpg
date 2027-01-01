import {floor,pitch} from './north-kowon-row.js';

// Solid balcony parapets alternate with narrow stair lights.
// One long back wall leaves room for laundry and vegetable plots.
export function recessed(i,b){
  return i===2?b===0||b===4:i===3?b%4===1:b%5===1||b%5===4;
}
export function flats(m,a,i,chalk){
  const {x,z,front,w,d,n,bays,span}=a;
  const edge=x-w*.5,paper=0xd5d0c7;
  const outer=front+.223,back=z-d*.5-.217;
  for(let j=0;j<n;j++){
    const h=floor+j*pitch;
    for(let b=0;b<bays;b++){
      const u=edge+(b+.5)*span,open=recessed(i,b);
      const tint=(b*2+j*3+i)%7===0?0x747c7d:0x4c565e;
      if(open){
        m.face([[u-span*.483,h,outer-.043],[u+span*.483,h,outer-.043],
          [u+span*.483,h+pitch,outer-.043],[u-span*.483,h+pitch,outer-.043]],0x908980);
        m.pane(u,h+.24,outer,2.024,1.984,tint);
        m.rail(u,h+.115,front+.937,span,.905,.147,paper);
        m.rail(u,h-.083,front+.644,span+.086,.191,1.099,chalk);
      }else{
        const narrow=b%6===2;
        m.pane(u,h+(narrow?.466:.737),outer,narrow?.879:1.745,narrow?1.944:1.424,tint);
      }
      m.pane(u,h+.709,back,b%3===1?.971:1.553,1.404,tint,-1);
    }
  }
  for(let b=0;b<bays;b++){
    const u=edge+(b+.5)*span;
    if(recessed(i,b)){
      for(const k of [-1,1]){
        m.block(u+k*span*.484,floor-.034,front+.561,.149,n*pitch+.09,.938,chalk);
      }
      m.block(u,floor+n*pitch-.095,front+.615,span+.165,.253,1.22,paper);
    }
    m.pane(u,1.067,back,1.342,1.263,0x46535a,-1);
  }
}
