import { buildTerminal } from './rail-building.js';
import { buildSeoul } from './seoul-terminal.js';
import { furnishTerminal, platformNumber } from './rail-terminal.js';
import { createArchitecture } from './metro-architecture.js';
import { buildScreen } from './metro-screen.js';
import { createLuggage } from './rail-fittings.js';
import { createReaders } from './metro-readers.js';
import { buildElevator } from './metro-elevator.js';
import { fitHall } from './metro-fittings.js';
import { makePlate } from './metro-signs.js';
import { buildTrain } from './metro-train.js';
import { profiles } from './metro-profiles.js';
import { createCrowd, footShadows } from './metro-passengers.js';
import { entranceRoute, vestibule } from './metro-concourse.js';
import { BOX, PLATFORM_SPAN } from './metro-path.js';
import { createTunnels, doorReach, doorway, removeTransfer, transferMesh, wayfinding } from './metro-tunnel.js';
import { approachSteps, WALL } from './metro-transfer.js';
import { tagFinish } from './metro-finish.js';
import { fitBelts, glideShader, stepGeometry } from './metro-escalator.js';
import { shift, HALF_TRACKS } from './metro-rail.js';
import { softShapes } from './soft-shapes.js';
import { dressHall, footShade, hallStyle, lampRows, ring, thrifty } from './metro-hall-look.js';

function tread(specs,f,i,stone) {
  const b=f.y-(i+1)*f.step,z=f.z+i*.30, front=f.step>0?.30:0, back=f.step>0?-1:1;
  specs.push([3.5,Math.abs(f.step)+.015,.303,0,b-Math.abs(f.step)/2,z+.15,stone,0,0,0,34.25],
    // Ribbed nosing that stands a little proud, yellow on the first and the last step.
    [3.47,.014,.058,0,b+.007,z+front+back*.03,i===0||i===f.count-1?0xffc32c:0x71777a],
    [3.47,.03,.012,0,b-.012,z+front-back*.002,i===0||i===f.count-1?0xe0aa24:0x8a9093]);
}

// Only the occupied station is built. The street stays loaded behind this
// scene so a cut in the terrain never exposes the backs of road meshes.
export function createHall(T, boxes, path, station, line, finishes,exitNumber=1) {
  const scene=new T.Scene(), root=new T.Group(), platformRoom=new T.Group(), train=new T.Group();
  let building=root;
  train.name='metro-carriage';
  scene.add(root,platformRoom,train);
  scene.background = new T.Color(0x101927);
  const overhead = new T.HemisphereLight(0xf5faff, 0xc6c0b6, 2.85);
  const key = new T.DirectionalLight(0xfff9ee, 1.23);
  key.position.set(-3, 8, -4);
  const fill=new T.DirectionalLight(0xdbeaff,.67);
  fill.position.set(4,3,-6);
  scene.add(key, overhead, fill);
  const standard = finishes.coat(new T.MeshStandardMaterial({vertexColors:true, roughness:.62}),path.stairEnd+PLATFORM_SPAN/2);
  const lit = new T.MeshBasicMaterial({vertexColors:true, toneMapped:false});
  const lamps = lit.clone();
  lamps.color.setScalar(2.35);
  const glass = finishes.coat(new T.MeshStandardMaterial({color:0x577990, transparent:true, depthWrite:false}),0);
  const gunmetal=0x40494c, steel = 0x8394a0, tile = 0xdbe1e3, white = 0xf7fbff, navy = 0x14293d, ink = 0x252f37;
  const yellow = 0xffc32c, floor = 0x969fa5, stripe = Number.parseInt(line.color.slice(1),16);
  const {flights, hall, gate, landing, bottom} = path;
  const platform=path.stairEnd, edge=platform+PLATFORM_SPAN;
  const y = -bottom, H = -5.1;
  // Rounded shapes of the fare hall, one mesh with the finishes of the boxes.
  const soft=thrifty(softShapes(T,{base:H,near:8,name:'metro-hall-shapes'})), style=hallStyle(station,line);
  const look={...style,accent:stripe}, tunnels=createTunnels(T,scene,finishes,look);
  const mesh = (parent, specs, mat = standard, screenPane=false) => {
    const geo=boxes(specs);
    if (mat===standard || mat===glass) {
      const base=parent===root ? H : parent===platformRoom || parent.parent===platformRoom ? y : 0;
      tagFinish(geo,specs,screenPane ? y : base,screenPane ? 14 : mat===glass ? 9 : 0);
    }
    const m = new T.Mesh(geo, mat);
    parent.add(m);
    return m;
  };
  const shell=[], lights=[];
  const glazing=[], transoms=[], islandSigns=[];
  const face=(parent,kind,w,h,x,b,z,angle=0)=>makePlate(T,parent,kind,w,h,x,b,z,angle);
  // The same direction sign hangs many times in a long hall. One picture serves all of them.
  const printed=new Map();
  function sameSign(parent,w,h,x,b,z,angle,...words) {
    const key=[w,h,...words.map(v=>v?.id ?? v)].join('|'), first=printed.get(key);
    if(!first) {
      const sign=face(parent,'platform',w,h,x,b,z,angle);
      sign.paint(...words);
      printed.set(key,sign.panel);
      return;
    }
    const copy=new T.Mesh(first.geometry,first.material);
    copy.name=first.name;
    copy.position.set(x,b,z);
    copy.rotation.y=angle;
    parent.add(copy);
  }
  // Place the light box behind the printed face and fix it to the soffit.
  function suspended(parent,kind,w,h,x,b,z,ceiling,toward=true) {
    const dir=toward?1:-1, center=z-dir*.081;
    shell.push([w+.042,h+.04,.15,x,b,center,0x333b41],
      [w+.048,.025,.164,x,b-h/2-.01,center,steel]);
    const drop=ceiling-b-h/2;
    if(drop>0) for(const side of [-1,1]) {
      const mount=x+side*w*.37;
      shell.push([.044,drop,.045,mount,ceiling-drop/2,center,steel],
        [.15,.052,.126,mount,ceiling-.021,center,ink]);
    }
    return face(parent,kind,w,h,x,b,z,toward ? 0 : Math.PI);
  }
  function tactile(x,b,z,length,along) {
    const w=along ? .36 : length, d=along?length:.36;
    shell.push([w,.022,d,x,b+.012,z,0xf9bc33]);
    for (const s of [-.1,0,.1]) shell.push([along ? .032 : length,.012,along?length:.032,x+(along?s:0),b+.028,z+(along?0:s),0xd59424]);
  }
  function corridor(z,end,b,rise=0,x=0) {
    const first=shell.length, lamp=lights.length;
    const span=end-z, a=Math.atan2(rise,span), len=Math.hypot(span,rise), mid=(z+end)/2, cy=b-rise/2;
    if (!rise) shell.push([3.6,.2,span,0,b-.1,mid,style.floor,0,0,0,34.25]);
    for (const s of [-1,1]) {
      shell.push([.16,5.6,span,s*1.8,cy+1.75,mid,style.wall,0,0,0,style.kind+.25],
        [.06,.1/Math.cos(a),len,s*1.71,cy+2.33,mid,stripe,a],
        [.05,.14,len,s*1.7,cy+.14,mid,steel,a],
        [.05,.05,len,s*1.7,cy+3.265,mid,0xc9cdcc,a]);
    }
    // White panels with two rows of flush lamps, as in the passages from the street.
    shell.push([3.64,.18,len+.06,0,cy+3.38,mid,style.tint,a,0,0,30.25]);
    const lamps=Math.max(1,Math.round(len/2.4));
    for(let i=0;i<lamps;i++) {
      const u=(i+.5)*span/lamps, v=b-rise*u/span+3.38-.09/Math.cos(a);
      for(const s of [-1,1]) {
        shell.push([.30,.014,1.22,s*.62,v-.002,z+u,0xc9cdcc,a]);
        lights.push([.24,.014,1.16,s*.62,v-.01,z+u,white,a]);
      }
    }
    if(x) {
      for(let i=first;i<shell.length;i++) shell[i][3]+=x;
      for(let i=lamp;i<lights.length;i++) lights[i][3]+=x;
    }
  }
  let last=landing;
  for (const f of flights.slice(2)) {
    if (f.z>last) corridor(last,f.z,f.y);
    corridor(f.z,f.z+f.length,f.y,f.count*f.step);
    for (let i=0;i<f.count;i++) tread(shell,f,i,style.floor);
    last=f.z+f.length;
  }
  if(last>landing) handrails(landing,last);
  // One round rail on each side runs down over every flight and landing.
  function handrails(from,to) {
    const at=z=>{ // height of the nosings
      let v=H;
      for(const f of flights.slice(2)) {
        if(z<=f.z) return f.y;
        if(z<f.z+f.length) return f.y-f.count*f.step*(z-f.z)/f.length;
        v=f.y-f.count*f.step;
      }
      return v;
    };
    const stops=[from,...flights.slice(2).flatMap(f=>[f.z,f.z+f.length]),to].filter((z,i,all)=>!i || z-all[i-1]>.02);
    soft.object(0,(from+to)/2,Infinity);
    for(const s of [-1,1]) {
      const x=s*1.62, pts=stops.map(z=>[x,at(z)+.9,z]);
      const [first]=pts,last=pts.at(-1);
      soft.tube([[s*1.72,first[1],from],...pts,[s*1.72,last[1],to]],.024,0x8394a0,{k:3,n:8});
      for(let z=from+.5;z<to-.2;z+=1.3) shell.push([.1,.018,.03,s*1.67,at(z)+.855,z,0x8394a0]);
    }
  }
  function room(start,end,b,half) {
    const mid=(start+end)/2, span=end-start, paid=end!==edge;
    shell.push([half*2,.25,span,0,b-.125,mid,paid?style.floor:floor,0,0,0,paid?34:1]);
    if(paid) shell.push([half*2,.22,span,0,b+3.73,mid,style.tint,0,0,0,30]);
    for (const s of [-1,1]) {
      if (end!==edge) {
        let cursor=start;
        function wall(a,c) {
          const depth=c-a;
          shell.push([.15,4,depth,s*half,b+1.85,(a+c)/2,style.wall,0,0,0,style.kind],
            [.11,.1,depth,s*(half-.028),b+2.33,(a+c)/2,stripe],[.11,.16,depth,s*(half-.034),b+.08,(a+c)/2,steel]);
          footShade(soft,s*(half-.075),b+.004,(a+c)/2,depth,-s*Math.PI/2,style.floor);
        }
        for(const branch of path.branches) {
          if(s!==branch.side) continue;
          const {line,z,rise}=branch;
          wall(cursor,z-1.15);
          cursor=z+1.15;
          shell.push([.22,.98,2.3,s*half,b+3.21,z,trim],[.18,.62,2.32,s*(half-.05),b+3.05,z,ink]);
          face(root,'platform',2.24,.54,s*(half-.158),b+3.05,z,-s*Math.PI/2)
            .paint(line.name,rise>0?'Upstairs':'Downstairs',line,rise>0?0:2);
          tactile(s*2.2,b,z,4.45,false);
          lights.push([.32,.05,2.32,s*(half-.1),b+2.69,z,white]);
        }
        wall(cursor,end);
      }
      for (const z of [start,end]) {
        if (z===edge || (z===start && end===landing) || (z===landing && s>0)) continue;
        if (end===edge) {
          shell.push([half-1.72,.44,.21,s*(half+1.72)/2,b+3.43,z,0xb4b9b6]);
          const marker=face(building,'passage',2.45,.55,s*4.8,b+2.935,z+.135);
          islandSigns.push(marker);
          const span=half-1.72,mid=s*(half+1.72)/2;
          transoms.push([span,1.04,.16,mid,b+.52,z,0xcbd3c8],
            [span,.175,.198,mid,b+.088,z,0x454949],[span,.088,.34,mid,b+1.04,z,steel],
            [span,.046,.1,mid,b+1.15,z,0x3c484c],
            [span,.16,.064,mid,b+1.68,z+.059,stripe],
            [span,.058,.12,mid,b+2.81,z,0x384044]);
          for(let j=0;j<=12;j++) {
            const u=s*(1.72+span*j/12);
            transoms.push([.051,2.25,.115,u,b+2.14,z,0x334048],
              [.016,2.24,.021,u-s*.023,b+2.14,z+.062,steel]);
          }
          glazing.push([span,2.23,.032,mid,b+2.14,z-.018,white]);
          continue;
        }
        shell.push([half-1.72,4,.12,s*(half+1.72)/2,b+1.86,z,style.wall,0,0,0,style.kind],
          [half-1.72,.1,.15,s*(half+1.72)/2,b+2.33,z,stripe],
          [half-1.72,.24,.15,s*(half+1.72)/2,b+.12,z,steel]);
      }
      const strip=mid+s*1.87;
      if (end===edge) continue;
      for(const x of [-2.4,0,2.4]) {
        lights.push([1.16,.012,.24,x,b+3.616,strip,white]);
        for(const e of [-1,1]) shell.push([1.22,.022,.026,x,b+3.611,strip+e*.133,0xc9cdcc]);
      }
    }
    if(end!==edge) tactile(0,b,mid,span,true);
  }
  // Keep the hall open right up to the fare line. All fixtures are
  // recessed behind the walking zone or in the piers between stairs.
  const maps=[];
  // Mainline walls carry a plain steel rail instead of a line colour.
  const atrium=!!station.intercity, band=atrium?steel:stripe;
  const slide=atrium && (station.hub.plan ? buildTerminal(T,boxes,root,station,true,hall)
    : buildSeoul(T,boxes,root,station,true,hall).slide);
  const {mouths,half,connection}=path.room;
  const back=gate-1.3, span=back-hall, mid=hall+span/2, bay=back-.19;
  const stone=0xbebaab, trim=0x46515b;
  const [skin,coat]=atrium?[stone,12]:[style.wall,style.kind], [cover,cloth]=atrium?[tile,2]:[style.wall,style.kind], ground=atrium?floor:style.floor, polish=atrium?1:34;
  shell.push([half*2,.25,span,0,H-.125,mid,atrium?floor:style.floor,0,0,0,atrium?1:34]);
  if(!atrium) {
    const rows=lampRows(hall,back);
    standard.userData.metroHall.value.set([rows.mid,rows.pitch,rows.n,style.roof==='open'?1:0]);
  }
  // Lit map case in a rounded steel frame, with a ledge on brackets below it.
  function serviceBoard(u) {
    soft.object(u,bay,12);
    soft.box(3.3,1.84,.12,u,H+1.89,bay+.03,steel,{k:3,r:.03});
    soft.box(3.17,1.7,.13,u,H+1.89,bay+.02,0xe3e6e2,{r:.006});
    soft.box(3.36,.045,.4,u,H+.93,bay-.06,steel,{k:3,r:.02});
    for(const s of [-1,0,1]) soft.box(.05,.16,.3,u+s*1.5,H+.83,bay-.02,gunmetal,{r:.012,far:false});
    soft.tube([[u-1.6,H+.86,bay-.27],[u+1.6,H+.86,bay-.27]],.02,steel,{k:3,far:false});
  }
  // Doors beside the paid passage serve the exits behind the hall.
  const rears=mouths.filter(m=>m.side===2).map(m=>m.x).sort((a,b)=>a-b);
  const atRear=(x,reach)=>rears.some(u=>Math.abs(u-x)<reach);
  for(const side of [-1,1]) {
    const far=half-4.55;
    let from=4.55;
    for(const u of [...rears.map(x=>x*side).filter(x=>x>0).sort((a,b)=>a-b),half+1.73]) {
      const w=u-1.73-from,x=side*(from+w/2);
      from=u+1.73;
      if(w<=.01) continue;
      shell.push([w,3.8,.15,x,H+1.85,back,skin,0,0,0,coat],
        [w,.18,.19,x,H+.09,back,atrium?trim:steel]);
      if(atrium) shell.push([w,.54,.26,x,H+3.29,back,trim],[w,.098,.269,x,H+3.13,back,stripe]);
      else {
        shell.push([w,.1,.17,x,H+2.33,back,stripe],[w,.07,.2,x,H+3.585,back,0xd4d8d6]);
        footShade(soft,x,H+.004,back-.075,w,Math.PI,style.floor);
      }
    }
    if(atrium) for(let x=4.55;x<half;x+=1.22)
      if(!atRear(side*x,1.75)) shell.push([.022,2.97,.18,side*x,H+1.5,back,0x767675]);
    // Contrasting stone borders keep the public walkway legible.
    if(atrium) shell.push([.39,.014,span,side*(half-.27),H+.008,mid,0x535e68],
      [far,.014,.51,side*(half+4.55)/2,H+.008,back-.44,0x58646a],
      [far,.012,.071,side*(half+4.55)/2,H+.008,back-.83,steel]);
    // Flush service boards and a stainless ledge in each wing.
    if(!station.intercity) for(let x=6.25;x<half-(side>0 && half>11?6.45:3.65);x+=26.4) {
      // Slide a service board along the wing to clear a doorway.
      const u=[0,2.2,4.4,6.6,8.8].map(d=>side*(x+d)).find(u=>!atRear(u,4) &&
        Math.abs(u)<half-(side>0 && half>11?6.45:3.65));
      if(u==null) continue;
      serviceBoard(u);
      face(root,'station',2.84,.6,u,H+2.29,bay-.076,Math.PI)
        .paint(station.name,station.signEn,line,station.codes?.[line.id]);
      const stops=face(root,'route',3,.63,u,H+1.56,bay-.077,Math.PI);
      maps.push(stops);
    }
  }
  // Openings in the four walls of the same public rectangle. Coordinates on
  // the two short ends run along Z, not along the fare bank. The rear wall (2)
  // is built with the fare bank above, so add only its doorways here.
  const exits=[];
  let connectionPreview;
  for(const side of atrium?[-1,1]:[-1,0,1,2]) {
    const rear=side===2, end=!!side && !rear;
    const extent=end?span/2:half;
    const wall=new T.Group();
    wall.position.set(end?side*half:0,H,end?mid:rear?back:hall);
    wall.rotation.y=-side*Math.PI/2;
    root.add(wall);
    const parts=[],litParts=[],panes=[];
    const offset=m=>end?side*(m.z-mid):rear?-m.x:m.x;
    const openings=connection ? [...mouths,connection] : mouths;
    const bays=openings.filter(m=>m.side===side).sort((a,b)=>offset(a)-offset(b));
    let boundary=-extent;
    function partition(to) {
      const w=to-boundary,x=(to+boundary)/2;
      if(w<=0 || rear) return;
      if(path.room.up && !side && w>4) {
        parts.push([w,.97,.16,x,.46,0,skin,0,0,0,coat],[w,.1,.17,x,.83,0,stripe],
          [w,.55,.19,x,3.4,0,trim],[w,.07,.26,x,.96,0,steel],
          [w,.082,.16,x,2.71,0,steel],[w,.07,.14,x,1.22,.08,steel]);
        panes.push([w,2.18,.04,x,2.04,0,white]);
        for(let j=boundary;j<to;j+=1.55) parts.push([.07,2.22,.18,j,2.05,0,trim]);
        return;
      }
      parts.push([w,3.8,.16,x,1.85,0,cover,0,0,0,cloth],[w,.15,.2,x,.08,0,steel]);
      if(atrium) parts.push([w,.23,.18,x,1.55,0,band],[w,.12,.21,x,3.43,0,trim]);
      else {
        // Cornice under the soffit, a slim line colour above eye level.
        parts.push([w,.1,.175,x,2.33,0,band],[w,.07,.21,x,3.585,0,0xd4d8d6]);
        const yaw=wall.rotation.y;
        footShade(soft,wall.position.x+Math.cos(yaw)*x+Math.sin(yaw)*.08,H+.004,
          wall.position.z-Math.sin(yaw)*x+Math.cos(yaw)*.08,w,yaw,style.floor);
      }
      if(atrium) for(let j=boundary+1.24;j<to;j+=1.24) parts.push([.012,3.27,.17,j,1.75,0,0x979f9f]);
    }
    for(const m of bays) {
      const x=offset(m);
      partition(x-1.73);
      boundary=x+1.73;
      if(atrium) parts.push([3.46,.55,.19,x,3.48,0,steel],[2.48,.61,.16,x,2.75,.02,ink]);
      else parts.push([3.46,.46,.16,x,3.43,0,cover,0,0,0,cloth],[2.43,.57,.13,x,2.75,.035,ink],
        [3.46,.12,.25,x,3.2,0,steel],...[-1,1].map(s=>[.05,.14,.05,x+s*.9,3.09,.03,steel]));
      parts.push([3.5,.2,vestibule,x,-.1,-vestibule/2,ground,0,0,0,polish],
        [3.55,.14,vestibule,x,3.32,-vestibule/2,atrium?tile:style.tint,0,0,0,atrium?2:30]);
      for(const s of [-1,1]) {
        const u=x+s*1.92;
        if(atrium) parts.push([.38,3.58,.52,u,1.79,0,stone],[.406,.19,.54,u,.095,0,trim],
          [.39,.16,.53,u,1.55,0,band],[.392,.046,.538,u,2.24,0,steel]);
        else {
          // Rounded pier with a brushed steel guard at hand and trolley height.
          const yaw=wall.rotation.y,px=wall.position.x+Math.cos(yaw)*u,pz=wall.position.z-Math.sin(yaw)*u;
          soft.place(px,H,pz,yaw,12);
          soft.box(.38,3.6,.5,0,1.8,0,style.wall,{k:style.kind,r:.045});
          soft.box(.396,1.2,.516,0,.6,0,steel,{k:3,r:.05});
          soft.box(.41,.14,.53,0,.07,0,gunmetal,{r:.052});
          ring(soft,.38,.5,0,2.33,0,stripe,.045);
        }
        parts.push([.14,3.36,vestibule,x+s*1.8,1.65,-vestibule/2,cover,0,0,0,cloth]);
      }
      if(m===connection) {
        const main=m.target.intercity ? '기차 타는 곳' : '지하철 환승';
        face(wall,'platform',2.36,.51,x,2.75,.109)
          .paint(main,m.target.intercity?'Trains':'Metro',m.line);
        const reach=side?half:span/2;
        parts.push(
          [.39,.021,reach,x,.022,reach/2,0xe5ab36]);
        for(const k of [-1,1]) litParts.push([.064,2.41,.048,x+1.67*k,1.28,.11,0x5fd2a4]);
        continue;
      }
      face(wall,'exit',2.36,.51,x,2.75,.109).paint(m.exit.number,null,null,m.slope>0?2:0);
      sameSign(wall,2.36,.51,x,2.75,-.07,Math.PI,'타는 곳','Platforms',line,end?0:Math.sign(x));
      const reach=end?half:span/2;
      parts.push([.35,.016,reach+vestibule,x,.012,(reach-vestibule)/2,0xe6ac2c,0,0,0,7]);
      litParts.push([3.15,.046,.24,x,3.2,-1,white]);
      // Other doors show their own stair landings from inside the room.
      // Swap only the selected one for the full route as the player enters.
      const route=entranceRoute(path,path.room,m);
      const sight=doorReach(route,true);
      const split=splitAtLanding(route,sight);
      const landing=corridorPart(route,split,route.points.length-2);
      exits.push({mouth:m,end:landing,split,sight,near:side===2?route.points.slice(split):[]});
    }
    partition(extent);
    mesh(wall,parts);
    if(litParts.length) mesh(wall,litParts,lamps);
    if(panes.length) mesh(wall,panes,glass);
  }
  tactile(0,H,mid,half*2-.3,false);
  tactile(0,H,(mid+back)/2,back-mid,true);
  if(atrium) for(const m of mouths) tactile(m.x,H,(mid+hall)/2,mid-hall,true);
  const columns=[],rods=[];
  if(!atrium) for(let u=9;u<half-4;u+=12) for(const side of [-1,1]) {
    const x=side*u;
    for(const z of [hall+1.15,back-1.23]) {
      if(z>mid && atRear(x,2.2)) continue;
      columns.push([x,z]);
    }
    for(const dir of [-1,1]) {
      const hang=(...words)=>sameSign(root,3,.54,x+dir*.085,H+2.8,mid,dir*Math.PI/2,...words);
      if(dir===side) hang('타는 곳','Platforms',line);
      else if(connection?.side===side) hang(connection.target.intercity?'기차 타는 곳':'지하철 환승',
        connection.target.intercity?'Trains':'Metro',connection.line);
      else {
        const refs=mouths.filter(m=>m.side===side).map(m=>m.exit.number);
        hang(refs.length?'나가는 곳 '+refs.join(', '):station.name+'역',
          refs.length?'Exit':station.signEn,line);
      }
    }
    soft.object(x,mid,14);
    soft.box(.15,.6,3.08,x,H+2.8,mid,ink,{r:.02});
    soft.box(.17,.03,3.1,x,H+3.1,mid,steel,{k:3,far:false});
    for(const s of [-1,1]) rods.push([x,H+3.1,mid+s*1.2]);
  }
  if(!atrium) dressHall({soft,shell,lights,style,stripe,H,hall,back,half,columns,rods});
  room(back,landing,H,4.55);
  suspended(building,'platform',3.06,.62,0,H+2.68,gate-.59,H+3.58,false)
    .paint('타는 곳',station.id==='konkuk'?(line.id==='2'?'3F  Platforms':'B3  Platforms'):'Platforms',
      line,path.bottom<=5.1?0:2);
  for(const {line:other,rise,side,z} of path.branches) {
    const near=z<gate+4;
    suspended(building,'platform',2.26,.54,side*2.91,H+2.72,near?gate-.59:z-1.6,H+3.58,false)
      .paint(other.name,rise>0?'Upstairs':'Downstairs',other,-side);
  }
  const exitSign=suspended(building,'exit',2.76,.59,0,H+2.68,gate+.59,H+3.58);
  exitSign.paint(exitNumber);
  for(const side of [-1,1]) {
    const u=side*4.28;
    if(atrium) shell.push([.47,3.6,.56,u,H+1.8,gate,tile],[.48,.18,.57,u,H+.09,gate,trim],
      [.48,.38,.57,u,H+2.41,gate,stripe],[.06,1.28,1.22,side*3.93,H+.64,gate,steel]);
    else {
      soft.object(u,gate,12);
      soft.box(.47,3.6,.56,u,H+1.8,gate,style.wall,{k:style.kind,r:.04});
      soft.box(.486,1.2,.576,u,H+.6,gate,steel,{k:3,r:.045});
      ring(soft,.47,.56,u,H+2.33,gate,stripe,.04);
    }
    if(atrium) for(const dx of [-.56,.56]) lights.push([.044,.039,3.89,u+dx,H+3.33,gate+.79,white]);
  }
  if(!atrium) fitHall({T,root,face,soft,lights,path,floor:style.floor});
  const departures=station.intercity ? furnishTerminal({T,root,face,station,path,shell,lights,H,mid,back,half,
    material:standard,glazed:specs=>mesh(root,specs,glass)}) : null;
  // Mainline stations took their gates out in 2009. rail-fittings.js draws the line of the paid area.
  const readers=atrium ? {types:['open','open','open','open','open'],update(){}} : createReaders({T,root,soft,lights,station,line,H,gate,floor:style.floor,material:standard});
  const luggage=atrium ? createLuggage(T,scene) : null;
  const elevator=path.levelGate ? {update(){}} : buildElevator({T,root,mesh,face,shell,lights,lamps,path,style});
  if(path.levelGate) shell.push([2.84,3.78,.18,3.13,H+1.85,landing,tile]);
  // Common lower landing with the return passage from the elevator on +X.
  shell.push([6.19,.23,2.64,1.31,y-.115,platform-1.32,style.floor,0,0,0,34.25],
    [6.19,.2,2.64,1.31,y+3.36,platform-1.32,style.tint,0,0,0,30.25],
    [.15,3.39,2.64,-1.8,y+1.68,platform-1.32,style.wall,0,0,0,style.kind+.25]);
  if(path.levelGate) shell.push([.15,3.39,2.64,1.8,y+1.68,platform-1.32,style.wall,0,0,0,style.kind+.25]);
  tactile(0,y,platform-1.32,2.64,true);
  for(const x of path.levelGate?[-.62,.62]:[-.62,.62,2.4,3.6]) {
    shell.push([.30,.014,1.22,x,y+3.255,platform-1.32,0xc9cdcc]);
    lights.push([.24,.014,1.16,x,y+3.247,platform-1.32,white]);
  }
  mesh(building,shell); mesh(building,lights,lamps);
  soft.build(standard,root);
  shell.length=lights.length=0;
  building=platformRoom;
  room(platform,edge,y,WALL);
  const clerestory=mesh(building,glazing,glass), frames=mesh(building,transoms);
  const exitBox=suspended(building,'exit',2.69,.57,0,y+2.69,platform+.36,y+3.55);
  // Steel jambs and a recessed lintel around the exit, with warning strips.
  for (const s of [-1,1]) shell.push([.115,3.2,.27,s*1.75,y+1.60,platform+.036,steel],
    [.026,3.18,.035,s*1.68,y+1.59,platform+.168,ink]);
  shell.push([3.5,.27,.28,0,y+3.115,platform+.04,0x35434a]);
  for(let j=-16;j<=16;j++) shell.push([.069,.096,.018,j*.099,y+2.35,platform+.317,
    j%2 ? yellow:ink,0,0,-.39]);

  // Stop the directional ribs at the warning surface, clear of the sill.
  const warning=edge-.914;
  tactile(0,y,(platform+warning-.18)/2,warning-.18-platform,true);
  for(let i=-3;i<=3;i++) {
    const x=i*4.8;
    // A coach has doors every 9.6 m. Keep the warning strip continuous
    // between them without painting a boarding arrow under a window.
    if(line.brand && i%2) {
      if(i<3) tactile(x+2.4,y,warning,2.7,false);
      tactile(x,y,warning,2.1,false);
      continue;
    }
    shell.push([2.097,.023,.36,x,y+.013,warning,0xf9bc33],
      [2.115,.016,.374,x,y+.01,edge-.513,0xb6b3a9]);
    const spot=face(building,'boarding',1.99,.283,x,y+.022,edge-.513);
    spot.panel.rotation.set(-Math.PI/2,Math.PI,0,'YXZ');
    spot.paint(line.brand?String(2-i/2):['1-1','1-2','2-1','2-2','2-3','3-1','3-2'][i+3]);
    if(i<3) tactile(x+2.4,y,warning,2.7,false);
    for(const s of [-1,1]) {
      const u=x+s*1.264;
      shell.push([.277,.019,.287,u,y+.011,edge-1.289,steel],
        [.246,.022,.257,u,y+.012,edge-1.289,0x495157],
        [.231,.024,.238,u,y+.013,edge-1.289,0x80888b],
        [.047,.026,.016,u,y+.014,edge-1.21,ink]);
    }
  }
  for(const side of [-1,1]) tactile(side*(WALL+15.45)/2,y,warning,WALL-15.45,false);
  const platformSign=line.brand && suspended(building,'platform',3.33,.57,0,y+2.78,platform+1.86,y+3.6,false);
  if(line.brand) {
    for(let i=-3;i<=3;i++) {
      const x=i*4.8;
      shell.push([.17,.22,edge-platform,x,y+3.46,(edge+platform)/2,steel],
        [.084,.13,2.3,x,y+3.06,edge-1.1,steel,-.29]);
    }
    shell.push([2*WALL+2.3,.16,.26,0,y+3.27,edge-.33,stripe]);
  }
  const bed=1.7+HALF_TRACKS, box=2*BOX+.01;
  shell.push([2*WALL-.2,.05,.19,0,y,edge-.13,0xf7df84],[box,.17,bed,0,y-1.335,edge+bed/2,ink],
    [box,.23,bed,0,y+3.87,edge+bed/2,ink]);
  // Continue the pair of railheads and sleepers through the station.
  const iron=[];
  for(const s of [-1,1]) {
    const z=edge+1.7+s*.72;
    iron.push([box,.16,.064,0,y-1.07,z,0x565f66],[box,.045,.11,0,y-.986,z,0xc8cfd5]);
  }
  for(let i=-13;i<=13;i++) iron.push([.23,.17,2.44,1.35*i,y-1.174,edge+1.7,0x615a54]);
  const rails=mesh(building,iron);
  rails.name='metro-station-rails';
  const wall=mesh(building,[[box+.19,5,.18,0,y+1.3,edge+4.23,0x303b45]]);
  const daylight=mesh(building,[[box+.19,1,.15,0,y-.12,edge+4.23,tile],
    ...Array.from({length:11},(_,i)=>[.16,4.2,.19,(i-5)*3.6,y+1.75,edge+4.23,steel])]);
  // A single nameplate above the bench. On an island both centre bays
  // are walk-throughs, so the furnishings move out by one column span.
  const furniture=new T.Group(), hydrant=new T.Group();
  platformRoom.add(furniture,hydrant);
  const seats=[],safety=[];
  const benchMaterial=finishes.coat(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),0);
  const exitPost=line.id==='신림' || line.id==='우이신설'
    ? face(platformRoom,'exitPost',.399,2.414,2.282,y+1.435,platform+.137) : null;
  const stationPlate=face(furniture,'station',3.17,.864,4.8,y+1.72,platform+.227);
  const cabinet=face(hydrant,'fire',.55,.157,-4.8,y+1.06,platform+.344);
  cabinet.paint('소화전','FIRE HYDRANT');
  safety.push([.854,1.29,.286,-4.8,y+.851,platform+.18,0x394449],
    [.825,1.268,.038,-4.8,y+.85,platform+.305,steel],
    [.738,.852,.018,-4.8,y+.693,platform+.329,0xbbc4c5],
    [.738,.239,.018,-4.8,y+1.303,platform+.329,0x949fa3],
    [.06,.127,.03,-5.08,y+.721,platform+.357,0x28353c],
    [.15,.15,.043,-4.98,y+1.302,platform+.36,0x344147],
    [.102,.102,.04,-4.98,y+1.302,platform+.39,0xf83018],
    [.19,.062,.05,-4.65,y+1.302,platform+.358,ink]);
  for(let i=0;i<4;i++) safety.push([.285,.012,.016,-4.8,y+.344+.036*i,platform+.343,ink]);

  for (const s of [-1,1]) {
    const x=s>0 ? 4.8 : -9.6;
    shell.push([box+.19,.15,.09,0,y-1,edge+1.69+s*.72,steel]);
    const parts=s>0 ? seats : shell;
    parts.push(
      [3.18,.094,.25,x,y+.31,platform+.46,0x3b4343],
      [3.22,.057,.51,x,y+.39,platform+.47,steel]);
    for (const offset of [-1.18,1.18]) {
      parts.push([.14,.36,.32,x+offset,y+.18,platform+.49,steel],
        [.32,.041,.49,x+offset,y+.023,platform+.49,0x414843]);
      if(s>0) parts.push([.048,1.24,.049,x+offset,y+1.15,platform+.183,steel]);
    }
    const bench=profiles(T);
    if(line.id==='우이신설' || line.id==='신림') {
      for(let j=0;j<6;j++) parts.push([3.16,.047,.074,x,y+.447,platform+.255+j*.086,
        j%2?0xae784b:0xb78255]);
    } else {
      for(let j=-2;j<=2;j++) bench.seat(j*.609,-1,false,true);
    }
    for(const u of [-1.51,1.51]) {
      bench.tube([[u,.335,.82],[u,.599,.829],[u,.644,.782],[u,.647,.431],
        [u,.613,.383],[u,.354,.383]],.024,steel);
    }
    const moulding=new T.Mesh(bench.bake(),benchMaterial);
    moulding.name='metro-waiting-seats';
    moulding.position.set(x,y,platform-.146);
    (s>0?furniture:building).add(moulding);
  }
  // Area map and exit guide, one sheet and one draw for every bay.
  const guide=face(platformRoom,'info',2.4,1.4,0,0,0);
  guide.panel.removeFromParent();
  const guides=new T.InstancedMesh(guide.panel.geometry,guide.panel.material,2);
  guides.name=guide.panel.name;
  guides.frustumCulled=false;
  platformRoom.add(guides);
  const architecture=createArchitecture({T,parent:platformRoom,standard,mesh,lamps,y,platform,line,stripe});
  const board=suspended(building,'led',2.62,.406,-2.4,y+2.917,edge-2.16,y+3.55,false);
  const deckShell=mesh(building,shell);
  // Share the actual track bed, platform and roof across nearby stops.
  // The active stop alone owns signs, passengers and moving doors.
  const approaches=new T.Group();
  approaches.name='metro-approaches';
  scene.add(approaches);
  function place(group,p) {
    const v=shift(p,0,-edge-1.7);
    group.position.set(v.x,v.y+bottom,v.z);
    group.rotation.y=v.yaw;
  }
  function follow(run,index,distance,shown) {
    const nearby=tunnels.follow(run,index,distance,shown);
    if(!nearby) return;
    while(approaches.children.length>nearby.length) approaches.remove(approaches.children.at(-1));
    for(const [slot,{deck:p,paired}] of nearby.entries()) {
      let pair=approaches.children[slot];
      if(!pair) {
        pair=new T.Group();
        approaches.add(pair);
        for(let j=0;j<2;j++) {
          const side=new T.Group();
          for(const m of [deckShell,rails]) side.add(new T.Mesh(m.geometry,m.material));
          pair.add(side);
        }
      }
      place(pair.children[0],p);
      pair.children[1].visible=paired;
      if(paired) place(pair.children[1],{x:2*p.axis.x-p.x,y:p.y,z:2*p.axis.z-p.z,yaw:p.yaw+Math.PI});
    }
  }
  let screen;
  const coach=buildTrain(T,train,line,mesh,finishes,glass,lamps);
  const shadows=footShadows(T,scene);
  const crowd=createCrowd(train,platformRoom,edge,y);
  function interior(destination,detail,hour,age,closed,run,index) {
    coach.update(destination,detail,run,index);
    screen?.route(run,index);
    crowd.update(hour,age,closed,run,index);
  }
  // End walls are generated for the actual interchange. Leave a clear
  // opening at each signed threshold, including branch-to-branch changes.
  const ends=new T.Group(),previews=new T.Group(), eye=new T.Vector3(), ahead=new T.Vector3();
  let fittings;
  platformRoom.add(ends);
  scene.add(previews);
  function clearEnds() {
    for (const group of [ends,previews]) {
      group.traverse(m=>{
        if (!m.isMesh) return;
        m.geometry.dispose();
        if (m.material!==standard && m.material!==lit) {
          m.material.map?.dispose();
          m.material.dispose();
        }
      });
      group.clear();
    }
  }
  function sideDoors(deck,doors) {
    clearEnds();
    const walls=[];
    for (const side of [-1,1]) {
      const x=side*WALL;
      let last=0;
      function wall(to) {
        const d=to-last;
        if (d>.001) walls.push(architecture.endPanel(.15,4,d,x,y+1.85,edge-last-d/2),
          [.172,.132,d,x,y+1.678,edge-last-d/2,stripe],[.17,.023,d,x,y+1.79,edge-last-d/2,stripe],
          [.19,.16,d,x,y+.08,edge-last-d/2,0x40494c],[.2,.024,d,x,y+.174,edge-last-d/2,steel]);
      }
      const openings=doors.filter(p=>p.side===side).sort((a,b)=>a.inset-b.inset);
      for (const p of openings) {
        const half=p.half,z=edge-p.inset;
        wall(p.inset-half);
        last=p.inset+half;
        walls.push(architecture.endPanel(.15,1.12,half*2,x,y+3.29,z));
        const next=p.platform.next;
        const main=p.hint || p.line.name;
        const english=p.hint && next?.signEn ? next.signEn : p.hint ? '' : 'Transfer';
        face(ends,'passage',2*half-.08,.546,x-side*.17,y+3.025,z,-side*Math.PI/2)
          .paint(main,english,p.line);
        const stub=transferMesh(T,approachSteps(deck,p,p.rise),p.line.color,finishes,station);
        stub.userData.portal=p;
        previews.add(stub);
      }
      wall(PLATFORM_SPAN);
    }
    mesh(ends,walls);
    fittings=architecture.fit(doors,ends,!!exitPost);
  }
  const branchStairs=path.branches.map(branch=>{
    const {link}=branch;
    const stairs=transferMesh(T,doorway(link),branch.line.color,finishes,station);
    stairs.userData.portal=branch;
    // A transfer stair may cross a passage behind the hall on
    // the same storey. The two doorways are never in view of each other.
    stairs.userData.crossed=exits.some(e=>e.mouth.side===2 && e.near.some(p=>link.points.some(q=>
      Math.abs(p.y-q.y)<3.5 && Math.hypot(p.x-q.x,p.z-q.z)<3.4)));
    scene.add(stairs);
    return stairs;
  });
  const fromHall=doorReach(path.link),fromDeck=doorReach(path.link,true);
  // A level gate can see the platform access right through the readers.
  // Down the stairs the passage at their foot shows from the readers on.
  const accessStart=path.levelGate ? path.hall : path.gate-2;
  const deckStart=fromDeck===path.link.length ? (path.levelGate ? path.hall : path.landing) : path.platform-fromDeck;
  let lastStop,lastDeck,outer,selected;
  function entrance(route) {
    if(outer) {
      outer.removeFromParent();
      outer.geometry.dispose();
      outer.material.dispose();
    }
    selected=route && exits.find(e=>e.mouth===path.mouth);
    outer=selected && corridorPart(route,0,selected.split);
  }
  function splitAtLanding(route,reach) {
    let i=route.points.length-3;
    while(i>1 && route.points[i].d>route.length-reach) i--;
    return i;
  }
  function corridorPart(route,first,last) {
    const points=route.points.slice(first,last+1);
    const start=points[0].d;
    const curve={accent:stripe,points:points.map(p=>({...p,d:p.d-start})),
      at:d=>route.at(start+d),length:points.at(-1).d-start};
    const part=transferMesh(T,curve,null,finishes,null,look);
    part.name='metro-stair-link';
    scene.add(part);
    return part;
  }
  return {
    scene,root,train,luggage,aim:departures?.aim || ((p,d)=>soft.aim(p.x,p.z,d.x,d.z)),tunnels,follow,entrance,sideDoors,departures,architecture,interior,platformRoom,
    // Lists the fittings near the eye in full. Both vectors are in the space of the world.
    aimPlatform(from,to) {
      if(!fittings || !platformRoom.visible) return;
      platformRoom.worldToLocal(eye.copy(from));
      ahead.copy(to).applyAxisAngle(platformRoom.up,-platformRoom.rotation.y);
      fittings.aim(eye.x,eye.z,ahead.x,ahead.z);
    },
    readers,elevator,crowd,shadows,dashboard:coach.dashboard,view:coach.view,cabEye:coach.eye,
    pair(p) {
      if(!p.island) wall.visible=daylight.visible=false;
    },
    hasEntrance() {return atrium || !!outer;},
    destination(number) {exitNumber=number;exitSign.paint(number);lastStop=null;},
    rear(text) {
      for(const marker of islandSigns) {
        marker.panel.visible=!!text;
        if(text) marker.paint(text,'Opposite platform',line);
      }
    },
    connection(link,targetLine) {
      const preview=doorway(link);
      connectionPreview=transferMesh(T,preview,targetLine.color,finishes,
        station.intercity?station:connection.target);
      wayfinding(T,connectionPreview,link,line,targetLine,preview.length);
      connectionPreview.name='metro-hub-approach';
      scene.add(connectionPreview);
    },
    passage(portal) {
      if(connectionPreview) connectionPreview.userData.active=portal===connection;
      for(const stairs of branchStairs) stairs.userData.active=portal===stairs.userData.portal;
      for (const m of previews.children) m.visible=m.userData.portal!==portal;
    },
    layers(path,z,riding,visible=true,x=0) {
      if(slide && !riding) {
        const {mouth,lip,hall,route}=path;
        const p=z<hall ? route.at(z-lip) : null;
        const {yaw,x:u,z:v}=mouth.lip;
        // Project the stair route onto each station's entrance normal.
        slide(x+mouth.x,p ? (p.x-u)*Math.sin(yaw)+(p.z-v)*Math.cos(yaw) : Infinity);
      }
      // Keep thresholds and their landings together. A staircase can
      // still see the exits across the entire hall past the fare line.
      const entering=visible && !riding && z<path.hall;
      root.visible=visible && !riding && (!selected || z>=path.hall-selected.sight) &&
        (fromHall===path.link.length || z<=path.stairEnd+fromHall);
      if(outer) outer.visible=entering;
      // Seen through a transfer door, landings behind the same wall
      // cannot be visible. A folded one can cross the camera in Suseo.
      const crossing=connectionPreview?.userData.active;
      // From the paid side the wall beside the gates hides its own doors.
      const paid=z>back+3.3, rearEntry=entering && path.mouth?.side===2;
      for(const exit of exits) exit.end.visible=(root.visible && !(paid && exit.mouth.side===2) && (!crossing || exit.mouth.side!==connection.side)) ||
        (entering && exit===selected);
      for(const stairs of branchStairs) stairs.visible=root.visible && !stairs.userData.active &&
        !rearEntry && (!stairs.userData.crossed || z>back);
      if(connectionPreview) connectionPreview.visible=root.visible && !connectionPreview.userData.active;
      const rail=visible && (riding || z>=deckStart);
      approaches.visible=previews.visible=train.visible=platformRoom.visible=rail;
      const access=tunnels.visible(rail || (visible && z>=accessStart),rail);
      this.foreground=null;
      if(entering && outer && root.visible) this.foreground=[outer,selected.end];
      if(!riding && z>path.stairEnd && z<path.platform && (root.visible || rail))
        this.foreground=[access];
    },
    dock(p,run,index) {
      if(run.order[index]===station && maps.length) {
        const start=Math.max(0,Math.min(index-2,run.order.length-5));
        const labels=run.order.slice(start,start+5).map(s=>s.labelName || s.name);
        for(const map of maps) map.paint(labels,index-start,line);
      }
      lastDeck=p;
      // Gangbyeon has waist-high gates. Keep the full screen elsewhere.
      if(line.brand) {
        const number=platformNumber(run.order[index],line,run);
        platformSign.paint(number+'번 타는 곳',run.order[index+1]?run.order.at(-1).name+' 방면':'하차 전용',line);
      }
      const low=p.openAir && p.name==='강변';
      if(!line.brand && (!screen || screen.low!==low)) {
        screen?.dispose();
        screen=buildScreen(T,platformRoom,mesh,glass,line,y,edge,low);
      }
      screen?.route(run,index);
      furniture.position.x=p.island?4.8:0;
      hydrant.visible=!p.island;
      // The hydrant cabinet and seat frames share the draw of the walls.
      architecture.dock(run.order[index],p,[...(p.island?[]:safety),
        ...(p.island?seats.map(([w,h,d,x,...rest])=>[w,h,d,x+4.8,...rest]):seats)]);
      const {boards}=architecture;
      guides.visible=!!boards.length;
      if(boards.length) {
        guides.count=boards.length;
        boards.forEach((x,i)=>guides.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y+1.67,platform+.172)));
        guides.instanceMatrix.needsUpdate=true;
        guide.paint(run.order[index],run,line,index);
      }
      clerestory.visible=frames.visible=!!p.openAir;
      // Sinchon and Unyeon have daylight at the ends but run under
      // station buildings. Keep the solid wall opposite the platform.
      const exposed=p.openAir && !p.covered;
      overhead.color.setHex(exposed?0xe0efff:0xfff7e8);
      key.intensity=exposed?1.72:p.covered?1.36:1.17;
      wall.visible=!exposed; daylight.visible=!!exposed;
      place(platformRoom,p);
    },
    update(open, pose, message, canBoard, stop) {
      screen?.move(open,canBoard);
      const current=stop.labelName;
      board.paint(line.brand?line.name:current+'역',message);
      if (lastStop!==stop) {
        const number=stop===station ? exitNumber : stop.exits?.[0]?.[3] || 1;
        exitBox.paint(number);
        if(exitPost) {
          exitPost.panel.visible=['ov-073','ov-222'].includes(stop.id);
          if(exitPost.panel.visible) exitPost.paint(number,stop.id==='ov-222'?'yellow':'dark');
        }
        stationPlate.paint(stop.name==='서울역'?stop.name:current,stop.signEn || '',line,
          stop.codes?.[line.id]);
        lastStop=stop;
      }

      for(const leaf of coach.doors) {
        leaf.position.x=leaf.userData.side===(lastDeck.island?1:-1)?leaf.userData.dx*open*.96:0;
      }

      train.position.set(pose.x,pose.y,pose.z);
      train.rotation.y=pose.axis?.yaw ?? pose.yaw;
    },
    dispose() {
      clearEnds();
      if (this.other) {
        this.other.scene.add(this.other.train,this.other.platformRoom);
        this.other.dispose();
      }

      entrance(null);
      for(const {end} of exits) removeTransfer(end);
      for(const m of branchStairs) removeTransfer(m);
      if(connectionPreview) removeTransfer(connectionPreview);
      screen?.dispose();
      benchMaterial.dispose();
      guides.dispose();
      shadows.dispose();
      luggage?.dispose();
      readers.dispose?.();
      coach.dispose();
      approaches.clear();
      tunnels.dispose();
      scene.traverse(o=>{ if(o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); if(o.material.map || atrium)o.material.dispose(); } });
      standard.dispose(); lit.dispose(); lamps.dispose(); glass.dispose();
    }
  };
}

// The pavement and terrain are streamed independently. Draw the real first
// flights through an opening in the canopy floor with the street camera.
// Share the stair geometry and lights between all visible street apertures.
export function createOpening(T, boxes, world, renderer, camera, path, holes, pavement) {
  const stairs=new T.Scene(), specs=[], trim=[];
  stairs.background=new T.Color(0x172839);
  // The same pair of escalators as inside, at the level of the pavement.
  const run=[{x:0,y:0,z:0,yaw:0}];
  for (const f of path.flights.slice(0,2)) {
    if(f.z) run.push({x:0,y:f.y,z:f.z,yaw:0});
    for(let i=1;i<=f.count;i++) run.push({x:0,y:f.y-i*f.step,z:f.z+i*.3,yaw:0,step:true});
  }
  const [belt]=fitBelts(run).belts;
  const [upper,lower]=path.flights;
  const foot={z:lower.z+lower.length,y:lower.y-lower.count*lower.step};
  // One even slope from the first flight over its landing to the hall.
  const second={z:upper.length,y:lower.y,length:foot.z-upper.length};
  second.step=(second.y-foot.y)*.3/second.length;
  for (const f of [upper,second]) {
    const end=f.z+f.length, b=f.y-f.length*f.step/.3, tail=f.z?1.65:0;
    if(tail) specs.push([3.55,.15,1.68,0,b-.075,end+.83,0x748795]);
    for(const s of [-1,1]) {
      const a=Math.atan2(f.step,.3), len=f.length/Math.cos(a), mid=f.z+f.length/2;
      const h=.115-b, depth=f.length+tail;
      // Cut off the wall at pavement height. A wall protruding above
      // the portal obscures the treads from oblique street views.
      specs.push([.18,h,depth,1.8*s,b+h/2,f.z+depth/2,0xd0d3cc]);
      for(let u=.6;u<depth;u+=.6)
        specs.push([.015,h,.012,1.709*s,b+h/2,f.z+u,0x939994]);
      for(let u=.3;u<h;u+=.3)
        specs.push([.014,.012,depth,1.709*s,b+u,f.z+depth/2,0x939994]);
      // Balustrades of the two belts: [x, width, foot, height, colour].
      for(const [x,w,y,h,hex] of [[s*.17,.35,.42,.84,0xb7c1c5],[s*1.57,.36,.42,.84,0xb7c1c5],
        [s*.345,.09,.88,.09,0x1c2226],[s*1.4,.09,.88,.09,0x1c2226]]) {
        specs.push([w,h,len,x,(b+f.y)/2+y,mid,hex,a]);
      }
      trim.push([.038,.145,len,s*1.69,(b+f.y)/2+1.48,mid,0xffffff,a]);
      if(tail) trim.push([.038,.145,tail,s*1.69,b+1.48,end+tail/2,0xffffff]);
    }
  }
  specs.push([3.55,3.65,.18,0,-3.36,path.hall+1.62,0x827e77],
    [3.55,.25,.18,0,-3.54,path.hall+1.5,0x40474a],
    [3.6,.14,7.11,0,-.17,8.975,0x555e65]);
  for (const z of [5.55,7.2,9.3,11.4]) {
    specs.push([3.6,.08,.25,0,-.25,z,0x414a50],[2.97,.047,.15,0,-.302,z,0xf5faff]);
  }
  const stripe=new T.Mesh(boxes(trim),new T.MeshStandardMaterial({roughness:.38}));
  const moving=stepGeometry(T,belt);
  const steps=new T.Mesh(boxes(specs,[moving.geometry]),new T.MeshStandardMaterial({vertexColors:true}));
  if(steps.geometry.attributes.position) {
    const glide=new Float32Array(steps.geometry.attributes.position.count*3);
    glide.set(moving.glide,glide.length-moving.glide.length);
    steps.geometry.setAttribute('glide',new T.BufferAttribute(glide,3));
    steps.material.onBeforeCompile=glideShader;
    steps.material.customProgramCacheKey=()=>'metro-escalator';
  }
  // Skylight falls off below the sidewalk. Keep the leading edge of
  // each step distinct from the tiled side walls even in a small opening.
  const {position,color}=steps.geometry.attributes;
  if (color) for(let i=0;i<position.count;i++) {
    const shade=.24+.76*Math.exp(Math.min(0,position.getY(i))*.87);
    color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade);
  }
  const sun=new T.DirectionalLight(0xfff8e9,1.48);
  sun.position.set(-3,6,-4);
  steps.add(stripe);
  stairs.add(steps,sun,new T.HemisphereLight(0xe7f3ff,0x9fadb8,2.35));
  const view=new T.PerspectiveCamera(), corner=new T.Vector3(), windows=[];
  const plane=new T.PlaneGeometry(3.14,5.02);
  function makeWindow(near) {
    const target=near?new T.WebGLRenderTarget(768,512):new T.WebGLRenderTarget(160,112);
    const crop=new T.Matrix4();
    const surface=new T.Mesh(plane,new T.ShaderMaterial({
      uniforms:{image:{value:target.texture},crop:{value:crop}},
      vertexShader:`
        uniform mat4 crop;
        varying vec4 projected;
        void main() {
          gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
          projected=crop * vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec4 projected;
        uniform sampler2D image;
        void main() {
          gl_FragColor=texture2D(image, .5+.5*projected.xy/projected.w);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    surface.rotation.order='YXZ';
    surface.rotation.x=-Math.PI/2;
    surface.visible=false;
    world.add(surface);
    return {target,surface,crop,at:-9,x:0,y:0,z:0,eye:new T.Vector3(),turn:new T.Quaternion()};
  }
  // A small far view stays as it is for up to two frames while the camera
  // hardly moves or turns, so one of them is drawn a frame, not all three.
  // crop holds the whole way from the mouth to the picture as it was drawn:
  // the picture lies still on the ground meanwhile.
  const TURN=Math.cos(.035/2);
  function still(w,{x,y,z},index) {
    const age=turn-w.at;
    return age>0 && age<3 && (turn+index)%3!==0 && w.x===x && w.y===y && w.z===z &&
      camera.position.distanceToSquared(w.eye)<.25 && Math.abs(camera.quaternion.dot(w.turn))>TURN;
  }
  // Map only the visible part of the stair mouth onto the texture.
  // Using the full street frustum leaves a few texels for the steps at zoom.
  function frame(surface,crop) {
    camera.updateMatrixWorld();
    surface.updateMatrixWorld();
    let l=1,r=-1,b=1,t=-1,behind=0;
    for(let i=0;i<4;i++) {
      corner.fromBufferAttribute(plane.attributes.position,i).applyMatrix4(surface.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse);
      if(corner.z>=-camera.near) { behind++; continue; }
      corner.applyMatrix4(camera.projectionMatrix);
      l=Math.min(l,corner.x); r=Math.max(r,corner.x);
      b=Math.min(b,corner.y); t=Math.max(t,corner.y);
    }
    if(behind===4) return false;
    if(behind) { l=b=-1; r=t=1; }
    l=Math.max(-1,l); r=Math.min(1,r); b=Math.max(-1,b); t=Math.min(1,t);
    if(r-l<.001 || t-b<.001) return false;
    crop.set(2/(r-l),0,0,-(r+l)/(r-l), 0,2/(t-b),0,-(t+b)/(t-b), 0,0,1,0, 0,0,0,1);
    camera.matrixWorld.decompose(view.position,view.quaternion,view.scale);
    view.projectionMatrix.multiplyMatrices(crop,camera.projectionMatrix);
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    crop.multiplyMatrices(view.projectionMatrix,camera.matrixWorldInverse).multiply(surface.matrixWorld);
    return true;
  }
  // Only the active entrance needs a terrain slot.
  let slot=-1;
  function release() {
    if(pavement) pavement[4]=0;
    if (slot>=0 && holes[slot+7]===1) holes.fill(0,slot,slot+8);
    slot=-1;
  }
  // The escalator steps have a program of their own. Linking it at the first
  // draw held a phone for about 20 ms as an exit came into range. Ask for the
  // programs once, with the target's output settings, and show the small
  // street views only when the driver reports them linked. Without
  // KHR_parallel_shader_compile every program counts as ready at once.
  let waiting=null;
  function ready(target) {
    if(!waiting) {
      const last=renderer.getRenderTarget();
      try {
        renderer.setRenderTarget(target);
        waiting=[...(renderer.compile?.(stairs,view) || [])]
          .map(m=>renderer.properties?.get(m)?.currentProgram).filter(Boolean);
      } catch { waiting=[]; }
      finally { renderer.setRenderTarget(last); }
    }
    try { waiting=waiting.filter(p=>p.program && !p.isReady()); } catch { waiting=[]; }
    return !waiting.length;
  }
  let previews=0, made=0, turn=0;
  return {
    hide(){
      for(const w of windows) if(w) w.surface.visible=false;
      previews=made=0; turn++;
      release();
    },
    render(exit,person,peers,preview=false) {
      // Only slot zero can cut the terrain and show people on the stairs.
      if(preview && previews>=3) return;
      const index=preview?previews+1:0;
      // Set up at most one new small view a frame.
      if(preview && !windows[index] && made++) return;
      const w=windows[index] ||= makeWindow(!preview), {surface,target,crop}=w;
      const {yaw,x,z,scale,y}=exit, width=scale*(exit.width??1);
      if(preview && camera.position.y<=y+.115) return;
      if (!preview && holes) {
        release();
        for (let j=0;j+7<holes.length;j+=8) if (!holes[j+4]) {
          slot=j;
          holes.set([x,z,Math.sin(yaw),Math.cos(yaw),2.44*scale,1.52*width,0,1],j);
          break;
        }
      }
      surface.position.set(x-Math.sin(yaw)*.04*scale,y+.115,z-Math.cos(yaw)*.04*scale);
      if(!preview && pavement) pavement.set([surface.position.x,surface.position.z,Math.sin(yaw),Math.cos(yaw),
        2.51*scale,1.57*width,y,0]);
      surface.rotation.y=yaw;
      surface.scale.set(width,scale,1);
      if(preview && still(w,exit,index)) { surface.visible=true; previews++; return; }
      surface.visible=frame(surface,crop);
      if(!surface.visible) return;
      // The entrance underfoot is drawn at once, as before.
      if(!ready(target) && preview) { surface.visible=false; return; }
      if(preview) previews++;
      w.at=turn; w.x=x; w.y=y; w.z=z; w.eye.copy(camera.position); w.turn.copy(camera.quaternion);
      // A shallow street sightline runs above the entire flight. Foreshorten
      // depth in the distant cutaway, blending to true scale before entry.
      const dx=camera.position.x-x, dz=camera.position.z-z;
      const distance=Math.hypot(dx,dz);
      const rise=(camera.position.y-y)/Math.max(distance,1);
      const far=person?0:Math.min(1,Math.max(0,(distance-5)/6));
      const depth=1-far*Math.min(.54,Math.max(0,.98-rise));
      steps.position.set(x-Math.sin(yaw)*2.6*scale,y+.115*far,z-Math.cos(yaw)*2.6*scale);
      steps.rotation.y=yaw;
      stripe.material.color.set(exit.accent || exit.s?.primaryColor || 0x256687);
      steps.scale.set(width,depth,1);
      const last=renderer.getRenderTarget(), parent=person?.parent;
      const owner=peers?.parent;
      if (peers) stairs.add(peers);
      if (person) stairs.add(person);
      try {
        renderer.setRenderTarget(target);
        renderer.render(stairs,view);
      } finally {
        renderer.setRenderTarget(last);
        if (person) parent.add(person);
        if (peers) owner.add(peers);
      }
    },
    dispose(){
      release();
      for(const w of windows) {
        if(!w) continue;
        const {surface,target}=w;
        world.remove(surface);
        target.dispose();
        surface.material.dispose();
      }
      plane.dispose();
      for(const m of [steps,stripe]) {m.geometry.dispose();m.material.dispose();}
    }
  };
}
