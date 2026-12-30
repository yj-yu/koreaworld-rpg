import {rod} from './north-moorings.js';
import {source} from './north-kimchaek-kit.js';

export function* shade(k,block){
  const rand=source(33433),grove=[];
  for(const [x,z,h]of [[-9.668,-36.358,6.927],[8.816,-37.054,6.244],
    [-5.923,-39.367,5.519],[2.172,-39.384,7.016]]){
    const crowns=[];
    grove.push({x,y:0,z,crowns});
    block(x,0,z,.612,.617,h*.714);
    k.place(x,0,z,0);
    k.barrel(0,0,[[0,.267,0xc1beb0],[.235,.183,0xd9d2c4],[.939,.175,0x6c5443],
      [1.697,.122,0x836652],[h*.628,.077,0x745442],[h-.71,.042]],7);
    for(let i=0;i<9;i++){
      const a=rand()*.667+i*2.418,u=Math.cos(a),v=Math.sin(a);
      const l=1.772-i*.072,y=h*(.564+.037*i);
      const b=[u*l*.516,y-.81,v*l*.516],end=[u*l,y,v*l];
      rod(k,[0,y-1.739,0],b,.059,0x76604c);
      rod(k,b,end,.036,0x80624a);
      rod(k,b,[u*l-.546*v,y+.13,v*l+.546*u],.027,0x8b6b57);
      crowns.push([u*l,y,v*l,1.41+rand()*.415,i/10]);
    }
    crowns.push([0,h-.318,0,1.62,.96]);
    yield;
  }
  return grove;
}
