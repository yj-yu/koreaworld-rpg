const {PI,cos,sin}=Math;
export function turret(m){
  const roof=0x993c27,snow=0xf3eddb;
  const eave=6.61;
  for(let i=0;i<12;i++){
    const a=i*PI/6,b=a-PI/6,q=(a+b)/2;
    const at=(t,h,r)=>[cos(t)*r,h,sin(t)*r];
    function belt(y,h,r,t,color){
      m.face([at(a,y,r),at(b,y,r),at(b,h,t),at(a,h,t)],color);
    }
    belt(-6.44,-4.78,5.41,5.41,0x968884);
    belt(-4.78,eave,5.25,5.25,0xe0c9a0);
    for(let j=0;j<3;j++){
      const h=-4.67+j*3.63;
      belt(h,h+.231,5.396,5.396,0x672f24);
      m.pane(5.181*cos(q),h+1.04,5.181*sin(q),1.505,1.791,0x3d5868,sin(q),-cos(q));
      belt(h+.863,h+1.01,5.439,5.439,snow);
    }
    belt(6.014,eave,5.336,5.949,snow);
    belt(eave,11.442,5.949,.123,i%3===1?0xb0452a:roof);
  }
  m.block(0,11.34,0,.147,.83,.147,0x453d35);
  m.hit(0,0,8.664,8.653,12.14);
}
