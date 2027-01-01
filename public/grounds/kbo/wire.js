// One 16-character look slot, the same transport as a multiplayer race.
// A complete pre-pitch snapshot is repeated, never an incremental score.
// Time is the intended plate crossing, on the shared service clock.
import { teams, slot, orderOf, sideOf } from './teams.js';
// 90 legal matchups. Wrap every 150 s, well outside the longest play.
const turn=3000;
const limits=[90,21,2,turn,22,2,4,4,3,128,128,9,9,56,126,96,2,5];
// A ball in play consumes 126 × 96 possible pitch/swing pairs.
// Three additional pairs fit above the old range inside 15 base36 digits.
const normal=limits.reduce((a,n)=>a*BigInt(n),1n);
const pickLimits=[...limits.slice(0,14),3,1,2,5];
export const stamp=t=>Math.round(t/50)%turn;

// The last five completed plate appearances suffice: at most 3 runners
// and 2 outs, no overtaking. List the possible ordered subsets once.
const bases=[];
for(let a=0;a<=5;a++)for(let b=0;b<=5;b++)for(let c=0;c<=5;c++){
  const v=[a,b,c],present=v.filter(Boolean);
  if(present.every((k,i)=>!i||present[i-1]<k))bases.push(v);
}
function runners(s){
  const side=s.half%2;
  const ago=s.on.map(id=>id?(s.next[side]-orderOf(id)+10)%9:0);
  return bases.findIndex(v=>v.every((n,i)=>n===ago[i]));
}
export function encode(s,t,role,leader,pitch,bat,steal=0,bag=0){
  const [away,home]=s.clubs;
  if(away===home)return '';
  const pick=pitch>=126&&pitch<=128&&s.on[pitch-126];
  const radix=pick?pickLimits:limits;
  if(pick){bat=0;pitch-=126;}
  const values=[home*9+away-Number(away>home),role,+leader,stamp(t),s.half,+s.over,s.outs,s.balls,s.strikes,
    ...s.score,...s.next,runners(s),pitch,bat,+steal,bag];
  let n=0n;
  for(let i=0;i<radix.length;i++){
    const v=values[i];
    if(!Number.isInteger(v)||v<0||v>=radix[i])return '';
    n=n*BigInt(radix[i])+BigInt(v);
  }
  if(pick)n+=normal;
  return 'k'+n.toString(36).padStart(15,'0');
}

export function decode(token,now,park){
  if(!/^k[0-9a-z]{15}$/.test(token||''))return null;
  let n=0n;
  for(const c of token.slice(1))n=n*36n+BigInt(parseInt(c,36));
  const pick=n>=normal,radix=pick?pickLimits:limits;
  if(pick)n-=normal;
  const v=[];
  for(let i=radix.length-1;i>=0;i--){
    v[i]=Number(n%BigInt(radix[i]));
    n/=BigInt(radix[i]);
  }
  const [fixture,role,leader,tick,half,over,outs,balls,strikes,a,h,j,k,r,pitch,bat,steal,bag]=v;
  const home=Math.floor(fixture/9),away=fixture%9+Number(fixture%9>=home);
  const delta=(tick-stamp(now)+turn*1.5)%turn-turn/2;
  if(n||home===away||teams[home].park!==park||(!over&&(outs===3||delta>360||delta< -850)))return null;
  const next=[j,k],side=half%2;
  const on=bases[r].map(age=>age?slot(side,1+(next[side]+9-age)%9):0);
  if(on.some(id=>id&&(sideOf(id)!==side||orderOf(id)===next[side]+1)))return null;
  const state={clubs:[away,home],half,over:!!over,outs,balls,strikes,next,score:[a,h],on};
  if(pick&&!on[pitch])return null;
  return {role,leader:!!leader,t:(Math.round(now/50)+delta)*50,state,pitch:pick?126+pitch:pitch,bat:pick?1:bat,steal,bag};
}

// The room relays a finite pose scalar every 100 ms, as for flights and
// shared buses. Reserve [64,96) during a game, leaving position, heading,
// chat and the full score token alone. Exact multiples of 2^-46 survive
// JSON round trips. A packet repeats the action until superseded.
const scale=2**46,span=2**31;
export function packet(t,role,type,data){
  if(!Number.isInteger(data)||data<0||data>=span)return 0;
  return 64+(((stamp(t)*21+role)*8+type)*span+data)/scale;
}
export function unpack(value,t,role){
  if(!Number.isFinite(value)||value<64||value>=96)return;
  const n=(value-64)*scale,h=Math.floor(n/span);
  if(!Number.isSafeInteger(n)||Math.floor(h/8)!==stamp(t)*21+role)return;
  return {type:h%8,data:n%span};
}
