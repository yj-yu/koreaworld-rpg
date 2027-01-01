// Thin, irregular courses around the stone bases, trimmed to the slope.
// Each corner alternates long and short stones. The wall behind the
// joints, all the ground contacts and windows stay in the tile.
const colors=[0x938777,0xac9f89,0x9f9689,0xa39881,0x867967,0x97897c];

export function courses(k,lot,i,ground){
  const [u,v,b,w,d,h]=lot,r=b*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  for(const j of [0,1,2,3]){
    const side=j%2===0,a=j*Math.PI/2,C=Math.cos(a),S=Math.sin(a);
    const span=side?w:d,out=(side?d:w)/2;
    k.place(u,h,v,b+j*90);
    const rows=i===0?17:9;
    for(let q=0;q<rows;q++){
      let l=-span/2-.023;
      const y=.042-q*.288;
      for(let p=0;l+.058<span/2;p++){
        const m=(i*3+q*31+j*29+p*41)%53;
        const e=Math.min(span/2+.023,l+(!p&&q%2?.412:.718+m*.0093));
        const x=(l+e)*.5,U=x*C-out*S,V=x*S+out*C;
        const low=ground(u+U*c-V*s,v+V*c+U*s)-h;
        if(y>low-.252&&e-l>.056){
          k.front(x,y-.146,out+.034,e-l-.029,.259,colors[m%6],null,.879);
        }
        l=e;
      }
    }
    k.box(0,.078,out,.133+span,.128,.149,0xc5b8a0);
    if(!side&&!i){
      for(const m of [-1,1]){
        k.box(m*3.224,-.648,out+.079,1.373,.645,.121,0x554337);
        for(let j=0;j<=4;j++)k.box(m*3.224,-.882+.117*j,out+.152,1.212,.068,.06,0x292e2d);
      }
    }
  }
}
