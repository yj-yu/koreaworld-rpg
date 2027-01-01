// The shop window holds a pair of dresses on a rail. Pleats
// fan out towards the hem without splitting the printed fabric.
import {cloth} from './north-taechon-paint.js';

export function dresses(k){
  const cream=0xf8edd5;
  for(const side of [-1,1]){
    const x=.429*side,plum=side>0;
    const trim=plum?0x8e5c8e:0xcaa654,silk=plum?0xd9b9da:0x418463;
    const [u,v,w,h]=cloth[plum?1:0];
    const at=(j,t)=>{
      const a=j/12,flute=j%2?.009:.042;
      return [x+(a-.5)*(.731-.472*t),.714+.996*t+.044*(a-.5)**2,
        .014+(.12-.086*t)*Math.sin(Math.PI*a)+flute];
    };
    for(let j=0;j<12;j++){
      for(let t=0;t<1;t+=.25){
        const a=at(j,t),b=at(j+1,t),c=at(j+1,t+.25),d=at(j,t+.25);
        k.face(a,b,c,d,j%2?0xe2dfda:0xfffdf5,[u+w*(j%4)/4,v,w/4,h],.856);
      }
      const band=(t)=>at(j,t),next=t=>at(j+1,t);
      const out=([a,b,c])=>[a,b,c+.009];
      k.face(out(band(.019)),out(next(.019)),out(next(.041)),out(band(.041)),trim);
    }
    k.box(x,1.988,.043,.026,.146,.023,cream);
    for(const s of [-1,1]){
      const pt=(i,y,d)=>[x+i*s,y,d];
      k.face(pt(0,1.982,.047),pt(.157,1.925,.047),pt(.157,1.888,.047),pt(0,1.93,.047),0xc78853);
      k.face(pt(.109,1.65,.06),pt(.263,1.463,.079),pt(.326,1.536,.067),pt(.159,1.923,.047),silk);
      k.face(pt(.263,1.463,.084),pt(.326,1.536,.07),pt(.312,1.568,.07),pt(.241,1.491,.081),trim);
      k.face(pt(0,1.669,.146),pt(.133,1.671,.081),pt(.161,1.919,.051),pt(0,1.954,.1),silk);
      k.face(pt(0,1.795,.149),pt(.107,1.925,.084),pt(.084,1.948,.086),pt(0,1.838,.138),cream);
    }
    k.front(x,1.69,.146,.297,.051,trim);
    k.face([x+.03,1.511,.18],[x+.057,1.499,.18],[x+.031,1.795,.161],[x-.015,1.795,.161],trim);
    k.face([x-.123,1.741,.175],[x+.007,1.789,.174],[x+.004,1.81,.174],[x-.111,1.806,.175],trim);
    k.face([x-.077,1.569,.178],[x-.029,1.56,.179],[x+.014,1.796,.177],[x-.026,1.796,.177],trim);
    k.front(x,1.79,.184,.045,.041,cream);
  }
}
