import { hitter, fielder, teams } from './teams.js';
import { encode, decode } from './wire.js';

const hit=new Set(['single','double','triple','homer']);
const sac=new Set(['sacFly','sacBunt']);
export function scorebook(partial=false){
  return {
    lines:[[],[]],partial,history:[],pitches:0,
    players:Array.from({length:21},()=>({ab:0,h:0,hr:0,rbi:0,k:0,bb:0,sb:0,p:0})),
  };
}

// Post one pitch exactly once, after the play finishes. A joining peer
// knows the score but must not manufacture a box score for missed pitches.
export function record(book,s,p){
  const team=s.half%2,order=s.next[team],h=hitter(s);
  const bat=book.players[h],arm=book.players[fielder(s,0)];
  const k=p.kind;
  book.pitches++;arm.p++;
  const line=book.lines[team],inning=s.half>>1;
  line[inning]=(line[inning]||0)+p.runs;
  if(p.steal==='stolen')book.players[s.on[1]||s.on[0]].sb++;
  if(p.complete){
    if(k==='walk'){bat.bb++;arm.bb++;}
    else if(!sac.has(k))bat.ab++;
    if(hit.has(k)){bat.h++;arm.h++;}
    if(k==='homer'){bat.hr++;arm.hr++;}
    if(k==='strikeout'){bat.k++;arm.k++;}
    if(k!=='doublePlay')bat.rbi+=p.runs;
  }
  book.history.unshift({half:s.half,order,kind:k,runs:p.runs,steal:p.steal||null,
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
    if(!m||!teams[m.state.clubs[0]]||!valid(b.pitches)||b.partial||
      !Array.isArray(b.history)||b.history.length>36||
      b.history.some(e=>!valid(e.half)||!valid(e.order)||!valid(e.type)||typeof e.kind!=='string')||
      !Array.isArray(b.players)||b.players.length!==21||
      b.players.some(row=>!Object.keys(scorebookKeys).every(k=>valid(row[k])))||
      !Array.isArray(b.lines)||b.lines.length!==2||
      b.lines.some((line,i)=>!Array.isArray(line)||!line.every(valid)||line.reduce((a,n)=>a+n,0)!==m.state.score[i]))return false;
    match.s=m.state;
    match.book=b;
    match.last=b.history[0]?.kind||'';
    match.begin(now+5800);
    match.choose(m.role);
    return true;
  }catch{return false;}
}
const scorebookKeys=scorebook().players[0];
