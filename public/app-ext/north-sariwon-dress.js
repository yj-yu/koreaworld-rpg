// Folk dress display beside the exhibition court in Sariwon. The
// exhibition paving belongs to the existing folkstreet model. Keep both
// stair paths, the central crossing and the entrance gate unobstructed.
import { footprint, workshop } from './north-display-kit.js';
import { rod } from './north-moorings.js';

const {PI,max,min,floor,round,hypot,sin,cos,abs}=Math;
const blank=[502,9,0,0],block=[5,5,143,67],coping=[5,82,143,40];
const silk=[159,6,85,115],brocade=[254,5,112,31],peony=[255,46,111,76];
const stripe=[378,5,104,54],weave=[378,70,104,51];
const slate=0x625f59,stone=0xd9c8ad,white=0xffffff,iron=0x454138;
const wood=0x8c6648,brass=0xc9a15e,pearl=0xfff7df,ink=0x292633;
const jade=0x189375,pink=0xe0598e,red=0xb72d41,lemon=0xefbd35;
const blue=0x2e4693,sky=0x43acb6,plum=0x613658,maroon=0x76233c;
const sides=[-1,1];

function* cloth(T){
  const data=new Uint8Array(512*128*4).fill(255);
  const noise=(i,j)=>((i*41+j*37+i*j*89+9137)%151-75)/75;
  function paint([x,y,w,h],fn){
    for(let i=-3;i<=w+3;i++)for(let j=-3;j<=h+3;j++){
      const u=max(0,min(w,i))/w,v=max(0,min(h,j))/h;
      const values=fn(u,v,i,j),index=((127-y-j)*512+x+i)*4;
      for(let k=0;k<3;k++)data[index+k]=max(0,min(255,round(values[k])));
    }
  }
  for(const tile of [block,coping]){
    paint(tile,(u,v,i,j)=>{
      const d=min(u,1-u,v*.5,(1-v)*.5);
      const n=noise(i,j),a=sin(3*u+v)*6+cos(43*u+5*v)*3;
      const chip=d<.017+n*.008;
      const t=2*n+7*cos(i*4.78+j*3.24+n)*sin(j*1.03);
      const k=chip&&v>.19?-.29:chip ? .05:d<.025?-.09:0;
      const m=a+t+8*noise(floor(i/4),floor(j/3))+k*190;
      return tile===block?[219+m,206+m,181+m]:[210+m,196+m,168+m];
    });
    yield;
  }
  // Plain silk and a small jacquard repeat. Keep the grain close
  // enough that mipmaps smooth it out when viewed from the gate.
  const grain=(i,j)=>6*noise(i,j)+4*cos(i*2.93)+5*cos(j*2.93);
  for(const tile of [silk,weave]){
    paint(tile,(u,v,i,j)=>{
      const x=u*3,y=v*6;
      const a=x-round(x),b=y-round(y),l=hypot(a,b);
      const k=grain(i,j)+4*cos(17*u-6*v)+4*sin(13*u+33*v);
      const d=abs(abs(a)+abs(b)-.5)<.042;
      const f=l<.25+.076*sin(5*Math.atan2(b,a))&&l>.102;
      const t=242+k-(tile===silk&&(d||f)?23:0);
      return [t,t,t+(d?-10:0)];
    });
    yield;
  }
  const silkBands=[0xd3435a,0xf9b13f,0x409c7c,0x6351a7,0xf4ba37,0xe5588a,0x2b7582];
  paint(stripe,(u,v,i,j)=>{
    const c=silkBands[min(6,floor(u*7))],l=abs(7*u-round(7*u));
    const t=grain(i,j)+(l<.043?-23:0)+13*sin(4*v);
    return [(c>>16)+t,(c>>8&255)+t,(c&255)+t];
  });
  yield;
  paint(brocade,(u,v,i,j)=>{
    const x=u*6-round(u*6),y=v-.5,t=grain(i,j);
    const r=hypot(x,y);
    const l=r<.32+.088*cos(6*Math.atan2(x,y));
    const light=abs(y)>.438||abs(abs(x)+abs(y)-.492)<.04||l;
    return light?[224+t,180+t,92+t]:[100+t,44+t,43+t];
  });
  paint(peony,(u,v,i,j)=>{
    const x=2.4*u-.336,y=2*v+.26;
    const a=x-round(x),b=y-round(y),t=grain(i,j);
    const r=hypot(a,b),p=Math.atan2(b,a);
    if(r<.067)return [245+t,193+t,83+t];
    if(r<.242+.073*cos(5*p))return [255+t,128+t+68*r,155+t];
    if(hypot(a-.29,b+.24)<.108||abs(b+.751*a)<.026)return [96+t,149+t,95+t];
    return [142+t,57+t,78+t];
  });
  const map=new T.DataTexture(data,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

function* stoneWall(kit){
  const {face}=kit;
  function box(u,y,v,w,h,d,tint,tile){
    const a=u-w/2,b=u+w/2,l=y-h/2,t=y+h/2,f=v+d/2,r=v-d/2;
    const A=[a,l,f],B=[b,l,f],C=[b,t,f],D=[a,t,f];
    const E=[a,l,r],F=[b,l,r],G=[b,t,r],H=[a,t,r];
    face(A,B,C,D,tint,tile,.88);
    face(F,E,H,G,tint,tile,.88);
    face(B,F,G,C,tint,tile,.8);
    face(E,A,D,H,tint,tile,.8);
    face(D,C,G,H,tile===coping?stone:0xac9c83);
    face(E,F,B,A,slate);
  }
  const end=5.576,len=2*end;
  box(0,1.072,0,len,2.312,.338,slate);
  box(0,.086,.011,len+.117,.249,.475,white,coping);
  for(let i=0;i<5;i++){
    const y=.401+.39*i;
    for(let j=0;j<10+(i%2);j++){
      const l=-end+len*max(0,j-(i%2)*.5)/10,r=-end+len*min(10,j+1-(i%2)*.5)/10;
      const tint=[white,0xf4f5f5,0xf4eeef,0xf6f8fb,0xfffdf2][(i*31+j*37+i*j)%5];
      box((l+r)/2,y,0,r-l-.016,.376,.382+.007*sin(i*74+j*12),tint,block);
    }
    yield;
  }
  for(let i=0;i<16;i++){
    const u=((i+.5)/16-.5)*len;
    box(u,2.214,0,len/16-.01,.132,.458,white,coping);
  }
  // Paired merlons with shallow sunken diamonds on the faces.
  for(let i=0;i<11;i++){
    const x=(i-5)*1.033;
    box(x,2.437,0,.751,.334,.397,0xf9f4ed,block);
    box(x,2.614,0,.772,.068,.438,white,coping);
    for(const k of sides){
      const mid=x+k*.183;
      const point=(i,h=0)=>[mid+.158*cos(i*PI*.5),2.439+.116*sin(i*PI*.5),.201+h];
      const inset=(i,h=0)=>[mid+.119*cos(i*PI*.5),2.439+.078*sin(i*PI*.5),.208+h];
      for(let i=0;i<4;i++){
        face(point(i),point(i+1),inset(i+1),inset(i),0xb7a686);
        face(inset(i),inset(i+1),inset(i+1,.012),inset(i,.012),stone);
      }
      face(inset(0,.012),inset(1,.012),inset(2,.012),inset(3,.012),0xdbc8ac);
    }
    if(i%4===3)yield;
  }
}

const dresses=[
  // Top, skirt, trim, bow, lower edge, stripes, embroidered band.
  [lemon,red,blue,pink,.583,true,brocade],
  [sky,blue,0x708dd7,plum,.337,false,null],
  [jade,0xc94457,maroon,pearl,.408,false,peony],
  [pink,0xffd9bc,maroon,ink,.475,true,brocade],
  [0xf6e4da,pink,plum,jade,.527,false,peony],
  [0x7bb1c4,0x444181,sky,red,.39,false,brocade],
  [0xaa2841,0xe1444f,lemon,pearl,.362,false,brocade],
  [0x94bb58,0x29a76a,red,plum,.489,true,peony],
  [0x8e4481,0xe985ab,plum,pearl,.361,false,brocade],
  [0xf6be38,blue,0xc43647,red,.414,true,null]
];

function hanger(kit){
  const line=(a,b,c,d,r=.012)=>rod(kit,[a,b,.376],[c,d,.376],r,wood);
  for(const k of sides)line(0,2.017,.279*k,1.924);
  line(-.279,1.924,.279,1.924,.009);
  rod(kit,[0,2.115,.159],[0,2.115,.411],.015,iron);
  kit.box(0,2.115,.415,.046,.047,.029,brass);
  for(let j=0;j<6;j++){
    const a=PI*j/6,b=PI*(j+1)/6;
    rod(kit,[.029*cos(a),2.112+.029*sin(a),.376],[.029*cos(b),2.112+.029*sin(b),.376],.006,iron);
  }
  rod(kit,[-.029,2.112,.376],[0,2.064,.376],.006,iron);
  rod(kit,[0,2.064,.376],[0,2.013,.376],.006,iron);
}

// Each fold widens from the gathered waistband. Cut the woven panels
// along those same pleats so the patterned lower band wraps the hem.
function chima(kit,[,main,edge,,hem,,band],n){
  const {face}=kit,steps=28;
  const width=.277+.017*(n%4)+.027*sin(n*2);
  const rise=.114+.017*(n%3);
  const rows=[hem,hem+.038,hem+rise,hem+rise+.014,1.156,1.557,1.682];
  const panel=(i,j,front)=>{
    const t=i/steps*2-1;
    const y=rows[j],f=(y-hem)/(1.682-hem),w=width*(1-f)+.144*f;
    const ripple=.011*cos(PI*i)+.004*cos(1.3*i+n);
    const lift=(.037*t*t+ripple+.022*sin(6*t+n))*(1-f);
    const u=w*t+(.009*sin(n+t)+.019*cos(9*n))*(1-f);
    const z=.376+front*(.022+(1-t*t)*(.028+ripple-.023*f)+ripple*(1-.39*f));
    return [u,y+lift,z];
  };
  for(const k of sides){
    const count=k===1?steps:steps/2;
    for(let i=0;i<count;i++){
      const p=(off,row)=>panel((i+off)*steps/count,row,k);
      for(let j=0;j<rows.length-1;j++){
        const tile=j===1&&band?band:j===0||j===2?weave:silk;
        const [x,y,w,h]=tile,repeats=tile===silk?2:1;
        const u=i*repeats%count/count;
        const uv=[x+w*u,y,w*repeats/count,h];
        const tint=j===1&&band?white:j<=2?edge:main;
        if(k===1)face(p(0,j),p(1,j),p(1,j+1),p(0,j+1),tint,uv,.881);
        else face(p(1,j),p(0,j),p(0,j+1),p(1,j+1),tint,uv,.763);
      }
    }
  }
  for(const i of [0,steps])for(let j=0;j<6;j++){
    const a=j=>panel(i,j,1),b=j=>panel(i,j,-1);
    face(a(j),a(j+1),b(j+1),b(j),j<=2?edge:main);
  }
  // Thin dark return at the lower edge. The hollow is open below.
  for(let i=0;i<steps;i++){
    const turn=u=>{
      const [x,y,z]=panel(u,0,1);return [x,y+.006,z-.019];
    };
    face(panel(i,0,1),turn(i),turn(i+1),panel(i+1,0,1),edge,null,.656);
  }
}

// Dropped sleeves with scalloped lower seams, short cuffs, dongjeong
// and a crossed band. The multicoloured sleeves use a separate silk.
function jeogori(kit,[main,,edge,bow,,saekdong],n,coat){
  const {face}=kit;
  // Some of the sleeve's corners turn more sharply than the cuff.
  // Keep UV continuity along the diagonal while lighting each half.
  function panel(a,b,c,d,col,[x,y,w,h],shade=1){
    face(a,b,c,null,col,[x,y,w,h],shade);
    face(c,d,a,null,col,[x+w,y+h,-w,-h],shade);
  }
  const length=[.384,.683,.554,.503,.452,.627,.692,.419,.584,.45][n];
  for(const k of sides){
    const drop=length+.031*sin(9*n+k),flare=.094+.043*cos(2*n+.5*k);
    const step=i=>{
      const t=i/8;
      const a=.162+.058*t+.025*t*t+.013*sin(2*PI*t);
      const b=.156+.174*t*(2-t)+flare*t;
      const high=1.974-.094*t-(drop-.094)*t*t;
      const low=1.753-(drop-.221+flare*.65)*t;
      return [[k*a,low],[k*b,high]];
    };
    const fabric=(i,top,side)=>{
      const [x,y]=step(i)[top];
      return [x,y,.376+side*(.031+.004*sin(n+4.127*i)+.003*top)];
    };
    for(let i=0;i<8;i++){
      const m=i===7?edge:saekdong?white:main;
      const [x,y,w,h]=saekdong&&i!==7?stripe:weave;
      const uv=i===7?weave:[x+w*i/7,y,w/7,h];
      const a=(off,top)=>fabric(i+off,top,1),b=(off,top)=>fabric(i+off,top,-1);
      panel(a(0,0),a(1,0),a(1,1),a(0,1),m,uv,.874);
      panel(b(1,0),b(0,0),b(0,1),b(1,1),m,uv,.783);
      for(const j of [0,1])face(a(0,j),b(0,j),b(1,j),a(1,j),main);
      if(i===7)face(a(1,0),a(1,1),b(1,1),b(1,0),edge);
    }
  }
  const segment=(i,j,sign)=>{
    const t=i*.25-1,r=(1-t*t);
    const y=[1.541,1.577,1.814,1.997][j]+(j===3?-.033*t*t:-.016*r);
    const w=[.194,.195,.182,.182][j];
    return [w*t,y,.376+sign*(.047+.027*r+.004*sin(3*i))];
  };
  for(const k of sides)for(let i=0;i<8;i++){
    const p=(a,b)=>segment(i+a,b,k);
    for(let j=0;j<3;j++){
      const [x,y,w,h]=j===0?weave:silk;
      face(p(0,j),p(1,j),p(1,j+1),p(0,j+1),j===0?edge:main,[x+w*i/8,y,w/8,h],.905);
    }
    if(k===1)for(const j of [0,3]){
      face(p(0,j),segment(i,j,-1),segment(i+1,j,-1),p(1,j),main);
    }
  }
  for(const i of [0,8])for(let j=0;j<3;j++){
    const a=(h,t)=>segment(i,j+h,t);
    face(a(0,1),a(0,-1),a(1,-1),a(1,1),j===0?edge:main);
  }
  face([.009,1.814,.457],[.067,2.002,.452],[-.065,2.002,.452],null,pearl);
  function band(x,y,u,v,w,z,col){
    const length=hypot(x-u,y-v),a=(y-v)*w/length,b=(u-x)*w/length;
    const A=[x-a,y-b,z],B=[u-a,v-b,z],C=[u+a,v+b,z],D=[x+a,y+b,z];
    face(A,B,C,D,col,weave,.867);
    const under=([q,r])=>[q,r,.427];
    for(const [l,h] of [[A,B],[B,C],[C,D],[D,A]])face(l,h,under(h),under(l),col,null,.854);
  }
  band(.081,1.994,.012,1.804,.024,.459,edge);
  band(.063,2.005,-.01,1.815,.01,.461,pearl);
  band(-.081,1.994,.095,1.71,.028,.464,edge);
  band(-.061,2.007,.063,1.807,.01,.466,pearl);

  if(coat)return;
  // One long tie, one short, and the open horizontal loop.
  for(const k of sides){
    const point=(i,j)=>{
      const t=i/6;
      const x=.074+.031*k+.031*t*k+t*.024*sin(n+4*t);
      return [x+j*.024,1.744-t*(k===1?.385:.507)+.009*j*t,
        .473+.012*cos(9*t+n)+.012*t];
    };
    for(let i=0;i<6;i++)face(point(i,-1),point(i,1),point(i+1,1),point(i+1,-1),bow,weave,.933);
  }
  const loop=(j,k)=>{
    const a=PI*2*j/12,r=1+.149*k;
    return [.003+.088*r*cos(a),1.748+.022*k+.022*sin(a),.501+.022*sin(a)];
  };
  for(let i=0;i<12;i++)panel(loop(i,-1),loop(i+1,-1),loop(i+1,1),loop(i,1),bow,blank);
  kit.box(.078,1.739,.494,.061,.055,.068,bow,weave);
}

// Two long outer garments, open at the front with a contrasting panel
// over an inner robe. Follow the upper coat's two side seams.
function durumagi(kit,[main,inner,edge,sash,hem]){
  const {face}=kit;
  const levels=[hem,hem+.076,1.111,1.434,1.552,1.69];
  const point=(i,j,k)=>{
    const t=i/12-1,r=(levels[j]-hem)/(1.69-hem);
    const w=.273-.096*r,d=.033+.013*(1-t*t)+.007*cos(1.4*i);
    return [w*t,levels[j]-.015*cos(4*t)*(1-r),.376+k*d];
  };
  for(const k of sides)for(let i=0;i<24;i++)for(let j=0;j<5;j++){
    const tile=j===3?weave:silk;
    const shade=i===3||i===20?edge:i<3||i>=21||k===-1?main:inner;
    const col=j===3?sash:j===0?main:shade;
    const [x,y,w,h]=tile;
    const p=(a,b)=>point(i+a,j+b,k);
    face(p(0,0),p(1,0),p(1,1),p(0,1),col,[x+w*(i%12)/12,y,w/12,h],.831);
  }
  for(const i of [0,24])for(let j=0;j<5;j++){
    const p=(a,k)=>point(i,j+a,k);
    face(p(0,1),p(0,-1),p(1,-1),p(1,1),main);
  }
  for(let i=0;i<24;i++){
    const p=(a,k)=>point(i+a,0,k);
    face(p(0,1),p(1,1),p(1,-1),p(0,-1),edge);
  }
  kit.box(.115,1.5,.428,.063,.08,.072,sash,weave);
  for(const k of sides){
    const p=(a,j)=>[.123+j*.02+a*.147*k,1.51-a*(k>0?.267:.45),.463-a*.025];
    for(let i=0;i<4;i++){
      const a=i*.25,b=a+.25;
      face(p(a,-1),p(a,1),p(b,1),p(b,-1),sash,weave);
    }
  }
}

// A broad-brimmed black hat on its own peg above the coat. Its thin
// rim, woven crown, band and cord sit on separate planes.
function gat(kit){
  const y=2.365,black=0x27252a,sheen=0x3b363a,brim=0x343034;
  rod(kit,[0,y,.169],[0,y,.35],.019,iron);
  const profile=[[.083,-.021],[.211,0],[.213,.011],[.096,.009],
    [.094,.018],[.097,.049],[.092,.054],[.081,.173],[.079,.184]];
  const cols=[black,sheen,brim,black,ink,sheen,black,brim];
  const turn=(i,j)=>{
    const [r,z]=profile[j],a=i*PI/14,v=r*sin(a);
    return [r*cos(a),y+.977*v+.212*z,.338-.212*v+.977*z];
  };
  for(let i=0;i<28;i++){
    for(let j=0;j<8;j++){
      const p=(a,b)=>turn(i+a,j+b);
      kit.face(p(0,0),p(1,0),p(1,1),p(0,1),cols[j],weave,.827);
    }
    kit.face([0,y+.039,.5178],turn(i,8),turn(i+1,8),null,black);
  }
  for(const k of sides){
    const pt=i=>[k*(.089+.051*sin(i*.716)),y-.026-.034*i,.392+.028*sin(i*.43)];
    for(let i=0;i<8;i++)rod(kit,pt(i),pt(i+1),.004,i%2?black:sheen);
  }
}

export function createScenery({T,scene,collider,sites:[site]}){
  const {x,z,y,angle}=site;
  const bounds=[footprint(site,5.635,-.232,.539,2.648)];
  let mesh,cut,gone=false,displayed;
  function watch(hour){
    if(!mesh)return;
    const game=globalThis.__game,wx=game?.weather?.mode,h=hour??game?.clockH?.()??12;
    const open=h>=9&&h<18&&wx!=='storm'&&wx!=='rain'&&wx!=='snow';
    if(displayed===open)return;
    displayed=open;
    mesh.geometry.setDrawRange(0,open?mesh.geometry.index.count:cut);
  }
  function* build(){
    const kit=workshop(T,128,blank);
    yield* stoneWall(kit);
    const split=kit.count;
    for(const [i,outfit] of dresses.entries()){
      const a=2.73*sin(i*2.944+1.114),r=a*PI/180;
      kit.place((4.5-i)*1.04+.376*sin(r),-.041*(i%5),0,a);
      hanger(kit);
      const robe=i===1||i===6;
      if(robe){durumagi(kit,outfit);gat(kit);}
      else chima(kit,outfit,i);
      yield;
      jeogori(kit,outfit,i,robe);
      yield;
    }
    const map=yield* cloth(T);
    const geo=kit.finish();
    cut=geo.index.array.indexOf(split);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Sariwon courtyard dress';
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*PI/180;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    watch();
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    globalThis.__koopRest?.discard(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
