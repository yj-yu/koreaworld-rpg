const pewter=0x98998f,stone=0xa0a094;
export function roof(m,a,b,eave,h,old,near){
  const {face,block,hit}=m;
  if(old){
    // All four roof planes meet the same ridge as the contact.
    const r=a-3.16,B=b+.378,K=(h-eave)/b,A=r+3.16*B/b;
    const y=z=>h-z*K;
    for(const s of [-1,1]){
      const p=(x,v,l=0)=>[x*s,y(v)+l,v*s];
      const band=(x,z,u,t,l,col)=>face([p(x,t,l),p(u,t,l),p(u,z,l),p(x,z,l)],col,true);
      face([p(-A,B),p(A,B),p(r,0),p(-r,0)],0xc6bca5);
      face([p(A,B),[s*A,y(B),-s*B],p(r,0)],0xafa794);
      face([p(-A,B,-.114),p(A,B,-.114),p(A,B),p(-A,B)],0x676c6a);
      face([[s*A,y(B)-.114,s*B],[s*A,y(B)-.114,-s*B],[s*A,y(B),-s*B],[s*A,y(B),s*B]],pewter);
      if(near){
        // Standing seams stop at the hips instead of crossing the air.
        for(let j=-32;j<=32;j++){
          const u=j*.44,t=Math.max(0,(Math.abs(u)+.024-r)*b/3.16);
          band(u-.019,t,u+.019,B,.022,0x9d937e);
        }
        for(let i=0;i<12;i++){
          const z=i*.425+.265,w=r+z*3.16/b;
          band(-w,z,w,z+.023,.017,0xafa68f);
        }
      }
    }
    block(0,h-.037,0,2*r+.151,.125,.18,0xb8b09a);
    block(0,eave-.238,0,2*a+.231,.221,2*b+.244,0x5a829a);
  }else{
    block(0,h-.46,0,2*a+.288,.239,2*b+.3,0x8c928f);
    block(0,h-.221,0,2*a+.488,.134,2*b+.488,0xc4c7bf);
    block(0,h-.088,0,2*a+.182,.089,2*b+.182,0x97998e);
    // Concrete lips and a shallow trough along the two shoulders.
    for(const s of [-1,1]){
      block(s*(a-.103),h,.001,.206,.205,2*b,stone);
      block(0,h,s*(b-.103),2*a-.419,.205,.206,stone);
      if(near)for(let i=-4;i<=4;i++)
        block(i*4.357,h+.003,s*b*.534,.05,.019,b*.834,0x858d86,true);
    }
    aerial(m,a*.618,h,b*.163,near);
  }
  for(const s of [-1,1]){
    for(const f of [0,1]){
      const x=s*a*(f?.627:.246),z=(f?.68:-.827);
      const top=h+.477+.142*f;
      block(x,h-.289,z,.581,top-h+.289,.511,old?0x969081:0x949692);
      block(x,top-.076,z,.691,.103,.61,0x656763);
      block(x,top+.026,z,.441,.091,.316,0x4b504e);
      hit(x,z,.59,.532,top+.117,h-.266);
      if(near)for(const t of [-1,1])
        block(x+t*.122,top+.096,z,.16,.041,.218,0x303433,true);
    }
  }
}
function aerial(m,x,y,z,near){
  m.block(x,y,z,.068,1.831,.068,0x717b7b);
  m.block(x,y+1.756,z,1.463,.042,.051,0xa7aa9f);
  if(near)for(let i=0;i<6;i++)
    m.block(x+(i-2.5)*.241,y+1.763,z,.032,.027,.474+i*.088,0x898f90,true);
}
