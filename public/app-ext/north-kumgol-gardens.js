import {bed} from './north-kumgol-border.js';
import {fir} from './north-kumgol-spruce.js';

export function* gardens(k,read,block){
  const trees=[];
  const line=(x,z,n,across=false,w=1.31)=>bed(k,read,block,x,z,w,n*3.204,across,trees,n,trees.length+1);
  for(const [x,z,n]of [
    [9.36,-151,3],[9.24,-91,4],[9.26,-68,2],[9.16,-40.46,4],
    [9.13,-16.59,2],[9.66,14.7,3],[9.74,36.64,2],
    [42.61,-147.5,3],[42.67,-125.87,2],[42.61,-86.04,3],
    [42.64,-38.775,3],[42,17.98,4],[42.08,41.59,2],
    [80.29,-145.34,3],[80.19,16.11,2]
  ]){
    line(x,z,n);
    yield;
  }
  for(const [x,z,n]of [[18,-7.53,6],[18.48,5.639,6],[54.2,7.254,7],
    [88.63,6.885,5],[88.51,-6.751,5],[118.29,-6.883,5]]){
    line(x,z,n,true,1.42);
    yield;
  }
  yield* branches(k,trees,false);
  return trees;
}
export function* branches(k,trees,frost){
  for(let i=0;i<trees.length;i++){
    fir(k,...trees[i],frost);
    if(i%4===3)yield;
  }
}
