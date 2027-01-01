import { sides, green, light, deep, moss, ink, tyre, iron, nickel, glint } from './north-manpo-parts.js';
import { rod } from './north-moorings.js';

const glass=0x3f595e,sky=0x819697,glow=0x92a2a0;

function shell(k){
  // The windscreen rakes inwards, with a wider sill below a rounded roof.
  const bevel=[
    [.334,1.683,.988],[.354,1.801,.999],[.454,2.449,.935],[.514,2.546,.914],
    [.614,2.614,.862],[1.542,2.614,.862],[1.696,2.534,.916],[1.762,2.458,.924],
    [1.964,1.817,.987],[2.013,1.692,.986]
  ];
  const p=(j,s)=>{const [x,y,r]=bevel[j];return [x,y,s*r];};
  for(let j=1;j<bevel.length;j++){
    k.face(p(j-1,-1),p(j-1,1),p(j,1),p(j,-1),j===5?light:green);
    for(const s of sides)k.face(p(j-1,s),p(j,s),[1.14,2.067,.924*s],null,green);
  }
  k.box(1.162,1.296,0,1.691,.847,1.979,green,null,.69);
  for(const s of sides){
    rod(k,[.472,2.536,.947*s],[1.674,2.536,.947*s],.029,light);
    k.box(1.132,2.564,.912*s,1.137,.036,.051,glint);
  }
}

function windscreen(k){
  const panel=(b,f,lo,hi,col,depth)=>{
    function p(v,y){
      const t=(y-1.817)/.641;
      return [1.964-.202*t+depth,y,(.987-.063*t)*v];
    }
    k.face(p(b,lo),p(f,lo),p(f,hi),p(b,hi),col);
  };
  panel(-.95,.95,1.793,2.476,ink,.019);
  panel(-.915,.915,1.83,2.438,0x587477,.023);
  panel(-.915,.915,2.12,2.436,sky,.026);
  panel(-.91,.91,2.239,2.283,glow,.029);
  panel(-.905,.905,1.835,1.89,glass,.027);
  for(const s of sides){
    const z=s*.393;
    rod(k,[1.993,1.802,z+.176],[1.934,2.031,z-.094],.012,tyre);
    rod(k,[1.981,1.91,z-.313],[1.907,2.132,z+.147],.017,ink);
    k.box(1.999,1.801,z+.176,.038,.038,.055,iron);
  }
  k.box(1.744,2.514,0,.064,.048,1.834,green);
}

function door(k,s){
  function side(row,c,d){
    const p=([x,y])=>[x,y,s*(1.001-(y-1.793)*.088+d)];
    k.face(...row.map(p),c);
  }
  const pane=(x,u,v,t,g,c,r)=>side([[x,v],[u,v],[u-.183*t,g],[x+.072*t,g]],c,r);
  pane(.532,1.873,1.767,1,2.473,ink,.011);
  pane(.571,1.822,1.818,1,2.429,glass,.016);
  pane(.614,1.713,2.157,.426,2.42,0x5c7577,.019);
  pane(.635,1.67,2.256,.154,2.361,sky,.02);
  rod(k,[1.521,1.779,1.034*s],[1.397,2.474,.962*s],.024,green);
  const z=1.008*s;
  k.box(1.148,1.333,z,1.351,.852,.044,deep);
  k.box(1.148,1.333,1.03*s,1.309,.829,.032,green,null,.69);
  k.box(1.142,1.72,1.047*s,1.338,.045,.035,light);
  k.box(.72,1.564,1.058*s,.214,.072,.037,moss);
  k.box(.72,1.573,1.084*s,.183,.026,.044,nickel);
  for(const y of [1.143,1.596])k.box(1.806,y,1.064*s,.059,.1,.063,deep);
  // Forked mirror, with a paler rear-facing glass.
  for(const y of [1.738,2.386])rod(k,[1.745,y,(y>2?.936:1.027)*s],[1.872,1.995,s*1.256],.013,ink);
  k.box(1.871,2.124,1.267*s,.073,.274,.16,tyre);
  k.box(1.829,2.124,1.267*s,.023,.244,.132,glint);
}

export function* cab(k){
  shell(k);
  windscreen(k);
  k.box(.376,2.09,0,.071,.362,1.393,ink);
  k.box(.332,2.093,0,.018,.291,1.334,glass);
  for(const s of sides){door(k,s);yield;}
}
