// Korean 5 t cab-over winter service truck. The diagonal blade, open V hopper,
// blue brine tanks and spinner must read at street distance (5-25 m) and at
// 60 m. Detail / standard / far budgets including moving parts: 20k / 10k / 3k.
// Retech front equipment 3.2 x 1.18 m, spreader class 4 m³ + 1200 L:
// https://retech.kr/sub020301/view/id/49 and https://retech.kr/sub020102/view/id/31
// Original geometry. Chassis, mounting dimensions, colours and motion estimated.
// +Z forward, +X driver's side. The origin includes the deployed attachments.
export const winterSize = { length: 9.3, width: 3.12, height: 3.24, blade: 3.76, disc: -4.13 };
const PI = Math.PI, { cos, sin } = Math;
const orange=0xf67612, lip=0xffae27, red=0xc62418, cream=0xfff8d8, black=0x151c24,
  iron=0x38434d, steel=0x82909a, silver=0xcbd2d6, glass=0x203847, white=0xe9ebeb, blue=0x16749c;
const move = { front:1, rear:2, rotor:3, lamp:4, beacon:5, brake:6, blade:7, piston:8, grain:9 };

export function snowTruckGeometry(T, level) {
  const hi = level === 'detail', far = level === 'far';
  const pos=[], rgb=[], tags=[], color=new T.Color();
  let part=0, transform=null;
  function face(c,a,b,d,e) {
    color.setHex(c);
    const put=p=>{
      const q=transform ? transform(...p) : p;
      pos.push(...q); rgb.push(color.r,color.g,color.b); tags.push(part);
    };
    put(a);put(b);put(d);
    if(e){put(a);put(d);put(e);}
  }
  // Loft measured-looking cross sections around radiused vertical folds.
  // Paint the upper return a little lighter than the shaded lower return.
  const smooth=[];
  function shell(c, rows, cut=.08) {
    let prev, last;
    const n=far?1:hi?5:2;
    for(const [y,w,z0,z1] of rows) {
      const r=Math.min(cut,w/2,(z1-z0)/3),pts=[];
      for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
        const a=(i+j/n)*PI/2;
        pts.push([(i<2?w-r:r-w)+r*sin(a),y,((i===0||i===3)?z1-r:z0+r)+r*cos(a)]);
      }
      // Share lighting across folded sheet metal, keeping the end caps sharp.
      const ring=pts.map(()=>[]);
      for(let i=0;i<pts.length;i++){
        const j=(i+1)%pts.length;
        if(prev){
          const k=tags.length;
          face(c,prev[i],prev[j],pts[j],pts[i]);
          last[i].push(k,k+3);last[j].push(k+1);
          ring[i].push(k+5);ring[j].push(k+2,k+4);
        }
        if(i>0&&i<pts.length-1){
          if(!prev)face(c,pts[0],pts[j],pts[i]);
          if(rows.at(-1)[0]===y)face(c,pts[0],pts[i],pts[j]);
        }
      }
      prev=pts;last=ring;if(!far)smooth.push(...ring);
    }
  }
  const windows=[];
  function windowPane(...corners){
    if (far) face(glass,...corners);
    else windows.push(corners);
  }
  function box(c,x,y,z,w,h,l) {
    const a=x-w/2,b=x+w/2,i=y-h/2,j=y+h/2,u=z-l/2,v=z+l/2;
    const A=[a,i,u],B=[b,i,u],C=[b,i,v],D=[a,i,v],E=[a,j,u],F=[b,j,u],G=[b,j,v],H=[a,j,v];
    face(c,D,C,G,H);face(c,B,A,E,F);face(c,A,D,H,E);face(c,C,B,F,G);face(c,E,H,G,F);face(c,A,B,C,D);
  }
  function rod(c,a,b,r,n=hi?10:far?4:6,caps=true) {
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u=new T.Vector3(0,Math.abs(axis.y)<.9?1:0,Math.abs(axis.y)<.9?0:1).cross(axis).normalize();
    const v=axis.clone().cross(u);
    let p,q;
    for(let i=0;i<=n;i++){
      const t=i*2*PI/n,k=cos(t)*r,h=sin(t)*r;
      const pt=o=>[o[0]+k*u.x+h*v.x,o[1]+k*u.y+h*v.y,o[2]+k*u.z+h*v.z];
      const l=pt(a),m=pt(b);
      if(i){face(c,p,l,m,q);if(caps){face(c,a,l,p);face(c,b,q,m);}}
      p=l;q=m;
    }
  }
  function pipe(c,r,...pts){for(let i=1;i<pts.length;i++)rod(c,pts[i-1],pts[i],r,hi?7:4);}
  function stripe(x,y,z,w,h,dir=1) {
    const n=far?4:8;
    for(let i=0;i<n;i++){
      const a=x-w/2+w*i/n,b=a+w/n;
      face(i%2?red:cream,[a,y,z],[b,y,z],[b+dir*h*.55,y+h,z],[a+dir*h*.55,y+h,z]);
    }
  }

  // Twin chassis rails, driven rear axle, front axle and six tyres.
  for(const s of [-1,1])box(iron,.52*s,.83,-.55,.19,.34,6.2);
  for(const z of [1.39,-2.24]){
    const front=z>0;
    rod(black,[-1,.49,z],[1,.49,z],.13);
    if(!far)box(iron,0,.53,z,.63,.32,.45);
    for(const s of [-1,1]){
      part=front?move.front:move.rear;
      const disc=(c,x1,x2,r,n)=>rod(c,[x1*s,.49,z],[x2*s,.49,z],r,n);
      const n=hi?32:far?12:20;
      disc(black,front?.81:far?.53:.82,1.135,.49,n);
      if(!front&&!far)disc(black,.5,.79,.49,n);
      disc(steel,1.13,1.15,.311,n);
      if(!far)disc(iron,1.15,1.156,.255,n);
      disc(silver,1.15,1.172,.18,n);
      if(hi){
        // A rolled rim and tyre sidewall. Keep the bead recessed behind the lip.
        const section=[[1.134,.473],[1.149,.448],[1.158,.381],[1.152,.329],[1.173,.318],[1.173,.294],[1.155,.28]];
        for(let j=1;j<section.length;j++){
          const point=(k,i)=>[s*section[k][0],.49+section[k][1]*sin(2*PI*i/n),z+section[k][1]*cos(2*PI*i/n)];
          for(let i=0;i<n;i++)face(j<4?0x1d2125:j<6?silver:iron,point(j-1,i),point(j-1,i+1),point(j,i+1),point(j,i));
        }
      }
      if(!far){
        disc(iron,1.17,1.207,.094,12);
        for(let i=0;i<8;i++){
          const a=2*PI*i/8, y=.49+.219*sin(a),d=z+.219*cos(a);
          rod(black,[1.15*s,y,d],[1.16*s,y,d],.039,6);
          if(hi)rod(silver,[1.17*s,.49+.133*sin(a),z+.133*cos(a)],[1.194*s,.49+.133*sin(a),z+.133*cos(a)],.019,6);
        }
        if(hi)for(let i=0;i<32;i++){
          const a=2*PI*i/32;
          rod(0x24282c,[.83*s,.49+.482*sin(a),z+.482*cos(a)],[1.1*s,.49+.482*sin(a+.042),z+.482*cos(a+.042)],.009,4,false);
        }
      }
      part=0;
      box(black,.976*s,.51,z-.57,.39,.58,.052);
      // Rolled wheel arch with a flared lip and a dark wheel well.
      const count=far?4:hi?22:10;
      const arch=(i,x,r)=>[s*x,.49+r*sin(.25+i*(PI-.5)/count),z+r*cos(.25+i*(PI-.5)/count)];
      for(let i=0;i<count;i++){
        face(iron,arch(i,.73,.568),arch(i,1.165,.568),arch(i+1,1.165,.568),arch(i+1,.73,.568));
        face(front?orange:steel,arch(i,1.165,.568),arch(i,1.185,.516),arch(i+1,1.185,.516),arch(i+1,1.165,.568));
        if(hi)face(black,arch(i,1.185,.516),arch(i,1.14,.502),arch(i+1,1.14,.502),arch(i+1,1.185,.516));
      }
    }
  }
  // Cab. The windscreen follows the sloped front face. Door and glazing
  // profiles taper with the pillars, leaving a recessed grille below.
  // The belt rolls into the cowl. Narrow the upper cab and rake the
  // entire header, seals and mirror mounts with the windscreen.
  const rake=y=>Math.max(0,Math.min(1,(y-1.79)/.92));
  const cab=(x,y,z)=>[x*(1-.061*rake(y)),y,z-.217*rake(y)*Math.max(0,(z-.27)/2.07)];
  transform=cab;
  shell(orange,[[1.018,1.073,.252,2.51],[1.084,1.126,.238,2.57],
    [1.48,1.146,.236,2.582],[1.665,1.146,.237,2.556],[1.767,1.14,.242,2.51]],.28);
  shell(iron,[[.49,1.035,2.01,2.57],[.56,1.12,2.01,2.637],[.93,1.144,2.01,2.646],[1.054,1.105,2.01,2.58]],.236);
  shell(steel,[[.468,1.045,2.29,2.616],[.535,1.112,2.29,2.655],[.60,1.117,2.29,2.658]],.146);
  shell(black,[[1.751,1.134,.247,2.528],[1.801,1.138,.248,2.558]],.273);
  shell(orange,[[2.691,1.104,.268,2.352],[2.762,1.102,.28,2.319],
    [2.842,1.076,.306,2.253],[2.911,1.023,.349,2.148],[2.949,.946,.397,2.012]],.23);
  box(0x34393e,0,2.24,.325,2.09,.939,.134);
  // Rounded corners of the gasket follow the curvature of the glass.
  const N=far?4:hi?18:10;
  const wind=(i,t,d=0)=>{
    const x=i/N*2-1;
    return [x*(1.038-.044*t),1.793+.932*t+(.5-t)*.085*x**10,2.568-.215*t-.099*x*x+d];
  };
  for(let i=0;i<N;i++){
    const pane=(l,h)=>[wind(i,l),wind(i+1,l),wind(i+1,h),wind(i,h)];
    face(black,...pane(0,.058));face(black,...pane(.924,1));
    windowPane(...pane(.058,.924));
    const sill=j=>{const v=wind(j,0);return [v[0],1.768,v[2]-.011];};
    face(black,sill(i),sill(i+1),wind(i+1,0),wind(i,0));
    if(!far)face(iron,wind(i,1),wind(i+1,1),wind(i+1,.99,.113),wind(i,.99,.113));
  }
  if(!far){
    transform=null;
    box(0x222a31,0,1.817,2.079,2.055,.12,.704);
    box(0x35393c,0,1.805,1.078,2.104,.029,1.338);
    for(const side of [-1,1]){
      transform=(x,y,z)=>[x+side*.589,y,z];
      shell(iron,[[1.784,.253,.694,.923],[2.211,.251,.627,.86],[2.281,.19,.642,.824]],.078);
      shell(black,[[2.262,.135,.627,.82],[2.456,.137,.627,.789],[2.508,.1,.66,.756]],.05);
      transform=null;
    }
    rod(black,[.61,1.82,2.074],[.61,1.953,1.831],.055);
    const rim=i=>[.61+.211*cos(i*PI/10),1.953+.116*sin(i*PI/10),1.831+.177*sin(i*PI/10)];
    if(hi)for(let i=0;i<20;i++)rod(black,rim(i),rim(i+1),.019,5,false);
    box(black,0,2.545,2.065,.423,.112,.056);
    rod(iron,[0,2.7,2.075],[0,2.543,2.075],.021);
  }
  // Project the grille and wraparound lamp masks onto a common bowed fascia.
  transform=null;
  const nose=(x,y,d=0)=>[x,y,2.605-.043*x*x-1.62*Math.max(0,Math.abs(x)-.856)**2-.23*Math.max(0,y-1.5)+d];
  const grille=(u,v,d)=>nose(u*(.618+.139*v),1.064+.527*v,d);
  for(let i=0,n=far?2:hi?12:6;i<n;i++){
    const a=2*i/n-1,b=2*(i+1)/n-1;
    const band=(c,l,h,d,e)=>face(c,grille(a,l,d),grille(b,l,d),grille(b,h,e),grille(a,h,e));
    band(black,0,1,.01,.01);
    band(silver,.92,1,.035,.046);
    if(!far)for(let j=0;j<5;j++){
      const t=.069+j*.174;
      band(iron,t,t+.058,.018,.036);
      band(steel,t+.058,t+.08,.036,.015);
    }
  }
  // A pressed panel with an inset border, on an arbitrary curved surface.
  function inset(map,outline,cx,cy,trim,fill,scale,depth){
    const p=outline.map(([x,y])=>map(x,y,0));
    const q=outline.map(([x,y])=>map(cx+(x-cx)*scale,cy+(y-cy)*scale,depth));
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length;
      face(trim,p[i],p[j],q[j],q[i]);
      face(fill,q[i],q[j],map(cx,cy,depth));
    }
  }
  for(const s of [-1,1]){
    const lamp=(x,y,d)=>nose(x*s,y,.035+d);
    const lens=[[.667,1.101],[.715,1.31],[.776,1.406],[1.046,1.535],[1.111,1.522],
      [1.123,1.413],[1.087,1.096],[1.039,1.056],[.704,1.058]];
    // Return the headlight housing to the fender, including its outer corner.
    for(let j=0;j<lens.length;j++){
      const a=lens[j],b=lens[(j+1)%lens.length];
      face(0x31363b,lamp(...a,0),lamp(...b,0),lamp(...b,-.153),lamp(...a,-.153));
    }
    inset(lamp,lens,.904,1.27,black,steel,.89,.018);
    part=move.lamp;
    if(!far){
      for(const [x,y,r] of [[.914,1.24,.102],[.767,1.187,.041]]){
        const ring=Array.from({length:hi?16:8},(_,i)=>i);
        const bulb=ring.map(i=>[x+r*cos(2*PI*i/ring.length),y+r*sin(2*PI*i/ring.length)]);
        inset((u,v,d)=>lamp(u,v,.031+d),bulb,x,y,silver,0xfff4dc,.78,.022);
      }
      face(0xffaf38,lamp(1.032,1.116,.04),lamp(1.076,1.135,.04),lamp(1.095,1.461,.04),lamp(1.036,1.417,.04));
    } else face(cream,lamp(.742,1.115,.073),lamp(1.039,1.115,.073),lamp(1.064,1.396,.073),lamp(.788,1.33,.073));
    part=0;
    transform=cab;
    const A=[s*1.141,1.793,2.29],B=[s*1.096,2.711,2.133];
    const C=[s*1.036,1.793,2.47],D=[s*.991,2.711,2.261];
    face(orange,A,B,D,C);
    pipe(black,far?.038:.042,C,D);
    pipe(orange,.058,A,B);
    face(orange,[s*1.14,1.79,.235],[s*1.101,2.715,.27],[s*1.101,2.715,.54],[s*1.14,1.79,.54]);
    // A dropped sightline towards the mirror and a radiused upper corner.
    const side=(z,y,d=0)=>[s*(1.142-.042*rake(y)+d),y,z];
    const outline=[[.529,1.796],[1.67,1.796],[2.287,1.796],[2.132,2.713],[.529,2.713]];
    const opening=[[.58,1.891],[.621,1.845],[1.637,1.845],[1.829,1.827],[2.139,1.799],
      [2.216,1.848],[2.098,2.556],[2.037,2.627],[1.979,2.654],[.653,2.654],[.58,2.588]];
    const border=[0,0,1,1,2,2,3,3,3,4,4];
    for(let i=0;i<opening.length;i++){
      const j=(i+1)%opening.length,a=side(...opening[i]),b=side(...opening[j]);
      const p=side(...outline[border[i]]),q=side(...outline[border[j]]);
      face(black,a,b,p);
      if(border[i]!==border[j])face(black,p,b,q);
      windowPane(a,b,side(1.426,2.23));
    }
    if(!far){
      pipe(black,.022,side(1.814,1.821),side(1.814,2.672));
      const door=(z,y,d)=>[s*(1.15+d),y,z];
      const contour=[[.431,1.716],[.43,1.103],[.744,1.101],[.954,1.198],[1.746,1.198],
        [1.948,1.088],[2.194,1.075],[2.204,1.699],[1.81,1.735],[.478,1.735]];
      inset(door,contour,1.322,1.47,0x612c13,orange,.978,.006);
      inset((z,y,d)=>door(z,y,.008+d),[[.559,1.535],[.578,1.492],[.824,1.492],[.864,1.532],[.86,1.603],[.568,1.603]],.71,1.55,0xce550f,black,.83,.006);
      box(iron,s*1.178,1.566,.71,.018,.039,.218);
      const trim=[[.488,1.308],[1.77,1.308],[2.177,1.201],[2.177,1.281],[1.797,1.398],[.488,1.398]];
      inset((z,y,d)=>door(z,y,.013+d),trim,1.44,1.344,0xe7b77b,cream,.935,.004);
      if(hi){
        for(let j=0;j<3;j++)face(0xe7680c,door(1.95+j*.064,1.25,.02),door(1.98+j*.064,1.242,.02),door(2.018+j*.064,1.332,.02),door(1.988+j*.064,1.34,.02));
      }
    }
    box(iron,s*1.01,.844,.517,.232,.43,.413);
    if(far){
      box(black,1.338*s,2.26,2.29,.185,.5,.134);
      box(iron,1.235*s,2.483,2.207,.319,.048,.109);
    }else{
      // Recessed bumper lamp and a moulded step with rubber tread.
      const recess=(u,v,d)=>[s*u,v,2.66-.51*(u-.908)+d];
      inset(recess,[[.899,.673],[1.012,.664],[1.066,.713],[1.063,.827],[1.007,.872],[.902,.843],[.862,.767]],.96,.76,steel,black,.81,.012);
      rod(silver,[s*.951,.763,2.645],[s*.964,.763,2.672],.058,hi?16:8);
      rod(cream,[s*.964,.763,2.672],[s*.97,.763,2.683],.043,hi?16:8);
      if(hi)for(const y of [.74,.93]){
        for(let i=0;i<7;i++)box(black,1.118*s,y,.368+.054*i,.104,.013,.029);
      }
      box(silver,s*1.093,.708,.53,.141,.042,.43);
      box(silver,s*1.093,.895,.53,.141,.042,.43);

      pipe(iron,.028,[1.08*s,2.55,2.19],[1.34*s,2.57,2.28],[1.34*s,1.99,2.33],[1.12*s,1.932,2.28]);
      transform=(x,y,z)=>cab(x+1.34*s,y,z);
      shell(black,[[2.06,.079,2.264,2.34],[2.11,.109,2.224,2.385],[2.421,.109,2.224,2.385],[2.473,.071,2.26,2.34]],.057);
      transform=cab;
      box(steel,1.34*s,2.267,2.232,.159,.362,.012);
      pipe(black,.018,[s*.81,1.838,2.515],[s*.34,1.941,2.539],[s*.046,1.972,2.551]);
      if(hi){
        box(black,s*1.34,1.981,2.304,.19,.125,.134);
        box(black,.766*s,.863,2.646,.196,.161,.025);
        for(let j=0;j<3;j++)box(steel,.766*s,.81+j*.055,2.665,.19,.019,.03);
      }
    }
  }
  transform=null;
  // Beacon bar and two forward work lights high enough to clear the plough.
  for(const s of [-1,1])box(iron,s*.57,2.952,1.37,.104,.074,.244);
  box(black,0,3.007,1.37,1.78,.09,.32);
  part=move.beacon;
  shell(0xff7000,[[3.042,.862,1.215,1.525],[3.137,.862,1.215,1.525],[3.176,.816,1.24,1.5]],.094);
  part=0;
  for(const s of [-1,1]){
    box(iron,s*.384,3.109,1.37,.12,.14,.32);
    box(iron,s*.848,2.934,1.824,.311,.16,.22);
    part=move.lamp;box(cream,s*.848,2.937,1.941,.257,.113,.02);part=0;
  }

  // Hopper walls taper into the longitudinal conveyor. Raised rim, sloping
  // end walls, an uneven salt load and removable crossbars above the opening.
  box(iron,0,1.143,-1.829,2.348,.18,3.88);
  box(steel,0,1.346,-1.86,.82,.264,4.09);
  shell(orange,[[1.36,.386,-3.5,-.236],[2.39,1.059,-3.59,-.146],[2.684,1.059,-3.59,-.146]],.04);
  box(0xb94c0c,0,2.7,-1.87,2.14,.07,3.5);
  box(0x585755,0,2.741,-1.87,2.02,.026,3.37);
  const steps=hi?15:far?2:8;
  function heap(i,j){
    const u=i/steps,v=j/steps;
    return [(u-.5)*1.933,2.754+sin(PI*u)*sin(PI*v)*(.209+.036*sin(43*i+13*j)),v*3.27-3.502];
  }
  for(let i=0;i<steps;i++)for(let j=0;j<steps;j++)
    face((i+j)%3?0xe7e3d4:0xdbd7c8,heap(i,j),heap(i,j+1),heap(i+1,j+1),heap(i+1,j));
  for(const s of [-1,1]){
    box(lip,1.063*s,2.757,-1.869,.094,.102,3.53);
    box(lip,0,2.757,-1.869+s*1.72,2.15,.102,.094);
    box(cream,1.065*s,2.497,-1.87,.022,.082,3.391);
    // Brine reservoirs and straps
    for(const z of [-.997,-2.714]){
      transform=(x,y,d)=>[x+s*.887,y,d+z];
      shell(blue,[[1.243,.189,-.73,.73],[1.308,.262,-.799,.799],[1.704,.271,-.805,.805],[1.81,.22,-.771,.771],[1.861,.141,-.68,.68]],.119);
      transform=null;
      if(!far){
        for(const d of [-1,1]){
          const q=z+.559*d;
          pipe(iron,.031,[1.119*s,1.203,q],[1.184*s,1.347,q],[1.184*s,1.715,q],[1.119*s,1.829,q],[.962*s,1.889,q],[.699*s,1.883,q]);
        }
        rod(black,[s*.956,1.85,z],[s*.956,1.926,z],.113);
        if(hi)for(let i=-2;i<=2;i++)box(0x2888ad,1.154*s,1.52,z+.184*i,.028,.364,.061);
      }
    }
    for(let i=0;i<(far?2:5);i++){
      const z=-.238-i*(far?3.23:.807);
      pipe(lip,far?.045:.052,[s*.75,1.87,z],[s*1.092,2.39,z],[s*1.092,2.705,z]);
    }
    box(black,.937*s,.78,-.617,.434,.56,1.51);
    if(!far){
      box(steel,1.17*s,.779,-.617,.045,.453,1.42);
      for(let j=0;j<2;j++)box(iron,1.194*s,.945,-.617+(j-.5)*.93,.03,.071,.147);
      for(let i=0;i<6;i++)box(i%2?red:cream,1.184*s,1.135,-.257-i*.609,.02,.093,.59);
      for(const z of [-.126,-1.81,-3.56])box(lip,1.195*s,1.127,z,.025,.092,.142);
    }
  }
  if(!far)for(const z of [-.94,-2.784])pipe(iron,.026,[-1.068,2.8,z],[-.62,3.009,z],[.62,3.009,z],[1.068,2.8,z]);

  // Engine housing, inspection ladder, metering gate and down chute.
  box(orange,0,2.095,-3.625,1.08,1.18,.375);
  box(iron,0,2.642,-3.833,1.192,.113,.153);
  box(black,0,1.48,-3.805,.73,.39,.467);
  box(steel,0,1.19,-4.032,.556,.567,.47);
  box(iron,0,.839,-4.116,.363,.371,.337);
  stripe(0,1.927,-3.821,.96,.16);
  if(!far){
    for(let i=0;i<4;i++)box(iron,0,2.187+.088*i,-3.822,.738,.045,.03);
    for(const x of [.635,1.014])pipe(silver,.033,[x,.712,-3.895],[x,2.88,-3.898],[x,2.923,-3.51],[x,2.768,-3.45]);
    for(let i=0;i<7;i++)rod(silver,[.64,.799+i*.298,-3.899],[1.01,.799+i*.298,-3.899],.027);
    if(hi)for(const s of [-1,1])pipe(black,.032,[.89*s,1.57,-3.515],[.882*s,1.33,-3.886],[.242*s,.96,-4.277],[.202*s,.729,-4.29]);
  }
  for(const s of [-1,1]){
    box(iron,s*.804,.781,-3.725,.682,.39,.183);
    part=move.brake;
    box(red,s*.829,.84,-3.834,.354,.13,.065);
    part=0;
    box(lip,s*1.065,.84,-3.834,.103,.131,.067);
    stripe(.752*s,1.054,-3.782,.718,.154,s);
    box(steel,s*.773,.512,-3.765,.718,.092,.169);
    part=move.beacon;box(lip,s*.862,2.836,-3.502,.19,.114,.13);part=0;
  }
  part=move.rotor;
  rod(steel,[0,.552,-4.13],[0,.622,-4.13],.423,far?10:hi?36:20);
  for(let i=0;i<6;i++){
    const a=PI*i/3;
    transform=(x,y,z)=>[x*cos(a)+z*sin(a),y,-4.13-x*sin(a)+z*cos(a)];
    box(orange,0,.669,.266,.051,.103,.31);
  }
  transform=null;part=0;
  // Separate vertices for airborne granules. The shader moves them from
  // the rotating disc to the pavement. No particles at rest or in far LOD.
  if(!far)for(let i=0;i<(hi?144:56);i++){
    part=move.grain+i;
    face(cream,[-.036,.586,-4.13],[.036,.583,-4.13],[0,.653,-4.139]);
  }
  part=0;

  // A-frame, lift mast and paired hydraulic rams. Moving ends share the
  // blade's lift; the polished rods slide inside the cylinder sleeves.
  box(iron,0,.842,2.695,1.34,.58,.221);
  // Tapered headgear carries the upper clevises. The two open channels
  // and their cross-brace leave the radiator visible between the rams.
  if(far)box(black,0,1.18,2.914,.697,1.35,.214);
  else{
    box(iron,0,.914,2.896,.718,.194,.242);
    for(const s of [-1,1]){
      const strut=(x,y,z)=>[s*(x-.126*(y-.84)),y,z];
      for(const z of [2.794,3.015])
        face(iron,strut(.261,.839,z),strut(.489,.839,z),strut(.457,1.784,z),strut(.299,1.784,z));
      for(const [x,u] of [[.261,.299],[.489,.457]])
        face(black,strut(x,.839,2.794),strut(x,.839,3.015),strut(u,1.784,3.015),strut(u,1.784,2.794));
      rod(steel,[.29*s,.98,2.85],[-.211*s,1.679,2.85],.035,6);
      for(const y of [1.026,1.672]){
        const x=s*(.379-.126*(y-.84));
        rod(black,[x,y,3.013],[x,y,3.028],.055,8);
        rod(silver,[x,y,3.027],[x,y,3.046],.034,6);
      }
      if(hi)pipe(black,.019,[.189*s,.945,2.987],[.159*s,1.296,3.034],[.234*s,1.659,3.088],[.312*s,1.705,3.043]);
    }
    box(iron,0,1.749,2.931,.768,.099,.188);
  }
  shell(orange,[[1.779,.398,2.767,3.066],[1.841,.409,2.767,3.066],[1.888,.366,2.803,3.034]],.064);
  for(const s of [-1,1]){
    const mount = 3.44 - .216*s;
    rod(iron,[s*.594,.58,2.64],[0,.52,3.419],.094);
    rod(steel,[s*.304,1.702,2.95],[s*.453,1.037,2.95+(mount-2.95)*.58],.082);
    part=move.piston;
    rod(silver,[s*.453,1.037,2.95+(mount-2.95)*.58],[s*.459,.557,mount],.047);
    part=move.blade;
    rod(iron,[s*.459-.079,.557,mount+.039],[s*.459+.079,.557,mount-.039],.083);
    part=0;
    rod(black,[s*.24,.728,2.868],[s*.656,.666,3.051],.076);
    if(!far){
      pipe(black,.024,[s*.538,.947,2.548],[s*.53,1.69,2.796],[s*.373,1.732,2.972],[s*.449,1.176,3.213]);
      if(hi)pipe(black,.017,[s*.518,.721,2.783],[s*.773,1.053,2.927],[s*.604,.666,3.063]);
      rod(silver,[s*.408,1.636,2.968],[s*.211,1.636,2.968],.063);
    }
  }
  part=move.blade;
  const angle=.44;
  transform=(x,y,z)=>[cos(angle)*x+sin(angle)*z,y,3.76-sin(angle)*x+cos(angle)*z];
  box(iron,0,.545,-.276,2.835,.186,.136);
  const n=far?4:hi?14:8;
  const curve=y=>.67*(y-.61)**2-.143;
  for(let i=0;i<n;i++){
    const y=.115+1.05*i/n,b=.115+1.05*(i+1)/n;
    for(const s of [-1,1]){
      const a=curve(y),d=curve(b);
      face(orange,[0,y,a],[1.6*s,y,a],[1.6*s,b,d],[0,b,d]);
      face(0xd8530b,[1.6*s,y,a],[1.6*s,b,d],[1.6*s,b,-.236],[1.6*s,y,-.236]);
      const k=i%2===0;
      if(!far||k)for(const x of [.41,1.08]){
        face(iron,[s*x,y,a],[s*x,b,d],[s*x,b,-.25],[s*x,y,-.25]);
      }
    }
  }
  box(steel,0,.073,.04,3.2,.113,.117);
  box(black,0,1.182,.089,3.2,.048,.15);
  for(const s of [-1,1]){
    if(!far)for(let i=0;i<8;i++)rod(black,[s*(.1+i*.19),.077,.095],[s*(.1+i*.19),.077,.11],.018,6);
    box(lip,s*1.542,.66,-.225,.104,1.17,.103);
    rod(red,[s*1.535,1.149,-.222],[s*1.535,1.74,-.222],.022);
    rod(cream,[s*1.535,1.45,-.222],[s*1.535,1.622,-.222],.026);
    for(let j=0;j<6;j++){
      const y=.118+j*.174,b=y+.174;
      face(j%2?red:cream,[s*1.344,y,curve(y)+.012],[s*1.599,y,curve(y)+.012],
        [s*1.599,b,curve(b)+.012],[s*1.344,b,curve(b)+.012]);
    }
  }
  // A rolling ridge against the concave mouldboard. Negative tags separate
  // the continuous wedge (-1) from loose pieces flowing towards its low end.
  if(!far){
    const count=hi?24:12;
    part=-1;
    const section=i=>{
      const u=i/count, x=3.10*u-1.56, h=.13+.26*u+.045*sin(4.7*i);
      return [[x,.015,.18+.19*u],[x,h*.62,.142+.073*u],
        [x,h,curve(h)+.109],[x,h*.89,curve(h*.89)-.015]];
    };
    for(let i=0;i<count;i++){
      const p=section(i),q=section(i+1);
      for(let j=0;j<3;j++)face(j?0xeaf1f5:0xc8d4dc,p[j],q[j],q[j+1],p[j+1]);
      if(!i)face(white,...p);
      if(i===count-1)face(white,...q);
    }
    // Start at the blade centre. The vertex shader advects these offsets.
    for(let i=0;i<(hi?128:48);i++){
      part=-2-i;
      const r=.029+.06*(i%13)/12;
      face(i%3?white:0xe1ecfa,[-r,0,0],[r,0,.47*r],[0,1.4*r,-.52*r]);
    }
  }
  transform=null;
  const opaque=tags.length;
  part=0;
  transform=cab;
  for(const q of windows)face(0x7696a8,...q);
  const g=new T.BufferGeometry();
  g.addGroup(0,opaque,0);
  if(windows.length)g.addGroup(opaque,tags.length-opaque,1);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.BufferAttribute(Uint8Array.from(rgb,v=>Math.round(v*255)),3,true));
  g.setAttribute('partId',new T.BufferAttribute(new Int16Array(tags),1));
  g.computeVertexNormals();
  const normals=g.attributes.normal, sum=new T.Vector3(), tmp=new T.Vector3();
  for(const indices of smooth){
    sum.set(0,0,0);
    let tri=-1;
    for(const i of indices){
      if(Math.floor(i/3)===tri)continue;
      tri=Math.floor(i/3);
      sum.add(tmp.fromBufferAttribute(normals,i));
    }
    sum.normalize();
    for(const i of indices)normals.setXYZ(i,sum.x,sum.y,sum.z);
  }
  // Keep all three levels together below 2 MB of vertex data. Quantize
  // once after smoothing. Three normalizes these signed bytes on upload.
  g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(normals.array,v=>Math.round(v*127)),3,true));
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

// All moving parts stay in the same draw as the body. State components:
// tyre angle, salt disc angle, work light clock, lift (negative when stopped).
function material(T) {
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.46,metalness:.19});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=`varying vec2 fleck;varying vec3 workP;varying float winterPart;
attribute float partId;
attribute vec4 plowState;
attribute float bladeLoad;
varying float plowLight;
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`+shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
if(partId==1.||partId==2.)objectNormal.yz=spin(plowState.x)*objectNormal.yz;
if(partId==3.)objectNormal.xz=spin(plowState.y)*objectNormal.xz;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
// Non-indexed particles use three corners of a triangle enclosing a disc.
int corner=gl_VertexID%3;
fleck=corner==0?vec2(-1.732,-1.):corner==1?vec2(1.732,-1.):vec2(0.,2.);
workP=position;winterPart=partId;plowLight=0.;
if(partId<0.){
  const vec2 along=vec2(.904752,-.425939);
  const vec2 outwards=vec2(.425939,.904752);
  if(partId== -1.){
    float x=dot(position.xz-vec2(0.,3.76),along);
    float roll=sin(13.*x-19.*plowState.z)+.5*sin(24.*x-31.*plowState.z);
    transformed.y*=bladeLoad*(1.+.154*roll);
    transformed.xz+=outwards*.035*roll;
  }else{
    float seed=fract(-partId*.618034);
    float t=fract(plowState.z*(1.21+.69*seed)-partId*.41421);
    float x=mix(-1.56,1.42,fract(-partId*.754878))+t*(.43+.85*seed);
    float toss=4.*t*(1.-t);
    transformed.xz+=along*x+outwards*(.14+.19*seed-.12*toss-max(0.,x-1.59)*1.48);
    transformed.y+=bladeLoad*(.045+toss*(.103+.24*seed+.073*x));
  }
  if(bladeLoad<=.01||plowState.w!=0.)transformed=vec3(0.,.87,2.94);
}else if(partId==1.||partId==2.){
  vec2 pivot=vec2(.49,partId==1.?1.39:-2.24);
  transformed.yz=pivot+spin(plowState.x)*(position.yz-pivot);
}else if(partId==3.){
  vec2 pivot=vec2(0.,-4.13);
  transformed.xz=pivot+spin(plowState.y)*(position.xz-pivot);
}else if(partId==4.)plowLight=1.7;
else if(partId==5.)plowLight=.42+4.8*step(.2,sin(12.*plowState.z+3.*sign(position.x)));
else if(partId==6.)plowLight=plowState.w<0.?2.4:.45;
else if(partId==7.)transformed.y+=abs(plowState.w);
else if(partId==8.)transformed.y+=abs(plowState.w)*clamp((1.037-position.y)/.48,0.,1.);
else if(partId>=9.){
  float f=fract(plowState.z*2.45+partId*.61803);
  plowLight=.46;
  float a=(fract(partId*.754877)-.5)*2.79;
  float d=.36+f*(.94+1.06*fract(partId*.3281));
  transformed+=vec3(sin(a)*d,.17*f-.753*f*f,-cos(a)*d);
  if(plowState.w!=0.)transformed=vec3(0.,.84,-4.1);
}`);
    shader.fragmentShader='varying vec2 fleck;varying vec3 workP;varying float winterPart;varying float plowLight;\n'+shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if(winterPart<=-2. || winterPart>=9.){
    float r2=dot(fleck,fleck);
    if(r2>1.)discard;
    diffuseColor.rgb*=1.14-.35*r2;
  }
  if((winterPart>=0. && winterPart<4.) || winterPart==7.){
    vec3 p=workP;
    float grain=fract(52.982*fract(dot(floor(p.xz*145.+p.y*vec2(63.,97.)),vec2(.06711,.00584))));
    float grime=(1.-smoothstep(.05,1.26,p.y+.13*grain))*(.09+.24*grain);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.158,.146,.127),grime);
    float crust=smoothstep(.7,.95,dot(normalize(vNormal),mat3(viewMatrix)*vec3(0.,1.,0.)));
    if(p.y>2.88 || (p.y>1.5 && abs(p.x)>.85 && p.z<.04))
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.85,.89),crust*smoothstep(.31,.63,grain*.31+.35+.12*sin(11.*p.z+sin(16.*p.x))));
    if(winterPart==7.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.91),.47*grain*(1.-smoothstep(.11,.31,p.y+.04*sin(p.x*13.)+.05*grain)));
  }`).replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*plowLight;');
  };
  return mat;
}

export function snowFleet(T, scene) {
  // A separate citizen sits at the wheel. Only the two municipal slots can own one.
  const drivers=new Map();
  function driver(i) {
    if(drivers.has(i))return drivers.get(i);
    const root=new T.Group(), n={o:new T.Group(),own:true,root};
    root.matrixAutoUpdate=false;
    drivers.set(i,n);
    Promise.all([import('../npc/citizen-double.js'),import('../carjack/occupants.js')]).then(async ([people,oc])=>{
      if(n.closed)return;
      n.release=()=>people.releaseCitizen(n);
      const id='snow-driver-'+i,age=42+i;
      await people.loadPerson(n,look=>({
        profile:look.archAvatar({uuid:id,age},'kr-youth-m'),
        opts:{id,age,gear:{outfit:{wear:['cargo #25334a','sweater #243349','work-vest-orange'],shoes:'work-boots #282726'}}}
      }));
      if(!n.d||n.closed)return;
      const cab={seats:[[.61,1.56,1.28]],wheel:[1.953,1.831],rim:.21,roofOver:()=>()=>2.68};
      oc.sitIn(T,n,new T.Group(),cab,0,true,.1);
      n.pose=dt=>n.d.step(dt,0,undefined,{sit:true,st:{seatHeight:n.spot.sit},gesture:'none',yaw:0});
      n.d.away={clip:'sit',hips:n.spot.sit};
      root.add(n.o);scene.add(root);
    }).catch(e=>console.warn('snow driver',e));
    return n;
  }
  const levels=new Map(), matrix=new T.Matrix4();
  const pane=new T.MeshStandardMaterial({color:0x53748b,roughness:.12,metalness:.22,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide});
  pane.forceSinglePass=true;
  const mat=[material(T),pane];
  function batch(level) {
    let mesh=levels.get(level);
    if(!mesh){
      const geo=snowTruckGeometry(T,level);
      geo.setAttribute('bladeLoad',new T.InstancedBufferAttribute(new Float32Array(2),1));
      geo.setAttribute('plowState',new T.InstancedBufferAttribute(new Float32Array(8),4));
      mesh=new T.InstancedMesh(geo,mat,2);
      mesh.name='snow-truck-'+level;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;
      levels.set(level,mesh);scene.add(mesh);
    }
    return mesh;
  }
  return {
    fit:[0,.9,0,2.38,2.4,8.8,0,1.29,-.56,2.21,3.18,6.12],
    begin(){for(const m of levels.values())m.count=0;for(const n of drivers.values())n.root.visible=false;},
    add(a,M,i,d2,mid,far){
      const m=batch(d2>=far?'far':d2>=mid?'standard':'detail');
      const j=m.count++, state=m.geometry.attributes.plowState;
      m.setMatrixAt(j,matrix.fromArray(M,16*i));
      if(!a.player && d2<far && globalThis.__game?.ensureAvatar){
        const n=driver(i), root=n.root;
        root.matrix.copy(matrix);
        root.visible=root.matrixWorldNeedsUpdate=true;
        if(n.pose && n.clock!==a.clock){
          n.pose(Math.min(.1,Math.max(0,a.clock-(n.clock??a.clock))));
          n.clock=a.clock;
        }
      }
      const load=m.geometry.attributes.bladeLoad;
      load.setX(j,a.load || 0);load.needsUpdate=true;
      state.setXYZW(j,a.tyre,a.rotor,a.clock,a.lift);
      m.instanceMatrix.needsUpdate=state.needsUpdate=true;
    },
    body(){return batch('detail');},
    dispose(){
      for(const m of levels.values()){scene.remove(m);m.geometry.dispose();m.dispose();}
      for(const n of drivers.values()){scene.remove(n.root);n.release?.();n.closed=true;}
      drivers.clear();levels.clear();for(const m of mat)m.dispose();
    }
  };
}
