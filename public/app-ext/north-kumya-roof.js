// A short roof across the ridge shelters the door in the yellow houses.
// The apartment stair projects through the centre of the upper storey.
const tile=0x9d4536,wood=0x765448,clay=0xb75242;

export function roof(m,x,z,w,d,h,rise,col,cross=false,cap=tile){
  const map=cross?([a,y,b])=>[x-b,y,z+a]:([a,y,b])=>[x+a,y,z+b];
  const fill=(path,c)=>m.face(path.map(map),c);
  for(const dir of [-1,1]){
    const a=dir*w/2,b=dir*d/2,t=h+rise;
    fill([[-a,h,b],[a,h,b],[a,t,0],[-a,t,0]],dir===1?cap:tile);
    fill([[a,h,b],[a,h,-b],[a,t,0]],col);
    fill([[-a,h-.16,b],[a,h-.16,b],[a,h,b],[-a,h,b]],wood);
    fill([[a,h-.16,b],[a,h-.16,-b],[a,h,-b],[a,h,b]],col);
    for(const s of [1,-1]){
      const ribbon=[[a,h,b*s],[a,t,0],[a,t+.144,0],[a,h+.144,b*s]];
      fill(s===1?ribbon:ribbon.reverse(),clay);
    }
  }
  const a=w/2,b=d/2;
  fill([[a,h-.16,b],[a,h-.16,-b],[-a,h-.16,-b],[-a,h-.16,b]],0x735e51);
  m.block(x,h+rise-.022,z,cross?.23:w+.17,.181,cross?w+.17:.23,cap);
}
