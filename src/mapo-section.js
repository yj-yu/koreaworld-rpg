import {sections} from './mapo-survey.js';

// Distances from the curved bridge centre. Past the surveyed north abutment
// taper back into the existing 46 m road connection.
export function mapoEdge(s,side,outer=false) {
  const j=(outer?3:1)+(side>0?1:0);
  if(s< -75){
    const h=outer?27.5:.34;
    return h+(sections[0][j]-h)*Math.max(0,(s+120)/45);
  }
  const f=Math.max(0,(s+75)/5),i=Math.floor(f);
  if(i>=sections.length-1){
    const a=sections.at(-1)[j];
    return a+((outer?23:.36)-a)*Math.min(1,(s-1275)/55);
  }
  return sections[i][j]+(sections[i+1][j]-sections[i][j])*(f-i);
}
