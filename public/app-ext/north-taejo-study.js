// Seated bronze in the 2006 exhibition. Coordinates are centimetres.
// The removable display textiles and comparative fittings are separate.
export function build(T) {
  const {PI, sin, cos, sqrt, min, max, abs, floor, round, ceil, hypot}=Math;
  const tau=2*PI;
  const root=new T.Group();
  const clamp=x=>x<0?0:x>1?1:x;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const step=t=>t*t*(3-2*t);
  const fade=(a,b,x)=>step(clamp((x-a)/(b-a)));
  const tint=(c,s)=>[c[0]*s,c[1]*s,c[2]*s];
  const blend=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
  const channel=x=>min(255,max(0,round(x)));
  const srgb=Array.from({length:256},(_,k)=>k<11?k/3294.6:((k/255+.055)/1.055)**2.4);
  function pebble(x,y,c,d,r,s){
    const u=(x-c)/r,v=(y-d)/s;
    const q=1-u*u-v*v;
    return q<=0?0:q*q;
  }
  function table(x,knots) {
    for(let i=2;i<knots.length;i+=2)if(x<=knots[i]){
      return lerp(knots[i-1],knots[i+1],clamp((x-knots[i-2])/(knots[i]-knots[i-2])));
    }
    return knots[knots.length-1];
  }
  function hash(i,j,s){
    let n=Math.imul(i,1597334677)^Math.imul(j,3812015801)^Math.imul(s,1103515245);
    n=Math.imul(n^(n>>>15),2246822519);
    n=Math.imul(n^(n>>>13),3266489917);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function noise(x,y,key){
    const i=floor(x),j=floor(y),u=step(x-i),v=step(y-j);
    return lerp(lerp(hash(i,j,key),hash(i+1,j,key),u),
      lerp(hash(i,j+1,key),hash(i+1,j+1,key),u),v);
  }
  function texture(data,w,h,color=false,repeat=false) {
    const t=new T.DataTexture(data,w,h,T.RGBAFormat);
    t.minFilter=T.LinearMipmapLinearFilter;
    t.magFilter=T.LinearFilter;
    t.generateMipmaps=true;
    t.wrapS=T.RepeatWrapping;
    if(repeat)t.wrapT=T.RepeatWrapping;
    if(color)t.colorSpace=T.SRGBColorSpace;
    t.needsUpdate=true;
    return t;
  }
  // Pre-allocate indexed surfaces so the viewer can build the study on
  // demand without allocating a second copy of the vertex streams.
  function surface(size=1024) {
    let xyz=new Float32Array(3*size),rgb=new Uint16Array(3*size);
    let uv=new Float32Array(2*size),indices=new Uint16Array(6*size);
    let count=0,at=0;
    function grow(a,Type=a.constructor){
      const larger=new Type(a.length*2);
      larger.set(a);return larger;
    }
    function vertex(x,y,z,c,u=0,v=0){
      if(3*count===xyz.length){
        xyz=grow(xyz);rgb=grow(rgb);uv=grow(uv);
      }
      const n=count++,k=3*n;
      xyz[k]=x;xyz[k+1]=y;xyz[k+2]=z;
      for(let i=0;i<3;i++)rgb[k+i]=round(65535*srgb[channel(c[i])]);
      uv[2*n]=u;uv[2*n+1]=v;
      return n;
    }
    function tri(a,b,c){
      if(at===indices.length)indices=grow(indices);
      if(count>=65535&&indices.BYTES_PER_ELEMENT===2)indices=grow(indices,Uint32Array);
      indices[at++]=a;indices[at++]=b;indices[at++]=c;
    }
    function quad(a,b,c,d,other=false){
      if(other){tri(a,b,d);tri(d,b,c);}
      else {tri(a,b,c);tri(a,c,d);}
    }
    function mesh(material,name) {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(xyz.subarray(0,3*count),3));
      geo.setAttribute('color',new T.BufferAttribute(rgb.subarray(0,3*count),3,true));
      geo.setAttribute('uv',new T.BufferAttribute(uv.subarray(0,2*count),2));
      geo.setIndex(new T.BufferAttribute(indices.subarray(0,at),1));
      geo.computeVertexNormals();
      const o=new T.Mesh(geo,material);
      o.name=name;
      return o;
    }
    return {vertex,quad,tri,mesh};
  }

  // Rotate a closed contour between successive sections. Ring positions,
  // cross sections and surface colours are independent controls.
  const gauss=(v,w)=>Math.exp(-.5*(v/w)**2);
  const puff=(x,y,w,h)=>Math.exp(-.5*((x/w)**2+(y/h)**2));
  const mix=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
  function sample(rows,u){
    const i=min(rows.length-2,max(0,floor(u))),t=clamp(u-i);
    const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)];
    return b.map((v,j)=>lerp(v,c[j],step(t))+.5*t*(1-t)*((1-t)*(c[j]-a[j])-t*(d[j]-v)));
  }
  function cross(a,b){
    return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  }
  function unit(a){
    const n=hypot(...a)||1;
    return [a[0]/n,a[1]/n,a[2]/n];
  }
  function ring(dest,below,row){
    if(!below)return;
    for(let i=0;i<row.length;i++){
      const k=(i+1)%row.length;
      dest.quad(below[i],below[k],row[k],row[i],(i&1)!==0);
    }
  }
  function cap(dest,row,center,up){
    for(let i=0;i<row.length;i++){
      const k=(i+1)%row.length;
      if(up)dest.tri(center,row[i],row[k]);
      else dest.tri(center,row[k],row[i]);
    }
  }
  // Closed tube with a variable section. On the arms the major axis
  // lies across the palms. Curvature is continuous at the wrists.
  function tube(dest,path,paint,n=12,m=3,dir=[0,0,1],sculpt=null){
    const end=(path.length-1)*m;
    const rows=[];
    for(let j=0;j<=end;j++)rows.push(sample(path,j/m));
    let prev,first,side;
    for(let j=0;j<=end;j++){
      const [x,y,z,r,d=r]=rows[j],lo=rows[max(0,j-1)],hi=rows[min(end,j+1)];
      const t=unit([hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]]);
      let a=cross(t,typeof dir==='function'?dir(j/end):dir);
      if(hypot(...a)<.12)a=side?cross(t,cross(side,t)):cross(t,[1,0,0]);
      if(hypot(...a)<.001)a=cross(t,[0,1,0]);
      a=unit(a);
      if(side&&a[0]*side[0]+a[1]*side[1]+a[2]*side[2]<0)a=a.map(x=>-x);
      side=a;
      const b=cross(a,t),row=[];
      for(let i=0;i<n;i++){
        const theta=i*tau/n,p=sin(theta)*r,q=cos(theta)*d;
        let u=x+p*a[0]+q*b[0],v=y+p*a[1]+q*b[1],w=z+p*a[2]+q*b[2];
        if(sculpt)[u,v,w]=sculpt(u,v,w,j/end,theta,p,q);
        const c=paint(u,v,w,j/end,theta);
        row.push(dest.vertex(u,v,w,c,.147*u+.083*w,.135*v-.076*w));
      }
      if(!j)first=row;
      ring(dest,prev,row);prev=row;
    }
    for(const k of [0,end]){
      let [x,y,z,r]=rows[k];
      // Round off the small cast fingertips and finials.
      if(k&&r<.43){
        const v=rows[k-1],a=unit([x-v[0],y-v[1],z-v[2]]);
        x+=a[0]*r*.487;y+=a[1]*r*.487;z+=a[2]*r*.487;
      }
      const c=paint(x,y,z,k/end,0);
      cap(dest,k?prev:first,dest.vertex(x,y,z,c,.147*x+.083*z,.135*y-.076*z),!!k);
    }
  }
  // The relief on the face, the cast rim and the pleated textiles all
  // use closed, indexed sections. The viewer can look below the exhibit.
  function stack(dest,n,rows,fn,hollow=false,lowerOffset=0){
    let last,first;
    for(let j=0;j<rows.length;j++){
      const row=[];
      let x=0,y=0,z=0,s=0,t=0,c;
      for(let i=0;i<n;i++){
        const p=fn(rows[j],i/n,j,i);
        row.push(dest.vertex(...p));x+=p[0];y+=p[1];z+=p[2];c=p[3];s+=p[4];t+=p[5];
      }
      ring(dest,last,row);
      if(!j)first=row;
      if(!hollow&&(!j||j===rows.length-1)){
        const u=x/n,v=y/n,w=z/n+(j?0:lowerOffset);
        cap(dest,row,dest.vertex(u,v,w,c,s/n,t/n),!!j);
      }
      last=row;
    }
    if(hollow)ring(dest,last,first);
  }
  function sections(profile,steps=3){
    const rows=[profile[0]];
    for(let j=1;j<profile.length;j++){
      const n=typeof steps==='function'?steps(profile[j-1],profile[j]):steps;
      for(let k=1;k<=n;k++)rows.push(sample(profile,j-1+k/n));
    }
    return rows;
  }
  function fabric(dest,m,n,point){
    let previous,underside;
    for(let j=0;j<=n;j++){
      const row=[],under=[];
      for(let i=0;i<=m;i++){
        const [p,q,c,u,v]=point(i/m,j/n,i,j);
        row.push(dest.vertex(...p,c,u,v));under.push(dest.vertex(...q,tint(c,.81),u,v));
        if(i){
          if(j){
            dest.quad(previous[i-1],previous[i],row[i],row[i-1]);
            dest.quad(underside[i],underside[i-1],under[i-1],under[i]);
          }
          if(!j)dest.quad(row[i],row[i-1],under[i-1],under[i]);
          if(j===n)dest.quad(row[i-1],row[i],under[i],under[i-1]);
        }
      }
      if(j){
        dest.quad(previous[0],row[0],under[0],underside[0]);
        dest.quad(row[m],previous[m],underside[m],under[m]);
      }
      previous=row;underside=under;
    }
  }


  // Three scales of mottled copper oxide and occasional islands of
  // lighter metal. Geometry and colour vary together across the casting.
  function alloy(x,y,z,shade=1,rub=0){
    const ox=.084*x+.067*z,oy=.086*y-.028*z;
    const px=.119*z-.072*x,py=.097*y-.068*z+.023*x;
    const a=.7*noise(ox,oy,37)+.3*noise(px,py,21);
    const b=.42*noise(ox*3.91,oy*3.7,35)+.58*noise(px*3.24,py*3.46,173);
    const d=.62*noise(ox*17.1,oy*20.1,45)+.38*noise(px*16.32,py*20.41,111);
    const stain=fade(.528,.763,.59*a+.32*b+.09*d);
    const spot=fade(.65,.824,.37*b+.63*d);
    let c=blend([79,94,89],[153,166,156],.238+.677*b);
    c=blend(c,[62,141,123],stain*.746);
    c=blend(c,[64,67,53],spot*.82);
    c=blend(c,[175,166,118],rub*(.5+.42*a));
    return tint(c,shade*(.927+.184*d+.087*a));
  }
  function gild(x,y,z,shade=1){
    const d=noise(x*1.31+z*.71,y*1.48+z*.85,215);
    const wear=fade(.52,.92,d*.62+.38*noise(x*.611,y*.829,7));
    return blend(alloy(x,y,z,shade,.038),[198*shade,165*shade,92*shade],.062+.579*wear);
  }
  const bronze=(x,y,z)=>alloy(x,y,z);
  const warm=(x,y,z)=>gild(x,y,z,1.14);
  function finish(){
    const n=272,m=new Uint8Array(n*n*4),c=new Uint8Array(m.length);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=(i+j*n)*4,a=hash(i,j,131);
      const b=noise(.295*i,.318*j,15),d=noise(.083*i,.079*j,9);
      const s=noise(.047*i,.058*j,193);
      const pit=fade(.621,.823,b*.368+d*.271+a*.17+s*.191);
      const verdigris=fade(.602,.884,.5*noise(i*.107,j*.108,2)+.46*b);
      const l=233+49*(a-.48)+31*(b-.5)+28*(d-.5)+31*(s-.5)-93*pit;
      c[k]=channel(l-65*verdigris);
      c[k+1]=channel(l+15*verdigris);
      c[k+2]=channel(l-7*verdigris-2);c[k+3]=255;
      m[k]=channel(93+44*a+51*b+27*d+35*s-128*pit);
      m[k+1]=channel(158+69*d+14*(1-a)+42*pit);
      m[k+2]=channel(76+79*a+61*(1-b)-32*pit);
      m[k+3]=255;
    }
    const rough=texture(m,n,n,false,true);
    return new T.MeshStandardMaterial({
      map:texture(c,n,n,true,true),bumpMap:rough,bumpScale:.00319,
      metalness:.48,metalnessMap:rough,roughness:.648,roughnessMap:rough,vertexColors:true
    });
  }
  function weave(){
    const n=128,m=new Uint8Array(n*n*4);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=(i+j*n)*4,f=.74*hash(i,j,17)+.26*noise(i*.18,j*.15,42);
      m[k]=channel(99+27*sin(i*PI/2)+23*sin(j*PI/2)+102*f);
      m[k+1]=channel(214+33*f);m[k+2]=0;m[k+3]=255;
    }
    const relief=texture(m,n,n,false,true);
    return new T.MeshStandardMaterial({vertexColors:true,bumpMap:relief,bumpScale:.00134,
      roughness:.85,roughnessMap:relief});
  }
  const metal=finish(),silk=weave();


  // The seated figure is modelled as a patinated metal sculpture. The
  // narrow eyelids and the slight descent at the mouth are cast relief.
  function figure(dest){
    const profile=[
      [46.58,9.1,8.7,-4.26],[47.48,11.23,10.36,-4.13],
      [50.21,12.67,12.14,-4.12],[55.41,13.19,12.48,-4.11],
      [61.38,13.04,12.36,-4.21],[67.91,12.37,12.12,-4.18],
      [73.58,11.11,10.76,-4.43],[78.85,10.36,9.68,-4.43],
      [82.89,10.56,9.21,-4.36],[87.35,11.87,9.55,-4.26],
      [91.78,13.87,10.08,-4.06],[96.47,15.54,10.52,-4.14],
      [99.93,16.06,10.47,-4.11],[101.97,15.17,9.91,-4.17],
      [103.67,13.13,8.36,-4.34],[104.79,9.69,6.76,-4.53],
      [105.34,6.69,5.78,-4.4],[106.28,5.76,5.26,-4.4],
      [107.94,5.072,5.25,-4.38],[109.02,5.09,5.76,-3.906],
      [109.56,5.248,6.539,-3.022],[110.18,5.476,7.724,-2.43],
      [111.12,5.927,8.16,-2.41],[112.23,6.47,8.437,-2.395],
      [114.53,7.036,8.817,-2.48],[117.45,7.402,9.064,-2.46],
      [120.11,7.562,9.152,-2.55],[121.54,7.608,9.221,-2.554],
      [123.27,7.65,9.28,-2.59],[125.53,7.69,9.28,-2.53],[126.91,7.24,8.71,-2.52]
    ];
    const bands=sections(profile,([lo],[hi])=>{
      const dy=hi<104?1.41:hi<105?.24:hi<109?.123:hi<112?.127:hi<117?.092:hi<121.7?.086:.244;
      return max(3,ceil((hi-lo)/dy));
    });
    stack(dest,148,bands,([y,r,d,h],u)=>{
      const ang=tau*(u-.5),theta=ang-.655*sin(ang);
      const front=cos(theta);
      let x=r*sin(theta),z=h+d*front;
      let light=1,wear=.02;
      const a=abs(x),side=x>0?1:-1;
      if(y>108.98&&front>0){
        const f=fade(.04,.78,front)*fade(109,110.215,y);
        // The jaw, temples and cheeks blend into the neck below.
        let depth=.479*puff(a-3.61,y-116.72,1.936,1.681)
          -.274*puff(a-5.32,y-120.08,1.21,1.08)
          +.548*puff(a,y-111.27,2.21,1.03);
        // A shallow almond is bounded by two different cuts. There are
        // no painted eyes or eyeballs below these vestigial lids.
        const ex=(a-3.152)/2.249;
        const arch=clamp(1-ex*ex);
        const inner=fade(1.1,.942,abs(ex));
        const eyelid=119.276+.041*side+.105*ex;
        const top=eyelid+.397*arch;
        const low=eyelid-.207*arch;
        const slit=gauss(y-top,.071)*inner;
        const lower=gauss(y-low,.079)*inner;
        depth-=.54*puff(a-3.2,y-119.71,1.959,.698);
        depth+=.316*arch*gauss(y-eyelid-.052,.29);
        depth+=.168*inner*gauss(y-low+.115,.19);
        depth-=.161*slit+.081*lower;
        light-=f*(.658*slit+.371*lower+.154*inner*gauss(y-top-.13,.53));
        const browY=119.341+2.348*(1-Math.exp(-a*.816))-.065*(a-2.915)**2;
        const brow=gauss(y-browY,.533)*fade(5.87,3.84,a);
        depth+=.423*brow+.166*puff(a-2.27,y-121.39,1.61,.794);
        light-=f*.227*gauss(y-browY+.341,.283)*fade(5.665,2.87,a);
        // Narrow bridge with a broader, abruptly flattened tip.
        const bridge=table(y,[110,0,114.74,.08,115.07,.525,115.264,1.823,
          115.51,2.025,115.94,1.946,117.38,1.62,119.17,1.102,120.67,.37,122.3,0]);
        const w=table(y,[110,1.491,115.23,1.533,116.57,1.046,119.24,.802,122.3,1.173]);
        const k=(x+.086*gauss(y-115.26,.744))/w;
        depth+=bridge*Math.exp(-k*k*(.34+k*k*.714));
        const ala=puff(a-1.448,y-115.722,.37,.452);
        const nostril=puff(a-1.071,y-115.093-.167*a,.396,.145);
        depth+=.944*ala-.379*nostril;
        const alar=gauss(a-1.846+.326*(y-115.481),.137)*gauss(y-115.794,.724);
        depth-=.191*alar;
        light-=f*(.668*nostril+.249*puff(a,y-115.007,1.43,.203)+.322*alar);
        // Flat upper lip, dipped centre and the short cut below it.
        depth+=.481*puff(a,y-113.751,2.169,1.183);
        const mouth=113.291-.189*(a/1.953)**2-.011*x+.154*gauss(a-.784,.471);
        const lip=fade(2.308,1.56,a),gap=gauss(y-mouth,.079)*lip;
        const cut=gauss(x+.056+.061*(y-112.79),.119)*gauss(y-112.753,.572);
        depth+=lip*(.267*gauss(y-mouth-.226,.216)+.361*gauss(y-mouth+.3,.238));
        depth-=.154*gap+.173*cut+.143*gauss(y-112.478,.174)*lip;
        depth+=.149*gauss(a-.419,.179)*gauss(y-114.186,.412);
        depth-=.134*gauss(x,.171)*gauss(y-114.29,.516);
        const crease=gauss(a-2.042+.136*(y-113.579),.119)*gauss(y-114.443,1.092);
        const chin=gauss(y-109.69-.089*x*x,.117)*fade(4.448,2.793,a);
        depth-=.196*crease+.134*chin;
        light-=f*.223*chin;
        light-=f*(.72*gap+.428*cut+.18*lip*gauss(y-112.64,.168)+.296*crease);
        z+=depth*f;
        wear+=f*(.24*gauss(y-115.74,.385)*gauss(x,.93)+.081*brow+.089*lip*gauss(y-113.38,.351));
        light-=.171*fade(123.11,124.89,y);
      }else if(y>104.67&&y<109.13){
        const line=gauss(y-105.937+.269*front,.109)
          +gauss(y-107.369+.277*front,.101)
          +gauss(y-108.807+.229*front,.106);
        x-=.092*line*sin(theta);z-=.092*line*front;
        light-=.224*line+.173*fade(107.7,109.04,y)*max(0,front);
      }else if(y<=104.67){
        const curve=fade(.16,.9,front);
        z+=curve*(.33*puff(x,y-68.73,5.48,4.56)-.52*puff(x,y-103.64,2.23,1.03));
        light-=.374*puff(a,y-79.57,8.48,3.79)*curve;
        light-=.234*puff(a-13.8,y-93.41,2.7,6.29)*max(0,sin(theta)*side);
        light-=.188*fade(70,65,y);
        wear+=.081*puff(a-8.04,y-101.57,4.95,3.97);
      }
      if(y>110&&y<124.3){
        const hollow=.89*puff(abs(theta)-1.529,y-116.737,.196,3.291);
        x-=side*hollow;
      }
      // The edge below the temple steps down to the upper ear.
      if(y>118.8){
        const w=abs(theta),end=121.278-.95*fade(.77,1.53,w);
        const a=w-.926+.0587*(y-121.165),p=y-end;
        const turn=fade(-.036,.023,a)*fade(-.118,.136,p)*fade(2.61,1.957,w);
        const lip=.238*turn;
        x+=lip*sin(theta);z+=lip*front;
        light-=.172*turn+.324*(gauss(a,.032)*fade(-.282,.02,p)+gauss(p,.122)*fade(-.067,.11,a)*fade(2.48,1.89,w));
      }
      return [x,y,z,alloy(x,y,z,max(.19,light),wear),x*.147+z*.083,y*.135-z*.076];
    });
    // Narrow comb lines at the temples, visible just below the rim.
    for(const side of [-1,1]){
      ear(dest,side);
      for(let j=0;j<40;j++){
        const start=1.004+j*.032+.003*sin(1.769*j),lo=121.297-.95*fade(.77,1.53,start);
        const path=[];
        for(let k=0;k<5;k++){
          const p=k/4,y=lerp(lo,124.385,p);
          const a=start-(.148+.014*sin(.423*j))*p-.019*sin(PI*p);
          const r=7.607+.028*(y-121.54),d=9.221+.044*(y-121.54);
          const out=.176+(.056-.021*fade(26,39,j))*sin(PI*p);
          const x=(r+out)*sin(a)-.89*puff(a-1.529,y-116.737,.196,3.291);
          path.push([side*x,y,-2.563+(d+out)*cos(a),.039+.009*sin(PI*p)]);
        }
        tube(dest,path,(x,y,z)=>alloy(x,y,z,.667+.134*fade(23,39,j)),6,1,[side,0,.21]);
      }
    }
  }

  function ear(dest,side){
    const rows=[
      [.21,-.32,.65],[.71,-.195,.78],[.96,.079,.88],[1,.534,.92],
      [.979,.911,.96],[.944,1.17,1.052],[.877,1.25,1.103],[.841,1.198,1.02],
      [.77,.721,.82],[.704,.346,.795],[.578,.251,.67],[.375,.239,.629],[.154,.119,.68]
    ];
    function pinna(p,q,h){
      const x=side*(6.642+.49*p+.871*h+.114*q);
      const notch=.773*gauss(p+.912,.472)*gauss(q+2.576,.817);
      return [x,116.879+q+notch,z0-.879*p+.47*h];
    }
    const z0=-2.173;
    stack(dest,54,rows,([r,h,shade],u)=>{
      const t=tau*u;
      const s=-side*sin(t),q=r*4.057*cos(t);
      const p=s*r*(1.39+.062*q)*(1+.519*cos(t)**2);
      const [x,y,z]=pinna(p,q,h);
      const worn=.182*pebble(p,q,-.04,-2.84,1.26,1.99);
      const c=blend(alloy(x,y,z,shade-.265*pebble(p,q,-.286,.381,.687,1.31),.09),[166,121,94],worn);
      return [x,y,z,c,.186*x+.172*z,.14*y-.08*z];
    });
    const line=[[.745,2.775,.239,.135],[.272,2.163,.412,.246],
      [-.197,1.563,.509,.334],[-.388,.731,.432,.295],[-.391,-.816,.297,.224],[-.231,-2.382,.226,.094]];
    tube(dest,line.map(([p,q,h,r])=>[...pinna(p,q,h),r]),bronze,10,3,[side,0,.28]);
  }


  function limbs(dest){
    for(const s of [-1,1]){
      const near=s<0?1:0;
      const arm=[
        [8.16,100.25,-4.11,3.47,4.42],[11.91,100.19,-4.19,4.13,5.37],
        [15.06,98.86,-4.33,4.346,5.367],[17.32,95.95,-4.25,4.04,5.176],
        [18.52,91.83,-3.63,3.785,4.718],[19.53,86.67,-2.68,3.552,4.117],
        [20.18,81.94,-1.03,3.544,3.771],[20.27,78.24,1.24,3.515,3.568],
        [19.14,76.036,4.16,3.35,3.555],[16.64,75.64,6.973,3.456,3.545],
        [13.152,76.57,9.25+near,3.119,3.157],[9.36,77.96,10.286+1.806*near,2.752,2.746],
        [6.36,79.146,10.724+2.741*near,2.485,2.367],
        [4.37,79.801,10.881+3.577*near,2.68,2.28],[2.387,80.476,11.045+3.755*near,2.914,2.22],
        [.544,80.839,11.092+3.757*near,2.581,1.873],[-.62,81.247,11.199+3.806*near,1.856,1.419],
        [-1.398,81.472,11.387+3.776*near,.986,.932]
      ];
      const patina=(x,y,z,t,a)=>{
        const line=gauss(t-.715,.02);
        const shade=1.018+.071*cos(a)-.09*line-.091*gauss(t-.444,.055)*fade(0,1,cos(a));
        const metal=alloy(x,y,z,shade,.226*fade(.713,1,t));
        const fleck=fade(.401,.761,noise(x*2.49,y*2.71,97));
        const trace=near*puff(x+3.022,y-81.419,1.221,.979)*fade(15.08,16.45,z);
        return blend(metal,[192,144,103],trace*(.173+.412*fleck));
      };
      tube(dest,arm.map(([x,y,z,w,d])=>[x*s,y,z,w,d]),patina,36,4,
        t=>{
          const turn=gauss(t-.435,.087);
          return [.559*s*turn,.713*turn,1];
        },(x,y,z,t,a)=>{
          const knot=gauss(t-.843,.066)*gauss(sin(a)+.302,.817)*max(0,cos(a));
          const elbow=gauss(t-.434,.072);
          return [x+s*.224*elbow,y-.315*elbow,z+.368*knot];
        });
    }
    // The forward hand overlaps the other. Individual cast fingers taper
    // towards the right wrist. The rear set rises towards the left.
    const front=[
      [[-3.02,82.16,14.59,.881],[-.61,82.796,15.71,.823],[1.184,82.692,15.373,.723],[2.6,82.446,14.343,.587],[3.026,82.074,13.173,.253]],
      [[-2.499,81.58,14.94,.972],[.122,81.944,15.806,.813],[2.557,81.604,15.292,.626],[3.7,81.067,13.956,.523],[4.411,80.669,12.704,.257]],
      [[-2.521,80.576,14.743,.856],[-.127,80.773,15.664,.791],[2.524,80.344,15.089,.697],[4.97,79.919,13.956,.517],[5.99,79.684,12.657,.21]],
      [[-2.668,79.636,14.635,.752],[-.387,79.526,15.203,.681],[2.147,79.218,14.448,.568],[4.096,78.976,13.473,.481],[4.821,79.034,12.337,.186]],
      [[-4.761,81.162,14.002,.908],[-3.449,82.641,13.816,.948],[-1.698,83.58,13.74,.836],
        [-.16,83.993,13.286,.739],[.937,83.75,12.858,.626],[1.62,83.044,12.561,.394]]
    ];
    const rear=[
      [[1.59,82.14,10.91,.715],[-.06,83.318,11.316,.72],[-2.236,84.387,11.737,.647],[-3.76,85.035,12.312,.528],[-4.574,85.237,12.89,.275]],
      [[1.54,81.57,11.13,.781],[-.64,82.63,11.127,.691],[-3.27,83.426,11.491,.676],[-5.783,84.026,12.31,.532],[-6.43,84.156,12.969,.235]],
      [[1.14,80.62,10.92,.756],[-.61,81.67,11.045,.713],[-3.31,82.437,11.33,.646],[-5.933,83.043,11.951,.51],[-6.671,83.231,12.849,.204]],
      [[1.29,79.71,10.97,.672],[-1.25,80.67,11.032,.596],[-3.41,81.568,11.572,.536],[-5.172,81.942,12.031,.468],[-5.653,81.972,12.784,.203]],
      [[5.05,80.27,11.52,.96],[4.16,81.79,11.74,.917],[3.06,82.57,12.173,.872],[1.61,82.95,12.53,.664],[.546,82.91,13.03,.237]]
    ];
    for(const path of [...front,...rear]){
      tube(dest,path,(x,y,z,t,a)=>{
        const joint=gauss(t-.502,.022)+gauss(t-.779,.022);
        const worn=.21*gauss(t-.715,.15)*fade(-.2,1,cos(a));
        const c=alloy(x,y,z,.87-.148*joint+.164*cos(a),worn+.08);
        return blend(c,[185,132,105],.108*gauss(t-.369,.112)*gauss(sin(a)-.8,.43));
      },16,4,[0,0,1],(x,y,z,t,a)=>{
        const q=gauss(t-.53,.081)+.8*gauss(t-.721,.076);
        return [x,y+.036*q,z+.07*q*cos(a)];
      });
    }
    for(const side of [-1,1]){
      const p=[
        [.07,2.74,9.67,31.51,6.51],[.26,3.11,11.07,31.63,6.41],
        [1.15,3.45,11.77,31.44,6.37],[1.86,3.51,11.55,31.06,6.39],
        [2.49,3.47,10.27,29.98,6.41],[3.3,3.43,8.09,28.21,6.41],
        [4.49,3.25,6.11,26.71,6.5],[6.14,3.01,4.91,25.5,6.51],
        [8.68,2.809,4.07,24.47,6.53],[12.31,2.68,3.946,24.26,6.46],
        [17.78,2.94,4.52,24.01,6.29],[24.14,3.72,5.57,23.52,6.08],
        [30.86,4.29,6.3,23.73,6.06],[38.23,4.85,6.68,24.17,6.18],
        [44.71,5.23,7.37,24.32,6.28],[49.71,5.89,8.29,24.26,6.59],
        [54.04,6.05,8.84,23.62,6.7],[57.33,5.58,7.67,23.08,6.61],
        [59.61,4.1,5.87,22.71,6.58],[60.69,1.87,3.81,22.46,6.58]
      ];
      stack(dest,64,sections(p,3),([y,r,d,h,k],u)=>{
        const ang=(u-.5)*tau,t=ang-.575*sin(ang);
        const front=cos(t),s=sin(t);
        const dx=r*s,z0=h+d*front;
        const toe=fade(34.773,41.757,z0);
        let x=side*k+dx*(1+.196*toe),z=z0;
        const fluted=sin(5*t+.18)*.036+.019*cos(9*t+.21);
        z+=fluted*fade(9,18,y);
        z+=toe*(.591*s*s-side*dx*.112);
        const line=gauss(sin((side*dx+.244)*2.079),.229)*toe;
        z-=.174*line;
        const streak=sin(17*t+.126*y)*sin(9*t+.027*y)*fade(6,15,y);
        const light=1.018+.091*front-.299*line-.229*fade(34,41,y)+.087*streak;
        const wear=.719*toe+.119*gauss(y-5.98,1.94);
        const c=alloy(x,y,z,light,wear);
        return [x,y,z,c,x*.179+.091*z,y*.156-z*.073];
      });
      // The tops of the knees are under the modern exhibition cloth.
      const thigh=[[6.69,54.93,1.24,5.4,6.21],[6.92,54.55,7.66,6.07,6.853],
        [6.73,54.28,15.38,5.96,6.51],[6.7,53.39,22.87,5.77,6.51],[6.64,52.39,26.48,4.59,5.61]];
      tube(dest,thigh.map(([x,y,z,a,b])=>[x*side,y,z,a,b]),(x,y,z)=>alloy(x,y,z,.6),24,3,[0,1,0]);
    }
  }


  // The two upper arms and the torso share one broad deltoid highlight.
  // Keep the sharper underarm folds and the surrounding patina intact.
  function shoulder(mesh){
    const {position,normal,color}=mesh.geometry.attributes;
    const p=position.array,n=normal.array,c=color.array;
    for(let k=0;k<p.length;k+=3){
      const x=p[k],a=abs(x),y=p[k+1],z=p[k+2];
      if(y<91||y>105||a<10.3||a>19.2)continue;
      const m=fade(10.3,13.367,a)*fade(19.2,16.91,a);
      const side=fade(1.073,4.67,abs(z+4.24));
      const t=m*max(fade(93.488,97.218,y),side*fade(91,94.271,y));
      if(t<.001)continue;
      const target=unit([Math.sign(x)*(a-9.728)*.01432,(y-97.497)*.02072,(z+4.225)*.02572]);
      const joined=unit(target.map((v,h)=>lerp(n[k+h],v,t)));
      const shade=1.064-.248*gauss(y-93.339,2.196)*(1-.517*side);
      const patina=alloy(x,y,z,shade,.087*gauss(y-101.52,2.792));
      for(let i=0;i<3;i++){
        n[k+i]=joined[i];
        c[k+i]=round(lerp(c[k+i],65535*srgb[channel(patina[i])],t));
      }
    }
  }

  // The headdress is cast in one piece with the figure. A central
  // pentagonal panel, a stepped outer wall and a fluted inner cap remain.
  function crown(dest){
    const z0=-2.55;
    const rims=[
      [124.32,7.64,9.26],[124.39,7.94,9.71],[124.61,8.01,9.78],
      [124.74,7.91,9.68],[124.84,7.86,9.59],[124.941,8.029,9.793],
      [125.19,8.025,9.817],[125.29,7.92,9.68],[125.406,7.86,9.61],
      [125.513,8.041,9.844],[125.764,8.071,9.858],[125.873,7.924,9.678],
      [125.97,7.877,9.622],[126.07,8.111,9.875],[126.326,8.084,9.832],
      [126.5,7.959,9.724],[126.6,7.781,9.56]
    ];
    // The shallow wave on the lower rim is interpreted at a finer
    // scale than the four bands visible across the forehead.
    stack(dest,144,rims,([h,r,d],u,j)=>{
      const a=u*tau;
      const wave=.044*cos(26*a+.22)*fade(125.433,126.433,h);
      const x=r*sin(a),y=h+wave,z=z0+d*cos(a);
      const shade=(j%4===0?.631:1.163)*(1-.064*cos(a));
      return [x,y,z,gild(x,y,z,shade),.147*x+.083*z,.135*y-.076*z];
    });
    // Each of the 24 relief strips rises from behind the front plate,
    // follows a rounded shoulder and turns over the top. Their path
    // across the back is inferred from the visible front and side arcs.
    const shoulder=sections([
      [126.14,0],[126.23,5.39],[126.65,7.67],[127.43,8.22],
      [130.71,8.44],[132.87,8.64],[134.34,8.57],[135.43,8.13],
      [136.18,7.34],[136.58,6.12],[136.76,4.39],[136.84,2.13],[136.86,0]
    ],2);
    const section=[...shoulder.slice(0,-1).map(([y,z])=>[y,-z]),...shoulder.slice(1).reverse()];
    const knots=section.map(([h,z],i)=>{
      const a=section[(i+section.length-1)%section.length],b=section[(i+1)%section.length];
      const l=hypot(b[0]-a[0],b[1]-a[1]);
      return [h,z,(b[1]-a[1])/l,(a[0]-b[0])/l];
    });
    stack(dest,knots.length,Array.from({length:24*10+1},(_,i)=>i),(i,u,j,k)=>{
      const [h,d,ny,nz]=knots[k],s=i/120-1;
      const arch=fade(129.13,136.79,h);
      const crest=.5-.5*cos((i%10)*tau/10);
      const rib=crest**1.96,relief=(.24*rib-.057)*fade(126.23,129.66,h);
      const edge=fade(.76,1,abs(s));
      const p=s+.059*sin(PI*s);
      const x=(6.157+.909*arch)*p+(.976*arch-.833)*sin(PI*s);
      const cleft=gauss(x,1.32)*(.75+.22*gauss(x,.48));
      const y=h+(132.76-h)*.17*edge-arch*cleft+ny*relief;
      const z=z0+(d+nz*relief)*sqrt(1-.985*p*p);
      const lip=.69+.532*rib-.143*cleft*arch;
      return [x,y,z,gild(x,y,z,lip),x*.15+z*.08,y*.141-z*.073];
    });
    // The outer wall is continuous. It rises in two steps behind the
    // central gable. Two narrow fillets run around the bevelled lip.
    const marks=[.018,.077,.121,.182,.396,.611,.779,.844,.901,.942,.981,1,-1,-.959,-.747,-.14,-.018];
    stack(dest,152,marks,(m,u)=>{
      const a=tau*(u-.5),p=abs(m),g=abs(a);
      const height=5.89-1.73*fade(.661,.779,g)-1.16*fade(1.78,2.72,g)+.317*cos(3*g);
      const y=126.054+height*p;
      const roll=.082*gauss(p-.966,.025)+.071*gauss(p-.862,.023);
      const r=7.863+.091*p+(m>0?roll:-.358),d=9.583-.31*p+(m>0?roll:-.371);
      const x=r*sin(a),z=z0+d*cos(a);
      const lip=m>0?1.094-.381*gauss(p-.905,.028)-.166*gauss(p-.098,.048):.686;
      return [x,y,z,gild(x,y,z,lip),a*1.06,p*.81];
    },true);
    for(const side of [-1,1]){
      for(const f of [-1,1]){
        const path=[[7.46,126.833,1.43,.309],[8.39,126.914,1.51,.373],
          [9.28,127.227,1.68,.258],[9.97,127.681,1.798,.142],[10.276,128.096,1.934,.043]];
        tube(dest,path.map(([x,y,z,r])=>[x*side,y,z0+z*f,r]),warm,12,3);
      }
      const edge=[[2.782,126.435,6.331,.134],[3.162,129.19,6.046,.152],
        [3.472,131.581,5.826,.177],[4.992,131.838,4.472,.157],[5.39,131.403,4.196,.144],
        [5.71,129.761,4.041,.135],[6.021,126.501,3.828,.117]];
      tube(dest,edge.map(([x,y,z,r])=>[side*x,y,z,r]),warm,9,3);
    }
    // Allocate separate bevels to the two surviving borders of the
    // front panel. The uncertain centre carries no invented emblem.
    const outline=[[-2.413,126.193],[2.413,126.193],[3.363,132.153],[0,135.997],[-3.363,132.153]];
    const line=[];
    for(let i=0;i<outline.length;i++)for(let j=0;j<7;j++){
      line.push(mix(outline[i],outline[(i+1)%outline.length],j/7));
    }
    const relief=[[.945,-.487,.655],[1,-.32,.886],[1,.027,1.194],[.979,.136,1.246],
      [.938,.15,1.092],[.913,.044,.682],[.884,.129,1.19],[.85,.156,1.102],
      [.806,.065,.944],[.755,.076,1.032],[.692,.116,1.08],[.658,.087,.811],
      [.623,-.147,.572],[.589,-.164,.733],[.484,-.162,.863],[.316,-.158,.827],
      [.163,-.152,.823],[.064,-.141,.863]];
    stack(dest,line.length,relief,([scale,z,shade],u,j,i)=>{
      const x=line[i][0]*scale,y=130.071+(line[i][1]-130.071)*scale;
      const z1=7.464+z-.064*x*x-.076*(y-126);
      const wear=j>11?.666+.567*noise(x*2.113,y*2.149,31):1;
      return [x,y,z1,gild(x,y,z1,shade*wear),x*.197,y*.171];
    });
    // The 2013 study counts six surviving discs. The uncertain rear
    // mounting is represented by one inferred central roundel.
    for(const j of [0,1,2,4,6,7]){
      const a=j*tau/8,s=sin(a),c=cos(a);
      const x=(6.754-.986*sin(2*a)**2)*s,z=z0+7.091*c;
      const y=136.326+.957*sin(2*a)**2+.396*s**6-.068*s;
      const profile=[[.104,-.164,.76],[.744,-.138,.841],[.808,-.063,1.052],
        [.812,.04,1.115],[.758,.135,1.191],[.672,.148,1.057],
        [.598,.054,.636],[.536,.182,1.216],[.47,.213,1.072],
        [.331,.098,.84],[.257,.219,1.134],[.083,.222,1.122]];
      stack(dest,26,profile,([r,h,shade],u)=>{
        const theta=u*tau,l=r*cos(theta)*1.21;
        const dx=x+c*l+s*h,dz=z-s*l+c*h,v=y+r*sin(theta)*1.21;
        return [dx,v,dz,gild(dx,v,dz,shade),dx*.15+dz*.11,v*.18];
      });
    }
  }


  // Photographs from the 2006 display show a pale cloth over the lap
  // and a dark, draped support. Neither textile is a medieval attribute.
  function mount(dest){
    const foot=[
      [-3.37,44.28,36.06,8.12],[-3.29,44.71,36.48,8.13],
      [-3.08,44.95,36.83,8.13],[-2.74,45.31,37.14,8.13],
      [-.48,45.31,37.14,8.13],[-.19,45.06,36.9,8.13],
      [.014,44.63,36.61,8.13],[.071,43.88,36.26,8.13]
    ];
    function edge(x,n){return Math.sign(x)*abs(x)**n;}
    stack(dest,104,foot,([y,r,d,h],u,j)=>{
      const t=u*tau,x=1.207*r*edge(sin(t),.364),z=h+d*edge(cos(t),.373);
      const c=tint([48,49,56],j===2?1.226:j===7?1.094:.93);
      return [x,y,z,c,x*.074,z*.083+y*.081];
    });
    const profile=[
      [.048,51.64,22.64,-4.119],[.36,52.474,22.773,-4.26],
      [1.35,51.948,22.672,-4.661],[5.746,48.419,22.142,-4.795],
      [15.867,43.786,21.603,-4.896],[24.361,40.838,20.842,-5.146],
      [31.382,37.214,20.223,-5.093],[37.76,33.738,19.815,-4.834],
      [43.536,30.375,19.429,-4.542],[45.905,28.774,18.736,-4.315],
      [46.704,26.644,18.13,-4.298],[46.714,23.49,16.72,-4.17],
      [46.712,20.09,15.366,-4.17],[46.711,16.34,13.33,-4.17],
      [46.713,13.27,11.46,-4.17],[46.715,10.03,9.71,-4.17]
    ];
    stack(dest,172,sections(profile,3),([h,r,d,k],u)=>{
      const a=tau*(u-.5),s=sin(a),c=cos(a);
      const drape=fade(.14,3.61,h)*fade(46.74,39.1,h);
      const b=a+.0027*h+.023*sin(5*a+.084*h)+.024*cos(3*a-.127*h);
      const crease=sin(32*b+.037*h)+.41*cos(17*b-.032*h);
      const t=.931*sin(22*b)+.621*crease+.424*cos(45*b+.071*h);
      const fold=t*drape*(.794+.713*fade(31,2,h));
      const x=(r+fold)*s;
      // The dark cloth runs forward on both sides. A central recess
      // keeps the shins clear of the modern support.
      const side=fade(11.21,27.443,abs(x))*fade(.028,.524,c);
      const change=fade(40.04,6.148,h);
      const swept=(11.115+9.15*change-2.57*gauss(h-36.18,6.17)-3.893*fade(38.112,46.1,h))*side;
      const z=k+(d+fold*(.526+.723*side))*edge(c,.483)+swept;
      const lift=fade(11.167,13.558,abs(x))*max(0,8.485-.739*(abs(x)-14.1));
      const y=h+lift*gauss(z+2.705,12.98)*fade(41.2,46.7,h);
      const glint=.972+(.3*t+.146*crease)*drape-.249*gauss(crease+.831,.231);
      const occlusion=1-.25*fade(16,44,h)-.232*gauss(x,10.446)*fade(-3,12,z);
      return [x,y,z,tint([58,55,64],glint*occlusion),x*.045+z*.019,y*.071];
    },false,-16.23);
  }
  function covering(dest){
    const path=[
      [65.682,7.826,12.757,5.65,12.141],[64.972,9.173,13.796,7.21,11.97],
      [63.821,12.545,15.097,8.878,11.907],[62.687,17.314,18.763,10.524,12.838],
      [62.046,22.627,22.274,11.758,14.283],[61.179,26.774,25.02,13.49,14.682],
      [59.397,30.622,27.684,14.924,14.717],[56.543,33.648,29.456,14.52,14.173],
      [51.449,35.138,31.124,13.879,13.381],[45.461,35.494,33.25,12.236,12.86],
      [39.267,35.834,36.032,10.521,11.66]
    ];
    fabric(dest,103,55,(u,t)=>{
      const [height,z0,w,down,sweep]=sample(path,t*(path.length-1));
      const s=1-2*u,L=abs(s),x=w*s,b=abs(x);
      const drop=fade(9.746+1.39*fade(.731,1,t),w+.56,b);
      const wrapped=1-sqrt(max(0,1-s*s));
      const wrap=lerp(wrapped,fade(6.98,w+4.71,b),fade(.04,.296,t)*.74);
      const pair=gauss(b-6.51,3.78)*fade(.016,.32,t)*fade(.938,.496,t);
      const wave=.53*sin(6*s+.89*t)+.38*cos(18*s-1.11*t)+.09*sin(36*s+2.02*t);
      const tail=.86*gauss(s-.51,.057)+.62*gauss(s+.47,.12)-.821*gauss(s+.73,.056);
      const lift=(.85*wave+tail+.31*sin(29*s+t))*fade(.254,.724,t);
      const pleat=.383*cos(x*.957-.67*t)*fade(.012,.267,t)*fade(.801,.441,t);
      const fan=fade(8.987,19.14,b)*fade(.257,.741,t);
      const sideFold=(.577*cos(23*s+6*t+.41)+.417*sin(32*s+6.71*t))*fan;
      const valley=gauss(x-.581+1.157*t,1.534)*fade(.091,.394,t);
      let y=height-down*drop+pair*.847+pleat+.554*lift+.737*sideFold;
      y+=.566*(wave+.25)*fade(.78,1,t)-.45*valley;
      // Set the cloth down over each knee before its front edge drops.
      y-=(1.342+.161*fade(-2,2,x))*fade(.132,.432,t)*fade(.771,.561,t)*fade(18.61,9.217,b);
      let z=z0-sweep*wrap+.45*wave*fade(.039,.361,t)+.882*lift+.716*sideFold-.457*valley;
      const lower=fade(.438,.84,t);
      const hem=fade(.029,.005,min(u,t,1-u,1-t));
      const shade=.986+.057*wave+.043*pair-.066*hem-.096*drop-.047*valley+.052*sideFold;
      const c=tint([233,232,234],shade);
      return [[x,y,z],[x,y-.127*(1-.877*lower),z-.122*lower],c,x*.14,t*5.4];
    });
  }


  // The belt was found separately. The 2013 account lists eleven
  // plaques, backing plates and a gilt bronze buckle. Their shapes,
  // sizes, colours and the order on this study tray are conjectural.
  function corner(x,p){
    return Math.sign(x)*abs(x)**p;
  }
  const beltHeight=65;
  const stations=Array.from({length:11},(_,j)=>{
    const i=j-5,a=i*.2678,s=sin(a),c=cos(a);
    return {i,s,c,x0:16.332*s,z0:6.876-16.332*c};
  });
  const front=2.864;
  function felt(){
    // A faint contact darkening anchors the plaques in shadowless light.
    const n=240,m=144,pixels=new Uint8Array(n*m*4);
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const x=40*(i+.5)/n-20,z=24*(j+.5)/m-13.536;
      let distance=8;
      for(const p of stations){
        const dx=x-p.x0,dz=z-p.z0;
        if(abs(dx)>4.128||abs(dz)>4.128)continue;
        const u=abs(p.c*dx+p.s*dz),v=abs(p.c*dz-p.s*dx);
        distance=min(distance,hypot(max(0,u-1.217),max(0,v-1.04))-.497);
      }
      if(abs(x)<4.33&&abs(z-front)<3.654){
        const q=(abs(x/2.427)**3.3+abs((z-front)/1.979)**3.3)**(1/3.3);
        distance=min(distance,abs(q-1)*1.837-.239,hypot(max(0,abs(x)-2.4),z-front+.029*x)*1.776+.335);
      }
      const occlusion=.76*gauss(max(0,distance),.339)+.132*gauss(max(0,distance),.723);
      const v=channel(242+22*(hash(i,j,77)-.5)-151*occlusion);
      const k=(i+j*n)*4;
      pixels[k]=v;pixels[k+1]=v;pixels[k+2]=v;pixels[k+3]=255;
    }
    return new T.MeshStandardMaterial({map:texture(pixels,n,m,true),roughness:.93,vertexColors:true});
  }
  function tray(dest){
    const outline=[
      [-1.137,18.931,10.451,.751],[-1.005,19.285,10.79,.841],
      [-.886,19.426,10.957,.923],[-.243,19.492,11.013,1.077],
      [-.113,19.377,10.934,1.136],[-.022,19.194,10.748,1.124],
      [0,18.862,10.358,1.035],[0,18.139,9.864,1.028]
    ];
    stack(dest,84,outline,([h,w,d,k],u)=>{
      const a=u*tau;
      const x=w*corner(sin(a),.29),z=-1.536+d*corner(cos(a),.29);
      return [x,beltHeight+h,z,tint([48,57,62],k),h<-.27?.011:x/40+.5,h<-.27?.011:(z+13.536)/24];
    });
  }
  function jade(){
    const n=136,c=new Uint8Array(n*n*4);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=(i+j*n)*4,u=i/n,v=j/n;
      const a=noise(5*u,7*v,101),b=noise(18*u,29*v,219),s=noise(44*u,69*v,8);
      const vein=gauss(sin(5.192*u+2.62*v+1.549*a+.364*b),.077);
      const p=204+62*(a-.5)+28*b+16*s+37*vein;
      c[k]=channel(p-.39*(1-a)*41);
      c[k+1]=channel(p+6*b);
      c[k+2]=channel(p-8*a+7*vein);
      c[k+3]=255;
    }
    return new T.MeshStandardMaterial({
      map:texture(c,n,n,true,true),roughness:.36,metalness:.049,vertexColors:true
    });
  }
  function belt(dest,stone){
    const base=[
      [-.014,1.66,1.415,.748],[.031,1.724,1.47,.807],
      [.12,1.716,1.456,1.073],[.194,1.658,1.398,1.29],
      [.217,1.607,1.348,1.133],[.213,1.573,1.314,.815]
    ];
    const face=[
      [.164,1.461,1.198,.672],[.214,1.571,1.312,.728],
      [.301,1.589,1.327,.87],[.511,1.556,1.288,.944],
      [.601,1.503,1.231,1.068],[.662,1.416,1.149,1.112],
      [.689,1.293,1.032,1.033],[.697,.832,.58,1.014],
      [.701,.331,.258,1.023]
    ];
    for(const {i,s,c,x0,z0} of stations){
      const shade=blend([137,172,151],[228,226,197],.13+.689*hash(i,121,19));
      stack(dest,36,stone?face:base,([h,r,d,v],u)=>{
        const t=u*tau,p=corner(sin(t),.372),q=corner(cos(t),.368);
        const scuff=1-.025*pebble(p,q,.93*sin(i+.64),.961,.247,.246);
        const l=p*r*scuff,w=q*d*scuff;
        const x=x0+c*l-s*w,z=z0+s*l+c*w,y=beltHeight+h;
        const baseColor=stone?shade:blend(gild(x,y,z),[192,157,83],.38+.29*noise(x*2.718,z*1.631,6));
        const color=tint(baseColor,v);
        return [x,y,z,color,.126*x+.143*y,.124*z-.108*y];
      });
    }
    if(stone)return;
    // A single open frame and tapered tongue convey how the hook works.
    // No ornamental carving is asserted for the unillustrated fitting.
    const loop=[
      [-.015,2.473,2.023,.791],[.076,2.679,2.246,.844],[.247,2.718,2.283,.959],
      [.366,2.658,2.23,1.126],[.472,2.544,2.108,1.137],[.534,2.361,1.966,1.081],
      [.473,2.146,1.788,1.034],[.354,2.059,1.672,.917],[.152,2.068,1.691,.813],
      [.027,2.213,1.812,.708]
    ];
    function clasp(x,y,z){
      const speck=noise(.934*x+.172*y,1.153*z,6),t=noise(3.458*x-y,2.091*z,21);
      return blend(gild(x,y,z,1.164),[199,154,79],.193+.624*fade(.237,.769,.71*speck+.29*t));
    }
    stack(dest,56,loop,([h,w,d,shade],u)=>{
      const a=u*tau,p=sin(a),q=cos(a);
      const x=w*corner(p,.352+.481*fade(-.1,.854,p));
      const z=front+d*corner(q,.415+.316*fade(.156,.814,p)),y=beltHeight+h;
      return [x,y,z,tint(clasp(x,y,z),shade),x*.494,z*.367];
    },true);
    const pin=[[-2.588,.299,.195],[-2.399,.53,.237],[-2.078,.601,.252],
      [-1.273,.566,.219],[.259,.422,.195],[1.419,.475,.17],[2.176,.604,.17],
      [2.49,.581,.137],[2.734,.471,.047]];
    tube(dest,pin.map(([x,h,r])=>[x,beltHeight+h,front-.029*x,r]),clasp,14,3);
  }


  const cm=.037;
  const world=([x,y,z])=>[x*cm,(y-68)*cm,(z-7)*cm];
  function piece(name,material,size,make){
    const d=surface(size);
    make(d);
    const o=d.mesh(material,name);
    o.position.set(...world([0,0,0]));o.scale.setScalar(cm);root.add(o);
    return o;
  }
  shoulder(piece('casting',metal,42400,figure));
  shoulder(piece('limbs',metal,15900,limbs));
  piece('crown',metal,20100,crown);
  piece('stand',silk,8840,mount);
  piece('lap',silk,11700,covering);
  piece('tray',felt(),696,tray);
  piece('fittings',metal,3410,d=>belt(d,false));
  piece('plaques',jade(),3630,d=>belt(d,true));

  const rim=new T.DirectionalLight(0xb8e4ff,1.53);
  rim.position.set(-4.64,4.33,-5.15);root.add(rim);
  const fill=new T.DirectionalLight(0xfff6ec,.514);
  fill.position.set(-4.11,.32,6.71);root.add(fill);
  const views=[];
  const beltParts=['tray','fittings','plaques'];
  const castParts=['casting','limbs','crown','stand','lap'];
  function observe(label,note,eye,at,fov,hide=beltParts){
    views.push({label,note,position:world(eye),target:world(at),fov,mode:'orbit',hide});
  }
  observe(['개성 출토 청동상','Seated bronze'],
    ['개성 현릉 일대에서 나왔다. 951년 무렵 고려 태조를 기리는 의례에 쓰려고 만든 상으로 보는 견해가 있다.',
     'Found near the Tomb of King Wanggon in Kaesong. Some scholars date it to about 951 and associate it with rites for the founder of Goryeo.'],
    [12,80,299],[0,60.5,5],32.566);
  observe(['관의 앞판','Front of the crown'],
    ['앞판은 오각형이고 양옆은 한 단씩 낮다. 금박 흔적과 스물네 줄을 바탕으로 통천관의 한 형식으로 본다.',
     'Low steps flank the pentagonal panel. Its 24 ribs suggest a form of tongcheongwan. Traces of gilding survive.'],
    [39,133.18,152],[0,130.614,0],8);
  observe(['관 위의 둥근 판','Discs on the crown'],
    ['2013년 연구는 원판 여섯 개가 남았다고 본다. 여덟 개로 센 기록도 있다. 뒷면 위치는 추정했다.',
     'A 2013 study describes six surviving discs. Other accounts count eight. The placement at the back is inferred.'],
    [-53.22,250,99.02],[0,131.163,-2.555],8.56);
  observe(['눈매와 입술','Eyes and lips'],
    ['활처럼 휜 눈썹 아래로 눈을 길게 새겼다. 아랫입술 가운데에는 짧은 세로 홈이 있다.',
     'Long incised eyes sit below arched brows. A short vertical groove cuts through the centre of the lower lip.'],
    [-7.132,94.44,149.61],[0,117.338,-1.64],10.123);
  observe(['귀와 목선','Ear and neck'],
    ['관과 귀 사이에는 머릿결을 새겼다. 턱 아래의 둥근 선과 목에 두른 세 줄도 보인다.',
     'Fine lines mark the hair between the crown and ear. A curve under the chin sits above three lines around the neck.'],
    [-114.32,116.31,108.513],[-2.614,116.482,-1.35],9.2);
  observe(['포갠 두 손','Clasped hands'],
    ['왼손은 손가락을 펴고 오른손 엄지는 왼손 엄지를 감싼다. 손등에 채색이 남았다는 기록을 참고해 범위를 추정했다.',
     'The fingers of the left hand extend behind the right. The right thumb curls over the left. The extent of surviving pigment is estimated.'],
    [11.22,121.994,121.33],[0,80.46,11],13.31);
  observe(['두 발과 전시 받침','Feet and display stand'],
    ['두 발을 나란히 내렸다. 흰 무릎 가리개와 검은 천을 두른 받침은 2006년 전시 사진을 참고했다.',
     'The feet rest side by side. The white lap covering and the support draped in dark cloth follow photographs of the 2006 exhibition.'],
    [-82,50,184],[0,28.618,12],30.061);
  observe(['옥띠 장식 추정도','Belt fittings study'],
    ['2013년 기록에 따라 옥띠 장식 11점과 금동 띠고리 1점을 놓았다. 옥 장식을 13점으로 센 기록도 있다. 모양과 배열은 추정했다.',
     'Eleven jade plaques and a gilt bronze buckle follow the 2013 account. An earlier report lists thirteen plaques. Shapes and spacing are conjectural.'],
    [-15.794,155.709,77.738],[0,62.88,-1.396],16.24,castParts);
  return {root,views,caption:[
    '고려 태조상으로 전하는 청동상. 2006년 국립중앙박물관 전시도록의 높이 138.3cm를 기준으로 재구성했다.',
    'A bronze thought to represent Taejo of Goryeo. This study follows the height of 138.3 cm in the 2006 National Museum of Korea exhibition catalogue.'
  ]};
}
