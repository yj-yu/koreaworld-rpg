// Pyongyang post boxes. The side door, folded chute, paint and museum
// number follow the detail photograph in docs/NORTH_PHOTOS.md#post-boxes.
import { workshop, footprint } from './north-display-kit.js';

const blue=0x11619a, lip=0x377cad, deep=0x154e77, pale=0xeeeae1;
const edge=0x13334a, inner=0x091623, zinc=0x96a9ae;
const tau=2*Math.PI;

// Thin strips of paint on the enamel. Use plain faces so the Hangul
// stays the same when a device does not have a Korean font.
function brush(face,to,width){
  return (path,w=width,col=pale)=>{
    for(let i=2;i<path.length;i+=2){
      const a=path[i-2],b=path[i-1],c=path[i],d=path[i+1];
      const k=.5*w/Math.hypot(c-a,d-b),u=(c-a)*k,v=(d-b)*k;
      face(to(a-u+v,b-v-u),to(c+u+v,d+v-u),to(c+u-v,d+v+u),to(a-u-v,b-v+u),col);
    }
  };
}
function address({face,front},museum){
  const z=.358, y=1.254;
  const white=(x,v,w,h)=>front(x,y+v,z,w,h,pale);
  // 우. Rounded corners on the upper loop, square ends on the lower bar.
  const p=(i,r)=>{
    const a=i*tau/20,c=Math.cos(a),s=Math.sin(a);
    return [-.078+c*r+(c>=0?.028:-.028),y+.029+s*r,z];
  };
  for(let i=0;i<20;i++)face(p(i,.025),p(i+1,.025),p(i+1,.009),p(i,.009),pale);
  white(-.078,-.014,.104,.016);white(-.078,-.037,.021,.031);
  // 편
  for(const v of [.045,.002])white(.052,v,.061,.016);
  for(const x of [.039,.065])white(x,.024,.014,.029);
  for(const v of [.035,.012])white(.103,v,.022,.013);
  white(.122,.021,.017,.066);
  white(.038,-.031,.016,.024);white(.079,-.046,.098,.015);
  if(!museum)return;
  // Only the photographed box carries a known number, 25.
  const numeral=brush(face,(x,h)=>[x,1.064+h,z],.010);
  numeral([-.065,.023,-.061,.034,-.054,.038,-.034,.038,-.025,.032,-.022,.024,
    -.022,.014,-.027,.006,-.056,-.014,-.062,-.022,-.064,-.038,-.020,-.038]);
  numeral([.064,.038,.024,.038,.023,.005,.051,.008,.061,.003,.065,-.009,.065,-.024,
    .060,-.034,.051,-.038,.034,-.038,.026,-.034,.021,-.026]);
}
function hours({face}){
  // Read from the left, across the side toward the mouth. The three
  // lines in the photograph are 수집시간, 3시~4시 and 10시~11시.
  function pen(z,y,w=.105){
    return brush(face,(u,v)=>[-.262,y+.038*v,z+.025*u],w);
  }
  let k=pen(.085,1.421);
  k([.46,.94,.37,.77,.09,.59]);k([.43,.81,.78,.6]);k([.04,.42,.87,.45]);k([.47,.42,.45,.06]);
  k=pen(.122,1.421);
  k([.08,.91,.56,.94,.29,.71,.06,.61]);k([.36,.8,.61,.66]);k([.84,.96,.84,.6]);
  k([.21,.45,.22,.05,.78,.07,.78,.46]);k([.23,.26,.78,.28]);
  function si(z,y){
    const h=pen(z,y);
    h([.36,.88,.27,.57,.03,.27]);h([.30,.65,.62,.31]);h([.85,.97,.84,.08]);
  }
  si(.159,1.421);
  k=pen(.196,1.421);
  k([.04,.9,.51,.93,.41,.53]);k([.77,.97,.77,.41]);k([.77,.72,1,.76]);k([.22,.39,.21,.05,.85,.08]);
  for(const [y,ten] of [[1.359,false],[1.298,true]]){
    if(ten){
      pen(.089,y)([.09,.78,.30,.93,.30,.1]);
      pen(.104,y)([.30,.94,.12,.87,.07,.68,.07,.31,.14,.14,.31,.11,.48,.18,.54,.37,.54,.73,.47,.90,.30,.94]);
      for(const z of [.204,.219])pen(z,y)([.1,.81,.29,.94,.29,.11]);
    }else{
      pen(.104,y)([.06,.88,.31,.94,.53,.88,.55,.73,.4,.55,.2,.54,.44,.53,.59,.39,.55,.19,.31,.1,.05,.17]);
      pen(.212,y)([.50,.09,.50,.93,-.04,.36,.75,.37]);
    }
    si(.132,y);si(.242,y);
    pen(.168,y)([.02,.46,.25,.54,.61,.43,.94,.50],.078);
  }
}

function hatch({face,box}){
  // The collection door is on the left side, below the hours.
  box(-.262,1.055,.176,.005,.242,.233,edge);
  box(-.266,1.055,.176,.005,.235,.225,blue);
  for(const y of [.965,1.145]){
    box(-.270,y,.291,.013,.04,.008,deep);
    box(-.274,y+.008,.291,.005,.012,.006,lip);
  }
  const at=(x,r,i)=>[x,1.057+r*Math.sin(i*tau/16),.102+r*Math.cos(i*tau/16)];
  const rings=[[-.268,.030,deep],[-.272,.028,lip],[-.276,.022,edge],[-.276,.015,zinc],[-.278,.013,zinc]];
  for(let j=1;j<rings.length;j++){
    const [a,b,c]=rings[j-1],[d,e]=rings[j];
    for(let i=0;i<16;i++)face(at(a,b,i),at(a,b,i+1),at(d,e,i+1),at(d,e,i),c);
  }
  for(let i=0;i<16;i++)face(at(-.278,.013,i),at(-.278,.013,i+1),at(-.278,0,0),null,zinc);
  box(-.279,1.055,.102,.001,.014,.003,inner);
  box(-.279,1.061,.102,.001,.005,.006,inner);
}

function* cabinet(kit,{museum,stand}){
  const {box,front,face}=kit;
  // Back plate and a pair of short rails. On the verge the same rails
  // span a metal stand. Its footing extends into the sloping ground.
  if(stand){
    box(0,.022,.172,.661,.165,.473,0x928d81);
    box(0,.11,.172,.637,.032,.456,0xc7c4b8);
    for(const x of [-.173,.173]){
      box(x,.154,.125,.143,.061,.192,deep);
      box(x,.469,.119,.066,.70,.079,blue);
      box(x,1.028,.018,.048,.984,.034,deep);
      box(x,.799,.168,.077,.048,.325,lip);
      for(const z of [.061,.187])for(const dx of [-.049,.049])box(x+dx,.189,z,.014,.011,.014,zinc);
    }
    box(0,.59,.131,.318,.039,.019,lip);
  }else{
    box(0,1.212,.005,.371,.672,.038,deep);
  }
  for(const y of [.935,1.52])box(0,y,.031,.48,.042,.031,edge);
  box(0,1.205,.177,.522,.768,.29,blue,null,.84);
  box(0,1.205,.337,.515,.764,.028,deep);
  yield;
  // Recess the black throat into a cut in the front sheet.
  const x=.111,a=1.395,b=1.417;
  front(0,(a+b)/2,.352,x*2,b-a,inner);
  front(0,(.817+a)/2,.356,.524,a-.817,blue,null,.86);
  front(0,(1.593+b)/2,.356,.524,1.593-b,blue);
  for(const s of [-1,1]){
    front(s*(.262+x)/2,(a+b)/2,.356,.262-x,b-a,blue);
    box(s*.259,1.205,.335,.008,.776,.042,blue);
    for(const u of [.227,.247])front(s*u,1.205,.358,.009,.776,pale,null,.87);
  }
  box(0,1.59,.193,.523,.008,.324,lip);
  box(0,.819,.193,.523,.008,.324,deep);
  // The rain guard overhangs the flap. The diagonal lower edge of
  // each cheek is visible even from the opposite side of the street.
  box(0,1.455,.383,.248,.006,.065,lip);
  box(0,1.441,.413,.246,.025,.006,blue);
  box(0,1.428,.413,.246,.003,.007,deep);
  box(0,1.42,.372,.229,.006,.037,deep);
  box(0,1.394,.361,.228,.004,.012,lip);
  for(const s of [-1,1]){
    const side=(h,z)=>[s*.123,h,z];
    const pts=[side(1.38,.355),side(1.419,.417),side(1.458,.417),side(1.458,.355)];
    if(s===1)pts.reverse();
    face(...pts,blue);
    face(...pts.reverse().map(([x,y,z])=>[x-s*.003,y,z]),deep);
    box(s*.123,1.438,.416,.005,.041,.004,lip);
    box(s*.107,1.382,.357,.005,.005,.002,zinc);
  }
  yield;
  address(kit,museum);
  yield;
  hours(kit);
  yield;
  hatch(kit);
}

export function createScenery({T,scene,collider,sites}){
  const {x,z}=sites[0],hits=[];
  let model,retired=false;
  function* build(){
    if(retired)return;
    const kit=workshop(T);
    for(const p of sites){
      kit.place(p.x-x,p.y,p.z-z,p.angle);
      const job=cabinet(kit,p);
      while(!job.next().done){
        yield;
        if(retired)return;
      }
      hits.push(footprint(p,p.stand ? .33 : .27,p.stand ? -.064 : 0,.414,1.6));
      yield;
      if(retired)return;
    }
    model=new T.Mesh(kit.finish(),new T.MeshLambertMaterial({vertexColors:true}));
    model.name='KP post boxes';
    model.position.set(x,0,z);
    model.receiveShadow=true;
    model.updateMatrix();
    model.matrixAutoUpdate=false;
    scene.add(model);
    collider?.addExtra(hits);
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* synchronous inspection */ }
  return {ready,dispose(){
    if(retired)return;
    retired=true;
    if(!model)return;
    collider?.removeExtra(hits);
    scene.remove(model);
    model.geometry.dispose();
    model.material.dispose();
  }};
}
