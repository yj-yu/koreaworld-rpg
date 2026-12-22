// Facades face the streets on the diagonal grid west of Sungnyemun.
// Dimensions are local metres, including the off-centre roof gardens.
const nickel=0xb5c0c8,iron=0x4c5b65,bronze=0x756457;
const porcelain=0xe0dfd8,granite=0xaaa89c;
const {min,max,round,ceil}=Math;

function curtain(k,w,i,y,top,rows,pitch=1.54,d=0){
  const n=max(1,round(w.length/pitch));
  const count=ceil(n/32);
  for(let j=0;j<count;j++){
    const first=Math.floor(n*j/count),last=Math.floor(n*(j+1)/count),cols=last-first;
    const offset=(i*9+j*17)%(33-cols);
    w.surface(w.length*first/n,w.length*last/n,y,top,d,
      k.uv('office',offset/32,(offset+cols)/32,rows/25,0));
  }
  return n;
}

function spandrels(k,w,y,top,n,h,d,tint){
  const {length:l,surface,cap,end}=w;
  for(let i=0;i<=n;i++){
    const a=y+i*(top-y)/n;
    const lower=i?a-h/2:y,upper=i<n?a+h/2:top;
    surface(0,l,lower,upper,d,tint);
    // The width, height and tint of the band are common to both
    // ranges. Only show its returns and end caps at street distance.
    k.detail(()=>{
      cap(0,l,upper,-.014,d,nickel);
      cap(0,l,lower,d,-.014,iron);
      end(0,lower,upper,-.014,d,tint);
      end(l,lower,upper,d,-.014,tint);
    });
  }
}

// Both end walls of AIA carry long silver diagonals. Clip each rod to
// the glass once and give it a narrow return. A per-floor segment would
// leave seams at the slab edges. Separate the two layers at crossings.
function braces(k,w,low,high){
  const {p,length:l}=w;
  const length=l-.54,pitch=length/9,slope=pitch/8.91;
  const height=high-low;
  for(const dir of [-1,1]){
    const depth=dir<0?.268:.369;
    for(let i=0;i*pitch<length+slope*height;i++){
      const a=i*pitch;
      const Y=max(0,(a-length)/slope),H=min(height,a/slope);
      if(H-Y<.14)continue;
      const u=y=>.27+(dir>0?length-a+slope*y:a-slope*y);
      const at=(y,s,d)=>p(u(y)+s,low+y,d);
      const lb=at(Y,-.077,depth),lt=at(H,-.077,depth);
      const rt=at(H,.077,depth),rb=at(Y,.077,depth);
      k.face([lb,lt,rt,rb],0x839398);
      k.face([at(Y,-.077,.04),at(H,-.077,.04),lt,lb],0x566473);
      k.face([rb,rt,at(H,.077,.04),at(Y,.077,.04)],nickel);
    }
  }
}

function aia(k){
  const {base:y,roof:top,floors}=k.site;
  const bounds=[-27,18.85,-14.49,12.56];
  const faces=k.tier(k.rect(...bounds),y,top,nickel);
  k.proxy(bounds,y,top,0x899fa8);
  const n=floors-2;
  for(const [i,w] of faces.entries()){
    const {length:l,extrusion:rib}=w;
    const columns=curtain(k,w,i,y,top,n,1.48);
    if(i%2){
      braces(k,w,y,top);
      for(let r=1;r<n;r++){
        const a=y+r*(top-y)/n;
        w.surface(0,l,a-.069,a+.038,.032,iron);
      }
    }else{
      for(let j=1;j<columns;j++){
        const a=l*j/columns;
        rib(a-.047,a+.047,y,top,-.015,.135,nickel);
      }
      spandrels(k,w,y,top,n,.39,.49,nickel);
      for(let r=1;r<n;r++){
        const a=y+r*(top-y)/n;
        w.surface(0,l,a-.14,a-.051,.501,iron);
      }
    }
  }
  // The long glazed walls project beyond the braced ends.
  for(const z of [bounds[2],bounds[3]])for(const x of [bounds[0],bounds[1]]){
    const a=x<0?x-1.32:x-.07;
    k.box([a,a+1.39,z-.21,z+.21],y,top+.67,0x829fa8,nickel);
    const side=k.strip([a,z-.218],[a+1.39,z-.218]);
    for(let j=1;j<n;j++){
      const Y=y+j*(top-y)/n;
      side.surface(0,1.39,Y-.18,Y+.18,0,nickel);
    }
  }
  return faces;
}

function pacific(k){
  const {base:y,roof:top,floors}=k.site;
  const lower=[-23.04,23.03,-18.51,19.41],upper=[-22.62,22.57,-18.08,18.96];
  const podium=k.tier(k.rect(...lower),y,y+8.3,iron);
  for(const [i,w] of podium.entries()){
    curtain(k,w,i,y,y+8.3,2);
    spandrels(k,w,y,y+8.3,2,.68,.28,nickel);
  }
  k.proxy(lower,y,y+8.3,0x82959c);
  const faces=k.tier(k.rect(...upper),y+8.3,top,nickel);
  k.proxy(upper,y+8.3,top,0x70868f);
  for(const [i,w] of faces.entries()){
    const {length:l,extrusion:rib,surface}=w;
    const n=curtain(k,w,i,y+8.3,top,floors-4);
    spandrels(k,w,y+8.3,top,floors-4,.35,.23,0x82939d);
    for(let j=0;j<=n;j+=2){
      const t=j*l/n;
      rib(t-.095,t+.095,y+8.3,top,-.04,.346,iron,nickel);
    }
    const span=i%2?5.61:8.11;
    for(const a of [0,l-span]){
      rib(a,a+span,y+8.3,top,-.024,.49,0x405364);
      for(let j=1;j<5;j++){
        const x=a+j*span/5;
        rib(x-.17,x+.17,y+8.3,top,.46,.83,nickel);
      }
      for(let j=1;j<floors-4;j++){
        const aY=y+8.3+j*(top-y-8.3)/(floors-4);
        surface(a,a+span,aY-.25,aY+.03,.52,0x778994);
      }
    }
  }
  return faces;
}

// Sunhwa Tower has a banded service bay. Keep the south return within
// the narrow space between the north wall of Orange Center and the road.
function sunhwaOffice(k){
  const {base:y,roof:top,floors}=k.site;
  const lower=[-13.68,17.45,-11.44,11.36];
  const upper=[-13.06,16.92,-10.7,10.68];
  const n=floors-2,step=(top-y)/n;
  let rim;
  for(const [a,b,bounds] of [[0,13,lower],[13,n,upper]]){
    const low=y+a*step,high=y+b*step;
    rim=k.tier(k.rect(...bounds),low,high,granite);
    k.proxy(bounds,low,high,0x927c73);
    for(const [i,w] of rim.entries()){
      const {length:l,extrusion:rib}=w;
      curtain(k,w,i,low,high,b-a);
      spandrels(k,w,low,high,b-a,.91,.29,0x9b7b69);
      const start=i===3?.22:l-3.31;
      rib(start,start+3.12,low,high,-.13,.45,bronze);
      for(let j=a;j<b;j++){
        const Y=y+step*j;
        w.surface(start+.67,start+2.52,Y+.64,Y+step-.64,.47,k.uv('vent'));
      }
      rib(.03,.46,low,high,-.18,.38,granite);
      rib(l-.46,l-.03,low,high,-.18,.38,granite);
    }
  }
  return rim;
}

function orange(k){
  const {base:y,roof:top,floors}=k.site;
  const bounds=[-12.47,20.3,-17.43,17.43];
  const rim=k.tier(k.rect(...bounds),y,top,granite);
  k.proxy(bounds,y,top,0x688287);
  for(const [i,w] of rim.entries()){
    const {length:l,extrusion:rib,surface}=w;
    curtain(k,w,i,y,top,floors-2);
    spandrels(k,w,y,top,floors-2,.38,.211,0x65767a);
    const core=i%2?l*.32:l*.19;
    const left=(l-core)/2;
    for(const x of [.6,left,l-left,l-.6]){
      rib(x-.47,x+.47,y,top,-.16,.82,porcelain);
      surface(x-.19,x+.19,y,top,.832,granite);
    }
    const mid=y+(top-y)*12/(floors-2);
    for(const h of [y+1.2,mid,top-.52])rib(0,l,h-.47,h+.47,-.086,.8,porcelain);
    if(i%2===1){
      rib(left+.47,l-left-.47,y,top,-.03,.31,0x364a53);
      surface(left+.6,l-left-.6,y+1.77,top-1.17,.336,k.uv('office',0,.1875,.68,0));
      for(let j=-1;j<=1;j++){
        const x=l/2+j*core*.215;
        rib(x-.074,x+.074,y,top,.32,.6,granite);
      }
    }
  }
  return rim;
}

function finance(k){
  const {base:y,roof:top,floors}=k.site;
  // The east end contains the entry and the yard is on the opposite end.
  const west=[-17.24,9.91,-10.94,8.16];
  const east=[9.91,24.39,-6.34,12.38];
  const step=(top-y)/(floors-2);
  const rim=k.tier(k.rect(...west),y,top,granite);
  k.proxy(west,y,top,0x708091);
  const lowTop=top-2*step;
  const wing=k.tier(k.rect(...east),y,lowTop,nickel);
  k.proxy(east,y,lowTop,0x97a9b3);
  for(const [i,w] of rim.entries()){
    const {length:l,extrusion:rib}=w;
    const n=curtain(k,w,i,y,top,floors-2);
    for(let j=0;j<=n;j++){
      const a=j*l/n;
      rib(a-.118,a+.118,y,top,-.034,j%3?.28:.41,j%3?0x788c9c:nickel);
    }
    const a=i<2?.39:l-1.89;
    rib(a,a+1.5,y,top,-.06,.53,nickel);
    spandrels(k,w,y,top,floors-2,.34,.174,iron);
  }
  for(const [i,w] of wing.entries()){
    const {length:l,extrusion:rib}=w;
    curtain(k,w,i,y,lowTop,floors-4);
    spandrels(k,w,y,lowTop,floors-4,.71,.48,nickel);
    for(const a of [.54,l-.54])rib(a-.38,a+.38,y,lowTop,-.05,.46,iron);
    k.edge(w,0,l,lowTop,.79);
  }
  k.garden([12.1,21.8,-4.9,-3.28],lowTop);
  k.shed([12,22,4.13,10.12],lowTop,lowTop+3.71);
  return rim;
}

function bank(k){
  const {base:y,roof:top,floors}=k.site;
  const lower=[-19.43,18.35,-21.28,5.38],upper=[-15.42,16.07,-20.15,4.93];
  const pitch=(top-y)/(floors-2);
  let rim;
  for(const [a,b,bounds] of [[0,4,lower],[4,floors-2,upper]]){
    const low=y+a*pitch,high=y+b*pitch;
    rim=k.tier(k.rect(...bounds),low,high,porcelain);
    k.proxy(bounds,low,high,0x818da2);
    for(const [i,w] of rim.entries()){
      const {length:l,extrusion:rib,surface}=w;
      curtain(k,w,i,low,high,b-a);
      spandrels(k,w,low,high,b-a,.59,.47,porcelain);
      const side=i%2?l*.16:l*.11;
      for(const t of [0,l-side]){
        rib(t,t+side,low,high,-.15,.77,0xc0c3c7);
        for(let j=0;j<3;j++){
          const x=t+.41+j*(side-.95)/2;
          surface(x,x+.16,low,high,.785,iron);
        }
      }
      if(a===4)rib(0,l,high-1.48,high,-.18,.87,porcelain);
    }
  }
  return rim;
}

export function offices(k){
  const build={A:aia,P:pacific,S:sunhwaOffice,O:orange,F:finance,H:bank};
  // A street tile can unload before the skyline does. Keep the lower
  // floors below each office, including the finance wing's step.
  const lobbies={
    A:[[-27,19,-14.6,12.9]],P:[[-23,23,-18.3,19.2]],
    S:[[-13.6,18.35,-11.8,12]],O:[[-12.3,21.85,-17.9,17.6]],
    F:[[-17,10,-11.4,8],[10,24.5,-6.6,12.3],[-4,10,8,12.3]],
    H:[[-19.4,18.45,-21.6,6.05],[-11.9,14,6.05,10.2]],
  };
  for(const box of lobbies[k.site.wing])k.proxy(box,-3,k.site.base,0x69818d,-1);
  return build[k.site.wing](k);
}
