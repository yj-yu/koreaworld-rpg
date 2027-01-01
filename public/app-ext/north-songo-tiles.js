const covers=[0x686b66,0x80928e,0x826c57],tile=[0x80827b,0x94a49d,0x947960];
const eave=0x56554b;
export function cover(m,w,d,h,i,wing){
  const a=w*.5+.484,b=d*.5+.648,hip=(i===1||wing)?0:1.786;
  const r=h+(wing?1.481:i===2?1.84:2.149);
  for(const side of [-1,1]){
    const x=a*side,z=b*side,t=(a-hip)*side;
    m.face([[-x,h,z],[x,h,z],[t,r,0],[-t,r,0]],covers[i]);
    m.face([[x,h,z],[x,h,-z],[t,r,0]],hip?covers[i]:0xb0a993);
    m.block(0,h-.163,z,2*a,.184,.167,eave);
    const n=Math.ceil(a/(i===1?1.29:.79));
    for(let j=1;j<n;j++){
      const u=(2*j/n-1)*(a-hip);
      m.face([[u-.069*side,h+.067,z],[u+.069*side,h+.067,z],
        [u+.069*side,r+.067,0],[u-.069*side,r+.067,0]],tile[i],true);
    }
    if(hip)for(const d of [-1,1]){
      const l=x*d,k=t*d;
      m.face([[l-.112*side,h+.084,z],[l+.112*side,h+.084,z],
        [k+.111*side,r+.084,0],[k-.111*side,r+.084,0]],0x989181,true);
    }
  }
  m.block(0,h-.177,0,w+.892,.189,d+1.16,0x817661);
  m.block(0,r-.112,0,(a-hip)*2+.654,.277,.405,tile[i]);
  if(i===2){
    for(const u of [-28,-7,14,35]){
      m.block(u,r-.346,0,2.276,.844,.667,0x645f56);
      m.block(u,r+.493,0,2.716,.173,.997,0x999184);
    }
  }
  return r+(i===2?.68:.17);
}
