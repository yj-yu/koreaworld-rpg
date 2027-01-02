// Each exposure has three articulated paper cutouts on a 12 by 8 stage.
// Coordinates are in cells and rotations in eighth-turns clockwise.
export const frames=12;
export const sprites=3;
export const cols=12;
export const rows=8;
const wrap=(n,m)=>((n%m)+m)%m;
export const angle=n=>wrap(n,8);
const valid=(n,m)=>Number.isInteger(n)&&n>=0&&n<m;
export const validPose=p=>p && valid(p.x,cols)&&valid(p.y,rows)&&valid(p.a,8);
const pose=(x,y,a=0)=>({x,y,a:angle(a)});

export function reel(kind=0) {
  return Array.from({length:frames},(_,i)=>{
    const phase=2*Math.PI*i/frames;
    const orbit=(r,t)=>pose(Math.round(5+r*Math.cos(t)),Math.round(4+r*Math.sin(t)),Math.round(4*t/Math.PI)+2);
    if(kind===1) return [orbit(3,phase),orbit(2,-phase),orbit(1,phase+Math.PI)];
    if(kind===2) {
      const progress=i<6?i:12-i;
      return [
        pose(progress+2,5,progress),
        pose(10-progress,2,-progress),
        pose(5,3+Math.round(Math.cos(phase)),0)
      ];
    }
    return [
      pose(i,6-Math.round(4*Math.abs(Math.sin(phase))),i),
      pose(11-i,1+Math.round(Math.sin(phase)),i+3),
      pose(6,4,Math.round(2*Math.cos(phase)))
    ];
  });
}

export function validFilm(film) {
  return Array.isArray(film)&&film.length===frames&&Array.from(film).every(
    frame=>Array.isArray(frame)&&frame.length===sprites&&Array.from(frame).every(validPose));
}
function replace(film,index,player,p) {
  if(!validPose(p)) return film;
  const previous=film[index][player];
  if(p.x===previous.x&&p.y===previous.y&&p.a===previous.a) return film;
  const result=film.slice();
  result[index]=film[index].slice();
  result[index][player]=pose(p.x,p.y,p.a);
  return result;
}

function interpolate(a,b,fraction) {
  const mix=(from,to)=>Math.round(from+(to-from)*fraction);
  const twist=angle(b.a-a.a+4)-4;
  return pose(mix(a.x,b.x),mix(a.y,b.y),a.a+Math.round(twist*fraction));
}

export function edit(film,index,player,op) {
  if(!valid(index,frames)||!valid(player,sprites)) return film;
  const p=film[index][player];
  if(op.kind==='place') return replace(film,index,player,{...p,x:op.x,y:op.y});
  if(op.kind==='rotate') return replace(film,index,player,{...p,a:angle(p.a+1)});
  if(op.kind==='repeat') return replace(film,(index+1)%frames,player,p);
  if(op.kind==='mirror') {
    let result=film;
    for(let i=0;i<frames;i++) {
      const current=film[i][player];
      result=replace(result,i,player,{x:cols-1-current.x,y:current.y,a:angle(-current.a)});
    }
    return result;
  }
  if(op.kind==='fill'&&valid(op.end,frames)) {
    const span=wrap(op.end-index,frames);
    const end=film[op.end][player];
    let result=film;
    for(let n=1;n<span;n++) {
      result=replace(result,(index+n)%frames,player,interpolate(p,end,n/span));
    }
    return result;
  }
  if(op.kind==='reverse') return [film[0],...film.slice(1).reverse()];
  return film;
}

// Reels are local, text-only snapshots. Do not import markup or run
// instructions embedded in a project. The checksum detects typing errors.
function check(row) {
  let total=0;
  for(const c of row) total=(total*13+c.charCodeAt(0))%997;
  return String(total).padStart(3,'0');
}
export function ticket(film) {
  if(!validFilm(film)) throw new RangeError('Invalid reel');
  const row=film.flat().map(({x,y,a})=>((y*cols+x)*8+a).toString(36).padStart(2,'0')).join('');
  return 'DR1-'+row+'-'+check(row);
}
export function unroll(input) {
  if(typeof input!=='string'||input.length>96) return null;
  const match=/^DR1-([a-z0-9]{72})-(\d{3})$/.exec(input.trim());
  if(!match || check(match[1])!==match[2]) return null;
  const points=match[1].match(/../g).map(pair=>{
    const v=parseInt(pair,36);
    return pose(Math.floor(v/8)%cols,Math.floor(v/(8*cols)),v%8);
  });
  const result=Array.from({length:frames},(_,i)=>points.slice(i*sprites,(i+1)*sprites));
  return validFilm(result)?result:null;
}
