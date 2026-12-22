// The upper floors occupy only part of each shop block. Heights and
// floor counts are pinned in the generator, setbacks are estimates.
import { grid } from './saemunan-glass.mjs';
import { fan,landing } from './boramae-roofs.mjs';
import { oval } from './boramae-oval.mjs';

const {round,max,min}=Math;
const white=0xe6e2d8,light=0xeee8dc,green=0x739181,gray=0x637075;
const bevel=0xa7aba9,blue=0x546f83;

function floors(k,w,low,high,rows,seed,part,open=false){
  const {length:l,surface,extrusion:rib}=w;
  const dy=(high-low)/rows;
  grid(k,w,0,l,low,high,rows,max(1,round(l/(open?2.8:1.91))),seed,0,open);
  if(!open){
    for(let n=0;n<rows;n++){
      const y=low+dy*n;
      surface(.002,l-.002,y,y+dy*part,.048,k.style.stone);
      if(n%4===3)rib(-.018,l+.018,y-.1,y+.19,-.04,.18,k.style.trim,white,gray);
    }
  }
  rib(-.11,l+.11,high-.71,high,-.08,.33,k.style.stone,light,gray);
  k.edge(w,0,l,high,.78);
}

function pier(w,u,a,b,width,paint,depth=.28){
  w.extrusion(u-width/2,u+width/2,a,b,-.02,depth,paint,light,gray);
}

export function academy(k,shopBlock){
  const {roof:y,floors:count}=k.site;
  const step=20.9;
  shopBlock(k,[-32.26,23.71,-25.71,20.57],step,3,[6,5]);
  const west=-28.47,east=14.83,north=-27.23,south=19.52;
  const L=-13.95,R=2.46,z=-16.16,Z=-6.24;
  const ring=[[west,north],[L,north],[L,z],[R,z],[R,north],[east,north],
    [east,south],[R,south],[R,Z],[L,Z],[L,south],[west,south]];
  for(const [i,w] of k.tier(ring,step,y,green).entries()){
    const long=i===5||i===11,core=i===2||i===8;
    const {length:l}=w;
    floors(k,w,step,y,count-5,i+4,.34,!long&&!core&&l<14);
    if(long){
      for(const v of [.17,.47,.57,.81])pier(w,l*v,step,y,.58,white,.365);
      const a=l*.47,b=l*.57;
      w.extrusion(a+.29,b-.29,step,y,-.01,.247,bevel,white);
      grid(k,w,a+.98,b-.98,step,y,count-5,1,i,.275,true);
    }else if(core){
      for(let j=1;j<5;j++)pier(w,l*j/5,step,y,.3,gray);
    }else{
      pier(w,.6,step,y,1.2,white);
      pier(w,l-.6,step,y,1.2,white);
    }
  }
  for(const [l,r] of [[west,L],[R,east]])k.proxy([l,r,north,south],step,y,0xb2bec7);
  k.proxy([L,R,z,Z],step,y,blue);
  landing(k,12.51,12.51,0x57796d);
  k.shed([L+.42,R-.48,z+.37,Z-.79],y,y+3.72);
  k.shed([west+1,L-.55,north+1.42,north+11.21],y,y+2.62);
  k.shed([R+1,east-1.12,north+1,north+8.44],y,y+3.85);
  fan(k,8.28,4.18,7.06,5.97);
  fan(k,8.28,12.02,7.06,5.95);
  k.garden([-9.58,-2.83,11.5,16.2],step);
}

export function nasan(k,shopBlock){
  const {roof:y,floors:count}=k.site;
  const step=24.21;
  // A single notched terrace joins the shops without a dividing wall.
  const back=[[-27.58,-56.54],[24.54,-56.54],[24.54,-46.61],
    [10.14,-46.61],[10.14,-27.09],[25.94,-27.09],
    [25.94,-1.26],[-27.58,-1.26]];
  shopBlock(k,[-27.58,25.94,-27.09,-1.26],step,4,[6,6],back);
  k.proxy([-27.58,10.14,-56.54,-27.09],k.site.base,step,0xbdb6af);
  k.proxy([10.14,24.54,-56.54,-46.61],k.site.base,step,0xb5ada5);
  // The oval extends past the apartment wall. Support the rim on a
  // terrace below the decks, leaving daylight between the beams.
  const plan=[[-25.77,-38.64],[-13.81,-38.64],[-13.81,-42.1],[10.63,-42.1],
    [10.63,-38.64],[22.44,-38.64],[22.44,-9.63],[12.72,-5.84],
    [-15.94,-5.84],[-25.77,-9.63]];
  for(const [i,w] of k.tier(plan,step,y,0x7b9082).entries()){
    const l=w.length;
    const blank=i===1||i===3||i===6||i===8;
    floors(k,w,step,y,count-6,2+i,.395,blank);
    if(!blank){
      const n=max(2,round(l/7.8));
      for(let j=1;j<n;j++)pier(w,j*l/n,step,y,.61,0xdad2c4);
      for(const s of [.49,l-.49])pier(w,s,step,y,.97,white);
    }
    if(i===7){
      const mid=l/2;
      w.extrusion(mid-1.48,mid+1.48,step,y,-.07,.47,0x7b827d,light);
      grid(k,w,mid-1.09,mid+1.09,step,y,count-6,1,10,.52);
    }
  }
  k.proxy([-25.77,22.44,-38.64,-9.63],step,y,0xaea898);
  k.proxy([-15.94,12.72,-9.63,-5.84],step,y,0x999f9c);
  k.proxy([-13.81,10.63,-42.1,-38.64],step,y,0xbab8ab);
  k.shed([-10.66,7.32,-37.94,-33.82],y,y+2.6);
  fan(k,-15.23,-24.61,6.82,7.52);
  fan(k,11.97,-24.61,6.82,7.52);
  oval(k);
}

export function terrace(k,shopBlock){
  const {roof:y,floors:count}=k.site;
  const step=24.78;
  const shops=[[-33.71,-8.82],[40.66,-8.82],[40.66,34.16],[-23.37,34.16],
    [-30.89,27.32],[-33.71,26.98]];
  shopBlock(k,[-33.71,40.66,-8.82,27.32],step,4,[7,4],shops);
  k.proxy([-23.37,40.66,27.32,34.16],k.site.base,step,0xc9c2ae);
  k.garden([-27.47,-21.15,7.24,25.04],step);
  k.garden([27.38,34.92,-2.42,20.06],step);
  const plan=[[-18.46,1.31],[-6.21,1.31],[-6.21,-8.8],[12.09,-8.8],
    [12.09,1.31],[24.32,1.31],[24.32,18.17],[20.55,22.18],
    [20.55,27.83],[-14.69,27.83],[-14.69,22.18],[-18.46,18.17]];
  for(const [i,w] of k.tier(plan,step,y,green).entries()){
    const l=w.length,core=i===2,short=l<6;
    floors(k,w,step,y,count-6,i+1,.46,core||short);
    if(core){
      for(const u of [1.91,l-1.91])pier(w,u,step,y,3.82,white,.47);
      continue;
    }
    if(short)continue;
    if(i===8){
      for(const u of [2.4,l-2.4])pier(w,u,step,y,4.8,0xded4bd,.38);
      for(const u of [6.49,l-6.49])pier(w,u,step,y,1.84,white,.56);
      const a=l*.37,b=l*.63;
      w.extrusion(a,b,step,y,-.04,.61,0x7c867b,white);
      grid(k,w,a+.19,b-.19,step,y,count-6,5,8,.68);
      for(let j=1;j<5;j++)pier(w,a+j*(b-a)/5,step,y,.23,white,.77);
    }else{
      const d=min(.79,l/8);
      for(const u of [d,l-d])pier(w,u,step,y,d*2,white);
      pier(w,l*.52,step,y,.83,bevel);
    }
  }
  k.proxy([-18.46,24.32,1.31,18.17],step,y,0xb6b6a9);
  k.proxy([-14.69,20.55,18.17,27.83],step,y,0xb7bab2);
  k.proxy([-6.21,12.09,-8.8,1.31],step,y,0xd6d0be);
  for(let j=0;j<4;j++){
    const b=[-7.83+j*1.48,13.69-j*1.48,10.65,21.73-j*1.57];
    k.box(b,y+j*1.28,y+(j+1)*1.28,gray,bevel);
  }
  fan(k,-12.69,9.21,6.82,5.06);
  fan(k,18.4,9.21,6.86,5.06);
  landing(k,16.35,16.32,0x709583);
}
