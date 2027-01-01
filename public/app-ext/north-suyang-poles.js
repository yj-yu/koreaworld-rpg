import {rods} from './north-suyang-rims.js';

// Concrete poles with a short whitewash collar stand outside the
// tactile paving. Stop at the two house connections on this block.
const strap=0x555047,wire=0x3a4244;
export function poles(m,b,ground){
  const bar=rods(m,v=>v);
  function span(a,c,sag,count){
    let p=a;
    for(let i=1;i<=count;i++){
      const t=i/count;
      const q=a.map((v,j)=>v+(c[j]-v)*t-(j===1?sag*4*t*(1-t):0));
      bar(p,q,.014,wire,4);
      p=q;
    }
  }
  let last;
  for(const u of [-13.4,13.48]){
    const z=8.03-.027*u,y=ground(u,z)+.236;
    const pt=(h,d=0)=>[u,y+h,z+d];
    const r=(h,a,r,tone)=>bar(pt(h),pt(h+a),r,tone,9);
    r(-.08,.339,.146,0x5e5446);
    r(.259,.865,.141,0xe7e3d7);
    r(1.124,3.832,.13,0xaba08c);
    r(4.956,2.955,.113,0xaa9a84);
    r(7.911,.038,.118,strap);
    m.block(u,y+7.913,z,.148,.046,.15,0x9c907e,true);
    for(const h of [1.65,4.94,6.632,7.25,7.405])r(h,.041,.141,strap);
    m.block(u+.13,y+7.28,z,.071,.084,1.156,0x665042,true);
    for(const side of [-1,1]){
      const v=side*.483;
      bar(pt(6.692),[u+.118,y+7.31,z+v],.022,strap);
      bar([u+.123,y+7.34,z+v],[u+.123,y+7.534,z+v],.027,strap);
      for(const h of [7.437,7.508])
        bar([u+.123,y+h,z+v],[u+.123,y+h+.047,z+v],.064,0x655d51,8);
      const p=[u+.123,y+7.484,z+v];
      if(last)span([last[0]+.123,last[1]+7.484,last[2]+v],p,side===1?.553:.487,14);
      const x=u-side*.219;
      m.block(x,7.371,b+.145,.095,.162,.338,strap,true);
      span(p,[x,7.46,b+.256],.174,5);
    }
    m.hit(u,z,.26,.26,y+7.958);
    m.hit(u+.128,z,.135,1.156,y+7.568,y+7.26);
    last=pt(0);
  }
}
