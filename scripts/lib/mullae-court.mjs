// North of the residential wings the aerial view shows a long garden,
// a round centre and vents along the edge. Keep the two paths clear.
const stone=0xd0c5af,shade=0x75695e,slab=0x9e9583,frame=0x485956;
function colonnade(k,w,y,h){
  const {length:l,extrusion:rib,surface,cap}=w;
  const n=Math.max(1,Math.round(l/6.28));
  for(let i=0;i<n;i++){
    const a=l*i/n,b=l*(i+1)/n;
    surface(a,b,y,h,0,k.uv('retail'));
    rib(a-.42,a+.42,y,h,-.11,.25,0x895348,stone,shade);
    k.detail(()=>{
      for(const f of [.25,.5,.75]){
        const u=a+(b-a)*f;
        surface(u-.039,u+.039,y,h,.05,0x80989f);
      }
    });
  }
  for(let i=0;i<=3;i++){
    const a=y+(h-y)*i/3;
    const low=i?a-.32:a,high=i===3?a:a+.29;
    surface(0,l,low,high,.28,i===3?k.uv('tile'):0x283542);
    cap(0,l,high,0,.28,0x976152);
    cap(0,l,low,.28,0,0x342d2a);
  }
}

function roundBed(k,y){
  const x=-8.3,z=-38.7;
  const ring=k.circle(x,z,8.15,20);
  k.tier(ring,y,y+.59,0x4d6b54).forEach(w=>{
    w.surface(-.01,w.length+.01,y,y+.59,0,shade);
    w.cap(0,w.length,y+.6,-.24,.16,stone);
  });
  k.roof(k.circle(x,z,5.12,20),y+.61,0x426060);
  k.roof(k.circle(x,z,3.84,20),y+.62,0x6e9293);
}

// The aerials put most of the taller foliage in two bands, framing a
// circular clearing. Keep the trunks on raised planters, off the walk.
function grove(k,x,z,y,index){
  const amber=index%7===3;
  const leaves=amber?0xa36740:index%3===0?0x456141:0x637e45;
  const light=amber?0xbc814c:index%3===0?0x5b784b:0x7c8c50;
  const h=y+4.66+index%5*.36,r=1.83+index%3*.27;
  k.box([x-.16,x+.16,z-.16,z+.16],y+.36,h-1.51,0x645348);
  const base=k.circle(x,z,r*.43,6);
  const middle=k.circle(x-.11,z+.19,r,6);
  const top=k.circle(x+.17,z+.09,r*.52,6);
  for(let i=0;i<6;i++){
    const j=(i+1)%6,p=(ring,n,a)=>[ring[n][0],a,ring[n][1]];
    const b=p(middle,i,h-1.83),d=p(middle,j,h-1.83);
    k.face([p(base,i,h-3.1),b,d,p(base,j,h-3.1)],i%2?0x465a35:leaves);
    k.face([b,p(top,i,h),p(top,j,h),d],i%3?leaves:light);
  }
  k.roof(top,h,light);
  for(let i=1;i<5;i++)k.face([base[0],base[i],base[i+1]].map(([u,v])=>[u,h-3.1,v]),0x384636);
}

function shelter(k,y){
  const oak=0x89694a;
  for(const x of [14.81,22.8])for(const z of [-45.94,-37.98]){
    k.box([x-.14,x+.14,z-.14,z+.14],y,y+3.51,frame);
  }
  for(const z of [-45.94,-37.98])k.box([14.53,23.05,z-.16,z+.16],y+3.31,y+3.57,frame);
  k.volume(k.rect(14.36,23.23,-46.24,-37.68),y+3.56,y+3.74);
  for(let i=0;i<11;i++){
    const x=14.49+i*.86;
    k.block(x-.13,x+.13,-46.24,-37.68,y+3.56,y+3.74,oak,0xad895f);
    k.face(k.rect(x-.13,x+.13,-46.24,-37.68).map(([u,v])=>[u,y+3.56,v]),oak);
  }
  k.nameplate(k.strip([14.81,-45.94],[14.81,-37.98]),3.98,y+2.64,.13,.74,'정원');
  for(const z of [-44.93,-41.83])k.box([22.12,22.73,z,z+2.57],y,y+.47,frame,oak);
}

export function gardenCourt(k){
  const y=k.site.base;
  const outline=[[-45.78,-71.84],[30.95,-71.84],[30.95,-20.12],
    [26.1,-20.12],[26.1,-5.82],[29.82,-5.82],[29.69,29.45],[14.23,29.45],[14.23,25.38],[-1.02,25.38],
    [-1.02,16.51],[-15.3,16.51],[-15.3,25.38],[-30.55,25.38],
    [-30.55,29.45],[-46.01,29.45]];
  const sides=k.tier(outline,8.67,y,slab);
  for(const [i,w] of sides.entries()){
    colonnade(k,w,8.67,y);
    if(i<5 || i===10)k.edge(w,0,w.length,y);
  }
  k.proxy([-45.78,30.95,-71.84,-20.12],-7,y,0x948e81,-14);
  k.proxy([-45.78,26.1,-20.12,16.51],-7,y,0x948e81,-14);
  k.proxy([-45.78,-14.7,16.51,26.25],-7,y,stone,-14);
  k.proxy([-1.2,29.82,16.51,26.25],-7,y,stone,-14);
  k.edge(sides[5],0,15.25,y);
  k.edge(sides[15],20.12,sides[15].length,y);
  const walk=k.rect(-21,4.4,-55,-23);
  k.roof(walk,y+.014,0xb5afa1);
  for(const z of [-59,-18])k.roof(k.rect(-44,26,z-1.34,z+1.34),y+.021,0xdacdb7);
  for(const x of [-24.4,7.9])k.roof(k.rect(x-1.28,x+1.28,-70,-4),y+.022,0xdacdb7);
  roundBed(k,y);
  let n=0;
  for(const x of [-39,13])for(const z of [-51,-37,-25,-9]){
    k.garden([x,x+9,z,z+4.6],y);
    grove(k,x+1.88,z+2.68,y,n++);
    grove(k,x+6.84,z+1.89,y,n++);
  }
  k.roof(k.rect(9.07,15.1,-43.39,-40.81),y+.024,0xdacdb7);
  shelter(k,y);
  const vent=k.rect(-44.99,-16.71,-70.63,-64.15);
  for(const w of k.tier(vent,y,y+1.73,frame))w.surface(0,w.length,y,y+1.73,0,k.uv('vent'));
  k.detail(()=>{
    for(let j=0;j<6;j++)k.roof(k.circle(-42.58+4.6*j,-67.3,1.86,10),y+1.76,0x263436);
  });
  const landing=k.rect(14.9,22.7,-45.81,-38.12);
  k.roof(landing,y+.018,stone);
  k.volume(landing,y-.58,y+.018,2);
  return [18.8,-42.1,5,y+.018];
}
