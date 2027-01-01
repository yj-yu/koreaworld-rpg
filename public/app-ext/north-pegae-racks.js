import {shaft} from './north-pegae-tube.js';

const red=0xb13420,wood=0x83522d,steel=0x273c4a,snow=0xf8ecd1;
// The tops bend forward from the rail. Both blades of a pair
// share a side cut. The notch between toe and heel stays open.
function ski(k,x,h,tint,accent){
  const z=t=>.244-t*.18;
  const profile=[
    [.158,.059,0,tint],[.296,.054,0,accent],
    [.371,.05,0,tint],[h*.436,.038,0,tint],
    [h*.704,.049,0,snow],[h*.756,.053,0,accent],
    [h*.814,.058,0,tint],[h-.115,.063,0,tint],
    [h-.039,.056,.032,accent],[h,.028,.087]
  ];
  function at(i,s,d){
    const [y,w,q]=profile[i];
    return [x+w*s,y,z(y)+q+d*.012];
  }
  for(let i=1;i<profile.length;i++){
    const l=at(i-1,-1,1),r=at(i-1,1,1),a=at(i,1,1),b=at(i,-1,1);
    const L=at(i-1,-1,-1),R=at(i-1,1,-1),A=at(i,1,-1),B=at(i,-1,-1);
    k.face(l,r,a,b,profile[i-1][3]);
    k.face(R,L,B,A,steel);
    k.face(L,l,b,B,0xa9b7b2);
    k.face(r,R,A,a,0xc6cbc0);
    if(i===profile.length-1)k.face(b,a,A,B,tint);
  }
  for(const v of [-1,1]){
    const y=h*.507+v*.155;
    k.box(x,y,z(y)+.03,.083,.143,.052,steel);
    k.box(x,y-v*.022,z(y)+.07,.075,.066,.05,snow);
  }
}

function stand(k,id){
  for(const j of [-1,1]){
    k.box(j*1.047,.696,0,.121,1.493,.143,wood);
    k.box(j*1.047,1.418,0,.144,.088,.168,steel);
    k.box(j*1.047,.023,0,.177,.364,.833,steel);
  }
  k.box(0,1.173,-.063,2.259,.164,.134,wood);
  k.box(0,.109,.227,2.251,.113,.241,wood);
  k.box(0,.197,.308,2.253,.085,.071,steel);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.493;
    const [h,c,d]=[[1.951,red,snow],[1.724,0x166792,0xfaae17],
      [1.897,0xf2a727,0x244671],[1.717,0x167475,snow]][(i+id)%4];
    const empty=id===1&&i===2||id===3&&i%3!==0;
    for(const j of [-1,1]){
      const p=x+j*.182;
      k.box(p,1.158,.053,.033,.081,.141,wood);
      if(empty)continue;
      ski(k,x+j*.073,h,c,d);
      shaft(k,[p,.174,.24],[p,1.316,.04],.014,0xaebcb8,4);
      k.box(p,1.348,.037,.039,.185,.048,steel);
      k.box(p,.285,.222,.079,.016,.079,steel);
    }
  }
}

export function* racks(k,ground,block){
  for(const [u,v,a,id]of [[5.122,-18.469,-86,0],[51.69,-5.936,95.65,1],[64.41,-34.81,139.09,3]]){
    const h=ground(u,v)+.022;
    k.place(u,h,v,a);stand(k,id);
    block(u,h-.19,v,2.249,.774,2.158,a);
    yield;
  }
}
