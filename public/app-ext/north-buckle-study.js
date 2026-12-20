// Gold belt buckle from Seogam-ri Tomb 9. National Museum of Korea, Bon-gwan 4740.
// Length 94 mm, width 64 mm. Face, bent flange, hollow back and pin
// share the same outline. Relief and joints are inferred from six views.
// Wire, granule and foil details follow figures 3 to 11 in Conservation
// Science in Museum 17 (2016). No external images or meshes.
function disposeWith(owner,item) {
  owner.addEventListener('dispose',()=>item.dispose());
}
export function build(T) {
  const root = new T.Group(), views = [];
  const {PI, sin, cos, sqrt, hypot, min, max, abs, floor, round} = Math;
  // The axes of the full outline, including the projecting twisted cord.
  const TAU = 2*PI, unit = 9.4/1148.84, vertical = 6.4/788.86;
  let seed = 4740;
  const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const clamp = (u,a=0,b=1) => min(b,max(a,u));
  const mix = (a,b,k) => a+(b-a)*k;
  const world = (x,y,z) => [(x-771)*unit,(426-y)*vertical,z*unit];
  const plus = (a,b,k=1) => a.map((v,i)=>v+k*b[i]);
  const cross = ([x,y,z],[s,t,u]) => [y*u-z*t,z*s-x*u,x*t-y*s];
  const norm = a => {
    const d = hypot(...a)||1;
    return a.map(q=>q/d);
  };
  const gap = (a,b) => hypot(b[0]-a[0],b[1]-a[1],(b[2]||0)-(a[2]||0));
  const pairs = pts => Array.from({length:pts.length/2},(_,i)=>pts.slice(i*2,i*2+2));
  const circle = (x,y,rx,ry,n=16,phase=0) =>
    Array.from({length:n},(_,i)=>[x+rx*cos(TAU*i/n+phase),y+ry*sin(TAU*i/n+phase)]);

  // Catmull-Rom sweeps with separate spacing for foil, wire and granules.
  function smooth(pts,step=4,closed=false) {
    const out=[], n=pts.length;
    for(let i=0;i<n-1+Number(closed);i++){
      const b=pts[i],c=pts[(i+1)%n];
      const a=i?pts[i-1]:closed?pts[n-1]:b;
      const d=i+2<n?pts[i+2]:closed?pts[(i+2)%n]:c;
      const span=gap(b,c), count=max(2,round(span/step));
      const before=min(1,span*2.36/(gap(a,c)||1)), after=min(1,span*2.36/(gap(d,b)||1));
      for(let j=0;j<count;j++){
        const u=j/count, v=1-u;
        out.push(b.map((h,k)=>mix(h,c[k],u*u*(3-2*u))+
          .5*u*v*((c[k]-a[k])*v*before-(d[k]-h)*u*after)));
      }
    }
    if(!closed)out.push(pts[n-1]);
    return out;
  }
  const trace = (a,step=4,loop=false) => smooth(pairs(a),step,loop);
  function measure(p,loop=false) {
    const pts=loop?[...p,p[0]]:p, s=[0];
    for(let i=1;i<pts.length;i++)s.push(s[i-1]+gap(pts[i],pts[i-1]));
    const length=s[s.length-1];
    function at(d){
      d=loop?((d%length)+length)%length:clamp(d,0,length);
      let a=0,b=s.length-1;
      while(a+1<b){
        const m=(a+b)>>1;
        if(d<s[m])b=m;else a=m;
      }
      const k=(d-s[a])/(s[b]-s[a]||1);
      return pts[a].map((x,j)=>mix(x,pts[b][j],k));
    }
    function sample(n){
      return Array.from({length:n+Number(!loop)},(_,i)=>at(i*length/n));
    }
    return {length,at,sample};
  }

  // Reuse one staging slab. Even the folded sheet fits 16-bit indices.
  const xyz=new Float32Array(3*36864),finish=new Float32Array(2*36864);
  const indices=new Uint16Array(3*65536);
  let used=0, count=0;
  function point(x,y,z,kind=0,light=1) {
    const i=used++;
    xyz[3*i]=(x-771)*unit;xyz[3*i+1]=(426-y)*vertical;xyz[3*i+2]=z*unit;
    finish[2*i]=kind;finish[2*i+1]=light;
    return i;
  }
  // Drawing Y is down. The reversed index order restores outward normals.
  function cut(ids,kind,light=1) {
    return ids.map(i=>{
      const j=used++;
      xyz[3*j]=xyz[3*i];xyz[3*j+1]=xyz[3*i+1];xyz[3*j+2]=xyz[3*i+2];
      finish[2*j]=kind;finish[2*j+1]=light;
      return j;
    });
  }
  function tri(a,b,c) {
    indices[count++]=a;indices[count++]=c;indices[count++]=b;
  }
  function quad(a,b,c,d) { tri(a,b,c);tri(c,d,a); }
  function join(a,b,closed=true) {
    for(let i=0;i<a.length-Number(!closed);i++){
      const j=(i+1)%a.length;
      quad(a[i],a[j],b[j],b[i]);
    }
  }
  function seal(r,x,y,z,k,l=1) {
    const c=point(x,y,z,k,l);
    for(let i=0;i<r.length;i++)tri(c,r[i],r[(i+1)%r.length]);
  }
  function batch(name){
    if(used*3>xyz.length || count>indices.length)throw Error('Buckle geometry overflow');
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(xyz.slice(0,used*3),3));
    g.setAttribute('metal',new T.BufferAttribute(finish.slice(0,used*2),2));
    g.setIndex(new T.BufferAttribute(indices.slice(0,count),1));
    g.computeVertexNormals();
    const m=new T.Mesh(g,material);
    m.name=name;
    root.add(m);
    used=count=0;
  }
  function tube(path,r,kind=3,n=6,loop=false,thick=1,glow=1,pressed=false) {
    const l=path.length;
    let first,last;
    for(let k=0;k<l;k++){
      const a=path[k?k-1:loop?l-1:0], b=path[k+1<l?k+1:loop?0:k];
      const before=plus(path[k],a,-1),after=plus(b,path[k],-1);
      const a0=norm(before),a1=norm(after),t=norm(plus(a0,a1));
      const u=pressed?norm([before[0],before[1],0]):a0;
      const w=pressed?norm([after[0],after[1],0]):a1;
      const h=norm([-u[1]-w[1],u[0]+w[0],0]);
      const v=pressed?[0,0,min(1.45,1/hypot(t[0],t[1]))]:cross(t,h),ring=[];
      let rad=typeof r==='function'?r(k/(l-1),k):r;
      if(kind===3&&(loop||k&&k<l-1)){
        const c=clamp(u[0]*w[0]+u[1]*w[1]+u[2]*w[2],-1,1);
        if(c<.995){
          const fit=pressed?min(hypot(before[0],before[1]),hypot(after[0],after[1])):min(hypot(...before),hypot(...after));
          const bend=sqrt((1+c)/(1-c))*fit*.42;
          rad=min(rad,max(.47,bend));
        }
      }
      const support=pressed?zAt(path[k][0],path[k][1]):0;
      for(let i=0;i<n;i++){
        const phi=TAU*i/n;
        const q=plus(plus(path[k],h,rad*cos(phi)),v,rad*thick*sin(phi));
        if(pressed)q[2]+=.465*max(0,zAt(q[0],q[1])-support);
        ring.push(point(...q,kind,glow*(.83+.17*sin(phi))));
      }
      if(last)join(last,ring);else first=ring;
      last=ring;
    }
    if(loop)join(last,first);
    else {
      seal(cut(first,kind,glow).reverse(),...path[0],kind,glow);
      seal(cut(last,kind,glow),...path[l-1],kind,glow);
    }
  }

  // A small contact mask computed from each modeled setting, wire and bead.
  // It darkens the recesses under the gold when viewed without cast shadows.
  const density=new Uint8Array(1200*832);
  const contact=new T.DataTexture(density,1200,832,T.RedFormat);
  contact.magFilter=contact.minFilter=T.LinearFilter;
  contact.needsUpdate=true;
  function shadow(x,y,r,weight=.82) {
    x-=168;
    const top=max(0,floor(y-r)),bottom=min(831,y+r);
    const left=max(0,floor(x-r)),right=min(1199,x+r),inv=1/(r*r);
    for(let j=top;j<=bottom;j++){
      const g=1-(j-y)**2*inv;
      for(let i=left;i<=right;i++){
        const f=g-(i-x)**2*inv;
        if(f<=0)continue;
        const k=i+1200*j;
        density[k]=max(density[k],min(238,255*weight*f*f));
      }
    }
  }
  // One tiny, repeatable table of noise values. Bilinear filtering
  // supplies the four samples per octave, including on mobile GPUs.
  const noise=new Uint8Array(256*256);
  let state=0x517394f1;
  for(let i=0;i<noise.length;i++){
    state^=state<<13;state^=state>>>17;state^=state<<5;
    noise[i]=state>>>24;
  }
  const flecks=new T.DataTexture(noise,256,256,T.RedFormat);
  flecks.magFilter=flecks.minFilter=T.LinearFilter;
  flecks.wrapS=flecks.wrapT=T.RepeatWrapping;
  flecks.needsUpdate=true;
  // The reflection moves across every curved wire. Tarnish and tool marks
  // stay in the metal coordinates. No lighting photographs or external maps.
  const material=new T.ShaderMaterial({
    uniforms:{contact:{value:contact},flecks:{value:flecks}},
    vertexShader:`
      attribute vec2 metal;
      varying vec3 surface;
      varying vec3 direction;
      varying vec2 kind;
      void main(){
        vec4 p=vec4(position,1.);
        kind=metal;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          direction=mat3(modelMatrix)*mat3(instanceMatrix)*normal;
        #else
          direction=mat3(modelMatrix)*normal;
        #endif
        p=modelMatrix*p;
        surface=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:`
      uniform sampler2D contact;
      uniform sampler2D flecks;
      varying vec3 surface;
      varying vec3 direction;
      varying vec2 kind;
      float cloud(vec2 p){
        vec2 d=fract(p);
        return texture2D(flecks,(floor(p)+d*d*(3.-2.*d)+.5)/256.).r;
      }
      float lamp(float u,float w){return 1.-smoothstep(.19*w,w,abs(u));}
      // Modern collection mark on the reverse. Four separately drawn
      // black numerals, positioned by the photograph of Bon-gwan 4740.
      float nib(vec2 p,vec2 a,vec2 b,float u,float v){
        vec2 d=b-a;
        float k=clamp(dot(p-a,d)/dot(d,d),0.,1.);
        return length(p-a-k*d)-mix(u,v,k);
      }
      float four(vec2 p){
        float d=nib(p,vec2(14.,4.),vec2(6.,29.),2.52,6.43);
        d=min(d,nib(p,vec2(5.,31.),vec2(10.,38.),5.4,2.1));
        d=min(d,nib(p,vec2(5.,33.),vec2(45.,32.),4.24,.92));
        d=min(d,nib(p,vec2(33.,10.),vec2(24.,45.),4.5,3.37));
        return min(d,nib(p,vec2(24.,45.),vec2(26.,52.),3.,.36));
      }
      float inventory(vec2 p){
        float d=four(p);
        d=min(d,nib(p,vec2(46.,52.),vec2(54.,60.),.6,2.3));
        d=min(d,nib(p,vec2(55.,32.),vec2(64.,13.),.3,4.3));
        d=min(d,nib(p,vec2(61.,12.),vec2(82.,19.),4.27,2.72));
        d=min(d,nib(p,vec2(79.,21.),vec2(74.,39.),5.37,6.66));
        d=min(d,nib(p,vec2(74.,39.),vec2(74.,57.),6.66,2.27));
        d=min(d,four(mat2(1.,-.06,.12,.86)*(p-vec2(97.,2.))));
        vec2 q=(p-vec2(169.,38.));
        q.x+=.27*q.y;
        float zero=abs(length(q*vec2(1.,.69))-10.68)-4.42-.185*q.x;
        d=min(d,zero);
        return min(d,nib(p,vec2(149.,17.),vec2(170.,23.),.19,3.36));
      }
      void main(){
        vec3 p=surface*vec3(${1/unit},${-1/vertical},${1/unit})+vec3(771.,426.,0.);
        vec2 q=p.xy+vec2(.574,-.82)*p.z;
        float m=kind.x;
        vec3 n=normalize(direction);
        vec3 v=normalize(cameraPosition-surface);
        vec3 key=normalize(vec3(5.,8.,4.));
        float coverage=max(length(dFdx(p)),length(dFdy(p)));
        float narrow=1.-smoothstep(.26,1.9,coverage);
        float large=cloud(q*.033);
        float rough=cloud(vec2(q.x+q.y*.47,q.y-q.x*.47)*.127);
        float fine=cloud(vec2(q.x-.72*q.y,q.y+.72*q.x)*.74);
        float mark=cloud(vec2(q.x+.31*q.y,.31*q.x-q.y)*vec2(1.15,2.7));
        float wear=cloud(q*.0091+rough*.27);
        float grain=(fine-.5)*(.19+.81*narrow)+(mark-.5)*narrow;
        float panel=1.-step(2.5,m), patina=1.-step(.41,abs(m-2.));
        float wire=1.-step(.99,abs(m-3.5));
        vec3 ab=vec3(large-.5,rough-.5,grain);
        n=normalize(n+(.028+.081*panel+.026*patina)*ab+
          (.047*panel+.031)*vec3(grain,fine-.5,rough-.5));
        float nv=max(0.,dot(n,v)),sun=max(0.,dot(n,key));
        vec3 r=reflect(-v,n),e=mat3(viewMatrix)*r;
        float rim=pow(1.-nv,3.);
        // Curved studio screens with gaps between them reveal the tooling.
        float window=lamp(e.x-.22*e.y+.36,.295)*smoothstep(-.12,.38,e.z);
        float strip=lamp(e.x+.4*e.y-.59,.121)*smoothstep(-.4,.43,e.z);
        float top=lamp(e.y-.21*e.x-.67,.175)*smoothstep(-.58,.16,e.z);
        float low=lamp(e.y+.09*e.x+.52,.098)*smoothstep(-.57,.44,e.z);
        float sliver=lamp(.76*r.x-.55*r.y+.26*r.z,.074);
        float sky=.5+.5*r.y;
        float glitter=pow(max(0.,dot(r,key)),41.);
        float dark=1.-.49*lamp(e.x+e.y*.32+.08,.203)-.33*lamp(r.y+r.x*.73+.31,.18);
        float room=.174+.25*sky+.097*n.y+.163*sun+.162*nv+.095*wire;
        float spec=window*.58+strip*.88+top*.7+low*.52+sliver*.125+glitter*1.29;
        float film=(large-.5)*.079+(rough-.5)*.137+grain*.189;
        float dirt=.36*large+.25*rough+.32*wear+.131*(fine-.44)+.118*grain;
        float stain=smoothstep(.56,.677,dirt)*(.786*patina+.17*panel+.068);
        vec3 gold=mix(vec3(.89,.376,.085),vec3(.859,.366,.074),panel);
        if(patina>.5)gold=vec3(.939,.414,.086);
        if(m>5.5&&m<6.5){
          gold=vec3(.704,.243,.068)*(.79+.23*n.z);
          spec*=.71+.34*n.z;
        }
        float ao=kind.y;
        if(m<.5)ao*=1.-1.018*texture2D(contact,(p.xy+vec2(-167.5,.5))/vec2(1200.,832.)).r;
        vec3 reflection=mix(vec3(1.,.715,.316),vec3(1.,.968,.818),.43*rim+.2*narrow);
        vec3 colour=gold*(room*dark*(.91+.1*wear)+film*(.46+.42*panel));
        colour+=reflection*(.93*spec+.21*rim)*(.892-.48*panel+.155*patina+film);
        colour*=.854+.164*nv+.23*patina;
        colour=mix(colour,vec3(.073,.025,.012)*(.49+large),min(.944,stain));
        if(patina>.5) {
          float deposit=smoothstep(.738,.836,dirt+.24*(rough-.45));
          vec3 salts=mix(vec3(.036,.014,.008),vec3(.205,.19,.194),.62*large+.42*rough-.098);
          colour=mix(colour,salts,deposit*.551);
          vec2 mark=vec2(1291.-p.x,p.y-620.);
          if(mark.x>=-6.&&mark.x<=194.&&mark.y>=-5.&&mark.y<=72.) {
            float ink=1.-smoothstep(-.63,.77,inventory(mark)+.79*grain+.94*(rough-.5));
            colour=mix(colour,vec3(.0072,.0096,.0156),ink*(.93+.065*rough));
          }
        }
        if(m>7.5&&m<8.5){
          float k=clamp(.39*large+.48*wear+.37*rough-.07+.072*grain,0.,1.);
          vec3 stone=mix(vec3(.006,.035,.04),vec3(.069,.424,.394),k);
          stone=mix(stone,vec3(.068,.075,.034),smoothstep(.79,.91,dirt));
          float core=smoothstep(.19,1.,nv);
          colour=stone*(.27+.53*sun+.34*core)+.115*rim*stone;
          colour+=vec3(.43,.611,.657)*(.153*spec+.66*glitter);
        }
        if(m>8.5)colour=vec3(.442,.021,.01)*(.56+film+.42*sun);
        gl_FragColor=vec4(max(vec3(.001),colour*ao),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  disposeWith(material,contact);
  disposeWith(material,flecks);

  // Sweep a row of evenly spaced points through a sheet with one or more
  // pierced outlines. Keep collars around each rim clear of interior samples.
  function foil(rims,pitch,add) {
    const q=rims.flat(), edge=q.length;
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
    const sides=[];
    let count=0;
    for(const rim of rims){
      let a=rim[rim.length-1];
      for(const p of rim){
        sides.push([a,p]);
        l=min(l,p[0]);r=max(r,p[0]);t=min(t,p[1]);b=max(b,p[1]);
        a=p;
      }
    }
    const rows=Array.from({length:floor(b/pitch)+1},()=>[]);
    for(const pair of sides) {
      const a=pair[0][1],d=pair[1][1];
      for(let j=floor(min(a,d)/pitch);j<=floor(max(a,d)/pitch);j++)rows[j].push(pair);
    }
    const inside=(x,y)=>{
      const row=rows[floor(y/pitch)];
      let yes=false;
      for(let i=0;i<row.length;i++){
        const a=row[i][0],d=row[i][1];
        if((a[1]>y)!==(d[1]>y) && x<a[0]+(y-a[1])*(d[0]-a[0])/(d[1]-a[1]))yes=!yes;
      }
      return yes;
    };
    const blocked=[];
    const addr=(x,y)=>floor((x-l)/pitch)+2048*floor((y-t)/pitch);
    const groups=new Map();
    for(const p of q){
      const id=addr(...p);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const k=id+i+2048*j;
        if(!groups.has(k))groups.set(k,[]);
        groups.get(k).push(p);
      }
    }
    for(let y=t+pitch*.87;y<b;y+=pitch*.872){
      for(let x=l+pitch*(++count%2?.42:.92);x<r;x+=pitch){
        const u=x+(rand()-.5)*.31*pitch,v=y+(rand()-.5)*.31*pitch;
        if(!inside(u,v))continue;
        const list=groups.get(addr(u,v));
        if(list&&list.some(p=>(p[0]-u)**2+(p[1]-v)**2<.66*pitch*pitch))continue;
        q.push([u,v]);
      }
    }
    const n=q.length,order=q.map((p,i)=>i).sort((a,d)=>q[a][0]-q[d][0]);
    const cx=(l+r)/2,cy=(t+b)/2,w=max(r-l,b-t)*48;
    q.push([cx-w,cy-w],[cx+w,cy-w],[cx,cy+w]);
    let active=[];
    function insert(a,b,c){
      const [x,y]=q[a],dx=q[b][0]-x,dy=q[b][1]-y,ex=q[c][0]-x,ey=q[c][1]-y;
      const det=2*(dx*ey-ex*dy);
      if(abs(det)<1e-7)return;
      const a2=dx*dx+dy*dy,b2=ex*ex+ey*ey;
      const u=(ey*a2-dy*b2)/det,v=(dx*b2-ex*a2)/det;
      active.push({a,b,c,x:x+u,y:y+v,r2:u*u+v*v});
    }
    const faces=[];
    function finish(f){
      const {a,b,c}=f;
      if(max(a,b,c)>=n)return;
      if(max(a,b,c)<edge &&
        !inside((q[a][0]+q[b][0]+q[c][0])/3,(q[a][1]+q[b][1]+q[c][1])/3))return;
      faces.push(a,b,c);
    }
    function pair(a,b){
      const i=blocked.indexOf(b*65536+a);
      if(i<0)blocked.push(a*65536+b);
      else {
        for(let j=i;j+1<blocked.length;j++)blocked[j]=blocked[j+1];
        blocked.pop();
      }
    }
    insert(n,n+1,n+2);
    for(const i of order){
      const [x,y]=q[i];
      let j=0;
      for(let k=0;k<active.length;k++){
        const f=active[k],dx=x-f.x,dy=y-f.y;
        if(dx>0&&dx*dx>f.r2+1e-7)finish(f);
        else if(dx*dx+dy*dy>f.r2+1e-7)active[j++]=f;
        else { pair(f.a,f.b);pair(f.b,f.c);pair(f.c,f.a); }
      }
      active.length=j;
      for(const p of blocked)insert(p>>>16,p&65535,i);
      blocked.length=0;
    }
    for(const f of active)finish(f);
    q.length=n;
    const verts=q.map((p,i)=>add(p,i));
    for(let i=0;i<faces.length;i+=3){
      const a=verts[faces[i]],b=verts[faces[i+1]],c=verts[faces[i+2]];
      tri(a[0],b[0],c[0]);tri(c[1],b[1],a[1]);
    }
    let index=0;
    return rims.map(rim=>{
      const v=verts.slice(index,index+rim.length);
      index+=rim.length;
      return [v.map(p=>p[0]),v.map(p=>p[1])];
    });
  }

  // The broad end is not a semicircle. Its lower left cheek is slightly flat.
  const outline=trace([
    1343,180, 1340,328, 1336,512, 1331,635, 1329,689, 1325,707, 1316,715,
    1278,715, 1206,717, 1148,721, 1070,728, 997,739, 881,756, 777,774,
    661,795, 558,814, 503,819, 435,812, 385,799, 345,780, 305,752,
    279,722, 255,684, 235,641, 218,585, 206,524, 198,462, 197,421,
    202,355, 216,283, 236,217, 260,164, 295,118, 339,82, 387,54,
    434,40, 478,35, 541,40, 626,52, 752,75, 854,90, 974,107, 1108,126,
    1225,142, 1312,152, 1335,155, 1344,163
  ],3,true);
  const perimeter=measure(outline,true),L=perimeter.length;
  const edge=perimeter.sample(round(L/8));
  const aperture=trace([
    458,188, 474,182, 486,191, 483,207, 464,231, 443,263, 421,303,
    408,341, 401,380, 404,388, 421,389, 432,398, 438,427, 434,455,
    426,468, 406,470, 404,478, 412,516, 425,552, 446,597, 469,636,
    483,659, 483,673, 472,683, 456,682, 433,662, 407,627, 382,580,
    366,534, 356,486, 353,428, 358,377, 368,331, 386,284, 412,239, 439,204
  ],6,true);
  // Positive offset points into the metal from the perimeter.
  function rail(s,offset=0){
    const a=perimeter.at(s-3),b=perimeter.at(s+3),p=perimeter.at(s);
    const m=offset/gap(a,b);
    return [p[0]-(b[1]-a[1])*m,p[1]+(b[0]-a[0])*m];
  }
  function station(x,y) {
    let best=Infinity,d=0;
    for(let i=0;i<edge.length;i++){
      const k=(edge[i][0]-x)**2+(edge[i][1]-y)**2;
      if(k<best){best=k;d=i*L/edge.length;}
    }
    for(let u=d-7;u<=d+7;u+=.5){
      const k=gap(perimeter.at(u),[x,y]);
      if(k*k<best){best=k*k;d=u;}
    }
    return d;
  }

  // Start at the round end of a setting and follow the tip. Seven retain
  // blue stone. The exact outlines of the empty seats are interpretations.
  const inlay=[
    [247,420,258,385,9.8],[495,150,500,116,12.8],[650,198,679,178,15.9],
    [932,246,946,221,12.3],[1247,232,1275,224,12.6],[486,412,464,433,10.7],
    [698,564,669,572,13.2]
  ];
  const seats=[
    [297,205,318,179,9],[368,227,359,198,11.8],[288,623,303,661,12.2],
    [360,610,352,644,13.6],[464,736,472,764,13.5],[577,671,584,704,16.8],
    [605,751,568,747,15.6],[492,591,454,582,14.3],[573,469,557,505,10.6],
    [427,342,414,375,12.3],[494,277,462,269,14.4],[542,224,528,195,15],
    [622,133,641,107,14.8],[681,345,652,360,10.4],[839,158,814,178,15.6],
    [1044,228,1055,191,14.7],[1107,280,1141,285,12.8],[1153,345,1192,345,14.5],
    [1270,344,1291,375,15],[979,306,1015,296,12.2],[803,330,769,314,15.7],
    [819,383,825,416,14.4],[1216,501,1252,483,14.3],[1121,573,1151,582,12.7],
    [1247,598,1274,624,15.5],[1157,657,1195,662,14.6],[1047,487,1084,472,15],
    [983,520,1013,546,15],[956,597,953,627,9.3],[848,689,873,717,16.8],
    [796,590,812,626,14.9],[837,474,863,476,14.3],[913,418,896,396,13.4],
    [311,275,286,290,13]
  ];
  const pear=pairs([1,0,.79,.31,.56,.64,.28,.9,0,1,-.48,.9,
    -.85,.56,-1,0,-.85,-.56,-.48,-.9,0,-1,.28,-.9,.56,-.64,.79,-.31]);

  // One repoussé surface. Raised shoulders and their reverse hollows are
  // generated together. Smaller ridges under the wire carry through the foil.
  const W=404,H=280;
  let die=new Float32Array(W*H);
  function hammer(x,y,w,h,z,angle=0) {
    const a=cos(angle),b=sin(angle),r=max(w,h);
    const u=(x-168)/3,v=(y-9)/3;
    for(let j=max(0,floor(v-r/3));j<=min(H-1,v+r/3);j++){
      for(let i=max(0,floor(u-r/3));i<=min(W-1,u+r/3);i++){
        const dx=(i-u)*3,dy=(j-v)*3;
        const d=((dx*a+dy*b)/w)**2+((dy*a-dx*b)/h)**2;
        if(d>=1)continue;
        const k=i+W*j;
        const f=1-d;
        die[k]=max(die[k],z*f*(1+.48*d));
      }
    }
  }
  function chase(...nodes) {
    const list=Array.from({length:nodes.length/4},(_,i)=>nodes.slice(4*i,4*i+4));
    for(const [x,y,r,z] of smooth(list,4))hammer(x,y,r,r,z);
  }

  // Large S, the overhanging jaw, the pair of horns and a rolled tail.
  chase(602,263,64,80, 655,218,80,86, 725,215,75,73, 762,246,61,55,
    752,307,70,65, 687,360,81,83, 617,421,82,94, 596,497,74,96,
    609,554,77,78, 665,596,84,61, 731,611,59,45, 754,584,40,31,
    735,551,33,32, 692,551,32,38);
  hammer(635,226,95,69,103,-.72);
  hammer(588,275,56,35,126,.52);
  hammer(577,271,26,21,124,.38);
  hammer(604,285,27,21,122,.56);
  hammer(601,180,45,27,91,-.34);
  hammer(682,235,44,40,94,.21);
  chase(645,179,39,87, 685,162,35,71, 752,143,23,51);
  chase(681,206,33,76, 756,188,28,58, 785,171,14,43);
  chase(625,545,47,64, 649,499,41,70, 684,470,40,50,
    700,512,33,44, 687,552,38,69, 702,568,27,74);
  // Arms and three-pronged feet seen to the right of the S and at its foot.
  chase(671,411,49,70, 705,455,37,37, 739,476,31,43, 770,442,32,51,
    763,411,24,50, 732,409,18,29);
  chase(761,446,28,48, 784,410,19,33, 794,389,12,22);
  chase(761,432,22,46, 742,388,21,25, 753,371,10,18);
  chase(600,552,58,65, 565,599,41,62, 550,629,39,58, 577,663,37,43,
    574,705,36,38, 540,732,32,39, 511,719,26,41);
  chase(525,714,21,34, 533,673,22,33, 511,650,13,21);
  chase(569,708,24,40, 606,699,14,21, 620,665,12,15);

  // Two facing beasts follow the pierced end. The next one faces the long jaw.
  chase(296,356,39,46, 332,310,52,55, 340,236,48,62, 353,179,43,64,
    392,139,40,71, 438,126,38,82, 434,148,23,66, 404,157,18,47);
  hammer(294,352,39,33,55,-.56);
  chase(345,237,30,47, 380,196,23,47, 413,187,18,38, 434,200,11,22);
  chase(346,212,24,49, 375,225,24,45, 394,258,13,29);
  chase(333,299,33,46, 286,270,19,27, 282,252,13,17);
  chase(291,487,37,36, 333,516,41,48, 346,575,45,53, 342,637,54,48,
    362,686,42,39, 397,707,26,29, 419,697,20,19);
  hammer(297,487,43,29,43,.32);
  chase(345,618,27,39, 375,647,28,34, 394,635,17,39, 390,609,16,40);
  chase(348,593,33,43, 372,574,31,35, 397,554,17,24);
  chase(324,532,29,35, 287,537,22,24, 279,569,14,23);
  chase(576,352,38,77, 544,400,45,79, 488,444,47,67, 462,497,44,61,
    485,545,37,48, 512,554,23,36, 502,525,20,33, 497,491,15,34);
  hammer(574,363,33,44,84,.35);
  chase(543,408,27,62, 499,383,23,35, 470,367,20,30, 483,349,11,28);

  // Beasts above, below and at the square end. Their backs and feet cross
  // the curve of a longer limb. Individual beads are added after forming.
  chase(826,318,39,67, 866,278,52,84, 902,242,52,87, 939,210,55,79,
    988,205,51,64, 1011,226,29,55, 974,228,22,45, 948,217,17,38);
  hammer(837,303,48,33,80,-.83);
  chase(887,264,37,65, 866,213,28,48, 830,195,19,36, 814,216,11,20);
  chase(812,549,35,45, 849,562,48,55, 916,584,49,58, 944,620,41,55,
    922,667,39,55, 875,680,25,49, 868,660,20,42, 906,654,16,37);
  hammer(830,550,44,32,57,.36);
  chase(900,581,26,42, 872,628,26,36, 834,630,18,31, 826,612,11,23);
  chase(943,624,32,40, 980,632,30,38, 1016,660,22,31, 1046,639,14,25);
  chase(1101,393,37,58, 1166,390,41,49, 1216,379,42,51, 1266,391,32,51,
    1276,438,38,52, 1250,468,31,46, 1221,460,20,37);
  hammer(1125,394,48,33,64,-.26);
  chase(1179,395,31,46, 1197,443,24,34, 1175,471,25,31, 1153,452,14,24);
  chase(1217,378,24,45, 1249,341,26,49, 1248,299,17,40, 1226,296,10,24);
  chase(882,314,60,62, 893,352,43,70, 951,340,65,72, 1030,358,63,77,
    1092,427,65,78, 1115,495,66,60, 1171,547,50,53, 1235,550,39,58,
    1255,524,24,53, 1216,512,18,43, 1196,497,13,34);
  chase(1023,353,56,67, 1060,277,40,61, 1110,290,38,54, 1160,307,36,61,
    1186,273,26,63, 1173,236,19,47, 1152,236,13,24);
  chase(1152,304,20,46, 1136,271,17,39, 1109,263,13,33);
  chase(1183,270,21,51, 1140,245,16,44, 1139,215,13,23);
  chase(983,350,44,62, 933,411,45,63, 952,455,34,43, 932,483,28,51,
    905,483,24,48, 886,461,13,28);
  chase(940,465,26,37, 916,514,22,46, 945,526,13,27);
  chase(938,473,22,36, 912,450,23,44, 873,435,13,39);
  // Short raised islands in the exposed fields and the tongue channel.
  for(const p of [
    [318,426,63,39,18,.08],[249,409,14,33,13,.26],[439,721,51,42,33,.5],
    [494,144,55,48,49,0],[523,220,50,45,31,.6],[463,580,47,36,29,0],
    [533,295,76,58,26,0],[592,736,63,39,21,-.7],[622,133,50,31,29,-.26],
    [802,333,40,33,30,0],[823,396,28,44,43,0],[832,155,46,38,27,0],
    [787,589,36,49,31,0],[822,472,58,44,30,0],[854,687,43,34,29,.5],
    [1002,516,58,49,39,0],[1049,218,25,41,30,0],[1056,473,46,43,25,0],
    [1130,574,49,28,29,0],[1158,661,52,24,18,0],[1253,226,42,26,23,0],
    [1252,598,43,34,34,0],[1272,351,19,39,26,0]
  ])hammer(...p);
  // The overlapping punches blend at full metal thickness.
  for(let pass=0;pass<5;pass++){
    const a=die.slice();
    for(let i=W;i<a.length-W;i++)die[i]=(4*a[i]+a[i-1]+a[i+1]+a[i-W]+a[i+W])/8;
  }
  // The two fine spirals sit on the sloping but nearly flat end of
  // the snout. Retain the bulge behind them on the reverse of the foil.
  for(const [x,y,height] of [[574,267,124],[605,286,122]]){
    const a=round((x-168)/3),b=round((y-9)/3);
    for(let j=b-11;j<=b+11;j++)for(let i=a-11;i<=a+11;i++){
      const dx=i*3+168-x,dy=j*3+9-y;
      const t=clamp((31-hypot(dx,dy))/22);
      const k=i+j*W;
      die[k]=mix(die[k],height+.066*dx-.155*dy,t*t*(3-2*t));
    }
  }
  // Leave the lip under the three outer wires nearly level.
  for(const [x,y] of edge){
    const u=(x-168)/3,v=(y-9)/3;
    for(let j=max(0,floor(v-19));j<=min(H-1,v+19);j++){
      for(let i=max(0,floor(u-19));i<=min(W-1,u+19);i++){
        const d=sqrt((u-i)**2+(v-j)**2)*3;
        if(d<57)die[j*W+i]=min(die[j*W+i],max(0,d-33)*1.48);
      }
    }
  }
  function form(x,y) {
    const u=(x-168)/3,v=(y-9)/3,a=floor(u),b=floor(v),k=a+W*b;
    const h=mix(mix(die[k],die[k+1],u-a),mix(die[k+W],die[k+W+1],u-a),v-b);
    const warp=1.62*sin(.018*x+.01*y)+1.36*cos(.017*y-.003*x)+.7*sin(.031*x-.041*y);
    return h+warp+.41*sin(.113*x+.032*y)*sin(.109*y-.042*x);
  }
  // Press a shallow seat into each curved field. Bezels follow the local
  // slope instead of dangling above the recess or cutting through the back.
  for(const [x,y,u,v,r] of [...inlay,...seats]){
    const d=hypot(u-x,v-y),a=(u-x)/d,b=(v-y)/d;
    const p=x+.47*(d-r)*a,q=y+.47*(d-r)*b;
    const m=(d+r)*.54,n=r*1.1;
    const z=form(p,q);
    const sx=clamp((form(p+12,q)-form(p-12,q))/24,-.55,.55);
    const sy=clamp((form(p,q+12)-form(p,q-12))/24,-.55,.55);
    for(let j=max(0,floor((q-m*1.63-9)/3));j<=min(H-1,(q+m*1.63-9)/3);j++){
      for(let i=max(0,floor((p-m*1.63-168)/3));i<=min(W-1,(p+m*1.63-168)/3);i++){
        const dx=i*3+168-p,dy=j*3+9-q;
        const e=sqrt(((a*dx+b*dy)/m)**2+((a*dy-b*dx)/n)**2);
        const t=clamp((1.58-e)*1.68);
        const k=i+j*W;
        die[k]=mix(die[k],max(0,z+sx*dx+sy*dy),t*t*(3-2*t)*.92);
      }
    }
  }

  const gauge=(x,y)=>5.58+.57*sin(x*.043+y*.048)+.36*cos(y*.069-x*.025);
  const surface=[];
  const collars=foil([edge,aperture],8.72,([x,y],i)=>{
    const z=form(x,y);
    const tilt=i<edge.length?0:hypot(form(x+2,y)-form(x-2,y),form(x,y+2)-form(x,y-2));
    const t=gauge(x,y)+1.83*clamp((tilt-1.4)/4.5);
    const k=point(x,y,z);
    const [a,b]=i<edge.length?rail(i*L/edge.length,t*.81):[x,y];
    surface.push([x,y,z]);
    return [k,point(a,b,z-t,2,.93)];
  });
  const endOfFace=count;
  join(...collars[1].map(row=>cut(row,1,.78)));
  // Index the actual triangles under the filigree so beads and wire follow
  // a slope even at the shoulder of a sharp fold.
  const bins=Array.from({length:45*31},()=>[]);
  const index=x=>floor((x-160)/28);
  for(let i=0;i<endOfFace;i+=6){
    const a=surface[indices[i]/2],b=surface[indices[i+2]/2],c=surface[indices[i+1]/2];
    const u=b[0]-a[0],v=b[1]-a[1],p=c[0]-a[0],q=c[1]-a[1];
    const face={a,b,c,u,v,p,q,d:1/(u*q-v*p)};
    for(let j=floor(min(a[1],b[1],c[1])/28);j<=floor(max(a[1],b[1],c[1])/28);j++){
      for(let k=index(min(a[0],b[0],c[0]));k<=index(max(a[0],b[0],c[0]));k++){
        bins[j*45+k].push(face);
      }
    }
  }
  function zAt(x,y){
    const bucket=bins[index(x)+45*floor(y/28)];
    for(let i=0;i<bucket.length;i++){
      const {a,b,c,u,v,p,q,d}=bucket[i],dx=x-a[0],dy=y-a[1];
      const s=(dx*q-dy*p)*d,t=(dy*u-dx*v)*d;
      if(s>=-1e-5&&t>=-1e-5&&s+t<1.00001)return a[2]+s*(b[2]-a[2])+t*(c[2]-a[2]);
    }
    return form(x,y);
  }
  function normalAt(x,y) {
    return norm([zAt(x-2,y)-zAt(x+2,y),zAt(x,y-2)-zAt(x,y+2),4]);
  }

  // Punched holes in the folded return. Distances run around the flange
  // from the square end. Ragged pairs and the low, damaged cluster are kept.
  const bores=[
    [23,28,6.8],[53,23,6.3],[174,28,6.5],[213,26,7],[338,21,6],[367,28,6.4],
    [487,33,6],[518,27,6.3],[544,18,6.1],[592,41,7],[688,26,6.7],[744,27,6.5],
    [864,39,6.8],[880,46,6.5],[894,17,7.4],[912,32,6.9],[932,21,5.6],[955,42,7],
    [1035,43,7.2],[1069,42,7.3],[1077,20,6.7],[1132,25,6.1],[1319,26,6.4],[1373,27,6.2],
    [1550,26,6.7],[1593,20,6.4],[1728,26,5.8],[1781,25,6.6],[1953,24,6.4],[1998,28,5.9],
    [2133,24,7.1],[2178,19,5.2],[2314,23,6.7],[2349,27,6.4],[2512,29,6.1],[2557,30,5.9],
    [2711,26,6.1],[2765,29,5.9],[2925,28,6.8],[2976,28,6.2],[3135,28,6.6],[3180,21,6.1],
    [3267,21,6.4],[3295,27,6.5]
  ];
  const depth=58;
  const roll=edge.map((p,i)=>[i*L/edge.length,0]);
  roll.push([L,0]);
  const ends=Array.from({length:7},(_,i)=>[L,depth*(i+1)/8]);
  const border=[...roll,...ends,...roll.map(([x])=>[x,depth]).reverse(),...ends.map(([,v])=>[0,v]).reverse()];
  const holes=bores.map(([s,v,r])=>circle(s,v,r,r*1.05,12,.35).map(
    ([x,y])=>[x+(rand()-.5)*1.82,y+(rand()-.5)*1.84]));
  function band(s,v,inset){
    const t=v/depth,k=TAU*s/L;
    // Bottom edge is lightly torn near both square corners and the broken row.
    const wav=2.8*sin(37*k)+1.45*sin(82*k)+1.1*sin(143*k);
    const end=depth+2.95*cos(4*k-.11)+wav-
      10*max(0,1-abs(s-891)/21)-8*max(0,1-abs(s-2972)/15);
    let fold=1.5*sin(21*k+v*.045)+1.1*sin(75*k-v*.03)+.55*sin(163*k);
    for(const [x,y,r] of bores){
      if(abs(s-x)>27)continue;
      fold+=max(0,1-abs(hypot(s-x,v-y)-r)/(r*2))**2*(4.1+1.1*sin(s));
    }
    // The added strip on the curved side passes under the outer cord.
    const pad=clamp((s-1468)/5)*clamp((1769-s)/5);
    if(!inset)fold-=1.97*pad;
    const [p,q]=rail(s),w=gauge(p,q);
    const [x,y]=rail(s,fold*min(1,t*4)+(inset?w*(.81+.15*t):0));
    return [x,y,form(p,q)-t*end-(inset?(1-t)*w:0)];
  }
  const lips=[cut(collars[0][1],2,.78),cut(collars[0][0],1)];
  const fold=foil([border,...holes],8,([s,v],i)=>{
    if(v===0){
      const k=i%edge.length;
      return [lips[0][k],lips[1][k]];
    }
    const l=(i<border.length?1:.83)*(s>1470&&s<1767?1.08:1);
    return [point(...band(s,v,true),2,l*.91),point(...band(s,v,false),1,l)];
  });
  for(let i=1;i<fold.length;i++)join(...fold[i].map(row=>cut(row,1,.53)));
  const a=roll.length+ends.length,b=a+roll.length;
  join(cut(fold[0][1].slice(a,b),1,.76),cut(fold[0][0].slice(a,b),1,.76),false);
  for(const s of [1469,1768]){
    const lip=Array.from({length:10},(_,i)=>band(s+.85*sin(i),1+depth*.109*i,false));
    tube(lip,1.45,3,6,false,1,.76);
  }
  batch('sheet');

  // The recorded grain diameters are .3-.5, .9-1.2 and 1.4-1.6 mm.
  // Center each round pellet a little below its radius from the sheet.
  const pellets=[[],[]], crowded=[], nearby=[-129,-128,-127,-1,0,1,127,128,129];
  const mounts=[];
  const cell=(x,y)=>floor(x/16)+128*floor(y/16);
  for(const [x,y,u,v,r] of [...inlay,...seats]){
    const d=hypot(u-x,v-y),cs=(u-x)/d,sn=(v-y)/d;
    const mount={x,y,r,d,cs,sn};
    for(let j=floor((y-d)/16);j<=floor((y+d)/16);j++){
      for(let i=floor((x-d)/16);i<=floor((x+d)/16);i++){
        const k=i+j*128;
        (mounts[k]??=[]).push(mount);
      }
    }
  }
  function bead(x,y,r) {
    // Respect the open seats, including ones whose stones are lost.
    const cups=mounts[cell(x,y)];
    if(cups&&r<4)for(const m of cups){
      const dx=x-m.x,dy=y-m.y;
      const u=m.cs*dx+m.sn*dy,v=m.cs*dy-m.sn*dx;
      const a=u<0?u/(m.r+1):u/(m.d+1);
      if(abs(a)>1)continue;
      const width=a<0?sqrt(1-a*a):1-a**1.66;
      if(abs(v)<(m.r+1)*width)return;
    }
    const n=normalAt(x,y);
    const c=plus([x,y,zAt(x,y)+.094*r],n,.617*r);
    if(r>4) {
      // On a steep crease, keep the gold clear of the hollow back while
      // bedding the underside of each large granule into the sheet.
      for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
        const d=(i*i+j*j)/10;
        if(d>1)continue;
        const a=c[0]+i*.316*r,b=c[1]+j*.316*r;
        c[2]=max(c[2],zAt(a,b)-.65*gauge(a,b)+sqrt(1-d)*r);
      }
    }
    const k=cell(c[0],c[1]);
    for(const d of nearby){
      const adjacent=crowded[k+d];
      if(adjacent)for(const a of adjacent){
        if((c[0]-a[0])**2+(c[1]-a[1])**2+(c[2]-a[2])**2<(.794*(r+a[3]))**2)return;
      }
    }
    c.push(r);
    (crowded[k]??=[]).push(c);
    pellets[r<4?0:1].push(c);
    shadow(x+.34*r,y+.46*r,2.71*r,.985);
  }
  // Gold wire may be round or flattened on edge. Limit the chord error on
  // the steep rises around the cheeks so every line is seated in the foil.
  const rest=(p,r=0)=>[p[0],p[1],zAt(...p)+r];
  function lay(pts,r=1.8,kind=3,n=6,thick=1,elev=.32,closed=false,light=1) {
    const track=[];
    function put(p,q){
      const l=gap(p,q),x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;
      const h=zAt(x,y)+r*(elev+.18);
      if(l>4 && (abs((p[2]+q[2])*.5-h)>.83*r || l>9*r)){
        const mid=[x,y,h];
        put(p,mid);put(mid,q);
      }else track.push(p);
    }
    const path=pts.map(p=>rest(p,(elev+.18)*r));
    for(let i=0;i<path.length-1;i++)put(path[i],path[i+1]);
    if(closed)put(path[path.length-1],path[0]);
    else track.push(path[path.length-1]);
    for(let i=0;i<track.length-1+Number(closed);i++){
      const [x,y]=track[i],q=track[(i+1)%track.length];
      const count=max(1,round(hypot(q[0]-x,q[1]-y)/(1.4*r)));
      for(let j=0;j<count;j++){
        shadow(mix(x,q[0],j/count)+.11*r,mix(y,q[1],j/count)+.56*r,r*3.31,.94);
      }
    }
    tube(track,r,kind,n,closed,thick,light,true);
  }
  function wire(coords,r=1.75,loop=false) {
    const c=measure(trace(coords,r,loop),loop);
    lay(c.sample(max(5,round(c.length/(r*(loop?1.45:2.72))))),r,3,6,1,.31,loop);
  }
  function line(coords,r=2.35,spacing=1.96) {
    const pts=trace(coords,min(3,r));
    const arc=measure(pts.map(p=>rest(p)));
    const count=max(1,round(arc.length/(spacing*r)));
    for(const [x,y] of arc.sample(count))bead(x,y,r*(.94+.11*rand()));
  }
  function cluster(x,y,w,h,angle=0,r=2.13,fill=false) {
    const u=cos(angle),v=sin(angle);
    let parity=0;
    for(let b=-h;b<h;b+=1.82*r){
      parity=1-parity;
      for(let a=-w+parity*r;a<w;a+=2.08*r){
        if((a/w)**2+(b/h)**2>1)continue;
        const px=x+u*a-v*b+rand()*.6,py=y+v*a+u*b+rand()*.6;
        if(fill && density[round(px)-168+1200*round(py)]>105)continue;
        bead(px,py,r*(.95+.11*rand()));
      }
    }
  }

  // A cable with two cords, an intermediate zigzag bent from five lengths,
  // then two lengths of plain inner wire. The breaks follow the radiographs.
  const splice=station(494,819);
  for(const phi of [0,PI]){
    const cord=[],turns=153,count=turns*8;
    for(let i=0;i<=count;i++){
      const t=i/count,s=splice+2.9+t*(L-5.8);
      const a=phi-TAU*t*turns;
      const [x,y]=rail(s,5.78+2.89*cos(a));
      cord.push(rest([x,y],4.48+3.1*sin(a)));
      if(i%2===0)shadow(x+.51,y+1.52,11,.75);
    }
    tube(cord,3.11,4,6);
  }
  // The inward and outward bends are offset. The triangular intervals are
  // negative spaces in a continuous wire, never stamped triangles.
  const loops=[
    [21,[1318,190,1316,279,1314,409,1310,538,1306,683]],
    [21,[1292,690,1179,694,1031,707,911,723,809,742]],
    [32,[809,742,692,764,570,786,483,792,408,782,345,754,299,708,266,642,242,561]],
    [27,[242,561,226,483,222,405,235,303,265,211,297,151,344,107,397,78,466,62]],
    [37,[466,62,518,65,629,80,743,100,854,116,1020,138,1134,154,1223,165,1312,177]]
  ];
  const pleat=pairs([0,.24,.01,.10,.115,.015,.614,.015,.76,.06,.784,.19,.708,.317,
      .378,.632,.32,.79,.366,.92,.511,.985,1.014,.985,1.145,.92,1.18,.791,1.117,.54]);
  for(const [count,p] of loops){
    const curve=measure(trace(p,2));
    const track=[];
    for(let i=0;i<count;i++){
      for(const [u,v] of pleat){
        const d=curve.length*(i+u)/(count+.22);
        const q=curve.at(d),a=curve.at(d-1),b=curve.at(d+1);
        const r=(v-.5)*(22.5+.54*sin(i*4.22))/gap(a,b);
        track.push([q[0]+(a[1]-b[1])*r,q[1]+(b[0]-a[0])*r]);
      }
    }
    lay(track,1.82,3,5,1,.54);
  }
  const frame=[
    [1300,195,1261,190,1179,181,1096,170,1000,157,888,141,740,119,
      652,103,548,86,470,80,422,87,379,105,333,138,296,189,268,257,
      248,336,240,412,242,479,256,557,275,629,302,681,332,717,379,750,
      429,767,488,775,559,769,655,753,758,732,895,706,1003,692,1101,681,1207,675,1237,675],
    [1240,675,1276,674,1287,669,1289,650,1294,525,1296,426,1299,320,1301,233,1302,197]
  ];
  for(const p of frame)wire(p,2.53);
  batch('filigree');

  // Mobile tongue in its resting position. A tapered faceted pin bridges
  // the arched opening. The bent keeper is visible from the reverse.
  const pin=[
    [263,417,16,2,3],[268,418,17,8,5.9],[286,419,22,13,8.1],
    [309,420,25,12.2,9.1],[331,422,25.6,13,9.4],[359,423,25,15.8,10.6],
    [375,424,22,19.1,13.1],[399,425,16,26,19],[416,425,13,29.6,21.6],
    [426,425,12,28.4,18.3],[432,426,11,22,11.3]
  ];
  const sections=pin.map(([x,y,z,h,d])=>Array.from({length:12},(_,j)=>{
    const a=TAU*j/12+.28;
    return point(x,y+h*cos(a),z+d*sin(a),6,.79+.16*sin(a));
  }));
  for(let i=1;i<sections.length;i++)join(sections[i-1],sections[i]);
  seal(sections[0].reverse(),263,417,16,6);
  seal(sections[sections.length-1],433,426,11,6);
  tube([[415,378,-5.2],[415,388,-4],[414,413,-3.8],[414,445,-3.6],
    [415,470,-4.6],[415,482,-2.6]],4.3,3,10);
  const keeper=smooth([
    [413,378,-5.4],[416,382,-8],[431,380,-10],[447,384,-11],
    [462,398,-11],[462,412,-15],[455,436,-16],[446,457,-13],
    [429,467,-12],[416,469,-8],[415,477,-3.2]
  ],4);
  tube(keeper,4.2,3,10);
  // The rear cheek wraps around the wider end, leaving only the neck
  // exposed when looking through the slot from behind.
  const cheek=[
    [403,418,19,-6],[406,426,33,-10],[413,426,37,-13],
    [426,425,36,-12],[447,423,25,-7],[457,416,8,-4]
  ];
  let prior;
  for(const [x,y,r,z] of cheek){
    const row=Array.from({length:12},(_,i)=>{
      const a=TAU*i/12;
      return point(x+.033*(y-422),y+r*cos(a),z+3.5*sin(a),2,.89);
    });
    if(prior)join(prior,row);else seal(cut(row,2,.87).reverse(),x,y,z,2,.86);
    prior=row;
  }
  seal(cut(prior,2,.87),460,416,-3,2,.86);
  wire([262,400,280,395,323,392,342,390,352,382],2.22);
  wire([261,430,275,439,316,449,342,452,353,459],2.25);
  for(let i=271;i<359;i+=5)shadow(i,419+4*(i-271)/88,25,.93);
  lay(aperture,1.8,3,6,1,.12,true);
  for(const track of [
    [454,183,469,174,489,181,494,195,487,215,467,238,443,273,424,322,411,376,432,382,444,409,446,442,437,468,410,479],
    [410,481,422,526,446,578,478,635,490,662,487,679,475,690,459,689,431,666],
    [277,394,315,387,344,382,362,321,379,283,401,241,439,192],
    [272,437,313,451,344,464,350,489,359,531,375,579,400,626,426,664]
  ])line(track,2.56);
  batch('tongue');

  // The raised spine changes grain gauge along a continuous run. Distances
  // are measured along the hammered surface rather than in the drawing plane.
  function vertebrae(p,r0,r1,t0=.26,t1=.79) {
    const spine=trace(p,2.4);
    const axis=measure(spine.map(q=>rest(q)));
    const beads=[];
    for(let s=0;s<axis.length;){
      const u=s/axis.length;
      const q=axis.at(s);
      const t=clamp(min(u/t0,(1-u)/(1-t1)));
      const r=mix(r0,r1,t)*(.95+.088*rand());
      const radius=r<7.8?clamp(r,5.52,7.27):clamp(r,8.58,9.58);
      bead(q[0],q[1],radius);
      beads.push([s,radius]);
      s+=radius*1.968;
    }
    // Lay the two finer edge wires just below the shoulders of the granules.
    for(const side of [-1,1]){
      const pts=[];
      for(const [s,r] of beads){
        const a=axis.at(s-4),b=axis.at(s+4),q=axis.at(s);
        const f=side*(r+2.2)/hypot(b[0]-a[0],b[1]-a[1]);
        pts.push([q[0]+(a[1]-b[1])*f,q[1]+(b[0]-a[0])*f]);
      }
      lay(smooth(pts,6.7),1.48,3,5);
    }
  }
  function boss(x,y,r) {
    bead(x,y,r);
    lay(circle(x,y,r+2.22,r+2.22),1.79,3,6,1,.58,true);
  }
  function fleck(x,y,vx,vy,r) {
    const p=[rest([x,y],.22),rest([x+.44*vx,y+.55*vy],.37),rest([x+vx,y+vy],.11)];
    tube(p,t=>r*(1-.41*t),9,6,false,.46);
  }
  // The six secondary heads have only short ears, coiled nostrils, small
  // eyes and a bead between the brows. Their angles follow the adjacent body.
  function head(x,y,ang,scale,turn){
    const a=cos(ang)*scale,b=sin(ang)*scale;
    const xy=(u,v)=>[x+a*u-b*v,y+b*u+a*v];
    const local=(p,s=1)=>pairs(p).flatMap(([u,v])=>xy(u,v*s));
    for(const sign of [1,-1]){
      const nose=[];
      const size=sign===turn?8.68:7.86;
      for(let i=0;i<=21;i++){
        const t=i/21,h=(t-1)*7.34+.19,r=mix(2.91,size,t);
        nose.push(xy(r*cos(h),sign*(8.41+r*sin(h))));
      }
      lay(nose,1.98*scale,3,7,1,.75);
      wire(local([9,9,11,14,18,19,26,17,31,12,42,12,53,18,61,19],sign),1.58);
      wire(local([14,14,14,10,18,7,24,8,30,12,35,15,36,18,33,20,27,19,23,19,17,18],sign),1.73,true);
      const [fx,fy]=xy(17.7,sign*12);
      fleck(fx,fy,2.4*a-sign*b,2.4*b+sign*a,sign===turn?1.75:.85);
      if(sign===turn)fleck(...xy(19,sign*14),a*.76-b*sign*2.5,b*.76+a*sign*2.5,1.44);
      wire(local([42,13,44,21,49,25,55,23,55,18,51,16,49,20],sign),1.52);
      line(local([29,8,35,8,41,11,48,14,54,15],sign),2.19);
      cluster(...xy(43,sign*10),8.2,5.8,ang,1.99);
    }
    boss(...xy(34.5,0),6.58*scale);
    cluster(...xy(19,0),10,6,ang,2.06);
  }
  // Forehead and nostrils of the large dragon. Granulation differs from the
  // small beasts. Broad foil blades form the two horns, tongue and fangs.
  for(const [x,y,r] of [[606,202,6.44],[625,218,9.41],[646,231,6.58]])boss(x,y,r);
  for(const sign of [1,-1]){
    const nose=[];
    const center=sign<0?[574,267]:[605,286];
    for(let i=0;i<=36;i++){
      const f=i/36,ang=.54+sign*(PI*.56+(f-1)*10.73),r=3.27+10.64*f;
      const p=[center[0]+r*cos(ang),center[1]+r*sin(ang)];
      nose.push(p);
      shadow(...p,8.33,.78);
    }
    lay(nose,2.92,3,8,1.31,.61);
  }
  const fangs=[
    [[565,274,120],[557,276,111],[551,279,103],[544,280,95]],
    [[598,295,119],[597,300,110],[597,306,99],[594,310,92]]
  ];
  for(const blade of fangs)tube(smooth(blade,3.2),t=>6.17-4.89*t,3,8,false,.5);
  // A broad strip turns under the rolled muzzle. The end curls upward
  // when seen from the side. Its cross section is slightly concave.
  const tongue=smooth([[587,279,123],[583,288,118],[579,294,109],
    [575,299,102],[571,303,97],[566,307,94],[561,311,93]],3);
  let previous;
  for(let i=0;i<tongue.length;i++){
    const p=tongue[i],f=i/(tongue.length-1);
    const t=norm(plus(tongue[min(tongue.length-1,i+1)],tongue[max(0,i-1)],-1));
    const v=norm(cross(t,[-.87,-.495,.054])),u=cross(v,t);
    const row=Array.from({length:12},(_,j)=>{
      const s=TAU*j/12;
      const a=(10.6+2.58*sin(PI*f))*cos(s),d=1.84*sin(s)+.018*a*a;
      const q=plus(plus(p,u,a),v,d);
      return point(...q,3,.81+.13*sin(s));
    });
    if(previous)join(previous,row);else seal(cut(row,3,.71).reverse(),...p,3,.69);
    previous=row;
  }
  seal(cut(previous,3,.89),...tongue[tongue.length-1],3,.84);
  for(const p of [
    [557,264,560,257,568,251,581,250,594,257,602,259,615,269,621,280,619,292],
    [565,257,571,245,574,231,571,214,574,201,585,197,596,203,598,222,595,236,603,245,615,243,626,253,632,266,623,281],
    [592,291,603,302,617,301,625,297,636,286,663,270,686,266],
    [613,188,619,180,630,179,632,171,639,164,662,159],
    [654,220,665,226,678,220,680,210,693,205],
    [588,161,580,167,579,178,587,191,599,193,611,185,624,181],
    [655,244,662,231,672,227,688,220,697,223,697,238,691,259,680,266],
    [578,198,568,193,554,178,540,173]
  ])wire(p,1.88);
  // Teardrop-shaped eyes. Surviving pigment is scarce even under magnification.
  wire([583,204,589,209,593,218,592,226,588,232,581,234,578,231,577,222,580,210],2.44,true);
  wire([633,262,637,255,646,253,657,257,669,256,662,265,648,271,639,271],2.46,true);
  shadow(584,222,11,.61);shadow(646,263,14,.68);
  fleck(580,228,2.6,1.6,1.23);fleck(584,231,1.61,-1.4,.7);
  fleck(640,267,3.98,.17,1.42);fleck(646,268,1.2,-.63,.86);
  // Paired horns. A ridge of tiny joined granules runs within each
  // channel between two flared strips curling back over the forehead.
  const horns=[
    [[665,165,695,154,726,147,749,143,756,138],
     [672,181,684,171,708,161,741,156,754,153,760,147,759,138],
     [681,164,703,155,726,151,746,147,755,143]],
    [[690,189,715,181,753,176,775,170,781,163],
     [703,211,719,199,756,192,776,188,790,181,792,172,786,163],
     [704,192,719,187,755,182,778,178,786,174,787,168]]
  ];
  for(const [u,v,p] of horns){
    lay(trace(u,4),2.47,3,7,1.46,.81);
    lay(trace(v,4),3.62,3,8,1.36,.77);
    line(p,2.48);
  }
  for(const p of [
    [674,179,683,183,694,176,706,169,724,164,752,158,762,154],
    [679,190,689,198,705,195,699,186,688,185,683,194,697,207,710,208],
    [647,221,655,230,665,225,667,219,660,214],
    [663,217,673,226,687,218,693,207],
    [591,251,599,244,605,244,612,250,613,255,624,263],
    [576,247,584,238,600,233,609,226,599,218]
  ])wire(p,1.63);
  line([675,175,690,165,714,158,746,154],1.97);
  line([701,202,717,195,756,187,780,181],1.99);
  line([576,252,587,249,598,251,609,259,624,276,624,287,620,295],2.12);
  line([564,247,563,218,568,201,581,193,590,191],2.27);
  line([623,282,645,280,671,267,693,270,705,264],2.38);
  line([643,158,627,164,606,173,593,177],2.3);
  line([599,157,623,156,648,151,684,149,717,149],2.12);
  for(const patch of [
    [594,174,23,13,-.26],[682,241,16,26,.38],[607,270,18,13,.54],
    [627,241,28,12,.55],[650,168,23,10,-.31],[690,206,12,7,-.31]
  ])cluster(...patch);
  // Coiling central ridge, flowing down and back up to the blue tail tip.
  vertebrae([696,222,721,210,750,213,774,231,786,262,779,295,763,323,
    728,350,689,377,654,407,622,440,602,477,595,522,601,561,617,591,
    642,618,678,640,715,649,747,639,766,618,773,590],6.01,9.37,.43,.66);
  // The primary limb sweeps across the right field in a second, wider arc.
  vertebrae([853,395,855,372,865,348,897,332,940,324,982,328,1028,343,
    1065,367,1089,402,1101,452,1111,492,1137,531,1164,551,1206,563,1234,553,1252,527],
    5.82,9.32,.28,.39);
  // Individually laid small dragons, paired at the clasp and scattered among
  // the claws and bends of the central beast.
  const beasts=[
    [268,357,-.62,.93,1,[302,333,330,302,348,270,348,232,344,198,356,167,385,138,412,130,435,127]],
    [272,480,.63,.93,-1,[309,507,330,530,341,558,336,600,337,645,350,685,377,706,402,720]],
    [579,347,2.08,.98,-1,[559,385,536,411,506,428,475,449,457,478,455,512,465,543,481,559]],
    [826,316,-.77,.97,-1,[857,284,888,257,903,231,926,208,955,196,984,196,1012,210]],
    [815,549,.47,.98,1,[856,570,894,577,921,590,941,613,940,648,920,672,892,681,870,676]],
    [1103,396,-.09,1,1,[1146,391,1191,388,1226,379,1263,392,1286,414,1285,446,1274,465,1258,476]]
  ];
  for(const [x,y,a,u,k,body] of beasts){
    head(x,y,a,u,k);
    vertebrae(body,5.61,6.94,.32,.67);
  }
  batch('dragons');

  // Raised knees and stylised claws. The two central feet cross the sweep
  // of the longer limb. The foot by the tail curls back toward the catch.
  for(const [x,y,r] of [[556,613,9.08],[742,445,6.58],[941,409,8.84],
    [1061,279,9.13],[1229,447,6.02],[513,488,6.21]])boss(x,y,r);
  const limbs=[
    // Large S, underside and tail.
    [704,255,716,266,712,280,704,283,710,291,722,293,740,275,746,248,730,226],
    [755,248,754,270,748,299,736,313,715,323,709,333,711,337,719,331,732,325,756,297],
    [707,343,728,316,745,304,752,283],
    [748,304,742,308,734,311,728,309,724,302,730,300,734,307],
    [800,273,795,304,791,323,803,338,816,340],
    [786,319,775,333,756,345,742,343,748,335,761,335],
    [728,371,696,394,659,404,636,423,614,461,609,484],
    [636,425,646,439,657,431,660,423,669,417,692,417,706,430,721,429],
    [663,441,685,443,696,458,699,478,691,494,683,497,677,487],
    [626,494,640,464,652,440,673,435,695,446,711,466,704,489,687,496],
    [616,490,620,521,638,552,663,577,692,585,717,580,731,564],
    [641,543,639,515,648,480,662,473,678,478],
    [667,564,653,529,669,489,681,480,692,495],
    [639,563,631,576,646,596,665,610,703,620,736,607,749,585,743,556,720,541],
    [622,557,621,580,631,594,648,598,658,618,671,624,685,621,680,614],
    [690,624,712,625,730,620,733,611],
    [724,602,731,614,753,607,746,620,728,628,708,631,680,628],
    [613,600,588,585,551,579,531,590,525,615,543,636,562,626,567,603,579,599,604,617],
    [560,624,566,643,567,662,570,685,551,699,540,689,548,673,536,655,522,659,515,669],
    [545,634,544,651,531,649,513,644,499,653,495,664,497,667,507,658,520,663],
    [528,672,523,698,507,701,510,684,515,695],
    [499,719,513,713,532,715,550,722,568,714,582,698,596,683],
    [501,739,496,726,503,707,519,706,546,714,561,701],
    [536,734,524,727,506,733,505,741,512,746],
    // Foot below the inside bend.
    [693,434,715,461,734,460,741,455,755,451,762,432,761,411,748,395,744,376,727,387,724,405],
    [735,421,747,429,749,444,738,455,730,446,736,439],
    [727,395,732,378,745,373,752,381,742,389,746,406],
    [748,405,756,399,757,388,768,380,779,383,781,398,771,404,768,398],
    [756,421,769,420,773,408,787,401,799,407,795,424,792,418],
    [790,412,780,416,773,445,755,469,721,488,708,498],
    // Upper long arm crossing under the right-hand beast.
    [843,370,845,396,856,409,871,405,885,381,899,366,919,361,938,361,960,375],
    [854,399,864,373,881,354,898,347,917,352,920,372,899,387,878,394],
    [868,399,888,385,902,382,929,393,941,395,962,380,975,381,979,393,973,399],
    [942,393,951,397,955,410,948,421,938,421,920,412,908,413],
    [929,421,962,426,985,421,995,403,1006,369,1010,349,1000,341],
    [956,351,963,364,980,362,990,369,994,382,989,396,977,400],
    [958,426,958,446,941,464,904,457,886,458,886,472,901,475,917,469,941,474],
    [940,457,960,459,961,480,938,489,913,500,900,514,889,510,885,494,892,482],
    [946,483,927,488,913,504,910,522,926,530,938,523,939,516,927,515],
    [896,438,882,432,867,437,862,448,875,451,886,446],
    [964,440,976,447,976,461,972,479,959,503,940,509],
    [978,425,979,434,1002,425,1008,411,1027,400,1056,411,1075,441,1073,458,1060,465],
    [1009,366,1029,375,1052,378,1062,386,1062,398,1055,396,1048,386,1030,384],
    [1066,395,1079,407,1092,439,1089,477,1073,497,1049,502,1029,491,1028,470],
    [1035,454,1015,466,1012,488,1020,508,1030,517,1057,526,1082,521,1096,507,1105,495],
    [1093,498,1105,524,1129,552,1170,571,1207,576,1241,566,1261,546,1260,523,1244,517],
    [1126,430,1135,466,1154,496,1182,520,1211,526,1236,516,1262,509,1292,494],
    [1138,438,1139,465,1157,495,1186,511,1210,514,1217,511],
    // Three hooked toes raised above the right shoulder.
    [1020,322,1030,294,1046,275,1067,265,1086,274,1084,290,1064,298,1051,282],
    [1040,307,1046,289,1056,292,1064,302,1088,296,1116,301,1149,307,1177,285],
    [1120,310,1145,302,1160,293,1164,275,1151,252,1120,254,1102,247,1104,232,1119,230],
    [1111,247,1128,247,1133,234,1123,217,1129,205,1140,201,1141,209],
    [1134,233,1143,225,1159,232,1175,248,1177,261,1167,259],
    [1152,228,1163,210,1177,208,1185,218,1170,225,1185,240,1193,254,1191,277],
    [1162,218,1159,228,1171,241,1180,241]
  ];
  for(const p of limbs)wire(p,1.69);
  // Smaller claws and curled tails, read from the reverse and from the spaces
  // enclosed by the filigree. The fine lines inside them are approximate.
  const tails=[
    [343,333,361,319,373,299,372,279,381,268,391,251,387,244,380,248],
    [389,254,380,232,388,193,406,178,423,183,433,198,440,195],
    [386,225,395,231,401,218,404,204,416,196,422,205],
    [354,183,369,162,391,144,412,143,433,141,443,132,450,113],
    [363,189,372,175,396,167,424,161,444,148,451,122],
    [410,154,413,148,420,149,423,153,430,155],
    [347,243,327,234,324,209,315,200,299,206],
    [335,272,321,258,298,261,283,252,296,242,308,245],
    [310,334,327,335,346,316,355,311,360,316],
    [290,476,302,465,328,474,322,487,304,482],
    [274,506,268,521,275,533,286,524,285,506],
    [300,535,301,551,277,568,275,580,282,594,292,588],
    [309,568,298,588,306,610,302,623,290,616],
    [349,562,356,552,363,558,368,568,361,576,353,576,358,568],
    [356,605,362,590,377,597,385,611,380,620,373,614,375,605],
    [365,636,373,623,386,636,402,646,397,655,387,653],
    [349,658,361,676,392,685,403,695,399,708],
    [345,669,346,684,358,704,380,719,401,729,425,726],
    [561,390,542,382,512,367,490,361,477,358,466,364,461,377,474,384],
    [511,377,487,371,473,376,468,364,475,350,491,341,502,346,497,354],
    [532,412,525,424,535,447,527,476,515,484,510,475],
    [479,466,494,453,511,453,532,469,524,481,516,490,523,510,514,520],
    [480,475,476,492,470,509,479,525,498,536,513,542,514,555],
    [469,521,483,552,503,558,513,542,510,524],
    [792,294,816,285,837,262,861,254,873,243,863,234],
    [828,265,815,278,804,285],
    [867,266,879,257,880,236,864,224,842,216,830,205,820,201,814,211,823,232,818,239,810,231],
    [868,238,882,230,896,222,906,211,917,212,916,224,907,229],
    [897,207,916,195,943,184,974,180,1004,193,1024,211,1027,229],
    [942,224,964,220,988,226,1007,238,1021,239,1028,226],
    [953,219,956,207,979,208,999,217,1012,228],
    [864,582,881,588,911,601,929,608,917,622,889,621,864,629,839,630,827,617,841,613],
    [848,641,863,633,882,629,911,624,919,631,905,635],
    [907,612,882,609,872,613,870,624],
    [941,634,962,648,958,670,944,682,915,691,883,689,872,679],
    [956,642,978,645,1000,665,1025,672,1047,663,1051,647,1043,641,1032,648,1025,655,1019,643,1025,634],
    [1144,410,1160,414,1173,448,1183,460,1176,472,1163,469],
    [1163,411,1179,423,1193,457,1190,468,1173,478,1157,468,1152,457,1149,471],
    [1158,492,1176,496,1194,489,1213,476,1221,454,1218,437,1205,434,1198,444],
    [1195,420,1201,406,1212,402,1233,410,1240,427,1230,453,1240,466,1253,452,1254,444],
    [1232,393,1253,399,1265,421,1267,449,1250,460],
    [1214,364,1206,348,1222,330,1240,321,1247,305,1231,284,1247,276,1259,288,1261,314,1257,336,1238,347,1241,356],
    [1280,313,1276,283,1269,269,1256,267,1264,277]
  ];
  for(const p of tails)wire(p,1.53);

  // Water scrolls made of closely spaced tiny granules. They fork around the
  // empty settings and reappear in the spaces beneath the beasts.
  const waves=[
    [330,170,349,133,390,105,420,100,452,118,472,141,480,142],
    [352,167,370,137,401,120,434,121,455,152,448,166,422,174],
    [367,169,395,153,431,145],
    [310,240,316,222,331,193,321,187],
    [264,248,276,233,297,231,313,240,325,257],
    [283,307,297,296,305,305,317,298,323,279],
    [272,321,279,300,299,297,305,312,309,319],
    [259,318,262,286,291,251],
    [341,319,363,302,368,265,374,255,367,244],
    [331,358,351,333,368,301],
    [354,181,376,153,397,148,407,157],
    [386,186,400,176,415,176,435,188,450,182],
    [382,234,397,211,417,202],
    [305,511,307,494,326,479,341,485,349,501,354,524],
    [266,488,251,494,253,510,275,520,277,543,268,556,259,561],
    [270,520,289,529,303,553,294,576,278,581],
    [264,588,265,600,286,599,300,609,318,636,312,666],
    [315,526,325,544,323,574,332,602],
    [354,527,364,564,361,584],
    [363,574,372,582,377,593,389,622],
    [366,594,382,622,392,643,402,650,414,670],
    [349,633,354,667,385,684,400,709],
    [324,638,325,662,338,689,361,714,390,732,430,742],
    [365,717,388,733,410,758],
    [342,682,329,698,329,711],
    [446,88,460,96,471,116,463,125,458,117],
    [485,102,467,89,492,83,505,98,529,103,541,122,531,131,520,121],
    [509,131,524,155,539,156,550,137,548,114,542,97,566,85],
    [515,145,520,163,541,173,557,165,562,140,550,116,555,99,578,94,589,104,583,118,571,117],
    [575,89,603,107,605,127,591,140,571,138,561,149],
    [622,103,639,114,650,135,647,152],
    [656,107,681,116,687,134,680,149],
    [701,113,719,129,711,143],
    [765,123,754,134,737,140],
    [787,129,773,145,770,170],
    [815,130,798,153,797,187,815,208],
    [490,164,526,173,551,185,566,217,563,239,548,257,527,260,509,247],
    [494,190,526,188,554,206,554,234,547,240],
    [503,260,492,241,498,218,517,212,526,223,521,234,509,232],
    [470,244,474,258,499,260,518,277,511,302,486,312,466,299,451,300],
    [441,342,442,318,453,304,470,304,480,318,472,329,459,330],
    [469,273,457,278,443,287],
    [515,268,525,287,552,296,575,291],
    [513,293,515,310,537,327,566,321,588,314],
    [497,323,497,341,526,357,565,356],
    [473,364,501,377,536,382],
    [579,319,597,330,623,351,621,375,609,395],
    [607,300,632,315,649,342,645,369,625,389],
    [634,278,659,296,680,322,683,342],
    [664,267,687,272,700,299,696,321],
    [678,239,704,228,725,242,731,259,716,281,706,290],
    [695,221,708,214,735,215,752,229,756,256,749,285,734,298],
    [732,199,773,203,792,226,794,269,797,292,805,305,821,310],
    [736,331,716,346,691,355,649,380,617,409,594,442,569,457],
    [593,373,577,407,564,424,548,448,551,461],
    [616,345,621,366,609,388,592,401],
    [439,363,455,355,474,348,477,335],
    [450,388,464,389,482,384,496,389,507,406,502,420],
    [505,385,520,383,540,405],
    [459,446,447,455,438,478,439,516,451,568],
    [512,420,510,434,523,452,521,468,507,481,509,503],
    [536,424,539,453,533,470,528,492,541,512,562,520],
    [560,417,578,432,570,450,554,463,552,481,559,495],
    [472,474,479,456,506,453,525,464],
    [463,484,469,518,480,539,506,552,534,553,545,529],
    [479,541,500,572,489,584],
    [461,598,484,610,509,602,525,574,547,562,576,565,589,578],
    [462,603,476,624,508,634,522,625],
    [517,571,535,563,547,539,542,511],
    [535,584,551,571,577,575,604,587],
    [557,632,576,643,595,676,586,720,563,735,546,727],
    [525,642,503,651,494,671,508,690,543,699,555,692,562,676],
    [420,655,410,681,413,706,442,712,451,706],
    [436,674,455,696,483,688,489,715,473,724],
    [402,706,424,734,441,718,459,727,457,752,435,760,419,750],
    [469,758,488,750,505,763],
    [516,772,500,750,516,737,524,743,544,744,571,766],
    [551,747,570,739,582,721,594,703,621,696,648,704],
    [590,639,618,652,652,663,666,662],
    [592,650,604,678,630,693,648,689],
    [603,706,623,716,650,716,653,728,636,740,616,742],
    [643,658,666,656,683,670,709,695,730,707,727,724,707,724,693,714,677,716,685,742],
    [624,748,644,743,661,727,649,697,653,670,676,661],
    [664,712,669,695,685,686,700,691,708,704],
    [713,675,728,662,751,660,767,675,766,695,750,704,737,696,731,685],
    [718,728,733,704,744,722,764,728],
    [767,672,803,656,822,630,825,601,814,578],
    [781,642,797,616,782,584,769,565,754,552,731,549],
    [758,671,773,694,791,709,807,708,823,676,838,672,859,679,876,707],
    [825,709,836,693,846,694],
    [608,469,626,438,648,420,669,421,700,446,712,472,729,479],
    [617,516,626,480,636,458,662,442,684,453,698,481],
    [630,518,644,489,658,465,685,474],
    [637,528,653,555,689,580,703,574],
    [675,539,683,519,702,508,724,507,749,514,769,530,779,556],
    [718,531,736,541,746,562,734,587,713,600,683,602,641,588],
    [617,558,625,584,643,605,679,620,719,627,739,613],
    [621,581,637,611,657,629,702,638,736,632,760,609,757,575],
    [704,491,728,491,752,482,771,451,788,418,805,416,818,426,833,450],
    [671,405,673,425,700,418,725,427,731,445],
    [698,397,725,391,749,420],
    [729,386,750,378,765,395,770,411],
    [799,435,788,446,794,466,801,461,816,454,822,442],
    [740,490,772,481,796,451,821,468,825,492,812,507,792,504,783,491],
    [861,474,870,496,847,517,822,508],
    [784,514,813,536,827,535,850,520,865,522,886,538],
    [818,570,827,586,846,589,869,580],
    [833,590,848,606,865,612,894,601,918,606],
    [841,634,858,647,880,644,900,632,921,640],
    [872,666,890,662,912,649,929,633],
    [881,700,919,698,947,691,966,673,979,646,987,618],
    [950,584,966,588,981,613,978,630,993,647,1014,657,1042,655],
    [873,534,928,554,950,573,969,584,997,616,1018,655],
    [790,353,782,379,793,399,816,411,841,425],
    [759,312,771,337,787,350,807,349,825,344],
    [862,142,865,152,837,179,813,182,806,195,806,207],
    [898,141,866,166,864,185,882,204,896,195],
    [814,205,819,191,847,198,866,214,881,211,895,203],
    [806,286,818,254,838,239,865,236],
    [843,242,864,250,869,264],
    [894,190,923,174,955,165,995,169,1022,185,1039,209],
    [916,199,933,190,964,183,996,190,1021,211,1032,232],
    [952,208,973,209,998,227,1017,231],
    [940,267,954,254,966,246,978,253,994,264,1015,257],
    [902,282,917,264,938,266,956,281,954,292],
    [900,251,883,277,867,299,863,321,843,353,840,389],
    [1019,161,1045,185,1060,203,1065,238,1047,253],
    [1056,166,1079,188,1097,213,1093,238,1079,251],
    [1092,173,1113,197,1111,219,1115,238,1126,248],
    [1115,181,1129,207,1146,235,1174,252],
    [1144,178,1150,193,1146,211,1152,224],
    [1169,182,1181,203,1188,226,1201,241,1221,248,1235,235],
    [1200,184,1215,206,1217,227,1228,239,1252,241,1271,224],
    [1252,194,1274,199,1289,215,1274,244,1248,269,1224,253,1216,245],
    [1275,251,1287,266,1292,289],
    [1192,260,1209,267,1227,287,1235,310,1220,331,1209,359,1211,375],
    [1183,275,1180,302,1196,313,1204,338],
    [1158,302,1183,319,1194,336,1197,347],
    [1089,290,1103,302,1123,312,1141,304,1159,291,1176,279],
    [975,292,1017,264,1044,255,1071,255,1097,271],
    [957,295,964,310,982,318,1011,314,1020,303,1013,281],
    [895,316,923,304,952,301,969,314],
    [1026,315,1059,321,1098,351,1118,380],
    [1052,300,1078,312,1112,336,1131,361],
    [1109,313,1122,331,1136,357],
    [1227,323,1258,314,1265,330],
    [1271,360,1279,375,1276,392],
    [862,364,889,347,918,345,946,350,960,360,985,372],
    [868,394,884,376,901,373,915,363,923,374,951,371,964,393,972,417],
    [867,425,882,413,902,400,925,401,955,409],
    [892,417,904,431,937,434,964,447],
    [876,465,889,449,919,442,934,453],
    [870,501,873,484,892,478,912,483,929,496],
    [904,546,898,531,892,514,897,496,916,488],
    [949,497,979,480,984,453,1008,436,1037,442,1052,453],
    [1001,342,1023,353,1036,372,1056,379,1077,391,1094,413,1099,441],
    [987,397,1017,391,1039,396,1068,415,1082,432,1082,464,1073,492],
    [1006,405,1026,410,1054,426,1065,448],
    [991,421,1018,431,1028,449,1017,460],
    [963,548,973,517,993,503,1015,534,1036,574],
    [973,522,955,533,939,542,960,548,985,560,1002,598,1012,625],
    [1000,496,1027,527,1044,554,1046,570],
    [1032,485,1032,500,1053,521,1083,523,1101,515,1115,542],
    [1056,530,1075,550,1078,574],
    [1075,526,1094,548,1106,574],
    [1108,516,1129,534,1172,561,1214,571,1247,558],
    [1118,411,1131,435,1134,468,1153,509,1182,526,1216,534,1251,525],
    [1149,422,1154,455,1166,471,1184,469],
    [1176,419,1204,420,1208,447,1196,474,1167,486,1152,480],
    [1199,414,1225,408,1241,429,1227,459,1218,477,1198,490],
    [1246,410,1261,424,1263,442,1235,461],
    [1256,468,1274,484,1279,516],
    [1271,508,1274,551,1252,575,1226,583,1188,587,1150,582,1125,563],
    [1013,636,1027,624,1038,638,1041,657,1042,679,1062,666,1068,647,1052,624,1029,612,1020,593,1034,577,1060,570,1082,580,1089,593],
    [1025,626,1020,606,1033,584,1057,581,1083,595,1097,615,1089,631,1066,622,1051,608,1056,599,1070,605],
    [1057,674,1081,661,1089,643,1074,640,1068,647],
    [1070,665,1100,667,1114,655,1116,637,1103,625,1091,633],
    [1093,613,1090,601,1101,592,1126,594,1141,608,1154,628,1142,640,1126,628,1105,619,1094,621],
    [1098,632,1127,632,1139,653,1145,671],
    [1124,585,1154,605,1176,611,1202,606,1226,586,1250,584],
    [1142,649,1152,636,1166,635,1181,644,1196,662,1205,673],
    [1173,636,1174,613,1188,611,1199,633,1210,649,1222,655,1236,649,1231,641,1220,647],
    [1201,622,1216,610,1237,612,1254,625,1259,637,1245,663,1256,675],
    [1252,564,1263,585,1269,599,1289,600],
    [1258,663,1271,667,1283,654,1285,622]
  ];
  for(const p of waves)line(p,2.19);

  // Narrow curls return into the feet and between the larger strokes.
  for(const [x,y,r] of [[375,634,5.98],[875,643,6.07],[873,214,6.46],
    [969,445,6.53],[520,453,5.53],[1228,379,5.83]])boss(x,y,r);
  const hooks=[
    [366,205,353,216,359,235,369,239,377,228,374,219,364,215,357,209],
    [410,162,399,161,401,155,408,155,407,159],
    [318,292,330,288,332,299,328,308,320,298,315,302,316,310],
    [296,325,284,323,278,330,280,339,285,335,284,330],
    [330,563,316,565,309,557,315,548,323,550,319,554],
    [369,697,389,701,391,695,381,693,377,696],
    [393,653,408,654,412,646,406,639,400,643,403,648],
    [526,519,519,504,524,491,532,495,531,503,527,508],
    [489,510,484,529,488,540,497,540,503,531,498,523],
    [481,472,494,471,503,462,499,455,491,457,492,462],
    [550,431,558,419,555,407,548,408,547,414,551,415],
    [522,682,517,672,505,671,497,687,506,693,515,687,510,680],
    [616,575,618,585,612,585,613,579],
    [631,530,634,543,641,548,644,543,639,539],
    [714,619,730,620,746,607,748,596,742,592,737,597,739,601],
    [648,443,643,428,650,418,658,420,655,429,648,430],
    [688,474,698,469,704,478,703,486,697,486,698,481],
    [673,385,669,377,673,371,680,371,682,378,678,381],
    [748,252,753,270,747,284,741,285,738,278,744,276],
    [887,212,898,217,904,208,899,203,894,209],
    [964,212,974,218,989,218,991,224,985,229,979,226],
    [914,358,911,368,902,373,894,370,896,365,902,366],
    [949,366,961,368,975,377,977,388,971,395,963,393,960,385,965,381],
    [908,432,909,417,904,409,896,416,895,427,900,430,902,424],
    [988,354,1011,356,1013,363,1006,372,997,369,1000,363],
    [1009,393,1022,382,1036,385,1048,397,1042,399,1036,392],
    [848,616,838,604,829,606,826,616,830,621,834,618],
    [902,626,911,630,918,646,906,657,892,653,892,646,900,647],
    [965,633,987,638,984,647,992,652,1001,643,998,637],
    [1086,352,1097,370,1089,376,1079,369,1078,360,1083,361],
    [1159,418,1173,411,1170,403,1162,404,1164,409],
    [1252,446,1262,431,1258,419,1249,416,1244,422,1250,426],
    [1256,317,1272,317,1281,307,1279,297,1271,301,1275,307],
    [1146,274,1155,264,1144,257,1137,260,1136,265,1142,266]
  ];
  for(const h of hooks)wire(h,1.42);
  batch('coils');

  // Granulation is concentrated at the cheeks, joints and curled feet.
  // Leave worn gaps in the fields instead of paving every surface.
  const fields=[
    [591,174,19,15,.08],[606,185,16,8,-.9],[620,163,21,9,-.18],
    [599,202,8,15,-.17],[616,235,15,12,-.44],[653,242,27,10,-.42],
    [630,245,23,11,.64],[605,266,24,9,.97],[628,288,21,10,-.48],
    [680,253,27,14,-.92],[696,236,18,13,-.38],[690,218,18,7,-.67],
    [693,189,16,8,-.34],[694,175,15,6,-.44],[707,224,21,7,-.22],
    [332,216,32,8,1.4],[391,198,16,11,-.82],[397,171,29,10,-.33],
    [297,259,17,8,-.19],[315,243,13,8,-.17],[296,299,12,9,.17],
    [286,311,13,7,-.8],[327,345,21,13,.08],[312,367,22,8,.12],
    [331,323,28,8,-.9],[356,260,20,6,1.44],[370,155,20,6,-.68],
    [317,482,28,10,.42],[337,509,16,13,.89],[309,531,18,7,.41],
    [303,585,16,8,.92],[347,598,16,9,-.73],[370,616,18,8,.8],
    [394,642,13,8,.92],[357,670,18,10,1.1],[407,654,11,6,-.26],
    [557,384,20,8,-1.23],[526,389,22,11,-.44],[522,429,19,9,-.56],
    [501,461,24,9,-.48],[524,472,26,10,-1.21],[490,484,22,9,-1.12],
    [471,532,28,7,1.07],[517,514,17,6,1.04],[517,677,14,14,-.67],
    [550,651,13,8,-.69],[535,634,16,8,1.23],[577,584,33,12,-.1],
    [595,663,10,8,1.16],[544,715,25,9,.36],[585,713,14,8,-.66],
    [676,448,23,14,-.33],[699,452,22,11,.86],[681,460,17,10,.03],
    [714,477,16,6,.84],[735,431,22,11,.84],[779,422,17,11,-.8],
    [791,403,20,8,.77],[818,433,24,7,.66],[649,402,18,9,-.66],
    [653,531,27,7,1.28],[642,588,29,6,.98],[685,622,28,6,.39],
    [731,616,25,8,-.68],[757,585,18,9,1.37],[759,271,19,8,1.43],
    [725,231,20,7,.26],[769,226,18,6,.89],[720,341,20,8,-.68],
    [825,191,19,8,.28],[850,211,20,10,.56],[880,240,15,7,-.86],
    [867,267,24,11,.57],[876,294,18,11,-.53],[895,277,23,9,-.51],
    [913,241,23,7,-1.35],[979,217,24,9,.16],[1009,232,22,10,-.08],
    [912,381,19,9,-.96],[925,360,19,8,.21],[957,400,16,10,.91],
    [904,419,21,9,1.15],[937,439,21,10,.28],[981,457,28,8,-1.37],
    [908,492,24,10,-.35],[936,512,15,12,-.18],[940,480,17,9,.41],
    [862,529,21,8,-.39],[868,560,23,10,.41],[888,582,29,6,.46],
    [878,615,23,9,-.26],[895,632,18,7,-.84],[908,658,23,7,-.58],
    [930,673,18,7,-.57],[978,630,18,9,.97],[980,646,18,10,.75],
    [1034,333,26,12,.53],[1008,356,19,9,.22],[1060,369,22,8,.47],
    [1080,393,22,7,.84],[1107,352,23,8,-.22],[1166,375,33,10,.13],
    [1113,237,20,12,.68],[1141,242,22,10,-.08],[1164,220,18,10,.91],
    [1179,262,27,8,-1],[1137,305,22,10,-.52],[1163,287,21,7,-.5],
    [1125,416,24,7,.27],[1163,411,18,6,.5],[1209,389,26,8,-.67],
    [1241,354,25,9,-.86],[1260,379,16,7,.62],[1272,437,25,9,-1.37],
    [1218,419,18,8,.44],[1163,473,16,11,-.14],[1197,472,17,8,-.19],
    [1221,495,22,7,.17],[1240,560,23,8,-.48]
  ];
  for(const [x,y,w,h,a] of fields)cluster(x,y,w,h,a,2.01,true);

    function setting([x,y,u,v,r],idx){
    const stone=idx<inlay.length;
    const d=hypot(u-x,v-y),cs=(u-x)/d,sn=(v-y)/d,z=zAt(x,y);
    const tilt=normalAt(x,y),w=stone?13.6:11.3;
    const plane=(a,b)=>z-(tilt[0]*a+tilt[1]*b)*min(1.6,1/tilt[2]);
    const profile=pear.map(([a,b])=>{
      const i=a*(a<0?r:d),j=b*r;
      const mx=i*cs-j*sn,my=i*sn+j*cs;
      const base=zAt(x+mx,y+my);
      const h=clamp(plane(mx,my)+w+sin(idx*1.7+i*.1),base+6,base+w+9);
      shadow(x+mx,y+my,6.5,.71);
      return [mx,my,base,h];
    });
    function section(m,k,thick,light){
      return profile.map(([a,b,f,h])=>point(x+a*m,y+b*m,mix(f,h,k)+thick,3,light));
    }
    const outer=section(1.035,0,-1,.54),lip=section(1,.89,0,.99);
    const curl=section(.94,1,0,1.06),inside=section(.835,.94,0,.87);
    const base=profile.map(([a,b])=>point(x+a*.84,y+b*.84,
      zAt(x+a*.84,y+b*.84)-.76,3,.41));
    join(outer,lip);join(lip,curl);join(curl,inside);join(cut(inside,3,.78),base);join(cut(base,3,.46),cut(outer,3,.46));
    if(stone){
      const seat=profile.map(([a,b,f,h])=>point(x+a*.93,y+b*.93,h-2,8,.74));
      const peak=z+w+7;
      let prev=seat;
      for(const m of [.83,.58,.29]){
        const row=profile.map(([a,b,f,h])=>{
          const bias=.07*(1-m);
          return point(x+a*m+(u-x)*bias,y+b*m+(v-y)*bias,
            mix(peak,h-2,1-sqrt(1-m*m))+.44*(rand()-.5),8,.94);
        });
        join(prev,row);prev=row;
      }
      seal(prev,x+(u-x)*.07,y+(v-y)*.07,peak,8);
      const bottom=profile.map(([a,b])=>point(x+.915*a,y+.915*b,
        zAt(x+.915*a,y+.915*b)+1.6,8,.52));
      join(bottom,cut(seat,8,.68));seal(cut(bottom,8).reverse(),x,y,z+2,8);
    }else{
      // The empty mounts retain gold at their base. A darkened contact
      // beneath each is visible where a stone would have rested.
      shadow(x+(u-x)*.22,y+(v-y)*.22,r*1.82,.67);
      shadow(x,y,r*1.27,.66);
    }
  }
  [...inlay,...seats].forEach(setting);
  batch('settings');

  // Three diameters, two shared sphere meshes. Instances share the bevel
  // shader with the raised lines but keep true silhouettes at the skyline.
  // Most of the granules are under half a millimetre. Give them a much
  // shorter shading path than the tarnished sheet and the polished inlays.
  const granules=new T.ShaderMaterial({
    vertexShader:material.vertexShader,
    fragmentShader:`
      varying vec3 surface;
      varying vec3 direction;
      varying vec2 kind;
      void main() {
        vec3 n=normalize(direction);
        vec3 v=normalize(cameraPosition-surface),r=reflect(-v,n);
        vec3 e=mat3(viewMatrix)*r;
        float sky=.5+.5*r.y;
        float nv=max(0.,dot(n,v));
        float sun=max(0.,dot(n,normalize(vec3(5.,8.,4.))));
        float high=1.41*pow(max(0.,dot(e,normalize(vec3(-.58,.63,.74)))),13.);
        high+=.94*pow(max(0.,dot(e,normalize(vec3(.39,.85,.51)))),22.);
        high+=.49*pow(max(0.,dot(e,normalize(vec3(.68,-.51,.55)))),15.);
        float dark=.906-.417*(1.-smoothstep(0.,.31,abs(e.y+.293)));
        float room=.152+.318*sky+.187*sun+.125*nv;
        vec3 gold=vec3(1.,.417,.113)*(room*dark);
        vec3 spec=vec3(1.,.821,.531)*high;
        gl_FragColor=vec4((gold+spec)*kind.y,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  for(const [size,beads] of pellets.entries()){
    if(!beads.length)continue;
    const g=new T.BufferGeometry();
    const phi=(1+sqrt(5))/2;
    const verts=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],
      [0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],
      [phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]].map(norm);
    let faces=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
      [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
      [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
      [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    if(size){
      const midpoints=new Map();
      const mid=(a,b)=>{
        const k=min(a,b)*20+max(a,b);
        if(!midpoints.has(k))midpoints.set(k,verts.push(norm(plus(verts[a],verts[b])))-1);
        return midpoints.get(k);
      };
      faces=faces.flatMap(([a,b,c])=>{
        const i=mid(a,b),j=mid(b,c),k=mid(c,a);
        return [[a,i,k],[b,j,i],[c,k,j],[i,j,k]];
      });
    }
    g.setIndex(faces.flat());
    g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));
    g.setAttribute('normal',g.attributes.position);
    g.setAttribute('metal',new T.Float32BufferAttribute(verts.flatMap(p=>[5,.89+.14*p[2]]),2));
    const grains=new T.InstancedMesh(g,granules,beads.length);
    const matrix=new T.Matrix4();
    for(const [i,[x,y,z,r]] of beads.entries()){
      const a=r*unit;
      matrix.makeRotationZ(rand()*TAU);
      matrix.scale(new T.Vector3(a,r*vertical,a*.98));
      matrix.setPosition(...world(x,y,z));
      grains.setMatrixAt(i,matrix);
    }
    grains.name=size?'raised-beads':'fine-beads';
    disposeWith(g,grains);
    root.add(grains);
  }

  function view(ko,en,ktext,etext,x,y,z,dx,dy,dz,fov=23.9) {
    views.push({label:[ko,en],note:[ktext,etext],position:world(x+dx,y+dy,z+dz),target:world(x,y,z),mode:'orbit',fov});
  }
  view('일곱 마리 용','Seven dragons',
    '길이 9.4cm, 너비 6.4cm인 띠고리 한가운데서 큰 용이 몸을 굽히고, 작은 용 여섯 마리가 그 둘레를 감쌉니다. 금판의 솟은 높이와 세부 배치는 사진을 보고 추정했습니다.',
    'One large dragon curves among six smaller ones on this buckle measuring 9.4 by 6.4 cm. The relief height and fine details are estimates based on photographs.',
    769,426,17,0,0,2234);
  view('큰 용의 얼굴','The great dragon’s face',
    '콧구멍마다 금실을 동그랗게 말았습니다. 두 뿔과 이빨, 혀는 얇게 편 금실로 만들었고, 작은 용들에서는 이 세 가지를 생략했습니다.',
    'Coiled gold wire forms each nostril. Flattened wire shapes the horns, teeth and tongue, all three absent from the smaller dragons.',
    634,233,87,-260,292,920,14.1);
  view('작은 용의 눈','A small dragon’s eyes',
    '일곱 용 모두 금실로 두른 눈 안쪽에서 붉은 흔적이 확인됐습니다. 수은과 황이 검출돼 진사나 주와 같은 붉은 안료로 추정합니다.',
    'Traces of red pigment survive inside the wire outlines of the eyes of all seven dragons. Mercury and sulfur suggest cinnabar or vermilion.',
    847,568,47,-190,283,1023,11.2);
  view('남은 터키석','Surviving turquoise',
    '용이 꼬리를 둥글게 감은 자리에 청록색 돌이 남았습니다. 처음 박았던 터키석 41개 중 7개가 남아 있습니다. 빈 테의 일부 위치는 추정했습니다.',
    'A blue-green stone nestles inside the curl of the tail. Seven of the original 41 turquoise inlays survive. Some empty settings are in estimated positions.',
    689,548,69,141,341,917,12.9);
  view('세 가지 크기의 금알갱이','Three sizes of gold granules',
    '등을 따라 놓인 굵은 알에서 귀를 채운 작은 알까지 시선을 옮겨 보세요. 지름은 큰 것이 1.4~1.6mm, 중간 것이 0.9~1.2mm, 작은 것이 0.3~0.5mm입니다.',
    'Follow the granules from the raised back to the ears. The three sizes measure 1.4 to 1.6 mm, 0.9 to 1.2 mm and 0.3 to 0.5 mm across.',
    1054,377,65,203,-294,1077,13.1);
  view('물결무늬 누금','Granulated waves',
    '작은 금알갱이가 나란히 이어져 물결을 이룹니다. 알갱이를 붙인 곳에서 구리 함량이 높게 나와 구리를 확산시켜 접합했을 가능성이 있습니다.',
    'Rows of tiny granules trace waves across the gold. Higher copper levels at the joints suggest the goldsmith used copper diffusion to bond the beads.',
    1114,596,15,128,418,1092,10.9);
  view('세 겹의 테두리','Three tiers of wire',
    '가장자리에 금실 두 줄을 꼬아 두른 띠가 한 곳에서 끊겼습니다. 안쪽에는 금실 다섯 가닥을 구부린 삼각무늬와 두 가닥으로 이은 안테가 있습니다.',
    'The outer cord of two twisted wires has one break. Five lengths of bent wire form the triangles, and two more make the plain inner border.',
    495,787,8,-72,484,1121,9.25);
  view('활 모양 구멍과 걸쇠','Arched slot and tongue',
    '띠고리의 둥근 쪽을 뚫어 길쭉한 구멍을 냈습니다. 여기를 가로지르는 금제 걸쇠를 교침이라고 합니다. 실물에서는 이 부분이 움직입니다.',
    'A long slot pierces the rounded end of the buckle. The gold tongue spanning the opening, called a gyochim, can pivot on the original.',
    340,421,32,-324,209,1116,15.2);
  view('옆면에 덧댄 금판','A patch on the side',
    '옆면의 작은 구멍들을 따라가면 꼰 금실 아래에서 금판을 덧댄 자리를 볼 수 있습니다. 제작 중 흠을 덮었을 수 있으나 시기는 확실하지 않습니다.',
    'Follow the holes along the side to the gold patch beneath the twisted wire. It may cover a flaw from the making of the buckle, but the date of the repair is uncertain.',
    366,793,-21,-72,1369,237,8.42);
  view('오목한 금판 뒷면','Relief from behind',
    '두께 0.3~0.7mm인 금판을 두드려 용을 돋워 냈습니다. 앞쪽에서 솟은 곳이 뒤에서는 오목합니다. 검은 숫자 4740은 박물관 소장품 번호와 일치합니다.',
    'The dragons were hammered out of gold sheet 0.3 to 0.7 mm thick. Each raised shape is hollow on the back. The black digits 4740 match the museum inventory number.',
    769,426,17,0,0,-2240);
  view('걸쇠를 잡는 금실','The tongue’s wire fastening',
    '구멍 안쪽에서 굽은 금실이 걸쇠를 잡아 줍니다. 분석한 금의 순도는 걸쇠가 약 22.8K, 고정하는 금실이 약 23.6K입니다. 안쪽 결합 형태는 추정했습니다.',
    'Bent gold wire holds the tongue at the slot. The tongue tested at about 22.8 karats and the wire at 23.6 karats. The hidden joint is conjectural.',
    414,425,-4,214,169,-1136,11.1);
  return {root, views, caption:[
    '국보 평양 석암리 금제 띠고리는 1916년 평양 석암리 9호분에서 나왔습니다. 실물은 서울 국립중앙박물관이 소장하고 있습니다.',
    'This gold belt buckle, a National Treasure, was unearthed in 1916 at Seogam-ri Tomb No. 9 in Pyongyang. The original is in the National Museum of Korea, Seoul.'
  ]};
}
