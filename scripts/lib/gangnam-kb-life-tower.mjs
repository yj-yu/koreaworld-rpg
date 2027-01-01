// 298 Gangnam-daero, formerly Prudential Tower. The architect describes
// a round corner nested in two curved wings, a northern service core,
// white aluminium fins, green double glazing and a wraparound canopy.
import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {splitPalette} from './split-palette.mjs';
import {shopfront,soffit} from './yeouido-facades.mjs';
import {offset} from './yeouido-station-lobby.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {roofStairs} from './roof-stairs.mjs';

const pearl=0xe4e5df,snow=0xf2f2e9,grey=0xb1c0bb,slate=0x5e7779;
const shadow=0x273f43,panels=0x91a7a5,stone=0xdbcdb6,bronze=0xb29165;
const cx=-10.11,cz=-3.93,deck=90.64,second=6.5;
const height=f=>second+(f-2)*(deck-second)/20;
const point=(radius,a)=>[cx+radius*Math.cos(a),cz+radius*Math.sin(a)];
const polar=(r,degrees)=>point(r,degrees*Math.PI/180);

// A continuous reflected skyline crosses the joints on the two arcs.
// Group lighting by room. Pin the blind and the head rail to a pane,
// even as the camera changes from the detailed to the standard range.
function greenGlass(cell){
  const {round,min,max,floor,exp}=Math;
  const mix=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t));
  const scale=(a,t)=>a.map(v=>min(255,max(0,round(v*t))));
  const seed=(i,j)=>{
    let v=Math.imul(i+13,870743)+Math.imul(j+79,67933);
    v=Math.imul(v^(v>>>13),19349663);
    return ((v^(v>>>16))>>>0)/4294967296;
  };
  const lobe=(x,w)=>exp(-((x/w)**2));
  const white=[216,222,216],jade=[36,81,81],dark=[5,11,15];
  cell('office',0,0,424,404,(u,v,i,j)=>{
    const column=floor(i/14),row=floor(j/20),x=i%14,y=j%20;
    const room=seed(floor((column+row%3)/3),row),pane=seed(column,row+43);
    const tint=u+.009*(pane-.5);
    const edge=tint<.19?.65:tint<.26?.74:tint<.38?.41:tint<.71?.66:tint<.83?.48:.56;
    const shine=.3*lobe(tint-.48,.174)+.22*lobe(tint-.86,.075)+.09*lobe(tint-.46,.018);
    const green=mix(jade,[154,208,198],.13+shine+.34*(1-v));
    let day=scale(green,.93+.13*pane);
    if(v>edge)day=mix(day,(j%13<2||i%19<2)?white:[24,52,63],min(.36,6*(v-edge)));
    let night=room>.69&&pane>.08?scale(room>.81?[232,192,142]:[165,193,208],.57+.3*pane):dark;
    if(y<5+floor(pane**5*9)){
      day=mix(day,white,.19);
      night=scale(night,.21);
    }
    if(y===6&&x>3&&x<11)night=scale(night,1.47);
    if(y>11&&(x<4||x>9)&&pane<.67)night=scale(night,.27);
    // Each open joint separates two independently clad aluminium spans.
    if(y<3||y>=17)return [x===0&&column%2===0?[101,121,118]:scale(white,y===2?.81:y===17?.92:1),[2,4,5]];
    if(y===3||y===16||x===0)return [[52,76,76],dark];
    if(x===1||x===13)return [mix(day,white,.25),scale(night,.22)];
    return [day,night];
  });
}

// Model the corner door on a tangent to the surveyed rotunda. The
// street stays at its own grade. The underground garden is omitted.
function vestibule(k){
  const near=(s,d)=>[cx-(12.02+d+s)*Math.SQRT1_2,cz+(12.02+d-s)*Math.SQRT1_2];
  const wall=k.strip(near(-4,0),near(4,0)),m=4;
  const p=(s,d)=>wall.p(m+s,0,d);
  const rib=(a,b,...more)=>wall.extrusion(m+a,m+b,...more);
  const panel=(a,b,...more)=>wall.surface(m+a,m+b,...more);
  const prism=(a,b,d,D,y,Y,lift=false)=>k.volume(k.rect(a,b,d,D).map(t=>near(...t)),y,Y,lift);
  const porch=[...k.world(p(0,1.36)).map(v=>+v.toFixed(3)),3.2];
  const grade=k.grade(p(0,1.36)),sill=grade+.276,head=sill+2.73,top=grade+4.27;
  // Three limestone risers with different going at the threshold.
  for(const [i,d,D] of [[1,1.33,1.82],[2,.85,1.33],[3,-1.22,.85]]){
    const y=grade+.092*i,low=i===1?grade-.38:y-.1;
    rib(-3.06,3.06,low,y,d,D,slate,stone);
    wall.cap(.975,7.025,y+.012,D-.094,D-.046,bronze);
    prism(-3.06,3.06,d,D,low,y);
  }
  rib(-3.43,3.43,grade-.39,top-.434,-1.74,.127,shadow,pearl);
  prism(-3.43,3.43,-1.74,.232,grade-.39,top-.44,0);
  for(const side of [-1,1]){
    const s=side*2.893;
    panel(s-.495,s+.495,sill,head,.191,k.uv('lobby',.166,.25,.978,.51));
    rib(side*3.33-.104,side*3.33+.104,grade-.36,top-.466,.099,.277,stone);
    panel(s-.378,s+.378,sill+.22,sill+.345,.207,bronze);
  }
  for(let i=-2;i<2;i++){
    const a=1.174*i,b=a+1.174,t=i%2?a+.168:b-.168;
    panel(a,b,sill,head,.232,k.uv('lobby',(i+5)/12,(i+6)/12,.97,.519));
    rib(a+.043,b-.043,sill-.04,sill+.089,.22,.268,slate);
    panel(a+.043,b-.043,sill+1.076,sill+1.126,.247,stone);
    // Both faces of the bronze rail and the two fixing saddles.
    for(const z of [.714,1.646])rib(t-.027,t+.027,sill+z,sill+z+.071,.223,.334,grey);
    rib(t-.033,t+.033,sill+.62,sill+1.821,.319,.391,bronze,stone);
    panel(t+.033,t-.033,sill+.62,sill+1.821,.319,shadow);
    k.detail(()=>{
      for(let j=1;j<=7;j++){
        const u=a+j*1.174/8;
        panel(u-.027,u+.027,sill+1.187,sill+1.241,.251,pearl);
      }
    });
  }
  for(let j=-2;j<=2;j++){
    const a=j*1.174;
    rib(a-.043,a+.043,sill-.071,head+.126,.087,.289,panels,snow);
  }
  rib(-3.306,3.306,head,head+.145,.073,.312,slate,grey);
  panel(-2.37,2.37,head+.062,head+.097,.324,k.uv('light'));
  k.nameplate(wall,m,head+.234,.197,.392,'298');
  for(const t of [-1.86,1.86]){
    panel(t-1.13,t+1.13,head+.397,head+.449,.151,bronze);
    panel(t-1.03,t+1.03,head+.404,head+.438,.165,k.uv('light'));
  }
  // The architect's limestone columns and gold leaf rotunda inform
  // the colour of the two supports and the recessed entrance lights.
  for(const s of [-3.59,3.59]){
    const [x,z]=near(s,1.97),g=k.grade([x,0,z]);
    const post=k.circle(x,z,.246,12);
    k.volume(post,g-.42,top-.47);
    for(const [i,w] of k.sides(post).entries()){
      w.surface(0,w.length,g-.36,top-.45,0,i%3===0?0xcdbfa8:stone);
    }
    for(const [y,Y,r] of [[g-.34,g+.235,.32],[top-.713,top-.454,.299]]){
      const ring=k.circle(x,z,r,12);
      for(const [i,w] of k.sides(ring).entries()){
        const j=(i+1)%ring.length;
        w.surface(0,w.length,y,Y,0,bronze);
        const cap=y<g?Y:y;
        const P=[post[i],post[j],ring[j],ring[i]];
        if(y>g)P.reverse();
        k.face(P.map(([a,b])=>[a,cap,b]),pearl);
      }
    }
  }
  k.detail(()=>{
    for(let i=0;i<9;i++){
      const t=i*.71+1.16;
      wall.cap(t-.31,t+.31,top-.517,2.663,.36,bronze);
      for(const d of [.72,2.25])wall.cap(t-.086,t+.086,top-.532,d+.094,d-.094,k.uv('light'));
    }
  });
  return {porch,top};
}

// Carry the canopy along the three street elevations. The return
// disappears behind the north lobby, clear of the projecting board.
function awning(k,top){
  const P=[[41.94,-13.81]];
  for(let i=0;i<=8;i++){
    const x=41.94+(cx-41.94)*i/8;
    P.push([x,14.5-.00323*(x-17)**2]);
  }
  for(let i=1;i<=16;i++)P.push(polar(16.02,90+12.3*i));
  P.push([8.1,-10.52],[33.54,-10.52],[39.2,-13.51]);
  const y=top-.5;
  k.volume(P,y,top,0);
  k.roof(P,top,grey);
  soffit(k,P,y,stone);
  for(const [i,w] of k.sides(P).entries()){
    const l=w.length;
    w.surface(0,l,y,top,0,pearl);
    if(i>24)continue;
    w.surface(0,l,top-.183,top-.129,.014,slate);
    const count=Math.ceil(l/2.62);
    for(let j=0;j<count;j++){
      const a=(j+.5)*l/count;
      w.cap(a-.164,a+.164,y-.013,-.36,-.576,k.uv('light'));
      k.detail(()=>{
        const t=j*l/count;
        w.surface(t+.024,t+.055,y+.016,top-.2,.018,panels);
      });
    }
  }
}

function lobby(k,site,coll){
  function cornice(path){
    const outer=offset(path,.047);
    for(let i=0;i<path.length;i++)fin(k,path,outer,i,second-.201,second);
  }
  const skin=shopfront(k,site,second,{cornice});
  coll.push({...skin,lift:false});
  const {porch,top}=vestibule(k);
  awning(k,top);
  for(const [i,w] of k.sides(skin.pts).entries()){
    const L=w.length;
    // The western footpath passes very close to vertex 28. Keep the
    // exposed nose flush and put the deeper fittings on the two shops.
    const depth=i===27||i===28?.061:.104;
    if(i>=23&&i<=24)continue;
    const n=Math.max(1,Math.round(L/1.86));
    for(let j=0;j<n;j++){
      const a=j*L/n,b=(j+1)*L/n;
      const foot=t=>k.grade(w.p(t,0,depth));
      const at=(t,h)=>w.p(t,foot(t)+h,depth);
      k.face([at(a,-.3),at(a,.22),at(b,.22),at(b,-.3)],stone);
      if(depth>.07){
        w.surface(a+.036,a+.103,foot(a)-.19,second-.212,.117,grey);
        k.detail(()=>{
          w.surface(a+.161,b-.044,foot(a)+.37,foot(a)+.433,.095,slate);
          w.surface(a+.137,b-.026,second-.362,second-.226,.102,pearl);
        });
      }
    }
    if(i>=19&&i<=39){
      w.surface(.019,L-.015,top+.17,top+.269,.087,bronze);
      w.surface(.019,L-.015,second-.61,second-.542,.084,grey);
    }
  }
  return porch;
}

// Radii from the stepped western quadrant of the 45-point survey.
// Keep the quarter cylinder between the south and northwest sweeps.
// The recess depths and the distribution of the floor areas are estimates.
function outline(r,R,e,north,south){
  const P=[[e,-13.72+north]];
  for(let i=0;i<=8;i++){
    const x=e+(cx-e)*i/8;
    P.push([x,12.82-.0043*(x-17)**2-south]);
  }
  for(let i=0;i<=7;i++)P.push(polar(r,90+90*i/7));
  for(let i=0;i<=8;i++)P.push(polar(R,180+106*i/8));
  P.push([10.17,-13.64+north],[10.17,-12.69+north],
    [25.46,-12.69+north],[25.46,-13.65+north]);
  return P;
}

// A single strip folded at every corner. The glass stops under the
// two returns, so looking up through a seam cannot reveal the sky.
function fin(k,P,Q,i,y,Y,tint=pearl){
  const j=(i+1)%P.length;
  const a=P[i],b=P[j],u=Q[i],v=Q[j],vertex=([x,z],h)=>[x,h,z];
  const w=k.strip(u,v);
  w.surface(0,w.length,y,Y,0,tint);
  k.face([vertex(a,Y),vertex(b,Y),vertex(v,Y),vertex(u,Y)],snow);
  k.face([vertex(a,y),vertex(u,y),vertex(v,y),vertex(b,y)],slate);
  return w;
}

function courses(k){
  // First level, exclusive end, registered area in square metres,
  // then the five outline dimensions. Floors 16 to 18 differ by under 2 m².
  const sections=[
    [2,3,1395.85,11.22,13.6,38.30,1.06,1.49536],
    [3,6,1587.48,11.78,14.18,40.18,.04,-.13587],
    [6,7,1491.98,11.61,13.85,39.35,.56,.70385],
    [7,8,1387.36,11.14,13.2,38.28,1.17,1.27633],
    [8,21,1414.02,11.36,13.43,38.58,1.02,1.21241],
    [21,22,1175.18,10.09,11.63,35.96,2.80,2.10270],
  ];
  for(const [start,end,area,...dims] of sections){
    const P=outline(...dims),y=height(start),Y=height(end);
    const actual=P.reduce((s,[x,z],i)=>{
      const [a,b]=P[(i+1)%P.length];
      return s+(x*b-z*a)*.5;
    },0);
    assert.ok(Math.abs(area-actual)<.01);
    const Q=offset(P,start===2?.2:.325);
    const walls=k.tier(P,y,Y,end===22?grey:panels);
    const rim=end===22?offset(P,-.245):null;
    let col=0;
    for(const [i,w] of walls.entries()){
      const L=w.length;
      const back=i===28,returnWall=i===9||i===17||i===27||i===29;
      const bays=Math.max(1,Math.round(L/1.67));
      if(i===1||i===10||i===18||i===26||col+bays>30)col=0;
      const glass=(l,r,a,b)=>w.surface(l,r,y,Y,0,k.uv('office',a/30,b/30,(22-start)/20,(22-end)/20));
      if(back){
        // Stair and lift bays on the north elevation. Leave space at
        // ground level for the real projecting sign on edge 42.
        for(let j=0;j<5;j++){
          const a=L*j/5,b=L*(j+1)/5;
          if(j===1||j===3)glass(a,b,17+j,19+j);
          else w.surface(a,b,y,Y,0,j===2?grey:pearl);
        }
      }else if(returnWall)w.surface(0,L,y,Y,0,i===17?grey:shadow);
      else glass(0,L,col,col+bays);
      col+=bays;
      for(let f=start;f<end;f++){
        // Belt near the head of the window, below the exposed terrace.
        const h=height(f+1);
        const run=()=>fin(k,P,Q,i,h-.47,h-.225);
        if(f%2||f===end-1)run();
        else k.detail(run);
      }
      if(!returnWall&&i!==28){
        // Recessed frame shadows remain on both arcs in standard mode.
        w.surface(.043,.109,y+.018,Y-.017,.013,slate);
        k.detail(()=>{
          for(let j=1;j<bays;j++){
            const a=L*j/bays;
            w.surface(a-.025,a+.025,y+.015,Y-.026,.019,grey);
          }
        });
      }
      if(rim){
        // Mitre each coping joint, including both re-entrant corners.
        const j=(i+1)%P.length,inside=k.strip(rim[j],rim[i]);
        fin(k,rim,P,i,deck,deck+.91,panels);
        inside.surface(0,inside.length,deck,deck+.91,0,grey);
        k.volume([P[i],P[j],rim[j],rim[i]],deck-.06,deck+.91);
        if(i>=1&&i<=8)inside.surface(.45,1.19,deck+.29,deck+.342,.014,k.uv('light'));
      }
    }
    // The broad south wall and two shorter chords read as a curved
    // corner even after unloading the streamed street and near model.
    if(start===2||start===21){
      const top=start===2?height(21):deck;
      k.proxy([-10,dims[2],P[28][1],P[1][1]],y,top,0x739991);
      k.proxy([-19.83,-10,-13.92,6.66],y,top,0x9bb5ab);
      k.proxy([-22.14,-19.83,-10.1,2.5],y,top,0x87aca5);
    }
  }
}

// The 22nd floor combines a 218.86 m² office and 226.90 m² services.
// The round lookout and the north plant enclosure step up separately.
// The arrival and stair run are a playable adaptation of the crown.
function crown(k,h){
  const dx=.96,dz=.28;
  const angle=Math.atan2(dz,dx);
  const tower=Array.from({length:16},(_,i)=>point(8.4551,angle+(2*i-1)*Math.PI/16));
  const start=[-2.149,-1.608];
  const walls=k.tier(tower,deck,h,0xbac2bb);
  const flare=offset(tower,.55);
  for(const [i,w] of walls.entries()){
    const L=w.length;
    w.surface(0,L,deck,h-3.34,0,k.uv('office',i/30,(i+1)/30,.05,0));
    w.surface(0,L,h-3.34,h,0,grey);
    if(i===0)continue;
    w.surface(.07,L-.07,h-3.04,h-.75,.022,k.uv('vent'));
    for(const y of [h-3.46,h-.554])fin(k,tower,flare,i,y,y+.39);
    w.surface(.16,L-.16,h-.373,h-.29,.564,k.uv('liner'));
    k.detail(()=>{
      for(const t of [.09,L/2]){
        w.extrusion(t,t+.098,h-2.992,h-.731,.005,.139,pearl,snow);
      }
    });
  }
  // The open ends of the two flared rings meet the upper stair guards.
  for(const [i,side] of [[0,-1],[1,1]]){
    const w=k.strip(tower[i],flare[i]);
    for(const y of [h-3.46,h-.554])w.surface(side>0?0:w.length,side>0?w.length:0,y,y+.39,0,panels);
  }
  // A flush stone compass at the stop, with the paired bars pointing
  // to the stair. Leave all nine landing probes at the same height.
  for(const radius of [2.03,6.49]){
    const a=k.circle(cx,cz,radius,24),b=k.circle(cx,cz,radius+.14,24);
    for(let i=0;i<24;i++){
      const j=(i+1)%24;
      k.face([a[i],a[j],b[j],b[i]].map(([x,z])=>[x,h+.012,z]),radius<3?bronze:pearl);
    }
  }
  const line=k.strip([cx,cz],start);
  for(const d of [-.41,.41])line.cap(2.2,6.42,h+.013,d-.065,d+.065,stone);
  roofStairs(k,start,[dx,dz],deck,h);
  k.proxy([-16.71,-3.51,-10.52,2.66],deck,h,grey);
  k.proxy([-18.29,cx-6.60,-7.92,.06],deck,h,panels);
  k.proxy([-3.51,-1.9,-7.92,.06],deck,h,panels);
  return [cx,cz];
}

function plant(k){
  const lower=[7.1,35.5,-9.54,-1.55056];
  const upper=[7.57,35.03,-9.21,-1.92886];
  for(const w of k.box(lower,deck,95.04,pearl,panels)){
    const n=Math.round(w.length/3.53);
    for(let j=0;j<n;j++){
      w.surface(j*w.length/n+.28,(j+1)*w.length/n-.28,deck+.423,94.56,.019,k.uv('vent'));
    }
  }
  for(const w of k.box(upper,95.04,97.43,grey,pearl)){
    w.surface(.24,w.length-.24,95.41,96.98,.015,k.uv('vent'));
    w.surface(.16,w.length-.16,97.08,97.26,.017,slate);
  }
  k.proxy(lower,deck,95.04,pearl);
  k.proxy(upper,95.04,98.76,grey);
  for(const x of [15.3,27.3]){
    k.plant(x,-5.54,8.64,4.6,97.43,1.37);
    k.volume(k.rect(x-4.32,x+4.32,-7.84,-3.24),97.43,98.8);
  }
  // Rest areas away from the stair. Two scuppers in each bay.
  for(const x of [-1.02,28.1]){
    k.garden([x-3.31,x+3.31,6.67,7.86],deck);
    k.box([x-2.72,x+2.72,5.83,6.42],deck,deck+.447,slate,stone);
    k.detail(()=>{
      for(let i=0;i<4;i++){
        const z=5.85+i*.139;
        k.block(x-2.667,x+2.667,z,z+.117,deck+.433,deck+.474,bronze,0xc2a276);
      }
      for(const u of [x-3.69,x+3.69]){
        k.block(u-.19,u+.19,6.24,7.21,deck-.026,deck+.018,panels,shadow);
        for(let i=0;i<6;i++){
          const z=6.293+i*.15;
          k.block(u-.182,u+.182,z,z+.063,deck+.017,deck+.03,grey);
        }
      }
    });
  }
}

export async function gangnamKbLifeTower(site){
  const mesh=officeKit({...site,encodeAtlas:splitPalette,blueGlass:true,joinLetters:true,strokeRadius:.5,
    letters:{
      2:'23 32 41 71 82 84 28 2a 8a',
      9:'76 36 25 22 31 71 82 88 6a 3a',
      8:'22 31 71 82 89 7a 3a 29 22/35 75',
    }},greenGlass);
  const coll=[],far=[],walls=[];
  const c=Math.cos(site.ry),s=Math.sin(site.ry);
  const world=([x,,z])=>[site.x+c*x+s*z,site.z+c*z-s*x];
  const base=site.ground(site.x,site.z);
  const grade=p=>site.ground(...world(p))-base;
  const k={...mesh,...roofTerraces(mesh,coll,far,walls),world,grade};
  const porch=lobby(k,site,coll);
  courses(k);
  const landing=crown(k,site.h);
  plant(k);
  const stops=coll.filter(b=>b.h===site.h);
  assert.equal(stops.length,1);
  assert.equal(Math.max(...coll.map(b=>b.h)),site.h);
  stops[0].lift=0;
  return {asset:await mesh.finish(),coll,far,walls,porch,landing};
}
