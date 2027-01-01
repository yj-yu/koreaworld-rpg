// Namdaemun-ro 7-gil. Run from the repository root with --write or --check.
// https://fashionbiz.co.kr/article/130406 describes the roughly 30 m link
// from Avenuel level 7 to the Young Plaza roof. Its construction photo shows
// the clear span. https://www.doohnews.kr/news/articleView.html?idxno=263
// shows the two rails, pale spandrels and folded soffit by the new screen.
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_at_night.jpg
// shows a dark flat roof and a softly lit passage facing the street.
// No photographic pixels. Width, height, panel counts, fittings and light
// are estimates. Fit both skew end faces to the game streetscape.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {heightAt} from './bake-props.mjs';
import {displayAtlas,retailMesh} from './lib/myeong-retail.mjs';
import {fixed,installRetail,parcelAt} from './lib/retail-install.mjs';

const id='namdaemun-skybridge', crown=3.65, roof=3.58, width=5.38;
const steel=0x75828d, bright=0xb4bdc2, graphite=0x374657;
const joint=0x1a2835, zinc=0x586676, frost=0x9dafb1;

export function bridgeSite(){
  const south=parcelAt(114,'404b9f558f035e27454d27736239f19d83e6828540f4940600e013a28e7de21b');
  const north=parcelAt(115,'4f413c8a052cbdb6868a9c4e00d546c2ca1d4de252072dd600dcaec50737e2c1');
  function seat([x,z],[u,v],start,end){
    const span=Math.hypot(u-x,v-z), dx=(u-x)/span, dz=(v-z)/span;
    return w=>{
      const d=(start+end)/2+(end-start)*w/width;
      return [x+d*dx,z+d*dz];
    };
  }
  // Continue the direction of the original #179 footprint all the way
  // to the facades. No pier and no change to either shop or road.
  const N=seat(north.p[24],north.p[23],20.04,25.42);
  const S=seat(south.p[4],south.p[5],20.57,26.27);
  const [nx,nz]=N(0),[sx,sz]=S(0);
  const x=(nx+sx)/2,z=(nz+sz)/2,dem=heightAt(x,z),length=Math.hypot(sx-nx,sz-nz);
  const base=south.dem+27.51-dem;
  assert.ok(length>29 && length<31 && dem+base+crown<south.dem+south.high);
  const pt=(w,h,s)=>{
    const [u,v]=N(w),[a,b]=S(w),k=s/length;
    return [u+(a-u)*k,base+h,v+(b-v)*k];
  };
  const yaw=Math.atan2(sx-nx,sz-nz);
  return {x,z,dem,origin:south.origin,fitHeight:south.fitHeight,pt,length,base,yaw};
}

function panes(){
  const {cell,uv,png}=displayAtlas(128,128);
  const {abs,exp,sin,cos,round,min,max}=Math;
  const c=(...v)=>v.map(k=>min(255,max(0,round(k))));
  // One faint reflected skyline across the clear central ribbon. The
  // actual corridor, rails and the building beyond show through it.
  for(const side of [0,1])cell('clear'+side,0,30*side,128,30,(u,v)=>{
    const sun=exp(-((u-.34-.4*side)**2)*21);
    const y=v+.11*cos(4*u+side)+.04*sin(30*u);
    const skyline=y>.51+.08*sin(13*u)+.052*Math.floor(3*cos(35*u));
    const t=(skyline ? .62 : 1)*(.75+.32*sun-.17*v);
    const shine=14*exp(-90*(v-.79)**2);
    const pitch=cos(24*Math.PI*u);
    const glow=(82-13*pitch)*exp(-12*(v-.16)**2);
    const lamp=exp(-360*(v-.116)**2)*(114-36*pitch);
    const floor=exp(-210*(v-.89)**2)*(64-21*pitch);
    const light=glow+lamp+floor;
    const rose=side?0:exp(-23*(1-u)**2)*(.45+.55*v);
    return [c(77*t+shine,120*t+shine,148*t+shine),
      c(light+30+31*rose,.84*light+35+13*rose,.58*light+38+8*rose)];
  });
  for(const band of [0,1])cell('frost'+band,0,60+18*band,80,18,(u,v)=>{
    const t=(band ? .8 : .94)+.043*sin(u*9+v)+.06*v;
    const edge=(band?v:1-v)**4;
    return [c(168*t,188*t,192*t),c(30+99*edge,38+78*edge,47+47*edge)];
  });
  // The underside is split into folded sheets. A modest, local reflection
  // from the Young Plaza screen is strongest against its southern wall.
  cell('underside',0,96,128,32,(u,v)=>{
    const spill=exp(-10*(1-u)**2)*(.58+.42*v);
    const shadow=.81+.17*sin(v*Math.PI);
    return [c(159*shadow,161*shadow,170*shadow),c(99*spill+24,54*spill+27,49*spill+35)];
  });
  // Warm reflection on the narrow edge of the upper rail. Bake the lamp
  // into the glazing to avoid transparent light cards behind the panes.
  cell('edge',80,60,48,36,(u,v)=>{
    const a=exp(-8*(u-.5)**2-5*(v-.5)**2);
    return [c(165+32*a,163+24*a,157+21*a),c(85+8*a,68+6*a,56+6*a)];
  });
  return {uv,png};
}

export async function makeBridge({pt,length:L,x,z}){
  // Use only one outward-facing translucent layer at each side. Its
  // reverse face is culled, so opposite panes never need alpha sorting.
  const {face,finish}=retailMesh(id,x,z,{roughness:.25,metallic:.20,opacity:.44});
  const {uv,png}=panes();
  // Positive across the street-facing half, from north to south along it.
  const panel=(a,b,u,v,d,m)=>face([pt(d,u,a),pt(d,v,a),pt(d,v,b),pt(d,u,b)],m);
  const end=(l,r,y,Y,s,m)=>face([pt(l,y,s),pt(l,Y,s),pt(r,Y,s),pt(r,y,s)],m);
  const flat=(l,r,a,b,y,m)=>face([pt(l,y,a),pt(l,y,b),pt(r,y,b),pt(r,y,a)],m);
  function box(l,r,a,b,y,Y,m=steel,top=m,under=graphite){
    panel(a,b,y,Y,r,m);
    panel(b,a,y,Y,l,m);
    end(l,r,y,Y,a,m);
    end(r,l,y,Y,b,m);
    flat(l,r,a,b,Y,top);
    flat(r,l,a,b,y,under);
  }
  const A=.79,B=L-.38,H=width/2;
  // Galvanised bearing collars tuck under the two existing end faces.
  // The southern sleeve ends before the first pane, clear of the screen.
  for(const [a,b] of [[-.06,A],[B,L+.06]]){
    box(-H,H,a,b,0,roof,graphite,zinc);
    const t=a<0?b-.081:a+.081;
    box(-H-.035,H+.035,t-.04,t+.04,.026,crown,steel,bright);
    const s=a<0?b+.016:a-.016,k=a<0?-1:1;
    end(-k*1.79,k*1.79,.56,2.88,s,0x30475a);
    for(const w of [-1.79,0,1.79])box(w-.048,w+.048,s-.036,s+.036,.55,2.9,bright);
    box(-1.9,1.9,s-.055,s+.055,2.8,2.91,steel);
  }
  // Inset uninterrupted opaque planes keep the day shadow and support
  // the illuminated fixtures without a second transparent skin.
  flat(-2.46,2.46,A,B,.54,0x8a9096);
  flat(2.46,-2.46,A,B,2.99,0xa0a2a3);
  flat(-H,H,A,B,roof,zinc);
  for(const w of [-1.72,-.86,0,.86,1.72]) box(w-.022,w+.022,A,B,roof-.008,roof+.027,steel);
  // Coarse roof seams and 3 rows of panels below. The folds turn up
  // towards the glass, as seen at street level looking west.
  const bays=24,at=j=>A+j*(B-A)/bays;
  flat(1.975,-1.975,A,B,.04,graphite);
  for(let i=0;i<bays;i++){
    const a=at(i),b=at(i+1),u=i/bays,v=(i+1)/bays;
    if(i)flat(-H,H,a-.012,a+.012,roof+.007,graphite);
    for(let j=0;j<3;j++){
      const l=-1.975+j*3.95/3,r=l+3.95/3;
      const [nw,ne,se,sw]=uv('underside',u,v,j/3,(j+1)/3);
      flat(r-.011,l+.011,a+.013,b-.013,.006,[ne,se,sw,nw]);
    }
  }
  for(const k of [-1,1]){
    const side=(d,y,Y,m)=>panel(k>0?A:B,k>0?B:A,y,Y,k*d,m);
    const lip=(d,D,y,Y,m,top=bright)=>box(...(k>0?[d,D]:[-D,-d]),A,B,y,Y,m,top);
    const fold=(a,b,y,Y,m,lo=A,hi=B)=>{
      const s=k>0?lo:hi,t=k>0?hi:lo;
      face([pt(k*a,y,s),pt(k*b,Y,s),pt(k*b,Y,t),pt(k*a,y,t)],m);
    };
    fold(1.975,2.61,.04,.255,steel);
    fold(1.961,2.61,.006,.234,uv('underside',k>0?0:1,k>0?1:0,.16,.83));
    lip(2.55,2.65,.225,.324,joint);
    lip(2.50,H,.94,1.056,graphite);
    lip(2.50,H,2.69,2.818,graphite);
    side(H+.013,2.697,2.726,uv('edge'));
    lip(2.46,H,3.51,crown,graphite,steel);
    // Frosted transoms on solid backing, dark joints and the two narrow
    // projecting bands around the transparent centre.
    for(const [j,y,Y] of [[0,.306,.957],[1,2.799,3.527]]){
      lip(2.44,2.56,y,Y,frost,steel);
      side(2.592,y,Y,uv('frost'+j));
      side(2.604,y+.126,y+.143,steel);
    }
    side(2.552,1.048,2.704,uv('clear'+(k>0?0:1)));
    lip(2.20,2.25,1.431,1.49,steel);
    lip(2.29,2.375,2.862,2.997,zinc);
    panel(k>0?B:A,k>0?A:B,2.876,2.94,2.272*k,0xffedcf);
    for(let j=1;j<bays;j++){
      const t=at(j);
      fold(1.975,2.606,.004,.227,graphite,t-.012,t+.012);
      const mullion=(d,r,y,Y,hue)=>box(k*d-.022,k*d+.022,t-r,t+r,y,Y,hue);
      mullion(2.602,.019,.297,.959,graphite);
      mullion(2.602,.019,2.8,3.515,graphite);
      mullion(2.563,.026,1.049,2.697,joint);
      if(j%2)continue;
      // Interior columns and handrail returns show parallax through the
      // centre ribbon. No diagonal braces or posts down to the road.
      box(k*2.384-.074,k*2.384+.074,t-.082,t+.082,.54,2.99,zinc);
      box(k*2.227-.023,k*2.227+.023,t-.049,t+.049,.54,1.432,steel);
      box(k*2.307-.118,k*2.307+.118,t-.038,t+.038,1.356,1.39,bright);
    }
  }
  for(let j=1;j<bays;j+=2){
    const t=at(j);
    box(-1.89,1.89,t-.13,t+.13,2.908,3.005,bright);
    flat(1.74,-1.74,t-.083,t+.083,2.894,0xffebc0);
    flat(-1.4,1.4,t-.107,t+.107,.554,0xa1a6a6);
  }
  const asset=await finish(await png());
  assert.ok(asset.tris<3850 && asset.bytes<89000);
  return asset;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const site=bridgeSite(),{x,z,length,pt,yaw,base}=site;
  const top=fixed(base+crown);
  const pts=[[-2.67,0],[2.67,0],[2.67,length],[-2.67,length]].map(([w,s])=>{
    const [u,,v]=pt(w,0,s);
    return [fixed(u-x),fixed(v-z)];
  });
  // A fixed-width box misses the western Young Plaza corner. Project
  // the four skew corners into the far batch's rotated coordinate frame.
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  const envelope=(a,b)=>fixed(2*Math.max(...pts.map(([u,v])=>Math.abs(a*u+b*v)))+.12);
  const w=envelope(cs,-sn),d=envelope(sn,cs);
  const far=[[0,.97,0x869599],[.97,1.78,0x4b626f],[2.75,.9,0x97a7ac]].map(
    ([y,h,c],i)=>['b',0,fixed(base+y),0,i===1?fixed(w-.18):w,h,d,fixed(yaw),c,0,0,i!==1]);
  // Roof landings use the height-aware platform query. A conventional
  // landmark footprint here would push walkers and vehicles into a wall.
  installRetail(site,{id,name:'에비뉴엘 영플라자 연결다리',h:top,r:17,near:465,pre:105,ev:265,
    emissiveNight:1.36,coll:[],plat:[{pts,h:fixed(base+roof)}]},
    await makeBridge(site),far,'Avenuel to Young Plaza Skybridge');
}
