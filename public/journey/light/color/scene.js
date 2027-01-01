import { circle, drawing, gradient, path, rect, svg } from './ui.js';
import { description, stamp, palette } from './projector-view.js';

function backdrop(scene, colours) {
  const ramp=gradient(scene,'co-backdrop',colours.map((value,i)=>[i/(colours.length-1),value]));
  rect(scene,0,0,480,366,ramp);
}

function theatre(scene) {
  backdrop(scene,['#221d37','#461e3a','#1a0d20']);
  for (const side of [1,-1]) {
    const g=svg(scene,'g',{transform:side===1?'':'translate(480 0) scale(-1 1)'});
    for (let i=0;i<8;i++) {
      const x=170-20*i;
      path(g,'M0 0 H'+x+' Q'+(x-33)+' 120 '+x*.29+' 190 L'+x*.7+' 327 H0 Z',
        i%2 ? '#682040':'#932745');
    }
    rect(g,0,184,53,11,'#d79148',5);
    circle(g,47,196,8,'#ffcb66');
    path(g,'M47 199 L36 227 H57 Z','#d6a258');
  }
  rect(scene,0,315,480,51,'#694039');
  for(let i=-5;i<=5;i++) path(scene,'M'+(240+40*i)+' 315 l'+(20*i)+' 51 h3 Z','#442732');
  rect(scene,0,340,480,26,'#201326');
  for(let i=0;i<16;i++) circle(scene,15+30*i,353,5,'#ffc875');
}

function roof(scene) {
  backdrop(scene,['#101631','#323065','#d35471','#eba787']);
  for(let i=0;i<65;i++) circle(scene,(i*89)%480,(i*i*19)%200,i%5===0?1.9:.9,'#fdf6d6');
  circle(scene,416,68,27,'#f6dd9e');
  circle(scene,425,59,24,'#302e62');
  for (let i=0;i<12;i++) {
    const y=180+(i*71)%112;
    const x=i*41;
    rect(scene,x,y,39,366-y,i%2?'#211c43':'#0d203d');
    for(let row=0;row<7;row++) for(let col=0;col<3;col++) {
      if((row+2*col+i)%4) rect(scene,x+5+11*col,y+9+16*row,6,9,(row+i)%3?'#4b5a89':'#ffc677',1);
    }
  }
  rect(scene,51,325,378,11,'#53678d');
  rect(scene,57,336,366,30,'#101932');
  for(const x of [128,335]) rect(scene,x,260,17,65,'#121931');
}

function aquarium(scene) {
  backdrop(scene,['#227990','#194664','#052641','#05172b']);
  for(let i=0;i<30;i++) {
    const bubble=circle(scene,(i*i*27)%480,(i*79)%336,2+i%7,'#8bffff22');
    bubble.setAttribute('stroke','#c0ffff70');
  }
  for(let i=0;i<36;i++) {
    const x=i*14;
    const h=20+(i*17)%79;
    path(scene,'M'+x+' 366 q-25 -30 3 -'+h+' q-10 '+(h-28)+' 14 '+h+' Z',
      ['#2a8381','#236965','#104445'][i%3]);
  }
  for (const [x,y,scale] of [[26,84,.7],[57,108,.4],[461,242,-.8]]) {
    const fish=svg(scene,'g',{transform:'translate('+x+' '+y+') scale('+scale+' '+Math.abs(scale)+')'});
    path(fish,'M0 0 Q24 -29 53 0 Q24 29 0 0 L-16 -14 V14 Z','#ffaa72');
    circle(fish,39,-3,3,'#071628');
  }
}

export function panorama(title, theme, values, letters) {
  const scene=drawing('hero',480,366,title+' '+description(values));
  [theatre,roof,aquarium][theme](scene);
  rect(scene,111,44,258,258,'#0b1427',16);
  for (const [x,y] of [[118,51],[362,51],[118,295],[362,295]]) circle(scene,x,y,2,'#ffe1b5');
  // Light spilling from the rim follows the colours of the projected pixels.
  values.forEach((value,i)=>{
    if(!value) return;
    const x=i%7, y=Math.floor(i/7);
    if(x!==0&&x!==6&&y!==0&&y!==6) return;
    const light=gradient(scene,'co-spill-'+i,[[0,palette[value],.52],[1,palette[value],0]],true);
    circle(scene,141+x*33,74+y*33,61,light);
  });
  stamp(scene,values,124,57,232,letters);
  return scene;
}
