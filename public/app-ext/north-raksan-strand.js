import {source} from './north-kimchaek-kit.js';

const pebbles=[0x69675d,0x817c6f,0x9a8c7e,0x534e48,0x988578,0xbba792];
const colors=[0x8f9557,0xb7a77b,0xcfb68c,0xc3ab89,0xbda582,0x9a8874,0x736e62];
// The playable shore ends on the same triangles as the world grid.
// Fade both ends under the grass at the foot of the slope.
export function* strand(k,land){
  const r=source(1024);
  let last;
  for(let j=0;j<41;j++){
    const z=-.4+j*1.721;
    const fade=Math.min(1,j*.18,(40-j)*.162),w=4.61+Math.sin(z*.25)*1.2;
    const xs=[73.2-w-r()*1.43,74.6-w,76.25-w*.48,77.89,80,82.74,85.64,90];
    const row=xs.map((t,i)=>{
      const x=t+(i===4||i===7?0:r()*.369),y=land(x,z);
      return [x,y+(i===0||i===7||!fade?-.046:(.055+r()*.038)*fade),z];
    });
    if(last)for(let i=0;i<colors.length;i++){
      k.face(row[i],row[i+1],last[i+1],last[i],colors[i],null,.921+r()*.078);
    }
    last=row;
    if(j%12===2)yield;
  }
  for(let j=0;j<185;j++){
    const z=6.42+r()*50.84,x=76+Math.sqrt(r())*11.231;
    const y=land(x,z)+.049,w=.056+r()**2*.281;
    const top=[x+.271*w,y+w*.5,z-w*.16],col=pebbles[j%pebbles.length];
    const p=i=>[x+w*Math.cos(i*Math.PI*.5),y-.097,z+w*Math.sin(i*Math.PI*.5)*.608];
    for(let i=0;i<4;i++)k.face(p(i+1),p(i),top,null,col,null,.681);
    if(j%50===0)yield;
  }
}
