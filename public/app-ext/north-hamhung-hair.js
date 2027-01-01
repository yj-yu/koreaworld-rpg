import {rings} from './north-arm-poses.js';
import {portrait} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const {cos,sin,PI}=Math;
export const skin=[0xbf8362,0xcf906b];
const hair=0x292221,band=0x613a35;

export function* head(k,i){
  portrait(k,skin[i],i===0?1:0);
  yield;
  if(i===0){
    for(let j=0;j<12;j++){
      const n=j*PI/6,x=.081*cos(n),z=.081*sin(n)-.027;
      const a=.081+.031*sin(n)+.009*(j%3);
      rings(k,[[x,a-.056,z,.036,.047],[x,a,z,.052,.051,j%2?0x211c1d:hair],
        [.821*x,a+.056,.836*z,.043,.039,hair],
        [.674*x,a+.079,.721*z,.021,.019,0x302725]],6);
      if(j%4===3)yield;
    }
  }else{
    rings(k,[[0,-.191,-.157,.049,.031],[0,-.136,-.191,.064,.041,hair],
      [0,-.02,-.204,.043,.037,0x322827],[0,.034,-.17,.061,.051,hair]],7);
    rod(k,[-.048,-.021,-.213],[.055,-.019,-.209],.019,band);
  }
}

export function scarf(k,i){
  const tone=i?0x663e38:0x44312c,light=i?0xa46b59:0xc9a483;
  rings(k,[[0,.371,-.013,.165,.143],[0,.403,-.015,.182,.152,tone],
    [0,.432,-.011,.161,.141,tone],[0,.439,-.014,.154,.135,light],
    [0,.461,-.003,.14,.119,tone]],10);
  if(i)return;
  for(const s of [-1,1]){
    const x=.047*s;
    for(let j=0;j<9;j++){
      const a=.413-.057*j,z=.159+j*.0035;
      const p=(u,y)=>[x+u,a+y,z-y*.07];
      k.face(p(-.046,-.057),p(.046,-.057),p(.046,0),p(-.046,0),tone);
      for(const d of [-1,1]){
        const u=.023*d;
        const m=(a,b)=>{const q=p(a,b);q[2]+=.004;return q;};
        k.face(m(u,-.05),m(u+.016,-.027),m(u,-.006),m(u-.017,-.027),
          (j+d)%3?light:0x91644a);
      }
    }
    for(let j=0;j<6;j++){
      const u=x+(j-2.5)*.019;
      rod(k,[u,-.1,.191],[u+.019*s,-.154+.006*(j%3),.209],.004,tone);
    }
  }
}
