import { hitter, fielder, teams, slot } from './teams.js';
import { staff, packStaff, unpackStaff, number, badge } from './lineup.js';
import { encode, decode } from './wire.js';

const hit=new Set(['single','double','triple','homer']);
const sac=new Set(['sacFly','sacBunt']);
export function scorebook(partial=false){
  return {
    lines:[[],[]],partial,history:[],pitches:0,
    roster:staff(), changes:[], players:Array.from({length:21},line),
  };
}

const line=()=>({ab:0,h:0,hr:0,rbi:0,k:0,bb:0,sb:0,p:0,hbp:0,e:0});
export function change(book,s,role){
  const team=Math.floor((role-1)/10),pos=(role-1)%10,row=book.roster[team];
  if(pos?row.bench.length>=3:row.arms>=3)return false;
  const outgoing=badge(number(book.roster,role));
  const reason=!pos?'relief':s.on.includes(role)?'pinchRun':hitter(s)===role?'pinchHit':'replace';
  if(pos)row.bench.push(pos);else row.arms++;
  book.changes.unshift({role,half:s.half,outgoing,incoming:badge(number(book.roster,role)),reason,stats:book.players[role]});
  book.players[role]=line();
  return true;
}
export function totals(book,role){
  const sum={...book.players[role]};
  for(const c of book.changes)if(c.role===role)for(const k in sum)sum[k]+=c.stats[k];
  return sum;
}
// Post one pitch exactly once, after the play finishes. A joining peer
// knows the score but must not manufacture a box score for missed pitches.
export function record(book,s,p){
  const team=s.half%2,order=s.next[team],h=hitter(s);
  const bat=book.players[h],arm=book.players[fielder(s,0)];
  const k=p.kind;
  if(!p.pick){book.pitches++;arm.p++;}
  if(p.error!=null)book.players[fielder(s,p.error)].e++;
  const line=book.lines[team],inning=s.half>>1;
  line[inning]=(line[inning]||0)+p.runs;
  if(p.steal==='stolen')book.players[s.on[1]||s.on[0]].sb++;
  if(p.complete){
    if(k==='walk'){bat.bb++;arm.bb++;}
    else if(k==='hbp'){bat.hbp++;arm.hbp++;}
    else if(!sac.has(k))bat.ab++;
    if(hit.has(k)){bat.h++;arm.h++;}
    if(k==='homer'){bat.hr++;arm.hr++;}
    if(k==='strikeout'){bat.k++;arm.k++;}
    if(k!=='doublePlay'&&p.error==null)bat.rbi+=p.runs;
  }
  book.history.unshift({half:s.half,order,kind:k,runs:p.runs,review:p.review||null,error:p.error??null,steal:p.steal||null,
    type:p.pitch.type,speed:p.pitch.speed,x:p.pitch.x,y:p.pitch.y,exit:p.exit||null});
  if(book.history.length>36)book.history.pop();
}

const key=park=>'kw.baseball.2.'+park.id;
export function saveGame(match,storage){
  if(match.online||match.book.partial)return;
  try{
    const {s,book,role}=match;
    const state=encode(s,0,role,true,0,0);
    if(!state)return;
    (storage||globalThis.localStorage)?.setItem(key(match.park),JSON.stringify({state,book}));
  }catch{/* Browser storage can be disabled. */}
}
export function resumeGame(match,now,storage){
  if(match.online)return false;
  try{
    const raw=(storage||globalThis.localStorage)?.getItem(key(match.park));
    if(!raw||raw.length>50000)return false;
    const {state,book:b}=JSON.parse(raw),m=decode(state,0,match.park.id);
    const valid=x=>Number.isSafeInteger(x)&&x>=0&&x<100000;
    if(b&&!b.roster){
      b.roster=staff();b.changes=[];
      for(const row of b.players){row.e=0;row.hbp=0;}
    }
    const roster=unpackStaff(packStaff(b.roster));
    if(!roster||!Array.isArray(b.changes)||b.changes.length>12||
      b.changes.some(c=>!valid(c.role)||!c.role||c.role>20||!valid(c.half)||!Object.keys(scorebookKeys).every(k=>valid(c.stats[k])))||
      !m||!teams[m.state.clubs[0]]||!valid(b.pitches)||b.partial||
      !Array.isArray(b.history)||b.history.length>36||
      b.history.some(e=>!valid(e.half)||!valid(e.order)||!valid(e.type)||typeof e.kind!=='string')||
      !Array.isArray(b.players)||b.players.length!==21||
      b.players.some(row=>!Object.keys(scorebookKeys).every(k=>valid(row[k])))||
      !Array.isArray(b.lines)||b.lines.length!==2||
      b.lines.some((line,i)=>!Array.isArray(line)||!line.every(valid)||line.reduce((a,n)=>a+n,0)!==m.state.score[i]))return false;
    match.s=m.state;
    b.roster=roster;match.book=b;
    match.last=b.history[0]?.kind||'';
    match.begin(now+5800);
    match.choose(m.role);
    return true;
  }catch{return false;}
}
const scorebookKeys=scorebook().players[0];

// A team without a human manager goes to its bullpen between innings.
// These workloads and late pinch-running decisions are game estimates.
export function manage(book,s,changed,owners){
  if(s.over)return;
  const offense=s.half%2,defense=1-offense,arm=slot(defense,0);
  const vacant=team=>![...owners.keys()].some(role=>Math.floor((role-1)/10)===team);
  if(changed&&vacant(defense)){
    const n=book.roster[defense].arms;
    if(n<3&&(book.players[arm].p>=(n?26:88)||s.half>=12+2*n))change(book,s,arm);
  }
  if(!changed&&s.half>=12&&s.outs<2&&s.score[offense]<=s.score[defense]&&
     s.score[defense]-s.score[offense]<3&&s.on[1]&&!number(book.roster,s.on[1])&&vacant(offense)){
    change(book,s,s.on[1]);
  }
}
