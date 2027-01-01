import { architectureFor } from './metro-architecture.js';

// Finish and structure of the fare hall of a subway station: ceiling, lamps,
// columns, skirting and what hangs from the ceiling. The palette follows the
// platform of the same station (platform-finishes.js), because few halls have
// a photograph of their own. Layout and sizes are estimates.
const steel=0x8394a0, iron=0x40494c, dark=0x262b2e, white=0xf7fbff;
export const LAMP=2.4, SOFFIT=3.62;

const walls={
  A:[0xe6e4dc,2],B:[0xdccbb0,2],C:[0x9db2c2,2],E:[0xb4745c,10],F:[0xb9c48e,2],G:[0xc6d9c8,2],
  H:[0xe2cd98,2],I:[0xc3c9cc,32],J:[0xd8b8b1,32],K:[0xb4abc0,32],L:[0xa9685f,2],M:[0xdad1c3,2],
  P:[0xc9cbc8,32],Q:[0xe7eae9,32],R:[0x9cc3c2,32],S:[0xc9c4b5,12],T:[0xb48a66,32]
};
// Without a photograph of a wall the lines keep the cladding of their age.
const usual={1:'A',2:'A',3:'B',4:'A',5:'B',6:'A',7:'G',8:'P',9:'Q'};
const tiles=[0xb9b7b0,0xb3aea3,0xaeb2b3];

// Letters of the platform codes: how the ceiling is built.
const open='2348', slats='7';

export function hallStyle(station,line) {
  const p=architectureFor(station,line,false), seen=p.observed[0];
  let sum=0;
  for(const c of station.name) sum=sum*31+c.charCodeAt(0)>>>0;
  const code=walls[seen]?seen:usual[line.id] || (walls[p.wall]?p.wall:'Q');
  const [wall,kind]=walls[code];
  const roof=open.includes(p.roof)?'open':slats.includes(p.roof)?'slats':'panel';
  const column='abcghjknruvst'.includes(p.column)?'round':'square';
  const tint={1:0xf0e9da,9:0xd5dad9}[p.roof] ?? 0xeef0ed;
  // Size of the wall tiles or panels in the passages, and how far they are shifted down.
  const tile={10:[.216,.096,0],12:[1,.82,0],32:[1.2,.9,.12]}[kind] || [.455,.228,0];
  return {wall,kind,roof,tile,column,colour:p.column==='c'?[steel,3]:[p.column==='s'||p.column==='b'?0xd3dbd6:p.column==='f'||p.column==='y'?0x5a5f62:wall,
    column==='round'?(p.column==='b'?15:16):kind===2?33:kind],tint,floor:tiles[sum%tiles.length]};
}

// Rows of lamps along the hall. The shader uses the same numbers.
export function lampRows(hall,back) {
  const span=back-hall, n=Math.max(1,Math.round(span/6.2));
  return {mid:hall+span/2,pitch:span/(2*n),n};
}

export function dressHall({soft,shell,lights,style,stripe,H,hall,back,half,columns,rods}) {
  const {mid,pitch,n}=lampRows(hall,back), span=back-hall, {roof,tint,floor}=style;
  const isOpen=roof==='open', top=H+SOFFIT, count=Math.floor((half-.5)/LAMP);
  // Slab, with the soffit drawn by the finish. Exposed services hang below a dark one.
  shell.push([half*2,.2,span,0,top+.1,mid,isOpen?0x2b3033:tint,0,0,0,isOpen?6:roof==='slats'?31:30]);
  const lampY=isOpen?top-.42:top-.012;
  for(let r=-n;r<n;r++) {
    const z=mid+(r+.5)*pitch;
    if(isOpen) shell.push([count*LAMP*2+1.6,.05,.09,0,lampY+.045,z,0x596066]);
    for(let i=-count;i<=count;i++) {
      const x=i*LAMP;
      if(isOpen) {
        lights.push([2.1,.035,.075,x,lampY,z,white]);
        if(i%2===0) shell.push([.012,.37,.012,x,lampY+.25,z,steel]);
      } else {
        lights.push([1.16,.012,.24,x,lampY,z,white]);
        // One plate behind the lamp shows as its frame.
        shell.push([1.22,.012,.30,x,top-.006,z,0xc9cdcc]);
      }
    }
  }
  // Fresh air, sprinklers, loudspeakers and cameras.
  const fixtures=Math.max(1,Math.floor(half/7));
  for(let i=-fixtures;i<=fixtures;i++) for(const s of [-1,1]) {
    const x=i*7+s*.9, z=mid+s*(n%2?0:pitch*.5)+s*pitch*.5;
    soft.object(x,z,11);
    if(isOpen) {
      if(i%2===0) soft.turn([[.17,-.3],[.12,-.16],[.12,0]],x,top-.62+.3,z,0x9aa2a4,{k:3,n:12});
    } else {
      // Square diffuser: four sloping rings round a dark throat.
      for(const [k,w] of [[0,.29],[1,.2],[2,.11]]) soft.turn([[w*1.41,-.012-k*.004],[w*1.41-.05,.012]],x,top-.012,z,0xdfe2e0,{n:4,from:Math.PI/4,far:k===0});
      soft.box(.5,.006,.5,x,top-.002,z,0x3a4144,{sharp:true});
    }
    soft.turn([[0,-.075],[.014,-.074],[.034,-.05],[.01,-.045],[.012,0]],x+1.55,top,z,0xc7a64e,{k:3,n:8,far:false});
    if((i+(s>0))%2===0) {
      soft.turn([[0,-.07],[.05,-.062],[.075,-.025],[.082,0]],x-1.3,top,z,0x15191b,{k:3,n:12,far:false});
      soft.turn([[.085,-.014],[.105,-.01],[.105,0]],x-1.3,top,z,0xe4e6e3,{n:12});
    } else {
      soft.turn([[0,-.012],[.105,-.012],[.12,0]],x-1.3,top,z,0xd4d7d4,{n:14});
      soft.turn([[0,-.015],[.085,-.0145]],x-1.3,top,z,0x767d7e,{n:14,far:false});
    }
  }
  if(isOpen) {
    // Round duct, cable tray and pipes along the hall under the slab.
    const run=half-.2;
    soft.object(0,mid,Infinity);
    soft.tube([[-run,top-.3,mid+.05],[run,top-.3,mid+.05]],.24,0x8f979a,{k:3,n:14});
    for(let x=-Math.floor(run/3)*3;x<run;x+=3) soft.turn([[.25,-.02],[.262,0],[.25,.02]],x,top-.3,mid+.05,0xa9b0b2,{k:3,n:14,rz:Math.PI/2});
    for(const [z,r,c] of [[-1.18,.045,0xb0332b],[-1.34,.03,0x9aa1a3],[1.2,.055,0x8d9597]])
      soft.tube([[-run,top-.17,mid+z],[run,top-.17,mid+z]],r,c,{k:3,n:7});
    shell.push([run*2,.018,.34,0,top-.25,mid-pitch-.55,0x5a6164]);
    for(const s of [-1,1]) shell.push([run*2,.075,.014,0,top-.215,mid-pitch-.55+s*.17,0x757d80]);
    for(let x=-Math.floor(run/2.4)*2.4;x<run;x+=2.4) shell.push([.024,.25,.45,x,top-.125,mid-pitch-.55,0x5a6164]);
  }
  for(const [x,y,z] of rods) shell.push([.022,top-y,.022,x,(top+y)/2,z,steel]);
  // Columns, clad like the platform's, each on a steel shoe.
  const [colour,kind]=style.colour;
  for(const [x,z] of columns) {
    soft.object(x,z,11);
    if(style.column==='round') {
      soft.turn([[.355,.0],[.355,SOFFIT]],x,H,z,colour,{k:kind,n:24});
      soft.turn([[.374,0],[.374,.17],[.366,.18],[.357,.18]],x,H,z,steel,{k:3,n:24,far:false});
      soft.turn([[.374,0],[.374,.18]],x,H,z,steel,{k:3,n:10,only:'far'});
      soft.turn([[.36,2.28],[.36,2.38]],x,H,z,stripe,{n:24});
      soft.turn([[.358,SOFFIT-.09],[.4,SOFFIT-.085],[.4,SOFFIT]],x,H,z,isOpen?iron:0xd4d8d6,{n:24,far:false});
      soft.shade(.66,.66,x,H+.005,z,floor,{k:34,spread:.62,dark:.69,fill:false});
    } else {
      soft.box(.64,SOFFIT,.66,x,H+SOFFIT/2,z,colour,{k:kind,r:.035});
      soft.box(.672,.17,.692,x,H+.085,z,steel,{k:3,r:.03});
      ring(soft,.64,.66,x,H+2.33,z,stripe,.035);
      soft.box(.7,.09,.72,x,H+SOFFIT-.045,z,isOpen?iron:0xd4d8d6,{r:.02,far:false});
      soft.shade(.67,.69,x,H+.005,z,floor,{k:34,spread:.6,dark:.69,fill:false});
    }
  }
}

// The painted line round a square pillar with bevelled edges of size q.
export function ring(soft,w,d,x,y,z,hex,q,h=.1) {
  const out=.002, long=q*Math.SQRT2+.002;
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2, side=i%2, face=(side?d:w)-2*q+.001, reach=(side?w:d)/2+out;
    soft.plane(face,h,x+Math.sin(a)*reach,y,z+Math.cos(a)*reach,hex,{ry:a});
    const sx=i===0||i===3?1:-1, sz=i<2?1:-1, t=out*Math.SQRT1_2-q/2;
    soft.plane(long,h,x+sx*(w/2+t),y,z+sz*(d/2+t),hex,{ry:Math.atan2(sx,sz)});
  }
}

// The dark line where a wall meets the floor, for a run of wall in the frame of
// that wall. Same colour and finish as the floor, so its edge cannot be seen.
export function footShade(soft,x,y,z,w,yaw,floor,depth=.62) {
  soft.object(x,z,Infinity);
  soft.plane(w,depth,x+Math.sin(yaw)*depth/2,y,z+Math.cos(yaw)*depth/2,floor,{k:34,rx:-Math.PI/2,ry:yaw,light:[1,1,.77,.77]});
}

// Draws every rounded box and turned shape with plain edges once it is far
// away. A bevel of a centimetre is thinner than a pixel there.
export function thrifty(soft) {
  const {box,turn,tube}=soft;
  const both=(draw,n,rough)=>(...a)=>{
    const o=a[n] || {};
    if(o.far===false || o.only || o.sharp) return draw(...a);
    a[n]={...o,far:false}; draw(...a);
    a[n]={...o,only:'far',...rough(o)}; draw(...a);
  };
  // Below eight sides the count is part of the shape, such as a square funnel.
  const fewer=o=>({n:(o.n||12)<8?o.n:Math.max(5,Math.round((o.n||12)*.4))});
  return Object.assign(soft,{
    box:both(box,7,()=>({sharp:true})),
    turn:both(turn,5,fewer),
    tube:both(tube,3,()=>({n:3}))
  });
}
