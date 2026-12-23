// The cadastral height and the painted landing stay fixed. Service
// details sit on the surfaces of the existing lift housings and fans.
const white=0xe5e0d4,sea=0x6e917d,metal=0x616765;
const charcoal=0x354345,silver=0xb8c2c2;
const {round,min}=Math;

function roofPanels(k,box,h,shade){
  const [l,r,a,b]=box;
  k.roof(k.rect(l+.16,r-.16,a+.16,b-.16),h+.016,shade);
  const nx=round((r-l)/1.97),nz=round((b-a)/1.96);
  for(let j=1;j<nx;j++){
    const x=l+(r-l)*j/nx;
    k.roof(k.rect(x-.027,x+.027,a+.138,b-.138),h+.028,0x848b8b);
  }
  for(let j=1;j<nz;j++){
    const z=a+(b-a)*j/nz;
    k.roof(k.rect(l+.138,r-.138,z-.027,z+.027),h+.037,0x919692);
  }
}

// The two smaller east roofs and the three-armed north roof have a row
// of slim dark slots. The raised walkable area itself remains level.
function grilles(k,x,z,h,w,d,n){
  for(let i=0;i<n;i++){
    const u=x+w*(i-(n-1)/2)/n;
    const left=u-.24*w/n,right=u+.24*w/n,a=z-d/2,b=z+d/2;
    k.roof(k.rect(left-.067,right+.067,a-.08,b+.08),h+.052,metal);
    k.roof(k.rect(left,right,a,b),h+.063,charcoal);
    k.detail(()=>{
      for(let j=1;j<=11;j++){
        const t=a+j*d/12;
        k.roof(k.rect(left,right,t-.026,t+.026),h+.075,0x7d898a);
      }
    });
  }
}

export function housing(k,box,y,h){
  k.shed(box,y,h);
  const [l,r,a,b]=box;
  const slim=r-l<3,east=k.site.index===171;
  const seam=slim?0x93a0a2:east?0xc6b79c:0xb9bdb7;
  roofPanels(k,box,h,seam);
  if(east||k.site.index===169)grilles(k,(l+r)/2,(a+b)/2,h,4.49,3.42,4);
  for(const w of k.sides(k.rect(...box))){
    const n=round(w.length/1.46);
    if(w.length<2.1)continue;
    const len=w.length;
    w.surface(.14,len-.14,y+.178,y+.37,.06,metal);
    for(let j=1;j<n;j++){
      const x=j*len/n;
      w.surface(x-.08,x+.08,y+.28,h-.193,.046,white);
      k.detail(()=>w.cap(x-.08,x+.08,h-.25,.051,.22,white));
    }
    // The lip is especially wide over the exposed, slatted vents.
    w.extrusion(-.107,len+.107,h-.172,h-.028,.155,.343,metal,white,charcoal);
  }
}

export function unit(k,x,z,y,w=4.8,d=3.9,h=1.72){
  k.plant(x,z,w,d,y,h);
  k.volume(k.rect(x-w/2,x+w/2,z-d/2,z+d/2),y,y+h+.064);
  const H=y+h;
  // A centre boss and two cross rails over the longitudinal fan guards.
  k.detail(()=>{
    for(const cx of [x-w/4,x+w/4]){
      const r=min(w/5,d*.41);
      k.roof(k.circle(cx,z,r*.221,10),H+.077,silver);
      for(const q of [-.58,.58]){
        const Z=z+q*r;
        k.roof(k.rect(cx-.84*r,cx+.84*r,Z-.042,Z+.042),H+.072,0x8c9da5);
      }
    }
    k.roof(k.rect(x-.057,x+.057,z-d/2+.008,z+d/2-.008),H+.012,metal);
  });
}

export function pad(k,y,w,d=w,turn=false){
  const {h,landing:[x,z]}=k.site;
  const box=[x-w*.367,x+w*.367,z-d*.367,z+d*.367];
  if(h-y>2.04){
    k.shed(box,y,h-1.59);
    k.proxy(box,y,h-1.59,white,0);
    y=h-1.59;
  }
  const [l,r,a,b]=k.helipad(x,z,w,d,y,h,sea,{turn});
  // Slim perimeter beam beneath the painted deck. The emergency lights
  // stay on the outward face above this beam.
  for(const q of k.sides(k.rect(l,r,a,b))){
    const len=q.length;
    q.surface(0,len,h-.484,h-.417,.019,metal);
    q.surface(0,len,h-.117,h-.024,.019,white);
    k.detail(()=>{
      const n=round(len/1.51);
      for(let j=1;j<n;j++){
        const x=j*len/n;
        q.surface(x-.041,x+.041,h-.478,h-.046,.048,white);
      }
    });
  }
  k.volume(k.rect(x-w*.32,x+w*.32,z-d*.32,z+d*.32),y,h-.47);
  k.volume(k.rect(l,r,a,b),h-.5,h,0);
  k.proxy([l,r,a,b],y,h,sea,0);
}

export function terrace(k,y,w,d){
  const {h,landing:[x,z]}=k.site,b=[x-w/2,x+w/2,z-d/2,z+d/2];
  const p=k.rect(...b);
  k.shed(b,y,h-.27);
  k.block(...b,h-.27,h-.085,metal,white);
  k.volume(p,h-.27,h,0);
  k.proxy(b,y,h,white,0);
  const north=k.site.index===170;
  for(const wall of k.sides(p)){
    const {length:l}=wall;
    wall.surface(.31,l-.31,h-.84,h-.32,.043,k.uv('vent'));
    wall.extrusion(-.061,l+.061,h-.162,h,-.21,.342,metal,white,charcoal);
    k.detail(()=>{
      for(let u=.57;u<l;u+=1.15)wall.cap(u-.074,u+.074,h-.32,.06,.46,metal);
      for(let j=0;j<5;j++){
        const x=l*(j+1)/6;
        wall.surface(x-.095,x+.095,y+.37,h-.162,.091,white);
      }
    });
  }
  roofPanels(k,b,h-.085,north?0xc5b291:0xcac8bd);
  if(north)grilles(k,x,z,h-.085,4.61,4.16,3);
  else{
    for(const sign of [-1,1]){
      const a=x+sign*4.373;
      grilles(k,a,z,h-.085,1.28,6.66,2);
    }
  }
}
