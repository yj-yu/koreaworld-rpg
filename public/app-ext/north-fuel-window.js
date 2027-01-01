// Painted tile strip above the glass. Leave the transom on at night
// through the same numbered window slots as the neighbouring homes.
export function counter(m,w,d,s,trim,two){
  const count=two?7:6,span=w/count,z=s*d*.5;
  for(let i=0;i<count;i++){
    const x=(i+.5-count*.5)*span;
    for(let j=0;j<=(two?1:0);j++){
      const door=!j&&s>0&&i===3;
      const low=door?.221:j?3.778:.931;
      const high=j?5.397:2.553;
      m.rail(x,low,z+s*.065,2.04,high-low,.132,trim);
      m.pane(x,low+.069,z+s*.146,1.896,high-low-.138,0x56717b,s);
      m.rail(x,low,z+s*.181,.078,high-low,.081,0xe1e6d5);
      m.rail(x,high-.448,z+s*.176,1.976,.066,.061,0xe1e6d5);
      if(door){
        m.block(x,high+.13,z+s*.726,3.46,.193,1.623,trim);
        m.block(x,-.229,z+s*.417,2.414,.499,.871,0xa39f90);
      }
    }
    if(!two){
      const t=2.929,r=.206,p=(a,b)=>[x+a*s,t+b,z+.084*s];
      m.face([p(-r,0),p(0,-r),p(r,0),p(0,r)],0x256147);
    }
  }
}
