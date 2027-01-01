import {sides} from './north-myongsasimni-enamel.js';

const rubber=0x28292a,wall=0x191d1e,hub=0xa8acb1,shine=0xe9ebea;
// The tyre is tangent to the drop-off lane. Only the outside
// face of each rim is visible under the wheel arch.
function tyre(k,u,s){
  const rim=(i,r,z)=>{
    const a=i*Math.PI/10;
    return [u+r*Math.cos(a),.353+r*Math.sin(a),s*z];
  };
  const bands=[[.329,.676,rubber],[.353,.701,rubber],[.353,.872,rubber],
    [.343,.912,wall],[.316,.937,rubber],[.239,.934,wall],[.224,.933,shine],
    [.203,.933,hub],[.199,.921,0x464950]];
  const origin=rim(0,0,.921);
  for(let i=0;i<20;i++){
    for(let j=1;j<bands.length;j++){
      const [r,z,c]=bands[j-1],[a,v]=bands[j];
      k.face(rim(i,r,z),rim(i+1,r,z),rim(i+1,a,v),rim(i,a,v),c);
    }
    k.face(origin,rim(i,.199,.921),rim(i+1,.199,.921),null,0x393f46);
    k.face(rim(i,.079,.956),rim(i+1,.079,.956),rim(i+1,0,.956),null,hub);
    if(i%2)continue;
    k.face(rim(i-.567,.077,.957),rim(i+.584,.077,.957),
      rim(i+.781,.209,.937),rim(i+.124,.209,.937),shine);
    k.face(rim(i-.567,.077,.956),rim(i+.124,.209,.937),
      rim(i+.124,.209,.923),rim(i-.567,.077,.931),hub);
  }
}
export function* wheels(k){
  for(const x of [-1.554,1.531]){
    for(const d of sides){
      tyre(k,x,d);
      yield;
    }
  }
}
