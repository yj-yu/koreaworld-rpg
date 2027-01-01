import {TEX,PI,cos,sin,tint} from './model-kit.mjs';

// Kaechon market. Local +z is the approach from the street. There are
// 37 separate long, narrow outlines inside the mapped market. Keep the
// paired cross rows, the three short sheds and the staggered street edge.
// Stalls, colours, public aisles and the two larger façades are estimates.
const milk=0xf3ede4,limestone=0xe3dace,umber=0x6e5642,slate=0x585450;
const iron=0x3b4847,teal=0x396361,oxide=0x854438,mint=0x9ab4af,silver=0xb5b4ae;
const xy=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const art=(cell,x,y,w,h)=>[cell,[xy(x,y+h),xy(x+w,y+h),xy(x+w,y),xy(x,y)]];
const shop=(...p)=>art(TEX.tower,...p), goods=(...p)=>art(TEX.station,...p);
const sheet=(...p)=>art(TEX.clock,...p);
const name=shop(4,4,248,66),sash=shop(4,74,90,101),fold=shop(98,74,74,101);
const glass=shop(176,74,76,101),lime=shop(4,180,118,72),rock=shop(126,180,126,72);
const bolts=goods(4,4,248,96),jars=goods(4,105,248,88),grain=goods(4,196,248,56);
const zinc=sheet(4,4,166,105),canvas=sheet(176,4,76,105),pavers=sheet(4,114,117,138);
const boards=sheet(125,114,83,138),rush=sheet(212,114,40,90),lamp=sheet(212,208,40,44);
function panel(m,x,z,w,b,t,c,a=[]){
  const l=x-w/2,r=x+w/2;
  m.face([l,b,z],[r,b,z],[r,t,z],[l,t,z],c,...a);
}
function surface(m,x,z,w,d,h,c,a=[]){
  const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
  m.face([l,h,s],[r,h,s],[r,h,n],[l,h,n],c,...a);
}
function edge(m,x,z,w,d,b,t,c){
  panel(m,x,z+d,w,b,t,c);
  if(!m.near)return;
  for(const i of [-1,1]){
    const a=x+i*w/2;
    m.face([a,b,z],[a,b,z+d],[a,t,z+d],[a,t,z],tint(c,.77));
  }
  surface(m,x,z+d/2,w,d,t,c);
  surface(m,x,z+d/2,w,d,b,tint(c,.66));
}
// Paved aprons follow the sawtooth margin so the road and its shoulder
// keep their original surface. A small step leads to each outer door.
function apron(m,l,r,n,s,h=.08){
  const x=(l+r)/2,z=(n+s)/2,w=r-l,d=s-n;
  m.tread(x,z,w,d,h);
  const a=m.near?Math.ceil(w/5):1,b=m.near?Math.ceil(d/5.6):1;
  for(let i=0;i<a;i++)for(let j=0;j<b;j++)
    surface(m,l+(i+.5)*w/a,n+(j+.5)*d/b,w/a,d/b,h,
      m.near?((i+2*j)%5?0xf7f5ef:0xf2efe9):0xa49d8f,m.near?pavers:[]);
  for(const v of [n,s])panel(m,x,v,w,-.42,h,0x928874);
  for(const u of [l,r])m.face([u,-.42,n],[u,-.42,s],[u,h,s],[u,h,n],0x877e70);
}
function floor(m){
  for(const p of [
    [-25.84,4.24,-31.94,2.38],[-25.36,-4.06,-38.32,-31.94],
    [4.24,46.28,-15.46,1.75],[4.24,32.47,-19.38,-15.46],
    [4.24,6.96,1.75,2.38],[-27.13,-15.7,2.38,35.36],
    [-24.17,-15.7,35.36,36.28],[-21.36,-15.7,36.28,37.61],[-15.7,6.96,2.38,29.92],
    [-15.7,-8.47,29.92,34.82],[-8.47,-4.51,29.92,33.04],
    [-4.51,-.53,29.92,31.46],[-.53,3.16,29.92,30.61],
    [6.96,27.64,1.75,25.64],[6.96,11.41,25.64,29.67],
    [11.41,15.02,25.64,28.5],[15.02,18.21,25.64,27.97],
    [27.64,38.38,1.75,19.48],[27.64,35.15,19.48,23.46],
    [-23.93,-19.67,33.76,35.13,.24],[-18.23,-17.38,17.54,21.02,.24]
  ])apron(m,...p);
}
// Two slopes per strip with a folded cap, exposed end trusses and an
// occasional striped valance. Zinc sheet ribs run from ridge to gutter.
function gable(m,l,r,n,s,eave,top,col,trim,stalls,idx){
  const x=(l+r)/2,w=r-l,z=(n+s)/2,d=s-n;
  const count=m.near?Math.ceil(d/4.72):1;
  for(let j=0;j<count;j++){
    const a=n+j*d/count,b=n+(j+1)*d/count;
    const c=tint(col,j%3===2?.96:1);
    for(const u of [l,r])m.face([u,eave,a],[u,eave,b],[x,top,b],[x,top,a],c,...zinc);
  }
  if(m.near){
    m.box(x,z,.156,d+.04,top-.04,top+.064,trim);
    for(const t of [n-.034,s+.034])for(const p of [l,r])
      m.face([p,eave-.104,t],[x,top-.113,t],[x,top+.018,t],[p,eave+.018,t],trim);
  }
  if(!stalls)return;
  m.rect(x,z,w,d,top+.08,2.53);
  for(const t of [n,s]){
    m.tri([l,eave,t],[r,eave,t],[x,top,t],tint(col,.8));
    panel(m,x,t,w,eave-.19,eave,trim);
    if(!m.near)continue;
    const dir=t===s?1:-1;
    const u=t-.24*dir;
    m.beam([l,eave-.14,u],[r,eave-.14,u],.102,iron);
    m.beam([x,eave-.175,u],[x,top-.05,u],.075,iron);
    for(const side of [-1,1]){
      m.beam([x+side*(w*.5-.19),eave-.49,u-dir*.67],[x+side*(w*.5-.61),eave-.146,u],.074,trim);
      m.beam([x,eave-.125,u],[x+side*w*.248,(top+eave)*.5-.036,u],.073,iron);
    }
    if((idx+(dir>0?1:0))%3){
      const c=idx%4?0xfffdf4:0xffc2a1;
      m.face([l+.1,eave-.37,t],[r-.1,eave-.37,t],[r-.1,eave-.17,t-dir*.26],[l+.1,eave-.17,t-dir*.26],c,...canvas);
      panel(m,x,t,w-.2,eave-.485,eave-.361,c,sheet(176,79,76,25));
    }
  }
  if(!m.near)return;
  for(let p=n+3.05;p<s-1.44;p+=6.43){
    m.beam([l,eave-.125,p],[r,eave-.125,p],.073,iron);
    m.beam([x,eave-.15,p],[x,top,p],.047,iron);
    m.box(x,p,.91,.165,eave-.252,eave-.119,0x92958c);
    surface(m,x,p,.849,.129,eave-.28,milk,lamp);
    panel(m,x,p+.096,.815,eave-.254,eave-.2,milk,lamp);
  }
}
const goodsTint=[0xe7bd71,0xb36843,0x95a761,0xde8c3c,0xb04331,0x9e7744];
// A basket with a flared lip and a shallow, uneven heap. Its sloping
// wall uses the woven patch. The broad empty gaps are the walk lanes.
function basket(m,x,z,r,y,c){
  const p=(i,u,h)=>[x+u*r*cos(i*PI/4),h,z+u*r*sin(i*PI/4)];
  for(let i=0;i<8;i++){
    m.face(p(i,.76,y),p(i+1,.76,y),p(i+1,1,y+r),p(i,1,y+r),milk,...rush);
    m.tri(p(i,1,y+r),p(i+1,1,y+r),[x+r*.135,y+r*1.38,z-.018],tint(c,1-(i%3)*.046));
  }
}
function crock(m,x,z,r,c){
  const waist=.954+r*1.33,neck=waist+r*.532;
  m.ring(x,z,r*.679,r*.679,.954,r,r,waist,c,8,null);
  m.ring(x,z,r,r,waist,r*.61,r*.61,neck,tint(c,1.147),8,null);
  m.ring(x,z,r*.65,r*.65,neck-.015,r*.681,r*.681,neck+.044,tint(c,.84),8,tint(c,.544));
}
function parcels(m,x,z,seed){
  const colors=[0xdfbf79,0x628685,0xa45647,0x5d657d,0xcc926a];
  for(let i=0;i<3;i++){
    const d=.51-i*.056,y=.96+.109*i;
    const u=x+(i%2)*.026,c=colors[(seed+i)%5];
    for(const h of [-1,1]){
      panel(m,u,z+h*.315,d,y,y+.108,c);
      m.frame(u+h*d*.5,z,PI/2,()=>panel(m,0,0,.63,y,y+.108,c));
    }
    surface(m,u,z,d,.63,y+.108,tint(c,1.04));
  }
  m.box(x+.029,z,.087,.67,.942,1.31,0xddcdae);
}
// One shared row beneath each valley. Every longitudinal bearer sits on
// the posts and supports the cross braces, even over the narrow stalls.
// Keep headroom and low counters separate so all cross aisles stay open.
function counter(m,x,a,b,seed,style,end=false){
  const d=b-a,z=(a+b)/2,w=end?.71:.916;
  const wood=seed%2?0xb09165:0x997a54;
  const post=seed%3?teal:0x745048;
  const n=Math.max(1,Math.round(d/3.59));
  m.rect(x,z,w+.1,d+.09,3.07);
  if(!m.near){
    for(const u of [a,b]){
      panel(m,x,u,w,.06,.96,wood);
      panel(m,x,u,.122,.96,3.05,post);
    }
    for(const s of [-1,1]){
      const t=x+s*.296;
      m.face([t,.06,a],[t,.06,b],[t,1.54,b],[t,1.54,a],wood);
    }
    return;
  }
  surface(m,x,z,w,d,.955,0xd6b587);
  for(const h of [-1,1]){
    const u=z+h*d/2;
    panel(m,x,u,w,.076,.874,0xe8d6ba,boards);
    panel(m,x,u,w,.872,.953,wood);
    m.frame(x,z,h*PI/2,()=>panel(m,0,w*.5,d,.872,.953,wood));
  }
  // The bottom and top of each upright are inside the table and the
  // bearer. An uncapped beam avoids drawing hundreds of hidden faces.
  for(let j=0;j<=n;j++){
    const p=a+.083+(d-.166)*j/n;
    m.beam([x,.944,p],[x,2.99,p],.142,post);
    if(j===0||j===n){
      const z=p+(j===0?1:-1)*.504;
      m.beam([x,2.549,p],[x,2.906,z],.087,post);
    }
  }
  for(let j=0;j<n;j++){
    const u=a+d*(j+.5)/n,span=d/n-.244;
    const q=(seed+j*7)%11,kind=(q+style*3)%8;
    for(const side of [-1,1])m.frame(x,u,side*PI/2,()=>{
      const z=w*.5;
      panel(m,0,z,span+.244,.071,.884,kind%3?0xe4cfb4:0xd9c2a7,boards);
      panel(m,-span*.5-.065,z+.036,.112,.084,.88,tint(wood,.84));
      if(kind<5){
        const t=kind<2?2.109:kind===2?1.476:1.977;
        const screen=kind<2?bolts:kind===2?grain:jars;
        panel(m,0,.053,span,.963,t,q%3?0xfbf7e9:0xe3daca,screen);
        if(kind>=3)for(const h of [1.317,1.663])panel(m,0,.086,span,h-.045,h,0x988366);
        if(kind!==2)panel(m,0,.077,span,t,t+.064,umber);
      }
    });
    if(kind===5||kind===6){
      // Loose goods, some with a row of smaller baskets in front.
      const count=Math.min(5,Math.max(3,Math.floor(span/.581)));
      const r=Math.min(end?.251:.307,span/count*.464);
      for(let i=0;i<count;i++){
        const offset=(i+.5-count*.5)*span/count;
        const c=goodsTint[(seed+i+2*j)%6];
        basket(m,x+(i%2?.046:-.054),u+offset,r*(i%3===0?.86:1),.952,c);
      }
    }else if(kind===7){
      parcels(m,x,u-span*.25,seed+j);
      parcels(m,x,u+span*.21,seed+j+2);
    }else if(kind===4&&[7,17,23,26,33,55].includes(seed)){
      const r=end?.104:.142;
      for(const h of [-1,1])for(const j of [-1,1])
        crock(m,x+h*(w*.5-r-.041),u+j*.461+h*.079,r+(j===1?.013:0),
          j===1?0x894728:0x453837);
    }else if(kind===2||kind===3){
      const r=end?.126:.169;
      for(const v of [-1,1])
        basket(m,x+v*(w*.5-r-.018),u+v*.42,r,.954,goodsTint[(seed+j+v+7)%6]);
    }
  }
}
function rows(m,xs,n,ends,id,split=null){
  const len=xs.length-1,eave=3.057;
  const tints=[0xe8e3d9,0xf9f7f2,0xe9eeee,0xf3e6dc,0xf4f1e6,0xdde7e9];
  for(let j=0;j<len;j++){
    const s=ends[j],l=xs[j],r=xs[j+1];
    gable(m,l,r,n,s,eave,eave+(r-l)*.165,tints[(id+j)%6],(id+j)%4?0x5b7170:0x866351,true,id+j);
  }
  for(let j=0;j<=len;j++){
    const end=j===0||j===len;
    const x=xs[j]+(j===0?.382:j===len?-.382:0);
    const a=n+(id===31?1.34:1.04),b=Math.max(ends[j-1]??0,ends[j]??0)-1.044;
    if(m.near)m.beam([x,2.972,n+.094],[x,2.972,b+.971],.169,teal);
    if(split){
      counter(m,x,a,split[0],id+j,id,end);
      counter(m,x,split[1],b,id+j+1,id,end);
    }else counter(m,x,a,b,id+j,id,end);
  }
}
function market(m){
  const south=[-15.38,-12.15,-8.21,-4.39,-.5,3.09,6.35];
  rows(m,[-25.39,-22.72,-19.42,-15.62,-11.94,-8.42,-4.42,-.18,3.06],-27.4,Array(8).fill(1.82),3,[-13.14,-10.64]);
  rows(m,south,3.18,Array(6).fill(19.69),14);
  rows(m,south,20.59,[34.59,34.14,32.54,30.94,30.32,29.57],23);
  rows(m,[7.54,11.46,15.15,18.25,22.77,26.76],2.17,[29.45,27.9,27.35,25.45,25.45],31,[12.38,14.85]);
  m.frame(0,0,-PI/2,()=>{
    const side=[-1.31,2.73,6.83,10.9,14.92];
    rows(m,[...side,17.91],4.47,[25.53,25.53,25.53,25.53,31.56],42);
    rows(m,side,25.83,Array(4).fill(44.42),49);
  });
  for(const [i,x]of [-14.46,-10.66,-6.84].entries()){
    gable(m,x-1.465,x+1.465,-35.88,-28.83,3.057,3.55,0xe8e6da,0x577275,true,54+i);
    if(m.near)m.beam([x,2.972,-35.75],[x,2.972,-28.94],.169,teal);
    counter(m,x,-34.88,-29.83,55+i,4);
    for(const s of [-1,1]){
      const u=x+s*1.245;
      m.box(u,-32.35,.098,5.63,2.811,3.06,teal);
      for(const z of [-35.07,-29.63]){
        m.rect(u,z,.19,.19,3.16);
        if(m.near)m.box(u,z,.122,.128,.081,3.142,teal);
        else panel(m,u,z,.142,.08,3.142,teal);
      }
    }
  }
}
function opening(m,x,w,b,t,patch,c=milk){
  if(m.near){
    panel(m,x,.038,w+.205,b-.085,t+.11,0x867a6a);
    panel(m,x,.065,w+.118,b-.039,t+.075,c);
    if(b>.37)edge(m,x,.042,w+.248,.148,b-.11,b-.032,c);
    edge(m,x,.025,w+.198,.144,t+.039,t+.122,c);
  }
  panel(m,x,.098,w,b,t,0xffffff,patch);
}
function tube(m,x,z,w,b){
  if(!m.near)return;
  m.box(x,z,w,.168,b,b+.097,iron);
  surface(m,x,z,w-.09,.113,b-.03,milk,lamp);
  panel(m,x,z+.096,w-.1,b-.016,b+.044,milk,lamp);
}
function awning(m,x,z,w,d,b){
  const l=x-w*.5,r=x+w*.5;
  m.face([l,b,z+d],[r,b,z+d],[r,b+.46,z],[l,b+.46,z],milk,...canvas);
  panel(m,x,z+d,w,b-.125,b,milk,sheet(176,78,76,25));
  m.rect(x,z+d*.5,w,d,b+.48,b-.22);
  if(!m.near)return;
  for(const side of [l,r])
    m.tri([side,b-.093,z+d],[side,b+.46,z],[side,b-.092,z],teal);
  for(const a of [l+.095,r-.095]){
    m.beam([a,b+.415,z],[a,b-.055,z+d],.067,teal);
    m.beam([a,b-.36,z],[a,b-.047,z+d-.056],.068,teal);
  }
  tube(m,x,z+.174,.97,b-.083);
}
// Broad round corner and two bands of pale paint. The Kaechon street
// photo is a precedent for the return glazing, not an identification.
function corner(m){
  const l=-26.37,r=-18.07,n=5.19,s=33.82,rad=2.32;
  const cx=r-rad,cz=s-rad;
  const contour=dr=>{
    const q=[[l-dr,n-dr],[r+dr,n-dr]];
    for(let j=0;j<=8;j++){
      const a=j*PI/16;
      q.push([cx+(rad+dr)*cos(a),cz+(rad+dr)*sin(a)]);
    }
    q.push([l-dr,s+dr]);
    return q;
  };
  m.block(contour(.112),4.86);
  m.block(contour(.372),4.88,3.682);
  const ribbon=(p,q,b,t,col,patch=[],cap)=>{
    const a=contour(p),c=contour(q);
    const pos=([x,z],y)=>[x,y,z];
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      const u=pos(a[i],b),v=pos(a[j],b),w=pos(c[j],t),k=pos(c[i],t);
      m.face(u,v,w,k,col,...patch);
      if(cap)m.tri([-22.45,t,18.92],w,k,cap);
    }
  };
  const ivory=0xf8f7ef;
  ribbon(0,0,-.15,3.72,0xf2f4f0,lime);
  ribbon(0,.32,3.72,3.745,0x7c8985);
  ribbon(.32,.32,3.745,4.71,ivory,[],0x8e8b84);
  ribbon(.347,.347,4.514,4.776,mint);
  if(m.near){
    ribbon(.036,.036,.084,.516,0xcdcee0,rock);
    ribbon(.065,.065,.51,.583,0xacaea6);
    ribbon(.348,.348,3.755,3.873,0x759695);
    ribbon(.377,.377,4.788,4.866,silver);
    ribbon(.38,.31,4.862,4.862,iron);
    ribbon(.313,.313,4.751,4.86,iron);
    const q=contour(.047);
    for(let j=2;j<=9;j++){
      const [a,b]=q[j],[u,v]=q[j+1];
      m.face([a,.91,b],[u,.91,v],[u,2.655,v],[a,2.655,b],0x315565);
      m.face([a,2.66,b],[u,2.66,v],[u,3.17,v],[a,3.17,b],0x577a84);
      m.beam([a,.865,b],[a,3.224,b],.066,ivory);
      for(const y of [.894,2.616,3.205])m.beam([a,y,b],[u,y,v],.066,ivory);
    }
    m.beam([cx,.862,s+.044],[cx,3.228,s+.044],.069,ivory);
  }
  m.frame(-21.91,s,0,()=>{
    opening(m,-3.251,1.703,.879,3.18,sash);
    opening(m,.034,2.977,.246,3.209,glass);
    awning(m,.02,.017,3.71,1.261,3.211);
    for(const u of [-.202,.267])if(m.near)m.box(u,.159,.047,.094,1.143,1.82,0xd5cab9);
  });
  const entry=19.31;
  m.frame(r,entry,-PI/2,()=>{
    for(const [i,x]of [-10.45,-7.13,-3.8,3.87,7.57,11.3].entries()){
      opening(m,x,2.396,.897,3.166,sash);
      if(m.near&&i%2===0){
        edge(m,x,0,2.83,.39,3.35,3.456,mint);
        for(const u of [x-.82,x+.82])m.beam([u,3.32,.33],[u,3.131,.038],.055,teal);
      }
    }
    opening(m,0,2.786,.244,3.188,glass);
    awning(m,.02,.014,3.328,.775,3.166);
  });
  m.frame(l,19.421,PI/2,()=>{
    for(const x of [-11.2,-6.65,-2.37,2.66,7.01,11.46])opening(m,x,1.98,1.431,3.142,sash);
  });
  m.frame(-22.17,n,PI,()=>{
    opening(m,-2.35,2.397,.094,3.16,fold);
    opening(m,1.943,1.972,1.376,3.159,sash);
    if(m.near){
      edge(m,-2.35,.017,2.966,.402,3.326,3.465,mint);
      tube(m,-2.35,.163,.92,3.217);
    }
  });
  if(m.near)for(const z of [8.24,23.82,29.42]){
    m.box(-23.725,z,.68,.866,4.695,5.05,0xc5c4b9);
    m.box(-23.725,z,.766,.933,5.069,5.164,0x7a7970);
  }
}
// L-shaped end hall. The public-road mesh clips the original outline
// on the approach. Step the annex and the gable back from that edge.
function hall(m){
  const l=28.154,r=34.762,n=4.734,s=22.583,x=(l+r)/2,z=(n+s)/2;
  const top=6.482,eave=5.123;
  m.box(x,z,r-l,s-n,-.226,eave,limestone);
  m.rect(x,z,r-l+.292,s-n+.316,top+.073);
  m.box(36.065,14.876,2.736,8.982,-.21,4.04,0xded6c7);
  m.rect(36.065,14.876,3.022,9.263,4.38);
  m.box(36.069,14.876,2.892,9.186,3.94,4.186,teal);
  surface(m,36.075,14.884,2.739,9.037,4.209,0xd0cfcb,zinc);
  gable(m,l-.195,r+.195,n-.221,s+.221,eave,top,0xc1d2d2,teal,false);
  for(const [t,a]of [[s,0],[n,PI]])m.frame(x,t,a,()=>{
    const b=(r-l)*.5;
    panel(m,0,.023,r-l,.07,eave,0xf5f2ec,lime);
    panel(m,0,.047,r-l,.07,.672,0xfaf1e6,rock);
    m.tri([-b,eave,.024],[b,eave,.024],[0,top,.024],0xd6d1c8);
    opening(m,0,3.159,.117,3.695,fold);
    for(const u of [-2.46,2.46])opening(m,u,1.183,1.049,3.676,sash);
    panel(m,0,.144,4.144,4.055,5.148,0xfffdfa,name);
    if(!m.near)return;
    edge(m,0,.072,4.283,.059,4.001,5.21,0xd4cdc0);
    edge(m,0,.02,3.568,.361,3.767,3.863,teal);
    tube(m,0,.227,1.129,3.662);
    for(const u of [-.752,.752])m.box(u,.163,.066,.083,1.305,1.842,0xcfad80);
    for(const u of [-1.394,0,1.394]){
      m.beam([u,5.385,.079],[u,5.375,.49],.046,iron);
      tube(m,u,.46,.257,5.304);
    }
    for(let i=0;i<5;i++)panel(m,0,.064,1.113-i*.134,5.44+.12*i,5.5+.12*i,iron);
    for(const u of [-3.136,3.136]){
      m.box(u,.098,.083,.091,.098,4.923,0x797770);
      for(const b of [.458,2.434,4.11])m.box(u,.122,.118,.127,b,b+.045,iron);
    }
  });
  for(const [u,a]of [[l,PI/2],[r,-PI/2]])m.frame(u,z,a,()=>{
    const north=u===l;
    for(let i=0;i<6;i++){
      if(!north&&i>0&&i<5)continue;
      const t=(i-2.5)*(s-n)/6;
      if(m.near){
        panel(m,t,.022,(s-n)/6,.083,4.983,0xf2efe8,lime);
        panel(m,t,.044,(s-n)/6,.082,.671,milk,rock);
      }
      opening(m,t,1.839,1.106,3.614,sash);
      if(m.near)m.box(t-1.35,.078,.158,.129,.658,4.92,milk);
    }
    edge(m,0,.019,s-n+.22,.188,4.871,5.101,teal);
  });
  m.frame(37.433,14.876,-PI/2,()=>{
    for(const t of [-2.957,0,2.957])opening(m,t,1.914,1.197,3.351,sash);
  });
  m.frame(36.058,10.385,PI,()=>opening(m,0,1.782,.119,3.061,fold));
  m.frame(36.058,19.367,0,()=>opening(m,0,1.799,1.15,3.17,sash));
}
function cycle(m,x,z,angle,c){
  m.frame(x,z,angle,()=>{
    m.rect(.014,0,2.104,.778,1.46);
    if(!m.near)return;
    const frame=(a,b,w=.049,color=c)=>m.beam(a,b,w,color);
    const wheel=(x)=>{
      const n=18,y=.429;
      const v=(i,r,d)=>[x+r*cos(i*2*PI/n),y+r*sin(i*2*PI/n),d];
      for(let i=0;i<n;i++){
        const e=(p,d)=>v(p,.347,d);
        m.face(e(i,-.038),e(i+1,-.038),e(i+1,.041),e(i,.041),0x282a29);
        for(const s of [-1,1]){
          const t=s*.04;
          m.face(e(i,t),e(i+1,t),v(i+1,.309,t),v(i,.309,t),0x393937);
        }
        if(i%2===0)frame([x,y,0],v(i,.319,.007),.026,0xc2bbb0);
        if(i>0&&i<8)frame(v(i,.38,.003),v(i+1,.38,.003),.049,0x999791);
      }
    };
    wheel(-.601);
    wheel(.601);
    const a=[-.201,.961,.015],b=[-.076,.434,.014],t=[.434,1.014,0];
    frame(a,b);
    frame(b,t,.062);
    frame(a,t,.042);
    frame(t,[.607,.467,.01],.063);
    frame(t,[.412,1.204,0],.04,0xaaa79b);
    frame([.412,1.179,-.32],[.412,1.179,.32],.048,iron);
    for(const s of [-1,1]){
      const p=[-.604,.46,s*.073];
      frame(a,p);
      frame(p,b);
      frame(p,[-.791,.897,s*.106],.037,iron);
      frame([.413,1.18,s*.299],[.23,1.15,s*.298],.047,iron);
    }
    m.box(-.236,0,.318,.241,.951,1.046,0x382a24);
    m.box(-.665,0,.52,.245,.878,.918,iron);
    m.box(-.323,.087,.647,.067,.382,.49,tint(c,1.27));
    frame([-.063,.457,.111],[-.169,.291,.116],.034,slate);
    m.box(-.174,.151,.119,.123,.259,.31,iron);
    for(const h of [.896,1.118])m.box(.692,0,.358,.436,h,h+.036,iron);
    for(const s of [-1,1])for(let i=0;i<5;i++)
      frame([.525+i*.081,.89,s*.187],[.52+i*.084,1.136,s*.208],.029,iron);
    frame([-.452,.45,-.051],[-.509,.08,-.301],.052,iron);
  });
}
// Small planted beds at the outer corners only. Winter foliage and
// snow follow the ordinary site material in both detail levels.
function bed(m,x,z,w,d){
  m.rect(x,z,w+.106,d+.1,1.66);
  m.box(x,z,w,d,.072,.533,0xa99379);
  m.box(x,z,w+.062,d+.044,.54,.628,0xd2c6b5);
  m.turf(()=>surface(m,x,z,w-.16,d-.15,.659,0x809254));
  const n=Math.round(w/.94);
  for(let j=0;j<n;j++){
    const u=x+w*((j+.5)/n-.5),h=1.262+.204*(j%2);
    if(m.near)m.beam([u,.616,z],[u,h-.126,z],.068,umber);
    m.foliage(()=>{
      const c=j%2?0x668147:0x7e9453;
      const a=.282+j%3*.036,b=a*.961,waist=.712+(h-.75)*.56;
      m.ring(u,z,.194,.167,.674,a,b,waist,c,m.near?7:4,null);
      m.ring(u,z,a,b,waist,.116,.112,h,tint(c,1.125),m.near?7:4);
      if(m.near)for(let i=0;i<3;i++){
        const a=i*PI*2/3+j;
        m.ring(u+.152*cos(a),z+.152*sin(a),.056,.059,h-.086,.091,.076,h+.034,
          [0xdbc284,0xeaab8a,0xcf7268][i],5);
      }
    });
  }
}
function marketEdge(m){
  cycle(m,-25.32,34.68,.041,0x3e665e);
  cycle(m,-23.87,-37.374,-.13,0x6f4331);
  cycle(m,34.992,2.599,.038,0x4a6566);
  bed(m,-19.73,-37.53,4.171,1.138);
  bed(m,37.19,3.207,1.634,.931);
  bed(m,-25.73,3.409,1.784,.973);
  bed(m,-4.838,-37.37,1.212,1.239);
}

export function kaechon(m){
  floor(m);
  corner(m);
  hall(m);
  market(m);
  marketEdge(m);
}
