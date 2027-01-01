// Short, bevelled contact shadows. The platform and plaza have
// different stone colours. Match the outer edge to each surface.
export function shade(k,x,z,w,d,spread,col=0xbab6ac){
  const corner=(i,m)=>{
    const a=(i+1)%4<2?1:-1,b=i%4<2?1:-1;
    return [x+a*(w/2+m*spread),.013-.006*m,z+b*(d/2+m*spread)];
  };
  for(let i=0;i<4;i++){
    k.face(corner(i,0),corner(i+1,0),corner(i+1,1),corner(i,1),col,null,.33);
  }
  k.face(corner(0,0),corner(3,0),corner(2,0),corner(1,0),0x6e6962);
}
export function pads(k){
  for(const d of [-1,1])shade(k,.34,d*.546,.212,.117,.114,0xaea99f);
  shade(k,1.111,0,.056,.799,.079,0xb2b0a4);
}
