import {shaft} from './north-pegae-tube.js';
import {panes,tile,rock,door} from './north-schoolyard-lights.js';

const white=0xe8e5d7,wing=0xe0e4da,blue=0x699fae,sill=0xced5c5;
const plaster=0xfffdf4,rain=0x74928b;

function sash(k,x,y,z,w,i,deep){
  const h=2.48;
  k.front(x,y,z,w+.28,h+.21,blue);
  k.front(x,y,z+.024,w+.08,h+.065,0x426576);
  k.front(x,y,z+.045,w,h,0xffffff,panes[i%3]);
  if(deep){
    k.box(x,y-h/2-.083,z+.061,w+.38,.139,.263,sill);
    k.box(x,y+h/2+.042,z+.052,w+.294,.14,.213,white);
    for(const f of [-1,1])k.box(x+f*(w/2+.033),y,z+.078,.093,h,.132,plaster);
  }
}

function longWall(k,rear,ground){
  k.place(.141,0,rear?-17.774:.188,rear?180:0);
  k.front(0,6.846,0,69.354,13.685,white);
  for(let i=0;i<20;i++){
    const x=-32.917+i*3.465;
    k.front(x,-.706,.012,3.47,2.76,0xe6e8df,rock);
  }
  k.box(0,.703,.083,69.32,.136,.233,sill);
  for(const y of [4.827,8.903,12.987]){
    k.front(0,y,.016,69.332,.13,0xb98773);
  }
  for(const f of [-1,1]){
    for(let i=0;i<7;i++){
      const x=f*(7.812+3.993*i);
      const mask=(i+3*(f+1))%7;
      k.front(x,6.937,.027,2.94,11.75,mask%3?wing:0xd3ded6);
      for(let j=0;j<3;j++)sash(k,x,2.894+j*4.053,.056,2.42,(j+mask+2*i)%5,!rear);
    }
    for(const off of [6.015,33.884]){
      const x=f*off;
      const y=ground(.141+(rear?-x:x),rear?-17.968:.382)+.251;
      shaft(k,[x,13.724,.194],[x,y,.194],.083,rain,7);
      shaft(k,[x,y,.194],[x,y-.193,.483],.083,rain,7);
      for(let j=0;j<4;j++)k.box(x,1.258+j*3.733,.159,.208,.068,.22,0x455965);
    }
  }
  if(rear){
    for(let j=0;j<3;j++)for(let i=0;i<3;i++)sash(k,(i-1)*3.862,2.89+4.052*j,.062,2.214,i+j,false);
  }else entrance(k);
}

function entrance(k){
  const pillar=0xe6ede1,sky=0x6899a6,base=0xaababc;
  k.box(0,7.168,.275,11.04,12.933,.607,white);
  k.box(0,8.791,.588,10.308,8.044,.101,sky);
  for(let i=0;i<3;i++){
    const x=(i-1)*3.308;
    for(let j=0;j<2;j++)sash(k,x,6.923+j*4.058,.679,2.48,i+3*j+j,true);
    k.front(x,2.444,.63,3.025,3.643,0x354c4c);
    for(const f of [-1,1]){
      k.front(x+.718*f,2.068,.665,1.402,2.709,0xffffff,door);
      k.box(x+.16*f,1.912,.73,.054,.419,.076,0xe4d6a7);
    }
    k.front(x,3.83,.664,2.843,.691,0xe3f0f3,panes[1]);
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*3.31;
    k.box(x,2.46,2.573,.494,3.829,.525,pillar);
    k.box(x,.997,2.573,.644,.609,.679,base);
    k.box(x,4.155,2.573,.653,.247,.701,pillar);
    k.box(x,8.858,.851,.36,8.639,.419,pillar);
  }
  k.box(0,4.413,1.74,11.873,.489,3.053,base);
  k.box(0,4.616,1.794,12.33,.166,3.218,sky);
  k.box(0,4.897,3.28,11.707,.581,.159,plaster);
  k.box(0,5.17,3.28,11.777,.082,.229,sky);
}

function endWall(k,f){
  k.place(.141+f*34.635,0,-8.788,-90*f);
  k.front(0,6.128,0,18.025,15.24,wing);
  for(const x of [-6.765,-2.255,2.255,6.765])k.front(x,-.751,.012,4.529,2.816,0xe9e6e1,rock);
  k.box(0,.703,.083,18.034,.14,.22,sill);
  k.front(0,7.065,.03,7.562,11.923,white);
  for(let j=0;j<3;j++)for(const d of [-1,1]){
    sash(k,d*1.837,2.89+j*4.052,.055,2.324,j+(d>0?2:0),false);
  }
  k.face([-9.014,13.49,0],[9.014,13.49,0],[0,17.05,0],null,white);
  k.box(0,13.471,.036,18.217,.227,.22,sill);
  for(const x of [-.72,.72]){
    k.front(x,14.86,.04,1.122,1.33,blue);
    k.front(x,14.85,.059,.846,1.104,0x374b51);
    for(let i=0;i<5;i++)k.box(x,14.368+.21*i,.066,.895,.057,.09,sill);
  }
}

// The roof of the entrance crosses the main ridge. Its two
// gables enclose the raised block already on top of this footprint.
function crown(k){
  for(const f of [-1,1]){
    const x=.141+6.743*f;
    for(let j=0;j<5;j++){
      const v=-18.624+j*3.987;
      k.face([x,14.173,v],[x,14.173,v+3.987],[.141,18.493,v+3.987],
        [.141,18.493,v],0xedf2ec,tile);
    }
    k.box(x,14.113,-8.652,.245,.238,20.117,0x536969);
  }
  shaft(k,[.141,18.476,-18.763],[.141,18.476,1.453],.159,0x526566,7,.156,true);
  for(const f of [-1,1]){
    k.place(.141,0,f===1?1.111:-18.339,f===1?0:180);
    k.face([-6.674,14.1,0],[6.674,14.1,0],[0,18.372,0],null,plaster);
    k.box(0,13.664,-.45,13.146,.989,.91,0xdce3d9);
    k.box(0,14.084,.087,13.521,.212,.352,white);
    k.box(0,13.279,.015,13.26,.213,.357,blue);
    for(const d of [-1,1])shaft(k,[d*6.716,14.115,.224],[0,18.42,.224],.162,rain,5);
    for(let i=-1;i<2;i++){
      k.front(i*.763,15.595,.06,.646,1.163,blue);
      k.front(i*.763,15.591,.084,.492,1.028,0x435355);
      for(let j=0;j<6;j++)k.box(i*.763,15.154+j*.171,.104,.547,.071,.117,0xb1bfb8);
    }
  }
  k.place(0,0,0,0);
}

// The long school block in the base tile stands on a slope. Wrap it
// around its surveyed outline while leaving the existing solid in place.
export function block(k,ground){
  longWall(k,true,ground);longWall(k,false,ground);
  for(const f of [-1,1])endWall(k,f);
  k.place(0,0,0,0);
  const ridge=-8.793;
  for(const f of [-1,1]){
    const z=ridge+f*9.851;
    for(let i=0;i<17;i++){
      const x=-35.304+i*4.168,v=x+4.168;
      k.face([x,13.653,z],[v,13.653,z],[v,17.368,ridge],[x,17.368,ridge],0xedf2ea,tile);
    }
    k.box(.124,13.587,z,71.072,.303,.267,0x50635f);
    k.box(.124,13.519,z-.442*f,71.013,.11,.866,0xe2e2cb);
    for(const x of [-35.187,35.499])shaft(k,[x,13.602,z],[x,17.402,ridge],.194,0x516970,6);
  }
  shaft(k,[-35.398,17.359,ridge],[35.622,17.359,ridge],.196,0x516165,7,.211,true);
  crown(k);
  for(const x of [-28.132,-11.528,9.37,28.617]){
    k.box(x,16.911,ridge-2.764,1.071,2.038,.911,0xc3b29a);
    k.box(x,17.908,ridge-2.764,1.209,.109,1.124,0x4a5155);
  }
}
