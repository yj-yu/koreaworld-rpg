import {rod} from './north-moorings.js';
import {glass} from './north-pyongsong-paint.js';
const iron=0x23252b,steel=0xbfc2bb;

export function* steps(q,{l,i,paint,top,band}){
  const x=l-.892;
  if(i!==0)q.box(x,top*.5+.147,.069,1.049,top-.229,.064,iron);
  if(i===0){
    // The near coach has the folding door pulled back.
    // The three steel noses step into a dark stairwell. The return
    // of the handrail goes into the deck behind the top step.
    q.box(x+.118,1.543,-1.128,1.462,2.278,.074,0x373939);
    q.box(x+.595,1.553,-.53,.192,2.383,1.18,0x44423b);
    q.box(x-.536,1.396,-.568,.067,2.179,1.12,0x333230);
    q.box(x+.507,1.514,.034,.054,2.461,.213,steel);
    q.box(x-.537,1.53,.018,.061,2.495,.07,paint);
    for(let j=0;j<4;j++){
      const z=.051-j*.247,y=.364+j*.241;
      q.box(x,y,-.496+z/2,1,.236,1.003+z,0x535352);
      q.box(x,y+.11,z,1.019,.038,.073,steel);
      q.box(x,y+.13,z-.098,.956,.024,.163,iron);
      q.box(x,y+.117,z+.035,.932,.029,.022,0xf0c465);
    }
    yield;
    const bar=0xd5a33f;
    rod(q,[x+.354,.467,.048],[x+.354,1.37,.056],.026,bar);
    rod(q,[x+.354,1.37,.056],[x+.354,1.932,-.63],.026,bar);
    rod(q,[x+.354,1.932,-.63],[x+.354,1.935,-1.142],.026,bar);
    q.box(x-.144,1.348,-.892,.55,.246,.322,0x665844);
    q.box(x-.144,1.459,-.892,.546,.022,.332,0x91724c);
    for(const s of [-1,1])
      q.box(x-.144+s*.13,1.348,-.892,.043,.264,.345,0x39342c);
    for(let j=0;j<2;j++){
      const u=x-.472+j*.079;
      q.box(u,(top+.4)/2,.188,.056,top-.426,.214,paint);
      q.box(u,1.807,.302,.045,1.503,.03,0x243445);
    }
    q.box(x,.228,.198,1.055,.062,.269,0x727773);
    q.box(x,.242,.336,.968,.021,.023,0xf9dd91);
  }else for(const sign of [-1,1]){
    const a=x+sign*.242;
    q.box(a,top*.5+.233,.105,.461,top-.502,.038,paint);
    q.box(a,1.203,.13,.456,.176,.018,band);
    q.box(a,2.019,.134,.386,1.124,.036,iron);
    q.face([a-.161,1.485,.156],[a+.161,1.485,.156],
      [a+.161,2.533,.156],[a-.161,2.533,.156],0xcacdcb,glass);
    q.box(a,.918,.136,.34,.378,.037,0x334147);
  }
  yield;
}
