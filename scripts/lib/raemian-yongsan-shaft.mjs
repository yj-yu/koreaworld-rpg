// The end bays stand proud of the three bowed curtain walls. Every
// chord uses the same floor elevations, including at the gallery.
const stone=0xcac7b9,silver=0xbcc9cb,steel=0x57707d,ink=0x253c48;
const f=x=>+x.toFixed(3);
function plan(X,Z){
  const points=[],groups=[];
  function edge(a,b,p,n){
    for(let i=0;i<n;i++){
      const t=i/n,s=1-t;
      points.push([X+s*s*a[0]+t*t*b[0]+2*s*t*p[0],
        Z+s*s*a[1]+t*t*b[1]+2*s*t*p[1]]);
      groups.push([i,n]);
    }
  }
  const a=[28.2,-9.1],b=[28.2,10.12],c=[-14,26.1],d=[-24.5,12.8];
  const e=[-24.5,-14.35],g=[-13.63,-26.1];
  edge(a,b,a,1);
  edge(b,c,[-1.67,6.09],8);
  edge(c,d,c,1);
  edge(d,e,[-14.31,-.84],6);
  edge(e,g,e,1);
  edge(g,a,[.81,-5.04],8);
  return {points,groups};
}
function glass(k,w,part){
  const {deck,base}=k.site;
  const {length:l,extrusion:rib,surface,cap}=w;
  const [i,n]=part,end=n===1;
  const a=end?0:i/n,b=end?.35:(i+1)/n;
  const floor=deck+5.1,roof=143.98;
  surface(0,l,base,deck-.28,0,k.uv('bow',a,b,1,.25));
  surface(0,l,deck-.28,floor,0,ink);
  surface(0,l,deck+.35,floor-.45,.041,k.uv('lobby',a,b,.66,.15));
  surface(0,l,floor,roof,0,k.uv('bow',a,b,1,0));
  for(const y of [deck-.27,floor-.38,roof-.43])
    rib(-.021,l+.021,y,y+.38,-.08,.23,steel,silver,ink);
  if(end){
    for(const x of [.17,l-.17]){
      rib(x-.29,x+.29,base,roof,-.15,.63,stone,silver);
      surface(x-.085,x+.085,base+1,roof-.72,.65,silver);
    }
    for(let j=1;j<8;j++){
      const t=l*j/8;
      rib(t-.047,t+.047,base,roof,-.03,.14,steel);
    }
  }else{
    // A single tall pale spine stops below the roof return. The small
    // uprights between panes continue as fins on the lower offices.
    if(i===n/2){
      rib(-.64,.64,base,roof-3.7,-.08,.59,silver,stone);
      surface(-.432,.432,deck+6,roof-4.64,.63,ink);
      surface(-.056,.056,deck+6,roof-4.64,.65,silver);
    }else if(i!==0)rib(-.048,.048,base,deck-.26,-.08,.18,steel);
    if(i>=n/2-2&&i<=n/2+1){
      surface(0,l,deck-1.17,floor+.73,.69,k.uv('hall',.12,.42));
      for(const y of [deck-1.4,floor+.74])
        rib(0,l,y,y+.18,-.1,.72,silver);
      for(const x of [.09,l*.5,l-.09])
        rib(x-.05,x+.05,deck-1.22,floor+.75,.66,.78,steel);
      if(i===n/2-2)w.end(0,deck-1.22,floor+.75,0,.72,steel);
      if(i===n/2+1)w.end(l,deck-1.22,floor+.75,.72,0,steel);
    }
  }
  k.detail(()=>{
    for(let j=1;j<20;j++){
      const y=floor+j*(roof-floor)/20;
      surface(-.018,l+.018,y-.104,y+.056,.15,silver);
      cap(0,l,y+.056,-.025,.16,stone);
      if(j%5===0)cap(0,l,y-.104,.16,-.035,steel);
    }
    for(const x of [l*.29,l*.71])surface(x-.046,x+.046,base,deck-.35,.129,silver);
  });
}

function crown(k,X,Z){
  // The H is painted inside the circular service drum. The top of the
  // physical landing and the upper paint stay within a few centimetres.
  const {roof,circle,rect}=k;
  const x=X-7.28,z=Z-7.5,H=150;
  const pad=circle(x,z,8.05,28);
  for(const w of k.sides(pad)){
    w.surface(0,w.length,143.98,H-.06,0,ink);
    w.surface(0,w.length,H-.42,H-.06,.047,silver);
  }
  k.volume(pad,143.98,H,0);
  roof(pad,H-.036,0x72928e);
  const ring=(r,i)=>[x+r*Math.cos(i*Math.PI/14),H-.014,z+r*Math.sin(i*Math.PI/14)];
  const ivory=0xf3eee1;
  for(let i=0;i<28;i++)k.face([ring(6.42,i),ring(6.01,i),ring(6.01,i+1),ring(6.42,i+1)],ivory);
  for(const r of [-1.67,1.67])roof(rect(x+r-.29,x+r+.29,z-3,z+3),H,ivory);
  roof(rect(x-1.38,x+1.38,z-.32,z+.32),H,ivory);
  k.proxy([x-7.12,x+7.12,z-7.12,z+7.12],143.98,H,ink,0);
  k.shed([X+5.36,X+20.72,Z-5.16,Z+6.28],143.98,147.62);
  k.shed([X-14.64,X-7.28,Z+5.12,Z+13.47],143.98,146.87);
  for(const u of [8.21,13.16,18.11])k.plant(X+u,Z+.24,3.15,4.38,147.62,1.23);
  return [f(x),f(z),40];
}

export function shaft(k){
  const {site:{axis:[x,z],base}}=k;
  const {points,groups}=plan(x,z);
  const sides=k.tier(points,base,143.98,0x788a8e);
  for(let j=0;j<sides.length;j++){
    const w=sides[j];
    glass(k,w,groups[j]);
    const [i,n]=groups[j];
    const rise=n===1?3.21:1.13+(Math.abs((i+.5)/n-.5)*3.72);
    k.edge(w,0,w.length,143.98,rise);
  }
  k.proxy([x-19.8,x+28.14,z-9.1,z+10.12],-7,145.3,0x60818d);
  for(const sign of [-1,1]){
    const u=x-10.62,v=z+sign*11.82;
    k.far.push([u-11.89,u+11.89,v-8.27,v+8.27,-7,145.3,0x698995,sign*.814]);
    k.walls.push(-14);
  }
  return crown(k,x,z);
}
