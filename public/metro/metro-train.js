import { benches } from './metro-passengers.js';
import { profiles } from './metro-profiles.js';
import { makePlate } from './metro-signs.js';
import { cabEye, drivingCab, expressSeat, saloon } from './metro-coach.js';
import { exterior } from './metro-shell.js';
import { fineGraphics } from '../props-ext/rail-kit.js';
import { conductorRail } from './metro-surface.js';

const steel=0x8394a0, ivory=0xe4eaec, rubber=0x202730, frost=0xcad5db, white=0xf8fbff;
const sides=[-1,1];

// The same sign at several places in the coach: one canvas and one draw.
function signs(T,parent,kind,w,h,list) {
  const {panel,paint}=makePlate(T,parent,kind,w,h,0,0,0);
  const copies=new T.InstancedMesh(panel.geometry,panel.material,list.length);
  copies.name=panel.name;
  panel.removeFromParent();
  list.forEach(([x,y,z,angle,size=1],i)=>{
    panel.position.set(x,y,z);
    panel.rotation.y=angle;
    panel.scale.setScalar(size);
    panel.updateMatrix();
    copies.setMatrixAt(i,panel.matrix);
  });
  parent.add(copies);
  if(kind!=='rail-entry' && kind!=='headcode') (parent.userData.saloon??=[]).push(copies);
  return paint;
}

// A coach uses alternate doors on the same grid. The car origin is at
// track centre, while the material coordinates start at the near sill.
export function buildTrain(T,train,line,mesh,finishes,glass,lamps) {
  const cabin=new T.Group(), doors=[], panels=[], maps=[], fittings=[];
  cabin.position.z=-1.7;
  train.add(cabin);
  const body=[], windows=[], lights=[], curved=profiles(T);
  const {trim,tube,seat}=curved;
  const lineColour=parseInt(line.color.slice(1),16);
  const express=line.brand && line.brand!=='mugunghwa';
  const upholstery=line.brand==='srt'?0x5e4660:express?0x1d3d5e:0x7a444c;
  const band=line.brand==='srt'?0x622353:lineColour, keyline=0xb2bcc2;
  // The walls round the gangway and the strap handles take the line colour.
  const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex();
  const portal=line.brand?ivory:mix(ivory,lineColour,.42), strap=mix(0x59636a,lineColour,.8), priority=0xa3262f;
  const metal=finishes.coat(new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.46
  }),0);
  function bake(parent,shape,name) {
    const m=new T.Mesh(shape.bake(),metal);
    m.name=name;
    parent.add(m);
    fittings.push(m);
  }
  function shell(x,w) {
    // Canted coves run into twin diffuser channels and the central air grille.
    body.push([w,.18,3.01,x,-.09,1.7,0x8796a2],[w,.18,3.04,x,2.47,1.7,ivory],
      [w-.35,.23,1.68,x,2.64,1.7,steel]);
    if(!line.brand) body.push([w,.023,.41,x,2.356,1.7,0x68747c]);
    if(!line.brand) for(let j=-4;j<=4;j++) body.push([w,.018,.018,x,2.34,1.7+j*.043,rubber]);
    for(const side of sides) {
      const z=d=>1.7+d*side;
      body.push([w,.076,.415,x,2.421,z(1.116),ivory,.24*side],
        [w,.08,.32,x,2.338,z(.75),steel],[w,.016,.046,x,.002,z(.56),0x71808a],
        [w,.21,.09,x,-.154,z(1.43),0x46525e]);
      if(!line.brand) body.push([w,.032,.041,x,2.354,z(.41),lineColour]);
      lights.push([w-.05,.025,.257,x,2.296,z(.75),white]);
      for(let d=-w/2+1.2;d<w/2;d+=1.2)
        body.push([.024,.029,.307,x+d,2.29,z(.75),steel],[.014,.013,1.04,x+d,2.374,z(.57),0xa4b1b6]);
    }
  }
  shell(0,13.84);
  for(const s of sides) {
    shell(s*12.07,9.2);
    const x=s*7.2;
    body.push([.63,.15,1.27,x,-.068,1.7,steel]);
    for(const edge of sides) {
      const u=x+edge*.314;
      body.push([.104,2.4,.94,u,1.2,.645,portal,0,0,0,8],[.104,2.4,.94,u,1.2,2.755,portal,0,0,0,8],
        [.104,.28,1.24,u,2.26,1.7,portal,0,0,0,8]);
      trim(u,1.061,1.7,1.31,2.22,.125,.144,.064,steel,true,3);
    }
    for(let j=-3;j<=3;j++) {
      const u=x+j*.084, c=j%2?0x45494e:0x23282f;
      for(const k of sides) body.push([.075,2.12,.1,u,1.05,1.7+k*.633,c]);
      body.push([.075,.14,1.36,u,2.126,1.7,c],[.072,.013,1.16,u,.015,1.7,c]);
    }
  }
  function bench(x,s) {
    const z=d=>1.7+d*s;
    // Window surround, lined stainless exterior, shell and seat plinth.
    body.push([2.94,.99,.112,x,.495,z(1.43),ivory],
      [2.94,.435,.115,x,2.162,z(1.43),ivory],
      [2.94,.18,.021,x,.59,z(1.494),band],[2.94,.035,.023,x,.721,z(1.494),keyline]);
    if(!line.brand) body.push(
      [2.61,.303,.476,x,.217,z(1.104),0x536372],[2.61,.092,.626,x,.388,z(1.068),frost],
      [2.61,.04,.034,x,.36,z(.78),steel]);
    for(const k of sides) body.push([.204,1,.115,x+1.368*k,1.466,z(1.43),ivory]);
    trim(x,1.468,z(1.43),2.599,1.034,.144,.146,.059,rubber);
    trim(x,1.468,z(1.43),2.65,1.088,.165,.15,.029,steel,false,3);
    windows.push([2.51,.955,.028,x,1.468,z(1.43),white]);
    if(line.brand) {
      return;
    }
    for(let i=-2;i<=2;i++) seat(x+i*.52,s,i===2 && s===1 && x>0?0xbb5a80:Math.abs(x)>10 && i*x>=0?priority:0x2f5f8c);
    for(const end of sides) {
      const u=x+end*1.328;
      body.push([.051,.61,.55,u,.619,z(1.061),ivory],[.067,.042,.55,u,.923,z(1.061),steel]);
      windows.push([.022,.321,.49,u,1.105,z(1.093),white]);
      tube([[u,.41,z(.765)],[u,1.29,z(.765)],[u,1.58,z(.796)],[u,1.83,z(.889)],
        [u,1.963,z(.973)],[u,2.037,z(1.074)],[u,2.062,z(1.23)],[u,2.062,z(1.435)]],.022,steel);
      tube([[u,1.276,z(.773)],[u,1.276,z(1.395)]],.017,steel);
    }
    const rail=z(.612);
    tube([[x-1.36,2.092,rail],[x+1.36,2.092,rail]],.021,steel,2);
    for(const end of sides) {
      const u=x+end*1.21;
      tube([[u,2.092,rail],[u,2.212,rail],[u,2.315,z(.56)],[u,2.393,z(.49)]],.018,steel);
    }
    for(let i=-2;i<=2;i++) handle(x+.52*i,1.903-(i%2===0?.073:0),rail,
      Math.abs(x)>10 && i*x>=0?priority:strap);
  }
  function handle(u,y,rail,colour) {
    body.push([.042,2.092-y,.016,u,(2.092+y)/2,rail,0xd8d6c8],
      [.082,.054,.051,u,2.09,rail,steel],[.058,.049,.036,u,y,rail,0xe6e4d8]);
    const loop=[[0,0],[-.024,-.013],[-.08,-.113],[-.08,-.135],[-.067,-.146],
      [.067,-.146],[.08,-.135],[.08,-.113],[.024,-.013],[0,0]];
    tube(loop.map(([a,b])=>[u+a,y+b,rail]),.016,colour,2,0,6);
  }
  // Passengers standing at the doors hold on too. The rail runs on across
  // the doorway between two bench rails, or ends in a hanger beyond it.
  if(!line.brand) for(const side of sides) {
    const rail=1.7+side*.612;
    for(const x of [-9.6,-4.8,0,4.8,9.6]) {
      const to=u=>benches.some(b=>Math.abs(Math.abs(u-b)-1.36)<.3);
      const ends=sides.map(k=>k*(to(x+k*1.04)?1.04:.92));
      tube(ends.map(d=>[x+d,2.092,rail]),.021,steel,2);
      for(const d of ends) if(Math.abs(d)<1) tube([[x+d,2.092,rail],[x+d,2.212,rail],[x+d,2.315,1.7+side*.56],[x+d,2.393,1.7+side*.49]],.018,steel);
      // Clear of the middle, where the display over the door has its text.
      for(const d of [-.62,.62]) handle(x+d,1.83,rail,strap);
    }
  }
  for(const side of sides) {
    for(const x of benches) bench(x,side);
    if(line.brand) {
      const z=1.7+side*1.43;
      for(const x of [-14.4,-4.8,4.8,14.4]) {
        // Vestibule glazing shares the sill, window band and upper
        // trim with the seating bays. The luggage rack stops at the bay.
        body.push([1.86,.99,.112,x,.495,z,ivory],[1.86,.435,.115,x,2.162,z,ivory],
          [1.86,.18,.021,x,.59,z+side*.064,band],[1.86,.035,.023,x,.721,z+side*.064,keyline]);
        for(const k of sides) body.push([.2,1,.115,x+.83*k,1.466,z,ivory]);
        trim(x,1.468,z,1.54,1.034,.144,.146,.059,rubber);
        windows.push([1.443,.955,.028,x,1.468,z,white]);
      }
    }
    for(const k of sides) {
      for(const [u,w] of [[6.34,1.22],[8.06,1.22],[15.99,1.32]]) {
        const x=u*k,z=1.7+side*1.43;
        body.push([w,2.4,.115,x,1.2,z,ivory],[w,.18,.02,x,.59,z+side*.066,band],
          [w,.035,.024,x,.721,z+side*.066,keyline],[w,.12,.019,x,.075,z-side*.066,steel]);
      }
    }
  }
  // Only the platform side slides open. Glazing, weather
  // seals and warning stripes travel on the same parent as the leaf.
  for(const s of sides) for(const leaf of sides) {
    const group=new T.Group(), moving=[], panes=[], seals=profiles(T);
    group.name=s===1?'metro-train-far-leaf':'metro-train-leaf';
    group.userData={side:s,dx:leaf};
    cabin.add(group);
    doors.push(group);
    for(let i=-3;i<=3;i++) {
      if(line.brand && i%2) continue;
      const x=i*4.8, dx=x+leaf*.465;
      const z=s===1?3.127:.141;
      moving.push([.922,.815,.072,dx,.416,z,ivory],[.922,.343,.072,dx,1.886,z,ivory],
        [.106,.895,.072,dx+leaf*.409,1.269,z,ivory],[.104,.895,.072,dx-leaf*.409,1.269,z,ivory],
        [.92,.18,.012,dx,.59,z+s*.04,band],[.92,.035,.013,dx,.721,z+s*.04,keyline],
        [.915,.126,.084,dx,.084,z,steel],[.034,2.055,.091,dx-leaf*.446,1.036,z,rubber],
        [.042,1.99,.008,dx-leaf*.41,1.031,z-s*.04,0xeaae31],
        [.223,.056,.012,dx,1.815,z-s*.04,0x606f79]);
      seals.trim(dx,1.27,z,.794,.982,.124,.094,.064,rubber);
      panes.push([.698,.895,.029,dx,1.27,z,white]);
      // Seal the recess between the running leaf and the side wall.
      body.push([.066,2.07,.132,x+leaf*.958,1.04,1.7+s*1.426,steel],
        [.025,2.065,.148,x+leaf*.921,1.035,1.7+s*1.421,rubber]);
      if(leaf<0) body.push([1.86,.302,.228,x,2.221,1.7+s*1.423,ivory],
        [1.86,.029,.207,x,2.065,1.7+s*1.448,steel],
        [1.86,.025,.196,x,.005,1.7+s*1.432,steel],
        [1.82,.011,.042,x,.011,1.7+s*1.29,0xefbd33]);
    }
    mesh(group,moving);
    mesh(group,panes,glass);
    bake(group,seals,'metro-door-seals');
  }
  const wall=(xs,y,d)=>xs.flatMap(x=>sides.map(s=>[x,y,1.7+s*d,s>0?Math.PI:0]));
  if(line.brand) {
    // Screens face both ways over the aisle instead of above the doors.
    panels.push(signs(T,cabin,'coachScreen',.42,.236,[-9.6,-6,6,9.6].flatMap(x=>sides.map(s=>[x+s*.027,2.13,1.7,s*Math.PI/2]))));
  } else {
    panels.push(signs(T,cabin,'coachScreen',.44,.248,[-6,6].flatMap(x=>sides.flatMap(s=>sides.map(d=>[x+s*.079,2.165,1.7+d*.27,s*Math.PI/2])))));
    panels.push(signs(T,cabin,'led',1.78,.246,wall([-9.6,0,9.6],2.194,1.298)));
    maps.push(signs(T,cabin,'route',2.35,.209,wall([-12,-2.4,12],2.092,1.358)));
    signs(T,cabin,'safety',.62,.87,[6.62,-6.62].flatMap(x=>sides.filter(s=>s!==Math.sign(x)).map(s=>[x,1.5,1.7+s*1.368,s>0?Math.PI:0])))();
    signs(T,cabin,'priority',1.1,.13,wall([-12,12],1.937,1.366))();
  }
  // Wheel centres follow the two railheads at y=-.97, z=+/- .72.
  for(const x of [-13,-11,-4,-2,2,4,11,13]) {
    body.push([1.12,.38,1.8,x,-.335,1.7,0x293239]);
  }
  for(const x of [-14.8,-8.74,0,8.74,14.8])
    body.push([2.51,.451,2.21,x,-.395,1.7,0x3c484f]);
  // Flat front of the metro and the conventional train. The high-speed nose
  // brings its own windscreen, so nothing may stand across the cab there.
  // The glass sits in one dark mask, as on the newer sets of most lines.
  const mask=0x1b2126;
  function front(s,at) {
    body.push([.12,.937,2.87,at(17.643),.358,1.7,0xa7b4bc],
      [.108,.356,2.737,at(17.61),2.214,1.7,mask],[.113,1.379,.092,at(17.62),1.453,.966,mask],
      [.086,.152,2.851,at(17.72),.46,1.7,band],[.094,.044,2.853,at(17.722),.599,1.7,keyline],
      [.12,.31,2.673,at(17.637),.237,1.7,steel],[.114,.096,1.07,at(17.755),-.249,1.7,rubber],
      [.56,.155,.241,at(17.825),-.243,1.7,0x32363a],
      [.084,.262,.61,at(17.669),2.227,.643,mask],
      [.074,.198,2.736,at(17.713),.689,1.7,steel],
      [.049,.142,1.342,at(17.737),.348,1.7,band]);
    for(const d of [.29,.71,1.24,2.15,2.68,3.11])
      body.push([.032,.048,.042,at(17.764),.665,d,0x44515c]);
    trim(at(17.62),1.159,1.7,2.989,2.626,.288,.184,.124,mask,true,3);
    trim(at(17.657),1.445,2.04,2.128,1.31,.102,.104,.069,rubber,true);
    trim(at(17.647),1.445,.638,.57,1.32,.074,.108,.075,rubber,true);
    windows.push([.036,1.228,2.02,at(17.62),1.445,2.04,white],
      [.036,1.202,.449,at(17.62),1.445,.638,white]);
    tube([[at(17.729),.758,1.506],[at(17.731),.983,2.247]],.018,rubber,0,0);
    tube([[at(17.746),.972,1.718],[at(17.746),1.021,2.768]],.016,rubber,0,0);
  }
  for(const s of sides) {
    const at=d=>s*d;
    // End bulkhead, service door and cab glazing. Leave the driver's
    // sight line clear through the wide pane (positive local z).
    body.push([.08,2.398,2.96,at(16.32),1.198,1.7,ivory],[.055,2.09,.89,at(16.265),1.045,1.7,steel],
      [.04,1.979,.78,at(16.222),1,1.7,frost],[.054,.636,.573,at(16.214),1.421,1.7,rubber],
      [1.05,.18,2.865,at(17.104),2.406,1.7,steel]);
    body.push([.025,1.51,2.77,at(16.371),1.48,1.7,0x293740]);
    if(!express) front(s,at);
    for(const end of sides) {
      const z=1.7+end*1.432;
      body.push([1.026,.373,.099,at(17.129),2.172,z,steel],
        [.115,1.324,.119,at(17.533),1.392,z,rubber],
        [.098,1.34,.125,at(16.685),1.392,z,steel],
        [1.06,.161,.088,at(17.131),.464,z+end*.022,band],
        [.478,.562,.81,at(17.232),-.314,1.7+end*.94,0x65737f,0,0,-.15*s]);
      windows.push([.82,1.193,.029,at(17.124),1.406,z,white]);
      const spot=1.7+end*1.04;
      trim(at(17.771),.427,spot,.571,.293,.076,.089,0,rubber,true);
      trim(at(17.823),.427,spot,.58,.289,.069,.026,.02,steel,true,3);
      for(const k of sides) lights.push([.074,.118,.143,at(17.817),.426,spot+k*.109,s===1?0xfff1cc:0x951212]);
    }
  }
  if(line.brand) {
    const label=express?line.brand.toUpperCase():'무궁화호';
    signs(T,cabin,'rail-entry',1.15,.31,sides.flatMap(k=>[-6.32,6.32].map(x=>[x,1.4,1.7+k*1.503,k>0?0:Math.PI])))(label,line.id,line);
  }
  // Both ends name the terminal. So do small panels over the windows, where
  // the newer city trains show it to people on the platform.
  const outside=line.brand?[]:[-12,2.4,12].flatMap(x=>sides.map(s=>[x,2.137,1.7+s*1.506,s>0?0:Math.PI,.7]));
  const destination=signs(T,cabin,'headcode',1.759,.249,
    [...sides.map(s=>[s*17.681,2.235,2.061,s*Math.PI/2]),...outside]);
  for(const [x,y,z] of outside) body.push([1.3,.204,.03,x,y,z-Math.sign(z-1.7)*.017,rubber]);
  // The desk is visible from the front camera as well as through the glass.
  const before=cabin.children.length, cab=drivingCab(T,cabin,metal,{express});
  const instruments=cab.plates.map(([x,y,z],i)=>{
    const screen=makePlate(T,cabin,i?'cabRoute':'speed',.456,.204,x,y,z);
    screen.panel.rotation.set(0,-Math.PI/2,-cab.slope,'ZYX');
    return screen.paint;
  });
  // A solid partition stands between the cab and the saloon, so neither is
  // drawn while the eye is in the other one.
  const desk=cabin.children.slice(before), saloonOnly=cabin.userData.saloon, local=new T.Vector3();
  signs(T,cabin,'crew',.42,.11,sides.map(s=>[s*16.185,1.84,1.7,-s*Math.PI/2]))();
  const room=saloon(T,metal,{brand:line.brand,accent:lineColour,cloth:upholstery});
  cabin.add(room);
  saloonOnly.push(room);
  if(line.brand) {
    const seats=expressSeat(T,metal,upholstery);
    cabin.add(seats);
    saloonOnly.push(seats);
  }
  function dashboard(speed,station,open) {
    // Brake cylinder pressure follows the handle: an estimate for the gauge.
    const lean=cab.drive(speed), brake=open || !speed?3:Math.round(Math.max(0,-lean)*6)/2;
    instruments[0](Math.round(speed*3.6),brake,line);
    instruments[1](station,open,line);
  }
  dashboard(0,'',false);
  mesh(cabin,body);
  mesh(cabin,windows,glass);
  mesh(cabin,lights,lamps);
  bake(cabin,curved,'metro-coach-profiles');
  // One outside in three levels, each built when it is first in view. The
  // distance runs from the nearer end of the train. Seats, rails and seals
  // are too small to see from the far level.
  const shells={};
  function view(eye,driving=false) {
    const p=train.position,away=eye ? Math.hypot(eye.x-p.x,eye.y-p.y,eye.z-p.z)-20 : 0;
    const level=away>160?'lite':away<45 && fineGraphics()?'fine':'normal';
    if(!shells[level]) {
      cabin.add(shells[level]=new T.Group());
      exterior(T,shells[level],{express,band,keyline,wire:!conductorRail(line.id),
        number:line.brand?'10243':(/^[1-9]$/.test(line.id)?line.id:'3')+'0124'},{metal,glass,lamps},level);
    }
    for(const name in shells) shells[name].visible=name===level;
    // From the driver's seat the nose falls away below the glass. Leave its
    // bonnet, centre post and lamps out of that one view.
    if(express) for(const m of shells[level].children) {
      if(m.userData.bonnet) m.geometry.setDrawRange(0,driving?m.userData.bonnet:Infinity);
      if(m.name==='express-lamps') m.visible=!driving;
    }
    for(const m of fittings) m.visible=level!=='lite';
    let riding=false;
    if(eye && !driving) {
      train.updateWorldMatrix(true,false);
      train.worldToLocal(local.copy(eye));
      riding=Math.abs(local.x)<16.1 && Math.abs(local.z)<1.4 && local.y>0 && local.y<2.4;
    }
    for(const m of saloonOnly) m.visible=!driving && level!=='lite';
    for(const m of desk) m.visible=!riding;
  }
  view();
  let prev,stop;
  function update(main,detail,run,index) {
    if(prev!==main+detail) {
      prev=main+detail;
      for(const write of panels) write(main,detail);
    }
    const key=run.id+'/'+index;
    if(key===stop) return;
    stop=key;
    const terminal=run.lap?'순환':run.order.at(-1).labelName+'행';
    destination(terminal,line.name,line);
    const from=Math.max(0,Math.min(index-2,run.order.length-6));
    const names=run.order.slice(from,from+6).map(st=>st.labelName);
    for(const write of maps) write(names,index-from,line);
  }
  return {doors,update,view,dashboard,eye:cabEye(express),dispose() {
    cabin.traverse(o=>{if(o.isInstancedMesh) o.dispose();});
    metal.dispose();
  }};
}
