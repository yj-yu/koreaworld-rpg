// Projecting white rails in front of the glazed corner bays.
export function loggia(m,z,s){
  const outer=z+s*4.162,white=0xf3e7d0,brick=0xab755f;
  function face(x,y,w,h,v,col){
    const l=x-w*.5,r=x+w*.5,p=[[l,y,v],[r,y,v],[r,y+h,v],[l,y+h,v]];
    m.face(s===1?p:p.reverse(),col);
  }
  for(const u of [-3.883,-.951]){
    for(let j=0;j<3;j++){
      const h=.946+j*3.039;
      face(u,h-0.05,.083,1.544,z+3.915*s,0xae8866);
      face(u,h+1.075,2.06,.076,z+3.941*s,0x80543e);
    }
  }
  for(const u of [-5.414,-2.491,.197]){
    m.block(u,.571,z+s*3.878,.254,8.635,.276,brick);
  }
  for(let j=0;j<3;j++){
    const h=j*3.039+.654;
    m.block(-4.447,h,z+s*3.995,9.865,.153,.65,white);
    if(!j)continue;
    face(-6.965,h+.584,3.412,.098,outer+.148*s,white);
    for(let i=-4;i<=4;i++)face(-6.965+.344*i,h,.056,.619,outer+.132*s,white);
    face(-6.965,h,3.24,.247,outer+.16*s,white);
  }
}
