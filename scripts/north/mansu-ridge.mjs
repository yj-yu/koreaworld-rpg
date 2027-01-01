// Two sculptures on the ridge above the Taedong. Profiles are measured
// against published heights. Depth, unseen surfaces and grading are estimates.
import { PI, TAU, cos, sin, hypot, abs, max, min, tint, mix, add, scale, diff } from './model-kit.mjs';
import { shell, profile, oval, sweep, line, flap, burnish } from './bronze.mjs';

const sides=[-1,1], patina=0x6d796f, shade=0x475551, recess=0x343e36, glint=0x93947d;
const marble=0xd4d1bc, pale=0xe4e0d2, ash=0xb6b5a7, edge=0x97988f;
const rand=i=>.5+.5*sin(i*85.3+sin(i*5.7)*4);

// Transverse sections run tail to nose. The angle can displace the surface
// so the shoulder blade, rib cage and muzzle retain their own planes.
function along(m,c,knots,detail,warp) {
  const n=detail??(m.near?20:10);
  shell(m,knots.map(([x,y,z,h,d])=>Array.from({length:n},(_,j)=>{
    const a=TAU*j/n,p=[x,y-h*sin(a),z+d*cos(a)];
    return warp?warp(p,a):p;
  })),c);
}
function horse(m) {
  const hi=m.near;
  along(m,patina,[
    [-.34,35.9,0,.05,.04],[-.16,35.73,0,.72,.61],[.21,35.6,0,1.14,.93],
    [.6,35.59,0,1.29,1.19],[1.32,35.51,0,1.48,1.27],[1.96,35.6,0,1.39,1.14],
    [2.45,35.78,0,1.19,1.1],[3.13,35.87,0,1.25,1.24],[4.01,36.19,0,1.45,1.34],
    [4.81,36.64,0,1.53,1.35],[5.57,37.02,0,1.45,1.24],[6.31,37.46,0,1.24,1.1],
    [6.83,37.53,0,.79,.87],[7.12,37.38,0,.28,.46],[7.2,37.42,0,.01,.01]
  ],hi?30:12,([x,y,z])=>{
    const ridge=(u,v)=>Math.exp(-(((x-u)/.27)**2+((y-v)/.83)**2));
    return [x,y,z*(1+.092*ridge(6-.44*(y-37),37)+.047*ridge(1.5+.48*(y-35),35))];
  });
  profile(m,patina,[
    [36.88,5.4,0,.95,.87],[37.55,5.85,0,1.32,1.09],[38.22,6.14,0,1.21,.99],
    [39.1,6.55,0,1.09,.82],[40.12,6.93,0,.91,.72],[40.8,7.33,0,.82,.61],
    [41.39,7.7,0,.71,.6],[41.95,8.09,0,.57,.48],[42.24,8.38,0,.23,.25]
  ]);
  along(m,patina,[
    [7.34,41.31,0,.2,.23],[7.67,41.5,0,.63,.59],[8.02,41.56,0,.77,.68],
    [8.48,41.59,0,.78,.68],[8.9,41.72,0,.63,.58],[9.26,41.85,0,.54,.53],
    [9.62,41.96,0,.42,.49],[9.94,42.02,0,.39,.43],[10.13,42.02,0,.43,.5],
    [10.36,41.94,0,.35,.47],[10.51,41.87,0,.2,.36],[10.55,41.82,0,.01,.13]
  ]);
  // Two halves of the open jaw, a dark palate and a narrow bright lower lip.
  along(m,shade,[[8.11,41.32,0,.3,.48],[8.55,41.11,0,.45,.58],[9.03,41.15,0,.34,.43],
    [9.64,41.38,0,.21,.35],[9.85,41.44,0,.21,.34],[10.17,41.23,0,.2,.32],
    [10.38,41.23,0,.075,.22],[10.4,41.25,0,.015,.13]],hi?14:8);
  along(m,recess,[[9.55,41.54,0,.14,.28],[9.94,41.58,0,.087,.34],[10.31,41.67,0,.029,.33]],8);
  for(const s of sides){
    const z=x=>x*s;
    oval(m,patina,8.49,41.25,z(.39),.64,.61,.33,hi?14:7,hi?10:4);
    sweep(m,shade,[[8.23,42.12,z(.31),.184],[7.98,42.35,z(.34),.155,.13],
      [7.65,42.43,z(.36),.131,.086],[7.33,42.4,z(.4),.018]],hi?10:5);
    oval(m,recess,10.15,42.13,z(.472),.125,.09,.051,8,5);
    oval(m,recess,9,42.1,z(.54),.119,.09,.046,8,4);
    if(!hi)continue;
    line(m,glint,.036,[[10,42.1,z(.482)],[10.01,42.2,z(.47)],[10.14,42.27,z(.466)],
      [10.26,42.22,z(.449)],[10.25,42.1,z(.46)],[10.13,42.045,z(.49)]]);
    sweep(m,glint,[[8.66,42.17,z(.48),.039],[8.81,42.22,z(.535),.08],
      [9.02,42.22,z(.555),.079],[9.17,42.14,z(.516),.018]]);
    oval(m,glint,9.04,42.124,z(.584),.031,.024,.015,7,4);
    line(m,recess,.039,[[8.84,42.09,z(.56)],[9,42.02,z(.56)],[9.17,42.08,z(.53)]]);
    sweep(m,patina,[[8.85,41.05,z(.54),.059],[9.23,41.29,z(.48),.087],
      [9.66,41.51,z(.43),.065],[10.05,41.65,z(.385),.021]]);
    line(m,glint,.027,[[9.92,41.4,z(.326)],[10.19,41.34,z(.34)],[10.35,41.3,z(.22)]]);
    sweep(m,shade,[[6.06,37.97,z(.91),.042],[6.75,39.25,z(.79),.097],
      [7.19,40.48,z(.672),.081],[7.93,41.4,z(.568),.04]]);
  }
  // Lock by lock, the swept mane gets shorter toward the ears.
  const n=hi?17:8;
  for(let i=0;i<n;i++){
    const u=i/n,x=5.51+2.27*u-.33*sin(u*PI),y=38.31+3.97*u;
    const w=.86-.59*u;
    sweep(m,tint(shade,1+.29*rand(i)),[[x+.37,y+.03,0,.3,.3],[x-.1,y+.03,0,.36,.3],
      [x-w*.87,y-.17+rand(3*i)*.14,0,hi?.185:.29,.18],[x-w-.19,y-.32,0,.018]],
      hi?8:5);
    if(hi)for(const s of sides)line(m,patina,.041,[[x+.2,y+.23,s*.225],[x-.16,y+.19,s*.26],
      [x-.8*w,y+.024,s*.208],[x-w-.08,y-.15,s*.078]]);
  }
  legs(m);
  tail(m);
  for(const s of sides)wing(m,s);
}

function legs(m) {
  const n=m.near?14:7;
  for(const s of sides){
    const z=s*.88,a=s>0?0:.35,b=s>0?0:.53;
    // Hoof wall and dark sole sit square to the pastern, not to the ground.
    const hoof=(x,y,z,tilt)=>{
      const P=(u,h)=>[x-u*cos(tilt)-h*sin(tilt),y-u*sin(tilt)+h*cos(tilt),z];
      sweep(m,recess,[[...P(-.06,0),.22],[...P(.04,0),.36,.34],[...P(.29,.02),.41,.39],
        [...P(.54,-.043),.47,.44],[...P(.57,-.05),.45,.44]],n);
      if(m.near){
        sweep(m,shade,[[...P(-.04,0),.29],[...P(.02,0),.378],[...P(.108,0),.375]],n);
        sweep(m,patina,[[...P(.497,-.043),.479,.445],[...P(.55,-.052),.475,.445]],n);
      }
    };
    // Shoulder, elbow, lifted knee, folded cannon and fetlock.
    sweep(m,patina,[[5.38,38.68,z*.46,.62,.66],[5.92,38.07,z*.79,.79,.72],
      [6.45,37.61,z*.89,.71,.63],[6.84,37.12,z,.54,.55],[6.74,36.63,z,.53,.51],
      [6.75,36.4,z,.48,.51],[7.21,36.53-b*.22,z,.49,.42],[7.67+a*.4,36.7-b*.5,z,.37,.34],
      [8.39+a,36.99-b,z,.309,.29],[8.74+a,37.01-b,z,.395,.38],[8.97+a,36.76-b,z,.31],
      [8.83+a,36.42-b,z,.245],[8.42+a,35.79-b,z,.204,.223],[8.21+a,35.36-b,z,.216],
      [8.08+a,35.2-b,z,.321,.295],[7.79+a,35.165-b,z,.236],[7.5+a,35.12-b,z,.256]],n);
    hoof(7.47+a,35.105-b,z,.26);
    // Rump narrows into the long line from hock to the rear shoe.
    sweep(m,patina,[[1.59,36.53,z*.78,.63,.54],[1.03,36.01,z*.77,1.06,.8],
      [.92,35.25,z*.79,1.01,.81],[1.25,34.57,z*.81,.773,.62],
      [1.48,33.98,z*.78,.679,.55],[1.31,33.53,z*.75,.52,.46],
      [.63,33.05+a*.6,z*.75,.61,.475],[-.19,32.68+a,z*.77,.44,.404],
      [-.77,32.56+a,z*.78,.39,.344],[-1.02,32.44+a,z*.83,.425,.343],
      [-1.17,32.16+a,z*.82,.36,.31],[-1.57,31.58+a,z*.77,.264,.238],
      [-1.95,31.1+a,z*.74,.222,.2],[-2.11,30.92+a,z*.74,.31,.305],
      [-2.07,30.69+a,z*.74,.278,.26],[-2.2,30.39+a,z*.73,.24]],n);
    hoof(-2.19,30.39+a,z*.73,1.05);
    if(!m.near)continue;
    for(const [x,y,l,w] of [[6.83,36.81,z*1.33,.32],[1.21,34.97,z*1.458,.47]]){
      sweep(m,tint(patina,1.03),[[x-.9,y+1.15,l*.804,.041],[x-.34,y+.68,l,.19,.13],
        [x,y+.18,l,w*.39,.18],[x+.03,y-.12,l*.93,.058]]);
    }
    line(m,shade,.056,[[8.92+a,36.56-b,z*1.21],[8.48+a,35.86-b,z*1.22],[8.13+a,35.32-b,z*1.27]]);
    line(m,shade,.063,[[-1.05,32.27+a,z*1.2],[-1.46,31.6+a,z*1.04],[-2.05,30.96+a,z*1.02]]);
  }
}

function tail(m) {
  const shape=[[.29,36.35],[-.31,36.14],[-1.1,35.52],[-1.66,35.09],
    [-2.46,34.99],[-3.08,35.05],[-3.8,34.88],[-4.49,34.92],[-5.13,35.03],[-5.49,34.97]];
  const lock=(j,n)=>shape.map(([x,y],i)=>{
    const r=.32+.152*sin(PI*i/10),a=TAU*j/n+.28*sin(1.35*i);
    const rad=n===1?(i===9?.022:r):(.138+.044*cos(.69*j))*(i===9?.11:1);
    return [x+(i===9?.41*rand(j):0),y+(n===1?0:.81*r*cos(a)),
      .18*sin(i*.757)+(n===1?0:.872*r*sin(a)),rad,rad*.91];
  });
  sweep(m,shade,lock(0,1),m.near?12:7);
  const n=m.near?13:4;
  for(let j=0;j<n;j++)sweep(m,tint(patina,.82+.24*rand(j)),lock(j,n),m.near?7:4);
}

// The wings have an arched leading edge with two overlapping fans of
// flight feathers. Each feather has a convex top and a separate underside.
function wing(m,s) {
  const hi=m.near;
  const trace=(t,u)=>{
    const x=5.49-5.39*t;
    return [x-u*(3.31-2.15*t),37.72-1.41*t+.161*sin(t*PI)-.35*u,
      s*(.97+5.05*t-.84*u*(1-t))];
  };
  const loop=(t,n=16)=>Array.from({length:n},(_,i)=>{
    const a=TAU*i/n;
    return add(trace(t,(1-cos(a))*.5),[0,-s*sin(a)*(.32-.202*t),0]);
  });
  shell(m,Array.from({length:hi?13:6},(_,i)=>loop(i/(hi?12:5),hi?24:10)),shade);
  line(m,glint,.12,Array.from({length:10},(_,i)=>trace(i/9,0)),hi?10:6);
  const n=hi?16:9;
  for(let i=0;i<n;i++){
    const t=i/(n-1),q=trace(t,.82);
    const P=(a,b=0)=>add(mix(trace(t,.09),q,a),[(-1.22+.16*t)*a*a,b-.15*sin(PI*a),s*(.51+.45*t)*a]);
    const w=hi?.283:.454;
    const f=[0,.22,.59,.88,1,1.047].map((a,j)=>{
      const d=[.49,1,.98,1,.62,.048][j]*w, h=.118*(1.36-.65*a);
      return Array.from({length:hi?10:6},(_,k)=>{
        const u=TAU*k/(hi?10:6);
        return add(P(a),[.13*d*cos(u),s*h*sin(u),s*d*cos(u)]);
      });
    });
    shell(m,f,tint(patina,.83+rand(i)*.204));
    if(!hi)continue;
    for(const sign of sides)line(m,glint,.023,[P(.23,.126*sign),P(.63,.13*sign),P(.97,.08*sign)]);
    const point=trace(t,.08);
    sweep(m,patina,[[...point,.144],[...add(point,[-.67,.051,s*.19]),.252,.194],
      [...add(point,[-1.29,-.021,s*.22]),.227,.151],[...add(point,[-1.54,-.082,s*.24]),.052]],6);
  }
  oval(m,patina,5.47,37.33,s*1.07,.5,.46,.37,hi?14:8,hi?9:4);
}

function riderHead(m,x,y,z,scarf) {
  const near=m.near;
  const knot=(h,u,w,d)=>[y+h,x+u,z,w,d];
  profile(m,patina,[
    knot(-.81,-.26,.29,.31),knot(-.45,-.12,.26,.24),knot(-.37,.032,.29,.28),
    knot(-.31,.05,.39,.31),knot(-.13,.065,.44,.365),knot(.02,.01,.459,.396),
    knot(.14,0,.469,.394),knot(.33,-.09,.378,.36),knot(.41,-.14,.294,.252)
  ],near?22:9);
  sweep(m,glint,[[x+.418,y-.021,z,.063],[x+.56,y-.095,z,.071],
    [x+.543,y-.153,z,.103],[x+.412,y-.156,z,.102]],near?9:4);
  for(const s of sides){
    oval(m,patina,x-.16,y-.038,z+.356*s,.1,.149,.069,7,5);
    if(!near)continue;
    const v=z+s*.17;
    sweep(m,shade,[[x+.462,y+.015,z+s*.073,.023],[x+.451,y+.021,v,.035],
      [x+.383,y+.031,z+s*.264,.024]],6);
    sweep(m,glint,[[x+.448,y+.072,z+s*.047,.036],[x+.434,y+.094,v,.062],
      [x+.352,y+.075,z+s*.284,.031]],7);
    oval(m,recess,x+.459,y,z+s*.158,.022,.026,.04,8,4);
    oval(m,patina,x+.366,y-.116,z+s*.186,.097,.081,.122,8,5);
  }
  if(near)for(const [dy,w,c] of [[-.207,.036,glint],[-.238,.019,shade],[-.256,.031,patina]])
    line(m,c,w,[[x+.427,y+dy,z-.145],[x+.487,y+dy,z],[x+.427,y+dy,z+.145]]);
  if(scarf){
    // Knotted cloth streams behind the second figure's head.
    profile(m,glint,[knot(-.367,-.254,.318,.312),knot(-.173,-.187,.423,.445),
      knot(.141,-.04,.52,.432),knot(.37,-.045,.43,.349),knot(.523,-.102,.187,.22),knot(.55,-.1,.02,.024)]);
    for(const s of sides) {
      sweep(m,patina,[[x+.162,y+.389,z+s*.18,.09],[x-.029,y+.185,z+s*.431,.071],
        [x-.36,y-.098,z+s*.367,.139],[x-.654,y-.119,z+s*.117,.112]],near?8:4);
      sweep(m,shade,[[x-.5,y-.04,z,.195],[x-.772,y-.107,z+s*.11,.216],
        [x-1.046,y+.054,z+s*.08,.213,.142],[x-1.246,y+.013,z+s*.155,.033]],near?9:5);
    }
  }else{
    profile(m,shade,[knot(-.29,-.303,.192,.277),knot(-.034,-.17,.34,.409),
      knot(.142,-.034,.51,.41),knot(.359,-.05,.442,.39),knot(.57,-.157,.24,.282),knot(.61,-.177,.034,.066)]);
    if(near)for(let j=-3;j<=3;j++){
      const d=j*.106;
      sweep(m,tint(patina,.87+rand(j)*.24),[[x+.404,y+.263,z+d*.72,.068],
        [x+.218,y+.46,z+d,.105],[x-.162,y+.54,z+d,.108],[x-.476,y+.395,z+d*.9,.053]],6);
    }
  }
}
function riders(m) {
  const hi=m.near,n=hi?13:7;
  // The rider's boots and knees close around the withers either side of the wings.
  for(const s of sides){
    sweep(m,shade,[[4.26,37.93,0,.72],[4.41,37.84,s*.58,.526],
      [4.66,37.413,s*1.136,.36],[4.37,36.794,s*1.297,.296],[4.243,36.17,s*1.376,.226],
      [4.23,35.975,s*1.39,.23],[4.655,35.946,s*1.397,.19],[4.825,35.957,s*1.395,.079]],n);
    sweep(m,shade,[[2.893,37.56,s*.37,.548],[2.844,37.29,s*.955,.476],
      [2.927,36.7,s*1.11,.363],[2.637,35.93,s*1.245,.268],[2.636,35.63,s*1.29,.195],
      [3.101,35.591,s*1.311,.173]],n);
  }
  profile(m,patina,[
    [37.28,4.35,0,.68,.85],[37.99,4.32,0,.68,.74],[38.57,4.3,0,.574,.651],
    [38.83,4.34,0,.492,.614],[39.22,4.29,0,.59,.712],[39.81,4.316,0,.634,.884],
    [40.55,4.54,0,.7,.986],[41.065,4.698,0,.548,.926],[41.43,4.863,0,.371,.419]
  ],hi?20:10);
  profile(m,shade,[[38.707,4.35,0,.575,.684],[38.876,4.35,0,.573,.679]]);
  riderHead(m,5.269,42.066,.028,false);
  // The raised right arm, a clenched hand and the folded letter.
  sweep(m,patina,[[4.26,40.41,.575,.467],[4.207,41.008,.66,.474],
    [4.43,41.643,.706,.392],[4.697,42.128,.691,.339],[4.987,42.667,.647,.315],
    [5.264,43.043,.622,.279],[5.436,43.589,.64,.269],[5.705,44.318,.599,.218],
    [5.658,44.668,.601,.194],[5.641,44.835,.594,.261]],n);
  sweep(m,glint,[[5.622,44.66,.6,.17],[5.578,44.862,.61,.27],
    [5.54,45.006,.6,.242],[5.52,45.065,.604,.112]],n);
  if(hi)for(let j=0;j<4;j++){
    const x=5.447+j*.102;
    sweep(m,patina,[[x,44.85,.786,.06],[x-.031,44.971,.828,.066],
      [x-.048,45.06,.74,.059],[x-.042,45.055,.628,.052]],7);
  }
  for(let j=0;j<3;j++){
    const x=5.344+j*.147;
    sweep(m,j===0?shade:j===1?glint:patina,[[x+.071,44.941,.604,.131,.094],
      [x+.048,45.35,.641,.148,.105],[x-.033,46-.021*j,.612,.153,.102]],hi?9:5);
  }
  // Other arm follows the neck line on the reverse face.
  sweep(m,shade,[[4.7,40.837,-.653,.38],[4.597,40.061,-.943,.357],
    [4.74,39.41,-.91,.298],[5.29,39.121,-.9,.263],[5.769,39.237,-.93,.23]],n);
  for(const s of sides){
    if(!hi)continue;
    line(m,glint,.044,[[5.02,41.241,s*.228],[5.238,40.668,s*.09],[4.889,39.603,s*.075],[4.83,38.85,s*.103]]);
    for(const h of [38.341,39.201,39.624,40.027,40.429])
      oval(m,glint,4.966+.29*(h-40),h,s*.131,.057,.055,.049,7,4);
    for(const [x,y,w] of [[4.11,39.11,.62],[4.184,39.402,.696],[4.628,42.149,.812],[5.096,42.869,.747]])
      sweep(m,glint,[[x-.254,y-.168,w*s,.031],[x,y,w*s,.077],[x+.235,y+.087,w*s,.019]],6);
  }
  // Gathered skirt, turned blouse and scarf.
  profile(m,patina,[
    [36.95,2.67,0,1.19,1.06],[37.6,2.82,0,1.1,1.12],[38.05,2.821,0,.868,1.01],
    [38.329,2.75,0,.71,.811],[38.916,2.73,0,.649,.724],[39.425,2.806,0,.722,.768],
    [39.963,2.962,0,.772,.853],[40.25,3.113,0,.54,.668],[40.491,3.321,0,.3,.315]
  ]);
  riderHead(m,3.528,40.909,0,true);
  for(const s of sides){
    sweep(m,glint,[[2.999,39.981,s*.59,.343],[3.538,39.459,s*.808,.321],
      [3.709,38.779,s*.953,.379],[3.272,38.379,s*1.219,.323],[2.899,38.132,s*1.263,.232]],n);
    sweep(m,shade,[[3.451,38.44,s*1.198,.351],[3.319,38.333,s*1.227,.363]],n);
    oval(m,patina,2.78,38.128,s*1.299,.287,.21,.187);
    if(!hi)continue;
    line(m,glint,.072,[[3.533,40.284,s*.286],[3.636,39.944,s*.37],[3.455,39.236,s*.316]]);
    for(let j=0;j<5;j++){
      const x=1.836+j*.338;
      sweep(m,tint(patina,1+.17*rand(j)),[[x-.22,37.105,s*.89,.116],
        [x,37.496,s*.986,.167],[x+.258,38.174,s*.837,.102],[x+.438,38.584,s*.601,.039]],6);
    }
  }
  sheaf(m);
}

function sheaf(m) {
  const n=m.near?25:8;
  // Seed heads spill down and back from the tied waist of the bundle.
  for(let j=0;j<n;j++){
    const a=j*TAU/n,d=sin(a),v=cos(a),k=rand(j),r=1.104+.294*v;
    const P=(x,y,s)=>[x,y+d*s,r+v*s*.44];
    const path=[P(3.37+k*.45,37.58+k*.08,.327),P(2.728,38.131,.247),
      P(1.793,38.672,.477),P(.986,38.981,.601),P(.538,39.021,.72),P(.187+.594*k,38.734,.701)];
    const w=m.near?.06:.123;
    sweep(m,tint(glint,.82+.19*k),path.map((p,i)=>[...p,i===5?w*.407:w]),5);
    const head=path.at(-1);
    sweep(m,tint(patina,.94+.36*k),[[...path[3],.059],[...path[4],.104],[...head,.1],
      [...add(head,[-.061,-.218,-.043]),.021]],5);
    if(m.near)for(let i=0;i<6;i++){
      const c=mix(path[4],head,i/6);
      sweep(m,i%2?glint:patina,[[...c,.035],[...add(c,[-.094,i%2?.11:-.105,.052]),.062],
        [...add(c,[-.161,i%2?.143:-.164,.043]),.012]],4);
    }
  }
  for(let j=0;j<3;j++)
    sweep(m,j===1?glint:shade,[[2.268+.109*j,38.38-j*.043,1.077,.414],
      [2.365+.115*j,38.336-j*.047,1.069,.414]],12);
}
function clouds(m){
  // Scrolls tie the belly and rear shoe to the raked granite cap.
  for(const s of sides){
    const u=(x,y,z=1)=>[x,y,s*z];
    profile(m,shade,[[31.3,3.63,s*.328,1.22,.8],[32.5,3.715,s*.386,1.16,.711],
      [33.2,4.011,s*.319,.812,.446],[34.329,4.233,s*.286,.806,.509],[35.097,4.515,s*.233,.48,.35]],m.near?14:7);
    for(const [x,y,r] of [[-1.21,30.13,.54],[-.1,30.43,.82],[.82,30.82,.887],[1.86,31.272,1.11],
      [2.913,31.768,1.401],[3.816,32.041,1.089],[3.907,33.282,.886]]){
      oval(m,shade,x,y,s*.45,r,.84*r,.647,m.near?14:7,m.near?7:4);
      const pts=[],n=m.near?25:12;
      for(let j=0;j<n;j++){
        const t=j/(n-1),a=t*PI*2.24-.328,d=(.108+.712*t)*r;
        pts.push([...u(x+cos(a)*d,y+sin(a)*d,.974+.117*sin(PI*t)),r*(.045+.109*t)]);
      }
      sweep(m,patina,pts,m.near?6:4);
    }
    line(m,shade,.121,[u(-3.4,28.89,1.69),u(.51,30.744,1.672),u(4.91,32.191,1.552)]);
  }
}
function bronzeGroup(m) {
  const start=m.data.length;
  clouds(m);
  horse(m);
  riders(m);
  burnish(m,start);
}

// Jointed granite. Four sides converge independently so that bed joints
// remain horizontal even when the courses are cut by a sloping top.
function veneer(m,p,q,d,c,cols,rows,seed=1) {
  const nx=m.near?cols:1,ny=m.near?rows:1;
  const x=diff(q,p);
  for(let j=0;j<ny;j++){
    const count=nx+(nx>2 && j%2?1:0);
    const point=(i,v)=>{
      const u=(i===0||i===count)?i/count:(i-(count>nx?.5:0))/nx;
      return add(add(p,scale(x,u)),scale(d,v/ny));
    };
    for(let i=0;i<count;i++){
      const col=m.near?tint(c,.923+.115*rand(i+j*13+seed)):c;
      m.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),col);
    }
  }
}
function landing(m,x,z,w,d,y,c=marble,low=-5) {
  m.box(x,z,w,d,low,y-.021,tint(c,.807));
  m.tread(x,z,w,d,y);
  veneer(m,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[0,0,-d],c,
    max(1,Math.round(w/1.18)),max(1,Math.round(d/.75)),x+z);
}
function step(m,x,z,w,d,y,low,top=marble) {
  m.box(x,z,w,d,low,y,ash,0,1,1,top);
  m.tread(x,z,w,d,y);
}
function plinth(m) {
  for(let i=0;i<3;i++)step(m,-.15,0,13.96-i*.895,10.713-i*.895,.168*(i+1),i?.168*i:-.03);
  m.box(-.15,0,11.39,8.469,.494,.756,edge);
  m.rect(-.15,0,11.39,8.469,.756);
  // The survey has a small projecting rib at the east end of the plinth.
  const bottom=[[-5.33,3.51],[4.56,3.51],[4.56,1.134],[6.436,1.134],
    [6.436,-1.47],[4.56,-1.47],[4.56,-3.79],[-5.33,-3.79]];
  const top=[[-3.326,1.657],[3.86,1.657],[3.86,.93],[4.56,.93],
    [4.56,-1.091],[3.86,-1.091],[3.86,-1.779],[-3.326,-1.779]];
  const cap=x=>30.304+.39*x;
  const pt=(i,y)=>{
    const t=min(1,max(0,(y-.756)/(cap(top[i][0])-.756)));
    const [x,z]=mix(bottom[i],top[i],t);
    return [x,y,z];
  };
  m.block(bottom,32.1);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const face=(y,u)=>{
      const p=mix(pt(i,y),pt(j,y),u);
      return p[1]<=cap(p[0])?p:mix(pt(i,cap(top[i][0])),pt(j,cap(top[j][0])),u);
    };
    const n=m.near?[14,3,3,4,3,3,14,10][i]:1;
    const h=m.near?.449:33;
    for(let k=0;.756+k*h<32.146;k++){
      const y=.756+k*h;
      for(let b=-(k%2)*.5;b<n;b++){
        const a=max(0,b/n),e=min((b+1)/n,1);
        const c=tint(marble,m.near?.895+.091*rand(b*9+k*31+i):.933);
        const p=face(y,a),q=face(y,e),r=face(y+h,e),s=face(y+h,a);
        if(p[1]===s[1] && q[1]===r[1])continue;
        m.face(p,q,r,s,c);
      }
    }
    const a=face(33,0),b=face(33,1);
    m.tri([.05,cap(.05),0],a,b,ash);
    m.face(a,b,add(b,[0,.135,0]),add(a,[0,.135,0]),edge);
  }
  for(const s of sides){
    const z=1.78*s;
    const e=x=>[x,cap(x)+.056,z];
    m.beam(e(-3.51),e(4.268),.111,shade);
    if(!m.near)continue;
    for(let i=0;i<=9;i++){
      const x=-3.452+i*.888, y=cap(x);
      m.beam([x,y,z],[x,y+.442,z],.031,shade);
      m.disc(x,z,.132,y+.247,y+.38,recess,8);
      m.ring(x,z,.082,.082,y+.384,.186,.186,y+.558,shade,10,0xd6c69b);
    }
  }
}
function boughs(m,x,z,y,h,seed) {
  const d=.191*h;
  m.disc(x,z,.032*h,y-.2,y+.572*h,0x655141,6);
  m.rect(x,z,.051*h,.051*h,y+.72*h);
  const n=m.near?9:4;
  for(let j=0;j<n;j++){
    const f=j/n, r=d*(1-.758*f)*(.87+.27*rand(seed-j));
    const lo=y+h*(.176+.716*f);
    m.ring(x,z,r,r*.913,lo,r*.12,r*.147,lo+.24*h,tint(0x405835,.829+.414*rand(seed+j)),m.near?9:6,null,seed+f);
  }
}
function horseTerrace(m) {
  // The contour walk connects two opposed flights and a level summit.
  const rise=-1.7,low=-4.19;
  landing(m,-2.637,0,20.15,16.67,0,ash);
  landing(m,11.188,0,5.758,24.19,rise,ash);
  // Long retaining wall behind the intermediate landing.
  m.box(7.919,0,1.07,16.672,-4.93,.029,0xadae9d);
  m.rect(7.919,0,1.07,16.672,.029);
  for(const s of sides){
    landing(m,-5.6,s*10.215,14.224,3.828,0,marble);
    for(let j=0;j<10;j++){
      const x=1.508+j*.684;
      step(m,x+.347,s*10.215,.706,3.83,-(j+1)*.17,-4.935,j%2?ash:marble);
    }
    // Gentle descending stairs with long flat rests set in cut turf.
    const z0=12.07,x0=s>0?11.33:10.616,x1=s>0?13.74:9.04;
    const x=u=>x0+(x1-x0)*u/20;
    const y=t=>rise+(low-rise)*t/15;
    // Low turf against the wall hides the fill behind the flights.
    m.face([.671,-.34,z0*s],[10.63,rise,z0*s],[7.49,-4.459,23.828*s],[.671,-4.459,23.828*s],0x657f45);
    for(let j=0;j<3;j++){
      const a=j*6.53;
      for(let k=0;k<5;k++){
        const u=a+.512*(k+.5);
        step(m,x(u),s*(z0+u),3.215,.544,y(j*5+k+1),-5.31);
      }
      landing(m,x(a+4.541),s*(z0+a+4.541),3.215,4.017,y(5*j+5),ash,-5.33);
      for(const sign of sides){
        const offset=sign*1.776;
        const u=[x(a)+offset,y(5*j)+.27,s*(z0+a)];
        const v=[x(a+2.56)+offset,y(5*j+5)+.27,s*(z0+a+2.56)];
        const w=[x(a+6.53)+offset,y(5*j+5)+.27,s*(z0+a+6.53)];
        m.beam(u,v,.167,ash);m.beam(v,w,.167,ash);
        for(const p of [u,v,w]){
          m.box(p[0],p[2],.366,.384,-5.276,p[1]+.123,edge);
          m.rect(p[0],p[2],.366,.384,p[1]+.123);
        }
        for(const [p,q] of [[u,v],[v,w]]){
          m.face([p[0],-5.532,p[2]],[q[0],-5.532,q[2]],q,p,ash);
          const toe=p=>[p[0]+sign*4.1,-4.451,p[2]];
          m.face(add(p,[0,-.375,0]),add(q,[0,-.375,0]),toe(q),toe(p),0x677e41);
        }
      }
    }
    const z=s*12.132;
    m.box(-6.119,z,13.248,.364,-4.933,.224,edge);
    m.rect(-6.119,z,13.248,.364,.224);
    m.face([-12.912,0,z],[.754,0,z],[1.72,-4.497,s*21.57],[-15.71,-4.497,s*21.57],0x6f8843);
    for(const [k,x,h] of [[1,-16.49,8.14],[2,-11.23,6.827],[3,-7.923,4.39],[4,20.2,8.724]])
      boughs(m,x,s*(19+.91*k),-4.523,h,14*k+s);
  }
}
export function chollima(m) {
  horseTerrace(m);
  plinth(m);
  bronzeGroup(m);
}

const ivory=0xd8d7d1, border=0xa8a8a2, brass=0xb78b48, copper=0xba7853;
function obeliskTile(m,x,z,w,b,t,u,v,d,h,c=0xffffff) {
  const T=(a,b)=>[(a-2.31)/251.38,1-(b-2.31)/251.38];
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c,14,
    [T(u,v+h),T(u+d,v+h),T(u+d,v),T(u,v)]);
}
function star(m,x,y,z,r,depth,c,rim,spin=0) {
  const vertex=(i,d)=>{
    const a=PI*i/5+spin,rad=i%2?.404*r:r;
    return [x+rad*sin(a),y+rad*cos(a),z+d];
  };
  for(let i=0;i<10;i++){
    const a=vertex(i,.038),b=vertex(i+1,.038);
    m.face(a,b,vertex(i+1,-.038),vertex(i,-.038),rim);
    m.tri([x,y,z+depth],b,a,tint(c,i%2?.836:1.18));
    m.tri([x,y,z-depth],vertex(i,-.038),vertex(i+1,-.038),tint(c,i%2?1.1:.891));
    if(m.near)m.beam(a,b,.021,rim,5);
  }
}
function taper(m,b,t,r,u,n) {
  const R=y=>r+(u-r)*(y-b)/(t-b);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const a=m.near?n:1;
    for(let j=0;j<a;j++){
      const y=b+(t-b)*j/a,h=b+(t-b)*(j+1)/a;
      const pt=(f,y)=>[f*R(y),y,R(y)];
      const f=tint(ivory,m.near?.93+.087*rand(j+27*i):.961);
      m.face(pt(-1,y),pt(1,y),pt(1,h),pt(-1,h),f);
      if(m.near && j)m.beam(pt(-1,y),pt(1,y),.014,border);
    }
  });
  m.face([-u,t,u],[u,t,u],[u,t,-u],[-u,t,-u],ivory);
}
function obelisk(m) {
  const axis=.49;
  m.frame(axis,.16,0,()=>{
    taper(m,7.923,12.86,2.281,2.274,6);
    taper(m,12.86,13.068,2.421,2.071,1);
    taper(m,13.068,16.795,2.016,1.742,4);
    taper(m,16.795,27.86,1.482,.964,12);
    taper(m,27.86,28.196,.964,.167,1);
    m.disc(0,0,.095,28.17,29.28,border);
    star(m,0,29.054,0,.944,.24,0xc32717,brass);
    m.rect(0,0,4.61,4.61,12.86,7.83);
    m.rect(0,0,4.092,4.092,16.834,12.84);
    m.rect(0,0,2.973,2.973,28.1,16.8);
    for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
      m.box(0,2.299,3.25,.095,8.31,12.463,0x755745);
      if(m.near){
        for(const s of sides)m.box(s*1.619,2.354,.078,.092,8.317,12.45,brass);
        for(const h of [8.331,12.411])m.box(0,2.34,3.282,.11,h,h+.074,brass);
        obeliskTile(m,0,2.369,3.177,8.388,12.442,i%2?168:83,4,82,151);
      }
      const local=y=>2.036-.0735*(y-13.068);
      const P=(x,y)=>[x,y,local(y)];
      m.face(P(-1.417,13.394),P(1.417,13.394),P(1.307,16.536),P(-1.307,16.536),0x724638);
      if(i%2){
        // A shallow relief field on the two side faces.
        for(let j=0;j<(m.near?6:3);j++){
          const x=-.982+j*(m.near?.391:.81),y=14.769+.418*rand(j*3);
          oval(m,0x956047,x,y,local(y),.139,.179,.131,8,5);
          sweep(m,0x965f49,[[x-.088,13.599,local(13.599),.19],[x,14.186,local(14.186),.216],
            [x,y-.15,local(y),.174]],6);
          if(m.near)line(m,copper,.074,[P(x-.138,y-.241),P(x-.219,y+.176),P(x-.171,y+.44)]);
        }
      }else star(m,0,14.902,1.973,1.093,.137,0xa36144,0x643d2c);
      if(i!==0)return;
      // Three separately mounted gilt characters follow the rake of the shaft.
      for(let j=0;j<3;j++){
        const y=24.369-1.748*j,z=1.482-(y-16.795)*.518/11.065+.045;
        obeliskTile(m,0,z,1.206,y-.632,y+.632,5,5+j*78,73,76,0xfdfbf8);
      }
    });
  });
}

// Model the ceremonial hanging in the sheltered portico as a continuous
// relief. The arcs shorten toward the top and gather around the tie points.
function bronzeCurtain(m) {
  const start=m.data.length;
  const point=(u,v)=>{
    const p=1-u*u,k=PI*(v*10.21-p*.37);
    const drape=(1-v)*(.13+p*.327)+.082;
    const y=6.108-v*3.762-.343*sin(v*PI)*p+.18*u*v;
    const z=3.213+.434*v+.143*p+drape*.446*cos(k-4.75*p)+.042*sin(u*5.66+v*6);
    return [.49+u*(3.271+.137*sin(v*PI)),y,z];
  };
  const nx=m.near?63:22,ny=m.near?37:14;
  shell(m,Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>point(1-i*2/nx,j/ny))),copper,false);
  for(const s of sides){
    const z=s*.179;
    sweep(m,copper,[[.49+s*3.32,6.45,3.27,.132],[.49+s*3.3,5.87,3.327,.156],
      [.49+s*3.41,5.533,3.312,.167],[.49+s*3.5,3.813,3.593,.119],
      [.49+s*3.45,2.441+z,3.792,.114]],m.near?11:5);
    for(let i=0;i<(m.near?2:1);i++){
      const x=.49+s*(3.407+i*.158),h=3.72-.68*i;
      line(m,0xd09468,.07,[[x-.054*s,6.12,3.654],[x,5.72,3.74],[x,h+.33,3.782]]);
      sweep(m,copper,[[x,h+.53,3.782,.061],[x,h+.32,3.784,.132],
        [x,h+.18,3.776,.094],[x,h-.324,3.761,.193]],8);
      if(m.near)for(let j=-2;j<=2;j++)line(m,brass,.018,
        [[x+j*.036,h+.16,3.852],[x+j*.071,h-.306,3.89]]);
    }
    const n=m.near?13:7;
    for(let i=0;i<n;i++){
      const t=i/n,x=.49+s*3.391*t,y=2.341+.27*t*t;
      for(const sign of sides){
        const q=(a,b,z)=>[x+s*a,y+sign*b+.15*t*a,3.965+z];
        sweep(m,i%2?copper:0xc0855e,[[...q(0,0,0),.039],[...q(.264,.098,.065),.134,.093],
          [...q(.475,.158,.089),.126,.067],[...q(.664,.224,.086),.016]],m.near?7:4);
        if(m.near)line(m,brass,.019,[q(0,0,.03),q(.265,.101,.179),q(.646,.221,.087)]);
      }
    }
  }
  // Star, sickle and hammer worked in the same metal as the hanging.
  const pt=(u,v,d=0)=>add(point(u/3.34,v/3.76),[0,0,.088+d]);
  const R=(u,v)=>[.49+u,6.1-v,3.697+(v-.93)*.098];
  const arc=(u,v,rad,start,end,n)=>Array.from({length:n+1},(_,i)=>{
    const a=start+(end-start)*i/n;
    return pt(u+rad*cos(a),v+rad*sin(a),.075);
  });
  star(m,-.373,5.389,3.744,.381,.057,0xcb8961,0x9c5e3c);
  sweep(m,copper,arc(.378,1.512,.734,-1.24,2.435,21).map((p,i)=>[...p,.015+.078*sin(i*.128)]),7);
  line(m,copper,.074,[pt(-.371,2.614),pt(-.183,2.324),pt(.058,2.095)],7);
  line(m,copper,.073,[pt(-.145,.988),pt(.06,1.324),pt(.43,1.69),pt(.963,2.118)],7);
  line(m,copper,.136,[pt(-.442,1.337),pt(-.159,1.012),pt(.157,.755)],7);
  if(m.near)for(const s of sides)line(m,copper,.05,Array.from({length:28},(_,i)=>point(s*(1-i/27),.956)));
  burnish(m,start);
}
function portico(m) {
  // Central bronze relief, two diagonal lintels and a clear opening under both.
  m.box(.49,-1.52,7.608,9.123,1.617,6.45,ivory,0,1,1,pale);
  m.rect(.49,-1.52,7.608,9.123,6.45);
  m.box(.49,.42,7.842,7.42,1.621,1.977,pale);
  m.rect(.49,.42,7.842,7.42,1.977);
  m.box(.49,.31,7.418,7.621,1.976,2.335,0x955938);
  m.rect(.49,.31,7.418,7.621,6.354,1.94);
  m.box(.49,2.98,6.941,.293,2.317,6.421,copper);
  m.box(.49,-1.213,8.568,10.306,6.264,7.93,ivory);
  m.rect(.49,-1.213,8.568,10.306,7.93,6.265);
  m.box(.49,-1.213,8.668,10.403,7.611,7.735,border);
  m.box(.49,-1.213,8.683,10.41,7.747,8.036,pale);
  for(const s of sides){
    const yaw=PI*.24*s;
    m.frame(.49+5.52*s,4.073,yaw,()=>{
      m.box(0,0,6.624,3.337,6.26,7.942,ivory);
      m.rect(0,0,6.624,3.337,7.942,6.26);
      m.box(0,0,6.71,3.402,7.594,7.748,border);
      m.box(0,0,6.749,3.43,7.738,8.018,pale);
      const x=s*2.596;
      m.box(x,0,1.409,3.239,1.613,6.317,ivory);
      m.rect(x,0,1.409,3.239,6.317);
      m.box(x,0,1.548,3.39,1.596,1.803,border);
      m.rect(x,0,1.548,3.39,1.803);
      if(!m.near)return;
      m.frame(x,0,-s*PI/2,()=>obeliskTile(m,0,.722,2.646,3.522,4.89,86,162,159,87));
      for(let k=0;k<6;k++){
        const y=2.187+k*.712;
        m.box(x,0,1.421,3.251,y,y+.015,border);
      }
      for(let j=0;j<4;j++)m.box(-2.72+j*1.546,1.674,.015,.026,6.278,7.57,border);
    });
  }
  for(let i=0;i<10;i++)step(m,.49,.742,22.681-i*.466,20.735-i*.469,.163*(i+1),.163*i-.04,i%2?pale:ivory);
  // Smaller steps behind the cloth leave a spot to stand beneath the canopy.
  m.box(.49,4.287,7.91,.401,1.601,1.793,ivory);
  m.tread(.49,4.287,7.91,.401,1.793);
}

function parkLight(m,x,z,y,h=3.41) {
  m.disc(x,z,.146,y-.44,y+.272,edge,8);
  m.rect(x,z,.22,.22,y+h);
  m.ring(x,z,.087,.086,y,.041,.041,y+h,0x7d7759,7);
  m.disc(x,z,.172,y+h-.119,y+h+.033,0x79755d,9);
  oval(m,0xfff4d4,x,y+h+.233,z,.259,.264,.259,m.near?9:6,m.near?6:4);
}
function clipped(m,x,z,y,r,k) {
  m.ring(x,z,r*.76,r*.84,y-.32,r,r,y+.41*r,0x456331,m.near?11:6);
  m.ring(x,z,r,r,y+.39*r,.62*r,r*.67,y+r*.963,tint(0x61803d,.817+.219*rand(k)),m.near?11:6);
  m.rect(x,z,1.51*r,1.418*r,y+.91*r);
}
function processionalFlight(m) {
  // The intermediate service drive stays open. Its two curbs coincide with
  // the ends of the mapped stairways. Heights between the landings are inferred.
  const drop=14.53,b=-drop;
  m.frame(-1.62,37.27,.031,()=>{
    const n=84,dy=drop/n,run=.348,rest=1.25;
    const d=i=>i*run+Math.floor(i/12)*rest;
    const w=9.379;
    for(let i=0;i<n;i++){
      const z=d(i),deep=run+((i+1)%12===0 && i!==n-1?rest:0);
      step(m,0,z+deep*.5,w,deep+.032,-dy*(i+1),-17.074,i%12?ivory:pale);
    }
    for(const s of sides){
      const x=(w*.5+.31)*s;
      for(let i=0;i<7;i++){
        const y=-i*dy*12,z=d(i*12),t=y-dy*12;
        for(const [u,v,a,e] of [[z,z+12*run,y,t],[z+12*run,z+12*run+rest,t,t]]){
          const left=x-.312,right=x+.312;
          m.face([left,a+.26,u],[left,e+.26,v],[right,e+.26,v],[right,a+.26,u],marble);
          for(const x0 of [left,right])
            m.face([x0,a+.26,u],[x0,e+.26,v],[x0,-16.9,v],[x0,-16.9,u],ash);
          const toe=(z,h)=>[x+s*(11.673-z*.041),max(-16.1,h-5.42),z];
          m.face([x,a-.086,u],[x,e-.086,v],toe(v,e),toe(u,a),i%2?0x6c8447:0x6f8849);
        }
        const center=z+6*run;
        m.rect(x,center,.631,12*run,y+.26);
        if(i%2===0)parkLight(m,x, z,y+.256,2.8);
        for(let j=0;j<4;j++){
          const u=z+j*(run*3+.303);
          clipped(m,s*5.951,u,y-.228-dy*j*3,.787,i*7+j);
        }
        boughs(m,s*(11.375+1.728*rand(i)),z+1.68,y-3.764,6.216+3.314*rand(i+9),i*5+s);
      }
    }
    landing(m,0,38.172,w+.034,3.014,b,ivory,b-3.273);
    for(const s of sides){
      m.box(s*7.573,37.456,5.712,3.158,b-2.45,b+.933,ivory);
      m.rect(s*7.573,37.456,5.712,3.158,b+.933);
      m.box(s*7.573,37.456,5.771,3.204,b+.857,b+1.074,pale);
      clipped(m,s*7.57,37.467,b+1.052,1.442,s);
    }
  });
  m.frame(-3.32,83.725,.0447,()=>{
    let z=0;
    for(let j=0;j<7;j++){
      const y=b-j*.34;
      const length=j===6?9.69:12.97;
      landing(m,0,z+length*.5,8.916,length+.057,y,ash,b-4.28);
      for(const s of sides){
        m.box(s*4.651,z+length*.5,.416,length+.048,b-5.43,y+.181,marble);
        m.rect(s*4.651,z+length*.5,.416,length+.048,y+.181);
        if(j%2===0)parkLight(m,s*4.698,z+.225,y+.161);
        boughs(m,s*(8.12+rand(j*3)*1.623),z+3.891,y-1.41,6.999+2.21*rand(j+s),s*j);
        if(m.near)clipped(m,5.962*s,z+6.138,y-.486,1.039,j*5+s);
      }
      z+=length;
      const count=j<6?2:1;
      for(let i=0;i<count;i++,z+=.614)step(m,0,z+.307,9.061,.649,y-.17*(i+1),b-5,ivory);
    }
  });
}
function haebangCourt(m) {
  landing(m,-.94,17.38,52.061,40.091,0,ivory,-17.055);
  landing(m,.417,-5.746,27.941,6.267,0,ivory,-9.552);
  // Wings along the outer wall, evergreen screens and globe lamps.
  for(const s of sides) {
    const x=-.94+s*25.742;
    for(const [z,d] of [[.926,6.993],[20.213,17.548],[35.74,3.342]]){
      m.box(x,z,.56,d,-10.358,.581,ash);
      m.box(x,z,.714,d+.043,.581,.71,ivory);
      m.rect(x,z,.714,d,.71);
      for(const dir of sides)clipped(m,x,z+dir*(d*.5-.911),.678,.821,z);
    }
    for(let j=0;j<5;j++){
      const u=x-s*.71,z=j*8.866-.71;
      parkLight(m,u,z,0);
      if(s<0 || j>1)boughs(m,x+s*3.58,z,-7.012,11.6+1.8*rand(j),j);
    }
    // Only the entrance in the centre of this retaining wall is open.
    const u=s<0?-17.132:14.06;
    m.box(u,37.021,20.746,.688,-6.448,.617,ivory);
    m.rect(u,37.021,20.746,.688,.617);
    m.box(u,37.021,20.848,.751,.605,.731,pale);
    for(let j=0;j<9;j++)clipped(m,u+j*2.252-9.15,37.713,-.781,.946,j*s);
    for(let j=0;j<4;j++)boughs(m,s*(6.18+j*5.736),-8.993,-1.181,8.27+2.743*rand(j),j+s);
  }
}
export function haebang(m) {
  haebangCourt(m);
  processionalFlight(m);
  portico(m);
  obelisk(m);
  bronzeCurtain(m);
}
