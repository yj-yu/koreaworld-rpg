// The long rear outlines are smaller and lower than the paired homes.
export function outbuilding(m){
  const ivory=0xebe2ca;
  const stripe=(x,y,z,w,d,h,col,trim=false)=>{
    m.face([[x,y,z],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z]],col,trim);
  };
  for(const x of [0,16.92]){
    const side=x?1:-1,u=x+side*.027;
    for(const z of [0,2.78]){
      stripe(u,0,z+(x ? .22 : 0),0,-side*.22,2.12,ivory);
    }
    stripe(u,2.036,x?3.13:-.13,0,-side*3.26,.142,ivory);
  }
  for(const sign of [-1,1]){
    const z=1.5+sign*1.529;
    for(const x of [.11,16.81])stripe(x-.105*sign,0,z,.21*sign,0,2.116,ivory);
    m.block(8.46,1.966,1.5+sign*1.553,17.201,.138,.124,ivory);
  }
  m.block(8.46,2.839,1.5,17.4,.109,.134,0xa04936);
  for(const x of [5.25,11.67]){
    for(const a of [-.881,.776])stripe(x+a,0,3.052,.106,0,1.981,ivory,true);
    stripe(x-.036,0,3.047,.072,0,1.958,0x423533,true);
    for(const h of [.342,1.48])stripe(x-.786,h,3.062,1.572,0,.086,0x835639,true);
  }
}
