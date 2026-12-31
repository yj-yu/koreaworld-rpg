// Original geometry from Wikimedia Commons reference views Seokguram_sukwangjeon.jpg,
// 정면에서 바라본 경주 석굴암 석굴.jpg, 소수서원 강학당.jpg and Sosuseowon.jpg.
// No embedded photographs. Estimated dimensions, paint, site orientation and evening light.
import { carveSeokguramLotus } from './lib/seokguram-lotus.mjs';
import { NodeIO } from '@gltf-transform/core';
import { weld } from '@gltf-transform/functions';
import { createHeritageBuilder, exportHeritageGlb, addBox, addQuad, addStrut, addPolyFrustum, addBlob } from './lib/heritage-park-kit.mjs';
import { PNG } from 'pngjs';
import { finishStone } from './lib/stone-grain.mjs';

const red=0x8e3428, dark=0x50281d, pine=0x33674e, jade=0x579375, gold=0xe9ac59;
const gray=0xb7afa1, pale=0xd4ccbb, shadow=0x665e51, paper=0xe6e3d4;
const tile=0x404348, ridge=0x626469, signs=[-1,1];

for(const grotto of process.argv.includes('--seokguram') ? [true] : [true,false]){
  const id=grotto?'gyeongju-seokguram':'yeongju-sosuseowon';
  const b=createHeritageBuilder({emissive:grotto?[.052,.028,.014]:[.16,.098,.053]});
  const box=(x,y,z,w,h,d,c,k=0)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,c,k,{bottom:true});
  const beam=(p,q,r,c)=>addStrut(b,p,q,r,c);
  const drum=(x,y,z,r,t,h,c,n=12)=>addPolyFrustum(b,{cx:x,cz:z,y0:y,y1:y+h,r0:r,r1:t,sides:n,hex:c,capBot:true});
  const panel=(x,y,z,w,h,c,k=0)=>addQuad(b,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,k);
  const floor=grotto?.86:1.08, base=floor-.29, head=floor+(grotto?3.02:2.64);
  const X=grotto?4.95:5.6, Z=grotto?1.87:3.45, cz=grotto?2.28:0;
  const front=cz+Z, rear=cz-Z, width=X+1.28, depth=Z+1.25;
  const columns=grotto?[-X,-1.65,1.65,X]:[-X,-2.8,0,2.8,X];
  // The downhill edge needs a skirt over the mountain DEM, beneath the dressed coping.
  const foot=X+.75, toe=front+.76;
  box(0,grotto?-4:-1,cz,foot*2,grotto?4:1,2*(Z+.72),0x908879);
  for(let side of signs){
    for(let i=0;i<10;i++)box(foot*((i+.5)/5-1),0,cz+side*(Z+.55),foot/5-.012,base-.13,.34,i%3?gray:0xaba394);
  }
  box(0,.002,cz,foot*2-.12,base-.135,2*(Z+.44),gray);
  box(0,base-.13,cz,foot*2+.08,.13,2*(Z+.76),pale);
  const tread=grotto?.31:.38, count=grotto?19:5;
  for(let i=0;i<count;i++){
    const bottom=grotto?-4.45:-1;
    box(grotto?0:2.8,bottom,toe+tread*(i+.5),grotto?7.3:1.6,base-bottom-(i+1)*(grotto?.22:.17),tread,i%2?gray:pale);
  }
  for(let i=0;i<23;i++)box(0,base+.09,cz+Z*(2*(i+.5)/23-1),X*2+.15,.2,2*Z/23-.007,i%3?0x865034:0x70422d);
  for(const s of signs)box(0,base+.07,cz+s*Z,2*X+.25,.218,.19,red);
  // The school has one enclosed end bay. Its open sliding doors wrap the veranda.
  function door(x,z,w,turn=false){
    const part=(a,y,t,d,h,c)=>box(x+(turn?t:a),floor+y,z+(turn?a:t),turn?.045:d,h,turn?d:.045,c);
    part(0,.018,0,w,head-floor-.02,pine);
    part(0,.51,.031,w-.105,head-floor-.62,paper);
    if(grotto){
      // Fine timber lattice over the recessed paper leaves. The cabinet rails
      // stand proud of the muntins and carry a pair of dark hinge straps.
      const pane=(a,y,d,h,c,offset)=>panel(x+a,floor+y,z+offset,d,h,c);
      for(let i=-3;i<=3;i++)pane(i*w*.107,.51,.014,head-floor-.62,0x638270,.061);
      for(let i=1;i<16;i++)pane(0,.51+i*(head-floor-.62)/16,w-.105,.013,0x527865,.067);
      for(const y of [.57,1.55,1.74,2.82]){
        pane(0,y,w-.032,.051,pine,.073);
        pane(0,y+.041,w-.032,.01,jade,.079);
      }
      for(const y of [.62,2.73])pane(Math.sign(x)*w*.37,y,.192,.034,0x41382d,.081);
    }
    for(let j=0;j<6;j++){
      const offset=(j-2.5)*w/6;
      if(grotto)panel(x+offset,floor+.07,z+.04,.018,.38,jade);
      else part(offset,.07,.04,.018,.38,jade);
    }
    part(0,.485,.057,w,.042,red);
    part(-w*.32,1,.064,.048,.124,0x39332e);
  }
  if(!grotto){
    box(-4.18,floor,0,2.7,head-floor,5.8,0x93503b);
    for(const s of signs){
      box(-4.19,floor+.32,s*2.94,2.01,1.61,.15,dark);
      box(-4.19,floor+.41,s*3.04,1.81,1.44,.08,0x23473b,2);
      for(let i=-8;i<=8;i++)box(-4.19+i*.103,floor+.4,s*3.10,.023,1.46,.04,jade);
      for(let i=0;i<10;i++)box(-4.19,floor+.43+i*.153,s*3.115,1.83,.024,.034,pine);
      for(let i=0;i<3;i++)for(const edge of signs){
        door(-1.4+2.8*i+edge*.94,s*2.84,.81);
        if(s>0)door(4.94,2.04*(i-1)+edge*.67,.61,true);
      }
      const stairs=s<0?1:6;
      for(let j=0;j<stairs;j++)box(s*(6.62+j*.36),-1,.98,.36,1+.79-.21*(j+1),1.42,gray);
    }
    for(const s of signs)box(s*X,base+.05,0,.2,.24,2*Z,red);
  }else{
    // Earth above the rotunda stops behind the timber vestibule.
    const mound=-5.73;
    drum(0,-2.4,mound,5.53,5.5,4,0x93897a,32);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/24,d=(i+1)*Math.PI/24;
      addPolyFrustum(b,{cz:mound,y0:1.6+9*Math.sin(a),y1:1.6+9*Math.sin(d),
        r0:5.5*Math.cos(a),r1:i===11?0:5.5*Math.cos(d),sides:32,
        hex:i<4?0x577446:i<9?0x668051:0x738e56,capTop:false,capBot:false});
    }
    box(0,floor,-.06,X*2,head-floor,.19,0x342a21);
    for(const s of signs){
      box(s*(X-.06),floor,cz,.11,head-floor,2*Z,0xd38d47);
      // Sashes sit against the outer face of the solid side wall.
      for(let j=0;j<12;j++){
        const x=s*(X+.022),z=rear+j*.3;
        addQuad(b,[x,floor+1.42,z-.035],[x,floor+1.42,z+.035],
          [x,floor+2.99,z+.035],[x,floor+2.99,z-.035],red);
      }
      box(s*X,floor+1.36,cz,.122,.13,2*Z,red);
      box(s*2.61,floor,.56,2.77,head-floor,.44,shadow);
      for(let j=0;j<5;j++)box(s*1.38,floor+j*.57,.946,.49,.564,.55,j%2?gray:0xaea18c);
    }
    for(const x of [-3.3,0,3.3])for(const s of signs)door(x+s*1.077,front-.13,.92);
    // Seen through the portal only. Shape the neck, chest and shoulders
    // with elliptical sections instead of stretching a sphere into the torso.
    const stone=0xcbc2b1;
    const oval=(x,y,z,rx,ry,rz,c=stone,sub=1)=>addBlob(b,{x,y:y+floor,z,rx,ry,rz,hex:c,shadeHex:c,sunHex:c,jit:0,sub,flattenBottom:1,skyBias:0});
    const line=(a,d,r,c)=>beam([a[0],a[1]+floor,a[2]],[d[0],d[1]+floor,d[2]],r,c);
    drum(0,floor,.62,.91,.91,.12,shadow);
    drum(0,floor+.12,.62,.84,.69,.09,gray);
    drum(0,floor+.21,.62,.63,.63,.31,0x98836a);
    drum(0,floor+.52,.62,.64,.91,.1,gray);
    drum(0,floor+.62,.62,.91,.91,.062,stone);
    for(let k=-2;k<=2;k++){
      const a=k*.59;
      drum(.62*Math.sin(a),floor+.21,.62+.62*Math.cos(a),.035,.034,.31,pale,6);
    }
    const sections=[[.81,.38,.29],[1.06,.355,.28],[1.36,.406,.31],[1.57,.468,.27],[1.68,.402,.235],[1.765,.148,.154],[1.9,.15,.15]];
    const pt=([y,w,d],k)=>[w*Math.sin(k*Math.PI/8),floor+y,.69+d*Math.cos(k*Math.PI/8)];
    for(let i=1;i<sections.length;i++)for(let k=0;k<16;k++){
      const a=sections[i-1],d=sections[i];
      addQuad(b,pt(a,k),pt(a,k+1),pt(d,k+1),pt(d,k),stone);
    }
    for(const s of signs){
      oval(s*.335,.835,.82,.473,.162,.34,stone,2);
      oval(s*.43,1.343,.71,.128,.323,.155);
      oval(s*.211,2.026,.685,.046,.146,.071);
    }
    oval(0,2.054,.695,.226,.278,.232,0xd5cbb9,2);
    oval(0,2.222,.666,.24,.174,.223,0x999184);
    oval(0,2.389,.669,.071,.054,.089);
    for(const s of signs){
      oval(.088*s,2.045,.895,.065,.018,.024,0xbd9e78);
      line([s*.032,2.05,.923],[s*.092,2.039,.92],.008,shadow);
      line([s*.092,2.039,.92],[s*.143,2.057,.896],.008,shadow);
      line([s*.029,2.094,.925],[s*.111,2.114,.892],.012,0x947753);
      line([s*.111,2.114,.892],[s*.162,2.098,.852],.009,0x947753);
    }
    oval(0,2.01,.921,.028,.072,.032);
    oval(0,1.963,.928,.045,.026,.036);
    oval(0,1.91,.9,.064,.01,.013,0x745741);
    oval(0,1.894,.895,.054,.013,.01);
    oval(-.445,1.103,.89,.101,.139,.227);
    oval(-.45,.95,1.077,.077,.162,.083);
    oval(.295,1.085,.856,.219,.131,.158);
    oval(.121,1.019,.977,.177,.072,.116);
    for(let k=0;k<4;k++)line([-.49+k*.026,.868,1.149],[-.5+k*.03,.74+.013*Math.abs(k-1),1.119],.014,stone);
    // The robe crosses the chest onto the left shoulder. Follow the actual
    // torso profile right out to the side seam, leaving the right shoulder bare.
    for(let k=0;k<5;k++){
      const fold=t=>{
        const y=1.125+.069*k+.69*(t+.24)**2;
        const i=sections.findIndex(section=>section[0]>=y);
        const lo=sections[i-1],hi=sections[i],u=(y-lo[0])/(hi[0]-lo[0]);
        const width=lo[1]+u*(hi[1]-lo[1]),depth=lo[2]+u*(hi[2]-lo[2]);
        return [t*width/.4,y,.69+depth*Math.sqrt(1-(t/.4)**2)];
      };
      for(let j=-5;j<5;j++)line(fold(j*.08),fold((j+1)*.08),.014,0xb3a997);
    }
    panel(0,floor+.55,.047,2.38,2.44,0x503e2d,2);
    carveSeokguramLotus(b,floor);
    for(const s of signs){
      drum(s*1.074,floor,1.43,.17,.17,2.47,gray);
      for(const y of [.11,1.14,2.25])drum(s*1.074,floor+y,1.43,.208,.206,.136,pale);
      box(s*1.084,floor+2.391,1.43,.5,.32,.47,gray);
    }
    for(let i=-8;i<8;i++){
      const arch=k=>[k*.14,2.873-.246*(k/8)**2,1.41];
      line(arch(i),arch(i+1),.166,pale);
    }
  }
  // Stone shoes, tapered round posts, interlocking bracket arms and painted end grain.
  for(const x of columns)for(const z of [rear,front,...(Math.abs(x)===X?[cz-Z/3,cz+Z/3]:[])]){
    if(grotto){
      // Open the hidden joints where the post meets the shoe and capital.
      addPolyFrustum(b,{cx:x,cz:z,y0:base,y1:base+.25,r0:.27,r1:.222,sides:12,hex:gray});
      addPolyFrustum(b,{cx:x,cz:z,y0:base+.25,y1:head+.01,r0:.192,r1:.158,sides:12,hex:red,capTop:false});
    }else{
      drum(x,base,z,.27,.222,.25,gray);
      drum(x,base+.25,z,.192,.158,head-base-.24,red);
    }
    for(let j=0;j<3;j++){
      box(x,head+.185*j,z,.37+.315*j,.175,.38+.282*j,j===1?red:pine);
      for(const s of signs)box(x+s*(.123+.151*j),head+.185*j+.033,z,.071,.105,.41+.28*j,jade);
    }
  }
  for(const s of signs){
    for(let k=0;k<4;k++){
      const y=head-.077+k*.13,c=[red,pine,red,jade][k];
      box(0,y,cz+s*Z,2*X+.35,.129,.28,c);
      box(s*X,y,cz,.28,.129,2*Z,c);
    }
    for(let i=-12;i<=12;i++){
      const x=i*X/13;
      panel(x,head+.082,cz+s*Z+s*.146,.21,.075,gold);
    }
  }
  box(0,head+.45,cz,2*X+.55,.22,2*Z+.55,dark);
  // The grotto has full gable ends. The lecture hall's hip slopes terminate
  // below the raised gables. Trace tile seams down the swept surface.
  const eave=head+.91, peak=grotto?7.38:7.78, span=grotto?width:4.34;
  const slope=(x,t)=>eave+.62*(x/width)**4+(peak-eave+.195*(x/span)**2-.62*(x/width)**4)*(1-t)**1.55;
  const length=t=>span+(width-span)*Math.max(0,(t-.5)*2);
  const lower=(p,d)=>[p[0],p[1]-d,p[2]];
  for(const s of signs){
    // Close the soffit between the ceiling and the upturned eaves.
    for(let j=-12;j<12;j++){
      const lip=k=>[width*k/12,slope(width*k/12,1)-.235,cz+s*depth];
      const inner=k=>[(X+.25)*k/12,head+.59,cz+s*(Z+.25)];
      addQuad(b,lip(j),lip(j+1),inner(j+1),inner(j),0x265541);
    }
    const sideY=slope(width,1)-.2;
    addQuad(b,[s*width,sideY,cz-depth],[s*width,sideY,cz+depth],
      [s*(X+.25),head+.59,cz+Z+.25],[s*(X+.25),head+.59,cz-Z-.25],pine);
    for(let i=-10;i<=10;i++){
      beam([s*width,sideY-.05,cz+i*depth/10],[s*(X+.23),head+.51,cz+i*(Z+.23)/10],.065,jade);
    }
    const point=(u,t)=>[u*length(t),slope(u*length(t),t),cz+s*t*depth];
    for(let i=-12;i<12;i++){
      for(let k=0;k<6;k++){
        const a=point(i/12,k/6),d=point((i+1)/12,k/6),e=point((i+1)/12,(k+1)/6),f=point(i/12,(k+1)/6);
        addQuad(b,a,d,e,f,i%3?tile:0x44494d);
        if(k===5){
          addQuad(b,f,e,lower(e,.235),lower(f,.235),0x9d8e78);
          addQuad(b,lower(f,.235),lower(e,.235),lower(d,.19),lower(a,.19),pine);
        }
      }
    }
    for(let i=-23;i<=23;i++){
      for(let j=0;j<6;j++){
        const a=point(i/23,j/6),d=point(i/23,(j+1)/6);
        const raised=p=>[p[0],p[1]+.046,p[2]];
        const cap=p=>[p[0]-.062,p[1],p[2]];
        const edge=p=>[p[0]+.062,p[1],p[2]];
        addQuad(b,cap(a),cap(d),raised(d),raised(a),ridge);
        addQuad(b,raised(a),raised(d),edge(d),edge(a),0x50545a);
      }
      const t=point(i/23,1);
      beam(lower(t,.07),[t[0],t[1]-.07,t[2]+s*.061],.109,tile);
      if(i%2===0){
        beam(lower(t,.3),lower(point(i/23,.66),.45),.094,i%4?pine:jade);
        beam(lower(t,.3),[t[0],t[1]-.30,t[2]+s*.042],.054,gold);
      }
    }
    for(let j=0;j<6;j++){
      const t=j/6,u=(j+1)/6;
      if(grotto||j<3){
        const a=point(1,t),d=point(1,u);
        for(const side of signs){
          const x=side*span;
          addQuad(b,[x,a[1],a[2]],[x,d[1],d[2]],[x,head+.47,d[2]],[x,head+.47,a[2]],red);
          beam([x,a[1]+.04,a[2]],[x,d[1]+.04,d[2]],.127,tile);
        }
      }
    }
    if(!grotto){
      const hip=(u,t)=>[s*length(t),slope(length(t),t),cz+u*t*depth];
      for(let k=3;k<6;k++){
        const t=k/6,d=(k+1)/6;
        addQuad(b,hip(-1,t),hip(1,t),hip(1,d),hip(-1,d),tile);
        for(let i=-19;i<=19;i++){
          const a=hip(i/19,t),e=hip(i/19,d);
          addQuad(b,[a[0],a[1],a[2]-.06],[e[0],e[1],e[2]-.06],lower(e,-.06),lower(a,-.06),ridge);
        }
        for(const v of signs)beam(hip(v,t),hip(v,d),.151,tile);
      }
      addQuad(b,hip(-1,1),hip(1,1),lower(hip(1,1),.22),lower(hip(-1,1),.22),pine);
    }
  }
  for(let j=-8;j<8;j++){
    const spine=i=>[span*i/8,slope(span*i/8,0)+.078,cz];
    beam(spine(j),spine(j+1),.15,tile);
  }
  const outPath='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath});
  const io=new NodeIO(),doc=await io.read(outPath);

  const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const pos=prim.getAttribute('POSITION'),normal=prim.getAttribute('NORMAL'),color=prim.getAttribute('COLOR_0');
  // Each polygon has its own constant paint colour. Keep a row of
  // progressively brighter samples per colour to retain the dancheong at dusk.
  const palette=new Map(),png=new PNG({width:64,height:128});
  const uv=doc.createAccessor().setBuffer(doc.getRoot().listBuffers()[0]).setType('VEC2').setArray(new Float32Array(2*pos.getCount()));
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]),rgb=color.getElement(i,[]);
    const key=rgb.map(v=>Math.round(v*64)).join(',');
    if(!palette.has(key)){
      const row=palette.size;
      if(row>=128) throw Error('Night palette overflow');
      palette.set(key,row);
      for(let u=0;u<64;u++){
        const paint=rgb.map(v=>Math.round(255*(v*u/63)**.4545));
        png.data.set([...paint,255],4*(64*row+u));
      }
    }
    const [,ny,nz]=normal.getElement(i,[]);
    const indirect=grotto && Math.abs(x)<1.24 && z>.05 && z<1.7?.91:y>eave-.19?.057:y<base?.09:.34+.38*Math.exp(-((Math.abs(x)-1.6)**2)/3);
    const wash=indirect*(z<rear && !grotto?.39:1)*Math.max(.26,.69+.26*ny+.19*nz);
    uv.setElement(i,[(.5+63*wash)/64,(palette.get(key)+.5)/128]);
  }
  prim.setAttribute('TEXCOORD_0',uv);
  const tex=doc.createTexture('Eave and doorway wash').setImage(PNG.sync.write(png)).setMimeType('image/png');
  const mat=prim.getMaterial().setEmissiveTexture(tex).setEmissiveFactor([.46,.335,.208]);
  mat.getEmissiveTextureInfo().setMinFilter(9729);
  finishStone(doc);
  const grain=prim.getAttribute('TEXCOORD_1');
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]);
    const sanctuaryStone=grotto && Math.abs(x)<1.28 && z<1.69 && z>.045 && y>=floor;
    if(!sanctuaryStone && y>base+.02 && y<eave-.18 && z>rear-.8){
      // The paper and painted timber do not share the masonry's flecks.
      grain.setElement(i,[.501,.501]);
    }
  }
  uv.setArray(Uint16Array.from(uv.getArray(),v=>Math.round(v*65535))).setNormalized(true);
  for(const mesh of doc.getRoot().listMeshes()){
    const rgb=mesh.listPrimitives()[0].getAttribute('COLOR_0');
    rgb.setArray(Uint8Array.from(rgb.getArray(),v=>Math.round(v*255))).setNormalized(true);
  }
  await doc.transform(weld());
  await io.write(outPath,doc);
  console.log(id,stats);
}
