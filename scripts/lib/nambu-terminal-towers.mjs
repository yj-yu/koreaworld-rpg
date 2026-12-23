import {towerLobby} from './tower-lobby.mjs';
import {nambuGlass} from './nambu-glass.mjs';
import {apartments,plinth} from './nambu-fronts.mjs';
import {electronics} from './kukje-electronics.mjs';
import {pad,unit,terrace,housing} from './nambu-roofs.mjs';

const white=0xe7e2d6,brass=0xada284;
const green=0x788e80,light=0xd9d9cd,steel=0x798689;
function shaft(k,plan,y,h,color){
  const faces=k.tier(plan,y,h,color);
  for(const [i,w] of faces.entries()){
    apartments(k,w,y,h,i);
    k.edge(w,0,w.length,h,.72);
  }
  return faces;
}

// One long services court lies behind the painted deck.
function univill(k){
  const {base,h}=k.site,roof=h-5.18;
  const plan=[[-18,-9.1],[-12.1,-9.1],[-12.1,-13.47],[6.14,-13.47],
    [6.14,2.65],[4.68,2.65],[4.68,34.78],[-18.41,34.78],
    [-18.41,15.92],[-14.74,15.92],[-14.74,7.42],[-18,7.42]];
  shaft(k,plan,base,roof,0x929790);
  k.proxy([-17.35,5.17,-11.37,34.92],base,roof,light);
  for(let i=0;i<4;i++)unit(k,-6.8,-5.63+i*5.27,roof,9.62,4.19,2.52);
  housing(k,[-14.61,-12.55,-7.2,11.94],roof,roof+3.16);
  housing(k,[-.8,1.34,-7.2,11.94],roof,roof+3.16);
  pad(k,roof,19.78,12.31);
}

function platinum(k){
  const {base,h}=k.site,roof=h-4.42;
  const plan=[[-10.37,-14.12],[16.11,-14.12],[16.11,-5.44],
    [9.41,-5.44],[9.41,23.67],[14.2,23.67],[14.2,33.19],
    [-5.91,33.19],[-5.91,30.27],[-10.37,30.27]];
  const faces=shaft(k,plan,base,roof,0xb5aba1);
  k.proxy([-10.37,9.41,-14.12,30.27],base,roof,0xc7bbaa);
  k.proxy([9.41,16.11,-14.12,-5.44],base,roof,brass);
  k.proxy([-5.91,14.2,30.27,33.19],base,roof,light);
  terrace(k,roof,12,13.1);
  for(let t of [-8.92,19.13,25.43])unit(k,-.31,t,roof,7.44,4.56,2.52);
  // Slatted shelter on the west edge of the upper terrace.
  const w=faces.at(-1);
  for(let j=0;j<16;j++){
    const p=6.9+1.87*j;
    w.extrusion(p,p+.29,roof,roof+1.78,-1.34,-.91,steel);
    w.cap(p,p+.29,roof+1.78,-4.58,-.91,white);
  }
  k.volume(k.rect(-9.46,-9.03,-5.11,23.37),roof,roof+1.78);
}

function west(k){
  const {base,h}=k.site,roof=h-5.67;
  const plan=[[-16.5,-9.71],[5.51,-9.71],[5.51,-7.94],[20.54,-7.94],
    [20.54,1.41],[21.48,1.41],[21.48,10.61],[-12.41,10.61],
    [-12.41,8.37],[-15.11,8.37],[-15.11,-1.92],[-16.5,-1.92]];
  shaft(k,plan,base,roof,green);
  k.proxy([-15.93,20.57,-8.56,10.61],base,roof,white);
  housing(k,[-13.71,-6.15,-5.68,3.14],roof,roof+3.04);
  for(const x of [-7.66,-1.82,4,9.82,15.64])unit(k,x,7.98,roof,5.04,3.41,1.93);
  pad(k,roof,15.91,11.79);
}

// Unlike the bar on the west side, this smaller building has three
// branches of almost equal length. The diagonal walls face the street.
function north(k){
  const {base,h}=k.site,roof=h-5.22;
  const plan=[[16.84,-12.14],[21.85,-4.92],[8.84,4.98],[9.92,20.25],
    [-1.67,21.16],[-3.04,9.64],[-1.97,8.11],[-2.51,5.51],[-5.21,3.01],
    [-6.82,3.36],[-15.54,-3.12],[-9.1,-12.13],[-1.24,-6.51],
    [-2.04,-4.46],[5.58,-6.99],[10.21,-10.35]];
  const faces=shaft(k,plan,base,roof,0xbab6ae);
  for(const i of [1,10])k.facadeProxy(faces[i],faces[i].length,9.35,-7,roof,white);
  k.proxy([-2.33,9.12,-6.48,20.38],base,roof,white);
  terrace(k,roof,10.62,10.56);
  for(let z of [10.42,15.02])unit(k,3,z,roof,7.79,3.08,1.72);
  for(let x of [-9.2,13.9])unit(k,x,-5.82,roof,5.81,3.29,2.61);
}

function east(k){
  const {base,h}=k.site,roof=h-5.47;
  const plan=[[12.93,-9.92],[30.98,-4.17],[25.4,13.7],[13.97,11.67],
    [10.66,3.04],[1.43,5.15],[-5.96,7.31],[-5.68,9.07],
    [-30.02,13.55],[-32.17,-1.41],[-8.72,-5.74],[1.48,-7.57],
    [-.79,-19.73],[10.78,-21.67]];
  const faces=shaft(k,plan,base,roof,0xc7c6b9);
  k.facadeProxy(faces[7],24.91,15.37,-7,roof,light);
  k.facadeProxy(faces[0],19.04,17.62,-7,roof,white);
  k.proxy([-9.63,13.91,-6.17,6.53],base,roof,white);
  k.proxy([.14,11.5,-20.21,-6.17],base,roof,steel);
  housing(k,[-20.22,-10.31,-2.48,8.43],roof,roof+3.42);
  housing(k,[16.41,24.13,-3.22,10.93],roof,roof+2.26);
  for(const z of [3.62,9.08])unit(k,-26.23,z,roof,5.11,2.61,1.54);
  unit(k,5.85,-15.04,roof,7.62,4.19,2.69);
  pad(k,roof,11.31,10.71);
}

// The Univill entrance has silver sheets with inset round lights and
// horizontal bands of black stone. The three grey residential portals
// have slatted soffits. Only the wide electronics hall has three pairs.
function portal(wing){
  const shop=wing==='kukje-electronics',silver=wing==='univill';
  const bronze=wing==='platinum';
  function surround({kit,wall,R,l,r,grade,base,head,soffit:y,top,trim,stone,metal}){
    const {surface,extrusion:rib,cap}=wall;
    const width=shop?.54:silver?.77:.63;
    for(const j of [-1,1]){
      const p=R+j*(shop?4.85:silver?3.72:3.98);
      const a=p-width,b=p+width;
      rib(a,b,base,top-.52,.24,.7,stone);
      for(let d=1;d<10;d++){
        const lo=grade(p)+d*.78;
        if(lo+.09<top-.53)surface(a,b,lo,lo+.047,.719,0x726f69);
      }
      if(silver){
        const floor=grade(p);
        for(const h of [.19,.8])surface(a,b,floor+h,floor+h+.22,.726,0x302e2c);
        // Opaque privacy film on the sidelights only.
        const left=R+j*1.09,right=R+j*2.82;
        surface(Math.min(left,right),Math.max(left,right),floor+.25,floor+1.36,.18,0x8eafb1);
      }else if(!shop){
        for(let d=0;d<3;d++){
          const x=p+(d-1)*.14;
          rib(x-.023,x+.023,head-.81,head+.54,.68,.78,bronze?0x976e4e:0xc19c61);
        }
      }
    }
    if(silver){
      // Metal panel joints and the pair of recessed downlights.
      for(let i=0;i<7;i++){
        const x=l+i*(r-l)/6;
        cap(x-.022,x+.022,y+.037,3.42,.27,trim);
      }
      for(const d of [1.21,2.57])cap(l,r,y+.029,d+.022,d-.022,trim);
      for(const i of [-1,1])for(let s=0;s<9;s++){
        const dz=(s-4)*.032,half=Math.sqrt(.15**2-dz**2),x=R+1.64*i;
        cap(x-half,x+half,y+.023,1.895+dz,1.863+dz,kit.uv('light'));
      }
      for(const h of [.05,.3])rib(l-.14,r+.14,y+h,y+h+.066,3.56,3.71,metal);
    }else if(shop){
      for(let i=0;i<6;i++){
        const a=l+(r-l)*i/6,b=l+(r-l)*(i+1)/6;
        surface(a,b,y+.44,top-.37,.35,kit.uv('hall',i/24,(i+1)/24));
        rib(a-.044,a+.044,y+.38,top-.28,.21,.47,metal);
      }
      rib(l-.12,r+.12,y+.31,y+.38,3.39,3.75,0x3d7890);
      surface(l-.07,r+.07,y+.145,y+.198,3.68,kit.uv('liner'));
    }else{
      const n=bronze?9:17;
      for(let i=0;i<n;i++){
        const t=l+(r-l)*(i+.5)/n;
        cap(t-.057,t+.057,y+.048,3.39,.29,i%6===2?kit.uv('light'):trim);
      }
      rib(l-.21,r+.21,y+.31,y+.38,3.48,3.68,metal);
    }
  }
  return {stone:silver?0xc5beb4:bronze?0xaa9280:shop?0xadb5b5:0xb7b6b0,
    trim:silver?0x807f7e:bronze?0x5e4034:shop?0x26485e:0x555956,
    metal:bronze?0xb69772:0xbac2c3,span:shop?4.42:silver?3.29:3.65,
    pairs:shop?3:1,blade:shop,surround};
}

export async function nambuTower(site){
  const k=towerLobby(site,site.base,nambuGlass(site),portal(site.wing));
  k.entrance(site.door,site.sign);
  plinth(k);
  const build={
    'kukje-electronics':electronics,univill,platinum,
    'the-sharp-west':west,'the-sharp-north':north,'the-sharp-east':east,
  };
  build[site.wing](k);
  return k.finish([site.landing]);
}
