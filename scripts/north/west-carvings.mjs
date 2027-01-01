// The two Kaesong figures stood in different places before they were
// displayed together. News1, 2021-02-13, images 4618376 and 4618377.
// The northern display on the museum guide is schematic. The two museum
// origins and the eastern shoulder used for Sinsong are estimates.
import { PI, TAU, DEG, TEX, sin, cos, mix, tint } from './model-kit.mjs';

const rock=TEX.ivy, incised=TEX.arch, marker=TEX.dorm;
const {abs,max,min,hypot,exp,sqrt,round}=Math;
const both=[-1,1],clamp=(x,a=0,b=1)=>max(a,min(b,x));
const rng=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
const pixel=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[pixel(x,y+h),pixel(x+w,y+h),pixel(x+w,y),pixel(x,y)];
const grain=patch(6,6,244,244);

// All three locations keep the original slopes. Short extracts of the
// game's 10 m height field, in 5 cm units relative to each origin, let
// the baked edges follow the same diagonal split as the walking surface.
const heights=[
 [10,26,40,56,70,88,108],[16,18,22,26,30,50,72],[20,12,6,-2,-10,12,36],
 [36,22,8,-4,-18,0,18],[50,32,12,-6,-24,-12,-8],[66,40,16,-8,-32,-24,-24],
 [80,50,20,-10,-40,-38,-36],[62,-32,-44,-52,-56,-54,-44],[52,-56,-56,-56,-56,-56,-52]
];
const hill=[
 [-5,1,5,-27,-59,-93,-125],[3,7,13,-21,-53,-87,-119],[11,15,21,-13,-47,-81,-115],
 [17,23,27,-7,-41,-75,-109],[25,31,35,1,-35,-69,-105],[17,17,17,-19,-57,-93,-129],
 [7,3,1,-39,-77,-117,-155]
];
function slope(rows,yaw,x0,z0){
  const s=sin(yaw*DEG),c=cos(yaw*DEG);
  return (x,z)=>{
    const X=3+(c*x-s*z-x0)*.1,Z=3+(s*x+c*z-z0)*.1;
    const i=Math.floor(X),j=Math.floor(Z),u=X-i,v=Z-j;
    const a=rows[j][i],b=rows[j][i+1],d=rows[j+1][i],e=rows[j+1][i+1];
    return (a+(b-a)*u+(d-a)*v+(e-b-d+a)*max(0,u+v-1))*.05;
  };
}
const museum=slope(heights,-93.7,2.9158,-4.5893);
const pagoda=slope(heights.slice(2),-93.7,3.621,-4.6766);
const ridge=slope(hill,-76.5,1.9943,-.2887);

// Fine relief can close to a point on the two-centimetre grid. At a
// fold end retain one triangle. Prefer the diagonal that spans both
// sides of a twisted quadrilateral rather than bridging its valley.
function carving(m,y,scale) {
  const [ox,oz]=m.org,s=sin(m.angle),c=cos(m.angle);
  const grid=([u,h,v])=>[round((ox+c*u-s*v)*50),round(h*50),round((oz+s*u+c*v)*50)];
  const lift=([u,h,v])=>[u*scale,y+h*scale,v*scale];
  function area([a,b,c],[d,e,f],[g,h,i]){
    d-=a;e-=b;f-=c;g-=a;h-=b;i-=c;
    return (e*i-f*h)**2+(f*g-d*i)**2+(d*h-e*g)**2;
  }
  const rendered=new Set();
  return (q,col,tile=rock,uv=grain)=>{
    const p=q.map(lift),r=p.map(grid);
    function tri(i,j,k){
      if(!area(r[i],r[j],r[k]))return;
      const signature=[r[i].join(),r[j].join(),r[k].join()].sort().join('/');
      if(rendered.has(signature))return;
      rendered.add(signature);
      m.tri(p[i],p[j],p[k],col,tile,[uv[i],uv[j],uv[k]]);
    }
    if(q.length===3){tri(0,1,2);return;}
    const d=min(area(r[0],r[1],r[2]),area(r[0],r[2],r[3]));
    const e=min(area(r[0],r[1],r[3]),area(r[1],r[2],r[3]));
    if(d>e){tri(0,1,2);tri(0,2,3);}
    else {tri(0,1,3);tri(1,2,3);}
  };
}
function trace(a,h) {
  if(h<=a[0][0])return a[0];
  for(let j=1;j<a.length;j++)if(h<=a[j][0]){
    const p=a[j-1];return mix(p,a[j],(h-p[0])/(a[j][0]-p[0]));
  }
  return a[a.length-1];
}
function ribbon(draw,sections,colours,n=1) {
  const rows=sections.length-1,m=sections[0].length-1;
  for(let i=0;i<rows;i++)for(let j=0;j<m;j++){
    const u=sections[i],v=sections[i+1];
    const f=(a,b)=>[.031+.938*a/rows,.506+(b/m-.5)*n*.94];
    draw([u[j],v[j],v[j+1],u[j+1]],colours[j],rock,[f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1)]);
  }
}
// Cross-sections are in metres for each 2.75 m museum figure. The
// Sinsong carving has its own sections with a different conversion.
function stoneBody(draw,profile,loops,c,turn=0,texture=null){
  const w=profile.length-1;
  const value=(row,i,j)=>{
    const [h,r,d,v=0,x=0,t=0,arch=0]=row,a=(i/loops-.5)*TAU+turn;
    const core=1+t*cos(a*3+.71*j);
    return [x+sin(a)*r*core,h+arch*max(0,cos(a))**2,v+cos(a)*d*core];
  };
  const map=(i,j)=>[.03+.94*i/loops,.03+.94*j/w];
  for(let i=0;i<loops;i++)for(let j=0;j<w;j++){
    const p=profile[j],q=profile[j+1];
    const corners=[value(p,i,j),value(p,i+1,j),value(q,i+1,j+1),value(q,i,j+1)];
    const col=tint(c,1+.019*cos(i*7.1+.31*j)+.018*sin(j*2.48));
    const uv=texture?.(i,j,corners,loops);
    draw(corners,col,uv?incised:rock,uv||[map(i,j),map(i+1,j),map(i+1,j+1),map(i,j+1)]);
  }
  for(const j of [0,w]){
    const row=profile[j],mid=[row[4]||0,row[0],row[3]||0];
    for(let i=0;i<loops;i++)draw([mid,value(row,i,j),value(row,i+1,j)],tint(c,j?1.01:.8));
  }
}
function blob(draw,x,y,z,w,h,d,c,n=8) {
  const rows=[[y-h,w*.28,d*.31,z,x],[y-.47*h,w*.91,d*.84,z,x],
    [y+.22*h,w,d,z,x],[y+.75*h,.688*w,.65*d,z,x],[y+h,w*.23,d*.21,z,x]];
  stoneBody(draw,rows,n,c);
}

// An elliptical section, then a low brow, eye sockets, cheekbones,
// nose bridge and lips carved into the same connected surface. The
// smaller incision follows the 3D eyelid and fades toward either ear.
function head(draw,id,c) {
  const village=id===2,tall=id===0;
  const y=tall?1.984:village?2.022:2.036;
  const h=tall?.421:village?.503:.516;
  const r=tall?.17:village?.214:.224;
  const deep=tall?.173:village?.211:.217;
  const centre=tall?.011:village?.026:.018;
  const faceid=[4+(id%2)*128,4+(id>>1)*128];
  const outline=[[0,.49,.58,.047],[.061,.709,.679,.049],[.132,.843,.8,.039],
    [.211,.926,.89,.029],[.333,.962,.943,.017],[.435,.992,.988,.008],
    [.564,1,1,0],[.728,.993,.999,-.004],[.882,.968,.94,-.005],[1,.904,.873,-.014]];
  const v=village?[0,.061,.132,.185,.232,.286,.345,.389,.431,.481,.54,.601,.658,.713,.784,.869,.931,1]
    :[0,.079,.156,.231,.286,.359,.421,.492,.541,.608,.681,.733,.81,.93,1];
  const half=village?24:tall?12:14;
  const n=half+10;
  const a=i=>i<=half?Math.asin(i*2/half-1):PI/2+(i-half)*PI/(n-half);
  const g=(v,p,w)=>exp(-(((v-p)/w)**2));
  function vertex(i,V) {
    const [,u,d,b]=trace(outline,V),A=a(i);
    const x=sin(A),q=abs(x),f=max(0,cos(A)),t=max(0,(1-q)*1.67);
    let z=b+centre+cos(A)*deep*d;
    if(i<=half){
      const lip=.28+.015*g(q,.25,.097)-.028*g(q,.08,.093);
      const eye=.58+.026*g(q,.691,.15);
      const brow=.71+.029*g(q,.458,.31);
      const relief=
        .031*g(q,0,.214)*g(V,.544,.19)+.038*g(q,0,.226)*g(V,.446,.072)
        +.013*g(q,.165,.09)*g(V,.436,.046)
        +.014*g(q,.326,.464)*g(V,brow,.068)
        -.027*g(q,.424,.29)*g(V,eye+.014,.081)
        +.014*g(q,.423,.251)*g(V,eye-.015,.027)
        +.017*g(q,.54,.28)*g(V,.409,.11)
        +.017*g(q,.025,.299)*g(V,lip,.035)
        +.016*g(q,0,.244)*g(V,.224,.032)
        +.016*g(q,0,.452)*g(V,.094,.074);
      z+=clamp(t)*relief*(tall?.78:village?1.06:.91);
      z+=.018*(u-.92)*f;
    }
    return [x*r*u+sin(3*V)*.005,y+h*V,z];
  }
  for(let j=0;j<v.length-1;j++)for(let i=0;i<n;i++){
    const p=v[j],q=v[j+1];
    const face=[vertex(i,p),vertex(i+1,p),vertex(i+1,q),vertex(i,q)];
    let uv;
    if(i<half){
      const tex=(k,t)=>pixel(faceid[0]+120*k/half,faceid[1]+120*(1-t));
      uv=[tex(i,p),tex(i+1,p),tex(i+1,q),tex(i,q)];
    }
    draw(face,tint(c,i<half?1:.973),uv?incised:rock,uv||grain);
  }
  for(const t of [0,1])for(let i=0;i<n;i++)draw([[0,y+t*h,0],vertex(i,t),vertex(i+1,t)],c);
  // Ears are attached at the back of each jaw and drop nearly to the neck.
  for(const s of both) {
    const section=[
      [-.056,.923,.024,.023,.039],[.008,.961,.037,.04,.033],
      [.185,1.015,.034,.056,.018],[.328,1.067,.039,.077,.024],
      [.516,1.083,.044,.074,.041],[.607,1.065,.041,.05,.044],[.648,1.021,.019,.024,.021]
     ].map(([t,u,w,d,z])=>[y+h*t,w,d,z,s*u*r]);
    stoneBody(draw,section,8,c);
    {
      const path=[[.17,1.018,.034],[.263,1.061,.047],[.423,1.082,.077],
        [.512,1.084,.074],[.544,1.082,.022],[.509,1.072,-.005],[.386,1.082,-.008]];
      ribbon(draw,path.map(([f,x,z])=>[[s*(x*r+.022),y+h*f,z-.018],[s*(x*r+.049),y+h*f,z],[s*(x*r+.031),y+h*f,z+.015]]),
        [tint(c,.73),tint(c,.924)],.146);
    }
  }
  // The crown, the smooth rounded cap and the low knot have quite
  // different outlines even when viewed from the side.
  const cap=tall?[
    [2.313,.18,.194,-.007,0,0,.038],[2.354,.186,.198,-.008,0,0,.029],[2.381,.17,.19,-.008,0,0,.022],
    [2.409,.178,.193,-.013],[2.446,.171,.181,-.019],[2.666,.168,.181,-.018,.005,.021],
    [2.728,.145,.166,-.018,-.008,.037],[2.75,.104,.132,-.012,-.018,.019]
  ]:village?[
    [2.455,.222,.215,.017,0,0,.027],[2.518,.221,.221,.012,0,0,.021],[2.586,.183,.186,.012],
    [2.611,.139,.132,.006],[2.631,.158,.157,.002],[2.685,.157,.152,.006],
    [2.728,.119,.137,.003],[2.75,.066,.095,0,.006]
  ]:[
    [2.415,.243,.236,.008,0,0,.085],[2.471,.246,.241,.003,0,0,.072],
    [2.561,.213,.221,-.007,0,0,.018],[2.592,.191,.189,-.01],
    [2.671,.158,.154,-.012],[2.724,.106,.106,-.011],[2.75,.058,.064,-.019]
  ];
  const hood=(i,j,p,n)=>{
    if(!tall||i<n*.25||i>=n*.75||p[0][1]<2.409)return;
    return p.map(([x,Y])=>pixel(192+clamp(x/.342,-.5,.5)*119,250-(Y-2.409)*344));
  };
  stoneBody(draw,cap,20,tint(c,village?.86:.976),0,hood);
  if(tall){
    // Faint oval and pointed relief of the crown, heavily weathered.
    const edge=both.flatMap(f=>[[f*.063,2.462,.16],[f*.062,2.512,.166],[f*.043,2.568,.17]]);
    for(let i=0;i<2;i++){
      const a=edge.slice(i*3,i*3+3);a.push([0,2.637,.173]);
      ribbon(draw,a.map(([x,y,z])=>[[x-.019,y,z-.021],[x,y,z+.011],[x+.019,y,z-.014]]),[tint(c,.952),tint(c,1.023)],.16);
    }
  }
}

// A sequence of sections perpendicular to the limb. The sleeve and
// the wrist share a contour, with the narrow recess between them.
function arm(draw,centres,c,n) {
  const bands=centres.map(([x,y,z,w,d],j)=>{
    const a=centres[max(0,j-1)],b=centres[min(centres.length-1,j+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1;
    return Array.from({length:n+1},(_,i)=>{
      const u=w*cos(i*TAU/n);
      return [x-u*dy/l,y+u*dx/l,z+d*sin(i*TAU/n)];
    });
  });
  ribbon(draw,bands,Array.from({length:n},(_,i)=>tint(c,.98+.043*sin((i+.5)*TAU/n))));
  for(const j of [0,bands.length-1]){
    const q=centres[j].slice(0,3);
    for(let i=0;i<n;i++)draw([q,bands[j][i],bands[j][i+1]],c);
  }
}
const sills=[
  [[.032,.463,.273,.013],[.193,.442,.265,.007],[.427,.402,.251,.009],
   [.771,.359,.238,.001],[1.03,.319,.197,.017],[1.32,.288,.196,.007],
   [1.548,.266,.184,.005],[1.75,.307,.201,.006],[1.863,.306,.191,-.011],
   [1.936,.258,.169,-.017],[1.978,.201,.144,-.015],[2.018,.147,.123,-.009],[2.125,.139,.111,-.008]],
  [[.239,.347,.231,-.015],[.348,.343,.216,-.021],[.454,.335,.225,-.004],
   [.596,.323,.214,.005],[.849,.297,.212,.011],[1.206,.289,.207,.018],
   [1.371,.287,.201,.021],[1.596,.284,.203,.009],[1.817,.32,.199,.003],
   [1.932,.342,.196,-.014],[1.997,.278,.153,-.012],[2.039,.179,.136,-.013],[2.17,.156,.117,-.004]],
  [[.076,.398,.228,-.059],[.159,.389,.223,-.031],[.346,.342,.219,-.013],
   [.567,.296,.215,.011],[.839,.268,.201,.015],[1.125,.257,.184,.028],
   [1.357,.277,.168,.021],[1.59,.258,.189,.027],[1.78,.291,.201,.018],
   [1.896,.301,.195,.007],[1.977,.261,.164,.007],[2.03,.182,.14,.011],[2.13,.154,.159,-.007]]
];

function drapery(draw,id,col) {
  const t=sills[id],village=id===2;
  const body=(h,x)=>{
    const [,r,d,z]=trace(t,h);
    return z+d*sqrt(max(0,1-(x/r)**2));
  };
  const base=(X,Y,D)=>[X,Y,body(Y,X)+D];
  stoneBody(draw,t,20,col);
  const strip=(points,w,d,mult=1)=>{
    const row=points.map(([x,h],i)=>{
      const a=points[max(0,i-1)],b=points[min(points.length-1,i+1)];
      const dx=b[0]-a[0],dy=b[1]-a[1],k=w/hypot(dx,dy);
      const f=i===0||i===points.length-1?.58:1;
      const pt=(t,v)=>base(x+k*dy*t*f,h-k*dx*t*f,v*f);
      return [pt(.97,-.012),pt(.36,d),pt(-.32,d*.916),pt(-1,-.009)];
    });
    ribbon(draw,row,[tint(col,.806*mult),tint(col,1.013*mult),tint(col,.964*mult)],.18);
  };
  const cowl=(x,z,width,sag,w,d,tilt=0,n=13)=>{
    const p=[];
    for(let k=0;k<=n;k++){
      const u=k/n*2-1;
      p.push([x+u*width,z+sag*(1-sqrt(1-.99*u*u))+tilt*u]);
    }
    strip(p,w,d);
  };
  // The three folds at the neck continue past the ear on the flank.
  for(let i=0;i<(id===0?2:3);i++){
    const h=(id===1?1.985:1.939)+i*(village?.033:.043);
    cowl(.003,h,.139,.033,.018,village?.011:.014,i===0?.007:.002,8);
  }
  if(id===0){
    // The crown belongs to the figure with the least distinct robe.
    strip([[-.216,1.92],[-.114,1.828],[.036,1.708],[.158,1.653],[.25,1.642]],.047,.022);
    strip([[-.239,1.832],[-.126,1.771],[.034,1.656],[.138,1.617],[.24,1.61]],.029,.018);
    cowl(.042,1.483,.195,.057,.034,.022,.012);
    for(let i=0;i<3;i++)strip([[-.271,1.214-.12*i],[-.173,1.272-.11*i],[-.05,1.309-.124*i],[.049,1.31-.131*i]],.036,.017,.982);
    for(const f of both){
      strip([[f*.317,.683],[f*.343,.447],[f*.359,.214],[f*.391,.077]],.029,.024);
      strip([[f*.279,.598],[f*.296,.412],[f*.318,.211],[f*.348,.077]],.022,.016);
    }
    strip([[-.36,.559],[-.244,.614],[-.115,.658],[.039,.701],[.163,.758],[.324,.854]],.027,.018);
  }else if(id===1){
    // The tight concentric folds pass through the gap between the
    // long falling sleeve and the lower hand.
    cowl(.039,1.498,.193,.378,.049,.029,-.023,13);
    cowl(.036,1.568,.156,.344,.028,.023,-.013,11);
    for(let j=0;j<7;j++){
      const u=j/6;
      cowl(.086-u*.014,.536+j*.105,.198+.006*sin(j*2),.138+.073*sin(u*3),.046,.029,-.011-.021*u);
    }
    cowl(-.006,.443,.316,.12,.041,.025,-.004);
    cowl(-.004,.385,.307,.076,.029,.016,.011);
    for(let j=0;j<5;j++){
      const x=-.293+.026*j;
      strip([[x,.561],[x+.012,.42],[x+.014,.324],[x-.019,.244]],.017,.013);
    }
    for(const f of both)for(let j=0;j<3;j++)
      strip([[f*(.222+.011*j),1.918-.067*j],[f*.228,1.846-.082*j],[f*.235,1.712-.081*j]],.025,.024);
  }else{
    // Broad fields of relatively plain stone on the Sinsong carving.
    cowl(.018,1.514,.221,.131,.03,.025,.011);
    cowl(.01,1.827,.252,.111,.024,.021,.012);
    cowl(.002,1.876,.211,.084,.015,.015);
    for(const [h,r,sag]of [[1.133,.245,.111],[.866,.261,.093],[.559,.286,.058],[.199,.346,.036]])
      cowl(.006,h,r,sag,.021,.016,.003,15);
    strip([[.002,.096],[.002,.359],[.013,.624],[.018,.946],[.016,1.344]],.019,.018);
    for(const s of both)strip([[s*.209,.143],[s*.194,.359],[s*.182,.584],[s*.166,.957]],.014,.013);
  }
}

function hand(draw,x,y,z,pose,c){
  const hanging=pose==='low',tilted=pose==='diagonal'||pose==='inward';
  const offset=hanging?.063:.085;
  const u=tilted?.69:hanging?0:1,v=tilted?.724:hanging?-1:0;
  const put=(a,b,t)=>[x+(u*a-v*b)*(pose==='inward'?-1:1),y+v*a+u*b,z+t];
  const shape=(a,b,z,w,d)=>[...put(a,b,z),w,d];
  arm(draw,[shape(-offset,.001,-.013,.054,.056),shape(-.024,.004,.001,.078,.071),
    shape(.05,0,.011,.072,.052),shape(offset+.021,-.004,.004,.043,.029)],c,9);
  for(let j=0;j<4;j++){
    const b=(j-1.5)*.032;
    const l=[.073,.102,.112,.084][j];
    const f=pose==='low'?.009:.002;
    const seq=[shape(-.04,b,.027,.018,.019),shape(.022,b-f,.054,.02,.021),
      shape(l*.79,b-.002,.052,.02,.022),shape(l,b*.84-.006,.028,.013,.018)];
    arm(draw,seq,tint(c,.967+.013*j),5);
  }
  arm(draw,[shape(-.082,.018,.007,.021,.029),shape(-.056,.052,.032,.025,.022),
    shape(.006,.068,.041,.03,.022),shape(.044,.033,.048,.018,.017)],tint(c,.96),6);
}
function sleeves(draw,id,c) {
  function sleeve(seq,shade=1){
    arm(draw,seq,tint(c,shade),12);
  }
  if(id===0){
    sleeve([[-.228,1.926,.021,.052,.082],[-.272,1.871,.024,.081,.105],
      [-.282,1.736,.028,.092,.11],[-.286,1.565,.044,.084,.107],
      [-.274,1.457,.109,.078,.097],[-.232,1.493,.186,.076,.071],
      [-.159,1.579,.233,.069,.069],[-.112,1.639,.254,.061,.057]]);
    hand(draw,-.093,1.669,.247,'diagonal',c);
    sleeve([[.21,1.936,.034,.061,.083],[.256,1.883,.028,.076,.102],[.279,1.77,.035,.086,.093],
      [.283,1.586,.044,.079,.087],[.292,1.371,.074,.079,.087],[.283,1.319,.137,.071,.08],
      [.242,1.303,.186,.068,.073],[.155,1.316,.21,.061,.062],[.095,1.333,.231,.055,.059]]);
    hand(draw,.022,1.335,.234,'flat',c);
    {
      blob(draw,.007,1.402,.255,.043,.051,.042,tint(c,.97));
      // Low, worn folds fanning from beneath the bent forearm.
      for(let j=0;j<4;j++){
        const p=j*.038;
        arm(draw,[[.205+.41*p,1.285,.164-p*.8,.02,.014],[.227+p*.44,1.211,.148-p*.71,.017,.014],
          [.236+p*.49,1.057,.139-p*.69,.018,.018],[.285+p*.41,.813,.102-p*.64,.02,.014]],tint(c,.951),5);
      }
    }
  }else if(id===1){
    sleeve([[-.221,1.995,.006,.051,.089],[-.284,1.957,.058,.099,.129],
      [-.302,1.823,.062,.122,.146],[-.299,1.624,.098,.119,.152],[-.283,1.463,.136,.119,.149],
      [-.25,1.349,.165,.119,.141],[-.208,1.363,.227,.095,.104],
      [-.165,1.465,.224,.085,.084],[-.137,1.571,.237,.055,.06]],.996);
    hand(draw,-.093,1.603,.221,'diagonal',c);
    sleeve([[.228,1.964,.008,.039,.046],[.296,1.922,.014,.079,.089],
      [.312,1.816,.043,.096,.113],[.314,1.623,.067,.099,.117],[.32,1.431,.101,.107,.129],
      [.323,1.262,.12,.094,.12],[.278,1.211,.166,.089,.109],[.22,1.193,.214,.086,.092],
      [.145,1.192,.237,.076,.077]]);
    hand(draw,.056,1.194,.241,'flat',c);
    {
      for(let j=0;j<4;j++){
        const y=1.835-.114*j;
        arm(draw,[[-.399,y-.071,.109,.027,.028],[-.368,y,.178,.021,.028],
          [-.312,y+.01,.207+.025*j,.023,.023],[-.234,y-.036,.164+.02*j,.017,.021]],tint(c,.959),5);
      }
      for(let j=0;j<4;j++){
        const x=-.222+.044*j;
        arm(draw,[[x-.067,1.381,.256,.033,.026],[x-.044,1.245,.261,.031,.028],
          [x-.026,1.074,.242,.032,.027],[x-.069,.915,.22,.03,.025],
          [x-.134,.803,.156,.031,.031],[x-.165,.728,.074,.019,.017]],tint(c,1-.018*j),7);
      }
    }
  }else{
    // The lowered hand, palm out, is separate from the inclined chest hand.
    sleeve([[-.222,1.972,.009,.024,.029],[-.273,1.901,.027,.074,.093],
      [-.284,1.788,.071,.078,.092],[-.275,1.619,.107,.074,.081],[-.274,1.457,.129,.066,.067],
      [-.281,1.272,.138,.065,.064],[-.299,1.116,.146,.059,.063],[-.316,1.061,.152,.058,.051]]);
    hand(draw,-.32,1.014,.161,'low',c);
    sleeve([[.208,1.941,.003,.036,.043],[.252,1.891,.016,.066,.083],
      [.274,1.766,.041,.071,.092],[.271,1.574,.068,.069,.084],[.249,1.381,.083,.069,.089],
      [.241,1.33,.11,.067,.081],[.203,1.393,.169,.064,.074],[.157,1.518,.212,.067,.063],
      [.124,1.643,.239,.054,.057]]);
    hand(draw,.112,1.697,.245,'inward',c);
  }
}

function feet(draw,id,col) {
  if(id===1){
    // Surviving lobes of the low, weathered pedestal. The underside is
    // narrower and considerably darker than the robe.
    stoneBody(draw,[[0,.366,.254,0],[.084,.394,.262,.005,.006,.027],
      [.177,.391,.267,-.021,.002,.011],[.235,.341,.24,-.017],[.275,.337,.204,-.009]],16,tint(col,.807));
    for(let i=0;i<11;i++){
      const a=i*TAU/11;
      blob(draw,.339*sin(a),.169,.227*cos(a)-.015,.075,.085,.061,tint(col,.956+.036*sin(i)),7);
    }
    return;
  }
  for(const q of both){
    const x=q*(id?.158:.19),z=id?.152:.234;
    const w=id?.121:.146;
    const depth=id?.164:.126;
    stoneBody(draw,[[0,w*.91,depth*.92,z,x],[.071,w,depth,z,x],
      [.113,w*.86,depth*.91,z,x],[.153,w*.71,depth*.44,z-.05,x]],11,tint(col,.943));
    if(id===2)for(let j=0;j<5;j++){
      const x0=.062+.046*j;
      blob(draw,x0*q,.064,.32-.009*j,.026,.049-.003*j,.033,tint(col,1-.029*j),6);
    }
  }
}
function figure(m,id,y,c) {
  const scale=id===2?5.7/2.75:1,draw=carving(m,y,scale);
  if(!m.near)return distantFigure(draw,id,c);
  drapery(draw,id,c);
  sleeves(draw,id,c);
  feet(draw,id,c);
  head(draw,id,c);
}

// At distance retain each outline in one continuous mesh. The narrow
// shoulder, the downward right arm and the two kinds of headwear are
// readable together, without individual fingers or incisions.
function distantFigure(draw,id,c) {
  const foot=id===0?[0,.464,.292,.024]:id===1?[0,.391,.263,-.01]:[0,.398,.286,.019];
  const body=id===0?[
    [.39,.408,.249],[1.14,.312,.212],[1.29,.372,.235,.046],[1.502,.369,.254,.057],
    [1.876,.35,.225,.032],[1.971,.233,.154],[2.012,.155,.122],[2.137,.211,.188,.043],
    [2.312,.18,.192,.027],[2.413,.179,.189,-.01],[2.696,.164,.177,-.014],[2.75,.119,.136,-.018]
  ]:id===1?[
    [.183,.397,.265,-.015],[.26,.34,.227],[.911,.305,.242,.039],
    [1.197,.421,.263,.049],[1.408,.413,.269,.077],[1.934,.396,.223,.036],
    [2.017,.246,.142,.01],[2.094,.19,.176,.045],[2.354,.263,.231,.03],
    [2.488,.243,.244],[2.594,.193,.19,-.01],[2.718,.119,.117,-.01],[2.75,.057,.062,-.016]
  ]:[
    [.317,.348,.218,-.018],[.921,.271,.212,.021],[.95,.331,.224,.033,-.067],
    [1.319,.347,.225,.045],[1.742,.35,.248,.06],[1.912,.326,.196,.028],
    [2.044,.17,.15,.01],[2.122,.228,.185,.038],[2.383,.259,.236,.044],
    [2.481,.221,.229,.018],[2.595,.152,.183,.008],[2.686,.154,.151],[2.75,.079,.092]
  ];
  const profile=[foot,...body];
  const faceY=[[2.012,2.312],[2.094,2.488],[2.044,2.481]][id];
  const detail=(i,j,p,n)=>{
    if(i<n/4||i>=3*n/4)return;
    const [bottom,top]=faceY;
    if(id===0&&p[0][1]>=2.413)
      return p.map(([x,y])=>pixel(192+clamp(x/.357,-.5,.5)*118,250-(y-2.413)*348));
    if(p[0][1]<bottom||p[2][1]>top)return;
    return p.map(([x,y])=>pixel(64+(id%2)*128+clamp(x/(id?.513:.397),-.5,.5)*118,
      122+(id>>1)*128-118*(y-bottom)/(top-bottom)));
  };
  stoneBody(draw,profile,8,c,0,detail);
  // Follow the octagonal body closely. The bent forearms and the open
  // hand remain visible while the detailed mesh is still in transit.
  const sleeve=(points,w)=>{
    const side=(u,h,q)=>{
      const [,r,d,v=0,x=0]=trace(profile,h);
      const f=abs(u);
      return [x+u*r,h,v+d*min(1-.4142*f,(1-f)*2.4142)+q];
    };
    const rows=points.map(([u,h],j)=>{
      const a=points[max(0,j-1)],b=points[min(points.length-1,j+1)];
      const dx=.355*(b[0]-a[0]),dy=b[1]-a[1],s=w/hypot(dx,dy);
      return [side(u+2.82*dy*s,h-dx*s,-.008),side(u,h,w),side(u-2.82*dy*s,h+dx*s,-.008)];
    });
    ribbon(draw,rows,[tint(c,.889),tint(c,1.022)],.31);
  };
  if(id===2) {
    sleeve([[-.771,1.892],[-.775,1.553],[-.811,1.181],[-.834,.984]],.042);
    sleeve([[.793,1.85],[.697,1.348],[.487,1.544],[.126,1.712]],.045);
  }else{
    sleeve([[-.76,1.847],[-.802,1.401],[-.421,1.557],[-.193,1.706]],.055);
    sleeve([[.76,1.852],[.751,1.279],[.41,1.236],[.053,1.253]],.058);
    if(id===1)for(const a of [.663,.903,1.076])sleeve([[-.363,a+.116],[.18,a],[.647,a+.095]],.031);
  }
}

function corners(x,z,w,d,b) {
  const a=x-w*.5,c=x+w*.5,u=z-d*.5,v=z+d*.5;
  return [[a+b,v],[c-b,v],[c,v-b],[c,u+b],[c-b,u],[a+b,u],[a,u+b],[a,v-b]];
}
// A bevel around the worn edges of a dressed stone. The lowest course
// has no visible underside when it is embedded in the hillside.
function slab(draw,x,z,w,d,low,high,c,b,detail,foot=false) {
  const B=min(.035,(high-low)*.21,b*.431),e=.054;
  const loop=(h,t)=>(detail?corners(x,z,w-t*2,d-t*2,b-t*.56):[
    [x-w*.5,z+d*.5],[x+w*.5,z+d*.5],[x+w*.5,z-d*.5],[x-w*.5,z-d*.5]
  ]).map(([a,r],i)=>[a,h,r]);
  const rows=detail?[loop(low,B*.5),loop(low+B,0),loop(high-B,0),loop(high,B)]:[loop(low,0),loop(high,0)];
  const n=rows[0].length;
  const face=([X,Y,Z])=>[.5+(X-x)*.94/w,.5-(Z-z)*.94/d];
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    for(let t=1;t<rows.length;t++){
      const p=rows[t-1],q=rows[t],s=t===1&&detail?.779:(detail&&t===3?1.024:1);
      draw([p[i],p[j],q[j],q[i]],tint(c,s*(.987+.025*sin(i*5.42))),rock,
        [[e,e],[1-e,e],[1-e,1-e],[e,1-e]]);
    }
    for(const k of foot?[rows.length-1]:[0,rows.length-1]){
      const a=rows[k],p=[[x,a[i][1],z],a[i],a[j]];
      draw(p,tint(c,k?1:.738),rock,p.map(face));
    }
  }
}

function museumStatue(m,x,z,rot,id){
  const top=id?.15:.089;
  m.frame(x,z,rot,()=>{
    const draw=carving(m,0,1);
    if(id){
      slab(draw,0,.014,1.358,1.066,-.215,top,0xb7b3a9,.097,m.near,true);
      m.block(corners(0,.014,1.359,1.067,.102),top+2.75);
    }else{
      stoneBody(draw,[
        [-.192,.594,.448,.006,.013,.093],[.021,.576,.437,.013,.021,.103],
        [top,.542,.411,.009,.012,.047],[top+.051,.418,.25,.01,0,.037]
      ],m.near?13:7,0x948d7e);
      m.block(corners(.005,.012,1.154,.858,.213),top+2.75);
    }
    figure(m,id,top,id?0xbbbbb6:0xb9b4a8);
  });
}

// A single surviving square base moulding and three successively
// smaller roof stones. The edges turn up only near the corners.
// There is no complete metal or stone finial in the field photograph.
function roofStone(draw,level,y,w,h,col,detail) {
  const steps=detail?[
    [0,.287,0,.686],[.064,.287,0,.784],[.067,.331,0,.882],[.151,.331,0,.787],
    [.158,.372,0,.897],[.239,.372,0,.871],[.241,.407,0,.918],[.335,.407,.016,.844],
    [.339,.448,.024,.899],[.429,.448,.024,.876],[.437,.499,.041,.879],
    [.598,.5,.077,1],[.663,.486,.095,1.01],[.701,.421,.079,1.035],
    [.929,.242,.015,1],[1,.186,0,.991]
  ]:[
    [0,.282,0,.778],[.43,.5,.031,.913],[.644,.5,.091,1],[1,.2,0,1.02]
  ];
  const cross=detail?[-1,-.923,-.679,-.319,.014,.291,.68,.917,1]:[-1,0,1];
  const side=(a,u,d)=>a===0?[u,d]:a===1?[d,-u]:a===2?[-u,-d]:[-d,u];
  const edge=(a,j,i)=>{
    const [v,lift,e]=steps[j];
    const t=cross[i],p=abs(t);
    const chipped=detail&&level===0&&a===0&&i===5&&j>7&&j<14;
    const x=w*lift*t,z=w*lift-(chipped?.02:0);
    const [u,d]=side(a,x,z);
    const scar=detail&&p<1?.009*cos(a*1.63+j*.21-2.34*i)*v:0;
    return [u,y+h*v+e*w*(p**3.68)+scar-(chipped?.011:0),d];
  };
  const uv=(i,j)=>[.5+cross[i]*.474,.032+steps[j][0]*.938];
  for(let side=0;side<4;side++){
    for(let i=0;i<cross.length-1;i++)for(let j=0;j<steps.length-1;j++){
      const p=[edge(side,j,i),edge(side,j,i+1),edge(side,j+1,i+1),edge(side,j+1,i)];
      const c=steps[j+1][3]*(1+.026*sin(i*1.621+side)-.018*level);
      draw(p,tint(col,c),rock,[uv(i,j),uv(i+1,j),uv(i+1,j+1),uv(i,j+1)]);
    }
    const j=steps.length-1;
    for(const t of [0,j])for(let i=0;i<cross.length-1;i++){
      draw([[0,y+(t?h:0),0],edge(side,t,i),edge(side,t,i+1)],tint(col,t?1:.77));
    }
  }
}

// Recessed central panels, with a broad end pilaster at each corner.
function pilasters(m,w,a,b,c,centre=false) {
  const draw=carving(m,0,1);
  const recess=.027;
  slab(draw,0,0,w-recess*1.88,w-recess*1.88,a,b,c,.046,m.near);
  if(!m.near)return;
  const r=w*(centre?.112:.148),u=(w-r)*.5;
  for(const x of both)for(const z of both)
    slab(draw,u*x,u*z,r,r,a+.008,b-.008,tint(c,1+sin(x-z)*.054),.025,true);
  if(centre)for(const dir of both){
    const q=w*.494*dir;
    slab(draw,.006,q,w*.061,.052,a+.011,b-.019,tint(c,.972),.015,true);
    slab(draw,q,-.02,.052,w*.069,a+.013,b-.021,c,.014,true);
  }
}
function tower(m) {
  const draw=carving(m,0,1);
  const base=0xb8b1a1,body=0xbab7b0,stone=0xbfb9ab;
  slab(draw,0,0,1.879,1.831,-.25,.261,base,.082,m.near,true);
  slab(draw,0,0,1.923,1.888,.249,.361,stone,.051,m.near);
  if(m.near)slab(draw,0,0,1.346,1.325,.346,.448,0xa8a396,.048,true);
  pilasters(m,1.207,m.near?.427:.352,1.123,body,true);
  if(m.near)slab(draw,0,0,1.292,1.295,1.109,1.175,0xa9a598,.035,true);
  slab(draw,0,0,1.408,1.397,m.near?1.156:1.109,1.251,stone,.041,m.near);
  for(const [i,w,k,y,low,h]of [[0,.689,1.394,1.251,1.798,.444],
    [1,.527,1.123,2.242,2.534,.389],[2,.398,.86,2.923,3.132,.358]]){
    pilasters(m,w,y-.012,low+.006,tint(body,.995-.019*i));
    roofStone(draw,i,low-.006,k,h+.006,stone,m.near);
  }
  if(m.near){
    // Hairline joints and chips in the worn front and side edges.
    const seams=[
      [[.511,.35,.951],[.493,.298,.951],[.473,.265,.951],[.452,.196,.922],[.421,.107,.927],[.396,.013,.927]],
      [[-.934,.266,-.27],[-.948,.158,-.244],[-.948,.079,-.211],[-.947,.019,-.207]],
      [[.322,1.731,.154],[.326,1.677,.127],[.328,1.644,.047],[.325,1.592,.039]],
      [[.173,1.135,.687],[.227,1.169,.699],[.24,1.221,.707],[.26,1.243,.699]]
    ];
    seams.forEach((p,i)=>{
      const xy=i===0||i===3;
      ribbon(draw,p.map(([x,y,z])=>[[x+(xy?.027:0),y,z+(xy?0:.023)],[x,y,z]]),[i===0?0x726e64:0x8e887b]);
    });
  }
  m.block(corners(0,0,1.907,1.872,.096),3.49);

  // Vertical field label, on its own small stone, to the left of the
  // observer. Its height is estimated from the base of the pagoda.
  const x=-1.565,z=.637,y=pagoda(x,z),top=y+1.015;
  m.frame(x,z,.626,()=>{
    const p=carving(m,0,1);
    slab(p,0,0,.227,.176,y-.186,top,0xc6c5be,.026,m.near,true);
    p([[-.09,y+.025,.107],[.09,y+.025,.107],[.09,top-.023,.107],[-.09,top-.023,.107]],
      0xcacac5,marker,patch(4,5,46,246));
    m.rect(0,0,.227,.176,top);
  });
}

function standingStone(m) {
  // A remnant of the same stone rises out of the slope, rather
  // than a square base or reconstructed temple behind the carving.
  const c=0xc39e80,draw=carving(m,0,1);
  stoneBody(draw,[
    [-.468,.949,.809,.043,.007,.099],[-.165,.973,.783,.038,.016,.076],
    [.014,.889,.753,.031,.024,.061],[.093,.841,.748,.047,.014,.042],
    [.141,.823,.623,-.092,-.022,.025],[.274,.817,.493,-.099,-.016,.013]
  ],m.near?17:7,tint(c,.821));
  m.block(corners(.013,.031,1.804,1.508,.349),5.79);
  figure(m,2,.09,c);
}


// The grass around the stones follows the existing ground. The skirts
// taper into it. Dry stems remain after the fern and shrub leaves drop.
function grassland(m,field,x,z,w,d,seed,c) {
  const near=m.near,n=near?23:12,rows=near?5:2;
  const rand=rng(seed),rings=[];
  const rim=Array.from({length:n},()=>.88+rand()*.218);
  for(let k=0;k<=rows;k++){
    const r=k/rows,p=[];
    for(let i=0;i<n;i++){
      const a=i*TAU/n;
      const s=r*(1+(rim[i]-1)*r);
      const u=x+w*s*cos(a),depth=z+d*s*sin(a);
      // Leave the channel east of the statues clear (OSM w195863030).
      const v=field===museum?min(depth,.81+.688*(8.22-u)):depth;
      p.push([u,field(u,v)+(k===rows?-.048:near?.039:.045),v]);
    }
    rings.push(p);
  }
  const rimColor=field===ridge?[159,186,116]:[129,154,106];
  const colour=t=>{
    const ch=(v,i)=>round(v*t+(c>>i&255)*(1-t));
    return ch(rimColor[0],16)<<16|ch(rimColor[1],8)<<8|ch(rimColor[2],0);
  };
  m.turf(()=>{
    const vert=(i,k,s)=>{
      const p=rings[k][i],t=clamp((k/rows-.354)/.52);
      const uv=pixel(155+81*(p[0]-x)/w,194+49*(p[2]-z)/d);
      m.vertex(p,tint(colour(t),s),marker,uv);
    };
    for(let i=0;i<n;i++)for(let k=0;k<rows;k++){
      const j=(i+1)%n,s=.946+rand()*.095;
      vert(i,k,s);vert(j,k+1,s);vert(i,k+1,s);
      if(k){vert(i,k,s);vert(j,k,s);vert(j,k+1,s);}
    }
  });
}
function knoll(m,field,x,z,w,d,h,c,seed) {
  const y=field(x,z),rnd=rng(seed),draw=carving(m,0,1);
  const shape=[
    [y-h*.74,w*.71,d*.74,z,x,.096],
    [y-.049,w,d,z,x,.173],
    [y+.43*h,w*.921,d*.92,z+d*.083,x+w*.091,.116],
    [y+.81*h,w*.622,d*.64,z-d*.021,x+w*.113,.087],
    [y+h,w*.19,d*.27,z-d*.019,x-w*.006,.107]
  ];
  stoneBody(draw,m.near?shape:shape.filter((_,i)=>i!==2&&i!==0),m.near?8:5,c,rnd()*1.6);
  if(h>=.34){
    const v=[];
    for(let j=0;j<8;j++)v.push([x+cos(j*PI/4)*w*.97,z+sin(j*PI/4)*d*.94]);
    m.block(v,y+h);
  }
}
function soil(m,field,x,z,w,d,seed,c) {
  if(!m.near)return;
  const y=field(x,z)+.051,draw=carving(m,0,1);
  const n=13,r=rng(seed);
  const q=Array.from({length:n},(_,j)=>{
    const t=j*TAU/n,f=.82+.253*r(),u=x+w*cos(t)*f,v=z+d*sin(t)*f;
    return [u,field(u,v)+.061,v];
  });
  const uv=([u,_,v])=>pixel(155+88*(u-x)/w,64+53*(v-z)/d);
  for(let j=0;j<n;j++){
    const p=[[x,y+.013,z],q[j],q[(j+1)%n]];
    draw(p,tint(c,.941+.1*r()),marker,p.map(uv));
  }
}
function tussocks(m,field,seed,beds) {
  if(!m.near)return;
  const draw=carving(m,0,1),r=rng(seed);
  for(const [X,Z,w,d,count,h,grass]of beds)for(let i=0;i<count;i++){
    const p=TAU*r(),radius=sqrt(r()),x=X+w*cos(p)*radius,z=Z+d*sin(p)*radius;
    const blades=4+Math.floor(r()*6),height=h*(.467+r()*.698);
    const dry=r()<(grass?.15:.59),c=tint(dry?0xb19f65:grass?0x6d8b39:0x879842,.83+r()*.32);
    const group=()=>{
      for(let i=0;i<blades;i++){
        const a=TAU*(i*.618+p),u=cos(a),v=sin(a),s=r()*.094;
        const W=.017+r()*.034,l=height*(.58+.57*r()),j=l*(.25+r()*.631);
        const pt=(h,y,d)=>[x+u*(s+d)-v*h,field(x,z)+y,z+v*(s+d)+u*h];
        const p1=pt(W,-.03,0),p2=pt(-W,-.03,0);
        const q1=pt(W*.587,l*.681,j*.499),q2=pt(-W*.597,l*.681,j*.499),q3=pt(.001,l,j);
        draw([p1,p2,q2,q1],tint(c,.841));
        draw([q1,q2,q3],tint(c,1.056));
        if(dry&&l>.293&&r()>.55){
          const top=pt(-.014,l*1.264,j*1.113);
          draw([pt(.026,l*.924,j*.96),pt(-.027,l*.934,j*.96),top],0xd5be88);
        }
      }
    };
    if(dry)group();else m.foliage(group);
  }
}

// Divide each pair of fronds along a rising, outward-curving stem.
function fern(m,field,x,z,s,seed) {
  if(!m.near)return;
  const y=field(x,z),r=rng(seed),draw=carving(m,0,1);
  m.foliage(()=>{
    for(let i=0;i<6;i++){
      const a=i*2.398+seed,u=cos(a),v=sin(a),l=s*(.54+r()*.527);
      const t=(q,w=0,d=0)=>[
        x+l*(u*(.604*q+.269*q*q)-v*w),
        y+l*(1.463*q-.872*q*q-d),
        z+l*(v*(.604*q+.269*q*q)+u*w)
      ];
      const col=tint(0x537736,.831+r()*.394);
      let last=[t(0,-.03),t(0,.03)];
      for(let j=1;j<=6;j++) {
        const z=j/6,p=t(z,-.017),q=t(z,.017);
        draw([...last,q,p],tint(col,1.097));
        last=[p,q];
        for(const f of both){
          const d=.194*(1-z*.596);
          draw([t(z-.109),t(z+.098,d*f,.093),t(z+.014)],
            tint(col,.936+.118*f+.186*z));
        }
      }
    }
  });
}
function spray(m,x,y,z,w,h,t,c,seed) {
  const r=rng(seed),n=m.near?7:5,draw=carving(m,0,1),ring=[];
  for(let j=0;j<n;j++){
    const a=j*TAU/n+seed,b=.801+r()*.346;
    ring.push([x+w*cos(a)*b,y+h*(.221+r()*.277),z+t*sin(a)*b]);
  }
  for(let i=0;i<n;i++){
    const p=ring[i],q=ring[(i+1)%n];
    draw([p,q,[x+w*.135,y,z+t*.048]],tint(c,.626+r()*.261));
    draw([q,p,[x-w*.082,y+h,z-t*.06]],tint(c,.895+r()*.242));
  }
}
function brush(m,field,x,z,s,seed) {
  const y=field(x,z),r=rng(seed);
  if(s>=.81){
    const ring=Array.from({length:8},(_,i)=>[x+cos(i*PI/4)*s*.591,z+sin(i*PI/4)*s*.558]);
    m.block(ring,y+s*.995);
  }
  if(!m.near){
    m.foliage(()=>spray(m,x,y-.012,z,.653*s,.973*s,.503*s,0x687e39,seed));
    return;
  }
  const draw=carving(m,0,1);
  for(let i=0;i<8;i++){
    const a=i*2.403+seed,h=s*(.492+.514*r()),w=(1.26-h/s)*s*.773;
    const dx=w*cos(a),dz=w*sin(a);
    const A=[x,y-.052,z],B=[x+.343*dx,y+h*.369,z+.332*dz],C=[x+dx,y+h*.816,z+dz];
    const q=Math.min(s*.027,.032);
    draw([[x-q,A[1],z],B,C,[B[0]-q,B[1],B[2]-q]],0x795939);
    draw([[x,A[1],z+q],B,C,[B[0]+q,B[1],B[2]+q]],0x796044);
    const color=tint(i%2?0x698335:0x718042,.934+.198*r());
    m.foliage(()=>{
      spray(m,C[0],C[1]-s*.231,C[2],s*.24,h*.412,s*.263,color,seed+i*7);
      spray(m,B[0],B[1]-s*.07,B[2],s*.231,h*.322,s*.252,tint(color,.825),seed+i*11+1);
    });
  }
}

// Open-crowned pines rise behind the two museum groups. Keep the high
// forks open underneath, and block the trunk rather than the branches.
function pine(m,field,x,z,h,lean,seed) {
  const y=field(x,z),r=rng(seed);
  const trunk=k=>[x+h*(k*lean+.018*sin(k*9)),y+k*h,z+h*.029*sin(k*6)];
  const b=trunk(-.049),d=trunk(.37),e=trunk(.625),a=trunk(.905);
  m.block(corners(x+h*lean*.165,z+.079,.503+abs(h*lean*.23),.493,.129),y+.704*h);
  if(m.near){
    m.beam(b,d,.224,0x654e38,7);m.beam(d,e,.184,0x584030,7);m.beam(e,a,.134,0x684e3a,6);
  }else m.beam(b,a,.184,0x553d2c);
  const col=0x3f6141;
  for(let i=0,n=m.near?12:4;i<n;i++){
    const t=i/n,u=i*2.591+seed,stem=trunk(.448+.391*t);
    const L=(.317-.132*t)*h*(.763+.309*r());
    const w=h*(m.near?.148:.272)*(1-.311*t);
    const q=[stem[0]+cos(u)*L,stem[1]+h*(.108+.04*r()),stem[2]+sin(u)*L];
    if(m.near){
      const fork=mix(stem,q,.536);
      fork[1]-=.113;
      m.beam(stem,fork,h*(.0126-.005*t),0x71523a);
      m.beam(fork,q,h*(.009-.004*t),0x6c4d38);
      for(const f of both){
        const b=[q[0]+w*.652*cos(u+f*1.5),q[1]+w*.119,q[2]+w*.66*sin(u+f*1.5)];
        m.beam(fork,b,.041,0x605040);
        spray(m,b[0],b[1]-.07,b[2],w*.744,w*.602,w*.673,tint(col,.935+r()*.242),seed+i*2+f);
      }
    }else m.beam(stem,q,.069,0x644a38,3);
    spray(m,q[0],q[1]-.069,q[2],w,w*.64,w*.902,tint(col,.846+.221*r()),seed+i*9+14);
  }
  spray(m,a[0],y+h*.821,a[2],h*.197,h*.179,h*.193,0x48643e,seed+7);
}


// The visitor map curves north from the end of the museum walk.
// Show a worn strip of grass, following the same slope the avatar
// uses. The turn and width are visual estimates, not another OSM road.
function wornGrass(m,field,line,seed) {
  if(!m.near)return;
  const r=rng(seed),points=[line[0]];
  for(let i=1;i<line.length;i++) {
    const [u,v]=line[i-1],[x,z]=line[i],n=Math.ceil(hypot(x-u,z-v)/.731);
    for(let j=1;j<=n;j++)points.push(mix(line[i-1],line[i],j/n));
  }
  const bands=points.map(([x,z],i)=>{
    const [a,b]=points[max(0,i-1)],[u,v]=points[min(points.length-1,i+1)];
    const dx=u-a,dz=v-b,length=hypot(dx,dz);
    return [-1,-.497,.096,.513,1].map((t,j)=>{
      const offset=t*(.783+r()*.146);
      const X=x-offset*dz/length,Z=z+offset*dx/length;
      const edge=i===0||i===points.length-1;
      const h=edge?.015:j===0||j===4?-.012:.048+.013*r();
      const y=field(X,Z)+h;
      const base=j===0||j===4?0x81976c:j===2?0x9f9876:0x939569;
      return [[X,y,Z],tint(base,.945+r()*.123),pixel(67+j*44,139+(i%4)*34)];
    });
  });
  m.turf(()=>{
    const v=(i,j)=>m.vertex(bands[i][j][0],bands[i][j][1],marker,bands[i][j][2]);
    for(let i=0;i<bands.length-1;i++)for(let j=0;j<4;j++){
      v(i,j);v(i,j+1);v(i+1,j);
      v(i+1,j);v(i,j+1);v(i+1,j+1);
    }
  });
}


export function koryoMaitreya(m) {
  museumStatue(m,-3.84,-.28,.017,0);
  museumStatue(m,3.66,.43,-.04,1);
  soil(m,museum,-3.84,-.275,1.039,.768,6215,0x9b8965);
  soil(m,museum,3.67,.45,1.242,1.04,3514,0x978866);
  grassland(m,museum,0,-1.307,9.421,5.553,3453,0x9d9f5f);
  wornGrass(m,museum,[[-9.09,5.73],[-5.5,5.052],[-1.65,4.656],[.7,3.967],[2.06,3.148],[3.15,2.664],[4.12,2.094]],4711);
  pine(m,museum,-7.234,-5.482,5.502,.102,4496);
  pine(m,museum,-3.17,-6.131,6.624,-.053,3164);
  knoll(m,museum,-5.354,-3.897,.834,.612,.638,0x999186,21483);
  knoll(m,museum,-2.053,-4.014,.622,.574,.265,0x99978a,1289);
  for(const p of [[-1.093,-3.904,.933,991],[1.074,-3.586,.961,269],[3.869,-3.523,1.413,137],
    [5.974,-2.912,1.416,359],[7.245,-3.873,1.637,394],[-8.156,-2.932,.873,109]])
    brush(m,museum,...p);
  tussocks(m,museum,1364,[
    [-4.018,-3.206,4.64,1.74,54,.516,false],[3.926,-2.393,4.65,1.652,54,.415,false],
    [-5.983,-.648,1.199,.972,12,.241,false],[6.255,.016,1.352,1.539,16,.186,true],
    [-.197,.14,2.069,1.436,18,.136,false],[-1.745,2.326,5.867,.732,16,.089,true]
  ]);
}

export function tapdong(m) {
  tower(m);
  soil(m,pagoda,0,0,1.79,1.707,9631,0xb09b79);
  grassland(m,pagoda,1.266,-.881,6.407,5.693,6147,0xa6a261);
  wornGrass(m,pagoda,[[-13.01,15.931],[-12.234,14.128],[-10.447,9.783],[-9.306,7.137],
    [-8.456,5.726],[-6.862,5.535],[-5.13,6.051],[-1.21,6.206],[2.08,5.421],[5.19,5.94],
    [8.13,7.398],[10.91,7.73]],4810);
  pine(m,pagoda,2.281,-6.566,5.019,-.139,3278);
  pine(m,pagoda,3.342,-6.819,4.417,.037,6218);
  knoll(m,pagoda,-.308,2.154,.464,.231,.229,0xaaa392,4732);
  knoll(m,pagoda,.454,2.09,.377,.315,.166,0xa89e89,7180);
  knoll(m,pagoda,-3.255,-3.922,.697,.535,.648,0x95907a,8241);
  for(const p of [[-4.67,-4.312,.543,4139],[5.537,-3.231,.928,7313],
    [8.621,-2.629,1.225,4291]])brush(m,pagoda,...p);
  tussocks(m,pagoda,2834,[
    [-1.951,-3.548,3.071,2.112,47,.397,false],[4.083,-2.587,4.741,1.459,32,.296,false],
    [-3.398,-.021,1.129,1.438,18,.206,false],[3.849,.44,2.273,1.506,21,.201,false],
    [-1.169,2.527,2.297,.463,19,.11,false],[-7.761,8.942,1.023,1.737,14,.175,true],
    [-11.664,8.031,1.062,.861,10,.136,false],[8.014,4.328,2.62,1.482,18,.214,false]
  ]);
}

export function sinsongMaitreya(m) {
  standingStone(m);
  soil(m,ridge,-.014,.107,1.402,1.04,2743,0xc39568);
  grassland(m,ridge,.156,.911,8.199,6.268,9184,0x799339);
  knoll(m,ridge,-3.426,-.051,1.119,.638,.772,0xae8c71,326);
  knoll(m,ridge,-4.504,.253,.535,.411,.279,0x9a7b66,441);
  knoll(m,ridge,5.773,-1.413,.989,.77,.739,0xa3907a,512);
  for(const p of [[-6.23,-4.678,.779,4109],[4.194,-.14,.741,8159],[5.408,-.476,.88,5169],
    [6.397,.922,.66,4190],[4.181,1.011,.41,6352]])brush(m,ridge,...p);
  tussocks(m,ridge,6240,[
    [-3.875,-1.471,3.957,1.598,41,.322,true],[-4.117,2.547,2.261,1.618,39,.37,true],
    [3.891,-.476,3.077,1.265,34,.461,true],[2.747,1.224,1.301,1.033,25,.452,true],
    [.186,2.051,1.716,.731,41,.218,true],[-1.837,.224,.679,.62,19,.162,true],
    [2.995,3.734,2.978,.442,32,.251,true]
  ]);
  for(const p of [[-2.669,1.644,.593,3471],[-1.352,.612,.525,3718],[-.272,1.626,.696,1430],
    [1.45,1.327,.669,1656],[2.373,1.99,.573,9240],[1.705,1.94,.531,1219],
    [2.954,2.271,.71,1356],[3.676,.578,.59,9216],[4.041,.923,.729,5931]])
    fern(m,ridge,...p);
}
