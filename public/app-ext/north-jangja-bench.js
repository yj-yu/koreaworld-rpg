import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {water,deck} from './north-jangja-berth.js';
import {boot} from './north-jangja-boot.js';

export const rest=[-29.778,65.982];
const [x,z]=rest,y=deck-water,top=y+.452;
const oak=0xb57a47,iron=0x35444d,zinc=0xdddcd1,burgundy=0x872f35;

function flask(k){
  const a=x+.436;
  k.barrel(a,z,[[top,.063,iron],[top+.029,.064,zinc],[top+.056,.067,burgundy],
    [top+.263,.067,zinc],[top+.292,.066,burgundy],[top+.317,.054,zinc],
    [top+.338,.044,iron],[top+.371,.043,zinc],[top+.384,.031,zinc],
    [top+.384,.002]],12);
  for(const h of [.196,.271]){
    const d=h>.2?.015:-.014;
    rod(k,[a-.05,top+h,z],[a-.103,top+h+d,z],.011,iron);
  }
  rod(k,[a-.103,top+.182,z],[a-.103,top+.286,z],.011,iron);
  for(const s of [-1,1]){
    const u=a+s*.126-.036,v=z-.143;
    k.barrel(u,v,[[top,.037,zinc],[top+.061,.047,iron],
      [top+.071,.048,zinc],[top+.071,.041,0x653b29],
      [top+.045,.038,0x844a26],[top+.045,.001]],12);
  }
}

function scarf(k){
  const path=[[.168,.038],[.007,.041],[-.193,.038],[-.268,.024],
    [-.287,-.034],[-.284,-.213],[-.285,-.233],[-.285,-.25],[-.287,-.28]];
  for(let j=1;j<path.length;j++){
    const p=(i,s)=>[x+.086*s+.047-i*.006,top+path[i][1],z+path[i][0]+s*.017];
    k.face(p(j,1),p(j,-1),p(j-1,-1),p(j-1,1),j===6?zinc:0xd49b49);
  }
  for(let i=-4;i<=4;i++){
    const u=x+.019*i,v=z-.284+i*.004;
    rod(k,[u,top-.277,v],[u-.004,top-.319+.012*Math.sin(i),v],.004,0xcb8e42);
  }
}

export function* pause(k){
  for(let j=-2;j<=2;j++){
    k.box(x,top-.026,z+.102*j,1.377,.052,.097,j%2?oak:0xcf9354);
  }
  for(const s of [-1,1]){
    const u=x+.524*s;
    for(const d of [-1,1])rod(k,[u,y,z+d*.238],[u,top-.056,z+d*.146],.035,iron);
    k.box(u,y+.355,z,.068,.09,.466,iron);
  }
  k.box(x,y+.216,z,1.053,.042,.065,iron);
  yield;
  flask(k);scarf(k);
  yield;
  for(const s of [-1,1]){
    const space=frame(k,[x-.337+s*.114,top,z+.017],174+s*11);
    boot(space,0x364c68);
    yield;
  }
}
