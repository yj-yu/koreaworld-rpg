// Thirteen-storey octagonal pagoda, forecourt of the main hall at Pohyon.
// The restored profile is scaled to 8.58 m. Dimensions within it are
// estimates from photographs. Two museum plates inform the low old crown.
export function build(T) {
  const {sin,cos,sqrt,hypot,abs,min,max,PI,floor}=Math;
  const tau=PI*2,step=PI/4,corner=PI/8,slope=Math.tan(corner);
  const oct=1/cos(corner),both=[-1,1];
  const root=new T.Group();
  // Cool skylight along the back edge of the pierced crown.
  const sky=new T.DirectionalLight(0xbedcff,.96);
  sky.position.set(-3,3,-5);
  root.add(sky);
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const sum=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const unit=a=>scale(a,1/(hypot(...a)||1));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const mix=(a,b,t)=>a.map((k,i)=>lerp(k,b[i],t));
  const clamp=t=>min(1,max(0,t));
  const shade=(t,s)=>max(0,1-abs(t)/s);
  const arc=(a,b,c,n)=>seq(n+1,i=>mix(mix(a,b,i/n),mix(b,c,i/n),i/n));
  let state=2135277;
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  const hash=i=>sin(41.199*i+cos(1.183*i+37.3)*163.44);
  const drift=(u,v)=>.42*sin(9.4*u+v)+.29*sin(19.1*v+4.3*u)+
    .25*sin(43.81*u+sin(14.83*v)*4)+.18*cos(78.44*v+2.7*cos(u*22));

  // One repeating patch of stone, sampled in metres. Coarse and fine grains,
  // pale feldspar and irregular dark specks soften the ochre wash.
  // Coarser, lower contrast patches also break up the metalwork.
  function minerals(){
    const n=512,noise=new Float32Array(n*n);
    for(const [k,amp] of [[4,20],[8,16],[16,10],[32,15],[64,16],[128,17],[256,19]]){
      const s=Float32Array.from({length:k*k},()=>rand()*2-1);
      for(let j=0;j<n;j++){
        const z=j*k/n,l=floor(z)*k,h=(l+k)%(k*k),v=z-floor(z);
        for(let i=0;i<n;i++){
          const x=i*k/n,a=floor(x),b=(a+1)%k,u=x-a;
          noise[j*n+i]+=amp*lerp(lerp(s[l+a],s[l+b],u),lerp(s[h+a],s[h+b],u),v);
        }
      }
    }
    const data=new Uint8Array(n*n*4),normal=new Uint8Array(data.length);
    const metal=new Uint8Array(n*n);
    for(let i=0;i<n*n;i++){
      const g=rand(),quartz=rand(),warm=cos(16*PI*i/n+sin(42*PI*i/(n*n)));
      const feldspar=(g<.144?-103+.32*noise[i]:g>.75?31:0);
      const value=noise[i]+feldspar+55*(quartz-.5);
      const tint=clamp((value+37)/82);
      const p=i*4;
      data[p]=max(28,min(255,225+value));
      data[p+1]=max(28,min(255,227+value+4*warm));
      data[p+2]=max(28,min(255,224+value+16*tint+8*warm));
      data[p+3]=255;
      if(!(i%2)&&!(floor(i/n)%2)){
        const m=4*(floor(i/(n*2))*n/2+(i%n)/2);
        const wear=.538*noise[i]+.21*feldspar+16*quartz;
        metal[m]=min(255,max(128,227+wear+8*warm));
        metal[m+1]=min(255,max(132,234+wear*.753-4*warm));
        metal[m+2]=min(255,max(134,232+wear*.695-8*warm));
        metal[m+3]=255;
      }
      const ix=i%n,j=floor(i/n);
      const dx=(noise[j*n+(ix+1)%n]-noise[i])*.936+44*(rand()-.5);
      const dy=(noise[(i+n)%(n*n)]-noise[i])*.936+44*(rand()-.5);
      const v=unit([dx,dy,123]);
      for(let k=0;k<3;k++)normal[p+k]=127.5*(v[k]+1);
      normal[p+3]=255;
    }
    const make=(a,srgb,w=n)=>{
      const t=new T.DataTexture(a,w,w);
      if(srgb)t.colorSpace=T.SRGBColorSpace;
      t.generateMipmaps=true;
      t.wrapS=t.wrapT=T.RepeatWrapping;
      t.anisotropy=4;
      t.magFilter=T.LinearFilter;
      t.minFilter=T.LinearMipmapLinearFilter;
      t.needsUpdate=true;
      return t;
    };
    return [make(data,true),make(normal,false),make(metal,true,n/2)];
  }
  const [map,normalMap,oxideMap]=minerals();
  const material=props=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...props});
  const granite=material({map,normalMap,roughness:.888,metalness:.022});
  const hardware=material({map:oxideMap,roughness:.6,metalness:.219});
  const bronze=material({map:oxideMap,roughness:.466,metalness:.281});
  const colours=new Map();
  function colour(c){
    if(typeof c!=='number')return c;
    if(!colours.has(c))colours.set(c,new T.Color(c).toArray());
    return colours.get(c);
  }
  const tint=(c,k)=>scale(colour(c),k);
  const hue=(a,b,t)=>mix(colour(a),colour(b),clamp(t));

  // Index curved patches individually. The octagonal arrises and the
  // sharp breaks below a roof keep independent face normals.
  let stream,origin=[0,0,0],turn=0,co=1,si=0;
  function group(name,parent=root) {
    const o=new T.Group();
    o.name=name;
    parent.add(o);
    return o;
  }
  function geometry(mat,draw) {
    const data=stream={p:[],c:[],u:[],indices:[],weld:mat!==granite,uv:mat===granite?2.86:mat===bronze?8.74:23.82};
    draw();
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(data.c,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(data.u,2));
    g.setIndex(data.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    stream=null;
    return g;
  }
  function batch(parent,name,mat,draw) {
    const mesh=new T.Mesh(geometry(mat,draw),mat);
    mesh.name=name;
    parent.add(mesh);
    return mesh;
  }
  const xyz=([x,y,z])=>[origin[0]+co*x+si*z,origin[1]+y,origin[2]-si*x+co*z];
  function frame(x,y,z,a,draw){
    const p=origin,t=turn;
    origin=xyz([x,y,z]);turn+=a;co=cos(turn);si=sin(turn);
    draw();
    origin=p;turn=t;co=cos(turn);si=sin(turn);
  }
  function faces(draw){
    for(let i=0;i<8;i++)frame(0,0,0,i*step,()=>draw(i));
  }
  function vertex(p,c,k=1,u=p[0]+.37*p[2],v=p[1]+.71*p[2]){
    const a=colour(c);
    stream.p.push(...xyz(p));
    stream.c.push(k*a[0],k*a[1],k*a[2]);
    stream.u.push(stream.uv*u,stream.uv*v);
    return stream.p.length/3-1;
  }
  function grid(n,h,f,loopU=false,loopV=false){
    let prev,first;
    for(let j=0;j<=h;j++){
      const row=loopV&&j===h?first:seq(n+(loopU?0:1),i=>f(i/n,j/h,i,j));
      if(loopU&&row.length===n)row.push(row[0]);
      if(!j)first=row;
      if(prev)for(let i=0;i<n;i++)
        stream.indices.push(prev[i],prev[i+1],row[i+1],prev[i],row[i+1],row[i]);
      prev=row;
    }
  }
  function cap(pts,c,reverse=false){
    const mid=scale(pts.reduce(sum),1/pts.length);
    const k=vertex(mid,c,1,mid[0],mid[2]);
    const ids=pts.map(p=>vertex(p,c,1,p[0],p[2]));
    ids.forEach((a,i)=>{
      const b=ids[(i+1)%ids.length];
      if(reverse)stream.indices.push(k,b,a);
      else stream.indices.push(k,a,b);
    });
  }
  function lathe(path,c,n=24,closed=false,a=0){
    const at=(i,t)=>{
      const [r,y]=path[i];
      return [r*sin(t+a),y,r*cos(t+a)];
    };
    grid(n,path.length-1,(u,v,i,j)=>{
      const [r,y,k=1]=path[j];
      const tone=typeof c==='function'?c(u,i,j):c;
      return vertex(at(j,u*tau),tone,k,u*tau*r,y);
    },stream.weld);
    if(closed)for(const j of [0,path.length-1])cap(seq(n,i=>at(j,tau*i/n)),c,j===0);
  }
  // Round metal links and curved wires. Each section uses the preceding
  // axis to keep the surface continuous around tight bends.
  function wire(pts,r,c,n=6,bias=[0,0,1],seal=true){
    let across=bias;
    const frames=pts.map((p,i)=>{
      const a=unit(sub(pts[min(i+1,pts.length-1)],pts[max(0,i-1)]));
      let b=cross(a,across);
      if(hypot(...b)<.001)b=cross(a,abs(a[1])<.8?[0,1,0]:[1,0,0]);
      b=unit(b);
      across=cross(b,a);
      return [across,b,typeof r==='function'?r(i/(pts.length-1)):r];
    });
    const point=(i,a)=>{
      const [u,v,radius]=frames[i];
      return sum(pts[i],sum(scale(u,cos(a)*radius),scale(v,sin(a)*radius)));
    };
    grid(n,pts.length-1,(s,t,k,i)=>vertex(point(i,s*tau),c,.85+.15*sin(PI*t)),true);
    if(seal)for(const i of [0,pts.length-1])cap(seq(n,j=>point(i,tau*j/n)),c,i===0);
  }
  function ball(x,y,z,r,h,c,n=12){
    frame(x,y,z,0,()=>{
      const profile=seq(n+1,i=>{
        const t=PI*(i/n-.5)*.984;
        return [r*cos(t),h*sin(t),.85+.15*sin(t)];
      });
      lathe(profile,c,n*2,true);
    });
  }
  const pale=0xe4e5e2,warm=0xdcd3c6;
  const rust=0xb0703c,weather=0x575862;
  const ring=(r,y)=>seq(8,i=>[r*oct*sin(corner+i*step),y,r*oct*cos(corner+i*step)]);
  const shifts=[.13,.379,.411,.212,.706,.882,.41,.84];
  function course(rows,c,n=8){
    faces(i=>{
      for(let j=1;j<rows.length;j++){
        const [r0,y0,k0=1]=rows[j-1],[r1,y1,k1=1]=rows[j];
        const len=hypot(y1-y0,r1-r0);
        grid(n,1,(u,v)=>{
          const a=2*u-1,r=lerp(r0,r1,v),y=lerp(y0,y1,v);
          const x=a*r*slope;
          const rain=drift(x+shifts[i],y);
          const wear=.95+.124*rain;
          return vertex([x,y,r],hue(c,weather,.122+.197*rain),wear*lerp(k0,k1,v),x+shifts[i],y0+len*v+r0*.46);
        });
      }
    });
  }
  function facePatch(i,r,y0,y1,c,width=12,rows=4){
    grid(width,rows,(u,v)=>{
      const x=(2*u-1)*r*slope,y=lerp(y0,y1,v);
      const stain=drift(x+shifts[i],y),w=clamp(.31-.277*v+.657*stain);
      const umber=.27+.22*sin(21*x+3.4*y+i)+.091*hash(i);
      return vertex([x,y,r],hue(hue(c,rust,umber),weather,w),(.88+.114*stain)*(.64+.39*sqrt(v)),x+shifts[i],y);
    });
  }
  // The upper band has three recessed cartouches on each face.
  // Lower joints and their weathered ornament vary across the steps.
  function cartouches(i,r,y0,y1,n,c){
    const w=r*slope*2/n,h=y1-y0;
    for(let j=0;j<n;j++){
      const x0=(j-(n-1)/2)*w;
      const k=i*79+13*j+r;
      const abrasion=(.717+.306*hash(k*.43))*(r>.94&&j===0&&i%3===1?.244:1);
      const lip=(a,b,drop,round)=>{
        const f=.492*a*w,g=.489*b*h,e=round*min(f,g);
        return [[-f+e,g],[-f+e*.28,g-e*.24],[-f,g-e],[-f,-g+e],[-f+e*.25,-g+e*.31],[-f+e,-g],
          [f-e,-g],[f-e*.22,-g+e*.33],[f,-g+e],[f,g-e],[f-.27*e,g-.28*e],[f-e,g]]
          .map(([x,y])=>[x0+x,(y0+y1)/2+y,r+drop*(drop<0?1:abrasion)]);
      };
      const a=lip(.995,.99,-.002,.306),b=lip(.903,.833,.006,.38),d=lip(.843,.684,.0094,.426),
        e=lip(.801,.607,.0022,.476);
      const stations=[a,b,d,e],dim=r>.94?[.48,.883,.762,.407]:[.443,1.031,.917,.394];
      for(let l=0;l<3;l++)grid(12,1,(u,v,m,t)=>{
        const p=stations[l+t][m%12];
        return vertex(p,c,dim[l+t]*(.879+.165*hash(k+m)+.105*sin(k*.71)),p[0]+shifts[i],p[1]);
      });
      // The central ridge has a small cusp that turns back at both ends.
      for(const s of both){
        grid(8,2,(u,v,m,t)=>{
          const l=2*u-1,edge=(1-abs(l)**2.3)**.62;
          const q=.124*edge+.044*shade(l,.143);
          const x=x0+.354*w*l;
          const y=(y0+y1)/2+s*h*(.031+q+.097*(v-.5));
          return vertex([x,y,r+[-.0012,.0071*abrasion,-.0014][t]],c,[.405,.938,.716][t],x,y);
        });
      }
    }
  }
  // Dark irregular joins continue over the arris of the lower steps.
  function jointLine(x,y,b,r,t,inside,k){
    const segments=seq(7,i=>[r,lerp(y,b,i/6),.0018*hash(i+k)+.004*sin(k+i*.424)]);
    segments.push([r-.0115,t,.002],[r-.034,t,.0015],[r-.084,t,.003],[inside,t,.001]);
    grid(4,segments.length-1,(u,v,i,j)=>{
      const [z,h,dx]=segments[j],d=[-.001,.003,.00039,.004,-.001][i];
      const u0=x+dx+(2*u-1)*.0092;
      const p=[u0,h+(j>5?d:0),z+(j<7?d:0)];
      return vertex(p,[0x978e80,0x887867,0x413936,0x71665c,0xb2aca5][i],.85+.16*hash(i*16+j));
    });
  }

  // Symmetric tendrils curl back inside each lotus lobe. The same pattern
  // turns with the stone, on the lower shoulder and below the upper cap.
  function petalBand(r0,r1,y0,y1,c,down){
    faces(i=>{
      const p=(u,v,d)=>{
        const y=lerp(y0,y1,v);
        const r=lerp(r0,r1,down?v**1.78:1-(1-v)**1.78);
        const x=(2*u-1)*r*slope;
        return [x,y,r+d];
      };
      grid(24,5,(u,v)=>{
        const q=p(u,v,0);
        const k=.531+.251*v+.183*drift(q[0]+i,q[1]);
        return vertex(q,c,k,q[0]+shifts[i],v*.156);
      });
      for(let l=0;l<3;l++){
        const at=([x,y],d)=>p((l+.5+.5*x)/3,down?1-y:y,d);
        const wear=.852+.155*hash(29*i+7*l);
        const stone=hue(c,weather,.096+.18*hash(i+l*3));
        const stroke=(path,w,depth)=>{
          grid(path.length-1,3,(t,v,m,k)=>{
            const q=path[m],a=path[max(0,m-1)],b=path[min(path.length-1,m+1)];
            const dx=b[0]-a[0],dy=b[1]-a[1],h=(2*v-1)*w/hypot(dx,dy);
            const loc=[q[0]-dy*h,q[1]+dx*h*.76];
            const d=[-.003,.829*depth,depth,-.003][k]*(.61+.39*sin(PI*t))*wear;
            const pt=at(loc,d);
            return vertex(pt,stone,[.395,.998,1.23,.467][k]*(.929+.157*hash(m+i*3+l)),pt[0]+shifts[i],loc[1]*.16);
          });
        };
        // Broad relief rises from the shoulder between two weathered cuts.
        grid(10,5,(u,v)=>{
          const x=2*u-1,y=.055+v*(.648-.497*x*x),z=sin(v*PI)*sin(u*PI);
          const pt=at([x*.824,y],.0073*wear*z-.0011);
          return vertex(pt,stone,.659+.22*z+.135*hash(73*u+41*v+i+l),pt[0]+shifts[i],pt[1]);
        });
        for(const sign of both){
          const curve=path=>path.map(([x,y])=>[x*sign,y]);
          stroke(curve([[.903,.075],[.87,.277],[.794,.493],[.682,.661],[.535,.785],[.376,.824],[.226,.809],[.085,.749],[0,.672]]),.094,.0189);
          stroke(curve([[.673,.114],[.616,.287],[.533,.454],[.423,.58],[.303,.641],[.186,.613],[.116,.522],[.126,.433],[.203,.37],[.304,.397],[.334,.457]]),.079,.0157);
        }
        // Small petals between the paired scrolls.
        stroke([[0,.056],[-.046,.178],[.001,.308]],.075,.0136);
        for(const s of both)stroke([[s*.852,.926],[s*.937,.767],[s*.926,.621]],.054,.0111);
      }
    });
  }
  function lowerFillet(i,r,y,c){
    const bands=[[.023,.001,.465],[.034,.005,1.01],[.048,.004,.89],
      [.054,.0005,.398],[.062,.003,.927],[.074,.003,.774],[.081,-.001,.571]];
    grid(24,bands.length-1,(u,v,j,k)=>{
      const [h,d,a]=bands[k];
      const x=(2*u-1)*r*slope;
      const groove=abs(2*((u*4)%1)-1);
      const wobble=.00148*hash(i+3*j+k*.35);
      const depth=d*(1-.48*groove**9)+.00046*hash(j+3*i);
      return vertex([x,y+h+wobble,r+depth],c,a*(.882+.173*hash(i+3*j)),x+shifts[i],y+h);
    });
  }
  function footing(){
    cap(ring(1.342,0),0x867668,true);
    course([[1.342,0,.45],[1.364,.027,.64],[1.364,.082],[1.351,.102,1.16],[1.129,.102,.738]],0xaaa7a6);
    // Two higher octagonal courses above the broad bottom slab.
    for(const [r,y,t,n,c]of[[1.138,.102,.349,4,0xb4afa9],[.956,.349,.585,3,0xc3bdb4]]){
      const b=t-.021;
      course([[r-.009,y,.535],[r,y+.018,.767]],c);
      faces(i=>{
        facePatch(i,r,y+.018,b,c);
        lowerFillet(i,r,y,c);
        cartouches(i,r,y+.087,b-.013,n,c);
        if(i%3===0||i%5===1)jointLine((n===4?(i%2?-.5:.5):(i%2?-1/3:1/3))*r*slope,y+.022,b,r,t,n===4?.942:.767,i);
      });
      course([[r,b,.889],[r-.011,t,1.148],[n===4?.942:.767,t,.831]],c);
    }
    course([[.767,.585,.511],[.776,.605,.829]],warm);
    faces(i=>{
      facePatch(i,.776,.605,.677,warm);
      cartouches(i,.776,.601,.683,3,0xd9d0c9);
    });
    course([[.776,.677,.63],[.779,.691,1.079]],warm);
    petalBand(.779,.569,.691,.817,0xe4dbce,true);
    course([[.569,.817,1.087],[.557,.827,.618]],pale);
    die(.558,.827,1.172,-1);
    course([[.55,1.172,.447],[.59,1.186,.665]],warm);
    petalBand(.59,.727,1.186,1.293,0xe3d7c8,false);
    course([[.727,1.293,.887],[.733,1.307,1.03]],warm);
    faces(i=>{
      facePatch(i,.733,1.307,1.402,0xe6dfd9);
      cartouches(i,.733,1.309,1.404,3,0xe2d8cb);
    });
    course([[.733,1.402,.869],[.725,1.417,1.08],[.556,1.439,1.093],
      [.539,1.447,.81],[.527,1.461,.87]],pale);
    cap(ring(.527,1.461),warm);
  }

  // Values follow independent visible edges in the photographic elevation.
  // Heights are successive beds. Radius means the distance to a flat face.
  const beds=[1.461,2.059,2.585,3.069,3.516,3.947,4.359,4.754,5.14,5.518,5.886,6.241,6.582,6.904];
  const shafts=[.505,.473,.444,.416,.389,.368,.348,.329,.311,.292,.27,.247,.226,.191];
  const skirts=[.673,.637,.601,.569,.541,.518,.495,.472,.449,.427,.404,.378,.354];
  const pinHeight=7.077,tip=8.58;
  const heights=[.337,.286,.259,.234,.212,.196,.186,.171,.164,.159,.154,.149,.144];
  const cut=j=>beds[j]+heights[j];
  const soffit=j=>cut(j)+min(.066,.12*(beds[j+1]-beds[j]));
  // The arris is part of each carved stone. A low moulding turns
  // the four sides of the central panel just inside the corner strips.
  function die(r,base,top,k){
    const width=r*slope,h=top-base;
    const depth=min(.0191,h*.064);
    const bottom=base-.00041,high=top+.00042;
    const lines=[[-1,.07,.761],[-.957,.398,.806],[-.9,.62,1.142],[-.809,.571,1.074],
      [-.787,-.19,.437],[-.748,.231,1.031],[-.688,.198,1.089],[-.64,-.25,.639],
      [-.51,-.42,1],[-.344,-.381,1.01],[-.149,-.433,.982],[0,-.401,.929]];
    const dense=lines.flatMap((q,i)=>{
      if(i<7||i===lines.length-1)return [q];
      return [q,mix(q,lines[i+1],.5)];
    });
    const side=k>1?lines.filter((_,i)=>![1,6,9,10].includes(i)):dense;
    const stations=side.concat(side.slice(0,-1).reverse().map(([q,a,b])=>[-q,a,b]));
    const rings=[[0,0,.313],[.042,.68,.937],[.082,.941,1.038],[.114,1,.612],[.193,1,.94],
      [.276,1,1.016],[.356,1,.983],[.439,1,1],[.527,1,.984],[.679,1,.927],[.813,1,.818],
      [.884,1,.637],[.913,.92,.814],[.957,.78,.744],[1,0,.31]];
    const levels=k>1?rings.filter((_,i)=>![1,5,6,7,10,12].includes(i)):rings;
    const col=k<0?0xd5c6b3:[0xe6d9ce,0xe0cdb8,0xf2decb,0xd5c5b6,0xf1e1d5][k%5];
    cap(ring(r,bottom),tint(col,.564),true);
    cap(ring(r,high),tint(col,.929));
    faces(i=>{
      grid(stations.length-1,levels.length-1,(u,v,l,j)=>{
        const [a,d,t]=stations[l],[b,q,s]=levels[j];
        const y=lerp(bottom,high,b);
        const x=width*a;
        const edge=shade(abs(a)-.76,.25);
        const erosion=(.046+.069*edge)*hash(31*i+73*j+12*l+17*k);
        const z=r+(abs(a)===1||!q?0:depth*(d*q+.367*(1-q)+erosion));
        const f=.681*i+k*1.313;
        const wash=drift(x+.85*f,y+.086*i);
        // Long umber streaks on the mouldings, cool dark seams just
        // below the roof and a faded rust band around the first body.
        const p=hash(72*i+k);
        const cloudy=.197*wash+.129*hash(4*f+1.94*l+.033*j);
        const run=shade(abs(a)-.84,.192);
        const crest=shade(b-.391-.037*sin(7*x+f),.113)*(k===0?.46+.237*hash(l):.071);
        const bruise=shade(a+.39*hash(f+2),.377)*shade(b-.751,.218);
        const streak=clamp(.378*run+.057+.196*hash(l*3+f+5)+crest+.149*p);
        const blacken=clamp(.731*b**2+.253*bruise+.071*p+cloudy-.128*run);
        const worn=hue(hue(col,rust,streak),weather,blacken);
        const tone=s*t*(.994+.092*wash+.068*hash(37*j+l+i*13));
        return vertex([x,y,z],worn,tone,x+shifts[i],y);
      });
    });
  }

  // A narrow, level pair of supporting steps below each roof stone.
  // The soffit and upper lip turn up independently at the eight corners.
  function eave(j){
    const bottom=cut(j)-.00031,r=shafts[j],lip=skirts[j],c=shafts[j+1];
    const t=beds[j+1],q=soffit(j),up=.059-.0018*j;
    const projection=lip-r;
    const band=j<4?.0215:.0181;
    const edge=.051-j*.00105;
    const hue0=[0xe4d4c5,0xe1d6c8,0xdcccba,0xece0d5][j%4];
    const paleStone=hue(pale,hue0,.489);
    const a=bottom+(q-bottom)*.186,b=bottom+(q-bottom)*.543;
    const R=r+band,S=r+2*band;
    cap(ring(r-.006,bottom),tint(hue0,.721),true);
    course([[r-.006,bottom,.419],[R-.003,a-.004,.751],[R,a,.99],[R,b-.004,.857],
      [S-.003,b+.002,.524],[S,b+.006,.873],[S,q,1]],hue0,6);
    const shale=[.39,.42,.528,.573,.324,.181,.08,.078,.049,.038,.015,.11,.19,.26,.38];
    const rim=j===0?[.255,.489,.692,.819,.913,.954,.981,1]:[.255,.489,.692,.819,.934,1];
    const fractions=rim.map(v=>-v).reverse().concat(0,rim);
    faces(i=>{
      const k=(13*i+31*j)*.431;
      const points=fractions.map((v,m)=>{
        const rise=up*(.26*v*v+.74*abs(v)**4.6);
        const chip=(1-v*v)*hash(k+m)*.0048;
        const R=lip+chip;
        const Y=q+rise+chip*.53;
        const L=Y+edge+.009*abs(v)**3;
        const ridge=.011*shade(1-abs(v),.172);
        const profile=[
          [S,q,.704],[lip-.061,q+.36*rise-.001,.84],
          [lip-.022,Y-.005,.611],[R-.004,Y+.002,.833],[R,Y+.01,1.017],
          [R,L-.011,.961],[R-.006,L-.002,1.09],[R-.017,L,1],
          [R-.046,L+.002+.34*ridge,.948],[c+.633*(lip-c),lerp(L,t-.024,.293)+.44*ridge,.881],
          [c+.357*projection,lerp(L,t-.024,.681)+.357*ridge,.9],
          [c+.023,t-.023+.002*v*v,.997],[c+.008,t-.013,.923],
          [c+.008,t-.004,1.018],[c-.013,t+.00035,.922]
        ];
        let len=0;
        for(let l=0;l<profile.length;l++){
          if(l)len+=hypot(profile[l][0]-profile[l-1][0],profile[l][1]-profile[l-1][1]);
          profile[l].push(len);
        }
        return profile;
      });
      for(const [a,b] of [[0,2],[2,5],[5,7],[7,12],[12,14]]){
        grid(fractions.length-1,b-a,(u,v,m,k0)=>{
          const s=fractions[m],l=k0+a,[r0,y0,tone,distance]=points[m][l];
          const x=s*r0*slope,phase=x+shifts[i]+.15*j;
          const rain=drift(phase,y0+r0*.754);
          const runoff=shale[l]*(.87-.79*abs(s)**4);
          const dark=clamp(.051+.281*rain+.126*hash(k)+1.14*runoff+.188*hash(m+7*k));
          const wash=hue(paleStone,0x484d52,dark);
          const pin=shade(1-abs(s),.081)*shade(l-4.5,2.2);
          const stain=.515*pin+shade(1-abs(s),.181)*shade(l-3,4.1)*(.394+.221*hash(i+m));
          const c0=hue(wash,0x884324,stain+.209*shade(s-.92*hash(k),.266));
          const f=l<1?.49:l<3?.779:l<=5?.916:1;
          const v0=distance+q+shifts[i]*.682;
          return vertex([x,y0,r0],c0,f*tone*(1+.093*rain+.084*hash(13*m+61*l+k)),phase,v0);
        });
      }
    });
    cap(ring(c-.013,t+.00035),tint(hue0,.918));
  }
  const hookPoint=j=>[
    skirts[j]*oct-.002,
    soffit(j)+.059-.0018*j+.032-.00049*j
  ];
  function finialSeat(){
    const y=beds[13];
    // Lozenge band on the top stone visible beneath the bronze spindle.
    course([[.191,y-.002,.572],[.193,y+.013,1.03],[.179,y+.128,.963],[.164,y+.141,.75],
      [.161,y+.167,.954],[.141,pinHeight,.882]],warm);
    cap(ring(.141,pinHeight),0xd6c9bc);
    faces(i=>{
      const pos=(x,h,d)=>{
        const r=.193-(h-.013)*.014/.115;
        return [r*slope*x,y+h,r+d];
      };
      for(const s of both){
        grid(9,3,(u,v,j,t)=>{
          const h=lerp(.011,.119,u),x=(.02+u*.858+(v-.5)*.151)*s;
          const p=pos(x,h,[-.003,.007,.007,-.003][t]);
          return vertex(p,pale,[.51,1.05,.98,.55][t],p[0]+shifts[i],p[1]);
        });
        wire([pos(s*.67,.097,.001),pos(0,.094,.005)],.0045,warm,5);
        wire([pos(s*.771,.115,.001),pos(0,.114,.005)],.004,pale,5);
      }
      const v=pos(.86,.035,0);
      ball(v[0],v[1],v[2],.009,.012,warm,4);
    });
  }

  // The close photograph shows a hook bent back towards the stone,
  // alternating chain links and a small, broad vane with four lobes.
  const iron=0x744427,chain=0xab6a42,pewter=0x9b907e;
  const reach=.044,spacing=.00874;
  function link(y,r,d,w,a,c,high){
    const u=sin(a),v=cos(a);
    grid(high?20:6,high?7:3,(s,t)=>{
      const b=tau*s,f=tau*t;
      const g=w*cos(f)/hypot(r*cos(b),d*sin(b));
      const x=(r+g*d)*sin(b),z=w*sin(f);
      return vertex([x*v-z*u,y+(d+g*r)*cos(b),x*u+z*v],c,.93+.207*cos(b+f));
    },true,true);
  }
  function hook(high){
    const a=[[0,0,-.019],[0,0,.008],[0,.001,.027],[0,.002,reach],[0,.008,.052],
      [0,.017,.055],[0,.024,.054],[0,.031,.047],[0,.037,.034],[0,.038,.024]];
    const path=high?a.slice(1,-1).flatMap((p,i)=>arc(mix(a[i],p,.5),p,mix(p,a[i+2],.5),4).slice(0,-1)):a;
    if(high){path.unshift(a[0]);path.push(a.at(-1));}
    wire(path,t=>.00221+.00053*shade(t-.1,.27)+.00082*t**4,iron,high?10:5,[1,0,0],high);
    if(high){
      // A peened pin enters the ridge at the turned-up corner.
      ball(0,.0002,.002,.0047,.0043,0x83512d,6);
      ball(0,.038,.024,.00288,.0033,0x703f24,5);
    }
  }
  function vane(top,a,high){
    const rows=high?[[0,.38],[.8,2.58],[2.64,4.861],[3.86,5.96],[4.38,6.47],[5.48,7.51],
      [6.52,8.57],[7.05,8.98],[9.31,10.43],[11.67,10.94],[14.38,10.48],[16.92,9.36],
      [15.13,13.35],[15.32,15.69],[17.37,17.96],[21.31,19.46],[25.37,20.11],
      [29.37,19.73],[33.55,18.46],[36.28,16.53],[37.63,13.61],[37.59,10.55],
      [36.58,9.32],[40.83,10.74],[43.16,10.57],[46.58,8.18],[50.39,4.39],[52.54,.46]]:
      [[0,.36],[6,7],[11,10.94],[17,9.12],[15,15.67],[21,19.46],[29,19.33],[37,15.81],
        [36,9.32],[43,10.76],[48,7.41],[52.5,.48]];
    frame(0,top,0,a,()=>{
      const painted=0x716a52;
      const edge=y=>high?sqrt(max(0,2.662-(y-5.48)**2)):0;
      const profile=(i,s,f,t)=>{
        const [y,x]=rows[i];
        // Fan the inner vertices through a narrow waist so the undercuts
        // of the lobes stay continuous from either side.
        const mid=high?(i<=8?y:i<11?lerp(9.31,22.5,(i-8)/3):i<=21?22.5+.45*(i-11):lerp(27,52.54,(i-21)/6)):
          (i<=1?y:i<3?lerp(6,22.5,(i-1)/2):i<=7?22.5+1.125*(i-3):lerp(27,52.5,(i-7)/4));
        const u=lerp(edge(y),x,t),v=lerp(mid,y,t);
        const z=.00056*f*(t===1?.63:1)+.00083*sin(.12*u)*sin(.071*v);
        return [s*u*.001,-v*.001,z];
      };
      for(const s of both){
        const cuts=high?[0,.217,.42,.66,.85,.969,1]:[0,1];
        for(const face of both)grid(cuts.length-1,rows.length-1,(u,v,j,i)=>{
          const c=hue(painted,0x677b73,.27+.36*cos(i*.56+u+face));
          const col=hue(c,0x857650,.18+.193*sin(i*.67-j*.56+face));
          const wear=high&&j===cuts.length-1?1.477:.927;
          return vertex(profile(i,s,face,cuts[j]),col,wear+.173*hash(i+31*s+u));
        });
        grid(1,rows.length-1,(u,v,j,i)=>vertex(profile(i,s,u*2-1,1),0x9b855e));
        if(high)grid(1,6,(u,v,j,i)=>vertex(profile(2+i,s,u*2-1,0),0x835439));
      }
      for(const j of [0,rows.length-1]){
        grid(1,1,(u,v)=>vertex(profile(j,u*2-1,v*2-1,1),0x977e5b));
      }
    });
  }
  function pendant(index,high=false){
    // Physical dimensions are estimates. In this model the bell mouth
    // is just under 50 mm wide. The hollow is open around the clapper.
    const rot=.72*hash(index*97)-.007;
    hook(high);
    frame(0,0,reach,0,()=>{
      const n=11,y0=.001325;
      for(let i=0;i<n;i++)link(y0-i*spacing,.0036,.00533,.000872,
        (i%2)*PI/2+rot*i*.04,tint(chain,1+.15*hash(index+i*3)),high);
      const hoop=y0-n*spacing,top=hoop-.0031;
      link(hoop,.00344,.00533,.000961,PI/2+rot*.44,0x968166,high);
      const col=hue(pewter,0x8d948d,.581+.389*hash(37*index));
      const shape=high?[
        [.0024,.0002,.832],[.0053,-.00014,1.17],[.011,-.0014,1.093],
        [.0149,-.0037,1.072],[.0178,-.0071,1.024],[.0198,-.0114,1.008],
        [.0219,-.0189,.98],[.0232,-.0259,.955],[.0236,-.0282,.893],
        [.02362,-.0291,1.091],[.02361,-.0297,.658],[.02386,-.0306,.93],
        [.024,-.0333,1.016],[.0241,-.0351,.924],[.0244,-.03566,1.208],
        [.02444,-.03678,1.026],[.02415,-.03768,.772],[.0216,-.03772,.547],
        [.02124,-.03713,.392],[.02067,-.03,.263],[.01829,-.0163,.226],
        [.01584,-.0093,.206],[.01202,-.0053,.134],[.0074,-.00355,.241],
        [.0024,-.0023,.227],[.0024,.0002,.683]]:
        [[.0019,0],[.012,-.0012],[.018,-.0071],[.0219,-.0189],[.0244,-.0375],
          [.0214,-.0375,.561],[.0183,-.0163,.278],[.0074,-.00355,.264],[.0019,0,.85]];
      frame(0,top,0,0,()=>{
        const oxide=(u,i,j)=>{
          const a=u*tau;
          const wash=cos(a*7+j*.097)+.367*sin(1.488*j+4*a)+.682*hash(11*i+19*j);
          return tint(hue(col,0x637871,.091+.132*wash),.968+.092*wash);
        };
        lathe(shape,high?oxide:col,high?48:9);
        if(high){
          // Narrow casting traces fade into the thick rim.
          for(let j=0;j<7;j++){
            const a=j*tau/7+.08*hash(j+index);
            const path=shape.slice(2,10).map(([r,y])=>[(r-.00019)*sin(a),y,(r-.00019)*cos(a)]);
            wire(path,t=>.000216+.000152*sin(PI*t),tint(col,.785+hash(j)*.141),5);
          }
          lathe([[.0015,.0012],[.00287,.0005],[.0023,-.00235],[.00121,-.00331],
            [.00117,-.0242],[.00368,-.0268],[.00492,-.03],[.00498,-.0336],
            [.00151,-.0364],[.00129,-.0425]],0x5e4836,14,true);
        }else wire([[0,.0007,0],[0,-.0428,0]],.00154,0x6c5035,4);
        const bottom=-.04611;
        for(let j=0;j<4;j++)link(bottom-j*spacing,.00341,.00533,.000878,
          rot*.44+(j%2)*PI*.5,chain,high);
        vane(bottom-3*spacing+.00039,rot*.44,high);
      });
    });
  }

  // Keep all thirteen rows on the restored model. Set the nearest
  // complete pendant apart so it can be inspected without the eaves.
  function attachments(j,selection){
    const [r,y]=hookPoint(j);
    for(let i=0;i<8;i++){
      const k=j*8+i;
      if(!selection(k,i))continue;
      const angle=corner+i*step;
      frame(r*sin(angle),y,r*cos(angle),angle,()=>pendant(k,k===0));
    }
  }

  // Share four differently weathered and twisted pendants between the
  // intermediate rows. The first and last rows also have separate views.
  function middlePendants(parent,j0,j1){
    const matrix=new T.Matrix4();
    for(let n=0;n<2;n++){
      const k0=j0===1?[14,19]:[29,31];
      const g=geometry(hardware,()=>pendant(k0[n]));
      const mesh=new T.InstancedMesh(g,hardware,4*(j1-j0));
      for(let j=j0;j<j1;j++){
        const [r,y]=hookPoint(j);
        for(let k=0;k<4;k++){
          const i=(n+j+2*k)%8,a=corner+i*step;
          const slot=(j-j0)*4+k;
          matrix.makeRotationY(a).setPosition(r*sin(a),y,r*cos(a));
          mesh.setMatrixAt(slot,matrix);
          mesh.setColorAt(slot,new T.Color().setScalar(.961+.109*hash(i+8*j)));
        }
      }
      parent.add(mesh);
    }
  }

  // In both plates the side silhouettes are shorter and the leaf is
  // pointed. Depict only the three legible hanging shapes at the top.
  function oldBells(){
    const [r,y]=hookPoint(12);
    faces(i=>frame(0,y,r,0,()=>{
      hook(false);
      if(i!==0&&i!==2&&i!==6)return;
      frame(0,0,reach,i*.148,()=>{
        for(let j=0;j<10;j++)
          link(.001-j*spacing,.00355,.00533,.000911,j*PI/2,0x786153,false);
        lathe([[.0014,-.084],[.0142,-.086],[.0211,-.097],[.0223,-.112],
          [.0186,-.113,.742],[.0156,-.097,.481],[.0014,-.085,.274]],0x878372,12);
        wire([[0,-.085,0],[0,-.131,0]],.00132,black,5);
        const edge=[[.0005,-.129],[.0137,-.148],[.0105,-.155],[.0006,-.167]];
        for(const s of both){
          grid(3,3,(u,v,j,k)=>{
            const [x,t]=edge[k];
            return vertex([x*(2*u-1),t,s*(.00052+.0011*sin(PI*u))],0x706654);
          });
          grid(1,3,(u,v,j,k)=>{
            const [x,t]=edge[k];
            return vertex([s*x,t,.00052*(2*u-1)],0x8f7455);
          });
        }
      });
    }));
  }

  // A dark open frame is visible between the horizontal bands of
  // the spindle, under its eight-sided canopy and inside the large bead.
  const patina=0x8f825a,aged=0x859583,black=0x726345,brass=0xcdab6f;
  function spire(){
    const y=pinHeight;
    lathe([[.064,y-.001,.531],[.079,y+.007],[.074,y+.014],[.043,y+.021],
      [.016,7.13],[.015,7.604],[.049,7.624],[.051,7.641],[.019,7.656],[.018,7.79],
      [.015,7.874],[.011,7.957],[.009,8.301],[.005,tip-.032],[.0024,tip]],black,20,true);
    for(let i=0;i<9;i++){
      const r=.096-.00346*i,base=y+.024+i*.05816;
      const shape=[
        [r*.55,base,.44],[r*.968,base,.673],[r,base+.004,1.091],
        [r-.001,base+.01,.988],[r-.0015,base+.031,.844],[r-.004,base+.035,1.241],
        [r*.55,base+.035,.76],[r*.55,base,.572]
      ];
      lathe(shape,hue(patina,aged,(i%3)*.277),8,false,corner);
    }
    faces(i=>{
      const a=[.026,7.098,.067],b=[.018,7.617,.047];
      wire([a,b],.00471,black,6);
      for(let j=0;j<9;j++){
        const q=j*.05816+y+.015;
        const r=.067-j*.00277;
        wire([[-r*.39,q+.03,r],[0,q,r*.965],[r*.39,q+.03,r]],.00337,patina,5);
      }
    });
    lathe([[.042,7.609],[.086,7.633,.73],[.087,7.656,1.241],[.053,7.675],[.031,7.702]],aged,8,true,corner);
    // Eight arched stays rise from the neck to the underside of the hood.
    const edge=.204;
    faces(i=>frame(0,0,0,corner,()=>{
      const k=edge*oct;
      wire(arc([0,7.62,.045],[0,7.731,.126],[0,7.737,k],10),.0086,patina,7,[1,0,0]);
      wire([[0,7.684,.039],[0,7.756,k]],.0051,aged,6);
      wire([[0,7.657,k],[0,7.838,k]],.00566,black,6);
      const z=7.733;
      for(const s of both){
        const path=[[0,z+.017,k-.005],[s*.011,z-.003,.193],[s*.027,z-.006,.172],
          [s*.041,z-.008,.15],[s*.064,z-.009,.143],[s*.068,z-.01,.157],[s*.059,z-.008,.165],
          [s*.046,z-.006,.16],[s*.045,z-.005,.151]];
        wire(path,.00596,aged,6,[0,1,0]);
      }
      const v=i%3===0?.016:.008;
      ball(0,7.657,k,.009,v,brass,5);
      ball(0,7.833,k,.0087,.012,aged,5);
      wire([[0,7.692,.032],[0,7.81,.093],[0,7.812,k]],.0064,aged);
    }));
    // The rim stays open on both sides. The little scrolls on the top
    // and bottom are inferred from the gaps seen against the sky.
    faces(i=>{
      const d=edge*slope;
      const upper=t=>7.781+.018*t*t;
      const lower=t=>7.709+.036*(1-t*t);
      const front=(u,v,r)=>[d*u,lerp(lower(u),upper(u),v),edge+r];
      grid(12,4,(u,v,k,j)=>{
        const p=front(u*2-1,v,.001);
        return vertex(p,hue(aged,brass,.191+.079*sin(i+k)),[.608,.889,.918,.738,1.061][j]);
      });
      grid(12,1,(u,v)=>vertex(front(u*2-1,v,-.009),black));
      for(const q of [0,1]){
        const path=seq(13,j=>front(j/6-1,q,0));
        grid(12,1,(u,v)=>vertex(front(u*2-1,q,.001-.01*v),patina));
        wire(path,.0061,q?aged:black,6);
      }
      wire([[-d,7.809,.204],[d,7.809,.204]],.0079,patina,6,[0,1,0]);
      for(const s of both){
        const curl=seq(15,k=>{
          const a=k/14*5.13,t=.03*(1-.691*k/14);
          return [s*(.036+t*cos(a)),7.793+.026*k/14,.16+t*sin(a)];
        });
        wire([[s*d*.91,7.805,edge],[s*.067,7.798,.18],...curl],.0043,patina,6,[0,1,0]);
      }
      wire(arc([0,7.805,edge],[0,7.863,.109],[0,7.833,.018],8),.0032,brass,5);
    });
    lathe([[.033,7.737],[.061,7.771,.67],[.058,7.799],[.036,7.839],
      [.031,7.871],[.014,7.883]],aged,16,true);
    jewel();
    for(const [radius,t]of [[.0332,8.184],[.0352,8.286]]){
      ball(0,t,0,radius,radius*1.035,patina,9);
      lathe([[.0097,t-radius-.008],[.0141,t-radius],[.0153,t-radius+.004]],brass,12,true);
      lathe([[.016,t+radius-.004],[.0121,t+radius+.002],[.0091,t+radius+.006]],aged,12,true);
    }
  }
  function jewel(){
    const h=8.012;
    lathe([[.011,7.914],[.016,7.929],[.0114,7.938],[.0108,8.086],[.019,8.094],[.011,8.106]],aged,16,true);
    faces(i=>{
      const n=i%2?0x928451:0x9f956e;
      const shell=t=>.015+.058*sqrt(max(0,1-t*t));
      const outline=seq(21,k=>{
        const t=sin((k/10-1)*PI/2);
        return [0,h+.079*t,shell(t)];
      });
      wire(outline,.00352,n,5,[1,0,0]);
      for(const s of both){
        const flourish=seq(17,k=>{
          const u=k/16,t=u*6.15;
          const q=s*(.37+.498*(1-.67*u)*cos(t));
          return [(1-u)*.0015+.0181+.0116*(1-.514*u)*sin(t),h+.079*q,shell(q)-.0049];
        });
        wire(flourish,.00298,i%2?aged:patina,5,[0,0,1]);
        wire([[0,h+.064*s,shell(.064/.079)],[.011,h+.067*s,.044],flourish[0]],
          .00268,patina,5);
        // The inner ends fall back into the pierced globe.
        const leaf=seq(13,k=>{
          const t=k/12,q=.217*sin(PI*t);
          const r=shell(q)-.004*sin(PI*t);
          return [r*sin(t*step),h+s*.079*q,r*cos(t*step)];
        });
        wire(leaf,.0026,aged,5);
        const bridge=seq(15,k=>{
          const u=k/14,x=.5+.293*cos(u*4.91);
          const t=s*(.33+.209*sin(u*4.91)),r=shell(t)-.002;
          return [r*sin(x*step),h+.079*t,r*cos(x*step)];
        });
        const stop=shell(.031/.079)*cos(step);
        wire([[stop,h+.031*s,stop],...bridge],.00213,brass,5);
        wire([[0,h+s*.048,.01],[0,h+s*.048,.062]],.00244,aged,5);
      }
    });
    for(const s of both){
      ball(0,h+s*.079,0,.018,.009,brass,5);
      lathe([[.053,h+s*.048],[.06,h+s*.048],[.06,h+s*.051],[.053,h+s*.051],
        [.053,h+s*.048]],patina,20);
    }
  }
  // The two glass plates agree on the squat, rounded ending above the
  // carved drum. The material and invisible side are not documented.
  function lowCrown(){
    const y=pinHeight;
    lathe([[.126,y-.002,.694],[.119,y+.029,1.067],[.087,y+.057,.898],[.086,y+.071,.878],
      [.104,y+.097,.987],[.119,y+.126,1.081],[.111,y+.148,1.046],
      [.077,y+.17],[.021,y+.179]],0xc3bbb0,16,true);
  }

  // The separate plates share geometry and material with the main model.
  // Only one arrangement is visible at a time.
  const tower=group('standing');
  batch(tower,'foundation',granite,footing);
  const first=batch(tower,'firstBody',granite,()=>die(shafts[0],beds[0],cut(0),0));
  const roof=batch(tower,'firstEave',granite,()=>eave(0));
  for(const [a,b,name]of[[1,5,'lowerRows'],[5,12,'upperRows']]){
    const rows=group(name,tower);
    batch(rows,name+'Stone',granite,()=>{
      for(let i=a;i<b;i++){
        die(shafts[i],beds[i],cut(i),i);
        eave(i);
      }
    });
    middlePendants(rows,a,b);
  }
  const last=batch(tower,'thirteenth',granite,()=>{
    die(shafts[12],beds[12],cut(12),12);
    eave(12);
    finialSeat();
  });
  const crown=batch(tower,'spire',bronze,spire);
  const hero=batch(tower,'bellOne',hardware,()=>attachments(0,k=>k===0));
  const seven=batch(tower,'firstBells',hardware,()=>attachments(0,k=>k!==0));
  const eight=batch(tower,'lastBells',hardware,()=>attachments(12,()=>true));
  function repeat(parent,mesh,x,y,z,suffix){
    const copy=new T.Mesh(mesh.geometry,mesh.material);
    copy.name=mesh.name+suffix;
    copy.position.set(x,y,z);
    parent.add(copy);
    return copy;
  }
  const parts=group('assembly');
  repeat(parts,first,0,-beds[0],0,'Lift');
  for(const o of [roof,seven,hero])repeat(parts,o,0,.378-beds[0],0,'Lift');
  const detached=group('pendant');
  const [r,y]=hookPoint(0);
  const linkStudy=repeat(detached,hero,0,-y,-r-reach,'Only');
  linkStudy.rotation.y=-corner;
  const comparison=group('comparison');
  for(const o of [last,crown,eight])repeat(comparison,o,.664,-beds[12],0,'Today');
  repeat(comparison,last,-.664,-beds[12],0,'Earlier').rotation.y=-corner;
  batch(comparison,'shortCrown',granite,()=>frame(-.664,-beds[12],0,0,lowCrown));
  batch(comparison,'oldPendants',hardware,()=>frame(-.664,-beds[12],0,0,oldBells));

  const view=(label,note,position,target,fov,hide=[],show='standing')=>({
    label,note,position,target,fov,mode:'orbit',
    hide:['standing','assembly','pendant','comparison'].filter(s=>s!==show).concat(hide)
  });
  const high=['upperRows','thirteenth','spire','lastBells'];
  const above=high.concat('lowerRows');
  const overDie=above.concat('firstEave','bellOne','firstBells');
  const views=[
    view(['팔각으로 쌓은 열세 층','Thirteen octagonal storeys'],
      ['대웅전 앞 화강석탑입니다. 옥개석마다 여덟 귀에 풍경이 하나씩 달려 모두 104개입니다.',
       'This granite pagoda stands before the main hall. Eight bells hang from each of thirteen roof stones, a total of 104.'],
      [5.51,3.95,10.93],[0,3.612,0],48.72),
    view(['세 단의 지대석','Three stepped slabs'],
      ['세 단의 돌을 따라 모서리 여덟 곳이 위아래로 나란합니다. 위로 오를수록 돌의 폭이 줄어듭니다.',
       'The foundation narrows in three steps. Follow an edge upwards to see how the eight corners align.'],
      [1.763,1.82,3.232],[0,.211,0],41.14,overDie.concat('firstBody')),
    view(['연꽃과 안상','Lotus petals and recessed panels'],
      ['기단 아래쪽 연꽃은 꽃잎이 아래로 늘어지고 윗돌 밑에서는 위로 솟습니다. 그 옆에 작은 안상 무늬가 이어집니다.',
       'Lotus petals point down at the foot of the pedestal and turn up below its cap. Small recessed panels run alongside them.'],
      [.566,1.09,3.073],[.087,1.022,.524],23.5,overDie),
    view(['모서리의 돌기둥','Pilasters at the corners'],
      ['몸돌 모서리마다 기둥처럼 도드라진 우주가 보입니다. 가느다란 테가 그 사이의 평평한 면을 감쌉니다.',
       'Look for the narrow corner pilasters cut into each body stone. A thin moulding frames the flat surface between them.'],
      [.349,1.594,2.743],[0,1.972,0],30.86,high),
    view(['한 층을 벌려 보면','One storey taken apart'],
      ['첫 층 몸돌과 옥개석을 떼어 놓았습니다. 두 돌이 만나는 면의 모양은 추정입니다.',
       'The first roof stone is lifted clear of the body. The hidden contact surfaces are estimates.'],
      [1.24,.748,1.632],[0,.365,0],41.36,[],'assembly'),
    view(['옥개석 아래 두 단','Two steps under the eaves'],
      ['한 장의 옥개석 밑면을 두 단으로 깎았습니다. 처마의 위아래 선이 여덟 귀에서 함께 들립니다.',
       'Two shallow steps are cut into the underside of a single roof stone. Both edges of the eaves lift at the corners.'],
      [.517,-.384,1.313],[0,.922,0],46.01,['firstBodyLift'],'assembly'),
    view(['추녀 끝의 쇠고리','Hook at the eaves'],
      ['이곳에서는 풍경을 바람방울이라고도 부릅니다. 쇠고리 끝을 돌 쪽으로 굽혀 짧은 사슬을 걸었습니다.',
       'Locally these bells are called barambangul, or wind bells. The curved tip of the hook turns back towards the stone and holds a short chain.'],
      [1.967,1.609,1.276],[.291,y-.114,.704],11.52,above.concat('foundation')),
    view(['풍경 하나의 속과 겉','A single wind bell'],
      ['종 안쪽에서 늘어진 사슬 끝에 얇은 바람판이 달렸습니다. 바람판 윤곽은 사진을 따랐고 안쪽 추와 고리는 추정입니다.',
       'A thin vane hangs below the open mouth of the bell. Its outline follows a photograph. The clapper and inner fittings are inferred.'],
      [.23,-.258,.36],[0,-.115,0],38.75,[],'pendant'),
    view(['위에서 본 낙수면','The slopes of the roof stones'],
      ['상륜을 걷어내고 6층부터 13층까지 남겼습니다. 빗물이 흐르는 여덟 면은 아래로 갈수록 넓어집니다.',
       'The upper eight storeys are shown without the finial. Trace the rain-shedding slopes as they widen towards the lower roofs.'],
      [.398,9.384,.831],[0,6.596,0],24.5,['spire','lowerRows','foundation','firstBody','firstEave','bellOne','firstBells']),
    view(['상륜의 고리와 구슬','Rings and beads of the finial'],
      ['금속 띠 아홉 줄 위에 팔각 덮개와 구슬이 보입니다. 사진에서 빛이 통하는 틈을 살리고 안쪽 살은 추정해 이었습니다.',
       'An octagonal canopy and beads rise above nine metal bands. Photographs show light coming through the openwork. The inner ribs are inferred.'],
      [.198,7.417,1.375],[0,7.806,0],44.6,['foundation','firstBody','firstEave','firstBells','bellOne','lowerRows','upperRows','thirteenth','lastBells']),
    view(['유리건판 속 탑과 지금','Two profiles of the crown'],
      ['왼쪽은 유리건판 두 장에 보이는 낮은 꼭대기, 오른쪽은 다시 만든 금속 상륜입니다. 옛 풍경은 뚜렷이 보이는 것만 달았습니다.',
       'The low cap at left follows two historic glass plates. Only the clearly visible bells are shown. The taller metal finial at right is a replacement.'],
      [0,.64,9.91],[0,.93,0],14.7,[],'comparison')
  ];
  const caption=[
    '높이는 답사 기록의 8.58m를 따랐습니다. 7.78m라는 기록도 있습니다. 건립 시기는 고려 말과 조선시대 두 견해가 있습니다. 세부 치수는 추정입니다.',
    'The model follows a published height of 8.58 m. Another source gives 7.78 m. Scholars date the tower to late Goryeo or to the Joseon period. Detail sizes are estimates.'
  ];
  return {root,views,caption};
}
