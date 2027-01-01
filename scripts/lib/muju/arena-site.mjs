// Muju, T1 Arena. Heights are relative to the streamed centre. Collision
// polygons use the model axes. Platform vertices use unrotated world offsets.
import {readFileSync,writeFileSync} from 'node:fs';

export const id='muju-taekwondowon';
export const plan={
  ry:-.6458, pivot:8, apron:4.2, toe:52.4, rise:.16, run:.42, steps:8,
  high:5.48, glass:43.6, posts:[78.5,85,95,101.5], postR:47.25, tilt:1.75,
  roof:9.65, low:.64, lowR:42, rim:50.5, fascia:23.6, rail:50.18,
};
const rad=Math.PI/180, round=v=>+v.toFixed(4)||0;
export const polar=(a,r)=>[r*Math.cos(a*rad),r*Math.sin(a*rad)];
const cos=Math.cos(plan.ry),sin=Math.sin(plan.ry);
const world=([u,v])=>[round(u*cos+v*sin),round(v*cos-u*sin)];
const curve=(a,b,r,n=Math.ceil((b-a)/5))=>Array.from({length:n+1},(_,i)=>{
  const angle=a+i*(b-a)/n;
  return polar(angle,typeof r==='function'?r(angle):r).map(round);
});
const band=(a,b,r0,r1,n)=>[...curve(a,b,r1,n),...curve(a,b,r0,n).reverse()];
const beyond=a=>a>=300&&a<=310?56.4:50.35;

export function arenaSurfaces(site){
  // The original twelve roof sectors and seven parking / service blocks
  // remain both on first conversion and on a second generation.
  // The roof starts at the fascia, otherwise the legacy solids project
  // through both levels and block the lower walk and all four doors.
  const roof=site.coll.filter(c=>c.h>26 && c.pts?.length===14)
    .map(c=>({...c,low:23.2}));
  const parking=site.coll.slice(-7);
  if (roof.length!==12 || parking[0].h!==16 || parking.at(-1)[3]!==93.4 ||
      site.ry!==plan.ry || site.yOff!==-plan.pivot) throw Error('T1 footprint changed');
  const coll=[],viewColl=[],plat=[];
  const wall=(pts,h,low)=>{
    h=round(h);
    if(low!=null)low=round(low);
    viewColl.push(coll.length);
    coll.push(low==null?{pts,h}:{pts,h,low});
  };
  function surface(pts,h){
    plat.push({pts:pts.map(world),slope:[round(h),0,0]});
  }
  // Follow the splayed glass in height bands. Keep the door recess free.
  for (const [r,h,low] of [[43.11,3.18],[43.94,5.39,3.18],[44.71,8.22,5.39],
    [45.75,10.64,8.22],[47.21,15.11,10.64],[50.69,24.4,15.11]]) {
    const envelope=t=>t>=75&&t<=105&&h>=5&&h<=10.64?Math.min(plan.glass+.21,r):r;
    wall(curve(0,360,envelope,72).slice(0,-1),h,low);
  }
  const {apron,low,high,glass,posts,postR,tilt,roof:soffit,steps,run,rise,toe}=plan;
  surface(band(60,120,42,66),apron);
  surface(band(75,105,42,toe+.002),high);
  for(let j=1;j<steps;j++)
    surface(band(75,105,toe+(j-1)*run-.002,toe+j*run+.002),high-j*rise);
  // Two solid cheeks and a curved soffit. The upper post sections project
  // further over the approach than the feet. Do not block their whole sweep.
  for (const a of [75,105])wall(band(a-.17,a+.17,43.1,55.4),high+.9);
  // The glass return and the 54 cm door head project past the recess.
  // Include these narrow faces, including booms travelling parallel to it.
  for(const a of [75,105])wall(band(a-.1,a+.1,43.36,45.61),soffit,high);
  wall(band(75,105,glass,glass+.6),high+2.75,high+2.49);
  wall(band(75,105,43,51.38),soffit+.59,soffit-.11);
  for(const a of posts){
    wall(band(a-.42,a+.42,postR-.26,postR+.95),high+1.7);
    wall(band(a-.42,a+.42,postR+.42,postR+tilt+.24),soffit,high+1.7);
  }
  // Lower promenade and observation bay. Keep both ends joined to grade.
  const deck=band(170,325,41.7,beyond);
  surface(deck,low);
  coll.push({pts:deck,h:low-.05});
  wall(band(175,320,t=>beyond(t)-.34,t=>beyond(t)-.04),low+1.12);
  wall(band(185,225,41.6,48.47),5.1,4.55);
  for(const a of [185,195,205,215,225])
    wall(band(a-.35,a+.35,46.95,47.6),4.65);
  for(const a of [230,240,250,260,270,280,290,300,310]){
    wall(band(a-.34,a+.34,45.3,45.9),low+1.4);
    wall(band(a-.34,a+.34,43.1,45.55),5.44,low+1.4);
  }
  return {coll:[...coll,...roof,...parking],plat,viewColl,walkSlope:true};
}

// The 10 m grid datum (70460, 172730) stays outside the work. Ground is
// about 0.32 or 0.37 m higher at the centre. Leave the pivot triangle alone.
// Each row is [east cells, south cells, rise dm] relative to the datum.
const grade=[
  [-5,-4,-16], [-4,-4,-15],
  [-6,-3,-13], [-5,-3,9], [-4,-3,9], [-3,-3,-9],
  [-6,-2,-10], [-5,-2,9], [-4,-2,9], [-3,-2,9],
  [-5,-1,9], [-4,-1,9], [-3,-1,9], [4,-1,-16], [5,-1,-20], [6,-1,-26],
  [-6,0,7], [-5,0,9], [-4,0,11], [-3,0,11], [4,0,9], [5,0,9], [6,0,-17],
  [-7,1,10], [-6,1,22], [-5,1,23], [-4,1,24], [-3,1,25], [4,1,9], [5,1,9], [6,1,-8],
  [-7,2,24], [-6,2,45], [-5,2,45], [-4,2,45], [-3,2,45], [-2,2,25],
  [-8,3,25], [-7,3,45], [-6,3,45], [-5,3,45], [-4,3,45], [-3,3,43], [-2,3,43], [0,3,26],
  [-8,4,38], [-7,4,45], [-6,4,45], [-5,4,45], [-4,4,43], [-3,4,43], [-2,4,43], [-1,4,45], [0,4,45], [1,4,26],
  [-6,5,45], [-5,5,45], [-4,5,45], [-3,5,43], [-2,5,43], [-1,5,45], [0,5,45], [1,5,29],
  [-6,6,45], [-5,6,45], [-4,6,45], [-3,6,45], [-2,6,45], [-1,6,45], [0,6,45], [1,6,33],
  [-6,7,57], [-5,7,57], [-4,7,45], [-3,7,45], [-2,7,45], [-1,7,45], [0,7,45],
  [-4,8,57], [-2,8,45], [-1,8,45], [0,8,45],
];
export const pad=[70,172,75*105+48,grade.map(([i,j,dy])=>[j*105+i,dy]),0];

function registerGrade(){
  const file='public/data/korea-atlas.json',raw=readFileSync(file,'utf8');
  const pads=JSON.parse(raw).cfg.pads,[tx,tz,q,cells]=pad;
  const used=new Set(cells.map(([off])=>off+q));
  let present=false;
  for(const row of pads)if(row[0]===tx && row[1]===tz){
    if(JSON.stringify(row)===JSON.stringify(pad))present=true;
    else if(row[2]===q || used.has(row[2]) ||
      [3,5,6,8].some(k=>row[k]?.some(([i])=>used.has(i+row[2])||q===i+row[2])))
      throw Error('Review adjacent Muju grades');
  }
  if(present)return;
  const key='"pads":[',i=raw.indexOf(key),at=i+key.length;
  if(i<0||raw.indexOf(key,at)>=0)throw Error('Review atlas format');
  writeFileSync(file,raw.slice(0,at)+JSON.stringify(pad)+(pads.length?',':'')+raw.slice(at));
}

export function registerArena(){
  const table='public/data/landmarks-meta.json',overrides='scripts/patches/honam-overrides.json';
  const raw=readFileSync(table,'utf8'),source=readFileSync(overrides,'utf8');
  const entries=JSON.parse(raw).meta.filter(s=>s.id===id);
  const row=JSON.parse(source)[id],site=entries[0];
  if(entries.length!==1 || !row?.meta)throw Error('Expected one Muju arena');
  const from=JSON.stringify(site),values=arenaSurfaces(site);
  const key='\n "' + id + '": ',at=source.indexOf(key)+key.length;
  const end=source.indexOf('\n }',at)+3;
  if(!raw.includes(from)||at<key.length||end<=at ||
      JSON.stringify(JSON.parse(source.slice(at,end)))!==JSON.stringify(row))
    throw Error('Review regional arena formatting');
  const after=JSON.stringify({...site,...values});
  Object.assign(row.meta,values);
  const formatted=JSON.stringify(row,null,1)
    .replace(/\[\s*([-\d.]+(?:,\s*(?:[-\d.]+|null))*)\s*\]/g,
      (_,s)=>'['+s.replace(/,\s*/g,', ')+']')
    .replaceAll('\n','\n ');
  registerGrade();
  if(from!==after)writeFileSync(table,raw.replace(from,after));
  if(source.slice(at,end)!==formatted)
    writeFileSync(overrides,source.slice(0,at)+formatted+source.slice(end));
}
