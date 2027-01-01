// Batting slots stay with the room participants. Reserve identities, like
// the starter identities, are fixed for the whole game. No re-entry.
import { orderOf, sideOf } from './teams.js';
export const staff=()=>[0,1].map(()=>({arms:0,bench:[],used:0,wins:0}));
export function number(roster,role){
  if(!role||role>20||!roster)return 0;
  const row=roster[sideOf(role)],pos=orderOf(role);
  if(!pos)return row.arms;
  const at=row.bench.lastIndexOf(pos);
  return at<0?0:at+4;
}
export const badge=n=>n?(n<4?'RP'+n:'UT'+(n-3)):'';
export const left=(row,half)=>Math.max(0,2+Number(row.wins===2)+Number(half>=18)-row.used);
export function useReview(row,half,changed){
  if(!left(row,half))return false;
  if(changed&&half<18&&row.used<2)row.wins++;
  row.used++;
  if(row.used===2&&row.wins===1)row.wins=0;
  return true;
}
// 15 bits per club. The first two review outcomes affect the extra chance.
const outcomes=[[0,0],[1,0],[1,1],[2,0],[2,2],[3,0],[3,2],[4,2]];
export function packStaff(rows){
  return rows.reduce((v,row)=>{
    const seats=row.bench.reduce((a,b)=>a*10+b,0);
    const index=outcomes.findIndex(([n,w])=>n===row.used&&(n<2||w===2?w===row.wins:row.wins<2));
    return v*32000+seats*32+row.arms*8+index;
  },0);
}
export function unpackStaff(n){
  if(!Number.isInteger(n)||n<0||n>=32000**2)return;
  const rows=staff();
  for(let j=1;j>=0;j--){
    const x=n%32000,row=rows[j];
    n=Math.floor(n/32000);
    row.arms=(x>>3)&3;
    [row.used,row.wins]=outcomes[x%8];
    for(let v=x>>5;v;v=Math.floor(v/10)){
      if(!(v%10))return;
      row.bench.unshift(v%10);
    }
  }
  return rows;
}
