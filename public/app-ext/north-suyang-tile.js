// The ochre and ivory courses turn the corner together. Colour changes
// in a few runs suggest replacement tiles, with no separate texture.
const honey=[0xd39d59,0xc99050,0xc58941,0xe0ad6b,0xcf995c,0xb98a52];
const milk=[0xe7dec2,0xd6cbaa,0xded5ba,0xeee6ce,0xd2cbba];
const joint=0x9a8e7e,slate=0x595a57;

export function bands(m,a,b,j,near){
  m.block(0,j,0,a*2,.72-j,b*2,0x91887b);
  const strips=[.72,3.49,4.30,6.08,7.24,9.03,9.72];
  for(let i=0;i<6;i++){
    const y=strips[i],h=strips[i+1]-y,ivory=i%2;
    m.block(0,y,0,2*a,h,2*b,ivory?0xdcd4bd:0xc58e4a);
    if(!near)continue;
    const rows=Math.round(h/.107),c=ivory?milk:honey;
    const f=(x,r,w,H,tone,s=0)=>{
      const pt=(u,h)=>s?[a+.022,h,b-u]:[a-u,h,b+.022];
      const edge=[pt(x+w,r),pt(x,r),pt(x,r+H),pt(x+w,r+H)];
      m.face(s?edge.reverse():edge,tone,true);
    };
    for(let r=0;r<rows;r++){
      const h0=h/rows,base=y+h0*r,p=i*31+r;
      for(const side of [0,1]){
        const width=2*(side?b:a);
        f(0,base,width,.012,ivory?0xb8b19e:0xa97f52,side);
        for(let k=0;k<(side?3:7);k++){
          const x=((k*17+p*13+side*7)%Math.floor((side?width:19)/.318)+.5*(r%2))*.318;
          f(x,base+.017,Math.min(width-x,.308),h0-.021,c[(k+p*7)%c.length],side);
        }
      }
    }
  }
  if(!near)return;
  for(let x=-a+.66;x<a;x+=1.125)m.face([[x,.72,b+.022],[x,.12,b+.022],
    [x+.019,.12,b+.022],[x+.019,.72,b+.022]],0x635e55,true);
}

export function roof(m,a,b,near){
  const w=2*a,d=2*b;
  m.block(0,9.72,0,w+.16,.09,d+.18,0x655b4d);
  m.block(0,9.81,0,w+.32,.12,d+.35,0xada797);
  m.block(0,9.93,0,w+.36,.07,d+.38,slate);
  if(!near)return;
  for(const side of [-1,1]){
    m.block(0,10,side*b,w+.2,.182,.14,joint,true);
    m.block(0,10.182,side*b,w+.32,.055,.2,0xccc3b3,true);
    m.hit(0,side*b,w+.32,.2,10.237,9.9);
    m.block(a*side,10,0,.15,.23,d,joint,true);
    m.hit(a*side,0,.15,d,10.23,9.93);
  }
  for(let i=-19;i<20;i+=1.5)m.block(i,10,-.03,.046,.018,d-.16,0x72726c,true);
  for(const u of [-15,-5,6,16]){
    m.block(u,10,-1.1,.95,.09,.7,slate,true);
    m.block(u,10.09,-1.1,.73,.71,.53,0xb9ad93,true);
    m.block(u,10.8,-1.1,.82,.073,.61,0x807b71,true);
    for(const x of [u-.17,u+.17])m.block(x,10.873,-1.1,.23,.21,.24,0x665451,true);
    m.block(u,11.083,-1.1,.91,.075,.68,0xc5bdaa,true);
    m.hit(u,-1.1,.82,.62,11.158,9.98);
  }
}
