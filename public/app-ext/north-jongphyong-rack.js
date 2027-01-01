import {rod} from './north-moorings.js';
import {steel,chrome,blue,rubber} from './north-jongphyong-wheel.js';

// Two separate carriers. A pair of crossed rubber ties pins a thin
// cushion against the rear bars. The step-through basket stays open.
export function* carriers(q){
  for(const s of [-1,1]){
    const z=s*.145;
    const side=[[.385,.666,.097],[.512,.732,.136],[.889,.75,.136],
      [.938,.735,.109],[.938,.717,0]];
    for(let j=1;j<side.length;j++){
      const p=([x,y,z])=>[x,y,z*s];
      rod(q,p(side[j-1]),p(side[j]),.009,chrome);
    }
    rod(q,[.648,.304,s*.114],[.824,.734,s*.132],.009,chrome);
    rod(q,[.446,.572,s*.107],[.766,.727,s*.13],.008,steel);
    rod(q,[.829,.686,z],[.899,.72,z],.009,steel);
    q.box(.845,.68,z,.061,.045,.056,0xe29537);
    q.box(.876,.68,z,.008,.034,.036,0xf7b94a);
  }
  for(let j=0;j<5;j++){
    const x=.51+j*.085,y=.729+j*.004;
    rod(q,[x,y,-.137],[x,y,.137],.008,steel);
  }
  q.box(.702,.752,0,.323,.028,.196,0x438fa1);
  for(const s of [-1,1]){
    rod(q,[.517,.748,.139*s],[.572,.779,.098*s],.009,rubber);
    rod(q,[.572,.779,.098*s],[.847,.779,-.117*s],.009,rubber);
    rod(q,[.818,.726,.141*s],[.829,.788,.098*s],.011,rubber);
  }
  q.box(.834,.601,0,.048,.107,.152,blue);
  q.box(.864,.62,0,.029,.06,.129,0x8a2524);
  q.box(.878,.63,0,.009,.023,.114,0xed4841);
  yield;
  for(const s of [-1,1]){
    const p=(x,y)=>[x,y,s*.099];
    rod(q,p(-.329,.779),p(-.044,.532),.007,chrome);
    rod(q,p(-.044,.532),p(.169,.562),.007,chrome);
    rod(q,p(-.05,.478),p(-.079,.373),.009,steel);
    rod(q,p(.15,.505),p(.169,.413),.009,steel);
    rod(q,p(-.352,.736),p(-.442,.725),.009,steel);
    rod(q,p(.169,.562),p(.175,.619),.007,steel);
    rod(q,p(-.329,.779),p(-.352,.736),.007,steel);
    rod(q,p(-.352,.736),p(-.05,.478),.007,steel);
    rod(q,p(-.05,.478),p(.15,.505),.007,steel);
  }
  for(let j=0;j<=4;j++){
    const x=-.342+j*.12,y=.789-Math.min(j,2.48)*.101+Math.max(j-2.48,0)*.019;
    rod(q,[x,y,-.099],[x,y,.099],.006,chrome);
  }
  yield;
}
