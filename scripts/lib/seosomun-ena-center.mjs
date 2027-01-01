// ENA Center. Distances are metres. The long north face runs along
// Seosomun-ro. The 18-sided street parcel turns several times at the
// east end. Keep these returns below the darker side of the office.
import {officeKit} from './teheran-office.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {soffit} from './yeouido-facades.mjs';
import {roofStairs} from './roof-stairs.mjs';
import {splitPalette} from './split-palette.mjs';

const pale=0xe0e2de,pearl=0xf0f0ed,slab=0xaab7bc,silver=0xb6c6cd;
const pewter=0x788991,slate=0x405865,ink=0x192c39,bronze=0xa58460;
const plinth=11.68,deck=88.65,crown=85.86;
// Tangent station along the surveyed north edge. All four leaves
// stay beyond the five-metre interaction range of the nearest shop.
const entranceAt=29.49;
const fix=n=>+n.toFixed(3);

// Paint groups of offices rather than a repeated single-room image.
// The side return reflects a darker slice of the street. Both palettes
// line up with the metalwork, including the brighter shade on each sill.
function paint(cell){
  const mix=(a,b,u)=>a.map((v,i)=>Math.round(v+(b[i]-v)*u));
  const tone=(a,t)=>a.map(v=>Math.min(255,Math.max(0,Math.round(v*t))));
  const lobe=(x,c,r)=>Math.exp(-(((x-c)/r)**2));
  const hash=(x,y)=>{
    let n=Math.imul(x+29,6523417)^Math.imul(y+121,11243723);
    n=Math.imul(n^(n>>>16),147163);
    return ((n^(n>>>14))>>>0)/4294967296;
  };
  for(const dark of [false,true]){
    const name=dark?'side':'ribbons';
    const width=dark?8:18;
    cell(name,dark?292:0,0,width*16+4,292,(u,v,i,j)=>{
      const row=j>>4,x=i%16,y=j%16,bay=i>>4;
      const shade=hash(bay+9,row),run=hash((bay+row%2)>>2,row+(dark?71:1));
      const hot=hash(bay+39,row+51);
      const glare=lobe(u,.32+.04*v,.085)+.38*lobe(u,.87,.029);
      const line=.46+.18*hash(Math.floor(u*11),39);
      let day=mix([20,53,75],[121,180,202],.68-.53*v+.28*glare+.13*shade);
      if(v>line)day=tone(day,.62+((i%5===0 || j%7===1) ? .17 : 0));
      const lit=run>.54 && hot>.107;
      let night=lit?tone(run>.77?[251,209,158]:[186,218,236],.63+.29*shade):[5,12,19];
      if(y<3+Math.floor(9*shade**3)){
        day=mix(day,[180,196,201],y%2 ? .24 : .36);
        night=tone(night,.4);
      }else if(y<6 && hot>.38)night=tone(night,1.22);
      if(y>9 && x>8 && hot<.51)night=tone(night,.43);
      if(x===0 || x===8)return [[49,74,87],[8,16,24]];
      if(y<3 || y>12)return [dark?[32,50,60]:[73,98,108],[5,12,19]];
      if(y===9)return [tone(day,.64),tone(night,.43)];
      return [tone(day,dark ? .56 : 1),tone(night,dark ? .6 : 1)];
    });
  }
  // A lit gallery over the shopfront and a recessed pair of glass doors.
  cell('gallery',0,296,412,112,(u,v,i,j)=>{
    const edge=i%34,shade=hash(Math.floor(i/34),32);
    const halo=lobe(u,.22+v*.17,.064)+.61*lobe(u,.78,.17);
    const beam=lobe(edge,17,7)*lobe(v,.16,.039);
    const city=v>.5+.13*shade;
    let day=mix([31,63,76],[135,174,193],.52+.32*halo-(city ? .34 : 0));
    let night=tone([252,211,154],.23+.28*shade+.22*(1-v)+.76*beam);
    if(edge<2 || j===71)return [[44,69,77],[19,28,31]];
    if(j===23 || j===24)return [[118,147,160],[220,201,172]];
    if((edge===18 || edge===19) && j>28 || j>88){
      day=tone(day,.71);
      night=tone(night,.42);
    }
    return [day,night];
  });
}

function streetPlan({x,z,ry},pts){
  const c=Math.cos(ry),s=Math.sin(ry);
  return Array.from({length:pts.length/2},(_,i)=>{
    const u=pts[i*2]-x,v=pts[i*2+1]-z;
    return [u*c-v*s,v*c+u*s];
  });
}

// These inlays aid navigation at night. Lay the tiles and both rows
// of markers flush with the walkable surface, without decals.
function paving(k,start,end,y){
  const {length,cap}=k.strip(start,end);
  const n=Math.round(length/1.8),step=length/n;
  const light=k.uv('light',.25,.75,.62,.38);
  for(let i=0;i<n;i++){
    const a=i*step,b=(i+1)*step,m=(a+b)/2;
    cap(a,b-.036,y,-1,1,0xa7b4b3);
    cap(b-.036,b,y,-1,1,pewter);
    for(const t of [-1.22,1]){
      cap(a,m-.15,y,t,t+.22,slate);
      cap(m-.15,m+.15,y,t,t+.22,light);
      cap(m+.15,b,y,t,t+.22,slate);
    }
  }
}

// Pale continuous bands wrap the glazed volume. Keep a crisp return
// under each sill so the shadow remains visible from the opposite kerb.
function offices(k){
  const left=-24.72,right=10.84,end=16.26,north=-8.16,south=12.82;
  const tip=-10.47,back=8.81;
  const outline=[[left,north],[right,north],[right,tip],[end,tip],
    [end,back],[right,back],[right,south],[left,south]];
  const rise=(crown-plinth)/18;
  k.volume(outline,plinth-.05,deck);
  soffit(k,outline,plinth-.05,0xd2c9b8);
  const floor=(a,b,z,Z)=>k.roof(k.rect(a,b,z,Z),deck,0x839490);
  floor(left,.66,north,south);
  floor(3.1,right,north,south);
  paving(k,[1.88,north],[1.88,south],deck);
  floor(right,end,tip,.61);
  floor(right,end,3.05,back);
  paving(k,[right,1.83],[end,1.83],deck);
  for(const [i,w] of k.sides(outline).entries()){
    const L=w.length,dark=i>0 && i<6;
    const bays=[14,1,2,8,2,2,14,8][i];
    const trim=dark ? .16 : .38,width=L-2*trim;
    const start=i===6?4:i===7?2:0;
    const count=dark?8:18;
    const glass=k.uv(dark?'side':'ribbons',start/count,(start+bays)/count);
    w.surface(trim-.03,L-trim+.03,plinth-.03,crown,0,glass);
    const cap=dark?slate:pale;
    for(const side of [0,L-trim-.016]){
      w.extrusion(side,side+trim+.016,plinth-.06,crown+.042,-.022,dark ? .19 : .26,cap,silver);
    }
    for(let j=1;j<bays*2;j++){
      const t=trim+j*width/(bays*2);
      const wide=!(j%2);
      const a=wide ? .043 : .025;
      const d=dark ? .117 : wide ? .124 : .072;
      if(wide)w.extrusion(t-a,t+a,plinth,crown,-.014,d,slate,silver);
      else w.surface(t-a,t+a,plinth,crown,d,slate);
      k.detail(()=>w.surface(t-.014,t+.014,plinth,crown,d+.015,silver));
    }
    if(dark){
      // The narrower side tower has aligned recessed transoms and
      // a taller metal surround on its two outer corners.
      for(let j=1;j<18;j++){
        const y=plinth+j*rise;
        w.surface(trim,L-trim,y-.43,y+.48,.017,ink);
        w.surface(trim,L-trim,y-.42,y-.35,.036,pewter);
        k.detail(()=>w.surface(trim,L-trim,y+.39,y+.438,.037,slate));
      }
      if(i===3)for(const t of [.53,L-.53])
        w.extrusion(t-.13,t+.13,plinth-.02,deck-.21,-.035,.337,pewter,silver,ink);
    }else{
      for(let j=0;j<18;j++){
        const y=plinth+j*rise,a=j?y-.47:y-.073,b=y+.55;
        w.extrusion(.025,L-.025,a,b,-.01,.221,pale,pearl,slab);
        w.surface(.031,L-.031,a+.076,a+.157,.232,slab);
        // The lip is continuous, with a light bevel and a dark reveal.
        const p=(x,Y,d)=>w.p(x,Y,d);
        k.face([p(.03,b-.085,.289),p(.03,b,.221),
          p(L-.03,b,.221),p(L-.03,b-.085,.289)],pearl);
        w.surface(.03,L-.03,b-.145,b-.085,.289,silver);
        k.detail(()=>{
          w.cap(.03,L-.03,b-.145,.289,.215,pewter);
          for(let q=1;q<bays;q++){
            const t=trim+width*q/bays;
            w.surface(t-.014,t+.014,a+.16,b-.16,.236,slab);
          }
          if(j>0)w.surface(trim,L-trim,a-.081,a-.03,.136,pewter);
        });
      }
    }
    w.surface(0,L,crown,deck,0,cap);
    w.extrusion(.018,L-.018,crown-.26,crown+.19,-.02,.297,cap,silver,pewter);
    w.extrusion(.016,L-.016,deck-.48,deck-.137,-.024,.318,cap,pearl,slate);
    for(let j=1;j<bays;j++){
      const t=trim+j*width/bays;
      w.surface(t-.02,t+.02,crown+.18,deck-.47,.022,dark?ink:slab);
    }
    if(!dark && i===0){
      for(const q of [.18,.82]){
        const t=q*L;
        w.surface(t-2.14,t+2.14,crown+.51,deck-.84,.032,k.uv('vent'));
      }
    }
    const cut=i%2 ? .24 : -.035;
    // At the two re-entrant corners the guard must turn in the
    // opposite direction. Match the full 24 cm of the return.
    const begin=i===1 || i===5 ? -.24 : cut;
    const stop=i===0 || i===4 ? .035 : cut;
    k.edge(w,begin,L-stop,deck,.8);
  }
  k.proxy([left,right,north,south],plinth,deck,0x92aebb);
  k.proxy([right,end,tip,back],plinth,deck,0x455d69);
}

function shopfronts(k,plan,grade){
  k.volume(plan,-3,plinth);
  k.roof(plan,plinth,0x849493);
  const sides=k.sides(plan);
  // All panes meet at mitred corners 48 mm outside the worker wall.
  // The two rows of blade signs keep their original mounting stations.
  const glass=k.sides(plan.map(([x,z],i)=>{
    const a=sides[(i+sides.length-1)%sides.length],b=sides[i];
    const m=.048/(1+a.dx*b.dx+a.dz*b.dz);
    return [x+(a.dz+b.dz)*m,z-(a.dx+b.dx)*m];
  }));
  for(const [i,w] of sides.entries()){
    const pane=glass[i],length=w.length;
    const n=Math.max(1,Math.round(length/2.79)),step=length/n;
    for(let j=0;j<n;j++){
      const a=j*pane.length/n,b=(j+1)*pane.length/n;
      const at=t=>pane.p(t,grade(pane.p(t,0))-.49);
      const col=j%6;
      k.face([at(a),pane.p(a,5.62),pane.p(b,5.62),at(b)],
        k.uv('lobby',col/6,(col+1)/6));
      k.face([pane.p(a,5.62),pane.p(a,plinth),pane.p(b,plinth),pane.p(b,5.62)],
        k.uv('gallery',j%12/12,(j%12+1)/12));
    }
    for(let j=0;j<=n;j++){
      const t=j*step;
      if(i===0 && Math.abs(t-entranceAt)<3.76)continue;
      const solid=(!j || j===n || j%4===0) && length>1.5;
      const d=solid ? .113 : .089;
      const radius=solid?Math.min(step/5,.29):.048;
      const l=Math.max(.006,t-radius),r=Math.min(length-.006,t+radius);
      const y=grade(w.p(t,0))-.53;
      w.extrusion(l,r,y,plinth-.437,-.014,d,solid?pale:slate,silver);
      if(solid){
        w.surface(l+.012,r-.012,y+.03,y+.92,d+.009,pewter);
        k.detail(()=>{
          for(let a=y+1.68;a<plinth-.51;a+=.93)
            w.surface(l+.012,r-.012,a,a+.024,d+.015,slab);
        });
      }else k.detail(()=>w.surface(l+.012,r-.012,y,plinth-.5,d+.017,silver));
    }
    for(const [a,b] of [[4.21,4.29],[5.48,5.78],[9.94,10.47]]){
      const clear=i===0 && a<9;
      for(const [l,r] of clear?[[.014,entranceAt-3.65],[entranceAt+3.65,length-.014]]:[[.014,length-.014]]){
        w.surface(l,r,a,b,.068,a>9?pale:slate);
        w.surface(l,r,b-.042,b,.078,silver);
      }
    }
    w.extrusion(.014,length-.014,plinth-.493,plinth+.027,-.033,.168,pale,silver,slab);
  }
  k.proxy([-23.61,5.82,-6.62,11.85],6.5,plinth,0x839699);
  k.proxy([5.82,15.61,-7.1,8.82],6.5,plinth,0x506575);
  return sides[0];
}

// The north-facing doors stand just east of the last projecting
// sign. Grade is sampled independently at each glass leaf.
function entrance(k,w,coll,grade,world){
  const mid=entranceAt;
  const at=(t,d,y=0)=>w.p(mid+t,y,d);
  const face=(a,b,y,Y,d,c)=>w.surface(mid+a,mid+b,y,Y,d,c);
  const cap=(a,b,y,d,D,c)=>w.cap(mid+a,mid+b,y,d,D,c);
  const bar=(a,b,y,Y,d,D,c,t=c,u=c)=>w.extrusion(mid+a,mid+b,y,Y,d,D,c,t,u);
  const volume=(a,b,d,D,low,h,lift=false)=>{
    const pts=[[a,d],[b,d],[b,D],[a,D]].map(([s,r])=>{
      const [x,,z]=at(s,r);
      return [fix(x),fix(z)];
    });
    coll.unshift({pts,low:fix(low),h:fix(h),lift});
  };
  const porch=[...world(at(0,1.18)).map(fix),3.66];
  const ground=grade(at(0,1.18)),sill=t=>grade(at(t,.353));
  const high=ground+5.51,low=high-.653;
  for(const side of [-1,1]){
    const x=side*3.19,y=sill(x);
    bar(x-.37,x+.37,y-.54,plinth-.345,-.024,.517,pale,pearl,slab);
    bar(x-.391,x+.391,y-.53,y+.36,.486,.57,slate,slab);
    for(let i=1;i<=9;i++){
      const a=y+.37+i*1.079;
      face(x-.367,x+.367,a,a+.023,.529,slab);
    }
    bar(x-.218,x+.218,y+.99,y+3.19,.503,.606,bronze,silver);
    const light=k.uv('light');
    face(x-.034,x+.034,y+1.13,y+3.07,.621,light);
    volume(x-.37,x+.37,-.019,.517,y-.5,plinth-.345);
  }
  // Layered head and two bronze jambs separate the door assembly
  // from the taller atrium glass.
  for(let i=-2;i<=2;i++){
    const x=i*1.37;
    bar(x-.044,x+.044,high-.12,plinth-.44,-.014,.178,slate,silver);
    k.detail(()=>face(x-.018,x+.018,high,plinth-.48,.192,silver));
  }
  for(const y of [high+.15,8.14,10.86])
    bar(-2.86,2.86,y-.069,y+.069,.031,.138,slate,silver);
  const head=sill(0)+3.03;
  for(const s of [-2.55,2.55]){
    bar(s-.064,s+.064,sill(s)-.45,low+.07,-.021,.37,bronze,silver);
    face(s-.025,s+.025,sill(s)+.08,low-.08,.383,pearl);
  }
  bar(-2.55,2.55,head,head+.258,-.025,.394,slate,slab);
  face(-2.52,2.52,head+.038,head+.089,.408,k.uv('light'));
  bar(-.947,.947,head+.594,head+1.294,.019,.184,slate,silver);
  k.nameplate(w,mid,head+.613,.242,.65,'120');
  for(const dir of [-1,1]){
    const x=dir*1.203;
    bar(x-.054,x+.054,head+.25,low+.21,-.033,.257,slate,slab);
  }

  // Two pairs of glass door leaves. Keep the return at the bottom of
  // each sill and the brass pull visible in both near ranges.
  const width=1.201;
  for(let j=-2;j<=2;j++){
    const s=j*width,m=j%2 ? .032 : .069;
    bar(s-m,s+m,sill(s)-.43,head+.031,-.019,.342,slate,silver);
    face(s-.016,s+.016,sill(s)+.109,head-.024,.355,silver);
    if(j===2)break;
    const r=s+width;
    const v=(a,d,h)=>at(a,d,sill(a)+h);
    k.face([v(s,.021,.062),v(r,.021,.062),v(r,.371,.062),v(s,.371,.062)],slab);
    k.face([v(s,.371,-.35),v(s,.371,.062),v(r,.371,.062),v(r,.371,-.35)],pewter);
    face(s,r,sill(s)-.439,head,.302,k.uv('lobby',(j+2)/6,(j+3)/6,.973,.43));
    face(s+.061,r-.061,sill(0)+1.244,sill(0)+1.303,.32,silver);
    k.detail(()=>face(s+.074,r-.074,sill(0)+1.335,sill(0)+1.366,.321,silver));
    const t=s+(j%2 ? .166 : width-.166),y=sill(t);
    bar(t-.025,t+.025,y+.694,y+1.777,.412,.466,bronze,pearl,slate);
    face(t+.025,t-.025,y+.694,y+1.777,.412,pewter);
    for(const b of [y+.75,y+1.678])bar(t-.02,t+.02,b,b+.046,.296,.433,slate,silver);
    k.detail(()=>face(t-.017,t-.002,y+.707,y+1.767,.478,pearl));
    bar(s+.062,r-.062,sill(s)-.099,sill(s)+.186,.291,.334,slate,silver);
  }
  volume(-2.65,2.65,-.032,.302,ground-.89,low+.13,0);

  // A projecting portal with a continuous inner fascia, downlights
  // in the reveals and shallow transverse beams over the soffit.
  bar(-3.434,3.434,low+.066,high-.058,-.021,3.835,slate,slab,ink);
  bar(-3.478,3.478,low,high,3.789,3.972,slate,silver,ink);
  face(3.478,-3.478,low,high,3.789,slate);
  for(const side of [-1,1]){
    const x=side*3.405;
    bar(x-.079,x+.079,low+.015,high-.02,.029,3.806,pewter,silver,slate);
    face(x+.079,x-.079,low+.03,high-.047,.029,slate);
  }
  for(let i=-4;i<=4;i++){
    const x=i*.715;
    cap(x-.336,x+.336,low+.043,3.77,.124,pewter);
    for(const d of [.881,2.193,3.342]){
      cap(x-.113,x+.113,low+.027,d+.106,d-.106,ink);
      cap(x-.088,x+.088,low+.014,d+.081,d-.081,k.uv('light'));
    }
    k.detail(()=>cap(x-.32,x+.32,low+.036,1.641,1.595,silver));
  }
  face(-3.444,3.444,low+.068,low+.119,3.985,bronze);
  k.nameplate(w,mid+1.344,low+.155,4.022,.44,'ENA');
  k.nameplate(w,mid-.684,low+.155,4.022,.44,'CENTER');
  volume(-3.478,3.478,.049,3.972,low,high,0);
  return porch;
}

// The architect gives 88.65 m. Treat this as the main roof. The
// surveyed 95.1 m is the accessible high point, with a side flight
// over the service passage and a ventilated enclosure on the west.
function roof(k,h){
  const left=-17.2,right=-2.62,north=-4.85,south=8.51;
  const x=(left+right)/2,z=(north+south)/2;
  const bounds=[left,right,north,south],plan=k.rect(...bounds);
  k.volume(plan,deck-.056,h,0);
  const sides=k.sides(plan);
  for(const [i,w] of sides.entries()){
    const L=w.length;
    w.surface(0,L,deck-.05,h,0,slab);
    if(i===1)continue;
    w.surface(.55,L-.55,deck+.62,h-.703,.027,k.uv('vent'));
    for(let j=1;j<7;j++){
      const t=j*L/7;
      w.extrusion(t-.09,t+.09,deck+.38,h-.43,-.02,.153,pewter,silver);
    }
    w.extrusion(.022,L-.022,h-.48,h-.086,-.014,.237,pale,pearl,slab);
  }
  const xs=[left,left+.38,left+.58,right-.58,right-.38,right];
  const zs=[north,north+.38,north+.58,.61,3.05,south-.58,south-.38,south];
  paving(k,[xs[2],z],[right,z],h);
  for(let i=0;i<5;i++)for(let j=0;j<7;j++){
    if(j===3 && i>=2)continue;
    const n=Math.min(i,4-i,j,6-j);
    k.roof(k.rect(xs[i],xs[i+1],zs[j],zs[j+1]),h,[silver,pearl,0x869690][n]);
  }
  k.proxy(bounds,deck,h,slab);
  roofStairs(k,[right,z],[1,0],deck,h,{from:4,to:20,clearance:2.52});
  for(const x of [-20.78,-14.45]){
    k.plant(x,10.55,5.12,2.1,deck,1.68);
    k.volume(k.rect(x-2.56,x+2.56,9.5,11.6),deck,deck+1.68);
  }
  k.proxy([-23.34,-11.89,9.5,11.6],deck,deck+1.68,pewter);
  return [fix(x),fix(z)];
}

export async function enaCenter(site,pts){
  const kit=officeKit({...site,blueGlass:true,joinLetters:true,strokeRadius:.51,
    encodeAtlas:splitPalette},paint);
  const coll=[],far=[],walls=[];
  const k={...kit,...roofTerraces(kit,coll,far,walls)};
  const {x,z,ry,ground}=site;
  const c=Math.cos(ry),s=Math.sin(ry),base=ground(x,z);
  const world=([u,,v])=>[x+c*u+s*v,z+c*v-s*u];
  const grade=p=>ground(...world(p))-base;
  const front=shopfronts(k,streetPlan(site,pts),grade);
  const porch=entrance(k,front,coll,grade,world);
  offices(k);
  const landing=roof(k,site.h);
  return {asset:await kit.finish(),coll,far,walls,porch,landing};
}
