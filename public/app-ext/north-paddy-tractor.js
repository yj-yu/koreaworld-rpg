import { workshop } from './north-display-kit.js';
import { forge } from './north-paddy-forge.js';
import { patina } from './north-paddy-enamel.js';
import { wheels } from './north-paddy-wheels.js';
import { cabin } from './north-paddy-cab.js';
import { motor } from './north-paddy-motor.js';
import { harrow } from './north-paddy-teeth.js';

import { furrows } from './north-paddy-rows.js';

export function tractor(T,ground){
  const k=forge(workshop(T,64,[461,34,0,0]));
  if(ground)furrows(k,ground);
  wheels(k);cabin(k);motor(k);harrow(k);
  const m=new T.Mesh(k.finish(),new T.MeshStandardMaterial({
    vertexColors:true,map:patina(T),roughness:.73,metalness:.082,alphaTest:.41
  }));
  m.name='KP field harrow';
  m.receiveShadow=m.castShadow=true;
  return m;
}
