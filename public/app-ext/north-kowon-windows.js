import {glass,tin} from './north-kowon-paint.js';

const cream=0xd9d6bd,shade=0x4c4a3c,teal=0x487869;
export function fanlight(k,b){
  k.box(0,.574,.021,.809,.887,.099,0x81c2b1);
  k.box(-.397,.563,.089,.016,.857,.019,teal);
  k.box(0,1.586,.034,.693,1.171,.111,teal);
  k.front(0,1.593,.112,.595,1.091,0x8b9286,b<2?tin:glass);
  // Small transom with three radiating bars above the shut blind.
  const at=(i,r,h)=>[r*Math.cos(i*Math.PI/14),2.153+r*Math.sin(i*Math.PI/14),h];
  for(let i=0;i<14;i++){
    k.face([0,2.153,.079],at(i,.346,.079),at(i+1,.346,.079),null,shade);
    k.face(at(i,.354,.134),at(i+1,.354,.134),at(i+1,.314,.134),at(i,.314,.134),cream);
  }
  k.box(0,2.146,.137,.701,.049,.091,cream);
  for(const j of [3,7,11]){
    k.face([-.014,2.15,.128],[.014,2.15,.128],
      at(j-.256,.326,.128),at(j+.256,.326,.128),teal);
  }
  for(const d of [-1,1]){
    k.box(.307*d,1.586,.129,.044,1.153,.071,cream);
    k.box(.046*d,1.482,.149,.061,.139,.043,0x685b44);
    k.box(.039*d,1.489,.182,.034,.073,.038,0x948764);
  }
  for(const u of [-1,0,1]){
    k.box(u*.145,1.59,.137,.02,1.039,.029,teal);
  }
  for(const h of [1.351,1.764])k.box(0,h,.135,.623,.022,.041,teal);
}
