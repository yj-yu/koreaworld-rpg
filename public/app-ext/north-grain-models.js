import { apronFloor } from './north-grain-dirt.js';
import { workshop } from './north-display-kit.js';
import { bicycle } from './north-parked-bike.js';
import { blank, oak, string, tarp } from './north-grain-paint.js';
import { basket, rod, sack, sheaf } from './north-grain-forms.js';
import { broom, pail, rake, stool } from './north-grain-tools.js';
import { fabric, spread, mound, ears, seedlings } from './north-grain-loose.js';

function carrier(g,seed){
  bicycle(g,()=>0,0,0,[0x264b58,0x4b5342,0x803a2a,0x233038][seed&3]);
  // Two continuous loops of twine hug the bulge of the sack and
  // return under the two rails of the carrier, just behind the seat.
  for(const t of [-1,1]){
    const a=-.603+t*.116;
    const side=[[0,1.029],[.165,.996],[.235,.907],[.17,.821],[.053,.766]];
    for(const v of [-1,1]){
      let prev;
      for(const [z,h] of side){
        const p=[a,h,v*z];
        if(prev)rod(g,prev,p,.011,.011,0xfff3cf,string,4);
        prev=p;
      }
    }
    rod(g,[a,.766,-.053],[a,.766,.053],.011,.011,0xfff3cf,string,4);
  }
}

function board(g){
  for(const x of [-.66,0,.66])g.box(x,.053,0,.127,.154,1.08,0x725434);
  for(let i=0;i<5;i++)g.box(0,.146,(i-2)*.225,1.884,.059,.202,0xf9e3be,oak);
}
function oilcloth(g){
  fabric(g,1.83,1,true);
  // The back edge is tucked in. At the road the free ends hang down.
  for(let i=0;i<6;i++){
    const x=-.915+i*.305,y=x+.305;
    const flap=(a,b)=>[a,-.21+Math.sin(14*a)*.054,-.555-.051*b];
    g.face(flap(y,i%2),flap(x,1-i%2),[x,.027,-.49],[y,.027,-.49],0xf3f4fa,tarp,.78);
  }
}

// Trays sit low enough to step over. Only the equipment, stacks and
// bundles stop the player. All footprints use the same local axes.
export function courtKit(T){
  return workshop(T,512,blank);
}

export function addCourt(g,kind,year,seed=0){
  g.place(0,0,0,0);
  const blocks=[];
  const at=(u,v,angle=0,h=0)=>g.place(u,h,v,angle);
  const stop=(u,v,angle,width,depth,top)=>blocks.push([u,v,angle,width,depth,top]);
  const stored=year==='bare',spring=year==='spring';
  apronFloor(g,kind,year,seed);
  const twist=((seed>>>11)&7)*3;
  if(kind===0){
    at(-.61,.931,-6);
    carrier(g,seed);
    at(-1.21,.994,84,.789);
    sack(g,seed&8?0xe9e1cd:0xd1cebb);
    stop(-.61,.931,-6,1.86,.625,1.09);
    stop(-1.21,.994,-6,.467,.934,1.037);
    at(-.51,-.438,0);
    fabric(g,2.652,1.61);
    if(stored){
      for(let i=0;i<3;i++){
        at(-1.225+i*.56,-.43,90+(i-1)*5,.048);
        sack(g,i===2?0xc4b595:0xfff9ed);
      }
      at(-.934,-.421,-2,.275);
      sack(g);
      stop(-.685,-.46,0,1.66,.97,.54);
    }else if(spring)seedlings(g);
    else{
      spread(g,2.44,1.391,year==='summer');
      at(.17,-.834,0,.02);
      mound(g,.35,.217);
    }
    at(1.46,.55,-17);stool(g);
    at(1.462,.566,4+twist,.398);basket(g);
    at(1.76,.473,-28);broom(g);
    stop(1.538,.51,0,.657,.563,1.13);
    at(1.327,-.571,twist*3);pail(g);
    stop(1.327,-.571,0,.312,.312,.475);
  }else if(kind===1){
    at(.861,.034,0);
    board(g);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(const dir of [-1,1]){
      at(.86+.46*dir,.036+(j-.5)*.464,(i?-1:1)*dir*2,.172+i*.23);
      sack(g,i===1?0xfffff3:0xc6c8ae);
    }
    if(stored||spring){at(.857,.03,0,.614);oilcloth(g);}
    else{
      at(.86,.14,13-twist,.63);sack(g,seed&128?0xebcfa5:0xfffbe9);
      at(.725+.012*twist,.091,twist*3,.861);basket(g);
    }
    stop(.861,.032,0,1.912,1.117,stored||spring ? .716 : 1.26);
    for(let i=0;i<5;i++){
      const x=-1.186+(i%3-1)*.436+(i>=3?.208:0);
      const z=.26+(i<3?0:-.365);
      at(x,z,i*113+twist);
      sheaf(g,.96+.14*(i%3));
    }
    stop(-1.188,.086,0,1.39,.897,1.26);
    at(-1.32,-.944,-76);rake(g);
  }else{
    at(-.52,-.15,0);
    fabric(g,2.388,2.213,true);
    if(spring)seedlings(g);
    else if(stored){
      for(let i=0;i<3;i++){at(-1.112+i*.577,-.14,i%2?92:86,.053);sack(g);}
      at(-.47,-.052,-6,.282);oilcloth(g);
      stop(-.51,-.099,0,1.82,1.092,.41);
    }else if(year==='summer'){
      spread(g,2.207,1.929,true);
      for(let i=0;i<2;i++){at(-.985+i*.923,-.36-i*.29,0,.03);mound(g,.398,.264);}
    }else{
      for(let i=0;i<3;i++){
        at(-.52,-.79+.632*i,(i-1)*1.8);
        ears(g);
      }
    }
    at(1.44,-.61,10+twist*4);basket(g);
    stop(1.44,-.61,0,.46,.46,.41);
    for(let i=0;i<2;i++){at(.94+i*.49,.629,24+i*88);sheaf(g,1.01-i*.136);}
    stop(1.19,.629,0,1.04,.47,1.03);
  }
  return blocks;
}
