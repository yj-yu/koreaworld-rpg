import { paint } from '../../color/spectra.js';
import { drawing, svg, rect, circle, path, text, line, gradient, gold, mint } from '../../waves/ui.js';
import { panels } from './installation.js';

export const names={
  moon:['달','Moon'],star:['별','Star'],bridge:['다리','Bridge'],train:['열차','Train'],
  roof:['지붕','Roof'],flower:['꽃','Flower'],fish:['물고기','Fish'],bird:['새','Bird']
};

function river(scene,colours,positions) {
  const sky=gradient(scene,'lw-ns-sky',[[0,'#0d1136'],[.52,'#554488'],[1,'#ff9679']]);
  rect(scene,0,0,560,232,sky);
  for(let i=0;i<62;i++) circle(scene,(231*i+43)%560,(i*43)%142,i%6===0?1.7:.85,'#fff2cd');
  path(scene,'M0 190 L58 145 L90 157 L167 110 L252 159 L292 140 L360 165 L409 128 L478 151 L531 113 L560 131 V225 H0 Z','#3b3267');
  path(scene,'M0 192 L111 165 L150 184 L202 148 L279 187 L362 164 L435 178 L530 142 L560 166 V234 H0 Z','#24274f');
  // Tower observation deck, lit mast and hillside.
  rect(scene,522,72,6,96,'#211f49');
  rect(scene,516,78,18,19,'#362f51',4);
  rect(scene,514,80,22,6,'#ffd187',2);
  rect(scene,524,36,2,44,'#bd89bd');
  circle(scene,525,36,3,'#ff7a9c');
  for(let i=0;i<31;i++) {
    const x=18*i,y=177+(i*29)%37;
    rect(scene,x,y,20,226-y,i%2?'#121d3e':'#24244c');
    for(let j=0;j<3;j++) if((j+i)%3) rect(scene,x+3,y+j*9+4,10,3,(i+j)%3?'#fbb381':'#766b92');
  }
  rect(scene,0,226,560,74,gradient(scene,'lw-ns-water',[[0,'#323e6a'],[1,'#080f27']]));
  for(let i=0;i<75;i++) rect(scene,i*53%560,230+i*31%68,7+i%31,1,'#9ecaff42');
  positions.forEach((x,i)=>{
    for(let j=0;j<10;j++) {
      const w=26+((23*j+5*i)%47);
      rect(scene,x-w/2+Math.sin(j)*12,232+j*7,w,3,colours[i],2).setAttribute('opacity',.65-.05*j);
    }
  });
  rect(scene,0,218,560,5,'#16162a');
  for(let i=0;i<35;i++) circle(scene,8+i*16,221,1.6,'#ffefac');
}

function emblem(group,name,colour) {
  const dark='#0d142c';
  if(name==='moon') {
    circle(group,0,0,35,colour);
    for(const [x,y,r] of [[-9,-11,8],[3,-24,4],[17,9,11],[-17,16,6]]) {
      circle(group,x,y,r,dark).setAttribute('opacity','.28');
    }
  } else if(name==='star') {
    path(group,'M0 -42 L10 -13 L41 -13 L17 6 L25 37 L0 19 L-25 37 L-17 6 L-41 -13 L-10 -13 Z',colour);
    path(group,'M0 -18 L5 -5 L16 0 L5 5 L0 18 L-5 5 L-16 0 L-5 -5 Z',dark);
  } else if(name==='bridge') {
    for(const x of [-29,23]) rect(group,x,-30,6,57,colour);
    rect(group,-42,7,84,7,colour);
    path(group,'M-42 1 L-26 -27 Q0 11 26 -27 L42 1 L42 7 L26 -20 Q0 18 -26 -20 L-42 7 Z',colour);
    for(let i=-2;i<=2;i++) rect(group,i*9-1,-3-i*i*2,2,14+2*i*i,colour);
    for(let i=0;i<3;i++) rect(group,-36+i*27,27,18,3,colour);
  } else if(name==='train') {
    rect(group,-29,-35,58,60,colour,12);
    rect(group,-22,-24,44,24,dark,5);
    rect(group,-2,-24,4,24,colour);
    for(const x of [-16,16]) circle(group,x,13,6,dark);
    path(group,'M-21 24 H-15 L-23 37 H-30 Z M21 24 H15 L23 37 H30 Z',colour);
  } else if(name==='bird') {
    path(group,'M-43 -27 Q-6 -24 4 0 Q18 -23 43 -22 Q24 -8 12 12 L3 24 Q-15 -7 -43 -27 Z',colour);
    path(group,'M-28 13 Q-16 12 -10 20 Q-6 17 1 17 L-10 29 Z',colour);
  } else if(name==='roof') {
    path(group,'M-44 -16 Q-21 -6 0 -37 Q23 -6 44 -16 L37 -4 L14 0 H-14 L-37 -4 Z',colour);
    for(const x of [-31,-13,8,26]) rect(group,x,0,5,26,colour);
    rect(group,-36,23,72,6,colour,2);
    rect(group,-42,31,84,5,colour,2);
  } else if(name==='flower') {
    for(let i=0;i<6;i++) {
      const petal=circle(group,0,-21,14,colour);
      petal.setAttribute('transform','rotate('+i*60+')');
    }
    circle(group,0,0,13,dark);
    circle(group,0,0,8,colour);
  } else {
    path(group,'M-41 0 Q-12 -39 19 -5 L40 -24 L40 24 L19 5 Q-12 39 -41 0 Z',colour);
    circle(group,-23,-3,4,dark);
    path(group,'M-6 -16 Q12 0 -6 16 L2 14 Q17 0 2 -14 Z',dark);
  }
}

export function painting(t,stage,picture,checks,label) {
  const scene=drawing('hero',560,300,label+' / '+stage.motifs.map(name=>t(names[name])).join(', '));
  const colours=picture.map(rgb=>paint(rgb,4));
  const x=picture.map((_,i)=>280+(i-(picture.length-1)/2)*124);
  river(scene,colours,x);
  line(scene,0,18,560,18,'#af7e76',3);
  x.forEach((centre,i)=>{
    const group=svg(scene,'g',{transform:'translate('+centre+' 104)'});
    const color=colours[i];
    const glow=gradient(scene,'lw-ns-light'+i,[[.25,color,.67],[1,color,0]],true);
    circle(group,0,0,103,glow);
    for(const offset of [-33,33]) rect(group,offset,-86,3,35,'#af8068');
    const rim=rect(group,-55,-62,110,137,'#0d142c',14);
    rim.setAttribute('stroke',checks[i]?mint:'#776894');
    rim.setAttribute('stroke-width','2');
    rect(group,-38,-66,76,8,'#e8bc76',3);
    rect(group,-38,71,76,8,'#c59871',3);
    rect(group,-2,79,4,16,'#e2ab58');
    circle(group,0,96,6,gold);
    const cutout=svg(group,'g',{stroke:'#f6eff54d','stroke-width':'1'});
    emblem(cutout,stage.motifs[i],color);
    text(group,0,55,panels[i]+(checks[i]?' ✓':''),checks[i]?mint:gold,19);
  });
  return scene;
}
