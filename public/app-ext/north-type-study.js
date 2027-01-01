// Manwoldae. The type faces are hand-shaped in printing orientation.
// Both pieces of type share one scale. The celadon has its own scale.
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
  // The pressure of an irregular burin varies along each stroke.
  // r is the width of the flat contact patch on either side of the spine.
  function strokes(grid) {
    const n=grid-1,unit=n/100;
    const wax=new Float32Array(grid*grid),carrier=new Float32Array(grid*grid);
    function pen(p,level=1,shoulder=5.35) {
      for(let k=3;k<p.length;k+=3){
        const ax=p[k-3]*unit,ay=p[k-2]*unit,ra=p[k-1]*unit;
        const bx=p[k]*unit,by=p[k+1]*unit,rb=p[k+2]*unit;
        const dx=bx-ax,dy=by-ay,w=shoulder*unit;
        // The roots of adjacent strokes merge into a single sloping bank.
        const slope=4.51*w;
        const r=max(ra,rb)+slope;
        const i0=max(0,floor(min(ax,bx)-r)),i1=min(n,ceil(max(ax,bx)+r));
        const j0=max(0,floor(min(ay,by)-r)),j1=min(n,ceil(max(ay,by)+r));
        const den=1/(dx*dx+dy*dy||1);
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
          const t=clamp(((i-ax)*dx+(j-ay)*dy)*den);
          const x=i-ax-dx*t,y=j-ay-dy*t;
          const d=sqrt(x*x+y*y)-lerp(ra,rb,t);
          if(d>=slope)continue;
          const at=j*grid+i;
          const r0=max(0,d)/slope;
          const root=(.79+.21*level)*(1-r0*(.648+.352*r0));
          if(root>carrier[at])carrier[at]=root;
          if(d>=w)continue;
          const e=clamp(1-d/w);
          const v=level*e*(.34+.66*e*(3-2*e));
          if(v>wax[at])wax[at]=v;
        }
      }
    }
    function read(x,y,backing=false){
      const u=clamp(x*.01)*n,v=clamp(y*.01)*n;
      const i=min(floor(u),n-1),j=min(floor(v),n-1),a=j*grid+i;
      const z=backing?carrier:wax;
      return lerp(lerp(z[a],z[a+1],u-i),lerp(z[a+grid],z[a+grid+1],u-i),v-j);
    }
    return {pen,read};
  }

  // Coordinates face the viewer as on the metal. A later proof alone
  // reverses them. Surviving outlines constrain the wider, sloping roots.
  function typeFace(jo){
    const stamp=strokes(241),p=stamp.pen;
    if(jo){
      // Cao component, with an irregular upper register.
      p([5,17,1.2,10,15,2.65,26,16.4,1.5,42,17.3,1.93,53,16.1,2.35],.93,5.3);
      p([20,6,2.52,20.7,20,1.86,21.4,32,1.39,22.1,49,1.94],.93,4.2);
      p([36.7,5,2.04,36.3,16,1.74,36.9,27,1.34,36.7,46,1.49],.96,4.8);
      p([10.9,25.4,2.08,10,35,1.71,11.2,49,2.02],.91,4.3);
      p([11,26.5,1.83,21,25.8,1.37,39,27.4,1.39,48.4,25.5,2.26,48,37.3,1.74,48.7,50.1,2.04],.95,4.55);
      p([11,36.8,1.43,28.1,37.2,1.13,46.8,36.2,1.21],.83,4.08);
      p([13,47,1.76,26,47.8,1.37,47.2,48.3,1.84],.92,4.4);
      p([17.3,57.4,1.72,17.5,69.3,1.64,17.7,79.2,1.88,16.6,88.6,2.32],.99,4.6);
      p([17.6,57.1,1.8,28,57.5,1.55,39,58,1.86,42.6,56.9,2.15,42.4,70.5,2.26,42.7,89.4,2.39],.97,5.28);
      p([17.8,70.8,1.75,27.8,70.1,1.51,42.5,71.1,1.51],.94,4.4);
      p([17.3,83.5,1.51,29.4,84.6,1.74,42.9,83.6,1.58],.96,4.68);
      // Mi component, the long diagonal running almost to the rim.
      p([63,4.1,3.02,64.8,11.2,2.22,65.2,29,2.14,65.9,46,2.52,65.8,69.2,1.93,66.3,84.3,2.98,65.5,90.3,2.22]);
      p([53.9,12,1.18,56.3,18,2.07,58,22,1.81,59.8,26.4,1.18],.91,3.93);
      p([88.5,11.4,1.86,86.6,17,2.52,78.8,23,2.13,72.1,27.4,1.08],.97,5.6);
      p([48.6,33.1,1.91,56.3,31.9,2.16,67.7,34.3,1.81,81.4,35.9,1.63,91.7,33.2,1.39],.97,5.16);
      p([64.8,36.3,2.06,56.9,46.7,2.44,52,53.9,1.85,46.1,58.9,.79],.98,5.41);
      p([66.1,39.8,1.68,71.5,46.6,2.16,79.9,54.9,2.37,88.6,60.7,3.06,92.1,62.4,2.41],.97,5.8);
    }else{
      // Tentatively read as Jeon. The lower hook and the small cross
      // bars are abraded. Preserve the interruption at the foot.
      p([6.8,13.3,1.74,11.7,11.2,2.34,24,12,1.41,43.5,13,1.28,51,11.4,1.91],.91,5.31);
      p([30.9,4.1,2.34,31.8,12,2,32.3,22,1.76,32,38,1.88,31.7,52.5,1.38],.98,4.42);
      p([11.6,23.3,1.46,11.8,33.2,1.85,13.1,46.1,2.18],.94,4.32);
      p([12.8,23.2,1.19,22,21.9,1.46,34.5,22.9,1.21,46.7,21.3,1.98,47,35.3,1.52,46.3,45.9,2.17],.96,5.27);
      p([12.4,32.1,1.27,27.7,31.5,1.39,39.1,31.7,1.12,46.7,32.6,1.25],.87,4.46);
      p([14.2,43,1.22,26.8,42.1,1.52,41.6,41.7,1.26,47.2,42.7,1.62],.93,4.24);
      p([21.1,46.1,.71,13.7,48.9,1.83,9.7,52.2,2.14,9.2,54.5,1.51,12.1,54.5,1.07],.87,4.86);
      p([11.9,52.1,1.19,28.8,53.4,1.52,43.1,54.6,1.59,51.7,54.5,2.21],.97,4.4);
      p([19.6,57.9,2.21,20.5,67.1,2.14,21.4,77.8,2.41,21.8,84.6,2.56,23.6,90.7,1.83],.91,6.81);
      p([23.7,89,1.86,27.3,88.5,1.37,31.2,87.4,.88],.73,4.74);
      p([5.3,63.1,1.32,10.1,61.9,1.91,25.3,63.3,1.73,38.5,63.5,1.64,52,62,2.01],.96,5.33);
      p([45.7,68.8,.79,41.4,71.4,1.16,37.5,75.3,2.04,34.7,77.2,2.26],.93,5.75);
      // The sweeping strokes at the right are higher than the matrix.
      p([68.7,4.8,1.41,70.8,14.3,2.09,74.3,29.1,2.35,78.9,43.6,2.04,84.1,58,2.16,78,61,1.91,71.9,65.8,2.16,62.1,74.4,3.01,56,86.4,2.53,56.4,89.5,1.4],.98,6.52);
      p([59.2,27.3,1.26,64.7,29.1,1.94,79.4,28.2,1.33,87.8,28.2,1.43,95.1,26.7,1.27],.95,5.28);
      p([58.2,27.6,2.22,59.9,36.9,2.35,62.2,50.2,2.27,67.3,63.1,2.14,73,71.7,2.51,82.6,80.4,3.39,91.8,85,2.81,96,86,1.28],1,6.23);
    }
    return stamp.read;
  }

  // The red, green and blue channels carry relief, roughness and metal.
  // Small pits share a tile, the larger stains are unique to each object.
  function metalMaterial(){
    const n=224,field=new Uint8Array(n*n*4),patina=new Uint8Array(field.length);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=(i+j*n)*4;
      const v=hash(i,j,53),f=noise(i*.3,j*.3,31),grain=noise(i*.163,j*.159,65);
      const pit=fade(.74,.954,f)*fade(.544,.718,grain);
      const leaf=noise(i*.075,j*.087,45);
      const dust=fade(.704,.856,.45*leaf+.37*f+.18*grain);
      const luma=181+57*v+34*grain-59*pit+29*f;
      patina[k]=channel(luma-89*dust);patina[k+1]=channel(luma+6*dust);
      patina[k+2]=channel(luma-22*dust-6*f);patina[k+3]=255;
      field[k]=channel(74+47*v+73*f+34*grain-113*pit);
      field[k+1]=channel(123+36*v+51*grain+37*pit);
      field[k+2]=channel(45+90*v+51*(1-f)-38*pit);
      field[k+3]=255;
    }
    const map=texture(field,n,n,false,true);
    return new T.MeshStandardMaterial({map:texture(patina,n,n,true,true),vertexColors:true,roughness:.88,metalness:.56,
      bumpMap:map,bumpScale:.0067,roughnessMap:map,metalnessMap:map});
  }
  const metal=metalMaterial();
  function makeType(jo){
    const w=jo?12:13.6,h=jo?11:13,d=6,n=jo?136:150,N=n+1;
    const B=n/2+1,key=jo?7:35,thickness=jo?2.27:1.6;
    const part=surface(N*N+B*B+20*n),mark=typeFace(jo);
    const face=new Uint16Array(N*N),back=new Uint16Array(B*B);
    const heights=new Float32Array(N*N),contact=new Float32Array(N*N);
    const patina=[];
    const origin=jo?[51,63,58]:[70,67,61];
    const edge=jo?[152,160,147]:[182,172,155];
    const dirt=jo?[114,98,82]:[157,131,95];
    const copper=jo?[37,106,84]:[85,120,112];
    const worn=jo?[177,201,179]:[204,193,162];
    function weather(x,y){
      const rock=noise(x*.082,y*.071,key),crust=noise(x*.247,y*.206,key+9);
      const fine=noise(x*.728,y*.724,key+3),flint=noise(x*1.75,y*1.78,key+5);
      const hair=.27*flint+.36*fine+.37*crust;
      const tiny=fade(.704,.912,hair);
      const pit=fade(.784,.993,crust*.51+fine*.31+flint*.18);
      const chlorides=jo?
        .47*pebble(x,y,40,6,30,20)+.52*pebble(x,y,72,78,21,17)+.34*pebble(x,y,95,40,17,47):
        .51*pebble(x,y,27,7,20,15)+.28*pebble(x,y,62,56,17,27)+.19*pebble(x,y,91,62,13,26);
      const oxide=fade(jo?.469:.573,.9,.43*rock+.38*crust+.19*fine+chlorides);
      const soil=fade(.54,.848,noise(x*.041,y*.061,key+4)*.43+.31*hair+.26*rock+
        (jo?.23*pebble(x,y,16,82,24,20):.24*pebble(x,y,79,15,37,49)));
      return {oxide,soil,hair,tiny,pit,rock,fine,crust};
    }
    const backTone=[126,99,74],chloride=[124,175,147];
    function color(p,level,shade,reverse=false) {
      const c=[0,0,0];
      const bank=.089+.68*level+.23*p.rock;
      const soil=p.soil*(jo?.42:.85);
      const bright=min(.7,fade(.65,.94,p.hair+.12*p.rock)*(.35+.65*level));
      const gain=shade*(.825+.323*p.hair+.055*p.fine-.39*p.pit);
      for(let i=0;i<3;i++){
        let v=lerp(origin[i],edge[i],bank);
        if(reverse)v=lerp(v,backTone[i],.366);
        v=lerp(v,dirt[i],soil);
        const green=lerp(copper[i],chloride[i],.55*p.tiny+.32*p.crust);
        v=lerp(v,green,p.oxide*(jo?.92:.72));
        c[i]=lerp(v,worn[i],bright)*gain;
      }
      return c;
    }
    function outline(i,j,v){
      const a=2*i/n-1,b=2*j/n-1,s=abs(a),t=abs(b);
      const tx=t*t,tx4=tx*tx,ax=s*s,ax4=ax*ax;
      const u=.051*tx4*tx4*tx*t,g=.054*ax4*ax4*ax*s;
      let x=a*(1-u),y=b*(1-g);
      x+=s*s*(.022*(noise(b*4.4,2*a,key)-.5)+.009*(noise(b*17,1.2*a,key)-.5));
      y+=t*t*(.023*(noise(a*3.9,b*2.7,key)-.5)+.009*(noise(a*15.5,2*b,key)-.5));
      if(jo){
        x+=.043*(1-a)*b*.42+.041*pebble(a,b,-1,.72,.25,.54)-.024*pebble(a,b,1,.34,.32,.18);
        y-=.052*pebble(a,b,.52,1,.44,.18);
        y+=.043*pebble(a,b,.09,-1,.18,.22);
      }else{
        x-=.019*.5*(1-a)*b;
        y-=.064*pebble(a,b,-.169,1,.34,.28)+.026*pebble(a,b,.676,1,.34,.09);
        y+=.055*pebble(a,b,-.228,-1,.238,.123);
        x+=.051*pebble(a,b,-1,.72,.194,.36);
      }
      return [w*x*.5*v,-h*y*.5*v];
    }
    // A low platform carries the broader tapered shoulders of the strokes.
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const u=i/n*100,v=j/n*100,l=min(u,v,100-u,100-v);
      const x=u+(noise(u*.12,v*.128,40)-.5)*.94+.71*sin(v*.129+key);
      const y=v+(noise(u*.149,v*.131,27)-.5)*.97+.56*sin(u*.161);
      let a=mark(x,y);
      const crown=mark(x,y,true);
      const abrasion=jo?
        .237*pebble(u,v,24,38,17,14)+.18*pebble(u,v,75,9,28,13)+.122*pebble(u,v,8,31,11,28):
        .21*pebble(u,v,12,29,14,12)+.33*pebble(u,v,23,88,14,10)+.092*pebble(u,v,90,25,14,7);
      // The lower left edge of the 2015 sort has lost part of its corner.
      const p=weather(u,v);
      patina.push(p);
      a*=1-abrasion;
      const sediment=clamp((.33*p.soil+.128*p.oxide+.09*p.rock)*(jo?.83:1.07));
      const r=clamp(a+(1-a)*sediment+.074*(p.hair-.51)-p.pit*.119+p.tiny*.041);
      contact[i+j*N]=r*fade(.12,3.23,l);
      const foundation=crown*(jo?.792:.752)*(1-.56*abrasion);
      const layer=(jo?.193:.236)*r+.039*(p.hair-.48)-p.pit*.115+p.tiny*.021;
      const deposit=(1-crown)*sediment*.55;
      const shoulder=lerp(8.38,4.15,fade(.68,.985,crown));
      heights[i+j*N]=clamp(foundation+layer+deposit)*fade(.07,shoulder,l);
    }
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const k=i+j*N,u=i/n,v=j/n,x=100*u,y=100*v;
      const [a,b]=outline(i,j,.968);
      const p=patina[k],level=heights[k],wear=fade(.672,.987,contact[k]);
      const ledge=2.4*min(u,v,1-u,1-v);
      let shade=0;
      for(const e of [3,9]){
        const r=min(j+e,n),l=max(j-e,0);
        shade+=max(0,heights[r*N+i]-level)+max(0,heights[l*N+i]-level);
        shade+=max(0,heights[j*N+min(n,i+e)]-level)+max(0,heights[j*N+max(0,i-e)]-level);
      }
      const z=thickness+(d-thickness)*(level-.008-.017*(1-wear))-.026*fade(.072,0,ledge);
      const c=color(p,max(.69*level,wear),(1.039-.159*min(2.79,shade))*(.82+.358*wear));
      // Keep the pits and casting flaws in scale on the sides as well.
      face[k]=part.vertex(a,b,z,c,a*.174+z*.132,b*.174+z*.157);
      if((i|j)&1)continue;
      // The back of the larger sort has an off-centre, rounded recess.
      // Depth, encrustation and the reverse of the smaller sort are inferred.
      const q=weather(115+x,40+y);
      const dx=(a+(jo?.14:.27))*.99,dy=b-(jo?.23:.025);
      const tx=(dx+.116*dy)/(jo?4.18:5.354),ty=(dy-.085*dx)/(jo?3.86:4.567);
      const bowl=sqrt(tx*tx+ty*ty)+.035*(q.rock-.5)+.016*(q.hair-.4);
      const dep=fade(1.047,.68,bowl);
      const scar=.33*pebble(x,y,27,74,13,15)+.13*pebble(x,y,73,21,21,16);
      const base=(jo?1.26:.94)*dep*(1-.32*min(1,bowl*bowl));
      const corrosion=.16*(q.hair-.4)+.22*q.pit+.043*(q.rock-.6);
      const cut=min(.107*thickness+1.13*fade(.001,.071,ledge),.147*fade(.06,0,ledge)+base+corrosion-.22*scar);
      let cb=color(q,.45*(1-dep),1.153-.217*dep-.298*pebble(bowl,dy,.855,3,.21,12),true);
      cb=blend(cb,[136,96,77],.38*pebble(bowl,dy,.693,-2,.18,9));
      back[(i+j*B)/2]=part.vertex(a*.997,b*.997,cut,blend(cb,dirt,scar),a*.174+cut*.132,b*.174+cut*.157);
    }
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const a=i+j*N,b=a+1,c=b+N,d=a+N,even=(i+j)%2===1;
      part.quad(face[a],face[d],face[c],face[b],even);
      if((i|j)&1)continue;
      const k=(i+j*B)/2;
      part.quad(back[k],back[k+1],back[k+1+B],back[k+B],!even);
    }
    const sequence=[];
    for(let i=0;i<n;i++)sequence.push([i,0]);
    for(let j=0;j<n;j++)sequence.push([n,j]);
    for(let i=n;i>0;i--)sequence.push([i,n]);
    for(let j=n;j>0;j--)sequence.push([0,j]);
    const band=source=>sequence.map(([i,j])=>source[j*N+i]);
    const rings=[band(face)];
    for(const [v,r] of [[.842,.983],[.678,.993],[.51,1],[.353,.998],[.205,.992]]){
      const row=[];
      for(const [k,[i,j]] of sequence.entries()){
        const u=k/sequence.length;
        const p=weather(u*390,v*28.8);
        const [x,y]=outline(i,j,r+.005*(p.rock-.5)+.0024*(p.hair-.51));
        const z=thickness*v+.073*(p.fine-.5);
        row.push(part.vertex(x,y,z,color(p,.146,1.032-.169*v),x*.174+z*.132,y*.174+z*.157));
      }
      rings.push(row);
    }

    for(let i=1;i<rings.length;i++){
      const a=rings[i-1],b=rings[i];
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length;
        part.quad(a[j],a[k],b[k],b[j]);
      }
    }
    const end=rings[rings.length-1];
    for(let k=0;k<sequence.length;k+=2){
      const t=(k+2)%sequence.length,[i,j]=sequence[k],[h,l]=sequence[t];
      const a=(i+j*B)/2,b=(h+l*B)/2;
      part.tri(end[k],end[k+1],back[a]);
      part.tri(end[k+1],back[b],back[a]);
      part.tri(end[k+1],end[t],back[b]);
    }
    const o=part.mesh(metal,jo?'jo':'jeon');
    const g=o.geometry;
    g.center();g.computeBoundingBox();
    const ext=g.boundingBox.getSize(new T.Vector3());
    g.scale(w/ext.x,h/ext.y,d/ext.z);
    o.scale.setScalar(.22);
    return o;
  }

  // An illustrative impression, generated from the same contact heights.
  // Through the paper the right and left sides are reversed.
  function impression(jo,jeon){
    const w=848,h=422,rgba=new Uint8Array(w*h*4);
    const depth=new Float32Array(w*h);
    // Rasterise the same cast meshes onto the paper, mirroring x. A
    // softened depth threshold approximates yielding fibres and ink.
    function press(obj,cx){
      const positions=obj.geometry.getAttribute('position').array;
      const index=obj.geometry.getIndex().array;
      for(let k=0;k<index.length;k+=3){
        const a=index[k]*3,b=index[k+1]*3,c=index[k+2]*3;
        const za=positions[a+2],zb=positions[b+2],zc=positions[c+2];
        if(max(za,zb,zc)<2.05)continue;
        const x=cx-26*positions[a],y=209+26*positions[a+1];
        const r=cx-26*positions[b],s=209+26*positions[b+1];
        const u=cx-26*positions[c],v=209+26*positions[c+1];
        const dx=r-x,dy=s-y,ex=u-x,ey=v-y,det=dx*ey-dy*ex;
        if(det>-.00001)continue;
        const i0=ceil(min(x,r,u)),i1=floor(max(x,r,u));
        const j0=ceil(min(y,s,v)),j1=floor(max(y,s,v));
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
          const f=((i-x)*ey-(j-y)*ex)/det,g=((j-y)*dx-(i-x)*dy)/det;
          if(f<0||g<0||f+g>1)continue;
          const z=za+(zb-za)*f+(zc-za)*g;
          depth[j*w+i]=max(z,depth[j*w+i]);
        }
      }
    }
    press(jo,202);press(jeon,612);
    const bits=(i,j,t,s,u)=>{
      let k=(i+j*w)*4;
      rgba[k]=channel(t);rgba[k+1]=channel(s);rgba[k+2]=channel(u);rgba[k+3]=255;
    };
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const grain=hash(i,j,17),fiber=noise(i*.23,j*.57,22);
      const base=noise(i*.032,j*.011,32),washed=.53*grain+.33*fiber+.14*base;
      const q=1-(3-depth[i+j*w])/4.2;
      const load=q+.069*(grain-.5)+.042*(base-.5)+.021*(fiber-.5);
      let ink=fade(.853,.974,load)*(.81+.175*grain)+.112*fade(.776,.925,q);
      ink*=1-.73*fade(.847,.953,washed);
      const f=1+.118*(washed-.5)+.041*(base-.51);
      bits(i,j,lerp(234*f,37+grain*18,ink),lerp(214*f,33+fiber*21,ink),lerp(174*f,25+grain*22,ink));
    }
    // Short, randomly aligned paper fibres.
    for(let z=0;z<4400;z++){
      const x=floor(hash(z,14,1)*w),y=floor(hash(z,17,4)*h);
      const l=2+floor(hash(z,34,52)*9),a=hash(z,21,71)*tau;
      const v=hash(z,34,53)>.53?1.063:.911;
      for(let i=0;i<l;i++){
        const u=x+round(cos(a)*i),t=y+round(sin(a)*i);
        if(u<0||u>=w||t<0||t>=h)continue;
        const k=(u+t*w)*4;
        bits(u,t,rgba[k]*v,rgba[k+1]*v,rgba[k+2]*v);
      }
    }
    const m=60,n=32,N=m+1;
    const s=surface(2*N*(n+1));
    const top=[],bottom=[];
    for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
      const u=i/m,v=j/n,ex=abs(2*u-1),ey=abs(2*v-1);
      const x=(u-.5)*5.88+ex**8*(noise(13*u,v*30,14)-.5)*.047;
      const y=(v-.5)*2.926+ey**8*(noise(u*53,v*20,45)-.5)*.04;
      const z=.037*sin(x*2.68+y*.465)+.024*cos(y*3.2)+.038*ey**4+.045*ex**5;
      const c=tint([250,249,247],.982+.025*hash(i,j,33));
      top.push(s.vertex(x,y,z,c,u,v));
      bottom.push(s.vertex(x,y,z-.016,[234,224,216],u,.017+v*.02));
    }
    function link(i,j){s.quad(top[j],top[i],bottom[i],bottom[j]);}
    for(let j=0;j<n;j++)for(let i=0;i<m;i++){
      const a=j*N+i,b=a+1,c=b+N,d=a+N;
      s.quad(top[a],top[b],top[c],top[d]);
      s.quad(bottom[a],bottom[d],bottom[c],bottom[b]);
      if(!j)link(a,b); if(j===n-1)link(c,d);
      if(!i)link(d,a); if(i===m-1)link(b,c);
    }
    const map=texture(rgba,w,h,true);
    return s.mesh(new T.MeshStandardMaterial({map,vertexColors:true,roughness:.95}),'proof');
  }

  // A fine, continuous scroll incised beneath the glaze. The leaf shapes
  // come from close photographs. Their order on unseen sherds is conjectural.
  function celadonFinish(){
    const n=864,k=n*.01;
    const flute=new Float32Array(n*n),seams=new Float32Array(n*n);
    const glaze=new Uint8Array(n*n*4),detail=new Uint8Array(n*n*4);
    function stroke(mask,points,r,pressure=1,rough=false){
      let ax,ay;
      function touch(u,v){
        let x=u*k,y=v*k;
        const wiggle=rough?1.65:.62;
        x+=wiggle*(noise(u*1.64,v*.786,41)-.5);
        y+=wiggle*(noise(u*.721,v*1.83,33)-.5);
        if(ax!==undefined){
          const dx=x-ax,dy=y-ay,d=1/(dx*dx+dy*dy||1);
          const lo=floor(min(x,ax)-r),hi=ceil(max(x,ax)+r);
          const bottom=min(n-1,ceil(max(y,ay)+r)),top=max(0,floor(min(y,ay)-r));
          for(let j=top;j<=bottom;j++)for(let i=lo;i<=hi;i++){
            const t=clamp(((i-ax)*dx+(j-ay)*dy)*d);
            const a=i-ax-t*dx,b=j-ay-t*dy;
            const s=clamp(r+.39-sqrt(a*a+b*b))*pressure;
            const index=(i+n)%n+j*n;
            if(s>mask[index])mask[index]=s;
          }
        }
        ax=x;ay=y;
      }
      for(let i=2;i<points.length;i+=2){
        const a=max(0,i-4),d=min(i+2,points.length-2);
        const width=hypot(points[i]-points[i-2],points[i+1]-points[i-1]);
        const count=ceil(width*k/(rough?1.4:1.95));
        function at(j,t){
          const v0=points[i-2+j],v1=points[i+j];
          const l=(v1-points[a+j])*.5,h=(points[d+j]-v0)*.5;
          return lerp(v0,v1,step(t))+t*(1-t)*((1-t)*l-t*h);
        }
        for(let j=i>2?1:0;j<=count;j++)touch(at(0,j/count),at(1,j/count));
      }
    }
    function tool(x,y,angle,size=1,flip=1){
      const c=cos(angle)*size,s=sin(angle)*size;
      return (points,width=.72,pressure=1)=>{
        const p=[];
        for(let i=0;i<points.length;i+=2){
          const a=points[i]*flip,b=points[i+1];
          p.push(x+a*c-b*s,y+a*s+b*c);
        }
        stroke(flute,p,width,pressure);
      };
    }
    function leaf(x,y,angle,size,sign){
      const p=tool(x,y,angle,size,sign);
      p([0,0,1.8,-.83,3.64,-2.04,5.4,-4.36,5.3,-6.2,4.61,-6.94,
        4.39,-8.33,3.69,-9.18,2.85,-9.3,1.39,-10.54,-.3,-9.89,-1.3,-8.23,
        -1.68,-6.03,-1.49,-3.66,-.85,-1.71,0,0],.79);
      p([0,0,-.2,-2.24,.19,-4.28,1.37,-6.7,1.56,-8.74,1.38,-9.75],.54,.86);
      p([.4,-.39,1.86,-2.39,3.42,-4.23,4.26,-6,4.16,-7.55],.56,.86);
      p([-.16,-2.95,-.92,-5.21,-.89,-7.23,-.39,-8.64],.48,.74);
      p([1.02,-1.73,2.1,-4.08,2.55,-5.79,2.56,-7.41,2.22,-8.77],.56,.78);
      p([1.7,-1.21,3.59,-2.9,4.64,-4.71,4.88,-5.91],.47,.65);
    }
    function flower(x,y,angle,size){
      const p=tool(x,y,angle,size);
      // Three open, overlapping petals and two narrow curled sepals.
      p([0,0,-2.84,-.89,-5.63,-.48,-7.46,.64,-6.2,2.1,-4.24,2.88,-2.2,2.49,-.34,.52,0,0],.82);
      p([-.25,.05,-2.13,.88,-4.15,1.22,-6.26,.89],.48,.72);
      p([0,0,-1.41,2.55,-1.27,5.37,.03,7.08,1.14,5.94,1.92,3.23,.83,1.41,0,0],.78);
      p([-.34,.83,.1,2.39,.13,4.04,-.09,5.23],.46,.81);
      p([.37,.36,2.52,1.79,5.22,1.84,7.83,.31,5.29,-.75,2.94,-.88,.37,.36],.84);
      p([1.92,.59,3.39,.56,5.82,.51],.54,.72);
      p([-1.98,-.56,-4.27,-1.47,-5.92,-3.42,-6.18,-5.64,-4.02,-4.25,-2.38,-2.42,-.94,-.31],.66);
      p([-.64,-.16,-1.63,-3.74,-1.25,-7.66,.28,-5.12,.73,-2.53,0,0],.68);
      p([.54,-.34,1.43,-3.04,3.06,-4.48,5.97,-5.23,4.49,-2.77,1.55,-.45],.7);
      p([.69,-.36,2.26,-1.83,3.51,-2.92,4.74,-4.02],.45,.76);
      p([.93,2.07,2.77,4.16,3.95,6.76,4.57,4.58,3.61,1.93],.59);
      p([-2.88,2.96,-4.89,5.31,-4.48,6.52,-2.45,5.95,-1.41,4.33],.58);
    }
    function fan(x,y,angle,size,sign){
      const p=tool(x,y,angle,size,sign);
      p([0,0,1.23,-2.42,4.06,-4.71,7.01,-5.08,9.12,-3.78,
        10.71,-3.97,12.29,-2.07,12.38,.12,11.52,2.73,9.43,3.55,
        8.06,3.39,6.18,4.58,4.11,3.6,3.66,2,4.35,.74,5.51,.58,6.74,1.43],.77);
      p([0,0,1.94,-1.34,4.74,-1.89,6.36,-1.38,7.84,-.29,8.27,1.47,7.98,3.22],.68);
      p([1.08,-1.59,3.36,-3.02,5.57,-3.54,7.83,-3.1,9.04,-2.06,9.04,-3.63],.61);
      p([9.25,-3.76,10.85,-2.77,11.51,-.7,11.14,1.36,9.26,2.77],.58);
      p([8.04,-2.89,9.55,-1.45,10.1,.36,9.66,1.53,8.45,2.12],.53);
      p([3.74,2,4.51,3.23,5.63,3.62,7.21,3.19,7.34,2.04,6.69,1.33],.51);
    }
    for(let col=0;col<3;col++){
      const x=col*100/3+16.25;
      for(let row=0;row<4;row++){
        const y=10.1+row*20.36,flip=(row%2)*2-1;
        const pen=tool(x,y,0,1,flip);
        pen([0,0,5.4,4.48,6.86,8.92,6.28,13.34,3.53,17.2,0,20.36],.8);
        pen([0,0,5.93,4.32,7.43,8.91,6.76,13.68,4.3,17.22,0,20.36],.48,.64);
        const jitter=hash(col,row,53)-.5;
        flower(x+.56*jitter,y,flip*.724+jitter*.24,.82+jitter*.14);
        leaf(x+flip*6.76,y+8.9,flip*.57,.92-jitter*.123,flip);
        leaf(x+flip*3.69,y+17.3,-flip*.5,.759+jitter*.18,flip);
        pen([6.35,13.13,8.75,12.29,11.19,12.35,13.27,13.53],.64,.84);
        fan(x+flip*8.68,y+12.32,flip*.3,.93,flip);
        pen([3.64,3.22,1.9,5.41,1.37,7.06,1.84,8.88,3.01,9.27,3.68,8.55,3.26,7.82],.59);
        leaf(x-flip*4.79,y+3.53,-flip*1.81,.983-jitter*.147,-flip);
        leaf(x-flip*3.68,y+17.1,-flip*1.53,.934,-flip);
        pen([-1.42,16.34,-4.38,14.12,-8.83,12.6,-11.42,11.23,-12.66,9.71,-12.23,8.18,-10.41,8.17,-9.9,9.09],.64,.85);
      }
      flower(x,91.54,.21,.81);
    }
    // Restrained joins, including the diagonal seen beside the incision.
    function join(points,r=.75,t=.9){stroke(seams,points,r,t,true);}
    join([46.4,36.4,50.24,39.29,53.57,43.12,54.5,44.97,59.23,47.02,64,48.1,72,47.61,78,48.51]);
    join([52.45,41.96,53.65,41.62,54.64,42.13,55.67,42.84],.42,.72);
    join([54.5,44.97,51.41,47.02,49.2,49.8,45.58,53.74,40.16,59.85,34.4,62.97,28.4,63.46]);
    join([40.16,59.85,41.51,66.85,45.39,72.43,47.69,73.49,55.26,75.23,60.83,74.86],.56,.74);
    join([55.26,75.23,54.41,80.11,47.68,91.04,43.52,97.79],.49,.77);
    join([36.3,37.13,33.42,39.66,31.6,44.16,31.06,55.29,34.4,62.97],.58,.75);
    join([29.76,8.17,35.41,9.14,41.24,10.46,47.06,12.82,52.21,13.36,64.76,12.66],.83);
    join([36.34,9.32,35.88,6.18,36.56,1.27],.57,.77);
    join([47.06,12.82,48.03,16,46.96,20.64,44.2,26.26,44.47,31.02],.45,.61);
    join([69.42,12.62,74.72,18.48,75.03,29.61,73.18,37.34,74.36,39.17,78,48.51,80.3,56.39,79.89,72.08,83.64,79.53,83.2,93.64],.59,.89);
    join([29.76,8.17,16.32,10.4,13.11,13.24,11.21,17.03,3.18,20.64,-2.14,22.93,-10.4,23.63,-17.71,25.22,-24.94,26.98],.56,.59);
    join([13.11,13.24,12.38,29.42,11.89,51.92,10.42,58.37,4.62,65.17,1.79,73.22,-1.78,77.68,-2.6,96.37],.64,.79);
    join([28.4,63.46,26.59,62.78,16.23,58.86,10.42,58.37],.49,.8);
    join([28.4,63.46,27.82,70.35,26.68,85.13,21.31,95.12],.47,.65);

    // Iron-coloured accretions come in small, broken clusters. A few
    // larger chips reveal the lighter ceramic body.
    const spots=new Float32Array(n*n);
    function dot(x,y,w,h,key,strength){
      for(let j=max(0,floor(y-h));j<=min(n-1,y+h);j++){
        for(let i=floor(x-w);i<=x+w;i++){
          const q=1-((i-x)/w)**2-((j-y)/h)**2;
          if(q<0)continue;
          const index=j*n+(i+n)%n;
          const f=q*(.44+.37*noise(i*.248,j*.228,key)+.327*hash(i,j,26));
          if(f*strength>spots[index])spots[index]=f*strength;
        }
      }
    }
    for(let a=0;a<422;a++){
      const x=n*hash(a,3,17),y=n*hash(a,7,51),r=1.53+7.4*hash(a,23,19)**3;
      const count=1+floor(5*hash(a,11,93));
      for(let b=0;b<count;b++){
        const dx=(hash(a,b,4)-.5)*r*3.6,dy=(hash(a,b,7)-.5)*r*2.84;
        dot(x+dx,y+dy,r*(.42+.69*hash(a,b,5)),r*(.38+.79*hash(a,b,9)),a,.48+.73*hash(a,b,28));
      }
    }
    dot(k*51.8,k*21.2,11,10,10,1.66);
    dot(k*48.3,k*34.2,11,23,10,1.04);
    dot(k*39.3,k*90.8,7,15,10,1.33);
    function cloud(w,key){
      const d=new Float32Array(n*n);
      const t=n/w;
      for(let y=0;y<t;y++)for(let x=0;x<t;x++){
        const a=hash(x,y,key),b=hash((x+1)%t,y,key);
        const c=hash(x,y+1,key),e=hash((x+1)%t,y+1,key);
        for(let j=0;j<w;j++){
          const j0=(y*w+j)*n+x*w;
          const v=step(j/w),l=lerp(a,c,v),r=lerp(b,e,v);
          for(let i=0;i<w;i++)d[j0+i]=lerp(l,r,step(i/w));
        }
      }
      return d;
    }
    const shadow=cloud(96,11),flame=cloud(24,2),bubbles=cloud(4,41);
    for(let j=0;j<n;j++){
      const band=2.33*sin(.77*j)+1.95*cos(j*.228)+.86*sin(j*1.24);
      for(let i=0;i<n;i++){
        const p=j*n+i,idx=p*4;
        const v=hash(i,j,17),g=shadow[p],d=flame[p],tiny=bubbles[p];
        const wear=fade(.28,.81,spots[p]),chip=fade(.82,1.08,spots[p]);
        const crack=seams[p],mark=flute[p]*(.67+.33*v);
        const rim=p>=n?flute[p-n]:0;
        const grain=.64*tiny+.36*v;
        const colour=(grain-.49)*22.4+band+19.2*(d-.5)+17.8*(g-.5)+6*rim-35*mark-51*crack;
        const tint=60*wear+17*crack;
        glaze[idx]=channel(158+colour+11*(g-.5)+18*wear+34*chip);
        glaze[idx+1]=channel(187+colour-.61*tint+53*chip);
        glaze[idx+2]=channel(171+colour-1.12*tint+84*chip-11.3*(d-.5));
        glaze[idx+3]=255;
        detail[idx]=channel(144+30*grain+7*d-111*mark-99*crack+57*wear-61*chip);
        detail[idx+1]=channel(77+29*g+23*grain+62*wear+72*crack);
        detail[idx+2]=0;detail[idx+3]=255;
      }
    }
    const relief=texture(detail,n,n);
    return new T.MeshStandardMaterial({map:texture(glaze,n,n,true),vertexColors:true,
      roughnessMap:relief,roughness:.704,bumpMap:relief,bumpScale:.0122});
  }

  // Concentric firing marks, granular unglazed clay and a few radial
  // joins survive on the flat underside around the small central hole.
  function footFinish(pores){
    const n=336;
    const data=new Uint8Array(n*n*4);
    const lines=new Float32Array(n*n);
    function fissure(x0,z0,x1,z1,e){
      const steps=ceil(hypot(x1-x0,z1-z0)*n/110);
      for(let l=0;l<steps;l++){
        const t=l/steps;
        const x=lerp(x0,x1,t),z=lerp(z0,z1,t);
        const u=n*(.5+x/240)+3*(noise(.164*x,.205*z,72)-.5);
        const v=n*(.5+z/240)+3*(noise(.173*x,.237*z,61)-.5);
        for(let j=floor(v)-1;j<=ceil(v)+1;j++)for(let i=floor(u)-1;i<=ceil(u)+1;i++){
          const k=i+n*j;
          lines[k]=max(lines[k],e*clamp(1.34-hypot(i-u,j-v)));
        }
      }
    }
    fissure(-18,-99,-20,-72,.82);
    fissure(-20,-72,-9,-49,.77);
    fissure(-9,-49,-5,-18,.65);
    fissure(-17,-13,-46,-34,.58);
    fissure(-46,-34,-87,-42,.55);
    fissure(17,-8,57,-38,.83);
    fissure(57,-38,97,-44,.72);
    fissure(45,-28,60,7,.44);
    fissure(60,7,91,31,.53);
    fissure(18,9,39,49,.76);
    fissure(39,49,21,85,.62);
    fissure(21,85,32,112,.52);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=240*(i/n-.5),z=240*(j/n-.5),r=hypot(x,z);
      const l=hash(i,j,45),m=noise(x*.12,z*.116,18),b=noise(x*.041,z*.038,41);
      const q=fade(98,111,r);
      const ring=fade(25,19.5,r)*.68+q;
      const f=(l-.48)*29+(m-.49)*19+(b-.48)*31+2.7*cos(r*1.29)+3.56*sin(r*.542);
      const p=i+n*j,k=p*4;
      const clay=f-59*ring-96*lines[p];
      const iron=fade(.66,.92,m*.35+b*.35+l*.3);
      data[k]=channel(211+clay+14*iron);
      data[k+1]=channel(195+clay-26*iron);
      data[k+2]=channel(161+clay+ring*8-37*iron);
      data[k+3]=255;
    }
    return new T.MeshStandardMaterial({map:texture(data,n,n,true),vertexColors:true,
      bumpMap:pores,bumpScale:.014,roughness:.83});
  }

  // The large celadon from the first joint season. Millimetres here
  // describe the section, including both faces of each exposed edge.
  function makeVessel(){
    const o=new T.Group();o.name='celadon';
    const n=168,span=n+1,shoulder=585.175;
    const outer=surface(n*50),liner=surface(n*82),ceramic=surface(n*20);
    const open=surface(n*7),infill=surface(n*14);
    // Outer radius, outer height, inner radius, inner height.
    const foot=[
      [20,1.4,20,12.1],[21.5,.75,21.4,13],[24.2,.65,24,13.8],
      [29,.66,28,14],[35,.7,34,14.4],[43,.86,42,14.8],
      [52,.6,51,14.6],[61,.88,59,15.2],[70,.67,68,15.3],
      [78,.56,76,15.4],[85,.71,82,15.3],[92,.94,88,15.1],
      [98,1.03,92,15.8],[103,1.39,95.3,16.3],[106,2.83,97.3,17.2],
      [108.8,5.41,98.85,18.4],[110.1,9.36,99.26,20.1],[111,14.6,99.76,23.3]
    ];
    const wall=[21.7,28.4,36,51,70,96,127,162,202,240,277,314,345,369,387,
      397,405,413,421,429,437,445,453,461,470,486,506,527,543];
    const bend=foot.length+wall.length,m=bend+16;
    const level=y=>foot.length+wall.indexOf(y);
    const bottom=level(397),top=level(453),edge=level(28.4);
    const colLeft=57,colRight=79,start=82,end=131;
    const dome=[0,1.389,.411,1.389,.49,1.38,.504,1.3,.515,1.07,
      .526,.68,.543,.35,.556,.214,.602,.17,.653,.132,.68,.09,
      .694,.04,.71,-.06,.724,.2,.737,.584,.744,1.008,.761,1.37,.79,1.389,1,1.389];
    const points=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const col=i%n,u=col/n;
      const grit=hash(col,j,33),fine=hash(col,j,27);
      const chip=hash(col,j,93);
      let r,y,ri,yi,phi;
      if(j<foot.length){
        [r,y,ri,yi]=foot[j];
      }else if(j<bend){
        y=wall[j-foot.length];r=111.15+1.61*sin(PI*y/620);
        ri=r-10.1-1.11*cos(y*.015);
        yi=y+5.4*fade(52,18,y);
      }else{
        const limit=(col<=start||col>=end)?1.389:table(u,dome);
        const damage=fade(1.389,1.29,limit);
        phi=lerp(-.472,limit+damage*(.083*hash(col,78,44)-.041),((j-bend)/16)**.92);
        const t=max(0,phi);
        const h=shoulder+min(0,phi)*66;
        r=111.2*cos(t);y=h+66*sin(t);
        ri=101.26*cos(t)+1.74*fade(.95,1.391,t);
        yi=h+55.61*sin(t);
      }
      // Slightly oblique edges of a missing sherd and a small loss
      // across the return of the base, visible from below.
      const side=fade(105,42,abs(y-425))*fade(.129,.072,abs(u-.403));
      const flank=side*fade(.011,.076,min(abs(u-.352),abs(u-.468)))*.5;
      const shift=side*(425-y)/2130+.0024*(grit-.5)*side*(1-flank);
      const theta=(u+shift-.5)*tau,c=cos(theta),s=sin(theta);
      const chipped=fade(100,50,abs(y-425))*fade(.126,.088,abs(u-.404));
      const rough=chipped*((fine-.5)*.94+1.02*sin(39*u+.01*y)+.67*cos(81*u));
      const base=fade(72,12,y)*fade(106,68,r);
      const a=sin(2*theta+.014*y),b=cos(theta*5-.026*y);
      const throwFlat=fade(0,46,y)*fade(650,622,y);
      const distortion=throwFlat*(a*.683+b*.47+.39*(grit-.5));
      r+=distortion;ri+=distortion+.55*(chip-.5)*fade(650,626,y);
      const bottomChip=fade(.12,.055,min(u,1-u))*fade(56,11,y)*fade(45,80,r);
      const chipEdge=bottomChip*1.99*(chip-.47);
      const drift=.367*(grit-.49)*fade(650,626,y)+.47*throwFlat*cos(3*theta);
      y+=rough+drift+chipEdge*.42;
      yi+=rough+drift+chipEdge;
      r+=chipEdge;ri+=chipEdge;
      const ox=s*r,oz=c*r,ix=s*ri,iz=c*ri;
      const melt=base*noise(ix*.089,iz*.085,22);
      yi+=base*(2.38*fade(.41,.69,melt)+.26*grit);
      const white=fade(.01,.22,y/650)*fade(650,573,y);
      const body=247+8*(grit-.52)-5*(1-white);
      const stain=fade(.43,.836,noise(ox*.038,oz*.038,18)*.69+fine*.31);
      const warm=fade(594,645,y)*(.49+.49*grit);
      const cavity=fade(88,364,yi)*fade(693,554,yi);
      const dust=fade(.53,.97,noise(ix*.047,iz*.046,11)*.65+chip*.35);
      const stainInside=fade(.11,.71,melt)*dust;
      const strength=.696+.14*cos(yi*.031)+.12*a+.028*grit;
      const inside=blend([79,141,134],[129,197,187],strength);
      const core=base*fade(.34,.57,melt);
      const shadow=.58+.152*fade(127,471,yi)+.313*core+.073*chip-.209*cavity;
      const innerColor=blend(inside,[166,211,193],core);
      const luster=blend(innerColor,[79,60,47],max(.237*dust,stainInside));
      const record={
        p:[ox,y-325,oz],q:[ix,yi-325,iz],
        g:[body+14*warm,body+2-17*warm,body-2-42*warm],b:tint([254,254,251],.978+.022*fine),
        inner:tint(luster,shadow),
        u:i/n,v:clamp(1-y/650),seed:hash(col,j,844),crust:stain,phi
      };
      points.push(record);
    }
    function glazed(p){
      if(p.gn===undefined)p.gn=outer.vertex(...p.p,p.g,p.u,p.v);
      return p.gn;
    }
    function clay(p){
      if(p.bn===undefined)p.bn=ceramic.vertex(...p.p,p.b,p.p[0]/240+.5,p.p[2]/240+.5);
      return p.bn;
    }
    function inside(p){
      if(p.inn===undefined){
        const [x,y,z]=p.q;
        const h=fade(-251,-307,y);
        p.inn=liner.vertex(...p.q,p.inner,p.u*6,.007*y+h*.018*(x+z));
      }
      return p.inn;
    }
    // A glaze lip, granular core and second glaze lip meet at the broken
    // edges. Keep the green skin distinct from the buff, exposed biscuit.
    function sectional(a,b,bore,s=bore?liner:ceramic){
      function section(p,t){
        const x=lerp(p.p[0],p.q[0],t),y=lerp(p.p[1],p.q[1],t),z=lerp(p.p[2],p.q[2],t);
        let c;
        if(bore)c=blend([169,162,127],[81,135,126],t);
        else if(t<.04)c=[107,151,133];
        else if(t>.94)c=[74,131,125];
        else c=blend([233,220,198],[173,141,115],p.seed*.55+p.crust*.36);
        const shade=.893+.159*p.seed+.061*sin(3*PI*t)+.056*cos(t*38);
        if(s===ceramic)return s.vertex(x,y,z,[253,253,251],.99+.005*x/110,.48+.251*t);
        return s.vertex(x,y,z,tint(c,shade),.015*x+.02*y,.016*z+.051*t);
      }
      let l=section(a,0),r=section(b,0);
      for(const t of [.09,.47,.91,1]){
        const nextL=section(a,t),nextR=section(b,t);
        s.quad(r,l,nextL,nextR);
        l=nextL;r=nextR;
      }
    }
    function filled(i,j){
      if(j<0||j>=m)return false;
      const k=(i+n)%n;
      if(k>=colLeft&&k<colRight&&j>=bottom&&j<top)return false;
      if((k<8||k>=n-10)&&j>=10&&j<edge)return false;
      return true;
    }
    // A later public photograph shows paler, closed areas. Give those
    // areas their own compatible shell instead of placing a decal on top.
    function plus(p,rim){
      if(p.oi===undefined){
        const q=.941+.031*p.seed-.067*rim;
        p.oi=infill.vertex(...p.p,tint([174,192,172],q),p.u*7,p.v*6);
        p.ii=infill.vertex(...p.q,tint([91,137,125],q),p.u*7,p.v*6);
      }
      return p;
    }
    function closeFace(a,b,c,d){
      if(a!==d){
        infill.tri(a.oi,c.oi,d.oi);
        infill.tri(a.ii,d.ii,c.ii);
      }
      if(b!==c){
        infill.tri(a.oi,b.oi,c.oi);
        infill.tri(a.ii,c.ii,b.ii);
      }
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      if(!filled(i,j)&&j<edge)continue;
      const k=i+span*j;
      const a=points[k],b=points[k+1],c=points[k+1+span],d=points[k+span];
      if(!filled(i,j)){
        const l=(x,y)=>x===colLeft||x===colRight||y===bottom||y===top?1:0;
        closeFace(plus(a,l(i,j)),plus(b,l(i+1,j)),plus(c,l(i+1,j+1)),plus(d,l(i,j+1)));
        continue;
      }
      const footSide=j<15;
      const face=footSide?clay:glazed;
      const panel=footSide?ceramic:outer;
      panel.quad(face(a),face(b),face(c),face(d),!!((i+j)%2));
      liner.quad(inside(b),inside(a),inside(d),inside(c),!((i+j)%2));
      const edgeFace=j>=bottom-1?open:ceramic;
      if(!filled(i,j-1))sectional(a,b,j===0,j===0?liner:edgeFace);
      if(!filled(i+1,j))sectional(b,c,false,edgeFace);
      if(!filled(i,j+1)){
        const lip=j===m-1&&(i<start||i>=end);
        sectional(c,d,lip,lip?liner:edgeFace);
      }
      if(!filled(i-1,j))sectional(d,a,false,edgeFace);
    }
    let prev;
    for(let j=0;j<=13;j++){
      const row=[];
      for(let i=start;i<=end;i++){
        const src=points[m*span+i];
        if(j===0||i===start||i===end)row.push(plus(src,1));
        else {
          const p=lerp(src.phi,1.389,j/13),t=max(0,p),a=tau*(i/n-.5);
          const r=111.2*cos(t),ri=101.26*cos(t)+1.74*fade(.95,1.391,t);
          const h=shoulder-325+min(0,p)*66;
          const rec={
            p:[r*sin(a),h+66*sin(t),r*cos(a)],
            q:[ri*sin(a),h+55.61*sin(t),ri*cos(a)],
            seed:hash(i,j,855),u:i/n,v:(325-h-66*sin(t))/650
          };
          row.push(plus(rec,0));
        }
      }
      if(j)for(let i=1;i<row.length;i++)closeFace(prev[i-1],prev[i],row[i],row[i-1]);
      if(j===13)for(let i=1;i<row.length;i++)sectional(row[i],row[i-1],true,infill);
      prev=row;
    }
    const grain=new Uint8Array(128*128*4);
    for(let j=0;j<128;j++)for(let i=0;i<128;i++){
      const k=(j*128+i)*4,grit=hash(i,j,5);
      grain[k]=channel(124+69*grit+17*cos(.59*j)+36*noise(i*.311,j*.319,21));
      grain[k+1]=channel(213+43*grit);grain[k+2]=0;grain[k+3]=255;
    }
    const pores=texture(grain,128,128,false,true);
    const inner=new T.MeshStandardMaterial({vertexColors:true,bumpMap:pores,bumpScale:.0041,roughness:.23});
    const edgeMat=footFinish(pores);
    const bisque=new T.MeshStandardMaterial({vertexColors:true,bumpMap:pores,bumpScale:.014,roughness:.89});
    const pale=new T.MeshStandardMaterial({vertexColors:true,bumpMap:pores,bumpScale:.005,roughness:.551});
    o.add(outer.mesh(celadonFinish(),'incised'),liner.mesh(inner,'glazed-core'),ceramic.mesh(edgeMat,'biscuit'));
    const opened=open.mesh(bisque,'exposed'),joined=infill.mesh(pale,'joined');
    for(const x of [o,opened,joined])x.scale.setScalar(.0088);
    return {vessel:o,opened,joined};
  }

  const jeon=makeType(false),jo=makeType(true);
  jeon.position.set(.17,.05,.06);
  jeon.rotation.set(.129,-.136,-.048);
  jo.position.set(-3.145,.025,-.057);
  jo.rotation.set(.143,.047,.064);
  root.add(jeon,jo);
  const rim=new T.DirectionalLight(0xb7edff,.91);
  rim.position.set(-4,3,-4);
  root.add(rim);
  const proof=impression(jo,jeon);
  root.add(proof);
  const {vessel,opened,joined}=makeVessel();
  for(const item of [vessel,opened,joined])item.position.set(3.18,.02,-.12);
  const lamp=new T.DirectionalLight(0xefffff,1.26);
  lamp.position.set(-1.5,-4,-.67);lamp.name='base-light';
  const glint=new T.DirectionalLight(0xf4ffff,.33);
  glint.position.set(-3,1.36,7.92);glint.name='glint';
  root.add(vessel,opened,joined,lamp,glint);
  const exhibits=[jo,jeon,vessel,proof,opened,joined,lamp,glint];
  const views=[];
  function observe(o,label,note,relative,fov=43,at=[0,0,0],extra=[]) {
    const visible=o===root?[jo,jeon,vessel,opened]:[o,...extra];
    const world=point=>new T.Vector3(...point).applyQuaternion(o.quaternion).add(o.position).toArray();
    views.push({label,note,position:world(relative),target:world(at),fov,mode:'orbit',
      hide:exhibits.filter(e=>!visible.includes(e)).map(e=>e.name)});
  }
  observe(root,['만월대 발굴품','Finds from Manwoldae'],
    ['왼쪽부터 조 활자, 전 추정 활자, 청자 대형기입니다. 활자에 청자보다 25배 큰 배율을 적용했습니다.',
      'From left, Jo, tentative Jeon and a celadon vessel. The type is enlarged 25 times relative to the celadon.'],
    [0,.91,8.612]);
  observe(jeon,['전(嫥) 추정 활자','Tentative Jeon type'],
    ['2015년 발굴한 13.6 × 13 × 6mm 활자입니다. 닳아 끊긴 획은 일부 추정했습니다.',
      'Excavated in 2015. This sort measures 13.6 × 13 × 6 mm. Parts of the worn strokes are inferred.'],
    [.86,.376,4.583],43);
  observe(jeon,['타원형 홈','Hollow on the back'],
    ['뒷면을 둥글게 파낸 흔적이 남았습니다. 홈의 깊이는 추정한 값입니다.',
      'An oval recess survives on the back. Its depth is estimated.'],
    [-1.065,.78,-4.766]);
  observe(jo,['지게미 조(糟)','Jo, meaning lees'],
    ['2016년 공개된 12 × 11 × 6mm 활자입니다. 녹 사이로 글자가 보입니다. 뒷면은 추정했습니다.',
      'Reported in 2016. The reversed character survives under corrosion on this 12 × 11 × 6 mm sort. The back is inferred.'],
    [-.4,.342,3.93]);
  observe(vessel,['청자 대형기','Large celadon'],
    ['남은 높이 65cm, 바닥 지름 22.2cm입니다. 2020년 공개 사진에서 옅게 보이는 부분은 추정해 메웠습니다.',
      'Surviving height 65 cm, base diameter 22.2 cm. Pale areas in a photograph published in 2020 suggest the infill shown here.'],
    [2.58,.772,8.534],43,[0,0,0],[joined,lamp,glint]);
  observe(vessel,['보상당초문','Floral scroll'],
    ['2007년 사진에는 깨진 틈과 꽃을 새긴 음각이 보입니다. 일부 이음새와 보이지 않는 무늬는 추정했습니다.',
      'Photos from 2007 show missing pieces and an incised floral scroll. Parts of the joins and unseen motifs are inferred.'],
    [.141,.531,3.585],42,[0,.298,0],[opened,glint]);
  observe(vessel,['바닥의 구멍','Hole in the base'],
    ['바닥에 지름 약 4cm의 구멍이 있습니다. 단면의 두께와 안쪽 유약은 추정했습니다. 용도는 밝혀지지 않았습니다.',
      'A hole about 4 cm across pierces the base. Wall thickness and glaze runs are estimated. Its purpose is unknown.'],
    [.004,-5.875,-.035],43,[0,0,0],[opened,lamp]);
  observe(proof,['가상 인쇄','An imagined impression'],
    ['양각을 찍으면 왼쪽의 조와 오른쪽의 전 추정 글자가 바로 섭니다. 먹의 농도와 끊긴 획은 추정했습니다.',
      'An approximate ink transfer reverses the type. Jo is on the left, tentative Jeon on the right. The inking and missing strokes are inferred.'],
    [0,.16,5.774]);
  return {root,views,caption:['만월대 출토 금속활자와 청자를 사진과 기록으로 재구성했습니다.','Metal type and celadon from Manwoldae, re-created from photographs and records.']};
}
