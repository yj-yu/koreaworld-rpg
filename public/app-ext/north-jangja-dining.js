// Keep the aisle between the paired chairs and the two doors open.
// The server works from the short side of the fourth table.
import {deck,pivot,side} from './north-jangja-berth.js';
import {wood,gold,white} from './north-jangja-paint.js';
import {posy,setting} from './north-jangja-bouquet.js';

export const tables=[-5.442,-1.13,3.227,7.584,11.992,26.961];
export const focus=tables[3],place=pivot+2.455,top=deck+.778,seat=1.017;
const linen=0xf4efe4,blue=0x466479,ivory=0xe7dec3,foot=0x69473b;
function chair(k,x,z,s){
  const y=deck+.014;
  for(const t of side){
    const v=z+t*.205;
    k.box(x,y+.047,v,.419,.061,.046,foot);
    k.box(x-.179*s,y+.249,v,.052,.416,.053,foot);
    k.box(x+.184*s,y+.453,v,.055,.855,.059,ivory);
  }
  k.box(x,y+.405,z,.507,.092,.527,linen);
  k.box(x,y+.456,z,.479,.042,.508,0x9faeb5);
  k.box(x+.223*s,y+.721,z,.079,.487,.505,blue);
  k.box(x+.238*s,y+.907,z,.096,.115,.557,linen);
  for(const d of side)k.box(x+.235*s,y+.734,z+.233*d,.083,.441,.037,linen);
}

function table(k,x,z){
  k.box(x,deck+.045,z,.776,.073,.666,foot);
  k.box(x,deck+.392,z,.225,.681,.215,0xae835d,wood);
  k.box(x,top-.056,z,1.316,.104,1.237,foot);
  k.box(x,top-.026,z,1.363,.052,1.258,linen);
  for(const s of side){
    k.box(x,top-.119,z+s*.619,1.361,.209,.025,linen);
    k.box(x,top-.191,z+s*.624,1.352,.022,.027,blue);
    chair(k,x+seat*s,z,s);
  }
}
export function* dining(k,block){
  for(const x of tables){
    table(k,x,place);
    block(x,deck-.16,place,2.675,1.343,1.221);
    if(x!==focus)for(const s of side)setting(k,x+s*.421,top,place,s);
    posy(k,x,top,place+.444);
    yield;
  }
  yield;
  for(let j=0;j<8;j++){
    const x=-5.79+j*4.48;
    k.box(x,deck+2.464,place,.034,.544,.033,foot);
    k.box(x,deck+2.175,place,.54,.253,.54,ivory,gold);
    k.box(x,deck+2.038,place,.422,.057,.443,linen,white);
  }
}
