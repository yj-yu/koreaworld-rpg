// The lines sag between neighbouring timber poles. Distinct silhouettes
// in both directions without a separate line material.
const posts=[[-9.542,-12.481,6.471],[-9.803,-34.261,6.947],
  [-9.424,-56.511,6.745],[-9.588,-79.283,6.538]];
const bolts=[[-1.138,0],[-.483,0],[.491,0],[1.148,0],[-.687,-.771],[.716,-.771]];
const brown=0x614e40,iron=0x51483f,wire=0x3b3934;

function lead(k,[x,y,z],[u,h,v],j){
  const n=9,r=.0145;
  const at=t=>[x+(u-x)*t,y+(h-y)*t-(1.421+j*.176)*t*(1-t),z+(v-z)*t];
  let [a,b,c]=at(0);
  for(let i=1;i<=n;i++){
    const [d,e,f]=at(i/n);
    k.face([a,b-r,c],[d,e-r,f],[d,e+r,f],[a,b+r,c],wire);
    k.face([a-r,b,c],[d-r,e,f],[d+r,e,f],[a+r,b,c],wire);
    a=d;b=e;c=f;
  }
}

export function* lines(k,land,place){
  let before;
  for(const [u,v,h]of posts){
    const ground=land(u,v),ends=[];
    place(u,v,0,ground,.21,.21,h);
    k.barrel(0,0,[[-.255,.118,brown],[.791,.118,0x887864],
      [h,.091,brown],[h+.093,.041,0x4b4038]],8);
    for(const [off,length]of [[0,2.778],[-.771,1.938]]){
      k.box(0,h+off-.342,.13,length,.127,.153,brown);
      k.box(0,h+off-.339,.023,.269,.214,.348,iron);
    }
    for(const [a,b]of bolts){
      const t=h+b-.301;
      k.box(a,t+.12,.126,.048,.27,.05,iron);
      k.barrel(a,.126,[[t+.131,.052,0x879091],[t+.175,.085,0xd7d5c3],
        [t+.228,.047,0x66746e],[t+.277,.062,0xc4c7b1]],6);
      ends.push([u+a,ground+t+.248,v+.126]);
    }
    place(0,0,0,0);
    if(before)for(const [i,p]of ends.entries())lead(k,before[i],p,i);
    before=ends;
    yield;
  }
}
