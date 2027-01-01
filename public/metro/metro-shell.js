import { railKit, toGeometry, curve, label } from '../props-ext/rail-kit.js';
import { pantograph } from '../props-ext/train-models.js';

// Outside of the coach: domed roof, roof units, underframe, bogies and the
// two cab ends. Kit space runs +z along the train and x across it. It is
// turned onto the coach axes at the end, so the coach interior stays as is.
// Proportions are estimates of a common Korean EMU and high-speed set.
const { sin, cos, min, max, abs, PI } = Math;
const HW=1.51, EAVE=2.42, TOP=2.84, AXLE=-.6;

// level: 'fine' beside the train, 'lite' far down the track, else normal.
export function exterior(T,parent,{express,band,keyline,wire=true,number='20124'},{metal,glass,lamps},level) {
  const paint=hex=>{const c=new T.Color(hex);return [c.r,c.g,c.b,.5,0,0];};
  const ivory=paint(0xe4eaec), roof=paint(0xa9b4ba), steel=paint(0x8394a0), dark=paint(0x2b3338),
    black=paint(0x14191e), rubber=paint(0x33383c), iron=paint(0x3f474c), lid=paint(0x59646b), tyre=paint(0x5a524c), fold=paint(0x24282c), mark=paint(0x2a3238), bright=paint(0xb9c3c8), livery=paint(band), key=paint(keyline), white=[1,1,1,.1,0,0];
  // City lines carry their colour along the eaves as well as the belt.
  const eave=express?ivory:livery;
  const k=railKit({fine:level==='fine',lite:level==='lite'}), panes=railKit(), beams=railKit();
  // The front bonnet is kept apart: the driver sits behind it and never sees it.
  const bonnet=railKit({fine:level==='fine',lite:level==='lite'});
  // Eave to eave. sx=1 is the right-hand side seen from the front.
  const arch=(w=HW,h=TOP-EAVE,y=EAVE,n=22)=>Array.from({length:n+1},(_,i)=>{
    const a=PI*i/n,c=cos(a);
    return [w*Math.sign(c)*abs(c)**.72,y+h*sin(a)**.82];
  });
  const place=(ring,z)=>ring.map(([x,y])=>[x,y,z]);
  const louvres=(x,y,z,l,h,n)=>{if(!k.lite)for(let i=0;i<n;i++){const c=y-h/2+(i+.5)*h/n,d=h/n*.25,f=x+.015;k.quad([f,c-d,z+l/2],[f,c-d,z-l/2],[f,c+d,z-l/2],[f,c+d,z+l/2],black);}};

  function car(a,b,capA=true,capB=true) {
    const mid=(a+b)/2, len=b-a, ring=arch();
    k.grid([place(ring,b),place(ring,a)],(i,j)=>j<4||j>17?eave:roof);
    if(capB) k.fan([...place(ring,b),[-HW+.02,EAVE-.1,b],[HW-.02,EAVE-.1,b]],capB==='fold'?dark:ivory);
    if(capA) k.fan([...place(ring,a),[-HW+.02,EAVE-.1,a],[HW-.02,EAVE-.1,a]].reverse(),capA==='fold'?dark:ivory);
    k.sides(()=>{
      k.tube([[HW+.005,EAVE-.005,a+.02],[HW+.005,EAVE-.005,b-.02]],.022,steel,8);
      if(!express) k.box(HW+.02,2.33,mid,.03,.12,len-.04,livery,.004);
      k.box(.93,2.785,mid,.05,.05,len-.5,bright,.012);
      k.box(HW-.03,-.13,mid,.05,.24,len-.06,steel,.015);
      k.box(HW-.005,-.02,mid,.03,.035,len-.06,bright,.008);
    });
    for(let z=a+.7;z<b-.4;z+=1.05) k.box(0,2.848,z,1.5,.02,.05,steel,.006);
    for(const e of [-1,1]) unit(mid+e*len*.24,min(2.7,len*.3));
  }
  function unit(z,l) {
    // Air-conditioning pack with side louvres and two shrouded fans.
    k.box(0,2.89,z,1.52,.2,l,roof,.05);
    k.sides(()=>louvres(.762,2.89,z,l-.3,.1,4));
    for(const e of [-1,1]) {
      const c=z+e*l*.25;
      k.lathe([0,2.985,c],[0,1,0],[[0,.4],[.035,.4],[.035,.36],[.008,.355],[.008,0]],i=>i<2?steel:black,28);
      for(let i=0;i<2;i++) {const q=i*PI/2;k.tube([[-.36*cos(q),3.012,c-.36*sin(q)],[.36*cos(q),3.012,c+.36*sin(q)]],.012,bright,3);}
      k.lathe([0,3,c],[0,1,0],[[0,.09],[.025,.08],[.03,0]],steel,14);
    }
  }
  function bogie(c) {
    k.at({z:c},()=>{
      k.sides(()=>{
        k.plate([[-1.32,-.6,-.47],[-1,-.63,-.42],[-.62,-.7,-.47],[-.34,-.8,-.56],[.34,-.8,-.56],
          [.62,-.7,-.47],[1,-.63,-.42],[1.32,-.6,-.47]],.95,1.09,iron);
        // Secondary air spring, damper and the brake cylinder.
        k.lathe([1.0,-.57,0],[0,1,0],[[0,.2],[.04,.24],[.09,.25],[.13,.2],[.17,.25],[.22,.24],[.27,.19]],black,22);
        k.rod([1.13,-.73,-.5],[1.13,-.3,-.72],.035,steel,10);
        k.rod([1.13,-.73,-.5],[1.13,-.55,-.59],.05,dark,10);
        for(const e of [-1,1]) {
          k.box(1.03,AXLE,e,.2,.26,.3,dark,.05);
          k.lathe([1.12,AXLE,e],[1,0,0],[[0,.125],[.035,.12],[.05,.07],[.05,0]],lid,18);
          for(const d of [-.24,.24]) k.lathe([1.02,-.66,e+d],[0,1,0],[[0,.045],[.02,.065],[.16,.065],[.18,.045]],iron,8);
          // Tyre, flange towards the track centre, web and hub.
          k.lathe([.64,AXLE,e],[1,0,0],[[0,.4],[.06,.372],[.18,.366],[.13,.3],[.11,.16],[.18,0]],i=>i<2?bright:i===2?tyre:dark,16,28);
        }
      });
      for(const e of [-1,1]) {
        k.rod([-.7,AXLE,e],[.7,AXLE,e],.075,iron,14);
        k.box(.18,-.56,e*.56,.7,.36,.42,dark,.08);
      }
      k.box(0,-.52,0,2.0,.2,.5,iron,.05);
    });
  }
  function chest(z,l,kind) {
    // Underfloor equipment, bolted lids and cooling grilles on both sides.
    k.box(0,-.45,z,2.42,.5,l,iron,.05);
    k.sides(()=>{
      const n=max(2,Math.round(l/.62)), w=l/n;
      for(let i=0;i<n;i++) {
        const c=z-l/2+(i+.5)*w;
        k.box(1.215,-.45,c,.03,.4,w-.07,lid,.012);
        if((i+kind)%2) louvres(1.232,-.45,c,w-.17,.3,6);
        else for(const y of [-.33,-.57]) k.box(1.24,y,c+w*.3,.03,.05,.07,bright,.01);
      }
      k.rod([1.12,-.24,z-l/2-.5],[1.12,-.24,z+l/2+.5],.028,dark,8);
    });
  }
  function cabSide() {
    // Side skin around the crew window. The coach stripe slopes into the
    // front band, or opens into the colour of the streamlined nose.
    const zs=[16.595,16.76,17.47,17.54], y0=express?1.02:.8;
    const rear=express?[-.3,-.1,.2,.46,.5,.68,.9,y0,2.05,EAVE]:[-.3,.02,.5,.68,.704,.738,.76,y0,2.05,EAVE];
    const front=express?[-.32,-.086,-.08,.265,.41,.72,.75,y0,2.05,EAVE]:[-.3,.02,.38,.54,.58,.62,.7,y0,2.05,EAVE];
    const paints=express?[iron,ivory,ivory,key,livery,ivory,ivory,ivory,ivory]
      :[steel,ivory,livery,ivory,key,ivory,ivory,ivory,ivory];
    k.sides(()=>{
      k.grid(zs.map(z=>rear.map((y,j)=>[HW+.002,y+(front[j]-y)*(z-zs[0])/(zs[3]-zs[0]),z])).reverse(),
        (i,j)=>i===1&&j===7?null:paints[j]);
      // The eave stripe runs on over the crew window to the turned corner.
      if(!express) k.box(HW+.02,2.33,17.32,.03,.12,.44,livery,.004);
      k.tube([[16.78,y0+.02],[17.45,y0+.02],[17.45,2.03],[16.78,2.03],[16.78,y0+.02]].map(([z,y])=>[HW+.002,y,z]),.024,black,8);
    });
  }
  // Folded gangway between two cars: a rubber hoop that covers the end frames
  // from the sill over the roof line, set in from the body sides.
  function bellows(a,b) {
    const n=level==='lite'?1:5, hoop=d=>[[1.5-d,-.12],[1.5-d,2.3],[1.42-d,2.55],[1.12-d,2.69-d],[-1.12+d,2.69-d],[-1.42+d,2.55],[-1.5+d,2.3],[-1.5+d,-.12]];
    const rows=[];
    for(let i=n;i>=0;i--) {
      rows.push(place(hoop(0),a+(b-a)*i/n));
      if(i && n>1) rows.push(place(hoop(.055),a+(b-a)*(i-.5)/n));
    }
    k.grid(rows,(i,j)=>j===3?rubber:fold,{crease:20});
  }
  car(-6.92,6.92,'fold','fold');
  k.ends(()=>bellows(6.93,7.46));
  // Single-arm pantograph on the middle car, up to the wire of metro-tunnel
  // (3.57 m over the floor). Lines with a conductor rail have none.
  if(wire) k.at({y:-.97},()=>pantograph(k,0,3.8,1,true,4.53));
  chest(0,2.6,0);
  k.ends(sz=>{
    // The first axle pair of each outer coach is shared by both ends.
    car(7.47,express?17.5:17.12,'fold',false);
    bogie(3); bogie(12);
    chest(8.74,2.4,sz>0?1:0); chest(14.75,2.3,0);
    k.sides(()=>k.lathe([.74,-.48,5.15],[0,0,1],[[0,0],[.02,.1],[.07,.16],[1.25,.16],[1.3,.1],[1.32,0]],steel,18));
    cabSide();
    // Set number low on each side of the end cars (made up, no operator type).
    k.sides(sx=>label(k,number,(u,v)=>[HW+.012,.29+v,16-sx*sz*u],.13,mark,{flip:sx*sz<0}));
    if(express) nose(sz); else cab();
    if(!express) coupler(17.75);
  });

  function coupler(z) {
    k.box(0,-.33,z+.08,.34,.32,.34,dark,.05);
    k.lathe([0,-.33,z+.24],[0,0,1],[[0,.17],[.12,.17],[.15,.14],[.15,.07],[.07,.05],[.07,0]],i=>i<3?steel:black,18);
    k.sides(()=>k.tube([[.42,-.2,z-.02],[.46,-.42,z+.1],[.34,-.55,z+.12],[.2,-.47,z+.1]],.025,black,8));
  }
  function cab() {
    // Rounded brow over the headcode, turned corners and a deep apron.
    const rows=[];
    for(let i=0;i<=8;i++) {
      const a=i/8*PI/2,q=cos(a);
      rows.push(place(arch(HW-.13*(1-q),(TOP-EAVE)*q+.004),17.12+.64*sin(a)));
    }
    k.grid(rows.reverse(),(i,j)=>j<4||j>17?eave:roof);
    k.sides(()=>{
      const pts=Array.from({length:7},(_,i)=>{const a=i/6*PI/2;return [HW-.2+.2*cos(a),17.54+.2*sin(a)];});
      const ys=[-.3,.02,.38,.54,.58,.62,.78,2.1,2.27,2.39,EAVE], paintOf=[steel,ivory,livery,ivory,key,ivory,black,ivory,livery,ivory];
      k.grid(pts.map(([x,z])=>ys.map(y=>[x,y,z])).reverse(),(i,j)=>paintOf[j],{crease:40});
      k.box(1.39,1.06,17.69,.02,.5,.02,steel,.006);
      // Grab rail, step and outside mirror.
      k.tube([[1.42,.75,17.66],[1.5,.8,17.72],[1.5,1.55,17.72],[1.42,1.6,17.66]],.016,bright,8);
      k.box(1.2,-.42,17.6,.4,.05,.3,steel,.015);
      k.tube([[1.5,1.9,17.4],[1.62,1.95,17.5],[1.66,1.93,17.52]],.018,dark,8);
      k.box(1.68,1.76,17.53,.09,.36,.2,black,.04);
    });
    const apron=[];
    for(let i=0;i<=12;i++) {
      const u=1-i/6;
      apron.push([[-1.36*u,-.78,17.72+.16*(1-u*u)],[-1.4*u,-.3,17.66+.14*(1-u*u)]]);
    }
    k.grid(apron,iron,{crease:60});
    k.box(0,-.17,17.79,2.62,.09,.16,steel,.03);
    k.box(0,-.05,17.77,2.62,.05,.12,black,.015);
  }
  function nose(sz) {
    // One continuous shell from the coach section to the coupler cover. The
    // belt line below the glass is a grid line, so its edge stays clean.
    const top=curve([[17.5,2.84],[17.9,2.78],[18.35,2.4],[18.85,1.74],[19.15,1.46],[19.6,1.33],[20.02,1.16],[20.24,.99],[20.36,.8],[20.42,.62]]),
      wide=curve([[17.5,HW],[18.4,1.48],[19.2,1.36],[19.8,1.14],[20.14,.94],[20.32,.76],[20.42,.6]]),
      low=curve([[17.5,-.32],[18.3,-.42],[19.4,-.46],[20.1,-.42],[20.42,-.32]]),
      power=curve([[17.5,.3],[18.4,.5],[19.4,.55],[20.42,.5]]);
    // The bonnet stays below the driver's eye so the track is visible ahead.
    // The root keeps the upright coach section, then turns into an ellipse.
    const square=z=>{const t=max(0,min(1,(18.4-z)/.7));return t*t*(3-2*t);};
    const nl=5, nu=16;
    const point=(z,j)=>{
      const w=wide(z), b=low(z), yb=b+(min(.36,top(z)-.06)-b)*.86, h=top(z)-yb;
      if(j<=nl) {const v=j/nl,a=v*PI/2;return [w*(1-(1-square(z))*.2*(1-sin(a)**.7)),b+(yb-b)*v,z];}
      const line=min(1.0,yb+h*.62), al=Math.asin(min(1,((line-yb)/h)**(1/.86)));
      const q=j-nl, a=q<=5?al*q/5:al+(PI/2-al)*(q-5)/(nu-5);
      const s=q<=5?0:(q-5)/(nu-5);
      const zz=z+.32*s*max(0,min(1,(z-17.5)/.35))*max(0,min(1,(19.15-z)/1.2));
      const h2=top(zz)-yb;
      const y=yb+h2*sin(a)**.86, free=wide(zz)*max(0,cos(a))**power(zz);
      const u=max(0,(y*TOP/top(zz)-EAVE)/(TOP-EAVE)), c=Math.sqrt(max(0,1-u**(2/.82)));
      return [free+(HW*c**.72-free)*square(zz),y,zz];
    };
    const zs=[17.5,17.62,17.74,17.85,18,18.15,18.3,18.45,18.6,18.75,18.9,19.02,19.15,19.3,19.45,19.6,19.75,19.9,20.02,20.14,20.24,20.32,20.38,20.42];
    const n=nl+nu, g0=zs.indexOf(17.85), g1=zs.indexOf(19.02);
    const open=(i,j)=>i>=g0&&i<g1&&j>=nl+5;
    const front=fn=>sz>0?bonnet.sides(fn):k.sides(fn), out=sz>0?bonnet:k;
    k.sides(side=>{
      const rows=zs.map(z=>Array.from({length:n+1},(_,j)=>point(z,j)));
      // Close the tip across the centre line with a slight bulge.
      const end=rows.at(-1), reach=max(...end.map(p=>p[0]));
      for(const t of [.3,.65,1]) rows.push(end.map(([x,y,z])=>[x*(1-t),y,z+.05*x/reach*(1-(1-t)**2)]));
      // Rows run towards the tip. From outside on the right the tip is left.
      const skin=(r,j)=>{
        const i=rows.length-2-r;
        if(open(i,j)) return null;
        if(j<2) return j?roof:iron;
        if(j<nl) return ivory;
        if(j===nl) return key;
        // The belt stops at the coupler cover, as on the open line.
        if(zs[i]>=20.02||i>=zs.length-1) return ivory;
        if(i>=g0-1&&i<g1+1&&j>=nl+4) return black;
        return j<nl+3?livery:ivory;
      };
      const ahead=r=>sz>0 && rows.length-2-r>=g1;
      k.grid(rows.slice().reverse(),(r,j)=>ahead(r)?null:skin(r,j),{crease:30});
      if(sz>0) bonnet.at({sx:side},()=>bonnet.grid(rows.slice().reverse(),(r,j)=>ahead(r)?skin(r,j):null,{crease:30}));
      // Black pillar between the windscreen and the cab side light.
      out.at(sz>0?{sx:side}:{},()=>out.tube(zs.slice(g0,g1+1).map(z=>point(z,nl+7)),.045,black,10));
      k.tube(zs.slice(g0,g1+1).map(z=>point(z,nl+5)),.022,black,8);
      // White centre post: the glass is two panes.
      if(side>0) out.tube(zs.slice(g0,g1+1).map(z=>{const p=point(z,n);return [0,p[1]+.004,p[2]+.004];}),.045,ivory,8);
      // Lamp pods on the bonnet corners, either side of the grille.
      const lens=(K,z0,z1,j0,j1,m,off)=>{
        const nz=k.lite?4:8, nj=k.lite?2:4;
        const out=Array.from({length:nz+1},(_,i)=>{
          const z=z1+(z0-z1)*i/nz,sh=1-(.35*abs(2*i/nz-1))**2;
          return Array.from({length:nj+1},(_,q)=>{
            const c=(j0+j1)/2,j=c+(q/nj-.5)*(j1-j0)*sh, a=point(z,Math.floor(j)), b=point(z,Math.floor(j)+1), t=j-Math.floor(j);
            const p=a.map((v,e)=>v+(b[e]-v)*t);
            return [p[0]*(1+off*.75),p[1]+off,p[2]+off*.6];
          });
        });
        K.grid(out,m,{crease:60});
      };
      out.at(sz>0?{sx:side}:{},()=>{
        lens(out,19.42,19.94,nl+5.2,nl+10.6,black,.014);
        for(const x of side>0?[0,.12,.24,.36]:[.12,.24,.36]) out.tube([19.3,19.56].map(z=>[x,point(z,n-1)[1]+.012,z]),.016,black,4);
      });
      const glow=paint(sz>0?0xfff8df:0xc31122);
      beams.at({sz},()=>beams.at({sx:side},()=>{
        lens(beams,19.5,19.86,nl+5.8,nl+7.7,glow,.026);
        lens(beams,19.5,19.86,nl+8.1,nl+10,glow,.026);
      }));
      panes.at({sz},()=>panes.at({sx:side},()=>{
        panes.grid(rows.slice(g0,g1+1).map(r=>r.slice(nl+5)).reverse(),white,{crease:60});
      }));
    });
    // Coupler cover split, a lower lip and one long wiper per half.
    const seam=[]; for(let j=0;j<=n;j++) seam.push(point(20.14,j));
    front(()=>out.tube(seam.map(p=>[p[0]+.002,p[1],p[2]]),.009,black,6));
    front(()=>{
      const p=point(18.95,n-1),q=point(18.35,n-3);
      out.tube([[.12,p[1]+.02,p[2]+.02],[q[0]+.02,q[1]+.03,q[2]+.03]],.014,black,6);
    });
  }
  function add(kit,material,name,last) {
    const data=kit.data(), tail=last?.data(), split=data.index.length;
    if(tail?.index.length) {
      // One mesh, with the bonnet at the end so a draw range can leave it out.
      const n=data.position.length/3;
      for(const key of ['position','normal','color','aE','aF']) {
        const all=new Float32Array(data[key].length+tail[key].length);
        all.set(data[key]); all.set(tail[key],data[key].length);
        data[key]=all;
      }
      const index=new (data.position.length/3>65535?Uint32Array:Uint16Array)(split+tail.index.length);
      index.set(data.index);
      for(let i=split;i<index.length;i++) index[i]=tail.index[i-split]+n;
      data.index=index;
    }
    if(!data.index.length) return;
    const geometry=toGeometry(T,data);
    geometry.deleteAttribute('aE'); geometry.deleteAttribute('aF');
    // Finish code zero: plain paint, without the station floor grain.
    geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(data.position.length/3*2),2));
    geometry.rotateY(PI/2);
    geometry.translate(0,0,1.7);
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    mesh.userData.bonnet=tail?.index.length?split:0;
    parent.add(mesh);
  }
  add(k,metal,express?'express-nose':'metro-train-shell',bonnet);
  add(panes,glass,'express-windscreen');
  add(beams,lamps,'express-lamps');
}
