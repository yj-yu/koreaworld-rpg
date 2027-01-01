import {bicycle} from './north-parked-bike.js';

export function* objects(k,land,place){
  for(const [x,z,a,col]of [[13.254,-35.936,0,0x445d59],[-11.875,-51.407,90,0x693b30]]){
    const y=land(x,z);
    place(x,z,a,y,1.811,.462,1.047);
    const ground=(u,v)=>a?land(x-v,z+u)-y:land(x+u,z+v)-y;
    bicycle(k,ground,0,0,col);
    yield;
  }
}
