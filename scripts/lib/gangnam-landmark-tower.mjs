// Landmark Tower, 308 Gangnam-daero. Local west is the long road,
// local south the smaller offices towards Bangbang intersection.
import assert from 'node:assert/strict';
import {splitPalette} from './split-palette.mjs';
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {offset} from './yeouido-station-lobby.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {roofStairs} from './roof-stairs.mjs';

const charcoal=0x1b2c39,midnight=0x233a4d,slate=0x425565,silver=0xa6b6bf;
const zinc=0x738694,cream=0xd4d1c6,stone=0x989e9b,brass=0xd2b27b,oak=0x966b47;
const second=6.5,third=11.09,deck=107.5;
const level=f=>third+(f-3)*(deck-third)/21;
const north=-15.89,south=16.30,east=20.53;

function entrance(k,west){
  // Leave the bank on its original bay. The public pin is between
  // the paired columns on the north half of the street elevation.
  const m=west.length/2+7.45;
  const at=(u,d,y=0)=>west.p(m+u,y,d);
  const panel=(a,b,...p)=>west.surface(m+a,m+b,...p);
  const rib=(a,b,...p)=>west.extrusion(m+a,m+b,...p);
  function solid(a,b,d,D,y,h,lift=false){
    const corners=k.rect(a,b,d,D).map(([u,v])=>{
      const [x,,z]=at(u,v);
      return [x,z];
    });
    k.volume(corners,y,h,lift);
  }
  const porch=[...k.world(at(0,1.2)).map(q=>+q.toFixed(3)),3.2];
  const grade=k.grade(at(0,1.2)),sill=grade+.204,head=sill+2.76;
  // Two stone treads and inset nosings. Tie the terrain-side riser
  // into the paving even at the low end of the frontage.
  for(const [i,d,D] of [[1,.683,1.094],[2,.054,.683]]){
    const y=grade+.102*i,low=i===1?grade-.26:y-.115;
    rib(-3.18,3.18,low,y,d,D,slate,cream);
    solid(-3.18,3.18,d,D,low,y);
    west.cap(m-3.11,m+3.11,y+.011,D-.08,D-.026,brass);
  }
  const w=1.29;
  solid(-4.16,4.16,-.18,.264,grade-.69,second,0);
  panel(-4.16,4.16,grade-.5,second-.13,.139,k.uv('lobby',0,.52));
  for(let i=-2;i<2;i++){
    const a=w*i,b=a+w;
    panel(a,b,grade-.012,head,.264,k.uv('lobby',(i+4)/12,(i+5)/12,.971,.516));
    rib(a+.038,b-.038,sill,sill+.116,.212,.303,zinc,silver);
    panel(a+.053,b-.053,sill+1.09,sill+1.157,.279,cream);
    const x=i%2?a+.147:b-.147;
    for(const h of [.67,1.92])rib(x-.018,x+.018,sill+h,sill+h+.073,.243,.348,slate);
    rib(x-.033,x+.033,sill+.58,sill+2.078,.332,.394,silver);
    panel(x+.033,x-.033,sill+.58,sill+2.078,.332,slate);
    k.detail(()=>{
      for(let j=1;j<=7;j++){
        const t=a+j*w/8;
        panel(t-.035,t+.035,sill+1.011,sill+1.056,.28,cream);
      }
    });
  }
  for(let j=-2;j<=2;j++){
    const t=j*w;
    rib(t-.042,t+.042,sill-.052,head+.07,.11,.309,slate,silver);
    rib(t-.031,t+.031,head+.16,second-.144,.126,.219,silver);
  }
  for(const side of [-1,1]){
    const t=side*3.994;
    rib(t-.166,t+.166,grade-.42,second-.11,.107,.341,zinc,silver);
    panel(t-.055,t+.055,sill+.12,second-.185,.356,k.uv('liner'));
  }
  rib(-3.93,3.93,head,head+.19,.074,.374,midnight,silver);
  rib(-4.13,4.13,second-.212,second-.117,.021,.174,slate,silver);
  rib(2.79,3.59,sill+1.75,sill+2.027,.124,.228,slate);
  k.nameplate(west,m+3.224,sill+1.704,.293,.365,'308');

  // The projecting roof clears the pavement. All columns are on
  // the building side of the pedestrian way, inside the fascia line.
  const top=grade+4.27,low=top-.807,reach=3.48;
  rib(-4.24,4.24,low+.061,top-.048,.078,reach-.09,slate,zinc,midnight);
  rib(-4.31,4.31,low,top,reach-.164,reach,zinc,silver,charcoal);
  panel(4.31,-4.31,low,top,reach-.164,slate);
  solid(-4.24,4.24,.065,reach,low,top,0);
  k.nameplate(west,m,low+.112,reach+.047,.581,'랜드마크타워');
  for(const t of [-2.572,2.572])panel(t-.501,t+.501,low+.368,low+.427,reach+.016,k.uv('liner'));
  for(let i=-5;i<=5;i++){
    const u=i*.71;
    west.cap(m+u-.208,m+u+.208,low+.04,reach-.2,.41,oak);
    west.cap(m+u-.069,m+u+.069,low+.025,reach-.49,.82,k.uv('light'));
  }
  k.detail(()=>{
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const u=s*(3.46+i*.158);
        rib(u-.026,u+.026,low+.103,top-.104,reach-.025,reach+.065,silver);
      }
    }
  });
  return porch;
}

// Match the retail outline and cast the roof surfaces from the same
// joints as their sides. A positive offset steps out from the glass.
function band(k,plan,y,h,d,color,top,under=charcoal){
  const rim=offset(plan,d);
  const p=([x,z],y)=>[x,y,z];
  for(const [i,w] of k.sides(rim).entries()){
    const j=(i+1)%plan.length;
    const a=plan[i],b=plan[j],u=rim[i],v=rim[j];
    w.surface(0,w.length,y,h,0,color);
    k.face([p(a,h),p(b,h),p(v,h),p(u,h)],top);
    k.face([p(a,y),p(u,y),p(v,y),p(b,y)],under);
  }
}

// Open the street side in a shallow curve. Endpoints and sag are
// estimates. Eight equal chords keep the typical floor near 1,331 m².
function plate(setback=0,inset=0){
  const edge=i=>-19.788+inset-1.58*i*(8-i)/16;
  const plan=[[edge(0),north],[east-setback,north],[east-setback,south]];
  for(let i=0;i<8;i++)plan.push([edge(i),south-(south-north)*i/8]);
  return plan;
}

function shopWindows(k,sides){
  for(const [i,w] of sides.entries()){
    const cols=Math.round(w.length/2.16);
    const skip=t=>i===1 && Math.abs(t-w.length*.5-7.45)<4.29;
    for(let j=0;j<cols;j++){
      const a=j*w.length/cols,b=(j+1)*w.length/cols;
      const level=t=>k.grade(w.p(t,0,.11));
      const y=level(a),h=level(b);
      const foot=(t,Y)=>w.p(t,Y,.086);
      k.face([foot(a,y-.31),foot(a,y+.33),foot(b,h+.33),foot(b,h-.31)],stone);
      if(j&&!skip(a)){
        w.extrusion(a-.067,a+.067,y-.37,second-.197,.042,.115,zinc,silver);
        k.detail(()=>w.surface(a-.024,a+.024,y+.39,second-.255,.133,silver));
      }
      if(!skip((a+b)/2)){
        w.surface(a+.06,b-.06,y+.385,y+.484,.104,midnight);
        k.detail(()=>{
          const m=(a+b)/2;
          w.surface(m-.03,m+.03,level(m)+.38,second-.27,.091,slate);
          w.surface(a+.11,b-.11,y+.527,y+.574,.109,k.uv('liner'));
        });
      }
    }
    w.surface(0,w.length,second-.531,second-.475,.102,zinc);
    w.surface(0,w.length,second-.446,second-.291,.103,midnight);
  }
}

function arcade(k,west){
  // A steel beam supports the projecting edge of the upper offices.
  // Each pier bears on the local paving. The two by the entrance also
  // pass through the low canopy, clear of the lift activation zone.
  const beam=[-24.108,-19.52,north+.034,south-.034];
  const top=third+.018,low=top-.524;
  const girders=k.box(beam,low,top,slate,silver);
  const edge=girders[3];
  edge.extrusion(0,edge.length,low+.105,top-.08,0,.11,midnight,zinc);
  edge.surface(.26,edge.length-.26,low+.15,low+.235,.126,k.uv('liner'));
  const m=west.length/2+7.45;
  for(const t of [1.63,7.06,11.63,m-3.78,m+3.78,32.19]){
    const [x,,z]=west.p(t,0,1.4),floor=k.grade([x,0,z]);
    const ring=k.circle(x,z,.282,12);
    k.volume(ring,floor-.51,low);
    for(const [j,w] of k.sides(ring).entries()){
      w.surface(0,w.length,floor-.41,low+.035,0,[zinc,silver,silver,0xc7d2d4][j%4]);
    }
    for(const [y,h,r] of [[floor-.36,floor+.34,.357],[low-.35,low+.009,.343]]){
      const collar=k.circle(x,z,r,12);
      for(const w of k.sides(collar))w.surface(0,w.length,y,h,0,slate);
      if(h<low)k.roof(collar,h,silver);
      else for(const [i,p] of collar.entries()){
        const j=(i+1)%collar.length;
        k.face([p,collar[j],ring[j],ring[i]].map(([a,b])=>[a,y,b]),zinc);
      }
    }
    k.detail(()=>{
      const u=z-(south-.034);
      edge.cap(-u-.224,-u+.224,low-.026,-.88,-2.43,k.uv('light'));
    });
  }
}

function baseFloors(k,site,coll){
  const skin=shopfront(k,site,second,{cornice:path=>band(k,path,second-.23,second,.071,slate,silver)});
  coll.push({...skin,lift:false});
  const sides=k.sides(skin.pts);
  const porch=entrance(k,sides[1]);
  shopWindows(k,sides);
  arcade(k,sides[1]);
  // Floor two recedes 2.04 m on the road side below the typical plate.
  const plan=plate(0,2.041);
  for(const [i,w] of k.tier(plan,second,third,stone).entries()){
    const len=w.length,bays=i>=3?2:Math.round(len/2.36);
    for(let j=0;j<bays;j++){
      const u=j*len/bays,v=(j+1)*len/bays,a=(i*2+j)%12;
      w.surface(u,v,second,third,0,k.uv('lobby',a/12,(a+1)/12,.499,0));
      w.extrusion(u+.02,u+.127,second+.027,third-.047,0,.16,zinc,silver);
    }
    w.surface(0,len,second+.62,second+.73,.044,silver);
    w.surface(0,len,third-.69,third-.61,.063,slate);
  }
  for(const w of sides)k.edge(w,.258,w.length-.258,second,.945);
  k.proxy([-22.22,21.67,-16.6,16.94],second,third,zinc);
  return porch;
}

function curtain(k,w,a,b,f,g,bays,col,street=false){
  const y=level(f),h=level(g);
  w.surface(a,b,y,h,0,k.uv('office',col/32,(col+bays)/32,(31-f)/34,(31-g)/34));
  const pitch=(b-a)/bays;
  for(let j=0;j<bays;j++){
    const l=a+j*pitch+.021;
    const major=(j+col)%4===0;
    const d=major?.252:street?.177:.127;
    const width=major?.206:street?.109:.084;
    w.extrusion(l,l+width,y+.018,h-.018,0,d,major?midnight:zinc,silver,slate);
    if(major||street){
      const c=l+width*.5;
      w.surface(c-.028,c+.028,y+.072,h-.084,d+.017,major?silver:slate);
      k.detail(()=>{
        for(let n=f+1;n<g;n+=2){
          const t=level(n);
          w.surface(l+.009,l+width-.009,t-.78,t-.34,d+.034,major?zinc:silver);
        }
      });
    }
  }
}

// The register gives a 136.6 m² fire services room on floor eight.
// Put the intake on the service elevation, inside a deep metal reveal.
function intake(k,w){
  const a=w.length-13.76,b=w.length-.66;
  const y=level(8)+.43,h=level(9)-.51;
  w.extrusion(a,b,y,h,0,.305,midnight,zinc);
  w.surface(a+.106,b-.106,y+.126,h-.126,.329,k.uv('vent'));
  for(let j=0;j<=4;j++){
    const t=a+.024+(b-a-.19)*j/4;
    w.extrusion(t,t+.142,y+.011,h-.014,.28,.414,slate,silver);
  }
  k.detail(()=>{
    for(let j=1;j<=10;j++){
      const u=y+(h-y)*j/11;
      w.extrusion(a+.014,b-.014,u-.05,u+.05,.303,.392,zinc,silver,slate);
    }
  });
}

function turnback(k,side,cut){
  const y=level(18),h=level(21),u=-3.55-north,v=u+7.5;
  // The reduced plates on floors 18 through 20 leave a 22.5 m²
  // opening. Its placement to the east is an estimate.
  curtain(k,side,0,u,18,21,7,0);
  curtain(k,side,v,side.length,18,21,7,13);
  for(const [i,w] of cut.slice(2,5).entries()){
    const l=w.length;
    if(i===1){
      curtain(k,w,0,l,18,21,5,7);
      w.surface(.173,l-.033,y+.1,level(19)-.24,.024,k.uv('lobby',0,.41,.492,.01));
    }else w.surface(0,l,y,h,0,k.uv('reveal'));
  }
  for(const [a,b] of [[u-.319,u],[v,v+.319]]){
    side.extrusion(a,b,y-.224,h+.17,0,.45,silver,zinc);
  }
  side.extrusion(u,v,y-.224,y,0,.45,silver,stone);
  side.extrusion(u,v,h,h+.17,0,.45,silver,zinc,oak);
  side.cap(u+.41,v-.41,h-.016,-.56,-.733,k.uv('light'));
  side.cap(u+.41,v-.41,h-.016,-2.29,-2.463,k.uv('light'));
  k.edge(side,u+.035,v-.035,y,1.04);
  side.surface(u+.096,v-.096,y+.19,y+.92,.056,midnight);
  for(const z of [-2.48,2.88])k.garden([18.04,19.92,z-.78,z+.78],y);
}

function offices(k){
  const plan=plate(),cap=plate(3.374);
  const notch=[plan[0],plan[1],[east,-3.55],[east-3,-3.55],
    [east-3,3.95],[east,3.95],...plan.slice(2)];
  const walls=k.tier(plan,third,level(18),stone);
  const cut=k.tier(notch,level(18),level(21),slate);
  k.tier(plan,level(21),level(23),stone);
  const upper=k.tier(cap,level(23),deck,0x858f96);
  const service=walls[1];
  curtain(k,service,0,service.length,3,18,20,2);
  intake(k,service);
  turnback(k,service,cut);
  curtain(k,service,0,service.length,21,23,20,2);
  curtain(k,upper[1],0,upper[1].length,23,24,20,2);
  for(const i of [0,2]){
    const w=walls[i],v=upper[i];
    curtain(k,w,0,w.length,3,23,24,i+1);
    curtain(k,v,0,v.length,23,24,22,i+1);
    const a=i===0?w.length-3.36:0;
    k.edge(w,a+.015,a+3.169,level(23),1.03);
  }
  k.edge(service,.298,service.length-.298,level(23),1.03);
  // The street glazing shares one continuous reflection across all
  // eight changes of direction, including the top floor.
  for(const [i,w] of walls.slice(3).entries()){
    curtain(k,w,0,w.length,3,24,3,3*i+4,true);
  }
  for(let f=3;f<=24;f++){
    const ring=f===24?cap:f===19||f===20?notch:plan;
    const y=level(f),deep=f===3||f===24||f===18||f===21||f===23;
    const low=f===3?y+.046:y-(deep?.38:.215);
    const high=f===24?y:y+(deep?.185:.069);
    const d=deep?.354:.214;
    band(k,ring,low,high,d,deep?slate:midnight,silver);
    const trim=k.sides(offset(ring,d+.019));
    for(const [i,w] of trim.entries()){
      const m=w.length;
      if(deep&&i>=trim.length-8){
        w.surface(.082,m-.082,high-.097,high-.047,0,k.uv('liner'));
      }else k.detail(()=>w.surface(.027,m-.027,high-.071,high-.016,0,zinc));
    }
  }
  k.proxy([-20.83,east,north,south],third,level(23),0x537285);
  k.proxy([-20.83,east-3.374,north,south],level(23),deck,slate);
}

function crown(k,h){
  // Use the same mitres for the parapet and its collision. This keeps
  // the seams along the bowed frontage closed when viewed from below.
  const roof=plate(3.374),outer=offset(roof,.044),inner=offset(roof,-.25);
  const back=k.sides(inner),top=deck+1.014;
  const crest=([x,z])=>[x,top,z];
  for(const [i,w] of k.sides(outer).entries()){
    const j=(i+1)%roof.length;
    w.surface(0,w.length,deck,top,0,zinc);
    back[i].surface(back[i].length,0,deck,top,0,stone);
    k.face([outer[i],inner[i],inner[j],outer[j]].map(crest),cream);
    k.volume([outer[i],outer[j],inner[j],inner[i]],deck-.08,top);
  }
  const lift=[-2.4,13.16,-7.56,7.62];
  const landing=k.rect(...lift),exits=k.sides(landing);
  k.volume(landing,deck,h);
  for(const w of exits)w.surface(0,w.length,deck,h,0,slate);
  // Set the paving and the stair approach flush into the arrival
  // surface. No overlaid faces or lip above the lift destination.
  const xs=[-2.4,.12,2.76,5.38,7.96,10.55,13.16];
  const zs=[-7.56,-4.91,-2.29,.03,2.57,3.69,3.78,5.86,5.95,7.62];
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const color=(j===6||j===8)&&i<=3?brass:j===7&&i<=3?cream:
      (i+j)%2?0xadb5b2:0xb8bebb;
    k.roof(k.rect(xs[i-1],xs[i],zs[j-1],zs[j]),h,color);
  }
  k.proxy(lift,deck,h,slate);
  for(const [i,w] of exits.entries()){
    // Stop before the top nosing and leave both side guards clear.
    const runs=i===3?[[0,1.23],[4.37,w.length]]:[[0,w.length]];
    for(const [a,b] of runs){
      w.extrusion(a,b,h-.273,h-.032,0,.143,zinc,silver,charcoal);
      if(b-a<2)continue;
      w.surface(a+.296,b-.296,deck+.58,h-.61,.031,k.uv('vent'));
      for(let j=0;j<=6;j++){
        const t=a+.19+j*(b-a-.51)/6;
        w.extrusion(t,t+.113,deck+.25,h-.346,0,.118,midnight,zinc);
      }
      w.surface(a+.41,b-.41,h-.18,h-.099,.159,k.uv('liner'));
    }
  }
  roofStairs(k,[-2.4,4.82],[-1,0],deck,h);
  for(let j=0;j<8;j++){
    const side=back[j+3],c=side.length*.5;
    side.surface(c+.39,c-.39,deck+.225,deck+.278,-.023,k.uv('light'));
  }
  k.detail(()=>{
    // Flush drainage grilles along the inside of the service parapet.
    for(const x of [-6.8,14.32])for(const z of [-12.54,12.54]){
      k.block(x-.33,x+.33,z-.74,z+.74,deck-.022,deck+.035,slate,charcoal);
      const rim=k.strip([x-.314,z+.706],[x+.314,z+.706]);
      for(let j=0;j<10;j++){
        const t=j*.14;
        rim.cap(0,.628,deck+.048,t,t+.044,zinc);
      }
    }
  });
  // Keep the route to the Gangnam-daero parapet open around both
  // seating bays. The roof equipment and benches are approximations.
  for(const sign of [-1,1]){
    const z=sign*11.78;
    k.plant(5,z,8.4,4.24,deck,2.17);
    k.volume(k.rect(.8,9.2,z-2.12,z+2.12),deck,deck+2.17);
    k.garden([-16.4,-9.4,z-.67,z+.67],deck);
    const t=z-sign*1.12;
    k.box([-16.4,-9.4,t-.34,t+.34],deck,deck+.462,slate,oak);
    k.detail(()=>{
      for(let j=0;j<4;j++){
        const a=t-.306+j*.16;
        k.block(-16.36,-9.44,a,a+.134,deck+.45,deck+.492,oak,0xc19968);
      }
    });
    const end=k.box([10.76,13.24,z-1.8,z+1.8],deck,deck+1.63,zinc,silver);
    for(const w of end){
      w.surface(.16,w.length-.16,deck+.28,deck+1.31,.025,k.uv('vent'));
    }
  }
  return [5.38,.03];
}

export async function gangnamLandmarkTower(site){
  const mesh=officeKit({...site,encodeAtlas:splitPalette,blueGlass:false,joinLetters:true,strokeRadius:.5,
    letters:{
      3:'21 71 82 89 7a 2a/35 75',
      8:'22 31 71 82 89 7a 3a 29 22/35 75',
      랜:'11 41 43 13 15 45/61 66/91 96/74 84/28 2a 9a',
      드:'91 11 16 96/19 99',
      마:'12 52 59 19 12/71 7a/85 95',
      크:'11 91 97/14 84/1a 9a',
      타:'51 11 19 59/25 55/71 7a/85 95',
      워:'21 51 62 64 55 25 14 12 21/17 67/48 4a/81 8a/69 79',
    }});
  const coll=[],far=[],walls=[];
  const c=Math.cos(site.ry),s=Math.sin(site.ry);
  const world=([x,,z])=>[site.x+c*x+s*z,site.z+c*z-s*x];
  const base=site.ground(site.x,site.z);
  const grade=p=>site.ground(...world(p))-base;
  const k={...mesh,...roofTerraces(mesh,coll,far,walls),world,grade};
  const porch=baseFloors(k,site,coll);
  offices(k);
  const landing=crown(k,site.h);
  const stops=coll.filter(b=>b.h===site.h);
  assert.equal(stops.length,1);
  assert.equal(Math.max(...coll.map(b=>b.h)),site.h);
  stops[0].lift=0;
  return {asset:await mesh.finish(),coll,far,walls,porch,landing};
}
