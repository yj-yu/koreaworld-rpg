// LINA Tower, Cheongjin-dong. The east glass continues around the
// chamfer, with paired silver blades over the broader office bays.
// See contributions/assets/lina-tower.json for the architectural sources.
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {roofStairs} from './roof-stairs.mjs';
import {splitPalette} from './split-palette.mjs';

const {sin,cos,floor}=Math;
const lobby=8.8,pitch=4.3,levels=21,deck=lobby+levels*pitch;
const steel=0x617581,silver=0xa3b4bc,pearl=0xd4d9d6,ink=0x1d343e;
const blue=0x407179,stone=0xaca99f,dark=0x495c62,bronze=0x967557;
const plank=0x947253,wood=0xbb946d,trim=0xefdfc0;
const fix=v=>+v.toFixed(3);

// One band per office floor, with a continuous reflected skyline behind
// the different blinds. Circuit groups light several adjacent desks.
function glass(cell){
  function noise(i,j){
    let n=Math.imul(i+67,546268697)^Math.imul(j+29,58923127);
    n=Math.imul(n^(n>>>15),13811851);
    return ((n^(n>>>13))>>>0)/4294967296;
  }
  const tone=(a,k)=>a.map(v=>Math.max(0,Math.min(255,Math.round(v*k))));
  const glow=(u,w)=>Math.exp(-((u/w)**2));
  cell('blue',0,0,424,382,(u,v,i,j)=>{
    const col=floor(i/14),row=floor(j/18),x=i%14,y=j%18;
    const panel=noise(col,row),bank=noise(floor((col+row%3)/4),row+81);
    const horizon=.48+.12*sin(floor(11*u)*2)+.018*(noise(col,11)-.5);
    const sky=.77+.38*glow(u-.52,.16)+.19*glow(u-.07,.12)-.32*v;
    let day=tone([70,160,177],sky*(.81+.18*panel));
    if(v>horizon)day=tone(day,.53+.26*noise(col,23)+.08*(y%5===1));
    const lit=bank>.49&&panel>.08;
    let night=lit?tone(bank>.76?[246,191,121]:[168,210,216],.74+.23*panel):[5,15,20];
    const down=y<3+floor(8*noise(col+1,row+11)**4);
    if(down){
      day=tone(day,.74);
      night=tone(night,.35);
    }else if(lit&&y===4&&x>1&&x<12)night=tone(night,1.32);
    if(y>10&&x>14*panel)night=tone(night,.46);
    if(y<2||y>15)return [tone([36,80,97],sky),[4,12,18]];
    if(x===0||x===13)return [tone(day,.54),[3,11,16]];
    if(y===6)return [tone(day,.65),tone(night,.24)];
    return [day,night];
  });
  // A lamp recessed in the inner return of selected fins.
  cell('line',0,382,42,30,(u,v)=>{
    const light=.52+.48*glow(u-.49,.29);
    return [tone([165,184,190],light),tone([166,219,234],light)];
  });
  cell('violet',42,382,34,30,(u,v)=>{
    const light=.61+.39*glow(u-.47,.32);
    return [tone([140,163,183],light),tone([183,116,249],light)];
  });
  cell('cap',76,382,340,30,(u,v,i,j)=>{
    if(i%14===0||j===6||j===18)return [[89,108,116],[6,14,18]];
    const sheen=.71+.23*glow(u-.36,.23)+.04*noise(floor(i/14),9);
    return [tone([59,90,108],sheen),tone([12,29,37],sheen)];
  });
}

// Full-height paired blades stand in front of a narrow central reveal.
// The shorter vertical strips switch sides at each group of floors.
function elevation(k,w,n,offset,index){
  const {length:L,surface:panel,extrusion:rib}=w,dx=L/n;
  panel(0,L,lobby,deck,0,k.uv('blue',offset/30,(offset+n)/30));
  for(let j=1;j<levels;j++){
    const y=lobby+j*pitch;
    panel(.005,L-.005,y-.073,y+.051,.063,steel);
    k.detail(()=>panel(.006,L-.006,y+.052,y+.092,.068,silver));
  }
  for(let i=0;i<=n;i++){
    const t=i*dx,edge=i===0||i===n,main=i%4===0&&index!==2;
    if(edge){
      const a=i?t-.112:0;
      rib(a,a+.112,lobby,deck,-.037,.172,steel,silver);
    }else if(main){
      for(const s of [-1,1]){
        const a=t+s*.263;
        rib(a-.174,a+.174,lobby-.18,deck,-.018,.427,dark,pearl);
        panel(a-.174,a+.174,lobby-.176,deck,.446,silver);
        panel(a-.173,a-.113,lobby-.153,deck-.051,.464,pearl);
        k.detail(()=>panel(a+.1,a+.157,lobby+.16,deck-.103,.465,steel));
      }
      panel(t-.076,t+.076,lobby,deck,.208,ink);
      const light=i%8===4?'line':'violet';
      panel(t-.064,t+.064,lobby+.32,deck-.19,.242,k.uv(light));
    }else{
      rib(t-.046,t+.046,lobby,deck,-.012,.126,ink,steel);
      panel(t-.034,t+.034,lobby+.136,deck-.027,.142,steel);
    }
  }
  // The bevelled corner has unbroken blue glass, unlike the main fronts.
  if(index!==2){
    for(let i=0;i<n;i+=4){
      const a=i*dx,b=Math.min(n,i+4)*dx;
      for(let j=0;j<7;j++){
        const t=a+dx*((i/4+j+index)%2?1:3),y=lobby+3*pitch*j;
        const depth=(j+i/4)%3===0?.328:.239;
        rib(t-.124,t+.124,y+.15,y+3*pitch-.13,.069,depth,steel,silver);
        panel(t-.121,t+.121,y+.197,y+3*pitch-.18,depth+.018,j%3?0x8b9fa9:silver);
        for(const [u,v] of [[a+.48,t-.146],[t+.146,b-.48]]){
          const Y=y+pitch*((j+index)%2+1);
          panel(u,v,Y-.076,Y+.11,.187,silver);
          k.detail(()=>panel(u,v,Y+.108,Y+.154,.202,pearl));
        }
      }
    }
  }
  for(const h of [lobby+.175,deck-.246]){
    rib(.01,L-.01,h-.116,h+.137,-.04,.488,steel,silver);
    panel(.012,L-.012,h-.071,h+.07,.505,pearl);
  }
  k.edge(w,.086,L-.086,deck,1.08);
}

function tower(k){
  // The measured regular floor is about 1,243 square metres.
  const plan=[[-20.55,-15.1],[20.35,-15.1],[20.35,10.94],
    [15.67,15.62],[-20.55,15.62]];
  const walls=k.tier(plan,lobby-.042,deck,0x979b98);
  for(const [i,w] of walls.entries())elevation(k,w,[28,20,4,24,20][i],[1,9,13,5,0][i],i);
  k.proxy([-22.43,22.81,-15.73,16.17],.02,lobby,0x50747c);
  k.proxy([-20.55,20.35,-15.1,10.94],lobby,deck,0x547d87);
  k.proxy([-20.55,15.67,10.94,15.62],lobby,deck,0x52727e);
  k.proxy([15.67,18.4,10.94,13.14],lobby,deck,0x416573);
}

function garden(k,h){
  // The lift lands on the service pavilion. Keep a flat centre and
  // an unobstructed transition onto the single descending flight.
  const house=[-19.4,-8.2,-8.83,8.83];
  const surround=k.box(house,deck,h,dark,stone);
  k.proxy(house,deck,h,0x415d67);
  for(const [i,w] of surround.entries()){
    const {length:L,surface:panel,extrusion:rib}=w;
    const band=(a,b)=>{
      panel(a,b,deck+.14,h-.32,.034,k.uv('cap'));
      rib(a,b,h-.3,h-.08,-.021,.18,steel,silver);
      panel(a,b,h-.202,h-.146,.198,k.uv('line'));
      for(let t=a+.79;t<b-.19;t+=1.29)rib(t-.044,t+.044,deck+.19,h-.31,.014,.086,steel);
    };
    if(i===1){
      band(.037,L/2-1.56);
      band(L/2+1.56,L-.037);
    }else band(.037,L-.037);
  }
  // Guard the lift platform, leaving only the stair throat open.
  for(const [i,w] of surround.entries()){
    if(i===1){
      k.edge(w,.14,w.length/2-1.56,h,.82);
      k.edge(w,w.length/2+1.56,w.length-.14,h,.82);
    }else k.edge(w,.14,w.length-.14,h,.82);
  }
  roofStairs(k,[-8.2,0],[1,0],deck,h);
  for(let i=0;i<6;i++)for(const z of [-1.09,1.09]){
    const x=-12.96+.78*i;
    k.roof(k.rect(x,x+.62,z-.052,z+.052),h+.015,pearl);
  }

  // Glazed dining room facing the garden. The documented cafe area
  // on the upper floor is 49 m². Its position here is approximate.
  const dining=[9,17.75,6.58,12.18];
  const room=k.box(dining,deck,deck+3.44,ink,stone);
  k.proxy(dining,deck,deck+3.44,0x516977);
  for(const [i,w] of room.entries()){
    const {length:L,surface:panel,extrusion:rib}=w;
    const n=i%2?4:6;
    panel(.006,L-.006,deck+.17,deck+3.13,.048,k.uv('lobby',0,n/12,.95,.512));
    for(let j=0;j<=n;j++){
      const t=L*j/n;
      rib(t-.046,t+.046,deck+.084,deck+3.23,-.04,.144,bronze,wood);
    }
    rib(-.22,L+.22,deck+3.16,deck+3.435,-.287,.352,steel,pearl);
    w.cap(.16,L-.16,deck+3.14,.285,.179,k.uv('light'));
    if(i===0){
      for(const t of [L/2-.143,L/2+.143])
        rib(t-.027,t+.027,deck+.8,deck+1.84,.045,.194,trim);
    }
  }
  // Two shaded benches. The seats, posts and overhead slats have
  // separate collision heights. A clear route runs between the beds.
  for(const d of [-1,1]){
    const z=9.78*d;
    k.garden([-5.92,2.5,z-1.02,z+1.02],deck);
    k.garden([-18.47,-10.21,z*1.324-.75,z*1.324+.75],deck);
    const a=z-d*2.29;
    k.box([-4.76,1.24,a-.33,a+.33],deck,deck+.48,bronze,wood);
    for(let j=0;j<3;j++){
      const b=a+.206*(j-1);
      k.roof(k.rect(-4.71,1.19,b-.089,b+.089),deck+.497,plank);
    }
    for(const x of [-5.32,1.8])
      k.box([x-.1,x+.1,a-.104,a+.104],deck,deck+2.69,bronze);
    k.volume(k.rect(-5.66,2.14,a-1.07,a+1.07),deck+2.48,deck+2.84);
    for(const b of [a-.71,a+.71])
      k.block(-5.66,2.14,b-.071,b+.071,deck+2.48,deck+2.685,steel);
    for(let j=0;j<19;j++){
      const x=-5.52+.41*j;
      k.block(x-.074,x+.074,a-1.07,a+1.07,deck+2.66,deck+2.84,plank,wood);
    }
    for(let j=0;j<24;j++){
      const x=-6.68+.888*j;
      if(x+.836>4.92&&x<6.39)continue;
      k.roof(k.rect(x,x+.836,d*4.26-.72,d*4.26+.72),deck+.021,0xc7c3b6);
    }
  }
  for(let j=0;j<16;j++){
    const z=-7.59+j*.989;
    k.roof(k.rect(4.93,6.38,z,z+.933),deck+.02,0xbdb9ad);
  }
  for(const x of [10.88,15.24]){
    k.plant(x,-9.2,3.82,4.8,deck,1.43);
    k.volume(k.rect(x-1.91,x+1.91,-11.6,-6.8),deck,deck+1.43);
  }
  return [-13.8,0];
}

// A covered walk in the forecourt. The two registered signs stay on
// their surveyed walls. The address numeral uses the kit's plain strokes.
function entrance(k,walls,world,grade,coll){
  const w=walls[2],mid=23.4,point=(t,d,y=0)=>w.p(mid+t,y,d);
  const rib=(a,b,y,Y,d,D,c,r=c,u=c)=>w.extrusion(mid+a,mid+b,y,Y,d,D,c,r,u);
  const panel=(a,b,y,Y,d,c)=>w.surface(mid+a,mid+b,y,Y,d,c);
  const region=(a,b,d,D)=>[[a,d],[b,d],[b,D],[a,D]].map(([t,e])=>{
    const [x,,z]=point(t,e);
    return [fix(x),fix(z)];
  });
  const sill=grade(point(0,.31)),walk=grade(point(0,1.2));
  const porch=[...world(point(0,1.2)).map(fix),3.2];
  const head=sill+2.794,top=walk+4.27;
  // The central pane and the lift trigger share a depth. Thin handles,
  // frames and the 48 plaque remain outside the opening.
  coll.unshift({pts:region(-3.716,3.716,-.061,.291),low:fix(sill-.39),h:lobby,lift:0});
  panel(-3.716,3.716,sill-.441,lobby-.41,.162,k.uv('lobby',.25,.75));
  rib(-3.716,3.716,head,head+.211,.092,.397,dark,silver);
  panel(-3.63,3.63,head+.046,head+.084,.415,k.uv('light'));
  for(const x of [-3.66,3.66])
    rib(x-.056,x+.056,sill-.37,lobby-.351,.055,.334,steel,silver);
  for(const t of [0,2.32]){
    const y=grade(point(t,.338));
    rib(t-.035,t+.035,y-.31,head,.246,.355,steel,silver);
    for(const s of [-1,1]){
      const a=t+(s<0?-1.012:0),b=a+1.012;
      const u=t+s*1.016,x=t+s*.196;
      panel(a,b,y-.264,head,.291,k.uv('lobby',.335,.415,.971,.543));
      panel(a,b,y+1.212,y+1.274,.314,silver);
      rib(u-.046,u+.046,y-.236,head,.104,.369,dark,pearl);
      rib(a+.012,b-.012,y-.153,y+.109,.16,.355,dark,steel);
      rib(x-.027,x+.027,y+.748,y+1.895,.368,.427,trim,pearl);
      for(const level of [y+.842,y+1.801])rib(x-.021,x+.021,level,level+.058,.267,.386,steel);
    }
  }
  // One revolving door beside the two pairs of accessible leaves.
  // Leave a gap between the curved panels for the two fixed wings.
  const axis=-2.578,radius=.969,back=.319,segments=12;
  // Shared radial vertices keep adjacent facets together after quantization.
  const rim=(i,d,y=0)=>{
    const a=Math.PI*i/segments,r=radius+d;
    return point(axis-r*cos(a),back+r*sin(a),y);
  };
  const arc=d=>Array.from({length:segments+1},(_,i)=>{
    const [x,,z]=rim(i,d);
    return [x,z];
  });
  const drum=grade(point(axis,back)),band=drum+2.411;
  const glass=arc(0),lip=.014;
  k.volume(glass,drum-.334,head);
  k.roof(arc(lip),head,steel);
  for(const [i,s] of k.sides(glass).entries()){
    if(i===segments)break;
    const skin=(d,y,Y,c,D=d)=>k.face([
      rim(i,d,y),rim(i,D,Y),rim(i+1,D,Y),rim(i+1,d,y),
    ],c);
    k.face([point(axis,back,band),rim(i,lip,band),rim(i+1,lip,band)],dark);
    skin(lip,band,band+.049,silver);
    skin(lip,band+.049,band+.06,steel,.032);
    skin(.032,band+.06,band+.102,dark);
    skin(.032,band+.102,band+.113,steel,lip);
    skin(lip,band+.113,head,silver);
    skin(.012,drum-.16,drum+.083,steel);
    if(i>=4&&i<=7)continue;
    skin(0,drum+.062,band,k.uv('lobby',i/12,(i+1)/12,.985,.53));
    skin(.018,drum+1.161,drum+1.207,pearl);
    if(i%2===0)s.extrusion(-.024,.024,drum-.092,band,-.041,.037,steel,silver);
  }
  // The pivot and the radial door edges are visible through the gap.
  for(const side of [-1,1]){
    const x=axis+.478*side;
    const leaf=[[axis,back+.122],[x,back+.847]];
    if(side<0)leaf.reverse();
    const wing=k.strip(...leaf.map(([t,d])=>{
      const [u,,v]=point(t,d);
      return [u,v];
    }));
    const L=wing.length;
    wing.surface(0,L,drum+.022,band,0,k.uv('lobby',.17,.245,.953,.548));
    wing.surface(0,L,drum+1.142,drum+1.219,.029,silver);
    rib(x-.034,x+.034,drum-.072,band,back+.783,back+.899,silver,pearl);
  }
  rib(axis-.049,axis+.049,drum-.098,band,back+.029,back+.198,steel,silver);
  // Each entrance has a drain just beyond the threshold. Four rows of
  // paving follow the slope in both directions.
  const at=(t,d,h)=>point(t,d,grade(point(t,d))+h);
  for(let i=0;i<12;i++){
    const a=-3.78+i*.63,b=a+.63;
    const paving=(d,D,h,c,H=h)=>k.face([at(a,d,h),at(b,d,h),at(b,D,H),at(a,D,H)],c);
    // Let the sloping threshold and the apron meet at shared edges.
    paving(.261,.64,.051,stone,.027);
    for(let j=0;j<4;j++){
      const d=.64+j*.712;
      const tint=j===0?ink:(i+j)%2?0x999890:0xa8a69d;
      paving(d,j===3?3.26:d+.712,.027,tint);
    }
    paving(3.26,3.488,.027,steel,.01);
    k.face([at(a,3.488,-.16),at(a,3.488,.01),at(b,3.488,.01),at(b,3.488,-.16)],steel);
    k.detail(()=>{
      for(let j=0;j<6;j++){
        const d=.695+j*.11;
        paving(d,d+.038,.046,steel);
      }
    });
  }
  for(const s of [-1,1]){
    const t=s*3.78,edge=[[.261,.051],[.64,.027],[3.26,.027],[3.488,.01]];
    if(s>0)edge.reverse();
    for(let i=1;i<edge.length;i++){
      const [a,h]=edge[i-1],[b,H]=edge[i];
      k.face([at(t,a,-.116),at(t,a,h),at(t,b,H),at(t,b,-.116)],steel);
    }
  }

  // Metal-clad projecting canopy with a recessed illuminated soffit.
  coll.unshift({pts:region(-3.887,3.887,.085,4.192),low:fix(top-.324),h:fix(top),lift:0});
  rib(-3.887,3.887,top-.278,top,.083,4.147,dark,steel,0x627980);
  rib(-3.887,3.887,top-.324,top,4.09,4.192,silver,pearl);
  panel(-3.811,3.811,top-.232,top-.185,4.207,k.uv('line'));
  for(const d of [1.157,3.741])
    w.cap(mid-3.69,mid+3.69,top-.304,d+.097,d-.097,k.uv('light'));
  for(let j=-3;j<=3;j++){
    const t=1.193*j;
    rib(t-.036,t+.036,top-.32,top-.271,.147,4.079,steel,dark);
    k.detail(()=>rib(t-.045,t+.045,top-.048,top+.062,.162,4.066,silver));
  }
  // Four tension rods and their two-piece anchor plates.
  for(const t of [-3.412,-1.195,1.195,3.412]){
    const b=top+.063,h=lobby-.96;
    const a=point(t-.035,.163,h),c=point(t+.035,.163,h);
    const e=point(t+.035,3.79,b),f=point(t-.035,3.79,b);
    const lift=([x,y,z])=>[x,y+.064,z];
    k.face([a,f,e,c],steel);
    k.face([lift(a),lift(c),lift(e),lift(f)],pearl);
    k.face([a,lift(a),lift(f),f],silver);
    k.face([c,e,lift(e),lift(c)],silver);
    rib(t-.146,t+.146,h-.176,h+.179,.047,.249,steel,silver);
    rib(t-.129,t+.129,b-.079,b+.097,3.66,3.9,dark,steel);
  }
  // Narrow brushed fins continue down the returns of the street lobby.
  for(const [i,side] of walls.entries()){
    const {length:L,extrusion:beam,surface:face}=side;
    if(L<2.1)continue;
    const n=Math.ceil(L/2.72);
    for(let j=0;j<n;j++){
      const t=(j+.5)*L/n;
      if(i===2&&Math.abs(t-mid)<4)continue;
      const y=grade(side.p(t,0))-.291;
      beam(t-.053,t+.053,y,lobby-.346,.027,.141,steel,silver);
      face(t-.045,t+.045,y+.49,lobby-.452,.155,silver);
    }
    const y=lobby-.43;
    face(.032,L-.032,y-.116,y+.144,.151,silver);
    if(i!==2&&i!==5)
      face(.025,L-.025,4.183,4.307,.148,dark);
  }
  for(const t of [-4.26,4.26]){
    const a=t-.333,b=t+.333,d=2.94,D=3.606;
    const y=grade(point(t,(d+D)/2));
    const plan=region(a,b,d,D);
    k.volume(plan,y-.24,lobby-.072);
    for(const s of k.sides(plan)){
      s.surface(0,s.length,y-.27,lobby-.111,0,silver);
      s.surface(.071,s.length-.071,y+.219,lobby-.276,.014,dark);
      s.surface(.083,.152,y+.267,lobby-.291,.031,pearl);
    }
  }
  rib(-4.76,4.76,lobby-.533,lobby-.04,.061,3.889,steel,silver,dark);
  k.volume(region(-4.76,4.76,.061,3.889),lobby-.533,lobby-.04);
  k.nameplate(w,mid+4.26,walk+1.496,3.717,.454,'48');
  return porch;
}

export async function linaTower(site){
  const kit=officeKit({...site,encodeAtlas:splitPalette,joinLetters:true},glass);
  const skin=shopfront(kit,site,lobby);
  const coll=[{...skin,lift:false}],far=[],walls=[];
  const k={...kit,...roofTerraces(kit,coll,far,walls)};
  const {x,z,ry,ground}=site,c=cos(ry),s=sin(ry);
  const world=([u,,v])=>[x+c*u+s*v,z+c*v-s*u];
  const base=ground(x,z),grade=p=>ground(...world(p))-base;
  const wallsAtStreet=k.sides(skin.pts);
  const porch=entrance(k,wallsAtStreet,world,grade,coll);
  tower(k);
  const landing=garden(k,site.h);
  coll.find(b=>b.h===site.h).lift=0;
  return {asset:await k.finish(),coll,far,walls,porch,landing};
}
