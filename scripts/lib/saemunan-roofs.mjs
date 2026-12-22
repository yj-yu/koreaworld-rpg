// All four pads were compared in two views. The equipment occupies
// different sides of each pad and must leave its lift landing clear.
const steel=0x667682,bright=0xd5d6ce;
function fan(k,x,z,w,d,h=2.02){
  const y=k.site.roof;
  k.plant(x,z,w,d,y,h);
  k.volume(k.rect(x-w/2,x+w/2,z-d/2,z+d/2),y,y+h+.082);
}

function clearance(k,w,d,tint,turn=false){
  const {h,roof,landing:[x,z]}=k.site;
  const room=[x-w*.43,x+w*.43,z-d*.43,z+d*.43];
  k.shed(room,roof,h-1.22);
  k.proxy(room,roof,h,bright,0);
  const pad=k.helipad(x,z,w,d,h-1.22,h,tint,{turn});
  k.volume(k.rect(...pad.slice(0,4)),h-1.22,h,0);
}

// The stepped frame along the curved glass is open at the top. Leave
// clear space at both ends of the bridge and over the equipment court.
function heungkuk(k){
  const {roof:y}=k.site;
  clearance(k,13.61,13.54,0x749690,true);
  k.shed([-2.77,4.89,-7.19,4.84],y,y+4.65);
  fan(k,1.24,7.73,6.8,3.67,1.91);
  for(const x of [9.31,16.31,23.31])fan(k,x,8.7,5.98,3.36);
  const top=y+5.72;
  for(let i=0;i<8;i++){
    const x=7.4+i*2.83,z=-10.4+(i/7)**2*4.5;
    k.box([x-.17,x+.17,z,1.7],top-.37,top,steel,bright);
    k.box([x-.16,x+.16,z-.04,z+.25],y,top-.37,steel,bright);
  }
  k.box([6.55,28.05,1.33,2.47],y,top,steel,bright);
  k.box([-15.65,4.9,-9.42,-8.29],y,y+1.33,steel,bright);
}

function concordian(k){
  const {roof:y}=k.site;
  clearance(k,15.62,15.21,0x7f897c,true);
  k.shed([-17.36,9.49,1.56,11.46],y,y+4.54);
  for(const x of [-22.98,-13.48,-3.98])fan(k,x,-8.31,8.42,5.13,2.42);
  for(let i=0;i<5;i++)k.box([-18.03+i*5,-17.52+i*5,-4.29,1.54],y,y+.5,steel);
  k.shed([-27.32,-19.61,3.63,10.81],y,y+3.23);
  for(const x of [18.71,23.41])k.box([x,x+.42,3.3,11.34],y,y+.63,steel);
}

function sTower(k){
  const {roof:y}=k.site;
  clearance(k,11.77,12.08,0x7896a5);
  for(const z of [-5.51,5.66]){
    for(const x of [-9.91,-3.41,3.04])fan(k,x,z,5.64,3.83,2.19);
  }
  k.box([-14.54,6.02,-.32,.32],y,y+.66,steel);
}

// Officia's central row of plant rooms is flanked by two recessed
// strips. Ribs cross each strip from the core to the outer stone band.
function officia(k){
  const {roof:y}=k.site;
  clearance(k,10.83,10.59,0xbeb6a1);
  for(const bounds of [[-16.36,-7.68,-4.23,4.39],[5,15.05,-4.23,4.41],[16.27,24.17,-4.23,4.41]])
    k.shed(bounds,y,y+4.24);
  fan(k,-22.26,0,7.69,5.37,2.71);
  for(const x of [-8.37,4.99,12.28,19.56])fan(k,x,9.18,5.58,3.56,2.05);
  for(const s of [-1,1]){
    const span=(a,b)=>s<0?[-b,-a]:[a,b];
    const top=y+3.88;
    k.box([-26.47,24.72,...span(12.45,14.98)],y,top,steel,bright);
    for(let j=0;j<7;j++){
      const x=-23.11+j*7.24;
      k.box([x-.19,x+.19,...span(4.25,12.5)],top-.5,top,steel,bright);
      k.box([x-.19,x+.19,...span(4.25,4.69)],y,top-.5,steel,bright);
    }
  }
}

export function saemunanRoof(kit){
  const fit={H:heungkuk,C:concordian,S:sTower,O:officia};
  fit[kit.site.wing](kit);
}
