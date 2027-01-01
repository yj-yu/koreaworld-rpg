// Heungkuk faces the bend in the avenue. A broad curtain wall sweeps
// back behind the open frame above the eastern end. The narrower rear
// elevation is limestone with a repeating grid of individual openings.
import { grid } from './saemunan-glass.mjs';

const {round,max}=Math;
const stone=0xd3d1c8,cap=0xe7e6df,steel=0x768794,shadow=0x394650;
const brown=0x908379,lime=0xc3b9a2,buff=0xb3a78f;
export function heungkuk(k){
  const {base,roof:y,floors}=k.site;
  const north=[[-18.99,-19.7],[-2,-19.7],[5,-19.7]];
  for(let i=1;i<=12;i++){
    const t=i/12;
    north.push([5+26.16*t,-19.7+6.76*t*t]);
  }
  const plan=[...north,[31.16,2.83],[29.42,2.83],[29.42,14.91],[-13.14,14.91],
    [-13.14,6.46],[-17.39,6.46]];
  const sides=k.tier(plan,base,y,0x60927c);
  k.proxy([-17.4,5.2,-19.56,4.23],base,y,0x587287);
  k.proxy([5.2,31.1,-16.18,3.68],base,y,0x788c9c);
  k.proxy([-13.14,29.42,3.68,14.91],base,y,stone);
  const rows=floors-2;
  for(const [i,w] of sides.entries()){
    const {length:l,extrusion:rib,surface}=w;
    const front=i<north.length-1,curve=front&&i>=2;
    if(front){
      const n=curve?1:round(l/1.7);
      grid(k,w,0,l,base,y,rows,n,2+i,0);
      for(let j=0;j<n;j++){
        const u=j*l/n;
        rib(u-.048,u+.048,base,y,-.054,.17,steel,cap);
      }
      for(let j=1;j<rows;j++){
        const h=base+(y-base)*j/rows;
        surface(0,l,h-.17,h+.06,.028,steel);
        if(i<2||j%3===0)w.cap(-.025,l+.025,h+.07,.011,.24,cap);
      }
      rib(0,l,y-.96,y,-.04,.37,stone,cap);
      if(curve){
        const top=y+3.02;
        k.edge(w,0,l,y,3.02);
        surface(0,l,y,top,.045,k.uv('reveal',0,.1,.38,.21));
      }else k.edge(w,0,l,y);
      continue;
    }
    if(l<3)surface(0,l,base,y,0,stone);
    else if(i===north.length-1){
      grid(k,w,0,l,base,y,rows,8,13,0);
      // Horizontal shading over the east glass. Deeper end caps
      // separate the office glazing from the stair wall.
      for(let m=1;m<rows*6;m++){
        const h=base+(y-base)*m/(rows*6);
        rib(.25,l-.25,h-.061,h+.057,-.054,.42,0xab9c8b,cap,shadow);
      }
      for(const u of [.23,l-.23])rib(u-.21,u+.21,base,y,-.05,.49,stone,cap);
    }else{
      grid(k,w,0,l,base,y,rows,max(1,round(l/3.04)),i+3,0,true);
      for(const u of [.15,l-.15])rib(u-.15,u+.15,base,y,-.03,.09,stone,cap);
      rib(0,l,y-1.21,y,-.05,.14,stone,cap);
    }
    if(i===north.length-1)k.edge(w,1.16,l,y);
    else k.edge(w,0,l,y);
  }
  // Roof parapet behind the last piece of the curved wind screen.
  const pier=sides[north.length-1];
  k.edge(pier,0,1.16,y,3.02);
}

// Two stone ends enclose the recessed glazing on the north side.
// A tall slot and the rear stack of plant rooms read as a second
// volume from the southern service street.
export function concordian(k){
  const {base,roof:y,floors}=k.site;
  const plan=[[-28.93,-13.94],[-23.68,-13.94],[-23.68,-12.88],
    [18.97,-12.88],[18.97,-14.29],[27.82,-14.29],[27.82,4.11],
    [24.83,4.11],[24.83,13.92],[-28.93,13.92]];
  k.proxy([-28.93,27.82,-13.59,4.2],base,y,0x677e80);
  k.proxy([-28.93,24.83,4.2,13.92],base,y,lime);
  const rows=floors-2;
  for(const [i,w] of k.tier(plan,base,y,0x7a8580).entries()){
    const {length:l,surface,extrusion:rib}=w;
    if(i===2){
      grid(k,w,0,l,base,y,rows,25,0,0);
      for(let j=0;j<=25;j++){
        const u=l*j/25,d=j%5===0?.39:.13;
        rib(u-.065,u+.065,base,y,-.03,d,steel,cap);
      }
      for(let j=1;j<rows;j++){
        const h=base+(y-base)*j/rows;
        rib(0,l,h-.085,h+.086,-.04,.14,shadow,steel);
      }
      rib(-.21,l+.21,y-1.63,y,-.08,1.23,brown,lime);
    }else if(i===8){
      grid(k,w,0,l,base,y,rows,18,4,0,true);
      for(let j=0;j<=18;j++){
        const u=l*j/18;
        rib(u-.12,u+.12,base,y,-.05,.26,lime,cap);
      }
    }else if(i===5||i===9){
      const left=i===5?4.66:8.05;
      surface(0,l,base,y,0,brown);
      grid(k,w,left,l-3.52,base,y,rows,i===5?4:6,7,.02);
      grid(k,w,1.12,3.12,base,y,rows,1,3,.04,true);
      for(const u of [left,l-3.52])rib(u-.24,u+.24,base,y,-.05,.34,buff,lime);
      for(let j=1;j<rows;j++){
        const a=base+j*(y-base)/rows;
        surface(0,left,a-.034,a+.034,.046,shadow);
        surface(l-3.52,l,a-.034,a+.034,.046,shadow);
      }
    }else{
      surface(0,l,base,y,0,brown);
      if(l>4){
        grid(k,w,.59,l-.59,base,y,rows,max(1,round(l/3.9)),6,.028,true);
        rib(0,l,base,base+1.2,-.09,.31,buff,lime);
      }
    }
    rib(0,l,y-.64,y,.01,.18,steel,lime);
    k.edge(w,0,l,y);
  }
}
