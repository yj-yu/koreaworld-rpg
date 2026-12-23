// Preserve the surveyed lobby outlines, including the clipped corners.
// The upper floors have three or four broad faces and short returns.
import {towerLobby} from './tower-lobby.mjs';
import {supervilleGlass} from './superville-glass.mjs';
import {flats,arcade,shopWing,plinth} from './superville-walls.mjs';
import {courtyard} from './superville-court.mjs';
import {crown,fans} from './superville-roofs.mjs';

const stone=0xc9c6ba,pale=0xe5e1d3;
const shallow=0x528064,fern=0x52785c;
const plans={
  a:[0,1,3,5,6,9,11,13,14,17,19,21,26],
  b:[29,5,8,9,10,12,14,17,19,21,22,25,27],
  c:[1,2,6,11,15,16,20,21,25],
  d:[4,5,9,10,14,15,19,25],
};

function residence(k){
  const {wing,base:y,h,landing:[x,z]}=k.site;
  const triangle=wing==='a'||wing==='b',roof=h-(triangle?8.48:7.06);
  const plan=plans[wing].map(i=>k.outline[i]);
  const faces=k.tier(plan,y,roof,shallow);
  for(const [i,w] of faces.entries())flats(k,w,y,roof,i);
  // Three straight outer walls keep the pointed outline at a distance.
  // A central block fills the space between their inner ends.
  if(triangle){
    const core=[x-8.25,x+8.25,z-7.91,z+7.91];
    k.proxy(core,-7.25,roof,stone);
    for(const w of faces)if(w.length>22)k.facadeProxy(w,w.length-.6,9.15,-7.25,roof,stone);
  }else{
    k.proxy([x-18.15,x+18.15,z-18.15,z+18.15],-8.1,roof,stone);
  }
  crown(k,faces,roof);
}

function shops(k){
  const {base:y,h}=k.site;
  const main=[[-25.73,-19.13],[12.27,-19.74],[12.43,-9],[17.82,-9.08],
    [18.18,.78],[-18.04,1.57],[-18.1,-6.82],[-25.51,-6.64]];
  const top=h-3.97;
  const sides=k.tier(main,y,top,0x7aab87);
  for(const w of sides){
    arcade(k,w,y,top);
    k.edge(w,0,w.length,top,.79);
  }
  k.proxy([-25.61,12.34,-19.46,-6.7],-7,top,stone);
  k.proxy([-18.12,18.21,-8.38,1.3],-7,top,stone);

  const back=[[-8,1.19],[12,1.1],[12.27,40.81],[-7.78,41.25]];
  const terrace=y+3.53;
  for(const w of k.tier(back,y,terrace,fern)){
    shopWing(k,w,y,terrace);
    k.edge(w,0,w.length,terrace);
  }
  k.proxy([-7.86,12.17,1.1,41.1],-7,terrace,stone);
  for(let i=0;i<3;i++){
    const x=3.56+i*3.13;
    fans(k,x,24.32,2.73,3.82,terrace,1.41);
    k.volume(k.rect(x-1.37,x+1.37,22.41,26.23),terrace,terrace+1.48);
  }
  const core=[-6.67,3.96,-15.32,-4.23];
  k.shed(core,top,h-.33);
  k.block(...core,h-.33,h,stone,pale);
  k.volume(k.rect(...core),h-.33,h,0);
  k.proxy(core,top,h,pale,0);
  for(const x of [-22.24,-16.62,-11]){
    fans(k,x,-13.03,4.7,4.11,top,1.6);
    k.volume(k.rect(x-2.35,x+2.35,-15.09,-10.97),top,top+1.67);
  }
  for(const x of [7.72,12.92])k.shed([x,x+3.07,-7.24,-3.46],top,top+2.27);
}

// Pale piers surround the recessed lobbies across the court. The
// retail front repeats the pair of large windows above its wider canopy.
function portal(wing){
  const shop=wing==='shops',tall=wing==='a'||wing==='b';
  function surround({kit,wall,R,l,r,grade,base,soffit:y,top,trim,stone,metal}){
    const {surface,extrusion:rib,cap}=wall;
    for(const j of [-1,1]){
      const c=R+j*(shop?4.86:4.12),a=c-.55,b=c+.55;
      rib(a,b,base,top-.38,.32,.58,stone,pale);
      rib(a-.09,b+.09,y-.14,y+.24,.43,.73,pale);
      for(let i=1;i<9;i++){
        const u=grade(c)+.73*i;
        if(u<top-.44)surface(a,b,u,u+.045,.604,0x948f88);
      }
      if(!shop){
        surface(c-.16,c+.16,y-1.97,y-.99,.612,trim);
        surface(c-.105,c+.105,y-1.88,y-1.12,.626,kit.uv('light'));
      }
    }
    const lo=y+.43,hi=top-.39;
    if(hi>lo+.4){
      const n=shop?6:tall?4:3;
      for(let i=0;i<n;i++){
        const a=l+(r-l)*i/n,b=l+(r-l)*(i+1)/n;
        surface(a,b,lo,hi,.311,kit.uv('podium',i%4/4,(i%4+1)/4));
        rib(a-.041,a+.041,lo,hi,.21,.375,metal);
      }
      rib(l,r,lo-.11,lo+.11,.07,.42,trim);
    }
    if(tall){
      rib(l-.16,r+.16,y+.29,y+.39,3.39,3.71,pale);
      for(let i=0;i<9;i++){
        const x=l+(r-l)*(i+.5)/9;
        kit.detail(()=>cap(x-.073,x+.073,y+.058,2.95,.61,trim));
      }
    }
  }
  return {stone:shop?0xb3aca0:0xd0ccc1,metal:0xb6c2be,trim:tall?0x566762:0x737271,
    pairs:shop?3:1,blade:shop,span:shop?4.42:3.66,surround};
}

export async function superville(site){
  const k=towerLobby(site,site.base,supervilleGlass(site),portal(site.wing));
  k.entrance(site.door,site.sign);
  plinth(k);
  if(site.wing==='shops')shops(k);
  else residence(k);
  if(site.wing==='a')courtyard(k);
  return k.finish([site.landing]);
}
