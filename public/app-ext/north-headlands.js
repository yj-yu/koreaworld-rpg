// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintSeaRock:cell===8?paintSeaRockEdge:cell===9?paintSeaRockGate
    :cell===10?paintEstuary:cell===11?paintEstuaryEdge:cell===12?paintEstuaryGate
    :cell===13?paintRidge:cell===14?paintRidgeEdge:cell===15?paintRidgeGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

function paintSeaRock(g,lamps) {
  // The upper register carries the bronze lettering and the windows of the round room.
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const text=(s,x,y,r,c)=>{
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;
    g.font='700 '+r+'px "Noto Sans KR",sans-serif';
    g.fillText(s,x,y);
  };
  const line=(p,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();
    for(let i=0;i<p.length;i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);
    g.stroke();
  };
  rect(0,0,256,256,lamps?'#000000':'#eeeadc');
  for(let i=0;i<3;i++){
    const u=4+50*i;
    rect(u,57,47,79,lamps?'#453724':'#384a4b');
    for(let j=0;j<13;j++){
      const dr=Math.round((i*6+j*4)*.88);
      const c=lamps?['#765536','#a1774e','#654c3e'][i]:'rgb('+(48+dr)+','+(67+dr)+','+(70+dr)+')';
      rect(u+2,59+j*5.7,43,5.88,c);
    }
    rect(u+4,62,3,71,lamps?'#6d4c2b':'#68736b');
    rect(u+38,62,4,71,lamps?'#5f4722':'#53615e');
    for(const h of [0,45])rect(u+h,57,2,79,lamps?'#0a0808':'#a1aaa5');
    for(const v of [0,22,77])rect(u,57+v,47,2,lamps?'#201c1b':'#cecdbf');
    if(!lamps){
      for(let r=0;r<7;r++)line([u+11+r*4,63,u+11+r*4,77],.49,'#798b8d');
      for(let j=0;j<4;j++)rect(u+11,118+j*3,28,1.1,'#6c6554');
      rect(u+11,116,2,17,'#776751');
      rect(u+8,123,4,9,'#4c433a');
      line([u+31,81,u+42,95,u+42,118],1.1,'#92a399');
    }
  }
  if(lamps)return;
  for(const [i,c]of [...'목란관'].entries()){
    const x=28+i*51;
    text(c,x+1.8,29,38,'#bdb39e');
    text(c,x,27,38,'#694e2c');
    text(c,x,25.9,38,'#805d2b');
  }
  // Wrought green medallions and the dark green trail board.
  rect(161,3,93,77,'#ebf0df');
  for(let j=0;j<4;j++){
    const x=174+22.3*j;
    line([x,6,x,76],2,'#408e77');
    for(const side of [-1,1]){
      const p=[x,12,x+7*side,23,x+8*side,34,x+4*side,39,x+8*side,46,x+7*side,55,x,69];
      line(p,2,'#42826c');
      dot(x+5*side,31,2.1,'#568e78');dot(x+5*side,48,2.1,'#568e78');
    }
    dot(x,40,3.7,'#589674');
  }
  for(const y of [4,74])rect(161,y,92,2,'#699d82');
  rect(160,86,93,51,'#765941');
  for(let y=88;y<137;y+=3)line([161,y,198,y-.9,224,y+.7,252,y+.2],.96,y%2?'#876857':'#91765b');
  rect(4,143,171,109,'#224c3e');rect(5,144,169,23,'#142f28');
  text('구룡연 등산로',69,156,14,'#fffcf4');text('九龍淵 登山路',140,156,7,'#c4dbca');
  for(let i=0;i<16;i++)line([7,187+3.7*i,28,180+3.9*i,75,190+3.1*i,126,176+4.1*i,172,169+3.6*i],.6,'#325e47');
  const course=[45,246,55,236,69,233,76,227,91,222,98,211,113,206,119,194,131,184,135,176];
  line(course,1.7,'#d1d8cc');line([119,194,142,191,156,179],1.2,'#bdd6cf');
  line([45,246,60,221,76,205,111,179,124,173,135,176],1.3,'#f8b344');
  for(let i=0;i<course.length;i+=2)dot(course[i],course[i+1],1.9,i===2?'#db553d':'#a8cd6b');
  for(const [x,y]of [[24,182],[34,211],[144,208],[137,235]]){
    dot(x,y,11.7,'#658e86');dot(x,y,10.2,'#7898b0');
    line([x-9,y+3,x-2,y-6,x+3,y+1,x+6,y-4,x+10,y+3],3,'#777368');
    line([x-10,y+3,x-2,y+6,x+9,y+4],4,'#315846');
    line([x-6,y+6,x+7,y+5],1.8,'#96c4c2');
  }
  for(const [s,x,y]of [['목란관',85,235],['옥류동',102,202],['구룡폭포',112,173],['상팔담',157,174]])text(s,x,y,6,'#fae4b3');
  // Rust-red girders. Rivet heads lie under the small circular posts.
  rect(181,143,72,109,'#a64331');
  for(let i=0;i<41;i++){
    const x=183+(i*31%67),y=145+i*13%85;
    rect(x,y,.72,7+i%13,i%2?'#954535':'#aa523e');
  }
  for(const y of [146,149,242,246]){
    rect(182,y,70,1.5,y%2?'#da7561':'#793728');
    for(const x of [187,199,234,246])dot(x,y+1.44,1.42,'#682b24');
  }
  for(const y of [160,183,210,234])for(const x of [189,244])dot(x,y,2,'#963627');
}

function paintSeaRockEdge(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000000':'#94a8a1');
  if(lamps)return;
  let seed=7761;
  const u=()=>((seed=seed*16807%2147483647)/2147483647);
  const clip=(x,y,w,h,fn)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();fn();g.restore();};
  // Standing water. The centre is deep green and the granite shelf shows through at the edges.
  rect(2,2,155,153,'#73aaa0');
  for(let k=0;k<18;k++){
    const r=75-k*3.6,s=1-k/18;
    g.fillStyle='rgb('+Math.round(27+93*s)+','+Math.round(77+99*s)+','+Math.round(79+75*s)+')';
    g.beginPath();g.arc(79,78,r,0,Math.PI*2);g.fill();
  }
  clip(2,2,155,153,()=>{
    for(let n=0;n<1260;n++){
      const x=u()*154+2,y=u()*151+2;
      const edge=Math.hypot(x-80,y-78)>61;
      rect(x,y,1.2+u()*7,.41+u()*.88,edge?(n%3?'#d8dec04a':'#97ada046'):n%4?'#27585e49':'#edfff16d');
    }
  });
  rect(2,161,155,93,'#83a69b');
  for(let n=0;n<426;n++){
    const y=162+u()*88;
    rect(4+u()*141,y,1.7+u()*8,.56+u()*1.48,n%3?'#4a726958':'#edf6db96');
  }
  // Only this continuous strip is animated by the water shader.
  rect(162,0,94,256,'#bad7d8');
  clip(162,0,94,256,()=>{
    for(let i=0;i<326;i++){
      const x=162+u()*94,y=-28+u()*322;
      g.strokeStyle=i%2?'#648d925b':i%5?'#fafffa8a':'#fffefa';
      g.lineWidth=.42+u()*1.81;
      g.beginPath();g.moveTo(x,y);
      for(let j=1;j<=6;j++)g.lineTo(x+Math.sin(j*.612+i)*.9+u()*.87,y+j*(6+i%3));
      g.stroke();
    }
    for(let i=0;i<219;i++)rect(165+86*u(),252*u(),1+u(),2+u()*8,'#ffffff82');
  });
}

function paintSeaRockGate(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000000':'#e6e3d9');
  if(lamps)return;
  let seed=92301;
  const u=()=>((seed=seed*16807%2147483647)/2147483647);
  const line=(p,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();
    for(let i=0;i<p.length;i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);
    g.stroke();
  };
  // Pale crystalline slabs. Slight changes of scale break up the quarry-like repeats.
  g.save();g.beginPath();g.rect(0,0,256,163);g.clip();
  for(let k=0;k<580;k++){
    const x=u()*267-5,y=u()*180-9;
    line([x,y,x+u()*10,y+3+u()*17],.21+u()*5.31,k%3?'#7f797211':'#ffffff2d');
  }
  for(let k=0;k<1610;k++)rect(1+u()*250,u()*159,.49+u()*1.71,.77+u()*1.73,k%3?'#736e6125':'#fffcf5bd');
  for(let i=0;i<9;i++){
    let x=i%2?-3:25+u()*231,y=i%2?u()*142:-4;
    const p=[x,y],a=i%2?1:.13,b=i%2?-.187:1;
    for(let k=0;k<16;k++){
      x+=a*(14+14*u())+5*(u()-.48); y+=b*(10+9*u())+4*(u()-.5);
      p.push(x,y);
    }
    line(p,.57+(i%3)*.32,i%4?'#91887952':'#635f5782');
    line(p.map((x,j)=>j%2?x+1.48:x+.57),1.21,'#fffdf1b5');
  }
  g.restore();
  rect(1,166,117,88,'#a8a295');
  for(let i=0;i<6;i++){
    const y=166+14.6*i;
    for(let j=0;j<5;j++){
      const x=2+j*23.14;
      rect(x+1,y+1,21.84,13.5,['#ccc7bb','#d3cec3','#d8d2c4','#c7c3b9'][(i+j*i)%4]);
      rect(x+1,y+1,21.2,.62,'#fbf8ec');
    }
  }
  rect(122,166,132,88,'#958c7c');
  for(let n=0;n<710;n++){
    const x=126+122*u(),y=171+78*u(),r=.6+u()*3.16;
    g.fillStyle=['#c8c2b4','#a49b89','#968c80','#766f66','#c4b8a0'][n%5];
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
    rect(x-r,y-r,r,.5,'#ede9d58a');
  }
}

// Limewash, a timber casement and glass facets. The low warm tint is static.
function paintEstuary(g,lamps) {
  let seed=87897;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function rect(x,y,w,h,c) {
    g.fillStyle=c;
    g.fillRect(x,y,w,h);
  }
  function strip(x,y,w,h,tones) {
    const tone=g.createLinearGradient(x,y,x,y+h);
    tones.forEach((c,i)=>tone.addColorStop(i/(tones.length-1),c));
    rect(x,y,w,h,tone);
  }
  rect(0,0,256,256,lamps?'#000':'#ecece8');
  if(!lamps){
    strip(0,0,168,149,['#d7d7d4','#f5f5f0','#f4f5f3','#fffef9','#fdfdfc','#eeeae2']);
    for(let i=0;i<2600;i++){
      const t=r();
      rect(166*r(),147*r(),.32+1.35*r(),.25+1.66*r(),t<.5?'rgba(255,255,254,.76)':t<.92?'rgba(87,88,76,.076)':'rgba(129,101,70,.23)');
    }
    for(let i=0;i<37;i++) {
      const x=165*r(),h=13+68*r();
      strip(x,2,1+r()*2,h,['rgba(90,86,56,.082)','rgba(90,86,56,0)']);
      strip(x,149-h/2,2+r()*4,h/2,['rgba(67,61,47,0)','rgba(67,61,47,.07)']);
    }
  }
  function pane(x,y,w,h,shade,colors,co) {
    if(!lamps)strip(x,y,w,h,colors);
    else strip(x,y,w,h,shade);
    if(!lamps)for(const [u,v] of [[.12,.04],[.18,.135],[.62,.033],[.7,.02]]) {
      g.fillStyle=co;
      g.beginPath();
      g.moveTo(x+u*w,y);
      g.lineTo(x+(u+v)*w,y);
      g.lineTo(x+(u+v+.1)*w,y+h);
      g.lineTo(x+(u+.1)*w,y+h);
      g.fill();
    }
    if(!lamps) {
      rect(x,y,w,1.7,'rgba(5,24,28,.38)');
      rect(x,y+h-2,w,1.1,'rgba(220,245,253,.36)');
    }
  }
  pane(0,153,126,103,['#745127','#ffe6a3','#b3884c'],['#2a3a46','#73969c','#b0c3c3','#dde8d8','#59767f','#456572'],'rgba(214,239,248,.33)');
  pane(131,153,125,103,['#392610','#b78651','#826442'],['#354442','#517372','#719297','#a3b9bb','#37505c'],'rgba(185,206,224,.23)');
  for(let u=0;u<2;u++)for(let v=0;v<2;v++) {
    const x=174+u*40,y=3+v*74;
    if(!lamps){
      rect(x-2,y-1,42,74,'#275354');
      rect(x-1,y,40,72,'#49817b');
      rect(x+1,y+2,37,69,'#24403f');
    }
    pane(x+3,y+4,32,65,['#20190c','#23190b','#100b05'],['#233941','#416364','#6a8786','#324549','#283943'],'rgba(159,192,203,.16)');
    if(!lamps)rect(x+1,y+69,37,1,'#568e82');
  }
}

// Irregular split stone, wave-cut dark strata, and a pale yard.
function paintEstuaryEdge(g,lamps) {
  g.fillStyle=lamps?'#000':'#948d7d';
  g.fillRect(0,0,256,256);
  if(lamps)return;
  let seed=83741;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const shade=(h,t=0)=>'rgb('+[h+t,h,h-t].join(',')+')';
  function edge(x,y,z,w,c,b=1) {
    g.beginPath();g.moveTo(x,y);g.lineTo(z,w);
    g.lineWidth=b;g.strokeStyle=c;g.stroke();
  }
  for(let j=0;j<7;j++){
    const y=j*20;
    for(let x=j%2?-20:-5;x<256;){
      const w=19+26*r(),a=x+r()*5,b=y+1.3*r(),f=x+w-1.6;
      g.fillStyle=shade(Math.round(138+r()*83),Math.round(r()*17));
      g.beginPath();
      g.moveTo(a+2,b);g.lineTo(f-5,b+1);g.lineTo(f,b+2+r()*4);g.lineTo(f-1,b+15);
      g.lineTo(f-4,b+18);g.lineTo(x+3,b+17.3);g.lineTo(x+1,b+13);g.lineTo(x+.6,b+3);g.fill();
      edge(a+2,b+.7,f-5,b+1.1,'rgba(254,247,227,.74)',1.6);
      edge(x+3,b+17.3,f-4,b+18,'rgba(71,65,52,.86)',1.8);
      edge(f-4,b+18,f-.8,b+11,'rgba(86,81,71,.64)',1.7);
      if(r()<.4)edge(a+3,b+14,f-9,b+8,'rgba(86,81,71,.37)');
      x+=w;
    }
  }
  // Long bedding seams, short veins and sparse hairline cracks keep
  // repeat boundaries soft on differently sized cliff facets.
  g.fillStyle='#d2d1ca';g.fillRect(0,144,136,112);
  for(let j=0;j<83;j++) {
    const y=149+108*r(),x=-28+144*r();
    const w=16+62*r(),h=1+7*r(),s=(r()-.43)*11;
    g.fillStyle=shade(Math.round(186+r()*39),Math.round(6*r())-2);
    const t=x+.49*w,v=y+s*.41+3*r()-1.5;
    g.beginPath();g.moveTo(x,y);g.lineTo(t,v);g.lineTo(x+w,y+s);
    g.lineTo(t+3,v+h);g.lineTo(x+5,y+h*.73);g.closePath();g.fill();
    if(j%4===0){
      edge(x,y,t,v,'rgba(250,244,227,.5)',1.18);
      edge(t,v+h,x+w,y+s,'rgba(67,61,53,.19)',1.02);
    }
  }
  for(let j=0;j<18;j++) {
    const x=117*r(),y=158+90*r(),u=x+2+13*r(),v=y+3+r()*5;
    const ink='rgba(54,50,46,.234)';
    edge(x+5,y-5,u,y,ink,.78);
    edge(u,y,(u+x)/2,v,ink,1.1);
    if(j%3===2)edge((u+x)/2,v,u+8,v+2,ink,.67);
  }
  g.fillStyle='#ece7dd';g.fillRect(139,144,117,112);
  for(let k=0;k<6200;k++){
    const x=256*r(),y=256*r();
    g.fillStyle=r()<.23?'rgba(97,83,59,.29)':r()<.6?'rgba(55,40,32,.13)':'rgba(255,255,249,.36)';
    g.fillRect(x,y,.55+1.21*r(),.36+1.72*r());
  }
}

// Blue corrugated roof, folded steel panels, concrete slabs and a small flag.
function paintEstuaryGate(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#e4e3df');
  if(lamps)return;
  let seed=2145;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  rect(0,0,128,136,'#61b6dc');
  for(let x=0;x<128;x+=8) {
    rect(x,0,2,136,'#377ead');
    rect(x+2,0,2,136,'#acd5e6');
    rect(x+4,0,2,136,'#75c5e8');
    for(let j=11;j<136;j+=52)rect(x+1,j,1.6,1.8,'#435b6e');
  }
  rect(133,0,123,136,'#d0d4d7');
  for(let i=0;i<4;i++){
    const x=133+i*31;
    rect(x+1,0,1.5,136,'#748080');
    rect(x+3,0,1.5,136,'#f4f3ed');
    for(let j=6;j<136;j+=13){
      rect(x+4,j,1.8,2,'#687070');
      rect(x+4,j,1.8,.76,'#e9ebe8');
    }
  }
  for(let x=0;x<131;x+=32){
    rect(x,141,1.4,115,'#9f9c95');
    rect(x+2,141,.8,115,'#fffdf2');
    for(let y=146+(x%64?0:27);y<256;y+=55){
      rect(x,y,32,1.4,'#898985');rect(x+1,y+1,31,1.3,'#fffdf2');
    }
  }
  for(let i=0;i<1700;i++){
    g.fillStyle=r()<.5?'rgba(238,246,250,.27)':'rgba(80,72,59,.17)';
    g.fillRect(r()*256,r()*256,.41+1.53*r(),.32+1.22*r());
  }
  rect(137,142,119,69,'#18458b');
  rect(137,154,119,39,'#faf8ee');
  rect(137,157,119,33,'#b22139');
  g.fillStyle='#f8f6ea';g.beginPath();g.arc(176,173.5,15.5,0,Math.PI*2);g.fill();
  g.fillStyle='#b12037';g.beginPath();
  for(let k=0;k<10;k++){
    const a=k*Math.PI/5,r=k%2?5.6:14.5;
    g.lineTo(176+Math.sin(a)*r,173.5-Math.cos(a)*r);
  }
  g.closePath();g.fill();
}

// Samsu. The pierced triangles, painted flowers, white edged brackets and
// lattice divisions follow the close views at the Hall of Paradise.
function paintRidge(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  fill(0,0,256,256,lamps?'#000':'#323934');
  if(lamps)return;
  const pine='#215746',mint='#559672',pearl='#ffe6bc',wine='#79282a',red='#b83e33',brass='#e4ac48',ink='#232929';
  const line=(x,y,u,v,w,c)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()};
  const leaf=(x,y,w,h,a,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()};
  const dot=(x,y,r,c)=>leaf(x,y,r,r,0,c);
  const polygon=(ps,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(...ps[0]);for(const p of ps.slice(1))g.lineTo(...p);g.closePath();g.fill()};
  const petal=(x,y,r,n,shade)=>{
    dot(x,y,r,pearl);dot(x,y,.904*r,wine);
    for(let j=0;j<n;j++){
      const a=(2*j+1)*Math.PI/n;
      const u=x+.531*r*Math.cos(a),v=y+.531*r*Math.sin(a);
      leaf(u,v,r*.449,r*(n>5?.235:.31),a,pearl);
      leaf(u,v,r*.4,r*(n>5?.169:.218),a,shade);
    }
    dot(x,y,.305*r,pine);dot(x,y,.199*r,brass);
  };
  fill(2,2,152,43,pine);
  for(const y of [4,40]){
    fill(3,y,150,2,red);fill(3,y+1,150,.69,pearl);
  }
  for(let i=0;i<4;i++){
    const x=22.3+i*37.1;
    for(const s of [-1,1]){
      for(const r of [-1,1]){
        polygon([[x+18.6*s,23],[x+14*s,23+11*r],[x,23+16*r],[x+13*s,23+8*r]],brass);
        polygon([[x+17*s,23],[x+11*s,23+12*r],[x+9*s,23+8*r]],'#68a3a0');
        dot(x+15*s,23+13*r,1.9,pearl);dot(x+15*s,23+13*r,.91,red);
      }
    }
    petal(x,23,11.94,7,i%2?red:'#c86029');
  }
  fill(156,2,98,43,'#394449');
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    const x=160+11.7*i+3.8*(j%2),y=8.5+9.73*j;
    for(let k=0;k<3;k++){
      const a=Math.PI*(2*k/3+.5);
      for(const [w,c]of [[5.72,pearl],[4.36,(i+j)%2?'#34576a':'#ae4427'],[1.28,ink]]){
        line(x,y,x+6.1*Math.cos(a),y+6.1*Math.sin(a),w,c);
      }
    }
  }
  for(const y of [3,42])fill(157,y,96,1.3,wine);
  fill(2,47,147,36,'#3f8364');
  for(let j=0;j<4;j++){
    const x=21.73+35.36*j;
    for(const s of [-1,1])for(const d of [-1,1]){
      polygon([[x+16*s,65],[x+9*s,65+15*d],[x+8*s,65+11*d],[x+14*s,65+3*d]],pearl);
      line(x+13*s,65+14*d,x+17*s,65+9*d,2.2,red);
    }
    for(const [r,c]of[[13.3,ink],[11.9,brass],[11.3,red],[9.7,pine],[8.2,pearl],[7.3,wine],[5.8,'#4a7b70']]){
      polygon(Array.from({length:8},(_,i)=>[x+r*Math.cos((i+.5)*Math.PI/4),65+r*Math.sin((i+.5)*Math.PI/4)]),c);
    }
    petal(x,65,4.5,4,red);
  }
  fill(151,47,103,36,pine);
  const bands=[ink,red,pearl,'#355f6e',ink,brass,pearl,'#609661',ink,wine,pearl,mint,ink,red,pearl,'#4c7f95'];
  for(let k=0;k<bands.length;k++){
    const x=154+6.2*k;
    polygon([[x-1.4,48],[x+4.7,48],[x+7.8,57],[x+4.7,65],[x+7.8,73],[x+4.7,82],[x-1.6,82],[x+1.56,73],[x-1.6,65],[x+1.56,57]],bands[k]);
  }
  fill(2,85,123,55,pine);
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const x=64+s*(59-i*4.5);
      polygon([[x,86],[x-4.61*s,86],[x-8.2*s,96],[x-5.4*s,104],[x-10*s,112],[x-4.61*s,127],[x-4.61*s,139],[x,139],[x,127],[x-5.4*s,112],[x-.8*s,104],[x-3.7*s,96]],bands[15-i]);
    }
    dot(64+20*s,103,3,pearl);dot(64+20*s,103,1.94,red);
    dot(64+20*s,121,3,pearl);dot(64+20*s,121,1.94,red);
  }
  petal(64,112.5,19.7,8,red);
  fill(127,85,45,55,pine);petal(149.5,112.5,19.4,7,red);
  fill(174,85,80,55,mint);
  for(let j=0;j<5;j++){
    const x=213+j*7;
    for(const [n,c]of [[0,pine],[2,ink],[3.5,mint]]){
      const u=x-33+n;
      polygon([[u,139],[u,128],[u+3,123],[u+7,121],[u+9,124],[u+7,127],[u+5,124],[u+4,129],[u+8,136]],c);
    }
  }
  for(const s of [-1,1]){
    const x=214+s*21;
    for(const [w,c]of [[5.5,ink],[3.3,pearl],[1.94,red]]){
      line(x-s*18,102,x+s*5,100,w,c);
      line(x+s*5,100,x+s*16,89,w,c);
    }
    leaf(x,111,12,5,-s*.31,pine);leaf(x,111,9,2.8,-s*.31,'#63966c');
  }
  // The hall has white paper behind seven green lattice leaves.
  fill(2,142,49,112,'#ded9b7');
  for(let j=0;j<7;j++){
    const x=5.9+j*6.83;
    line(x,143,x,251,2.01,ink);line(x+.87,143,x+.87,251,.79,pine);
  }
  for(let j=0;j<22;j++){
    const x=146+j*4.9;
    const thick=j===0||j===21||j===8||j===15;
    fill(3,x,47,thick?2.91:1.13,thick?pine:'#385140');
    if(thick)fill(4,x,45,1,'#699371');
  }
  fill(53,142,53,112,pine);
  for(let j=0;j<7;j++){
    fill(54,143+15.8*j,51,1.6,'#254135');
    fill(54,145+15.8*j,51,.65,mint);
  }
  for(const s of [-1,1]){
    const x=79.5+s*19;
    line(x,147,x,249,2,'#69936d');
    line(x,248,79.5,237,1.68,brass);
    line(x,148,79.5,159,1.68,brass);
    for(let k=0;k<7;k++)leaf(79.5+s*(9-3*Math.cos(k)),168+9.7*k,5.8,2.74,-s*.72,k%2?'#7fa470':'#689763');
  }
  petal(79.5,197.5,12.68,6,red);
  fill(108,142,46,112,'#8c342c');
  for(let j=0;j<28;j++)fill(109+(j*15.7)%42,144+(j*9.29)%22,1.61,29+(j*21.3)%55,j%2?'#6439326a':'#af624756');
  for(let j=0;j<6;j++)fill(109,144+4.4*j,44,4.33,bands[j+2]);
  for(let j=0;j<2;j++)petal(131,185+33*j,11.69,6,j?mint:red);
  // Small painted dragons above the flat brackets. They face the corners.
  fill(156,142,98,56,pine);
  for(let j=0;j<21;j++){
    const u=j*4.2;
    leaf(162+u,166+6*Math.sin(u*.104),7,4,Math.cos(u*.104)*.63,j%2?'#dbc453':'#8f9e48');
  }
  polygon([[166,187],[179,179],[185,174],[201,158],[214,164],[225,160],[242,166],[249,171],[242,174],[213,174],[216,185],[191,183]],pearl);
  polygon([[187,177],[202,158],[214,164],[226,161],[244,170],[219,170],[210,172],[206,180]],brass);
  polygon([[213,176],[245,174],[214,182]],wine);
  dot(207,165,4.6,'#e3ebe1');dot(207.8,165,2.61,'#275268');dot(208.4,164.8,1.47,ink);
  for(let j=0;j<5;j++)line(219+5*j,174,220+5*j,177,1.42,pearl);
  fill(156,200,98,54,pine);
  for(const [r,c]of[[1,pearl],[.933,wine],[.824,brass],[.702,red],[.595,'#426f91'],[.308,pearl]]){
    const x=205,y=230;
    polygon([[x-45*r,y+19*r],[x-28*r,y-3*r],[x-29*r,y+5*r],[x-18*r,y-19*r],[x-17*r,y-4*r],[x+2*r,y-28*r],[x+14*r,y-5*r],[x+28*r,y-19*r],[x+31*r,y+3*r],[x+35*r,y-5*r],[x+45*r,y+19*r]],c);
  }
}

// Stone courses, weathered outcrops and exposed soil. The parapet at
// Kapsan uses the cleaner coursed blocks along the bottom of the cell.
function paintRidgeEdge(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  fill(0,0,256,256,lamps?'#000':'#4e5250');
  if(lamps)return;
  let s=7937;
  const pick=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  const poly=(p,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(...p[0]);for(const v of p.slice(1))g.lineTo(...v);g.closePath();g.fill()};
  const stroke=(p,w,c)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(...p[0]);for(const v of p.slice(1))g.lineTo(...v);g.stroke()};
  const pebble=(x,y,w,d,n,colors)=>{
    for(let i=0;i<n;i++){
      const u=x+pick()*w,v=y+pick()*d,a=.26+1.1*pick(),b=.8+1.47*pick();
      poly([[u-b,v],[u-.25*b,v-a],[u+b,v+.4*a],[u+.26*b,v+a]],colors[i%colors.length]);
    }
  };
  const stones=(a,b,w,d,n,r,rough,colors,shade)=>{
    fill(a-1,b-1,w+2,d+2,shade);
    for(let j=0;j<n;j++){
      const y=b+d*j/n,h=d/n;
      let last=a;
      for(let i=0;i<r;i++){
        const u=i===r-1?a+w:a+w/r*(i+.82+.32*(j%2)+rough*(pick()-.5)*.53);
        const left=last+.36,right=u-.4,t=y+.36,z=y+h-.42;
        const k=(1+pick())*rough,l=(1+pick())*rough;
        poly([[left,t+k],[left+l,t],[right-k,t+rough*(pick()-.5)],[right,t+l*.9],[right,z-l],[right-k,z],[left+k,z-rough*pick()],[left,z-k*.77]],colors[Math.floor(pick()*colors.length)]);
        stroke([[left+.43,z-k],[left+.43,t+.93*k],[left+l,t+.3],[right-k,t+.45]],1,'#e4e1cd85');
        stroke([[left+k,z-.31],[right-k,z-.45],[right-.72,z-l*.9],[right-.72,t+l]],1.1,'#24292c85');
        if(rough>.59&&pick()<.37){
          const x=(left+right)/2;
          stroke([[x,t],[x+1.58,t+h*.29],[x-.47,t+h*.55],[x+1,z]],.81,'#313432c5');
        }
        last=u;
      }
    }
    pebble(a+1.35,b+.82,w-2.7,d-2.1,n*r*5,['#34343244','#fffcef38','#625e503c']);
  };
  stones(3,3,143,109,10,7,1.51,['#857f73','#969281','#7c7b76','#727274','#8c8881','#999684','#676a6b'],'#44464a');
  fill(149,2,105,111,'#a59e90');
  for(let j=0;j<46;j++){
    const x=154+90*pick(),y=7+99*pick(),v=20*pick(),u=18*pick();
    poly([[x,y],[x+2,Math.max(5,y-u)],[Math.min(252,x+v),Math.max(5,y-u*.69)],[Math.min(253,x+v*.856),Math.min(111,y+u*.207)]],j%2?'#5b61645e':'#eee0c763');
  }
  for(let i=0;i<12;i++){
    let x=153+94*pick(),y=4+92*pick();
    const pts=[[x,y]];
    for(let j=0;j<6;j++){
      x=Math.max(152,Math.min(251,x+6-14*pick()));y=Math.min(110,y+6.8*pick());
      pts.push([x,y]);
    }
    stroke(pts.map(([x,y])=>[x+1,y]),1.53,'#d7d1bf');
    stroke(pts,.98,'#5d5655');
  }
  pebble(152,5,98,105,1130,['#fdf0d645','#19162746','#25201f88','#62595a49']);
  fill(2,115,115,66,'#e8ead7');
  pebble(4,117,110,61,1145,['#6879518c','#59644570','#ecf6cf68','#f8fede9a']);
  for(let k=0;k<141;k++){
    const x=7+104*pick(),y=122+53*pick();
    stroke([[x,y],[x-1.3,y-2.21],[x-3.3,y-3.9]],1.71,k%2?'#acc193':'#8f9d86');
    stroke([[x,y],[x+3.22,y-3.6]],1.27,'#d3e3b2');
  }
  fill(119,115,63,66,'#b79a77');
  pebble(121,117,58,62,493,['#43281b4e','#ffe3be58','#b99f8171','#574b2e52']);
  fill(184,115,70,66,'#574439');
  for(let i=0;i<62;i++){
    const u=187+60*pick(),y=116+35*pick();
    stroke([[u,y],[u+3,y+8],[u+.81,y+18],[u+3,y+28]],.58+2.49*pick(),['#806955','#735e48','#4a362e','#433931'][i%4]);
  }
  pebble(186,119,63,60,202,['#16110f58','#dcd1b934']);
  stones(3,184,133,69,6,8,.23,['#837e75','#948d84','#838384','#837e72','#726e68','#8c8b82'],'#5a5652');
  stones(140,184,113,69,6,6,.31,['#7e7772','#646261','#645b56','#82766e','#665e59'],'#d7c9ac');
}

// Jinbuk Pavilion, Kapsan. The upper plaque faces south. Its characters
// read from the right. The two buildings share the ceramic tile artwork.
function paintRidgeGate(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  fill(0,0,256,256,lamps?'#000':'#43342a');
  if(lamps)return;
  const line=(x,y,u,v,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()};
  const oval=(x,y,w,h,a,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()};
  const star=(x,y,r,n,red)=>{
    oval(x,y,r,r,0,'#f4cc87');
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n;
      oval(x+r*.48*Math.cos(a),y+r*.48*Math.sin(a),.453*r,.224*r,a,red);
    }
    oval(x,y,r*.36,r*.36,0,'#236659');oval(x,y,r*.21,r*.21,0,'#e6a655');
  };
  let s=245;
  const noise=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  fill(2,2,143,106,'#20262a');
  // Ten rows with ten cylindrical caps and visible pan joints.
  for(let j=0;j<10;j++)for(let k=0;k<10;k++){
    const x=3+k*14,y=3+j*10.32;
    fill(x,y,14.01,10.03,['#494d4c','#4e5858','#4d4e49','#555854'][Math.floor(noise()*4)]);
    fill(x+1,y+1,10.8,7.6,'#6c736f');fill(x+4,y,1.81,8,'#76786e');
    fill(x+7.4,y,2.15,10,'#313636');
    fill(x+9,y,4.41,10.1,'#7a7c71');fill(x+9.1,y,1.44,9.91,'#a6a799');
    fill(x+12.6,y,1.24,9.8,'#383f43');
    line(x+.2,y+8.36,x+3.2,y+9.5,1.21,'#9c9d8a');
    line(x+3.21,y+9.5,x+7.84,y+8.35,1.21,'#919282');
    line(x+9.23,y+9.38,x+12.81,y+9.19,1.3,'#545751');
  }
  fill(147,2,107,46,'#75352b');fill(149,4,103,42,'#c7884b');fill(150,5,101,40,'#422a2e');
  fill(151,6,99,38,'#172438');
  // Roof plaque. Vector strokes keep the archaic forms independent of fonts.
  const glyph=(x,strokes)=>{
    for(const stroke of strokes){
      const coords=stroke.split(' ').map(p=>p.split(',').map(Number));
      for(let i=1;i<coords.length;i++){
        const [a,b]=coords[i-1],[u,v]=coords[i];
        line(x+a,11+b,x+u,11+v,Math.abs(a-u)>Math.abs(b-v)?1.75:2.28,'#f1dfbb');
      }
    }
  };
  glyph(154,['1,8 10,7','6,1 5,26','6,8 2,16 0,18','6,11 10,14','11,6 24,5 24,9','12,6 12,10','9,10 27,9','18,1 18,16','12,12 13,16','13,12 24,12 23,16','12,16 23,16','16,16 13,20 20,23 26,26','8,19 27,18','23,18 20,22 14,25 9,26']);
  glyph(186,['10,1 9,26','1,10 10,9','1,21 10,17','16,1 15,22 16,24 24,24 26,22 26,18','25,7 21,11 15,14']);
  glyph(217,['6,1 4,6 0,10','6,2 10,6','2,9 9,9','0,14 10,13','6,8 5,23','1,16 3,20','10,15 8,19','0,24 10,21','11,4 26,4','19,1 17,8','13,7 13,20','14,8 24,7 24,19','13,11 24,11','13,14 24,14','13,17 24,17','10,20 28,20','17,21 11,26','21,22 27,26']);
  fill(147,50,107,58,'#acb299');
  for(let i=0;i<2;i++)for(let j=-7;j<13;j++){
    const x=149+8.6*j,u=Math.max(149,x),v=Math.min(252,x+56);
    if(v-u<.5)continue;
    const a=i?1:-1,b=i?51:106;
    line(u,b+a*(u-x),v,b+a*(v-x),2.75,i?'#25493e':'#456651');
  }
  fill(148,50,105,3,'#6a8b70');fill(148,104,105,3,'#274d40');
  fill(2,110,137,43,'#275c53');
  for(let i=0;i<4;i++){
    const x=20+i*33.6;
    for(const r of [-1,1]){
      line(x+16*r,131,x,114,3.1,'#efd692');
      line(x+16*r,131,x,148,3.1,'#b66f47');
      oval(x+12*r,118,2.58,5,-r*.42,'#7e9a6c');
      oval(x+12*r,144,2.58,5,r*.42,'#7e9a6c');
    }
    star(x,131,8.89,6,'#c7532e');
  }
  fill(141,110,113,43,'#284a36');
  const bands=['#579981','#244d4e','#da9f60','#9d3d31','#ede0a1','#6c9170','#e7c690'];
  for(let k=0;k<8;k++){
    const x=144+k*13.9;
    fill(x,112,13.68,38,bands[k%7]);
    for(let j=0;j<5;j++){
      line(x+j*1.07,112,x+6.643+j*1.07,132,1.86,bands[(k+j+1)%7]);
      line(x+6.64+j*1.07,132,x+j*1.07,150,1.86,bands[(k+j+1)%7]);
    }
  }
  fill(2,155,88,99,'#634736');
  for(let i=0;i<144;i++){
    const y=157+92*noise(),x=4+42*noise();
    line(x,y,x+40*noise(),y+1.3*noise()-.65,noise()*1.4+.25,i%2?'#453021':'#745547');
  }
  for(let i=0;i<6;i++){
    const y=157+15.8*i;
    fill(3,y,86,1.6,'#332d2c');fill(4,y+1.4,84,.86,'#917265');
    if(i%2)oval(24+11*i,y+9,5,1.32,.11,'#392b21');
  }
  fill(92,155,68,99,'#74372f');
  for(let i=0;i<7;i++){
    const x=94+9.11*i;
    fill(x,156,1.52,96,'#542824');fill(x+1.64,156,1.34,96,'#985040');
    for(let j=0;j<5;j++){
      const y=162+52*noise();line(x+3,y,x+3+noise()*3,y+27*noise(),.7,'#95503e');
    }
  }
  fill(162,155,92,99,'#345746');
  for(const r of [-1,1]){
    for(let i=0;i<8;i++){
      const a=.31*i-.72;
      oval(208+r*28*Math.cos(a),202+29*Math.sin(a),13.3,5.5,r*a,bands[(i+1)%7]);
      oval(208+r*27*Math.cos(a),202+29*Math.sin(a),11.1,3.9,r*a,bands[(i+2)%7]);
    }
    line(208+r*6,187,208+r*29,178,7.3,'#dfae56');
    oval(208+r*11,199,10.5,9.8,0,'#e2d795');oval(208+r*11,200,6.71,6.71,0,'#222425');oval(208+r*8.76,197,2.69,2.69,0,'#c8e9e4');
    line(208+r*3,218,208+r*20,212,4.68,'#e9cb9c');
    line(208+r*2,221,208+r*17,218,1.84,'#fbdfa8');
    line(208+r*4,209,208+r*13,213,5.13,'#bc3628');
  }
  star(208,166,7.58,6,'#c34223');star(208,238,10.64,7,'#a8422b');
}
