// 인천 내항 7부두. OSM 1047087903, 1047087904, 1047087905의 세 동과 인천교통공사 안내 높이 48m.
// 월미산에서 보이는 쪽을 +v로 둔다. 책등 배색과 이송 설비는 인천투어의 현장 사진을 참고한 추정이다.
// 벽화와 별개로 색 띠, 계절 무늬와 곡식을 정점색으로 그린다.
const c = .935621696, s = .353004308;
const at = (x, z, u, v) => [x + c*u + s*v, z - s*u + c*v];
const rows = [[-92.1, -29.7, 6], [-26.9, 35.5, 6], [49.2, 92.1, 4]];
function survey(x, z) {
  return rows.flatMap(([a,b]) => {
    const m = (a+b)/2;
    return [at(x,z,m,0), ...[a+2,m,b-2].flatMap(u => [at(x,z,u,-13),at(x,z,u,13)])];
  });
}
export function samples({ xz }) { return survey(...xz(37.4764053,126.6079051)); }

// 차가운 겨울에서 가을 들판, 여름 물가, 봄꽃 순서. 높이별 위아래 색은 곡면을 따라 이어진다.
const books = [
  [[23,0xf0ece0,0x9cc7d5], [47.6,0x9cc7d5,0xf1bfba]],
  [[25,0xc8d4e4,0xedf0ea], [47.6,0xbde3e4,0x8cd5d7]],
  [[47.6,0xa3b6c7,0x65829f]],
  [[22,0xb76e42,0xf7b652], [42,0xffdfba,0xfff3d9], [47.6,0xf39d35]],
  [[18,0xb2b47b], [47.6,0x452733,0x603539]],
  [[17,0xa79471], [47.6,0xe6d0b0,0xffedda]],
  [[25,0xc3e8e9,0x96d7df], [47.6,0x4ea0b8,0x16456c]],
  [[21,0x7c455f,0xceb355], [47.6,0xf2cd78,0xcdbfdf]],
  [[19,0x572f5d,0xd29b38], [47.6,0xf6cf75,0xbad3f4]],
  [[19,0x572f5d,0xe28e46], [47.6,0xffdb86,0x8cc5ef]],
  [[21,0x60415b,0x9dcc66], [47.6,0x82b7dc,0x3a75b1]],
  [[20,0xcbd88e,0x698944], [47.6,0xd9e2da,0x80b6ac]],
  [[19,0x236951], [47.6,0xb5dce6,0xffe7d2]],
  [[47.6,0xf4e7ce,0xd6dabc]],
  [[16,0xede0a0], [47.6,0xf4efe0,0xf0c4cd]],
  [[47.6,0xf1edc9,0xffefde]],
];
const ink = 0x2a404d, cream = 0xfff2cf, gold = 0xeda245, rim = 0x097d85;
function model(THREE, x, y, z) {
  const p = [], n = [], colors = [], indices = [], solids = [], palette = new Map();
  function vertex([u,h,v], [du,dh,dv], color, shade=1) {
    const i = p.length/3;
    p.push(c*u+s*v,h,c*v-s*u);
    const scale = 127 / Math.hypot(du,dh,dv);
    n.push(Math.round((c*du+s*dv)*scale),Math.round(dh*scale),Math.round((c*dv-s*du)*scale));
    let rgb = palette.get(color);
    if (!rgb) {
      const t = new THREE.Color(color);
      palette.set(color,rgb=[t.r,t.g,t.b].map(q=>Math.round(q*255)));
    }
    for (const channel of rgb) colors.push(Math.round(channel*shade));
    return i;
  }
  function face(color,a,b,d,e) {
    const u=b[0]-a[0],h=b[1]-a[1],v=b[2]-a[2],U=d[0]-a[0],H=d[1]-a[1],V=d[2]-a[2];
    const normal=[h*V-v*H,v*U-u*V,u*H-h*U];
    const i=vertex(a,normal,color);
    indices.push(i,vertex(b,normal,color),vertex(d,normal,color));
    if (e) indices.push(i,i+2,vertex(e,normal,color));
  }
  function solid(poly,low,high,walkableRoof=false) {
    const pts=poly.map(q=>at(x,z,...q)), X=pts.map(q=>q[0]), Z=pts.map(q=>q[1]);
    solids.push({pts,x0:Math.min(...X),x1:Math.max(...X),z0:Math.min(...Z),z1:Math.max(...Z),
      bottom:y+low,top:y+high,walkableRoof});
  }
  function finish() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));
    g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(n),3,true));
    g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(colors),3,true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(indices),1));
    g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76,side:THREE.DoubleSide}));
    mesh.name='incheon-silo';
    mesh.position.set(x,y,z);
    mesh.receiveShadow=true;
    return {mesh,solids};
  }
  return {face,solid,vertex,indices,finish};
}
const rect=(l,r,a,b)=>[[l,a],[r,a],[r,b],[l,b]];
function box({face},l,r,a,b,lo,hi,color,top=color,base=color,ends=true) {
  face(color,[l,lo,b],[r,lo,b],[r,hi,b],[l,hi,b]);
  face(color,[r,lo,a],[l,lo,a],[l,hi,a],[r,hi,a]);
  if (ends) {
    face(color,[l,lo,a],[l,lo,b],[l,hi,b],[l,hi,a]);
    face(color,[r,lo,b],[r,lo,a],[r,hi,a],[r,hi,b]);
  }
  if(top)face(top,[l,hi,a],[l,hi,b],[r,hi,b],[r,hi,a]);
  if(base)face(base,[l,lo,b],[l,lo,a],[r,lo,a],[r,lo,b]);
}

function row(M,[a,b,count],start,foot,datum) {
  const {face,solid,indices,vertex}=M;
  const width=(b-a)/count, edge=datum+[10.95,11.45,9.5][start===0?0:start===6?1:2], eave=21.25;
  const soffit=edge-.53, slope=v=>edge+(eave-v)*.226, ridge=slope(10);
  // 기본 청크의 낮은 창고를 처마 아래에 둔다. 청크가 없거나 멀어져도 안쪽 기단이 지면까지 닿는다.
  const inset=start===12?2.6:.9, west=a+inset, east=b-inset;
  for (const d of [-1,1]) {
    const end=d<0?west:east;
    face(0x6b736f,[end,foot,9*d],[end,foot,-9*d],[end,soffit,-9*d],[end,soffit,9*d]);
    // 청크 창고 뒤 기단은 비슷한 색끼리 잇는다. 서쪽 열차 쪽과 밝고 어두운 경계는 나눈다.
    const cuts=d>0 ? [[0,3,6],[0,1,5,6],[0,1,4]][start/6] : start===0?[0,1,3,6]:[0,count];
    const hue=j=>d>0?books[start+j][0][1]:railSide[start+j][0];
    for(let j=1;j<cuts.length;j++){
      const l=Math.max(west,a+width*cuts[j-1]), r=Math.min(east,a+width*cuts[j]);
      const left=hue(cuts[j-1]), right=hue(cuts[j]-1);
      const normal=[0,0,d], i=vertex([d>0?l:r,foot,d*9],normal,d>0?left:right,.52);
      vertex([d>0?r:l,foot,d*9],normal,d>0?right:left,.52);
      vertex([d>0?r:l,soffit,d*9],normal,d>0?right:left,.2);
      vertex([d>0?l:r,soffit,d*9],normal,d>0?left:right,.2);
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
  }
  solid(rect(west,east,-9,9),foot,soffit);
  for (const side of [1,-1]) {
    const l=side>0?a:b,r=side>0?b:a;
    const v=side*eave, h=side*10;
    face(0x55c4c5,[l,ridge,h],[l,edge,v],[r,edge,v],[r,ridge,h]);
    face(0x157e88,[l,soffit,v],[r,soffit,v],[r,edge,v],[l,edge,v]);
    for(const u of [l,r]) {
      const q=[[u,soffit,h],[u,soffit,v],[u,edge,v],[u,ridge,h]];
      face(0x36999e,...(u===l?q:q.reverse()));
    }
  }
  face(0x375764,[a,soffit,eave],[a,soffit,-eave],[b,soffit,-eave],[b,soffit,eave]);
  // 청크의 낮은 지붕 안쪽에서 바깥으로 한 번에 나가도록 처마 전체 폭을 이어 둔다.
  solid(rect(a,b,-eave,eave),edge-3.5,edge+1.9);
  solid(rect(a,b,-13,13),edge+1.9,ridge);
  const front=[],back=[];
  for(let j=0;j<count;j++) {
    const id=start+j, mid=a+(j+.5)*width;
    const arc=[[-1,j?13.05:10],[-.52,15.7],[.52,15.7],[1,j===count-1?10:13.05]];
    if(!j)arc.splice(1,0,[-.83,13.65]);
    if(j===count-1)arc.splice(-1,0,[.83,13.65]);
    const curve=arc.map(([q,v])=>[mid+width*q/2,v]);
    for(const [u,v] of curve.slice(j?1:0)){front.push([u,v]);back.push([u,-v]);}
    for(const side of [1,-1]) {
      const wall=side>0?arc:arc.slice().reverse();
      let low;
      const bands=side===1?[...books[id],[48,rim,0x168a92]]:[[48,...railSide[id]]];
      for(const [high,base,tint=base] of bands) {
        let last,tip;
        for(const [q,v] of wall) {
          const u=mid+width*q/2,normal=[q,0,side*(v===10?.25:.85)], shade=v===13.05?.61:1;
          // 여섯 모서리에서는 청록 테두리가 단색 옆벽으로 가늘게 닫힌다.
          const lo=v===10 && low===47.6?48:low??slope(v);
          const hi=v===10 && high===47.6?48:high;
          const i=vertex([u,lo,side*v],normal,base,shade);
          const k=lo===hi?i:vertex([u,hi,side*v],normal,tint,shade);
          if(last!=null){
            if(i!==k) indices.push(last,i,k);
            if(last!==tip) indices.push(last,k,tip);
          }
          last=i;tip=k;
        }
        low=high;
      }
    }
    for(let k=1;k<curve.length;k++){
      const [l,v]=curve[k-1],[r,w]=curve[k];
      face(0x9ea59b,[l,48,-v],[l,48,v],[r,48,w],[r,48,-w]);
    }
    solid([...curve.map(([u,v])=>[u,-v]),...curve.slice().reverse()],47.7,48,true);
    title(M,mid,id);
  }
  for(const u of [a,b]){
    const v=u===a?10:-10;
    face(u===a?0xecc7bb:0xf1e3ca,[u,soffit,-v],[u,soffit,v],[u,48,v],[u,48,-v]);
  }
  solid([...back,...front.reverse()],soffit,47.7);
}
// 책등 한가운데의 평탄한 면에 색 띠와 글자의 획을 직접 그린다.
function panel({face},point) {
  function mark(color,...xy) {face(color,...xy.map(([x,y])=>point(x,y)));}
  function band(color,x,y,w,h) {
    mark(color,[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]);
  }
  function stroke(color,x,y,u,v,width) {
    const r=width/(2*Math.hypot(u-x,v-y)),a=(u-x)*r,b=(v-y)*r;
    mark(color,[x-a+b,y-b-a],[u+a+b,v+b-a],[u+a-b,v+b+a],[x-a-b,y-b+a]);
  }
  function leaf(color,x,y,u,v) {
    const a=(x+u)/2,b=(y+v)/2,r=(v-y)*.23,s=(x-u)*.23;
    mark(color,[x,y],[a+r,b+s],[u,v],[a-r,b-s]);
  }
  function sun(color,x,y,r){
    const a=.43*r;
    band(color,x,y,2*r,2*a);
    for(const d of [-1,1])mark(color,[x-r*d,y+a*d],[x+r*d,y+a*d],[x+a*d,y+r*d],[x-a*d,y+r*d]);
  }
  return {mark,band,stroke,leaf,sun};
}

// 항만 정면에서 읽히는 네 제목. 4 x 6 격자에서 두 자리씩 가로, 세로 좌표다.
const letters={
  W:'0610233046', I:'0646 2620 0040', N:'00064046', T:'0646 2620',
  E:'46060040 0333', R:'00063645443303 2340', M:'0006234640',
  O:'103041453616050110', Y:'062346 2320', L:'060040', F:'000646 0333',
  S:'460603434000', P:'00063645443303', G:'4616050110404323',
};
function word(p,text,y,size,color,vertical=false) {
  const step=size/6;
  for(const [i,c] of [...text].entries())for(const line of letters[c].split(' ')){
    let last;
    for(let j=0;j<line.length;j+=2){
      const a=(i*6+Number(line[j])+1-text.length*3)*step, b=(line[j+1]-3)*step;
      const q=vertical?[b,y-a]:[a,y+b*1.6];
      if(last)p.stroke(color,...last,...q,step*.86);
      last=q;
    }
  }
}
// 열차 쪽은 항만 쪽과 배색이 다르다. 서쪽의 꽃에서 동쪽 남색 겨울 하늘로 이어진다.
const railSide=[
  [0x63a6b9,0xf5d2cc],[0xa88155,0xf4edcf],[0xc8945b,0xfbd493],[0x49866e,0x92d4d0],
  [0x94ba92,0x90c4ed],[0x498469,0x80bbc5],[0xfdd99e,0xfad0d4],[0xf1a461,0xffe4a7],
  [0x916049,0xf7bea9],[0x81553d,0xf7b392],[0xb96339,0xffca84],[0xbc6133,0xffdc8e],
  [0x9d202a,0x61284c],[0x4c7686,0x132a57],[0xf2dabb,0x728298],[0xaac5d6,0x31477b],
];
function backTitle(M,u,id){
  const p=panel(M,(x,y)=>[u-x,y,-15.9]);
  if(id===1){
    word(p,'LIFE',34,4.3,ink,true);
  }else if(id===0||id===3||id===5||id===6){
    for(const d of [1,-1]){
      p.leaf(0x328863,0,22,d*2.5,27);
      p.leaf(0xee6d79,0,32,d*2.4,36);
      p.leaf(0xffb29e,0,32,d*2.4,28);
    }
  }else if(id>=8&&id<=11){
    for(const d of [1,-1])for(const y of [25,28])p.leaf(cream,0,y,d*2.5,y+4);
  }else if(id===4||id===13||id===15){
    p.sun(cream,0,38,2.34);
    for(let j=0;j<3;j++)p.band(cream,0,22+j*1.24,4.9-j,.32);
  }else{
    const hue=id===12?cream:0xa93332;
    p.band(hue,0,42,5,.43);p.band(hue,0,24,5,.43);
    p.leaf(hue,0,28,0,38);
  }
}
function title(M,u,id) {
  const p=panel(M,(x,y)=>[u+x,y,15.9]);
  const {band,leaf,sun,stroke}=p;
  const blue=0x356d8e, green=0x318267, red=0xc74b4a;
  const line=(hue,y)=>band(hue,0,y,5.2,.34);
  const stalk=(hue,y)=>{
    band(hue,0,y, .29,12);
    for(let j=0;j<3;j++)for(const d of [1,-1])leaf(hue,.15*d,y+j*2-1,d*2.48,y+j*2+2.1);
  };
  if(id===0){
    line(cream,30);line(cream,39.5);
    word(p,'WIN',36.5,1.72,cream);word(p,'TER',33,1.72,cream);
  }else if(id===2){
    line(ink,19);line(ink,43);word(p,'MEMORY',31,3.55,0x142a43,true);
  }else if(id===4){
    line(gold,28);line(gold,37);word(p,'LIFE',31.3,1.32,0xffae65);
    band(gold,0,34.6,2.5,.56);
  }else if(id===15){
    line(gold,46);line(gold,45);word(p,'SPRING',31,3.8,0xac762a,true);
  }else if(id===1){
    for(const d of [1,-1])stroke(cream,-1.8,36-2.9*d,1.8,36+2.9*d,.45);
    line(cream,36);line(blue,26);line(blue,44);
  }else if(id===3||id===5||id===8||id===13){
    const hue=id===3?red:id===8?cream:id===5?0xc55844:green;
    stalk(hue,id===8?25:31);line(hue,42);line(hue,22);
  }else if(id===6||id===10){
    for(let i=0;i<4;i++)leaf(id===6?0x9cdbe6:cream,-2.55,34+i*2.8,2.55,30+i*2.8);
    sun(cream,0,20,2.25);
  }else if(id===7||id===9||id===11){
    const y=[36,32,39][(id-7)/2];
    sun(id===9?0xffab5b:cream,0,y,2.45);
    for(let j=1;j<=3;j++)band(cream,0,y-2.8-j,5.3-j,.35);
  }else{
    const y=id===12?34:36;
    for(const d of [1,-1]){
      leaf(green,0,y-9,2.5*d,y-6);
      leaf(red,0,y,2.55*d,y+3);
      leaf(0xe07e83,0,y,2.55*d,y-3);
    }
    band(green,0,y-6,.26,10);line(red,21);
  }
  backTitle(M,u,id);
}

// 양 끝의 큰 액자. 원화의 인물은 쓰지 않고 새싹과 이삭으로 파종과 수확을 나타낸다.
function harvest(M) {
  for(const side of [-1,1]){
    const west=side===-1;
    const flat=d=>panel(M,(x,y)=>[(92.1+d)*side,y,-side*x]);
    const {mark}=flat(.15);
    const sky=west?0x37536d:0x4083a7;
    mark(sky,[-8,29],[8,31],[8,43],[-8,43]);
    mark(west?0xba5b40:0x275343,[-8,15],[8,15],[8,19],[-8,24]);
    mark(west?0xe58934:0x489361,[-8,24],[8,19],[8,27],[-8,25]);
    mark(west?0xf4b85b:0x99bc67,[-8,25],[8,27],[8,31],[-8,29]);
    for(const d of [-1,1]){
      const ledge=[[8*d,15],[9*d,14],[9*d,44],[8*d,43]];
      mark(d===1?0x584440:0xb47f4f,...(d===1?ledge:ledge.reverse()));
    }
    mark(ink,[-8,43],[8,43],[9,44],[-9,44]);
    mark(0xdab984,[-9,14],[9,14],[8,15],[-8,15]);
    const fg=flat(.28);
    fg.sun(west?0xffad57:0xfff5d8,-5,40.2,2.27);
    const crop=flat(.37);
    crop.stroke(cream,-1.52,15.7,1.9,36.7,.44);
    for(let i=0;i<(west?4:2);i++){
      const x=i*.43, y=i*2.8+(west?26:27);
      crop.leaf(west?0xffd265:0x91dc8c,x,y,x-5.2,y+4.35);
      crop.leaf(west?cream:0xd1ed85,x+.55,y+.23,x+6.43,y+4.12);
    }
    crop.leaf(west?gold:cream,1.9,36.6,3,42.3);
  }
}

// 옥상 이송 통로 두 줄과 세 번째 동의 전환탑. 통로 아래와 동 사이의 빈 공간을 지킨다.
function conveyor(M) {
  const {face,solid}=M;
  function post(u,v,r) {
    // 양면 판을 정사각 기둥의 대각선으로 교차시켜 옆에서 본 폭을 유지한다.
    for (const d of [-r,r]) {
      face(ink,[u-r,48,v-d],[u+r,48,v+d],[u+r,54.8,v+d],[u-r,54.8,v-d]);
    }
  }
  // 통로 양 끝은 두 동의 벽과 같은 면이다.
  box(M,35.5,49.2,-9,9,45.8,48,ink,0x879697,ink,false);
  solid(rect(35.5,49.2,-9,9),45.8,48,true);
  for (const t of [-6.5,6.5]) {
    box(M,-87,87,t-1.1,t+1.1,50.35,51.5,0xc38844,0xffcf7f,ink);
    solid(rect(-87,87,t-1.1,t+1.1),50.35,51.5,true);
    for(const u of [-84,-64,-44,-24,-4,16,33,53,68,84]) {
      // 양면 강판 한 장으로 이송로 밑의 V자 지지대를 만든다.
      for(const d of [-1,1]){
        face(0x314b49,[u,48,t],[u+1.32*d,48,t],[u+2.9*d,50.35,t]);
      }
    }
    for(const end of [-87,87]) post(end,t,.16);
  }
  box(M,39,45,-7.9,7.9,51.5,54.8,0x354456,null);
  solid(rect(39,45,-7.9,7.9),51.5,54.8);
  for(const u of [38,46]){
    for(const t of [-8.3,8.3]){
      post(u,t,.25);
      solid(rect(u-.25,u+.25,t-.25,t+.25),48,54.8);
    }
  }
  box(M,37.6,46.4,-8.75,8.75,54.8,55.2,ink,0x63757c);
  solid(rect(37.6,46.4,-8.75,8.75),54.8,55.2,true);
}

export function build({THREE,x,z,height}) {
  const levels=survey(x,z).map(p=>height(...p));
  const base=levels.reduce((a,b)=>a+b)/levels.length;
  const M=model(THREE,x,base,z);
  for(const [k,group] of rows.entries()){
    const values=levels.slice(k*7,(k+1)*7);
    row(M,group,k*6,Math.min(...values)-base-1.7,values.reduce((a,b)=>a+b)/7-base);
  }
  harvest(M);
  conveyor(M);
  return M.finish();
}
