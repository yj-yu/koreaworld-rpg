// A flared bundle of broom straw below three dark lashings.
export function tools(k,add,i){
  if(!i){
    add('cup');
    k.barrel(0,0,[[-.087,.041,0xf0e8d7],[.038,.052,0x398895],
      [.057,.054,0xefe7d7],[.081,.056,0x946329],[.083,.048]],12);
    add('cloth');
    k.box(0,0,0,.108,.027,.105,0xc0d5d6);
    k.box(.038,-.031,.021,.042,.053,.092,0x97b5c2);
    return;
  }
  add('broom');
  k.barrel(0,0,[[.201,.021,0x955433],[1.527,.019,0x653420],[1.586,.021]],8);
  for(let j=-8;j<=8;j++){
    const t=j*.125,u=.221*t,x=.041*t;
    const h=.017*t*t;
    const a=[u-.017,h,0],b=[u+.017,h,.004],c=[x+.004,.366,0],d=[x-.004,.366,0];
    const m=[u,h+.009,.041],n=[u,h+.012,-.041];
    k.face(a,m,c,d,j%3?0xb58843:0xc49c5b);
    k.face(m,b,c,null,0x9c7540);
    k.face(b,n,d,c,j%2?0x9d6d37:0xe8b05e);
    k.face(n,a,d,null,0xb28550);
  }
  for(const y of [.211,.281,.326]){
    k.box(0,y,0,.461-y*.97,.024,.083,0x78392f);
  }
}
