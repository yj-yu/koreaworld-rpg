// The north office has an eye-shaped service enclosure. The apartments
// have elliptical crowns. On Twin City the two PV tables are separate.
const steel=0x667b89,rim=0xc7ccc9,grit=0x9f9b90,ink=0x26394a,frame=0x8b9b9f;
const {cos,sin,PI,sqrt}=Math;
const oval=(x,z,a,b)=>Array.from({length:24},(_,i)=>{
  const t=PI*i/12;
  return [x+a*cos(t),z+b*sin(t)];
});

function curb(k,plan,y,top){
  for(const w of k.tier(plan,y,top,steel)){
    const {length:l,surface,extrusion:rib}=w;
    surface(0,l,y,top,0,steel);
    surface(.09,l-.09,y+.22,top-.24,.012,k.uv('vent'));
    rib(-.04,l+.04,top-.23,top,-.07,.17,rim);
  }
}

function plant(k,x,z,w,d,Y){
  k.plant(x,z,w,d,Y,1.42);
  k.volume(k.rect(x-w/2,x+w/2,z-d/2,z+d/2),Y,Y+1.48);
}

function panels(k,bounds,y,h,rows,cols){
  const [l,r,a,b]=bounds;
  for(const w of k.box(bounds,y,h,steel,ink)){
    const {length,extrusion,surface}=w;
    if(h-y>1.05)surface(.62,length-.62,y+.19,h-.57,.032,k.uv('vent'));
    extrusion(0,length,h-.24,h,-.03,.09,rim);
  }
  const X=i=>l+.09+(r-l-.18)*i/cols;
  const Z=i=>a+.09+(b-a-.18)*i/rows;
  for(let j=0;j<rows;j++){
    for(let i=0;i<cols;i++){
      const color=(j*3+i*7)%4===0?0x415667:0x334a5b;
      k.roof(k.rect(X(i)+.027,X(i+1)-.027,Z(j)+.037,Z(j+1)-.037),h+.012,color);
    }
    if(!(j%2))k.roof(k.rect(l+.09,r-.09,Z(j)-.045,Z(j)+.045),h+.028,0x8c9da3);
  }
}

// Rails follow each roof setback. The raised kerb turns inwards at the
// corner to avoid projecting over the shop passage below.
function parapet(k,ring,y){
  for(const w of k.sides(ring)){
    const {length:l,extrusion:rib,surface}=w;
    rib(-.04,l+.04,y-.06,y+.39,-.17,.04,steel,rim);
    surface(l,0,y,y+.39,-.17,rim);
    rib(-.056,l+.056,y+.96,y+1.04,-.146,-.034,rim);
    surface(l,0,y+.96,y+1.04,-.146,steel);
    for(let i=0;i<l;i+=1.97){
      rib(i-.046,i+.046,y+.35,y+.96,-.141,-.03,frame);
      surface(i+.046,i-.046,y+.35,y+.96,-.141,frame);
    }
  }
}

export function lifeRoof(k,ring){
  const {roof:y,h,landing:[x,z]}=k.site;
  parapet(k,ring,y);
  const ellipse=oval(x,z,15.08,15.46);
  curb(k,ellipse,y,y+1.98);
  const top=y+1.98;
  k.roof(ellipse,top+.012,grit);
  for(const w of k.sides(ellipse)){
    const {length:l,extrusion:rib,surface}=w;
    rib(-.034,l+.034,top-.09,top+.62,-.13,.06,steel,rim);
    surface(l,0,top,top+.62,-.13,steel);
    rib(0,l,top+.51,top+.68,-.18,.1,rim);
  }
  panels(k,[x-9.28,x+9.28,z-5.82,z+5.82],top,h,8,13);
  for(const side of [-1,1]){
    for(const j of [-1,1])plant(k,x+side*11.65,z+j*2.7,3.63,4.6,top);
    k.shed([x+side*5.35-2.29,x+side*5.35+2.29,z+7.47,z+11.05],top,top+1.91);
    k.shed([x+side*3.55-3,x+side*3.55+3,z-11.46,z-6.51],top,top+2.34);
  }
  k.garden([x-5.3,x+5.3,z+16.71,z+17.82],y);
  k.garden([x-6.2,x+3.5,z-18.11,z-17.36],y);
  k.proxy([x-13,x+13,z-12,z+12],y,top,steel);
  k.proxy([x-9.28,x+9.28,z-5.82,z+5.82],top,h,ink);
}

export function housingRoof(k,ring){
  const {roof:y,h,wing,landing:[x,z]}=k.site;
  parapet(k,ring,y);
  const band=oval(x,z,11.24,8.25);
  if(wing==='A'){
    const top=h-1.03;
    curb(k,band,y,top);
    const bounds=[x-6.72,x+6.72,z-4.96,z+4.96];
    k.box(bounds,top,h,rim,0xa78a72);
    for(const w of k.sides(k.rect(...bounds)))w.cap(.07,w.length-.07,h+.018,-.24,-.016,0xf0eadd);
    k.proxy([x-9,x+9,z-7,z+7],y,top,steel);
    k.proxy(bounds,top,h,grit);
  }else{
    curb(k,band,y,h);
    k.roof(oval(x,z,10.97,8.01),h+.011,ink);
    for(let j=-7;j<=7;j++){
      const dz=j*1.03,radius=10.92*sqrt(1-(dz/8.01)**2);
      const line=k.rect(x-radius,x+radius,z+dz-.09,z+dz+.09);
      k.roof(line,h+.039,0xaebbbd);
    }
    for(let i=-4;i<=4;i++){
      const dx=i*2.2,extent=7.94*sqrt(1-(dx/10.97)**2);
      k.roof(k.rect(x+dx-.045,x+dx+.045,z-extent,z+extent),h+.026,0x647787);
    }
    k.proxy([x-9.4,x+9.4,z-7,z+7],y,h,steel);
  }
  const dir=wing==='B'?1:-1;
  plant(k,x+dir*13.86,z,3.94,3.65,y);
  k.garden([x-4.77,x+3.01,z+dir*9.32-.38,z+dir*9.32+.38],y);
}

export function twinRoofs(k){
  const {roof:y,h,landings:stops}=k.site;
  for(const [i,[x,z]] of stops.entries()){
    const side=i?-1:1;
    const box=[x-10.62,x+10.62,z-8.31,z+8.31];
    panels(k,box,y,h,11,17);
    k.proxy(box,y,h,ink);
    for(const sign of [-1,1]){
      const l=x+side*14.39;
      plant(k,l,z+sign*4.39,4.64,5.61,y);
      k.shed([x-side*14.26-1.78,x-side*14.26+1.78,z+sign*3.8-2.74,z+sign*3.8+2.74],y,y+2.89);
    }
    k.garden([x-8.7,x+6.1,z+9.46,z+10.54],y);
  }
}
