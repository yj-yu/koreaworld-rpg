// A small selection over the original season.js rules. One tree palette
// per kilometre, including the regional latitude and hillside delay.
import { treeSeason } from '../../../src/season.js';

export const canopies=[
  {k:'summer',a:0},{k:'spring',a:0},{k:'bare',a:0},
  ...[1,2,3].map(n=>({k:'autumn',a:n/3})),
];

export function packSeason(utc=Date.now(),lat,height) {
  const {k,a}=treeSeason(utc,lat,height);
  return {k,a:k==='autumn'?Math.max(1,Math.ceil(a*3))/3:0};
}

export const canopyName=({k,a})=>k==='autumn'?'autumn'+Math.round(a*3):k;

export function tileCanopy(utc,origin,z,up) {
  const lat=origin.lat-(z+.5)*1000/origin.kz;
  return canopyName(packSeason(Number.isSafeInteger(utc)?utc:Date.now(),lat,up));
}
