// Gravel in the moving courtyard. Wheels and feet use the same
// local height function. Stop at the edge of the mapped footpath.
import {sides} from './north-onjong-plots.js';
import {lane} from './north-onjong-lorry.js';

const start=-19.16,finish=21.57;
const ruts=[15.97,16.364,lane-1.19,lane-.714,lane+.714,lane+1.19,21.067,21.361];
const earth=[0xbcab90,0xcdbc9f,0xc5ac8c,0xd2c19f,0xc7b297];
export const grade=(raw,u,v)=>raw(u,v)+.042;

export function* court(k,raw){
  const n=40;
  const point=(i,j)=>{
    const u=start+i*(finish-start)/n;
    const rough=j===0?0:(j===7?.141:.061);
    const v=ruts[j]+rough*Math.sin(.664*i+.61*j);
    return [u,grade(raw,u,v),v];
  };
  for(let i=0;i<n;i++){
    for(let j=0;j+1<ruts.length;j++){
      const ink=earth[(j*11+i+i*i)%earth.length];
      const tone=j===2||j===4?0xb4a083:ink;
      k.face(point(i,j+1),point(i+1,j+1),point(i+1,j),point(i,j),tone);
    }
    if(i%6===5)yield;
  }
  for(const s of sides)for(let i=0;i<36;i++){
    const u=start+1.043*i+.041*Math.sin(i*29);
    const v=lane+s*.94+.031*Math.sin(19.211*i);
    const y=grade(raw,u,v)+.021;
    k.face([u-.134,y,v+.162],[u+.013,y,v+.181],[u+.219,y+.019,v-.134],
      [u+.083,y+.019,v-.128],i%5?0xaf9b7e:0xb09f86);
  }
}

export function way(raw,u,v){
  if(u>=start&&u<=finish&&v>=ruts[0]&&v<21.391)return grade(raw,u,v);
}
