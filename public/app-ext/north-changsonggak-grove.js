import {borders,cover} from './north-changsonggak-beds.js';
import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {leaf,geranium} from './north-changsonggak-bloom.js';

const {sin,cos}=Math;
function tuft(k,x,y,z,d,a,art=leaf){
  for(let i=0;i<3;i++){
    const b=a+i*2.094,c=d*.589*cos(b),s=d*.589*sin(b);
    const p=(u,v)=>[x+u*c+v*.471*s,y+v*d*(i?.462:.267),z+u*s-v*.471*c];
    k.face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),0xffffff,art,i?.69:.558);
  }
}
function pot(k,x,h,z){
  const rim=0x956344,clay=0xb67d58;
  k.barrel(x,z,[[h-.096,.229,rim],[h+.086,.262,clay],[h+.43,.346,rim],
    [h+.446,.383,clay],[h+.534,.381,rim],[h+.535,.323,0x563f31],[h+.5,.301]],9);
}
function* trunk(k,x,y,z,h,w,tips,rand){
  k.barrel(x,z,[[y-.107,.176,0xa59b88],[y+.962,.146,0xe3dfcf],
    [y+1.021,.137,0x655548],[y+h*.548,.107,0x6d5b48],[y+h-.293,.028]],7);
  for(let i=0;i<17;i++){
    const a=i*2.399+rand()*.314,t=i/17;
    const r=w*Math.sqrt(1.01-t)*(.833+.277*rand());
    const p=y+2.971+t*(h-2.742),u=x+cos(a)*r,v=z+sin(a)*r;
    const elbow=[x+.69*(u-x),p-.566,z+.69*(v-z)];
    rod(k,[x,p-1.594,z],elbow,.052,0x6b5849);
    rod(k,elbow,[u,p,v],.026,0x534b40);
    tips.push([u,p,v,1.336+.719*rand(),a],[...elbow,1.574,a-.91]);
    if(i%9===8)yield;
  }
}
export function* grove(k,land,block){
  const tips=[],pots=[],rnd=source(572);
  for(const [x,z,h,r]of [[4.739,60.114,5.937,1.59],[13.921,60.894,5.647,1.517],
    [-5.667,30.872,6.46,1.939],[13.264,21.97,7.891,2.413],
    [-18.396,18.694,7.476,2.18],[27.928,32.689,6.528,2.104]]){
    const y=land(x,z);
    block(x,y,z,.315,.315,h*.73);
    yield* trunk(k,x,y,z,h,r,tips,rnd);
    for(let j=0;j<12;j++){
      const a=j*.524;
      const p=t=>{
        const u=x+.564*cos(t),v=z+.564*sin(t);
        return [u,land(u,v)+.011,v];
      };
      k.face([x,y+.022,z],p(a+.524),p(a),null,0x746451);
    }
    yield;
  }
  for(const [x,z]of [[-4.42,15.23],[4.42,15.23],[-8.903,15.279],[9.083,15.457],
    [13.03,42.415],[12.91,58.48],[5.012,44.133],[4.881,47.797]]){
    const y=land(x,z);
    pot(k,x,y,z);pots.push([x,y+.733,z,.883,x]);
    block(x,y,z,.617,.617,.647);
  }
  yield;
  const shrubs=yield* borders(k,land,rnd);
  const first=k.count;
  for(let j=0;j<tips.length;j++){
    tuft(k,...tips[j]);
    if(j%19===18)yield;
  }
  yield* cover(k,land);
  for(let i=0;i<shrubs.length;i++){
    tuft(k,...shrubs[i]);if(i%20===19)yield;
  }
  const last=k.count;
  for(const p of pots)tuft(k,...p,geranium);
  return {first,last};
}
