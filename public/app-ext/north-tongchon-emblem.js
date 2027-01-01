// The freestanding ornament in front of the entrance. The two
// outside arcs, concentric loops and curved base are visible from
// the bridge. The back and the small centre are interpretations.
import {rod} from './north-moorings.js';
import {corner} from './north-tongchon-walk.js';

const stone=0xaca692,silver=0xd4d0c7,edge=0x837e75;
function curve(k,f,n,r,col){
  let a=f(0);
  for(let j=1;j<=n;j++){
    const b=f(j/n);rod(k,a,b,r,col);
    a=b;
  }
}
function ridge(k,t,y){
  for(const d of [-1,1]){
    curve(k,s=>{
      const a=Math.PI*s;
      return [-1.669*Math.cos(a),y+d*.895*Math.sin(a),t];
    },24,.046,stone);
    curve(k,s=>[(s-.5)*2.987,y+d*(.799-.681*(2*s-1)**2),t+.076],16,.034,silver);
  }
}
export function* crest(k,floor,block){
  const v=13.778,p=corner(0,v),base=floor(...p);
  k.place(p[0],base,p[1],45);
  block(p[0],base,p[1],3.567,.674,2.163,45);
  k.box(0,.091,0,3.624,.431,.777,0x6d7471);
  k.box(0,.321,0,3.47,.139,.629,0x897f76);
  k.box(0,.416,0,3.566,.056,.713,0xb1a898);
  for(const z of [-.112,.112])ridge(k,z,1.24);
  for(let j=0;j<16;j++){
    const t=Math.PI*j/8,c=Math.cos(t),s=Math.sin(t);
    rod(k,[1.667*c,1.239+.896*s,-.117],[1.667*c,1.239+.896*s,.117],.047,edge);
  }
  yield;
  for(const d of [-1,1]){
    rod(k,[d*.839,.438,0],[d*.912,1.052,0],.047,stone);
    rod(k,[d*1.297,.422,0],[d*1.317,.716,0],.064,stone);
    k.barrel(d*.913,0,[[.932,.065,edge],[1.016,.137,silver],
      [1.114,.122,silver],[1.181,.052,stone]],9);
    for(let i=0;i<4;i++){
      const y=.351+.108*i;
      curve(k,s=>[s*1.846-.923,y+s*(s-1)*1.14+.338,d*.092],13,.043,i===3?silver:stone);
    }
  }
  yield;
  for(let j=0;j<3;j++){
    const r=.427-j*.085;
    curve(k,t=>{
      const a=t*5.412+.362;
      return [r*Math.cos(a),1.516+r*Math.sin(a),.079+j*.034];
    },22,.033,j?stone:silver);
  }
  curve(k,t=>[t*.931-.229,1.404+.75*t-.592*t*t,.168],10,.038,silver);
  curve(k,t=>[.739-.72*t,1.521-.756*t+.176*t*t,.168],11,.034,silver);
  rod(k,[-.089,.638,0],[-.089,1.257,0],.066,edge);
  k.place(0,0,0,0);
}
