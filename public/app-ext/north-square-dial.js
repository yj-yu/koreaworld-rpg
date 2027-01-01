import { number } from './north-square-letters.js';
import { lid,slope } from './north-square-shell.js';

const {cos,sin,PI}=Math;
const c=1/Math.hypot(1,slope),s=c*slope,mid=.035;
const pos=(x,y,d)=>[x,lid(mid)+y*s+d*c,mid-y*c+d*s];

function panel(k,x,y,z,w,h,col,art){
  k.face(pos(x-w,y-h,z),pos(x+w,y-h,z),pos(x+w,y+h,z),pos(x-w,y+h,z),col,art);
}

function rings(k,x,y,steps,profile){
  for(let i=0;i<steps;i++){
    const pt=(j,n)=>{
      const [r,h]=profile[j],a=(i+n)*PI*2/steps;
      return pos(x+r*cos(a),y+r*sin(a),h);
    };
    for(let j=1;j<profile.length;j++){
      const color=profile[j-1][2];
      if(profile[j][0])k.face(pt(j-1,0),pt(j-1,1),pt(j,1),pt(j,0),color,null,.96);
      else k.face(pt(j-1,0),pt(j-1,1),pt(j,0),null,color);
    }
  }
}

export function rotary(k,id){
  const nickel=0xa49986;
  rings(k,0,0,28,[[.057,.0005,0x773324],[.056,.003,nickel],[.054,.007,0xe9e2cc],
    [.052,.008,id?0xbbb29e:0xd9d5c7],[.026,.008,0x817a71],[.023,.01,0xd9ceb1],
    [.019,.011,0xa9a297],[.016,.009,0xcac5bb],[.004,.009,0x77766f],[.003,.012,0xa49e8e],[0,.012]]);
  for(let i=0;i<10;i++){
    const t=.5+i*.503,x=.04*cos(t),y=.04*sin(t);
    rings(k,x,y,9,[[.00862,.0083,0xf7f0d6],[.00745,.011,nickel],[.0067,.009,0x282326],[0,.009]]);
    panel(k,x,y,.00925,.00427,.00488,0xffeee6,number((i+1)%10));
  }
  // The metal stop sits in the clear arc between zero and one.
  panel(k,.049,-.008,.012,.005,.004,0x827863);
  panel(k,.045,-.004,.0128,.009,.002,0xe4dfce);
}

function key(k,x,y,glyph){
  const points=(w,h,z)=>[pos(x-w,y-h,z),pos(x+w,y-h,z),pos(x+w,y+h,z),pos(x-w,y+h,z)];
  const a=points(.0107,.0102,.003),b=points(.0092,.00846,.009);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    k.face(a[i],a[j],b[j],b[i],i===2?0x746963:0x1b1922);
  }
  k.face(...b,0x1a1a21);
  if(glyph!=null)panel(k,x,y,.0092,.0066,.00772,0xfff7ec,number(glyph));
}

export function keypad(k){
  panel(k,0,0,.0008,.048,.062,0x8b1214);
  panel(k,0,0,.0013,.045,.058,0xc51e20);
  panel(k,0,0,.002,.038,.051,0x761823);
  for(let row=0;row<4;row++)for(let col=0;col<3;col++){
    const n=row*3+col+1;
    key(k,(col-1)*.0246,(1.5-row)*.0248,n===11?0:n<10?n:null);
  }
}
