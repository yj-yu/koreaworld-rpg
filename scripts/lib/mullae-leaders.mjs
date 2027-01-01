// Two mirrored L plans. Each has a square pad at its outer corner,
// a plant terrace toward the middle and a narrow fin above the court.
const ivory=0xe6e4da,top=0xf6f3e6,edge=0x6b7170;
const cream=0xd8d5ca,dark=0x465157,bronze=0x674538;
// Mitre the bronze ledges across the three faces of the inner arm.
// Both ends of the short face wrap. Mirroring a wing swaps the returns.
function belt(k,w,y,a,s){
  const {p,surface,length:l,end}=w;
  const left=a===7||a===7+s,right=a===7||a===7-s;
  const i=left?-.44:0,j=right?l+.44:l;
  const cap=h=>[p(0,h),p(l,h),p(j,h,.44),p(i,h,.44)];
  surface(i,j,y,y+.42,.44,bronze);
  k.face(cap(y+.42),0xb48268);
  k.face(cap(y).reverse(),0x372d2c);
  if(!left)end(0,y,y+.42,0,.44,bronze);
  if(!right)end(l,y,y+.42,.44,0,bronze);
  k.detail(()=>surface(i,j,y+.23,y+.32,.462,0xb98a6a));
}

function rooms(k,w,y,h,index,a,s){
  const {length:l,extrusion:rib,surface,cap}=w;
  const start=(index*7)%12;
  const bays=Math.max(1,Math.round(l/3.84));
  const pitch=(h-y)/35;
  const core=a===0||a===2||a===7||l<4;
  const court=a>=6&&a<=8;
  if(core){
    surface(0,l,y,h,0,cream);
    if(l>4){
      const u=l*.39;
      surface(u,l-u,y,h,.09,k.uv('rooms',start/20,(start+1)/20));
      for(const x of [u,l-u])rib(x-.09,x+.09,y,h,.075,.21,dark);
    }
  }else{
    surface(0,l,y,h,0,k.uv('rooms',start/20,(start+bays)/20));
    for(let j=1;j<bays;j++){
      const u=j*l/bays;
      rib(u-.28,u+.28,y,h,-.04,.105,ivory,top,edge);
      k.detail(()=>surface(u-.028,u+.028,y,h,.119,cream));
    }
    // The exposed wing has shallow sills. The recessed arms have
    // continuous bronze courses that turn the corners every four floors.
    for(let j=1;j<35;j++){
      if(court&&j%4===0)continue;
      const low=y+j*pitch-.43;
      surface(0,l,low,low+.91,.15,ivory);
      if(a===4||a===6)k.detail(()=>cap(0,l,low+.91,0,.15,top));
    }
  }
  if(court)for(let j=4;j<35;j+=4)belt(k,w,y+j*pitch-.28,a,s);
  rib(-.12,.29,y,h,-.12,.18,ivory,top,edge);
  if(l>9)rib(l-.32,l+.11,y,h,-.12,.17,ivory,top,edge);
  rib(-.19,l+.19,h-.59,h+.04,-.15,.34,cream,top);
  if(l>6)surface(.29,l-.29,h-.38,h-.25,.35,k.uv('liner'));
}

export function apartment(k,t,lift){
  const {site:{base},rect,proxy,volume}=k;
  const {side:s,h}=t,x=-8.16+s*30.12;
  const box=(a,b,c,d)=>s>0?[x+a,x+b,c,d]:[x-b,x-a,c,d];
  const plan=[[-6.6,-1.44],[5.33,-1.44],[5.33,9.6],[7.73,9.6],
    [7.73,29.45],[-7.73,29.45],[-7.73,25.38],[-22.98,25.38],
    [-22.98,16.97],[-7.73,16.97],[-7.73,9.6],[-6.6,9.6]]
    .map(([a,b])=>[x+s*a,b]);
  if(s<0)plan.reverse();
  const roof=h-8.36;
  const faces=k.tier(plan,base,roof,0x858b87);
  for(const [i,w] of faces.entries()){
    const a=(s>0?i:plan.length-2-i+plan.length)%plan.length;
    rooms(k,w,base,roof,i+lift*5,a,s);
  }
  for(const b of [box(-7.73,7.73,9.6,29.45),box(-6.6,5.33,-1.44,9.6),box(-22.98,-7.73,16.97,25.38)])
    proxy(b,base,roof,0xc4c4bd,-14);

  // Open mechanical wells with separate fans. The gap between the two
  // inner arms stays open all the way from the podium to the roof.
  for(const i of [0,1]){
    const cx=x-s*(12.13+6.18*i),z=20.98;
    k.plant(cx,z,4.6,4.1,roof,1.45);
    volume(rect(cx-2.3,cx+2.3,z-2.05,z+2.05),roof,roof+1.52);
  }
  for(const w of faces)k.edge(w,0,w.length,roof,.87);
  const head=box(-6,4.96,-.8,9.21);
  k.shed(head,roof,h-3.27);
  proxy(head,roof,h-3.27,cream,0);
  const spine=box(-6.76,6.76,10.08,25.84);
  k.shed(spine,roof,h-1.83);
  proxy(spine,roof,h-1.83,ivory,0);
  const [l,r,a,b]=k.helipad(x,17.96,15.8,15.8,h-1.83,h,0x616963);
  volume(rect(l,r,a,b),h-.5,h,lift);
  proxy([l,r,a,b],h-1.83,h,edge,0);
  return [x,17.96];
}
