// Game courses on OpenStreetMap ways near the two lodges. Distances are
// metres along the mapped lines, not the lengths of named ski runs.
// Fields: way, start/end, spacing, turn amplitude, wavelength, speed,
// phase and a conservative lower elevation sampled from the game terrain.
const courses=[
  [437500542,211,491,35,4.22,51,6.4,.12,670],
  [781582710,23,111,29,2.41,32,3.8,.45,656],
  [241550922,1161,1336,54,5.7,65,8.3,.51,702],
  [241550922,1388,1458,39,4.38,53,7.1,.29,660],
  [241550921,404,642,46,4.4,64,8.6,.27,697],
  [241550919,28,628,104,6.31,84,9.1,.72,958],
  [1266591314,81,397,69,4.93,52,6.7,.38,1226],
  [1266591320,205,363,53,4.27,60,7.4,.19,1242],
  [781582734,60,565,100,4.82,57,7.2,.41,1028],
  [1266591322,65,232,43,4.8,57,6.8,.62,738],
  [397436572,47,435,65,4.8,66,8.4,.22,873]
];
import {plainView} from '../lib/plain-view.js';
const {sin,cos,PI,hypot,min,max,atan2,abs}=Math;
const clamp=(n,a,b)=>min(b,max(a,n));
const tau=2*PI;
function route(row){
  const [way,number,width]=row;
  const pieces=[];
  let length=0;
  for(let i=3;i+3<row.length;i+=2){
    const x=row[i],z=row[i+1],a=row[i+2]-x,b=row[i+3]-z;
    const d=hypot(a,b);
    if(d<.01)continue;
    pieces.push({x,z,u:a/d,v:b/d,start:length,end:length+d});
    length+=d;
  }
  function at(d,out){
    let lo=0,hi=pieces.length-1;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(d>pieces[mid].end)lo=mid+1;
      else hi=mid;
    }
    const p=pieces[lo];
    const m=d-p.start;
    out.x=p.x+p.u*m;
    out.z=p.z+p.v*m;
    return out;
  }
  const a={},b={};
  // Round joins before applying the edge offset, keeping the shoulders
  // parallel instead of switching direction at each mapped vertex.
  function frame(d,out){
    at(d,out);at(d-6,a);at(d+6,b);
    const dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz)||1;
    out.x=.5*out.x+.25*(a.x+b.x);
    out.z=.5*out.z+.25*(a.z+b.z);
    out.u=dx/l;out.v=dz/l;
    return out;
  }
  return {way,number,width,frame,length};
}

export function skiCourses(pistes){
  const runs=new Map(pistes.ways.map(row=>[row[0],route(row)]));
  const lines=[];
  for(const [way,from,to,spacing,arc,wave,pace,phase,floor] of courses){
    const track=runs.get(way),span=to-from,count=Math.max(1,Math.round(span/spacing));
    const a={},b={};
    const q=tau/wave;
    function point(d,out={}){
      track.frame(d,out);
      const lateral=arc*sin(q*(d-from)+phase);
      out.x+=out.v*lateral;
      out.z-=out.u*lateral;
      return out;
    }
    function pose(d,out={}){
      point(d,out);
      point(d-1.53,a);point(d+1.53,b);
      const u=b.x-a.x,v=b.z-a.z,l=hypot(u,v)||1;
      out.u=u/l;out.v=v/l;
      const curvature=((b.x+a.x-2*out.x)*out.v-(b.z+a.z-2*out.z)*out.u)*4/(l*l);
      out.lean=clamp(atan2(curvature*pace*pace,9.81),-.44,.44);
      return out;
    }
    lines.push({track,from,to,span,count,pace,phase,floor,pose});
  }
  return {runs,lines};
}

// Articulated adult skiers. Keep instance transforms in metres around the
// hill, so separate bindings and boot soles survive float conversion.
const coats=[
  [0xc63b36,0x18324c,0xeee0bd,0x213349],[0x7fa338,0x233244,0xf1dd69,0xd34b23],
  [0x286bba,0x202b44,0xe6f2fa,0xe2bb3f],[0xf5bd42,0x363c41,0x225075,0xe3e4db],
  [0xd16687,0x334163,0xf5edef,0x374b71],[0xece8dc,0x38507a,0xce3934,0xb83132],
  [0x259684,0x202e3f,0xf4b335,0xf4f1df],[0x444a61,0x24323a,0xe0703a,0xce4826]
];
const black=0x192331,metal=0xbccbd8,boot=0x324456,ice=0xf1f0dc;
// The close set repeats the larger parts with twice the segments and adds
// one bead and one bar for the small fittings of the detailed version.
function bodies(T,group,n,close=false){
  const body=new T.MeshLambertMaterial();
  const dim=new T.MeshBasicMaterial({color:0x344c61,transparent:true,opacity:.24,depthWrite:false});
  // Fade in and out at the map cuts rather than popping a whole skier
  // back uphill. All parts use the same sample for a given screen pixel.
  function fade(shader){
    shader.vertexShader='attribute float aVisibility; varying float vSkier;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkier=aVisibility;');
    shader.fragmentShader='varying float vSkier;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if (vSkier<1. && fract(52.982 * fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=vSkier) discard;
    `);
  }
  body.onBeforeCompile=dim.onBeforeCompile=fade;
  const lists=[];
  function parts(g,k,name,m=body){
    const a=new T.InstancedMesh(g,m,n*k);
    a.name='Masik '+name;
    a.frustumCulled=false;
    a.castShadow=!close&&m===body;a.receiveShadow=m===body;
    a.count=0;
    g.setAttribute('aVisibility',new a.instanceMatrix.constructor(new Float32Array(n*k),1).setUsage(T.DynamicDrawUsage));
    group.add(a);
    a.instanceMatrix.setUsage(T.DynamicDrawUsage);
    lists.push(a);return a;
  }
  const pipe=parts(new T.CylinderGeometry(.9,1,1,close?14:7),close?23:21,'ski limbs');
  const round=parts(close?new T.SphereGeometry(1,16,10):new T.SphereGeometry(1,8,5),16,'ski jackets');
  const box=close?null:parts(new T.BoxGeometry(),29,'skis');
  const beads=close&&parts(new T.SphereGeometry(1,6,4),40,'ski fingers'),bars=close&&parts(new T.BoxGeometry(),70,'ski fittings');
  const shadow=close?null:parts(new T.CircleGeometry(1,9).rotateX(-PI/2),3,'ski shadows',dim);
  const m=new T.Matrix4(),place=new T.Vector3(),size=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0);
  const q=new T.Quaternion(),yaw=new T.Quaternion(),rot=new T.Quaternion();
  const left=new T.Vector3(1,0,0),front=new T.Vector3(0,0,1),ink=new T.Color();
  function upload(attr,n){
    attr.clearUpdateRanges();
    attr.addUpdateRange(0,n*attr.itemSize);
    attr.needsUpdate=true;
  }
  let x,y,z,u,v,visibility;
  function draw(a,A,B,C,w,h,d,c){
    m.compose(place.set(x+A*v+C*u,y+B,z-A*u+C*v),q,size.set(w,h,d));
    a.setMatrixAt(a.count,m);
    if(c!=null)a.setColorAt(a.count,ink.setHex(c));
    a.geometry.attributes.aVisibility.setX(a.count++,visibility);
  }
  function slab(a,A,B,C,w,h,d,c,pitch=0,tilt=0){
    if(!a||close&&a===round&&max(w,h,d)<.1)return;
    q.copy(yaw);
    if(pitch)q.multiply(rot.setFromAxisAngle(left,-pitch));
    if(tilt)q.multiply(rot.setFromAxisAngle(front,-tilt));
    draw(a,A,B,C,w,h,d,c);
  }
  function limb(A,B,C,D,E,F,w,d,c){
    if(close&&w<.03)return;
    axis.set(D-A,E-B,F-C);
    const l=axis.length();
    q.setFromUnitVectors(up,axis.multiplyScalar(1/l)).premultiply(yaw);
    draw(pipe,(A+D)/2,(B+E)/2,(C+F)/2,w,l,d,c);
  }
  function bit(A,B,C,D,E,F,w,d,c,square=true){
    axis.set(D-A,E-B,F-C);
    const l=axis.length();
    q.setFromUnitVectors(up,axis.multiplyScalar(1/l)).premultiply(yaw);
    draw(square?bars:beads,(A+D)/2,(B+E)/2,(C+F)/2,w,square?l:l/2,d,c);
  }
  return {
    begin(){for(const a of lists)a.count=0;},
    end(){
      for(const a of lists){
        if(a.count>a.instanceMatrix.count)throw Error('Ski batch size');
        a.visible=!!a.count;
        if(!a.visible)continue;
        upload(a.instanceMatrix,a.count);
        if(a.instanceColor)upload(a.instanceColor,a.count);
        upload(a.geometry.attributes.aVisibility,a.count);
      }
    },
    skier(p,ground,id,d,alpha,fine=false){
      visibility=alpha;
      x=p.x;z=p.z;u=p.u;v=p.v;
      y=ground(x,z);
      yaw.setFromAxisAngle(up,atan2(u,v));
      const [coat,pants,trim,cap]=coats[id%coats.length];
      const lean=p.lean,low=.088*abs(lean)+.019*sin(d*.42+id);
      const hip=.82-low,dx=lean*.55,dz=-.136-low;
      const chest=hip+.287,cx=dx+lean*.167;
      const head=hip+.637,hx=cx+lean*.086;
      for(let s=-1;s<=1;s+=2){
        const r=.173*s,ax=x+v*r,az=z-u*r;
        const here=ground(ax,az)-y;
        const rise=ground(ax+u*.769,az+v*.769)-ground(ax-u*.769,az-v*.769);
        const pitch=atan2(rise,1.538),edge=here+.049;
        const c=cos(pitch),h=sin(pitch);
        slab(shadow,r,here+.038,0,.146,1,.85,null,pitch);
        slab(box,r,edge,0,.103,.039,1.526,trim,pitch,.4*lean);
        slab(box,r,edge+h*.777+.028,c*.777,.097,.043,.197,cap,pitch+.38);
        slab(box,r,edge+h*.468,c*.468,.104,.043,.124,black,pitch);
        slab(box,r,edge+h*.323,c*.323,.104,.043,.057,coat,pitch);
        slab(box,r,edge+.047,0,.14,.068,.4,black,pitch);
        slab(box,r,edge+.13,.023,.141,.157,.303,boot,pitch);
        slab(box,r,edge+.187,-.017,.152,.174,.154,boot,pitch);
        slab(box,r,edge+.202,-.015,.158,.037,.16,ice,pitch);
        if(fine){
          // Two buckles on the boot, a brake arm and the steel edges.
          for(const [k,o] of [[.105,.1],[.15,.075],[.2,.066],[.245,.066]])
            bit(r+s*.074,edge+k,o-.03,r+s*.078,edge+k+.006,o+.035,.012,.013,metal);
          for(const t of [-1,1]){
            bit(r+t*.0515,edge-.018+h*-.6,-c*.6,r+t*.0515,edge-.018+h*.6,c*.6,.006,.006,metal);
            bit(r+t*.072,edge+.05,-.2*c,r+t*.06,edge-.012,-.27*c,.007,.007,black);
          }
        }
        const kx=r+lean*.294,ky=hip*.53+.072+here*.6,kz=.142+.028*abs(lean);
        limb(r,edge+.21,-.012,kx,ky,kz,.074,.081,pants);
        limb(kx,ky,kz,dx+s*.106,hip,dz,.109,.123,pants);
        slab(round,kx,ky,kz,.089,.088,.097,pants);
        const a=cx+s*.197,b=chest+.141;
        const ex=cx+s*.326,ey=chest-.071,ez=.033+.052*s*lean;
        const gx=cx+s*.405,gy=hip+.16-s*lean*.218,gz=.282+.041*sin(d*.16+s);
        limb(a,b,.058,ex,ey,ez,.087,.095,coat);
        limb(ex,ey,ez,gx,gy,gz,.077,.077,coat);
        slab(round,ex,ey,ez,.087,.087,.081,trim);
        slab(round,gx,gy,gz,.065,.072,.075,black);
        if(fine){
          // Gloved fingers round the grip, a wrist strap and a cuff.
          for(let k=0;k<4;k++)bit(gx-.034*s,gy+.036-k*.022,gz+.052,gx+.036*s,gy+.033-k*.022,gz+.068,.0125,.0135,k%2?0x243041:black,false);
          bit(gx-.03*s,gy+.052,gz-.02,gx-.022*s,gy+.03,gz+.062,.014,.014,black,false);
          bit(gx+.02*s,gy+.066,gz-.01,gx+.055*s,gy-.03,gz-.045,.013,.004,trim);
          const mx=ex+(gx-ex)*.76,my=ey+(gy-ey)*.76,mz=ez+(gz-ez)*.76;
          limb(mx,my,mz,ex+(gx-ex)*.84,ey+(gy-ey)*.84,ez+(gz-ez)*.84,.084,.084,trim);
          // Quilting seams across the sleeve, and a side vent on the trousers.
          for(const t of [.3,.55,.8])bit(a+(ex-a)*t,b+(ey-b)*t+.003,.058+(ez-.058)*t+.096,a+(ex-a)*t+s*.05,b+(ey-b)*t-.01,.058+(ez-.058)*t+.076,.007,.007,trim);
          bit(kx+s*.1,ky+.04,kz,dx+s*.212,hip-.05,dz+.02,.006,.012,trim);
          bit(r+s*.074,edge+.27,.0,kx+s*.086,ky-.04,kz-.01,.006,.012,trim);
        }
        // Pole tips trail the wrists over the actual cross slope.
        const tx=gx+.163*s,tz=-.54;
        const ty=ground(x+v*tx+u*tz,z-u*tx+v*tz)-y+.059;
        limb(tx,ty,tz,gx,gy,gz,.014,.014,metal);
        slab(round,tx,ty+.052,tz,.057,.015,.057,black);
      }
      slab(round,dx,hip-.011,dz,.211,.148,.171,pants);
      limb(dx,hip-.011,dz,cx,chest+.141,.052,.219,.157,coat);
      limb(dx,hip+.028,dz+.013,dx,hip+.087,dz+.049,.219,.163,trim);
      slab(box,cx,chest,.127,.032,.43,.04,black,-.45);
      slab(round,hx,head-.143,.112,.163,.111,.153,trim);
      slab(round,hx,head,.165,.121,.143,.119,0xc39472);
      slab(round,hx,head+.056,.145,.156,.135,.161,cap);
      slab(box,hx,head+.033,.273,.245,.081,.072,black,-.11);
      slab(box,hx,head+.033,.312,.202,.052,.019,id%2?0x3b6e90:0xc58338,-.11);
      slab(box,hx-.048,head+.046,.324,.058,.012,.009,ice);
      if(!fine)return;
      // Goggle strap and frame, helmet vents, chin strap, nose and mouth.
      for(const s of [-1,1]){
        bit(hx+s*.118,head+.04,.27,hx+s*.151,head+.05,.12,.03,.008,black);
        bit(hx+s*.04,head+.176,.115,hx+s*.036,head+.181,.17,.014,.012,black);
        bit(hx+s*.082,head+.158,.12,hx+s*.078,head+.163,.165,.012,.012,black);
        bit(hx+s*.112,head+.005,.18,hx+s*.052,head-.118,.232,.012,.005,black);
        // Hip and chest pocket zips with their pulls.
        bit(cx+s*.09,chest+.05,.182,cx+s*.135,chest-.06,.152,.007,.007,trim);
        bit(cx+s*.135,chest-.06,.156,cx+s*.137,chest-.085,.158,.008,.006,metal);
      }
      bit(hx,head-.018,.292,hx,head-.045,.298,.017,.016,0xc99a78,false);
      bit(hx-.022,head-.076,.272,hx+.022,head-.076,.272,.006,.007,0x8f4f47,false);
      bit(hx-.09,head+.073,.306,hx+.09,head+.073,.306,.009,.012,cap);
      bit(cx,chest+.19,.2,cx+.001,chest+.165,.212,.01,.007,metal);
    }
  };
}

export function createTrails(T,group,pistes){
  const {runs,lines}=skiCourses(pistes),hub=new T.Group();
  hub.name='Masik pistes';
  hub.position.set(pistes.x,0,pistes.z);
  group.add(hub);
  const riders=[];
  let near;
  // These short practice runs never enter the ambient street population.
  for(const line of lines)for(let i=0;i<line.count;i++){
    riders.push({line,id:riders.length,d:line.from+line.span*(i+line.phase)/line.count,
      slip:0,drift:0,v:line.pace,forward:0,p:{}});
    riders.at(-1).forward=i+1===line.count?riders.length-line.count:riders.length;
  }
  const visitors=new T.Group();
  visitors.name='Masik downhill';
  visitors.visible=false;
  hub.add(visitors);
  const markers=courseSides(T,hub,runs);
  let last=-1,frozen=false,batch,day=-1,check=0,snowAt=Infinity,skiSeason=false;
  let stoppedX=Infinity,stoppedZ=Infinity,recheck=0,stoppedSnow;
  // With reduced motion, a tile arriving under a frozen skier can change
  // either ski's pitch. Remember the seven ground samples used by the rig.
  const samples=[];
  function heldStill(x,z,now,ready,ground){
    if(!frozen||last<0||stoppedSnow!==snowAt||x!==stoppedX||z!==stoppedZ)return false;
    if(now<recheck)return true;
    recheck=now+.9;
    for(const a of riders)if(a.near&&a.loaded!==ready(a.p.x,a.p.z))return false;
    for(let j=0;j<samples.length;j+=3)
      if(ground(samples[j],samples[j+1])!==samples[j+2])return false;
    return true;
  }
  let prevX=0,prevZ=0;
  function step(dt,x,z){
    // Ignore jumps such as a camera cut or fast travel.
    const moved=(x-prevX)**2+(z-prevZ)**2<=(dt*5)**2;
    const vx=moved?(x-prevX)/dt:0,vz=moved?(z-prevZ)/dt:0;
    for(const a of riders){
      const l=a.line;
      const p=l.pose(a.d,a.p),dx=x-p.x,dz=z-p.z;
      const along=dx*p.u+dz*p.v;
      let target=0,side=dx*p.v-dz*p.u;
      // A tangent can put a walker on the wrong side of a bend. Only
      // sample the turn ahead near the player, using the same scratch
      // pose. Estimate where a crossing walker will be at that point.
      if(along>-1.1&&along<11.4&&abs(side)<7){
        if(along>0){
          l.pose(min(l.to,a.d+along),p);
          const remaining=along+(x-p.x)*p.u+(z-p.z)*p.v;
          const lead=clamp(remaining/max(1,a.v-vx*p.u-vz*p.v),0,2.6);
          side=(x-p.x+vx*lead)*p.v-(z-p.z+vz*lead)*p.u;
        }
        // Near the centre, favour the side already taken.
        if(abs(side)<2.16){
          const pass=side>a.slip*.5?-2.16:2.16;
          target=clamp(side+pass,-1.72,1.72);
        }
      }
      a.drift+=(clamp((target-a.slip)*3,-2.25,2.25)-a.drift)*min(1,dt*12);
      a.slip=clamp(a.slip+a.drift*dt,-1.72,1.72);
      const ahead=riders[a.forward],gap=ahead.d>a.d?ahead.d-a.d:l.span+ahead.d-a.d;
      let speed=min(l.pace,max(0,gap-4.7));
      if(along>=0&&along<7&&abs(side-a.slip)<1.1)speed=min(speed,max(0,(along-1.22)*1.65));
      a.v+=clamp(speed-a.v,-11.4*dt,2.1*dt);
    }
    for(const a of riders){
      a.d+=a.v*dt;
      if(a.d>=a.line.to){
        a.d-=a.line.span;
        a.slip=a.drift=0;
      }
    }
  }
  return (pos,now,still,season,hour,game=globalThis.__game)=>{
    const streamer=game?.streamer;
    hub.visible=!!(streamer?.hasTerrainAt&&streamer.terrainHeightAt);
    if(!hub.visible){last=-1;return;}
    const x=pos.x-pistes.x,z=pos.z-pistes.z;
    const date=Date.now(),tick=Math.floor((date+32400000)/86400000);
    const weather=game?.weather;
    if(tick!==day||now>=check){
      day=tick;check=now+5;
      skiSeason=season?.(date,39.06,1250)?.k==='bare';
      // The same 150 m snow transition used by the terrain. Reopen a
      // descent only when the lower end also has a covering of snow.
      const line=weather?.snowLine?.(date,39.06,127.24)??9999;
      snowAt=line+94;
    }
    const snow=skiSeason&&snowAt<=1340;
    const lit=hour<7||hour>=17.6;
    const open=snow&&hour>=7.5&&hour<20.8&&weather?.mode!=='storm'&&weather?.mode!=='rain';
    const ground=(x,z)=>streamer.terrainHeightAt(x+pistes.x,z+pistes.z);
    const ready=(x,z)=>streamer.hasTerrainAt(x+pistes.x,z+pistes.z);
    markers(x,z,now,snow,lit,ground,ready);
    const dt=last<0?0:clamp(now-last,0,.17);
    if(!open){
      visitors.visible=false;
      last=-1;return;
    }
    if(!still&&!frozen&&last>=0&&dt<1/32)return;
    if(still&&heldStill(x,z,now,ready,ground))return;
    let elevation=ground;
    if(still){
      stoppedX=x;stoppedZ=z;stoppedSnow=snowAt;recheck=now+.9;
      samples.length=0;
      elevation=(u,v)=>{
        const y=ground(u,v);
        samples.push(u,v,y);
        return y;
      };
    }
    last=now;
    if(!still&&!frozen&&dt>0)step(dt,x,z);
    prevX=x;prevZ=z;
    frozen=still;
    let shown=0;
    batch?.begin();near?.begin();
    const low=plainView();
    for(const a of riders){
      a.near=false;
      if(a.line.floor<snowAt)continue;
      const p=a.line.pose(a.d,a.p);
      p.x+=p.v*a.slip;p.z-=p.u*a.slip;
      const distance=(p.x-x)**2+(p.z-z)**2;
      if(distance>194**2)continue;
      a.near=true;
      a.loaded=ready(p.x,p.z);
      if(!a.loaded)continue;
      if(!batch){
        batch=bodies(T,visitors,riders.length);
        batch.begin();
      }
      const blend=clamp(min((a.d-a.line.from)/a.line.pace,(a.line.to-a.d)/a.line.pace,
        (194**2-distance)/5700),0,1);
      const alpha=blend*blend*(3-2*blend),reach=Math.sqrt(distance);
      batch.skier(p,elevation,a.id,a.d,alpha);
      // The plain skier is the far version. Round it within 20 m and add
      // the small fittings within 6 m on medium quality.
      a.tier=globalThis.__koopActivities?0:!low&&reach<6+(a.tier===2)?2:reach<20+(a.tier>0)*2?1:0;
      if(a.tier){
        if(!near){near=bodies(T,visitors,riders.length,true);near.begin();}
        near.skier(p,elevation,a.id,a.d,alpha,a.tier===2);
      }
      shown++;
    }
    batch?.end();near?.end();
    visitors.visible=shown>0;
  };
}

// Netting beside the practice slopes. Keep openings where an access road
// crosses a run. Both the placement of the lamps and the side of the net
// are estimated. Centre lines and route numbers come from the piste map.
const nets=[
  [437500542,-1,204,527],[437500542,1,215,534],
  [781582710,-1,21,110],[781582710,1,21,92],
  [241550922,-1,1376,1523],[241550922,1,1395,1502],
  [1266591314,-1,54,143],[1266591320,1,50,131]
];
const gates=new Map([[241550921,[[636,696]]],[241550922,[[1328,1394]]],
  [1266591320,[[143,199],[379,405],[565,587]]],[437500542,[[94,210]]],
  [437500538,[[1232,1265]]],[1266591315,[[1724,1759],[1837,1872],[1960,1993]]],
  [1266591319,[[0,43]]],[1266591322,[[192,227]]]]);
export function markersFor(runs){
  const signs=[],rim=[],posts=[],fences=[],lights=[];
  for(const track of runs.values()){
    const {way,number,length,width}=track;
    const frame=(d,side)=>{
      const p=track.frame(d,{}),r=width*side;
      return {x:p.x+r*p.v,z:p.z-r*p.u,u:p.u,v:p.v,number,way,d};
    };
    const inGap=d=>gates.get(way)?.some(([a,b])=>d>a&&d<b);
    let signed=false;
    for(let d=26;d<length-20;d+=61){
      if(inGap(d))continue;
      if(!signed&&number){
        signs.push(frame(d,-.774));
        signed=true;
      }
      for(const side of [-1,1]){
        if(!number||nets.some(([k,s,a,b])=>k===way&&s===side&&a-7<d&&d<b+7))continue;
        posts.push(frame(d,side*.89));
      }
    }
    for(const [k,side,start,end]of nets){
      if(k!==way)continue;
      const n=Math.ceil((end-start)/5.14);
      let old;
      for(let j=0;j<=n;j++){
        const d=start+(end-start)*j/n;
        const p=frame(d,side*.85);
        rim.push(p);
        if(old)fences.push([old,p]);
        if(j%10===3&&side<0&&(way===437500542||way===781582710||way===241550922))
          lights.push(frame(d,side*1.021));
        old=p;
      }
    }
  }
  return {signs,rim,posts,fences,lights};
}
const signal=0xd43922,cream=0xffefc2,iron=0x566571;
function safetyMesh(T){
  const w=32,h=32;
  const grid=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=(i+j*w)*4;
    grid[a]=255;grid[a+1]=61;grid[a+2]=17;
    grid[a+3]=(i+j)%32<4||(i-j+w)%32<4?255:0;
  }
  const map=new T.DataTexture(grid,w,h);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(26,6);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  const paint=new T.MeshBasicMaterial({map,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide});
  paint.forceSinglePass=true;
  paint.addEventListener('dispose',()=>map.dispose());
  return paint;
}

function numberTiles(T,signs){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=768;
  const g=canvas.getContext('2d');
  const paints=['#257856','#276b97','#3471a0','#315881','#b3482d','#b3482d','#346595','#ac3b2d','#9c3223'];
  for(let n=1;n<=9;n++){
    const x=(n-1)%3*256+128,y=Math.floor((n-1)/3)*256+128;
    g.fillStyle='#f4eee0';g.beginPath();g.arc(x,y,124,0,tau);g.fill();
    g.fillStyle=paints[n-1];g.beginPath();g.arc(x,y,112,0,tau);g.fill();
    g.fillStyle='#fff9e8';g.textAlign='center';g.font='900 182px sans-serif';
    g.textBaseline='middle';g.fillText(String(n),x,y+9,195);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const paint=new T.MeshBasicMaterial({map,side:T.FrontSide,alphaTest:.4});
  paint.addEventListener('dispose',()=>map.dispose());
  const geometry=new T.BufferGeometry(),n=signs.length*12;
  const xyz=new T.BufferAttribute(new Float32Array(n*3),3);
  const uv=new T.BufferAttribute(new Float32Array(n*2),2);
  geometry.setAttribute('position',xyz);
  geometry.setAttribute('uv',uv);
  const mesh=new T.Mesh(geometry,paint);
  mesh.name='Masik run numbers';
  mesh.frustumCulled=false;
  let index=0;
  return {
    mesh,
    begin(){index=0;},
    put(p,y){
      const col=(p.number-1)%3,row=Math.floor((p.number-1)/3);
      for(const dir of [-1,1]){
        for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
          const r=(a-.5)*1.36*dir,h=.076*dir;
          xyz.setXYZ(index,p.x+r*p.v+h*p.u,y+(b-.5)*1.36,p.z-r*p.u+h*p.v);
          uv.setXY(index++,(col+a)/3,1-(row+1-b)/3);
        }
      }
    },
    end(){
      geometry.setDrawRange(0,index);
      xyz.needsUpdate=uv.needsUpdate=true;
      mesh.visible=index>0;
    }
  };
}
function courseSides(T,hub,runs){
  const {signs,posts,rim,fences,lights}=markersFor(runs);
  const frame=new T.Group();
  frame.name='Masik course edges';
  hub.add(frame);
  const m=new T.Matrix4(),axis=new T.Vector3(),mid=new T.Vector3(),size=new T.Vector3();
  const up=new T.Vector3(0,1,0),spin=new T.Quaternion(),tint=new T.Color();
  function units(geometry,n,material,name){
    const a=new T.InstancedMesh(geometry,material,n);
    a.name='Masik '+name;
    a.count=0;
    a.frustumCulled=false;
    frame.add(a);
    return a;
  }
  const limit=posts.length*3+rim.length*2+lights.length*6+signs.length;
  const poles=units(new T.BoxGeometry(),limit,new T.MeshLambertMaterial(),'piste poles');
  const nets=units(new T.PlaneGeometry(),fences.length,safetyMesh(T),'red netting');
  const glow=units(new T.BoxGeometry(),lights.length*3,new T.MeshBasicMaterial({color:0xffecd0}),'floodlights');
  const nums=numberTiles(T,signs);
  frame.add(nums.mesh);
  function bar(b,x,y,z,X,Y,Z,w,d,color){
    axis.set(X-x,Y-y,Z-z);
    const length=axis.length();
    spin.setFromUnitVectors(up,axis.multiplyScalar(1/length));
    m.compose(mid.set((x+X)*.5,(y+Y)*.5,(z+Z)*.5),spin,size.set(w,length,d));
    b.setMatrixAt(b.count,m);
    if(color!=null)b.setColorAt(b.count,tint.setHex(color));
    b.count++;
  }
  // A negative edge offset puts the tower to the left in this local
  // frame. Aim all three luminaires towards the piste and down.
  const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.42);
  const normal=new T.Vector3();
  function lamp(p,x,y,z){
    spin.setFromAxisAngle(up,atan2(p.v,-p.u)).multiply(tilt);
    m.compose(mid.set(x,y,z),spin,size.set(.704,.648,.308));
    poles.setMatrixAt(poles.count,m);
    poles.setColorAt(poles.count++,tint.setHex(iron));
    normal.set(0,0,.17).applyQuaternion(spin);
    m.compose(mid.add(normal),spin,size.set(.59,.532,.04));
    glow.setMatrixAt(glow.count++,m);
  }
  let atX=Infinity,atZ=Infinity,winter,last=-1;
  return (x,z,now,snow,lit,ground,ready)=>{
    // Reuse all posts while travelling within a small part of the hill.
    glow.material.color.setHex(lit?0xffdeb0:0xa5b4bb);
    if(snow===winter&&(x-atX)**2+(z-atZ)**2<24**2&&now-last<2)return;
    // A new terrain chunk can bring a marker into view even when the
    // player is still. Keep the uploaded buffers until a height changes.
    let changed=winter!==snow;
    winter=snow;last=now;atX=x;atZ=z;
    function sample(list,r){
      for(const p of list){
        const near=(x-p.x)**2+(z-p.z)**2<r*r;
        const y=near&&ready(p.x,p.z)?ground(p.x,p.z):null;
        if(p.height!==y)changed=true;
        p.height=y;
      }
    }
    sample(lights,680);sample(signs,390);
    if(snow){sample(posts,330);sample(rim,343);}
    if(!changed)return;
    const stem=(p,y,h,w,c)=>bar(poles,p.x,y,p.z,p.x,h,p.z,w,w,c);
    poles.count=nets.count=glow.count=0;
    nums.begin();
    for(const p of lights){
      const y=p.height;
      if(y==null)continue;
      stem(p,y-.32,y+10.81,.187,iron);
      stem(p,y-.067,y+1.52,.385,signal);
      const a=y+10.52;
      bar(poles,p.x-p.u*1.32,a,p.z-p.v*1.32,p.x+p.u*1.32,a,p.z+p.v*1.32,.132,.132,iron);
      for(let i=-1;i<=1;i++){
        const X=p.x+p.u*.785*i,Z=p.z+p.v*.785*i;
        lamp(p,X,a+.347,Z);
      }
    }
    for(const p of signs){
      const y=p.height;
      if(y==null)continue;
      stem(p,y-.136,y+2.2,.123,iron);
      stem(p,y-.067,y+.717,.234,signal);
      nums.put(p,y+2.24);
    }
    if(snow){
      for(const p of posts){
        const y=p.height;
        if(y==null)continue;
        const c=p.number>4?signal:0x164d94;
        stem(p,y-.12,y+1.73,.093,c);
        stem(p,y+1.18,y+1.45,.11,cream);
        stem(p,y+1.54,y+1.739,.152,c);
      }
      for(const p of rim){
        const y=p.height;
        if(y==null)continue;
        stem(p,y-.16,y+1.33,.088,signal);
        stem(p,y+1.214,y+1.35,.103,cream);
      }
      for(const [a,b] of fences){
        const y=a.height,h=b.height;
        if(y==null||h==null)continue;
        const A=b.x-a.x,B=b.z-a.z,L=hypot(A,B);
        if(L<.15)continue;
        m.set(A,0,-B/L,(a.x+b.x)*.5, h-y,1.085,0,(h+y)*.5+.644, B,0,A/L,(a.z+b.z)*.5,0,0,0,1);
        nets.setMatrixAt(nets.count++,m);
      }
    }
    nums.end();
    for(const a of [glow,nets,poles]){
      if(a.count>a.instanceMatrix.count)throw Error('Ski marker batch size');
      a.visible=a.count>0;
      if(!a.visible)continue;
      for(const attr of [a.instanceMatrix,a.instanceColor])if(attr){
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,a.count*attr.itemSize);
        attr.needsUpdate=true;
      }
    }
  };
}
