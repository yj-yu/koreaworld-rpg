import {sides} from './north-onjong-plots.js';
import {portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

export const white=0xfff7da,scarlet=0xe33c36,blue=0x294c91,sun=0xffc735;
export const blossom=0xffb3c7;
export const tones=[0xd39168,0xdca37c,0xf0b58d];

function bloom(k,x,y,z,tone){
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    k.face([x,y,z],[x+.056*Math.cos(a),y+.056*Math.sin(a),z+.018],
      [x+.034*Math.cos(a+.91),y+.034*Math.sin(a+.91),z+.031],null,tone);
  }
}
export function bouquet(k){
  for(let i=0;i<7;i++){
    const u=Math.cos(i)*.105,v=Math.sin(i)*.093;
    const y=.28+i*.018;
    rod(k,[0,-.06,0],[u,y,v],.005,0x55763b);
    bloom(k,u,y,v,[scarlet,blossom,sun,white][i%4]);
    k.face([u*.5,y*.43,v*.48],[u*1.436,y*.853,v*1.662],[u*.73,y*.711,v*.72],
      null,i%2?0x83ab43:0x38794a);
  }
}

export function headdress(k,i){
  portrait(k,tones[i],i===2?0:2);
  if(i===2){bloom(k,.076,.041,-.119,0xf3adb8);return;}
  rings(k,[[0,.037,-.016,.115,.126],[0,.063,-.016,.125,.132,white],
    [0,.122,-.025,.119,.124,white],[0,.138,-.034,.105,.118,scarlet],
    [0,.181,-.045,.059,.07,white]],12);
  for(const s of sides){
    k.face([.021,.116,-.147],[-.022,.152,-.143],
      [.164*s,.138,-.179],[.097*s,.074,-.177],white);
    k.face([0,.132,-.16],[.043*s,.104,-.168],[.073*s,-.087,-.2],
      [-.017*s,-.139,-.18],0xf1e5cf);
  }
  bloom(k,-.099,.108,.064,i?sun:scarlet);
}

export function coat(k,i){
  const host=i===2;
  const cloth=host?blossom:i?blue:scarlet;
  rings(k,[[0,host?.169:-.098,0,.196,.132],[0,.204,0,.181,.133,cloth],
    [0,.35,.003,.204,.136,cloth],[0,.449,0,.175,.112,cloth],
    [0,.478,.012,.079,.069,white],[0,.581,.023,.065,.059,tones[i]]],10);
  for(const s of sides){
    const at=[-.055,.27,.154];
    k.face([.069*s,.482,.079],[.116*s,.458,.088],
      [at[0]+.026*s,.291,.156],at,white);
  }
  if(host){
    for(const s of sides){
      k.face([-.051,.318,.149],[-.059,.286,.158],[-.058+.079*s,.293,.182],
        [-.051+.094*s,.341,.167],0xb34058);
      k.face([-.042,.303,.159],[-.081,.294,.154],
        [-.089+.062*s,.086,.203],[-.048+.067*s,.109,.21],0xcd4769);
    }
  }else{
    rings(k,[[0,.028,0,.203,.145],[0,.126,0,.208,.142,i?scarlet:blue]],12);
    k.face([.111,.453,.097],[.174,.418,.086],[-.086,.08,.159],[-.171,.074,.124],sun);
    k.face([-.181,.076,.103],[-.109,.062,.141],[-.228,-.469,.192],[-.291,-.434,.105],sun);
  }
}
