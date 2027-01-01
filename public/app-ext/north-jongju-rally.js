import {player} from './north-jongju-stroke.js';
import {flights} from './north-jongju-flight.js';

// Kind 0 is a low lift, 1 a shoulder return and 2 an overhead.
const shots=[
  [0,1.559,.597,-.055],[2,1.171,.213,.016],
  [1,.892,.374,.026],[0,1.673,.676,-.138],
  [2,1.468,.238,.054],[2,.994,.107,.102],
  [0,1.362,.553,-.07],[1,1.063,.314,-.122]
];

export function* rally(T,groups,bird){
  const players=groups.map(({parent,joints},i)=>player(T,parent,joints,i));
  let period=0;
  const beats=shots.map(([kind,span,tilt,angle],i)=>{
    const hit={kind,span,tilt,angle,time:period};
    hit.at=players[i%2].contact(hit);
    period+=span;
    return hit;
  });
  const flight=yield* flights(T,beats,bird);
  function frame(t){
    const time=t%period;
    let i=0;
    while(i+1<beats.length&&time>=beats[i+1].time)i++;
    flight(i,time-beats[i].time,time);
    for(let j=0;j<2;j++){
      let best=period,shot;
      for(let k=j;k<beats.length;k+=2){
        let dt=time-beats[k].time;
        dt-=period*Math.round(dt/period);
        if(Math.abs(dt)<Math.abs(best)){best=dt;shot=beats[k];}
      }
      const step=Math.sin(time*(Math.PI*22/period)+j*1.982);
      players[j].frame(shot,best,step,bird.position);
    }
  }
  return {frame,beats,period};
}
