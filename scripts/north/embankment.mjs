// Taedong west bank. OSM sets the turning points, park and landing.
// Stone joints, globe lamps, evergreens and rail spacing are visual estimates.
import { shore, front, level, ferry, cruise } from '../../public/app-ext/north-land.js';
import { TEX, tint } from './model-kit.mjs';

const stone=0xb4afa1, lip=0xd6d0bf, dark=0x50595a;
function lamp(m,x,z,y) {
  m.box(x,z,.56,.56,y,y+.82,stone);
  m.box(x,z,.22,.22,y+.82,y+4.3,dark);
  if(!m.near)return;
  m.box(x,z,.46,.46,y+.77,y+.89,lip);
  m.box(x,z,.4,.4,y+4.2,y+4.45,dark);
  for(const i of [-1,0,1]){
    const h=y+(i?4.05:4.52), p=z+i*.83;
    if(i) m.beam([x,y+3.42,z],[x,h,p],.114,dark);
    m.ring(x,p,.22,.22,h,.34,.34,h+.35,0xfff6d7,7,null,0,TEX.flame);
    m.ring(x,p,.34,.34,h+.35,.12,.12,h+.62,0xfff6d7,7,lip,0,TEX.flame);
  }
}

function fir(m,x,z,y,h,i) {
  const c=tint(0x39583f, .88+(i%7)*.038);
  if(m.near)m.box(x,z,.33,.33,y-.3,y+2.8,0x664733);
  const n=m.near?3:1;
  for(let k=0;k<n;k++){
    const r=h*(.24-.04*k),a=y+.7+k*.21*h;
    m.ring(x,z,r,.93*r,a,.12,.12,n===1?y+h:a+.51*h,tint(c,1+k*.09),m.near?8:5,null,k*.67);
  }
}

// Ascend from the riverside promenade to the paved, open axis of the square.
function stair(m,y) {
  const dz=17, width=103;
  for (let i=0;i<24;i++) {
    const x=244-i*2.88,h=y*(1-(i+1)/24);
    m.box(x,dz,2.89,width,h-.42,h,0xbfb9ad);
  }
  for (const s of [-1,1]) {
    const z=dz+s*(width/2+.8);
    m.beam([245,y+.65,z],[175,.69,z],1.06,lip);
    for (let i=0; i<4; i++) lamp(m,241-i*19,z,y+.34+i*1.32);
  }
}

export function promenade(m) {
  const y=level-m.site.y;
  for(let i=1;i<shore.length;i++){
    const [xa,a]=shore[i-1], [xb,b]=shore[i], d=b-a;
    m.wall([xb-20,y,b],[xb,y,b],[xa-20,y,a],[xa,y,a],0xc0b9a9,TEX.paving,15,d*.75);
    // Front face of the quay. At the base a darker stone strip meets the waterline.
    m.wall([xb,y-5,b],[xa,y-5,a],[xb,y,b],[xa,y,a],stone,TEX.stone,d/2.5,4);
    m.wall([xb+.04,y-5,b],[xa+.04,y-5,a],[xb+.04,y-3.68,b],[xa+.04,y-3.68,a],0x78786c);
    // Leave the coping open at the three landings, like the rail above.

    const pt=(z,h)=>[front(z)-.5,y+h,z];
    for(const [s,t] of [[a,Math.min(182,b)],[Math.max(a,188),Math.min(b,244)],
                           [Math.max(a,250),Math.min(507,b)],[Math.max(a,513),b]]) {
      if(t<=s)continue;
      m.beam([front(s),y,s],[front(t),y,t],.4,lip);
      m.beam(pt(s,.88),pt(t,.88),.18,lip);
      m.block([[front(s)-.68,s],[front(t)-.68,t],[front(t)-.33,t],[front(s)-.33,s]],y+.96);
      if (m.near) {
        m.beam(pt(s,.34),pt(t,.34),.095,dark);
        const count=Math.ceil((t-s)/3.8);
        for(let j=0;j<count;j++){
          const z=s+j*(t-s)/count;
          m.box(front(z)-.5,z,.32,.34,y,y+1.06,stone);
        }
      }
    }
  }
  // Matching stone stair cheeks and trees framing an unobstructed river view.
  stair(m,y);
  for (let z=-326,i=0; z<530; z+=23,i++) {
    if (Math.abs(z-18)>54 && Math.abs(z-218)>37) {
      const x=front(z)-17;
      m.box(x,z,4.1,18,y,y+.42,stone);
      m.box(x,z,3.72,17.65,y+.42,y+.64,0x485d37);
      fir(m,x,z-4.3,y+.54,8+(i*13)%6,i);
      fir(m,x,z+3.1,y+.54,7+(i*7)%5,i+1);
      if (m.near) {
        m.box(x+3,z,1.04,4,y+.4,y+.52,0x956644);
        for(const s of [-1,1])m.box(x+3,z+1.5*s,.82,.21,y,y+.43,dark);
      }
    }
    if (Math.abs(z-218)>36 && z<504) lamp(m,front(z)-2.7,z===19?9:z,y);
  }
  gangway(m,185,cruise,0);
  gangway(m,247,cruise,0);
  gangway(m,510,ferry,2.8);
}

// A stepped boarding ladder. The low end meets the moored ship or the
// launch pontoon along its actual bearing. Rise and rails are estimates.
function gangway(m,z,p,pontoon) {
  const a=front(z)-.4;
  const b=p.x+((z-p.z)*p.c-p.beam/2-pontoon+.24)/p.s;
  const y=level-m.site.y,drop=level-p.deck,n=Math.ceil(drop/.18);
  const run=(b-a)/n,rise=drop/n;
  for(let i=0;i<n;i++){
    const x=a+(i+.5)*run,h=y-(i+1)*rise;
    m.box(x,z,run+.006,3.94,h-.235,h,i%2?0x917e69:0x978573);
    m.tread(x,z,run,3.94,h);
    if(m.near)m.box(x-run/2+.044,z,.08,3.86,h,h+.013,0xdecfa6);
  }
  for(const s of [-1,1]){
    const v=z+1.966*s;
    const beam=(h,w,c)=>m.beam([a,y+h,v],[b,y+h-drop,v],w,c);
    beam(-.153,.3,0x52666d);
    beam(.995,.105,lip);
    if(m.near)beam(.47,.066,0x748789);
    for(let i=0;i<=10;i++){
      const x=a+(b-a)*i/10,h=y-i*drop/10;
      m.box(x,v,.116,.116,h-.24,h+1.01,dark);
      if(i<10)m.rect(x+(b-a)/20,v,(b-a)/10,.114,h+.99,h-.29-drop/10);
    }
    const q=z+s*2.53;
    m.box(front(q)-.49,q,.6,1.01,y,y+1.13,stone);
    m.box(front(q)-.49,q,.69,1.04,y+1.13,y+1.23,lip);
    m.rect(front(q)-.49,q,.6,1.01,y+1.23);
    if(m.near){
      m.box(front(q)-.8,q,.058,.63,y+.43,y+.93,0x335669);
      for(let j=0;j<3;j++)m.box(front(q)-.84,q,.025,.49-.08*j,y+.8-.096*j,y+.822-.096*j,0xe0dcbd);
    }
  }
}
