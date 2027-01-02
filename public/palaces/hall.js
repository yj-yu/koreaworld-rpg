let claimKey,T,sharedLight;
export function bind(three,claim,light){T=three;claimKey=claim;sharedLight=light}

// Split only the entrance triangles. Preserve the scanned UVs across the cut.
function split(poly,axis,limit){
  const lo=[],hi=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],d=a[axis]-limit,e=b[axis]-limit;
    (d<=0?lo:hi).push(a);
    if((d<=0)!==(e<=0)){
      const q=a.map((v,k)=>v+(b[k]-v)*d/(d-e));
      lo.push(q);hi.push(q);
    }
  }
  return [lo,hi];
}
function append(dst,poly){
  for(let i=2;i<poly.length;i++)dst.push(...poly[0],...poly[i-1],...poly[i]);
}
function* doors(model,c){
  const {z,h,w,high,slab=.29}=c,hinges=[-w,w].map(x=>{
    const o=new T.Group();o.position.set(x,h,z);model.add(o);return o;
  });
  const meshes=[];
  model.updateWorldMatrix(true,true);
  const inv=model.matrixWorld.clone().invert();
  const partsToMove=c.extendedDoor
    ? /Wood|Hanji|Door|Wall|Nakyang|Glass|WindowFrame|Blackmetal/i
    : /Wood|Hanji|Door|Wall|Nakyang/i;
  model.traverse(o=>{if(o.isMesh&&(c.survey||partsToMove.test(o.material.name)))meshes.push(o)});
  for(const o of meshes){
    const mat=inv.clone().multiply(o.matrixWorld),g=o.geometry,idx=g.index;
    // Some scans rely on flat shading. Door slices need vertex normals.
    if(!g.attributes.normal)g.computeVertexNormals();
    const {position:p,normal:n,uv:t,color:shade}=g.attributes;
    // GLTFLoader already has the source bounds. Reject whole parts before
    // transforming millions of vertices. Leave the original index untouched.
    const box=g.boundingBox?.clone().applyMatrix4(mat);
    if(box&&(box.min.x>=w||box.max.x<=-w||box.min.y>=high||box.max.y<=h||
      box.min.z>=z+slab||box.max.z<=z-slab))continue;
    const normal=new T.Matrix3().getNormalMatrix(mat);
    const pos=new T.Vector3(),dir=new T.Vector3(),parts=[[],[],[]];
    // Keep static indices in their native width even on multi-million triangle lattices.
    if(!idx)continue;
    let keep,used=0,first=0;
    const vertex=(v,i)=>{
      dir.fromBufferAttribute(n,i).applyNormalMatrix(normal);
      return [v.x,v.y,v.z,dir.x,dir.y,dir.z,t.getX(i),t.getY(i),shade?.getX(i)??1,shade?.getY(i)??1,shade?.getZ(i)??1];
    };
    const planes=[[2,z-slab,1],[2,z+slab,0],[0,-w,1],[0,w,0],[1,h,1],[1,high,0]];
    const a=new T.Vector3(),b=a.clone(),d=a.clone();
    // Test only the doorway width first. Most scans are upright or
    // turned about Y, so this needs just one or two position components.
    const e=mat.elements;
    const flat=e[4]===0&&e[3]===0&&e[7]===0&&e[11]===0&&e[15]===1;
    for(let k=0;k<idx.count;k+=3){
      if(k%3072===0)yield;
      const A=idx.getX(k),B=idx.getX(k+1),C=idx.getX(k+2);
      if(flat){
        let ax=e[0]*p.getX(A),bx=e[0]*p.getX(B),cx=e[0]*p.getX(C);
        if(e[8]!==0){
          ax+=e[8]*p.getZ(A);
          bx+=e[8]*p.getZ(B);
          cx+=e[8]*p.getZ(C);
        }
        if(Math.min(ax,bx,cx)+e[12]>=w||Math.max(ax,bx,cx)+e[12]<=-w)continue;
      }
      a.fromBufferAttribute(p,A).applyMatrix4(mat);
      b.fromBufferAttribute(p,B).applyMatrix4(mat);
      d.fromBufferAttribute(p,C).applyMatrix4(mat);
      if(Math.min(a.x,b.x,d.x)>=w||Math.max(a.x,b.x,d.x)<=-w||
         Math.min(a.y,b.y,d.y)>=high||Math.max(a.y,b.y,d.y)<=h||
         Math.min(a.z,b.z,d.z)>=z+slab||Math.max(a.z,b.z,d.z)<=z-slab){
        continue;
      }
      keep??=new idx.array.constructor(idx.count);
      if(first<k)keep.set(idx.array.subarray(first,k),used);
      used+=k-first;first=k+3;
      let poly=[vertex(a,A),vertex(b,B),vertex(d,C)];
      // A triangle already inside one leaf needs no clipping. Match split's
      // open lower and closed upper planes, including the centre seam.
      const onLeft=a.x<=0;
      if(onLeft===(b.x<=0)&&onLeft===(d.x<=0)&&
         Math.min(a.x,b.x,d.x)>-w&&Math.max(a.x,b.x,d.x)<=w&&
         Math.min(a.y,b.y,d.y)>h&&Math.max(a.y,b.y,d.y)<=high&&
         Math.min(a.z,b.z,d.z)>z-slab&&Math.max(a.z,b.z,d.z)<=z+slab){
        append(parts[onLeft?0:1],poly);
        continue;
      }
      for(const [axis,value,side] of planes){
        const q=split(poly,axis,value);append(parts[2],q[1-side]);poly=q[side];
        if(!poly.length)break;
      }
      const [left,right]=split(poly,0,0);append(parts[0],left);append(parts[1],right);
    }
    if(!parts[0].length&&!parts[1].length)continue;
    keep.set(idx.array.subarray(first),used);
    used+=idx.count-first;
    g.setIndex(new T.BufferAttribute(keep.subarray(0,used),1));
    parts.forEach((data,i)=>{
      if(!data.length)return;
      const buf=new T.InterleavedBuffer(new Float32Array(data),11),geom=new T.BufferGeometry();
      for(const [name,size,offset] of [['position',3,0],['normal',3,3],['uv',2,6],['color',3,8]])
        geom.setAttribute(name,new T.InterleavedBufferAttribute(buf,size,offset));
      const m=new T.Mesh(geom,o.material);m.castShadow=o.castShadow;m.receiveShadow=true;
      if(i===2)model.add(m);
      else{m.position.copy(hinges[i].position).negate();hinges[i].add(m)}
    });
  }
  return hinges;
}

const halls={
  // Walking clearances and smooth tread profiles estimated from KHS mesh sections.
  geunjeongmun:{extendedDoor:true,gate:true,z:-.45,w:2.16,h:1.36,high:5.89,
    stairs:[[8,0],[7.1,.56],[5.4,1.25],[.2,1.32],[-.45,1.44],[-1,1.32],[-5.85,1.24],[-8,0]]},
  geunjeongjeon:{extendedDoor:true,title:'경복궁 근정전',h:3.56,z:10.44,w:1.48,high:7.19,b:14.9,start:37.2,
    stairs:[[37.2,0],[36.36,.14],[34.24,1.68],[30.34,1.68],[28.2,3.08],[13.1,3.08],[12.45,3.56]],
    story:'왕의 즉위식과 국가 의례가 열린 경복궁의 정전입니다. 어좌 뒤의 일월오봉도와 천장 한가운데의 용 장식을 살펴보세요.'},
  injeongjeon:{extendedDoor:true,title:'창덕궁 인정전',h:4.2,z:9.16,w:1.24,high:7.59,b:12.1,start:30.5,
    stairs:[[30.5,0],[28.8,.93],[25,1.08],[23.75,2.12],[13.75,2.12],[12.1,3.51],[10.2,3.51],[9.15,4.2]],
    story:'창덕궁에서 왕이 즉위하고 외국 사신을 맞던 정전입니다. 어좌 뒤 일월오봉도와 천장의 전등을 함께 살펴보세요.'},
  myeongjeongjeon:{title:'창경궁 명정전',h:2.4,z:5,w:1.08,high:5.82,b:9.5,start:21,
    stairs:[[21,0],[19,1.06],[17.5,1.06],[16,2.05],[8.55,2.05],[8,2.4]],
    story:'1616년에 다시 지은 창경궁의 정전입니다. 어좌 뒤로 해와 달, 다섯 봉우리를 그린 일월오봉도가 보입니다.'},
  junghwajeon:{title:'덕수궁 중화전',h:2.62,z:8,w:1.23,high:6.9,b:10.5,start:29,
    stairs:[[29,0],[26.7,1.58],[24,1.58],[22.7,2.33],[10.95,2.33],[10.45,2.62]],
    story:'대한제국의 황제가 의식을 거행한 정전입니다. 어좌가 놓인 단에서 시선을 위로 옮겨 천장의 장식을 살펴보세요.'},
  seokjojeon:{title:'덕수궁 석조전',h:3,z:10.24,w:1.02,high:6.13,b:5,start:20.5,
    stairs:[[20.5,0],[14.1,3]],story:'1910년에 준공된 석조전에서 고종은 외국 사절을 만났습니다. 이 현관 안쪽은 실내 자료가 없어 추정해 구성한 공간입니다.'},
  gyeonghoeru:{title:'경복궁 경회루',story:'왕이 신하들과 연회를 열고 외국 사신을 맞이하던 누각입니다. 바깥 마루를 따라 걸으며 연못과 궁궐을 둘러보세요.'}
};
const guide={
  climb:'정면 계단을 따라 가운데 문으로 가세요.',approach:'중앙 문을 열고 앞으로 걸어가세요.',
  pass:'열린 문 중앙으로 들어가세요.',open:'문 열기  O',close:'문 닫기  O',hide:'접기  O',read:'해설  O'
};
export function hallText(id){
  const {title,story}=halls[id];
  return {title,story,...guide};
}
export function paintExhibition(title,lines){
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=800;
  const g=canvas.getContext('2d');
  g.fillStyle='#132f32';g.fillRect(0,0,640,800);g.textAlign='center';
  g.strokeStyle='#c8a468';g.lineWidth=4;g.strokeRect(22,22,596,756);
  g.lineWidth=1;g.strokeRect(33,33,574,734);
  g.fillStyle='#dabb81';g.font='26px serif';g.fillText('DEOKSUGUNG',320,136);
  g.font='bold 74px serif';g.fillText(title,320,292);
  g.fillRect(258,357,124,3);g.fillStyle='#fff2d8';
  g.font='34px sans-serif';lines.forEach((v,j)=>g.fillText(v,320,460+j*62));
  g.fillStyle='#c8a468';g.font='25px sans-serif';g.fillText('가상 전시  /  추정 공간',320,699);
  return canvas;
}
function vestibule(model,boards){
  const stone=new T.MeshStandardMaterial({color:0xddd2ba,roughness:.86});
  const wood=new T.MeshStandardMaterial({color:0x643524,roughness:.62});
  const trim=new T.MeshStandardMaterial({color:0xb19159,metalness:.45,roughness:.32});
  const box=(m,x,y,z,w,h,d)=>{
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;model.add(o);
  };
  box(stone,0,2.93,7,10.4,.14,7);
  box(stone,0,7.38,7,10.4,.2,7);
  box(stone,0,5.2,3.54,10.4,4.4,.2);
  for(const s of [-1,1]){
    box(stone,s*5.1,5.2,7,.2,4.4,7);
    box(wood,s*4.98,3.5,7,.08,1,7);
    box(trim,s*4.93,4.04,7,.16,.08,7);
    box(wood,s*1.1,4.59,10.13,.16,3.2,.22);
  }
  box(wood,0,6.17,10.13,2.37,.16,.22);
  box(wood,0,3.5,3.68,10,1,.1);box(trim,0,4.04,3.7,10,.08,.12);
  // A clearly identified interpretive display, not a surveyed room.
  for(const [x,title,lines] of [
    [-3,'신고전주의',['수직으로 솟은 열주와','좌우 대칭의 정면']],
    [0,'석 조 전',['1910년 준공','대한제국의 서양식 궁전']],
    [3,'황제의 접견',['고종이 이곳에서','외국 사절을 만났습니다']]
  ]){
    let map;
    if(!boards){
      map=new T.CanvasTexture(paintExhibition(title,lines));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    }
    box(trim,x,5.22,3.76,1.55,1.93,.14);
    const board=new T.Mesh(new T.PlaneGeometry(1.5,1.875),new T.MeshBasicMaterial({map:map??null,toneMapped:false}));
    if(boards)boards.push({title,lines,mesh:board});
    board.position.set(x,5.22,3.84);model.add(board);
  }
  for(let x=-4.5;x<=4.5;x+=3){
    box(stone,x,5.64,3.77,.36,3.2,.24);
    box(trim,x,7.12,3.8,.58,.13,.35);
  }
  for(let x=-4;x<=4;x++)for(let z=4;z<=9;z++)
    if((x+z)%2===0)box(wood,x,3.002,z,.99,.006,.99);
}
const rooms=new Map();
// Synchronous for fixtures, cooperative when a streaming slot owns the work.
export function installHall(id,model,s,signal){
  const work=buildHall(id,model,s);
  if(!signal){while(!work.next().done){}return}
  return sliceHall(work,signal);
}
// The cook supplies an array for the interpretive boards. A headless
// walker supplies only an empty model in the original placement frame.
// Both paths use the same hinges, collision, prompt and light as play.
export function stageHall(id,model,boards){
  if(!halls[id]||rooms.has(model))throw Error('Invalid hall stage');
  const work=buildHall(id,model,null,{boards});
  // The cook and the direct player never schedule browser callbacks.
  while(!work.next().done){}
  const r=rooms.get(model);
  return {
    leaves:r.leaves,light:r.light,
    press(){
      if(active===r&&(r.view==='inside'||r.view&&action===r))activate();
    },
    sample(){return visit(r,r.view)}
  };
}
// Read one current visit without exposing the mesh, model or controls.
// The depth of a fitted hall can differ from its width in world units.
function visit(r,view){
  if(!r||active!==r)return null;
  const angle=r.leaves[1]?.rotation.y??0,e=r.model.matrixWorld.elements;
  const width=Math.hypot(e[0],e[1],e[2]),depth=Math.hypot(e[8],e[9],e[10]);
  return {id:r.id,angle,intensity:r.light.intensity,along:Math.cos(angle),across:Math.sin(angle)*depth/width,
    prompt:view==='entry',inside:view==='inside',reading:view==='inside'&&!!read,
    button:!!view&&action===r,opening:!!r.target};
}
async function sliceHall(work,signal){
  while(!signal.aborted){
    const start=performance.now();
    do{if(work.next().done)return}while(performance.now()-start<2);
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
    else await new Promise(done=>setTimeout(done,0));
  }
}
// The native survey uses the same reflected light and paper treatment.
export function finishInterior(model,three=T){
  model.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    if(/Hanji|Doorpaper/i.test(m.name)){
      m.transparent=true;m.opacity=.76;m.depthWrite=false;m.side=three.DoubleSide;
      o.castShadow=false;
    }
    if(/Throne|Ilwol|Ceiling|Baldachin|Door|Wood|Hanji|Floor|Gidan|Wall/i.test(m.name)){
      m.emissiveMap=m.map;m.emissive.setScalar(/Hanji|Doorpaper/i.test(m.name)?.17:.072);
    }
  });
}

function* buildHall(id,model,s,stage){
  const c=s?{survey:s,title:s.title,story:s.story,h:s.portal?s.base:s.h,z:s.portal||s.door,w:.86/s.scale,
    high:s.portal?s.base+2.65/s.scale:s.h+2.22/s.scale,slab:.57/s.scale}:halls[id];if(!c)return;
  finishInterior(model);
  const leaves=c.z&&!s?.open?(yield* doors(model,c)):[];
  if(s?.outer)leaves.push(...(yield* doors(model,{...c,z:s.outer})));
  if(id==='seokjojeon'&&(!stage||stage.boards))vestibule(model,stage?.boards);
  const light=new T.PointLight(c.extendedDoor?0xffefd5:0xffebca,0,id==='seokjojeon'?12:19,2);
  light.position.set(0,(c.h||5.4)+2.65,c.z?c.z-1:11);
  if(!s&&!sharedLight)model.add(light);
  // Reflected daylight follows the opening. Static contact shading is baked into COLOR_0.
  if(c.extendedDoor&&!c.gate){
    light.position.set(0,c.h+3.4,c.z-3);
  }
  rooms.set(model,{id,c,model,leaves,light,open:0,stage});
}
export function releaseHall(obj){
  const model=obj.children[0];
  if(active?.model===model)reset();
  rooms.delete(model);
}

const abs=Math.abs,clamp=x=>Math.max(0,Math.min(1,x));
function height(c,z){
  const a=c.stairs;
  for(let i=1;i<a.length;i++){
    const [v,y]=a[i-1],[u,t]=a[i];
    if(z>=u)return y+(t-y)*clamp((v-z)/(v-u));
  }
  return c.h;
}
function hall(r,x,z){
  const {c,id,open}=r,X=abs(x);
  if(z>c.start||z< -c.z-1||X>c.b+1.2)return null;
  if(id==='seokjojeon'&&z<4.28&&X<c.b+.3)return false;
  const inside=z<c.z&&X<c.b;
  if(abs(z-c.z)<.34&&X<c.b+.3&&(open<.86||X>c.w-.34))return false;
  if(z<c.z+.3&&(abs(X-c.b)<.33||abs(z+c.z)<.36&&X<=c.b+.3))return false;
  if(open>.2&&z>c.z&&z<c.z+c.w+.27&&abs(X-c.w)<.3)return false;
  if(inside){
    if(id==='geunjeongjeon'){
      if(X<4.8&&z< -1.84)return false;
      if([3.12,9.24].some(v=>Math.hypot(X-v,abs(z)-5.16)<.8)||Math.hypot(X-9.24,z)<.8)return false;
    }else if(id==='injeongjeon'){
      if(X<3.8&&z< -1.65)return false;
      if([2.51,7.29].some(v=>[0,4.54].some(t=>Math.hypot(X-v,abs(z)-t)<.68)))return false;
    }else if(id==='myeongjeongjeon'){
      if(X<2.62&&z<-.08)return false;
      if([2.12,6.36].some(v=>Math.hypot(X-v,z-2)<.61||Math.hypot(X-v,z+2)<.61))return false;
    }else if(id==='junghwajeon'){
      if(X<3&&z< -1.48||X<1.52&&z<-.08)return false;
      if([2.38,6.53].some(v=>Math.hypot(X-v,abs(z)-4)<.63)||Math.hypot(X-6.53,z)<.62)return false;
    }
  }
  if(id==='geunjeongjeon'&&z>27.9&&X>2.78&&X<3.98)return false;
  if(z>c.z+2.6&&X>(id==='seokjojeon'?4:4.7)&&z>(c.start-6))return null;
  if(id==='seokjojeon'&&Math.abs(z-13.55)<.72&&[1.57,4.63].some(v=>abs(X-v)<.69))return false;
  return {y:height(c,z),inside,eye:z<c.z+4.3,near:X<2.8&&abs(z-c.z)<4.2};
}
function pavilion(x,y,z){
  const X=abs(x),Z=abs(z),stair=abs(X-14.53)<.83;
  if(X>19.65||Z>16.2)return null;
  const upper=y>4.98;
  if(stair&&z>=7.6&&z<=14.35&&(!upper||z<8.45)){
    return {y:.29+clamp((14.35-z)/6.75)*5.12,eye:true,steps:true};
  }
  if(!upper&&z>7.75&&z<14.1&&abs(X-14.53)<1.26)return false;
  if(upper){
    if(X>16.38||Z>13.47||X<12.5&&Z<8.77||abs(X-14.53)<1.19&&z>8.12)return false;
  }
  if([2.53,7.55,12.13,16.83].some(a=>[3.03,8.41,13.97].some(b=>Math.hypot(X-a,Z-b)<.88)))return false;
  return {y:upper?5.41:.28,eye:X<18.6,inside:upper};
}
let active,ui,read,action;
function toggle(){
  if(!action)return;
  action.target=!action.target;
}
function activate(){if(action)toggle();else read=!read}
function panel(r,q,p){
  const view=q.inside?'inside':q.steps?'steps':'entry';
  const {c}=r;
  action=!c.survey?.open&&q.near&&!q.inside&&(!r.target||abs(p.z-c.z)>1.48)?r:null;
  if(r.stage){
    if(r.view!==view)read=q.inside;
    r.view=view;
    return;
  }
  if(!ui){
    ui=document.createElement('aside');ui.id='royal-hall';ui.hidden=true;
    ui.innerHTML=`<style>
    #royal-hall{position:fixed;bottom:max(66px,12%);left:50%;transform:translateX(-50%);z-index:15;
      background:#10211ff2;color:#faf5e8;border:1px solid #bc995d88;border-radius:13px;
      box-shadow:0 6px 20px #0004;width:max-content;max-width:min(390px,83vw);padding:10px 14px;
      font:14px/1.55 system-ui;word-break:keep-all;text-align:center;pointer-events:auto}
    body:has(#royal-hall:not([hidden])) #ui-coach,body:has(#royal-hall[data-view="inside"]:not([hidden])) #palace-guide{display:none!important}
    #royal-hall b{color:#f3d492}#royal-hall p{margin:5px 0}
    #royal-hall button{font:inherit;background:#f2deb0;color:#172b26;border:none;border-radius:8px;margin:4px 6px;padding:5px 12px;cursor:pointer}
    #royal-hall [hidden],#royal-hall[hidden]{display:none!important}
    </style><b></b><button type="button"></button><p></p>`;
    Object.defineProperty(ui,'hallVisit',{get(){
      return visit(active,ui.hidden||active?.id!==ui.dataset.id?null:ui.dataset.view);
    }});
    document.body.append(ui);
    ui.querySelector('button').onclick=activate;
    const claimed=e=>e.code==='KeyO'&&!ui.hidden&&(!!action||ui.dataset.view==='inside')&&
      !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.closest?.('input,textarea,[contenteditable]');
    claimKey(claimed);
    window.addEventListener('keydown',e=>{
      if(!e.repeat&&claimed(e)){
        e.preventDefault();e.stopImmediatePropagation();
        activate();
      }
    },true);
  }
  if(ui.dataset.view!==view||ui.dataset.id!==r.id||ui.hidden)read=q.inside;
  ui.hidden=false;ui.dataset.id=r.id;ui.dataset.view=view;
  const note=c.survey?.open&&!q.inside?'마루를 향해 천천히 걸어가세요.':q.inside?read?c.story:'':c.z?
    (r.target?guide.pass:q.near?guide.approach:guide.climb):
    q.steps?'계단을 따라 마루까지 계속 걸어가세요.':'남쪽 양 끝에 있는 나무 계단으로 2층에 오를 수 있습니다.';
  const label=action?action.target?guide.close:guide.open:read?guide.hide:guide.read;
  const title=c.title+(q.inside?(c.survey?.open?'  /  마루':c.z?'  /  실내':'  /  2층 마루'):'');
  const button=ui.querySelector('button');button.hidden=!action&&!q.inside;
  for(const [el,text] of [[ui.querySelector('b'),title],[button,label],[ui.querySelector('p'),note]])
    if(el.textContent!==text)el.textContent=text;
}
// Occupancy is a horizontal section of each measured mesh at chest height.
// Coordinates here are in the unscaled source frame, including the stone base.
function surveyFloor(r,x,z){
  const {c,open}=r,s=c.survey,X=abs(x),Z=abs(z),w=s.size[0]/2,d=s.size[2]/2;
  const edge=Math.max(X-w,Z-d),lane=X<c.w+.1;
  const approach=s.h&&lane&&z>s.door&&z<d+5/s.scale;
  if(edge>0&&!approach)return null;
  if(s.compound&&s.id!=='15115303'){
    if(s.id==='15115299'&&Math.min(X,Z)<2.5)return null;
    if(s.id==='15115300'&&Math.min(X,Z)>2.5)return null;
    if(Math.max(X,Z)<13)return null;
  }
  const passage=s.portal?X<c.w-.24&&abs(z-c.z)<c.slab+.18:s.h&&lane&&(abs(z-s.door)<c.slab+.21||s.outer&&abs(z-s.outer)<c.slab+.21);
  if(passage&&!s.open&&open<.86)return false;
  if(!passage&&edge<=0){
    const col=Math.floor((x+w)*6),row=Math.floor((z+d)*6);
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      if(col+i>=0&&col+i<s.cols&&s.mask[(row+j)*s.cols+col+i])return false;
    }
  }
  const inside=!!s.h&&X<s.width&&z<s.door&&z>s.back;
  const near=!!s.h&&X<2.25/s.scale&&abs(z-s.door)<4/s.scale;
  let y=s.base;
  if(s.h&&(inside||approach||passage)){
    const t=clamp((d+1.6-z)/Math.max(.6,d+1.6-s.door-.35));
    y+=(s.h-s.base)*t;
  }
  if(s.id==='15115303'&&abs(X-6)<5&&Z<5)y+=.98;
  return {inside,near,eye:inside||near||!!s.gate,y,blend:(s.precinct||s.footprint&&!s.h)?clamp(1+edge*s.scale/3):clamp(edge*s.scale/4.9)};
}
function reset(){
  if(active){
    active.view=null;
    active.light.intensity=0;
    if(sharedLight)sharedLight.intensity=0;
    if(active.c.survey&&active.lit){
      active.model.traverse(o=>{if(o.isMesh)o.material.emissive.setScalar(.085)});
      active.lit=false;
    }
    active=null;
  }
  action=null;if(ui)ui.hidden=true;
}
export function hallStep(P,oldX,oldZ,dt,st,heightAt){
  st.hallEye=false;
  for(const r of rooms.values()){
    const {model,c}=r;
    model.updateWorldMatrix(true,false);
    const m=model.matrixWorld,e=m.elements;
    const reach=c.survey?Math.max(...c.survey.size)*c.survey.scale*.6+6:38;
    if(abs(e[12]-oldX)>reach||abs(e[14]-oldZ)>reach)continue;
    const inv=m.clone().invert(),a=new T.Vector3(oldX,P.y,oldZ).applyMatrix4(inv);
    if(a.y< -7||a.y>(c.survey?c.survey.base+8:7.4))continue;
    const b=P.clone().applyMatrix4(inv);
    if(c.z&&!c.survey?.open){
      if(a.z<c.z+1.48&&a.z>c.z-.6&&abs(a.x)<c.w+.4&&r.open>.85)r.target=true;
      if(a.z>c.z+5.5)r.target=false;
      if(c.gate||c.survey?.portal)r.target=abs(a.z-c.z)<7&&abs(a.x)<4.2;
      r.open=clamp(r.open+(r.target?1:-1)*dt*1.6);
      const angle=r.open*r.open*(3-2*r.open)*Math.PI/2;
      for(let i=0;i<r.leaves.length;i++)r.leaves[i].rotation.y=i%2?angle:-angle;
    }
    // The legacy staircase starts farther out than the imported one. Follow
    // the actual entrance frame on the transition from garden to first tread.
    if(r.id==='seokjojeon'&&abs(b.x)<4&&b.z>c.start&&b.z<c.start+4.3){
      const t=(b.z-c.start)/4.3;
      const y=e[13]+(heightAt(P.x,P.z)+.06-e[13])*t;
      if(Math.abs(y-P.y)<1.4&&st.vy<=0){
        st.vy=0;st.onGround=true;
        if(active)reset();
        return y;
      }
    }
    const sample=(x,z)=>{
      if(c.gate){
        const X=abs(x),Z=abs(z);
        if(Z>9||X>9.7)return null;
        if(abs(z-c.z)<.45&&(r.open<.86||X>c.w-.34))return false;
        if([2.62,7.3].some(v=>[3.3,-.45,-3.8].some(t=>Math.hypot(X-v,z-t)<.7)))return false;
        if(X>1.78&&z>-.45&&z<2.05&&X<2.62)return false;
        const blend=clamp((Z-6)/3);
        return {y:height(c,Math.max(-8,z))*(1-blend)+blend*(heightAt(P.x,P.z)-e[13]),eye:Z<6.8};
      }
      if(c.survey)return surveyFloor(r,x,z);
      if(c.z)return hall(r,x,z);
      const q=pavilion(x,a.y,z);
      // Keep walkers on their current level at the sides of the stairwell.
      if(q&&abs(q.y-a.y)>.62&&abs(x)<17.2&&abs(z)<14.5)return false;
      return q;
    };
    let q=sample(b.x,b.z);
    if(q===null)continue;
    if(q===false){
      const x=sample(a.x,b.z),z=sample(b.x,a.z);
      if(x){b.x=a.x;q=x}
      else if(z){b.z=a.z;q=z}
      else{b.copy(a);q=sample(a.x,a.z)}
      const v=b.clone().applyMatrix4(m);P.x=v.x;P.z=v.z;
      if(!q){st.hallEye=true;return P.y;}
    }
    if(c.survey){
      if(active!==r){reset();active=r}
      st.hallEye=q.eye;st.vy=0;st.onGround=true;
      if(r.lit!==q.eye){
        r.lit=q.eye;
        model.traverse(o=>{if(o.isMesh)o.material.emissive.setScalar(q.eye?.24:.085)});
      }
      if(q.inside||q.near)panel(r,q,b);
      else if(ui)ui.hidden=true;
      const floor=e[13]+q.y*c.survey.scale;
      return floor+(heightAt(P.x,P.z)-floor)*q.blend;
    }
    if(!c.z&&abs(b.x)>18.05){
      const blend=clamp((abs(b.x)-18.05)/1.6);
      q.y+=(heightAt(P.x,P.z)-e[13]-q.y)*blend;
    }
    if(active!==r){reset();active=r}
    st.hallEye=q.eye;
    st.vy=0;st.onGround=true;
    r.light.intensity=c.extendedDoor
      ? (c.gate?6:10+30*r.open)*clamp((c.z+6-b.z)/4)
      : q.eye?(q.inside?c.z?38:10:16):0;
    // Only the active room can emit light. Match the original child light
    // in world space, including scaled and rotated landmark parents.
    if(sharedLight){
      sharedLight.position.copy(r.light.position).applyMatrix4(model.matrixWorld);
      sharedLight.color.copy(r.light.color);
      sharedLight.distance=r.light.distance;
      sharedLight.intensity=r.light.intensity;
    }
    if(c.gate){action=null;if(ui)ui.hidden=true;}
    else if(q.inside||!c.z||abs(b.x)<4.4&&b.z>c.z)panel(r,q,b);
    else if(r.stage){r.view=null;action=null}
    else if(ui)ui.hidden=true;
    return e[13]+q.y;
  }
  reset();return null;
}
export function leaveHall(st){st.hallEye=false;reset()}
