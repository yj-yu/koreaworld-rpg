// Three worn runs between cement side rails. The low lip flattens
// at the foot. Each coloured band follows the curved crest.
const edge=[
  [-3.87,.34],[-3.61,.359],[-3.163,.372],[-2.765,.411],[-2.351,.525],
  [-2.08,.636],[.754,2.464],[.988,2.578],[1.164,2.613],[1.502,2.613],
  [1.739,2.561],[1.992,2.392],[3.292,.354]
];
const blue=0x548694,ivory=0xe8e1cf,rust=0x964844,grey=0x9a9790;

function* rail(k,z,w,outer){
  const bands=outer?[
    [-.188,blue],[-.063,ivory],[.004,rust],[.146,ivory],[.187,grey]
  ]:[[-.132,grey],[.153,grey]];
  const a=z-w*.5,b=z+w*.5;
  for(let i=1;i<edge.length;i++){
    const [x,y]=edge[i-1],[u,h]=edge[i];
    for(const [j,[low,c]] of bands.entries()){
      const at=i===1,end=i===edge.length-1;
      if(j===bands.length-1){
        k.face([x,y+low,b],[u,h+low,b],[u,h+low,a],[x,y+low,a],c);
        continue;
      }
      const top=bands[j+1][0];
      const A=[x,y+low,b],B=[u,h+low,b],C=[u,h+top,b],D=[x,y+top,b];
      const E=[x,y+low,a],F=[u,h+low,a],G=[u,h+top,a],H=[x,y+top,a];
      k.face(A,B,C,D,c,null,.878);k.face(F,E,H,G,c,null,.878);
      if(!j)k.face(E,F,B,A,c);
      if(at)k.face(E,A,D,H,c);
      if(end)k.face(B,F,G,C,c);
    }
    if(i%6===0)yield;
  }
}

export function* chutes(k,block){
  k.place(3.51,0,-35.191,0);
  for(const d of [-1,1]){
    yield* rail(k,1.063*d,.131,true);
    yield* rail(k,.346*d,.086,false);
  }
  for(let i=1;i<=9;i++){
    const [x,y]=edge[i-1],[u,h]=edge[i];
    const P=[x,y,1.002],Q=[u,h,1.002],R=[u,h,-1.002],S=[x,y,-1.002];
    k.face(P,Q,R,S,i%3?0xa09e99:0x969492);
    const B=p=>[p[0],p[1]-.116,p[2]];
    k.face(B(S),B(R),B(Q),B(P),0x767170);
    if(i===1)k.face(B(S),B(P),P,S,grey);
  }
  for(let i=0;i<13;i++){
    const y=2.613-i*.196,x=1.638+i*.131;
    k.box(x,y*.5-.005,0,.143,y+.01,2.014,0xb8b2a6);
    k.box(x,y-.017,0,.158,.05,2.038,grey);
  }
  yield;
  for(const x of [-3.58,-2.763])k.box(x,.131,0,.198,.314,2.019,blue);
  for(const d of [-1,1]){
    k.box(.903,1.195,.797*d,.317,2.398,.266,blue);
    k.box(.893,2.219,.802*d,.554,.199,.372,ivory);
  }
  block(3.238,0,-35.191,7.225,2.247,2.858);
}
