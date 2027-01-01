import {sill} from './boarding.js';

// The two solid stair cheeks also form the floor of the departure lounge.
// All furnishings use the terminal batches rather than individual meshes.
export function lounge({t},{b,pt,trim,panes,light,label}) {
  const ink=0x162c40,metal=0x899ba4,oak=0xb28154,cream=0xf3e7d5;
  const p=(x,z,y)=>pt(t,t.door+x,z,sill+y);
  const box=(x,z,w,l,y,h,c,m)=>b(x,z,w,l,sill+y,h,c,m);
  function fascia(x,z,y,w,text,reverse) {
    const h=w/4;
    box(x,z,w+.12,.16,y-.06,h+.12,ink);
    function face(title,dir){
      const edge=w/2*dir,k=z+dir*.09;
      label(title,[p(x-edge,k,y),p(x+edge,k,y),p(x+edge,k,y+h),p(x-edge,k,y+h)],true);
    }
    face(text,-1);
    if(reverse)face(reverse,1);
  }
  function planter(x,z) {
    box(x,z,.86,.86,.02,.57,0x80634b);
    box(x,z,.93,.93,.56,.06,metal);
    box(x,z,.85,.85,.62,.02,0x423e30);
    for(let i=0;i<23;i++){
      const a=i*2.4,u=Math.cos(a),v=Math.sin(a);
      const height=1.53-.14*(i%5), reach=.22+.09*(i%5);
      const at=(d,w,y)=>p(x+u*d+v*w,z+v*d-u*w,y);
      trim.quad(at(.07,0,.64),at(reach*.68,.085,height),at(reach,0,height-.12),at(reach*.68,-.085,height),
        [0x497653,0x275748,0x83a073,0x336e52][i%4]);
    }
  }
  for(const side of [-1,1]) {
    const a=(x,...args)=>box(side*x,...args);
    // Glazed balustrade, floor joints and directional strips from the stairs.
    a(2.54,0,.053,11.9,.11,.99,0x76a1b4,panes);
    a(2.54,0,.13,12,.02,.12,metal);
    a(2.54,0,.12,12,1.09,.075,ink);
    for(let i=-6;i<=6;i+=2)a(2.54,i,.08,.08,0,1.1,metal);
    for(let i=-5;i<6;i++)a(6.7,i,8.28,.016,.002,.006,0xb5ab9e);
    for(let i=3;i<=10;i++)a(i,0,.016,12,.002,.006,0xb5ab9e);
    a(6.55,-1.92,6.95,6.96,.01,.012,side>0?0x416071:0x53665f);
    for(const x of [3.22,9.88])a(x,-1.92,.035,6.78,.024,.005,0xe4be77);
    a(6.69,5.86,8.33,.27,0,4.12,ink);
    // Match the public side of the cafe and power wall to the check-in hall.
    for(let i=0;i<26;i++)a(2.76+i*.312,6.037,.18,.12,.09,3.9,i%2?0x926742:oak);
    for(const h of [.12,3.85])a(6.75,6.13,8.41,.13,h,.083,0xffe6ae,light);
    a(6.7,4.03,8.32,3.8,3.16,.3,0x293740);
    a(6.7,2.1,8.32,.1,3.16,.12,0xffedbc,light);
    for(let i=0;i<31;i++)a(2.89+i*.24,5.68,.16,.13,.04,3.12,i%2?0x89623f:oak);
    for(let i=0;i<5;i++) {
      const x=3.65+i*1.5;
      a(x,3.08,.04,.04,2.49,.68,ink);
      a(x,3.08,.33,.33,2.36,.15,0xbc8851);
      a(x,3.08,.28,.28,2.32,.05,0xffe2ac,light);
    }
    // Keep the view through the glass to the apron clear on both sides
    // of Gate 01. The screen below the gate number lists three services.
    a(4.83,-15.52,3.58,.24,2.14,1.83,ink);
    for(const x of [3.6,6.06])a(x,-15.52,.055,.055,3.96,.15,metal);
    a(4.83,-15.51,3.52,.21,2.09,.045,0x7bced3,light);
    // Cabin bags on the unoccupied seat bays, outside the passenger path.
    for(const z of [-13.46,-8.66]){
      const x=6.98;
      for(const dz of [-.16,.16]){
        a(x,z+dz,.1,.085,.02,.09,ink);
        a(x,z+dz,.035,.034,.73,.37,metal);
      }
      a(x,z,.04,.38,1.09,.05,ink);
      a(x,z,.33,.49,.105,.65,side>0?0x996244:0x387181);
      a(x,z,.345,.51,.63,.055,ink);
      for(let i=-2;i<=2;i++)a(x-.17,z+i*.089,.025,.04,.19,.39,metal);
    }
    planter(side*8.24,-16.82);
    planter(side*9.38,2.79);
    // Destination-facing branch signs, and the reverse view towards the door.
    fascia(side*4.88,-7.25,2.65,3.4,side>0?'충전   Charging   ↑':'카페   Café   ↑',
      side>0?'충전   Charging   →':'←   카페   Café');
    for(const x of [3.64,6.1])a(x,-7.25,.044,.044,3.55,.58,metal);
  }
  fascia(0,-5.65,2.41,3.84,'나가는 곳   Exit   ↓','↑   탑승구   Gate 01');
  for(const x of [-1.35,1.35])box(x,-5.65,.055,.055,3.42,.69,metal);

  // Coffee bar facing the left lounge, with a refrigerated display case.
  fascia(-6.37,5.45,1.91,4.1,'커피   COFFEE');
  box(-6.07,3.06,5.72,1.25,0,.96,0x845538);
  for(let i=0;i<34;i++)box(-3.34-i*.165,2.42,.127,.06,.11,.82,i%3?oak:0xbd9268);
  box(-6.07,3.02,5.89,1.4,.96,.1,cream);
  box(-6.07,2.34,5.71,.04,.9,.04,0xffdaa1,light);
  box(-4.82,2.98,2.42,.92,1.07,.81,0x96c6d1,panes);
  for(const h of [1.09,1.43,1.86])box(-4.82,2.98,2.46,.96,h,.045,metal);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
    const x=-3.87-i*.47,y=1.15+j*.34;
    box(x,2.86,.39,.48,y,.026,cream);
    box(x,2.86,.31,.34,y+.03,.13,i%2?0xb87b41:0x7b432f);
    box(x,2.86,.32,.35,y+.16,.026,0xffe0aa);
  }
  box(-7.41,3.24,1.32,.66,1.06,.79,ink);
  box(-7.41,2.89,1.62,.67,1.58,.28,metal);
  for(const x of [-7.79,-7.04]){
    box(x,2.8,.13,.14,1.45,.15,ink);
    box(x,2.76,.17,.18,1.07,.25,cream);
    box(x,3.14,.36,.39,1.86,.25,0x402c24);
  }
  // Power bar and stools. The open aisle extends all the way to the bar.
  fascia(6.36,5.45,1.91,4.1,'충전   CHARGING');
  box(6.18,3.72,5.96,1.13,1.01,.11,oak);
  box(6.18,4.16,5.96,.15,1.1,.28,ink);
  // Open laptop on the occupied stool's work surface.
  box(7.35,3.41,.49,.34,1.124,.03,metal);
  box(7.35,3.57,.49,.036,1.15,.33,ink);
  box(7.35,3.548,.45,.015,1.17,.28,0x6bc2d8,light);
  for(let i=0;i<5;i++){
    const x=3.78+i*1.19;
    box(x,4.069,.45,.04,1.15,.19,cream);
    for(const k of [-1,1])box(x+k*.11,4.04,.071,.025,1.21,.053,ink);
    box(x,2.59,.54,.54,.03,.06,metal);
    box(x,2.59,.09,.09,.09,.51,ink);
    box(x,2.59,.61,.57,.59,.11,0x327d83);
    box(x,3.82,.08,.67,0,1.01,ink);
  }
}

// One illustrated lightbox per airport, shared by the waiting areas.
// These are stylised city posters, separate from all live flight information.
export function cityPoster(ctx,x,y,field) {
  const {code,en}=field;
  const coastal=['ICN','PUS','CJU','KUV','KPO','RSU','YNY','MWX','USN'].includes(code);
  const sky=coastal?'#86b6cd':'#efbe8a',ink=coastal?'#21435e':'#553f43';
  const draw=(color,...coords)=>{
    ctx.fillStyle=color;
    ctx.fillRect(...coords);
  };
  ctx.save();
  ctx.translate(x,y);
  draw(sky,0,0,512,128);
  ctx.fillStyle='#ffe4ab';
  ctx.beginPath();ctx.arc(412,45,26,0,Math.PI*2);ctx.fill();
  for(let j=0;j<3;j++){
    ctx.fillStyle=[coastal?'#6795ac':'#b78570',coastal?'#366b84':'#886059',ink][j];
    ctx.beginPath();ctx.moveTo(0,128);
    for(let i=0;i<=512;i+=8) {
      const h=Math.sin(i*.035+j+code.charCodeAt(j))*13+Math.cos(i*.085+j)*4;
      ctx.lineTo(i,68+j*16+h);
    }
    ctx.lineTo(512,128);ctx.fill();
  }
  if(coastal){
    draw(ink,0,99,512,29);
    for(let i=0;i<18;i++)draw('#719295',275+i*53%199,102+i*7%23,11+i%9,1);
  }
  if(code==='ICN'||code==='PUS'){
    for(const u of [294,419]){
      draw(ink,u,26,5,77);
      for(const dir of [-1,1])for(let i=1;i<=7;i++){
        ctx.strokeStyle=ink;
        ctx.beginPath();ctx.moveTo(u+2,29+i*2);ctx.lineTo(u+dir*i*9,84);ctx.stroke();
      }
    }
    draw(ink,221,83,291,5);
  } else if(!coastal){
    for(let i=0;i<27;i++){
      const h=18+(code.charCodeAt(i%3)*13+i*17)%53;
      draw(ink,210+i*11,110-h,10,h);
    }
  }
  draw(ink,0,0,183,128);
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.font='bold 66px sans-serif';ctx.fillStyle='#fff5dc';ctx.fillText(code,17,50,150);
  ctx.font='bold 21px sans-serif';ctx.fillStyle=sky;ctx.fillText(en.toUpperCase(),21,98,146);
  ctx.restore();
}

// Collect the signs first. Both terminals at Gimhae use the same directions,
// and a runway without an L/R suffix needs just one cell at each end.
export function signAtlas(field) {
  const cells=new Map(), faces=[];
  function label(text,points,board=false) {
    const key=board?'board:'+text:text;
    if(!cells.has(key))cells.set(key,{text,board});
    faces.push({cell:cells.get(key),points});
  }
  function lightbox(points) {
    if(!cells.has(null))cells.set(null,{poster:true});
    faces.push({cell:cells.get(null),points});
  }
  function finishSigns(T) {
    const canvas=document.createElement('canvas');
    canvas.width=1024;
    canvas.height=128*Math.max(1,Math.ceil(cells.size/2));
    const ctx=canvas.getContext('2d');
    let i=0;
    for(const cell of cells.values()) {
      const x=(i%2)*512,y=Math.floor(i/2)*128;
      i++;
      let width=508;
      if(cell.poster)cityPoster(ctx,x,y,field);
      else {
        if(cell.board){ctx.fillStyle='#123553';ctx.fillRect(x,y,512,128);}
        ctx.fillStyle='#f8f7ed';ctx.font=cell.board?'bold 51px sans-serif':'bold 118px monospace';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(cell.text,x+256,y+65,500);
        if(!cell.board)width=Math.ceil(ctx.measureText(cell.text).width)+6;
      }
      cell.u=(x+256-width/2)/canvas.width;
      cell.v=(y+2)/canvas.height;
      cell.du=width/canvas.width;
    }
    // Preserve the order of the physical sign faces independently of sharing.
    const positions=[],uv=[],indices=[],dv=124/canvas.height;
    for(const {cell:{u,v,du},points} of faces) {
      const first=positions.length/3;
      for(const p of points)positions.push(...p);
      uv.push(u,1-v-dv,u+du,1-v-dv,u+du,1-v,u,1-v);
      indices.push(first,first+1,first+2,first,first+2,first+3);
    }
    const labels=new T.BufferGeometry();
    labels.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    labels.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    labels.setIndex(indices);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return new T.Mesh(labels,new T.MeshBasicMaterial({map,alphaTest:.32,side:T.DoubleSide}));
  }
  return {label,lightbox,finishSigns};
}
