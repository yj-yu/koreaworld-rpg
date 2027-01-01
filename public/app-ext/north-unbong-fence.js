// Low slotted brick between pale posts. Follow each change of
// grade rather than stepping the footings across the open gates.
const cap=0xf6efe0,lime=0xdfd3bb,base=0x9b8c76;
const red=0xb26447,inner=0x8a4531,ash=0xc3b89f;

function* rail(k,land,x,z,along,n,d){
  const p=(u,v)=>along?[x-v,z+u]:[x+u,z+v];
  const level=u=>land.ground(...p(u,0));
  const w=n*d;
  k.place(x,0,z,along?90:0);
  function span(a,b,y,h,offset,t,paint){
    const pt=(u,dy,v)=>[u,y+level(u)+dy,offset+v];
    const A=pt(a,0,t),B=pt(b,0,t),C=pt(b,h,t),D=pt(a,h,t);
    const E=pt(a,0,-t),F=pt(b,0,-t),G=pt(b,h,-t),H=pt(a,h,-t);
    k.face(A,B,C,D,paint,null,.741);
    k.face(F,E,H,G,paint,null,.751);
    k.face(D,C,G,H,paint);
  }
  for(let j=0;j<=n;j++){
    const a=j*d,y=level(a);
    k.box(a,y+.431,0,.298,1.113,.341,lime);
    k.box(a,y+.982,0,.416,.115,.426,cap);
    k.box(a,y+1.063,0,.294,.067,.294,ash);
    if(j===n)break;
    const l=a+.128,r=a+d-.128;
    span(l,r,-.08,.212,0,.088,base);
    span(l,r,.133,.167,0,.076,red);
    span(l,r,.309,.072,0,.086,inner);
    span(l,r,.594,.127,0,.083,red);
    span(l,r,.72,.087,0,.113,cap);
    for(let i=0;i<6;i++){
      const x=l+(r-l)*(i+.5)/6,t=.068;
      const p=(s,h,o)=>[x+s,level(x)+h,o];
      const col=i%2?red:inner;
      k.face(p(-t,.378,.081),p(t,.378,.081),p(t,.615,.081),p(-t,.615,.081),col);
      k.face(p(t,.378,-.081),p(-t,.378,-.081),p(-t,.615,-.081),p(t,.615,-.081),col);
      for(const s of [-t,t])k.face(p(s,.38,-.081),p(s,.38,.081),p(s,.594,.081),p(s,.594,-.081),inner);
    }
    if(j%2===0)yield;
  }
  land.block(...p(w*.5,0),w+.27,.308,Math.max(level(0),level(w))+1.11,
    Math.min(level(0),level(w))-.24,along?90:0);
  k.place(0,0,0,0);
}

export function* fence(k,land){
  yield* rail(k,land,-14.16,18.047,false,5,2.037);
  yield* rail(k,land,-.481,18.047,false,7,2.091);
  yield* rail(k,land,14.157,6.569,true,5,2.131);
  yield* rail(k,land,-34.84,.326,true,6,2.384);
  yield* rail(k,land,-26.15,-17.344,false,5,1.961);
  yield* rail(k,land,-10.202,-17.344,false,5,2.075);
}
