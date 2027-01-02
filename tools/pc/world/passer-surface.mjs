import { surfaces } from './person-format.mjs';

// The static street rows have already consumed their two joint attributes.
// Keep the source artist's colour as the ordinary material fallback. Optional
// instancing needs a small address into the shared rig and one dye per vertex.
// Store only integers <= 2048 and a bounded shading factor. Even binary16
// UV conversion preserves all references, including the negative marker.
export function passerSurface(p,body) {
  const count=p.pair.length;
  if (body<0 || body>=32 || count>65536) return;
  const where=new Float32Array(count*2),finish=new Float32Array(count*2);
  const shortCuff=body===3 || body===4 || body>5,tint=body!==4 && body!==7;
  const light=i=>.2126*p.colour[i*3]+.7152*p.colour[i*3+1]+.0722*p.colour[i*3+2];
  const sum=[0,0,0],n=[0,0,0];
  for (let i=0;i<count;i++) {
    const type=p.classes[i]-2;
    if (type<0 || type>2) continue;
    sum[type]+=type?light(i):p.shade[i];
    n[type]++;
  }
  const mean=sum.map((v,i)=>n[i]?v/n[i]:1);
  for (let i=0;i<count;i++) {
    const a=p.pair[i]>>8,b=p.pair[i]&255,kind=p.classes[i];
    const arm=a===7 || a===8 || a===11 || a===12;
    const sleeve=arm || (shortCuff && (a===9 || a===13) && b+1===a);
    const leg=a===14 || a===15 || a===17 || a===18;
    const yellow=p.colour[3*i]>=.55 && p.colour[3*i+1]>=.4 && p.colour[3*i+2]<=.08;
    let dye=kind,gain=p.shade[i];
    // Match the original cuff, lining and tights rules in KoopFaces.h.
    if (!kind) {
      if (p.finish[i]===surfaces.skin) dye=1;
      else if (tint && !yellow && p.pair[i]!==771 && a!==4 && a!==5 &&
          a!==9 && a!==13 && a!==16 && a!==19) dye=8;
    } else if (kind===1) dye=sleeve?5:leg?6:1;
    else if (kind===2) gain=Math.max(.64,Math.min(1.36,1+3.6*(gain-mean[0])));
    else if (kind===3 || kind===4) {
      if (arm && kind===3) dye=7;
      const level=mean[kind-2];
      if (level>0) gain*=.35+.65*Math.min(1,light(i)/level);
    } else throw Error('Unknown passer dye');
    where[2*i]=-1-(i%32);
    where[2*i+1]=Math.floor(i/32);
    finish[2*i]=16*body+dye;
    finish[2*i+1]=gain;
  }
  return {where,finish};
}
