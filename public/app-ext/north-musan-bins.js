// Three mounds of loose grains, bright bowls and a small soft-toy
// counter in the front window. The layout of these stalls is estimated.
const blue=0x649db0,gold=0xe7bb66,rose=0xd8578b,berry=0xca4964,clay=0xbb8352;

function rice(k,block,x,z,i){
  const w=1.015,d=.601;
  const grain=[0xeed6a7,0xe0ad50,0xd8c3a5][i];
  k.box(x,.625,z,2.21,.89,1.38,0x778992);
  k.box(x,.628,z,2.08,.751,1.421,0x9fa5a4);
  k.box(x,1.021,z,2.269,.143,1.474,0xc1c5bd);
  block(x,z,2.235,1.42,1.32);
  const tl=[x-w,1.101,z+d],tr=[x+w,1.101,z+d];
  const bl=[x-w,1.101,z-d],br=[x+w,1.101,z-d];
  const a=[x-.443,1.414,z+.044],b=[x+.196,1.537,z-.067];
  k.face(tl,tr,b,a,grain,null,.67);
  k.face(br,bl,a,b,grain,null,.82);
  k.face(tr,br,b,null,grain,null,.76);
  k.face(bl,tl,a,null,grain,null,.59);
  // Scattered kernels follow the sloping front of the pile.
  for(let j=0;j<25;j++){
    const f=((j*79)%29+1)/31,u=((j*47)%31+1)/34;
    const p=[0,1,2].map(t=>(tl[t]*(1-u)+tr[t]*u)*(1-f)+(a[t]*(1-u)+b[t]*u)*f);
    const [px,py,pz]=p;
    k.face([px-.02,py+.009,pz+.026],[px+.017,py+.01,pz+.026],
      [px+.021,py+.028,pz-.017],[px-.015,py+.024,pz-.018],j%4?0xf0c278:0xfff7cf);
  }
  k.place(x+.651,1.141,z+.341,-38);
  k.box(.064,.055,-.087,.205,.063,.217,0xc8b499);
  k.box(.063,.118,.021,.084,.052,.271,clay);
  k.place(0,0,0,0);
}

function toys(k,x,z,h,size,col){
  const cream=0xffe4b7;
  function round(dx,y,v,r,c){
    const mid=h+size*y,w=size*r;
    k.barrel(x+dx*size,z+v*size,[[mid-w,.38*w,c],[mid-.34*w,w,c],
      [mid+.44*w,.96*w,c],[mid+w,.46*w]],7);
  }
  round(0,.22,0,.213,col);
  round(0,.534,0,.211,col);
  for(const i of [-1,1]){
    round(.157*i,.703,0,.079,col);
    round(.145*i,.093,.159,.09,cream);
    round(.194*i,.243,.075,.081,col);
    k.box(x+.076*i*size,h+.576*size,z+.201*size,.044*size,.044*size,.047*size,0x332928);
  }
  round(0,.497,.146,.087,cream);
  k.box(x+.082*size,h+.281*size,z+.191*size,.072*size,.163*size,.047*size,berry);
  k.box(x,h+.527*size,z+.235*size,.066*size,.048*size,.043*size,0x362a25);
  k.box(x,h+.329*size,z+.196*size,.287*size,.081*size,.083*size,berry);
}

export function* displays(k,block){
  for(let i=0;i<3;i++){
    rice(k,block,-24.267+i*2.45,-6.383,i);
    yield;
  }
  k.box(-14.388,.623,-6.298,4.39,.851,1.154,0xcaaf81);
  k.box(-14.388,1.021,-6.298,4.486,.119,1.215,0xe1d2af);
  block(-14.388,-6.298,4.488,1.23,1.363);
  for(let j=0;j<6;j++){
    const u=-16.218+j*.736,pigment=[rose,blue,gold,berry][j%4];
    for(let m=0;m<3+(j%3);m++){
      const y=1.087+m*.099;
      const rim=[[y,.208,pigment],[y+.199,.337,pigment],
        [y+.229,.354,pigment],[y+.245,.354,0xfff4da]];
      if(m===2+j%3)rim.push([y+.245,.316,pigment],[y+.067,.213]);
      k.barrel(u,-6.31,rim,8);
    }
    if(j%2===0)yield;
  }
  k.box(-30.639,.56,3.576,8.689,.771,1.259,0xcab995);
  k.box(-30.639,.981,3.576,8.881,.117,1.412,0xfcdbc2);
  block(-30.639,3.576,8.883,1.418,1.469);
  for(const [j,c] of [clay,rose,0xf6d899,blue].entries()){
    k.place(-33.76+1.96*j,0,3.62,[18,201,166,-13][j]);
    toys(k,0,0,1.039,j%2?1.019:1.234,c);
    k.place(0,0,0,0);
    yield;
  }
}
