import {source} from './north-kimchaek-kit.js';
import {wood,hemp} from './north-munak-swatch.js';
import {rod} from './north-moorings.js';

const {sin,cos,PI}=Math;
const stitch=0xb99d7a,thread=0x7a5c3f;
function bag(k,r,x,h,v,cloth){
  // Gather the neck in a loop. Break the round cross-section just
  // above the tied cord and leave the folded mouth slightly open.
  const turn=6.283*r(),lean=(r()-.5)*.125,scale=.848+r()*.185;
  const points=[[0,.169,0],[.047,.223,.007],[.353,.246,.103],[.466,.227,.488],
    [.599,.108,.866],[.636,.048,1],[.677,.054,1],[.763,.112,1]];
  const rows=points.map(([y,radius,t],i)=>{
    const row=[];
    for(let j=0;j<12;j++){
      const a=turn-PI*j/6,top=i===7;
      const d=radius*(1+sin(a*4)*(.063+t*.071)+.032*sin(5*a+i*.82));
      const dy=(top?.031:.023)*(t+.379)*cos(4*a+i);
      row.push([x+lean*t+d*cos(a),h+(y+dy)*scale,v+d*.918*sin(a)]);
    }
    return row;
  });
  const a=[x+lean,h+.657*scale,v+.047];
  const b=[a[0]+.076,a[1]-.067,a[2]+.074];
  const c=[a[0]-.091,a[1]-.043,a[2]+.082];
  rod(k,a,b,.008,thread);rod(k,a,c,.008,thread);
  rod(k,b,[b[0]+.001,b[1]-.133,b[2]+.129],.006,thread);
  rod(k,c,[c[0]-.073,c[1]-.083,c[2]+.059],.006,thread);
  for(let j=0;j<12;j++){
    const b=(j+1)%12;
    for(let i=0;i<7;i++){
      const u=rows[i],w=rows[i+1],seam=(j===0||j===7)&&i<5;
      const c=i===5?thread:seam?stitch:i===6?0xd2c39f:cloth;
      k.face(u[j],u[b],w[b],w[j],c,i===5?null:hemp,i===0?.672:.92);
    }
    k.face(rows[7][j],rows[7][b],[x+lean,h+.677*scale,v],null,0x65543b);
  }
}
export function* sacks(k,x,r=source(94176+Math.round(x*138))){
  const v=7.866,h=.198;
  for(let j=-1;j<=1;j++)k.box(x+j*.695,h+.059,v,.103,.12,.783,thread);
  for(let j=-3;j<=3;j++)k.box(x+j*.25,h+.132,v,.217,.043,.819,0xe4cb9e,wood);
  yield;
  for(let j=0;j<3;j++){
    const t=x+(j-1)*.571;
    bag(k,r,t,h+.151,v+(r()-.5)*.227,j===1?0xf8f6ed:0xe7d2ae);
    yield;
  }
}
