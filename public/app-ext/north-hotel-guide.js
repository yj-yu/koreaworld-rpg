// Painted guide in the entrance court at the Kaesong Folk Hotel.
// See docs/NORTH_PHOTOS.md#kaesong-hotel-plan. Scaled to the board
// in scripts/north/kae-hanok.mjs, in its own local frame.
import { workshop } from './north-display-kit.js';
import { caption } from './north-map-letters.js';

const {sin,cos,abs,max,min,PI,floor}=Math,tau=PI*2;
const width=704,height=384;
const plain=[510,375,0,0],paper=[10*512/width,10,684*512/width,352];
const tan=0xb3a491,ink=0x38292a,ivory=0xf5edd7;
const tile=[0x333537,0x424244,0x353d42,0x404042];
const cream='#fff7df',brick='#ad3d2e';
function random(){
  let n=2249846066;
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)>>>8)/16777216;
}
function brushes(g,rng){
  const rect=(col,...a)=>{g.fillStyle=col;g.fillRect(...a);};
  const oval=(col,x,y,r,h,t=0)=>{
    g.fillStyle=col;g.beginPath();
    g.ellipse(x,y,r,h,t,0,tau);g.fill();
  };
  function stroke(points){
    g.beginPath();
    g.moveTo(...points[0]);
    for(let j=1;j<points.length;j++)g.lineTo(...points[j]);
  }
  function line(col,w,...p){
    stroke(p);g.lineWidth=w;g.strokeStyle=col;g.stroke();
  }
  function fill(col,...p){
    stroke(p);g.closePath();g.fillStyle=col;g.fill();
  }
  function wash(x,y,w,h,...colours){
    const a=g.createLinearGradient(x,y,x,y+h);
    colours.forEach((col,i)=>a.addColorStop(i/(colours.length-1),col));
    rect(a,x,y,w,h);
  }
  function tree(x,y,s,flower=0){
    const hues=[
      ['#23453b','#486659','#719572','#dbdda1'],
      ['#5c463c','#945553','#db8e8b','#ffccaf'],
      ['#4b574c','#8a9174','#c2bc8f','#fcf5d7'],
      ['#223039','#447378','#74a49c','#abccab']
    ][flower];
    oval('#2b323d4d',x+s*.24,y,s*.97,s*.29);
    line('#514333',s*.14,[x,y],[x-s*.18,y-.88*s]);
    oval(hues[0],x,y-s*1.11,.77*s,1.05*s);
    const count=s<6?5:s<11?8:12;
    for(let i=0;i<count;i++){
      const a=2.39996*i,b=x+s*(.65*cos(a)-.091),d=y+s*(.816*sin(a)-1.27);
      oval(hues[1],b,d,.363*s,.439*s);
      for(let j=0;j<(s<10?1:3);j++){
        const r=(.089+.132*rng())*s;
        oval(hues[2+(j===2||s<10&&i%2===1?1:0)],b+s*(rng()*.592-.418),d+s*(rng()*.413-.356),r,r*.816);
      }
    }
  }
  return {rect,line,oval,fill,wash,tree,rng};
}

function* mountains({fill,wash,line,tree,rng}){
  wash(0,0,684,137,'#a5cdda','#f8eed7','#cfded1');
  for(let i=0;i<4;i++){
    const pts=[];
    for(let x=0;x<700;x+=4){
      const w=1+sin(x*.021+i*.81);
      const y=66+i*6+5*sin(.033*x+i)+w*sin(x*.124)+rng()*3-26*Math.exp(-(((x-381)/161)**2));
      pts.push([x,y]);
    }
    fill(['#8a9da3','#678a9c','#5d7d85','#375b67'][i],...pts,[704,123],[0,121]);
    for(let j=0;j<74;j++){
      const [x,y]=pts[floor(pts.length*rng())];
      line('#f7f4e34a',.7,[x,y+2],[x-6,y+5],[x-7,y+7]);
    }
    yield;
  }
  for(let i=0;i<4;i++){
    for(let j=0;j<23;j++)tree(rng()*684,89+rng()*13,3+5*rng(),j%4===1?2:0);
    yield;
  }
}

// Picture space, looking upstream from the south. Narrow the channel
// and the two footpaths together as they approach the hills.
function bank(y,w=0){
  const v=(y-77)/275;
  return 401-47*v+5*sin(5.09*v)+w*(9.7+87.5*v);
}
function* waterway({fill,oval,line,rect,wash,rng}){
  rect('#e0be83',0,96,684,256);
  const strip=(u,v,col)=>{
    const a=[],b=[];
    for(let y=77;y<=365;y+=6){
      a.push([bank(y,u),y]);b.push([bank(y,v),y]);
    }
    fill(col,...a,...b.reverse());
  };
  strip(-2.294,2.422,'#e8c08a');
  strip(-2.173,2.273,'#f6d8ac');
  strip(-1.137,1.144,'#ac9875');
  strip(-1.034,1.034,'#4e6366');
  strip(-.989,.989,'#8db8ca');
  strip(-.756,.796,'#b6d7df');
  for(let i=0;i<7;i++){
    for(let j=0;j<131;j++){
      const y=81+275*rng(),w=2*rng()-1,x=bank(y,w);
      const r=(.03+rng()*.97)*y/33;
      const col=abs(w)>.79?'#243f5278':j%3?'#e8f5edb0':'#58889869';
      oval(col,x,y,r,.361+rng()*.7);
    }
    yield;
  }
  for(const sign of [-1,1]){
    for(let i=0;i<17;i++){
      const a=82+i*17,b=a+15;
      line('#ffe8bf',.76+i*.038,[bank(a,1.1*sign),a],[bank(b,1.1*sign),b]);
      line('#8d795e',.6+i*.03,[bank(a,2.172*sign),a],[bank(b,2.172*sign),b]);
    }
    for(let i=0;i<89;i++){
      const y=83+rng()*278,x=bank(y,sign*(1.233+rng()*.815));
      line('#9a6a3e44',.84,[x,y],[x+sign*2,y+3]);
    }
    yield;
  }
}

// The wings on either bank get shorter towards the north gate.
// Horizontal bands of white plaster and a red plinth run under the eaves.
function house({fill,line},x,y,w,h,s,red){
  const p=(a,b)=>[x+w*a*s,y+h*b];
  const face=(col,...q)=>fill(col,...q.map(([u,v])=>p(u,v)));
  const stripe=(col,r,...q)=>line(col,max(.46,r*h),...q.map(([u,v])=>p(u,v)));
  const wall=red?'#d18a65':'#f9edd3';
  const roof=red?'#54403e':'#393539';
  face('#753e434b',[-.151,-.269],[.94,0],[.978,.219],[.066,.113]);
  face('#9d473a',[0,-.762],[.94,-.718],[.94,.011],[0,0]);
  face(wall,[.022,-.587],[.922,-.556],[.922,-.133],[.022,-.124]);
  const n=w>45?6:4;
  for(let i=0;i<n;i++){
    const a=.026+i*.91/n;
    stripe('#773828',.039,[a,-.626],[a,-.007]);
    face(i%3?'#40505b':'#682d28',[a+.111/n,-.486],[a+.682/n,-.497],
      [a+.682/n,i%3?-.246:-.037],[a+.111/n,i%3?-.25:-.037]);
    if(h>10)stripe('#f1c69d',.02,[a+.386/n,-.478],[a+.386/n,-.241]);
  }
  stripe('#df6541',.037,[0,-.174],[.91,-.149]);
  face('#ad4434',[0,0],[-.161,-.486],[-.161,-1.096],[0,-.656]);
  stripe(wall,.192,[0,-.294],[-.16,-.761]);
  stripe('#391f25',.094,[-.174,-.98],[.019,-.582],[.95,-.574]);
  face('#2a272c',[-.186,-1.149],[.016,-.651],[.239,-1.317],[-.084,-1.516]);
  face(roof,[-.043,-.765],[.453,-.616],[.973,-.746],
    [.714,-1.338],[.169,-1.356]);
  const pans=w>64?18:w>33?11:6;
  for(let i=0;i<=pans;i++){
    const a=i/pans;
    stripe(i%2?'#936c5d':'#ac9080',.014,[.171+.541*a,-1.326],
      [.091+.702*a,-1.03],[-.044+1.017*a,-.754+.139*sin(PI*a)]);
  }
  stripe('#f6ecd9',.043,[-.041,-.766],[.182,-.683],[.454,-.61],[.802,-.694],[.974,-.762]);
  stripe('#917566',.061,[-.084,-1.515],[.165,-1.371],[.429,-1.339],[.721,-1.391]);
  stripe('#31292a',.05,[.153,-1.369],[.215,-1.315],[.642,-1.326],[.741,-1.417]);
  stripe('#d96742',.064,[.122,-1.425],[.166,-1.313]);
  stripe('#fff0db',.023,[.161,-1.372],[-.032,-.769]);
}
function* courtyards(b){
  const {tree,rng}=b;
  for(const s of [-1,1]){
    // The central strip is left clear for paths and house numbers.
    for(let i=0;i<8;i++){
      const y=95+i*37,w=54+i*8;
      for(let j=0;j<5;j++){
        const x=bank(y,2.79*s)+s*(j*w+rng()*13+2);
        if(x<-24||x>706)break;
        const z=y+rng()*13+sin(i*3.297+j*.32)*4;
        b.fill(j%3?'#bb8565':'#e7cda9',[x-s*5,z-15],[x+w*s,z-15],
          [x+w*s,z+16],[x-s*3,z+13]);
        house(b,x,z,w,17+i*2,s,(i+j)%4===0);
        tree(x+s*(7+rng()*15),z+6,5+6*rng(),(i+j)%4);
        if(j%2)tree(x+s*33,z+11,9+rng()*5,i%3===2?2:3);
      }
      yield;
    }
    let i=0;
    for(const y of [84,89,95,102,111,122,136,152,172,196,226,264,317,387]){
      const x=bank(y,(s<0?2.271:2.343)*s);
      const d=y-52,r=2.2+.088*d;
      if(i>5){
        const u=x+s*r*1.118;
        b.fill('#808c5d',[x,y-r*.73],[u,y-r*.617],[u,y+r*.514],[x,y+r*.264]);
        tree(u,y+r*.221,r*.52,i%4);
      }
      house(b,x,y+r*.72,15+.416*d,r*(1+.121*sin(i*2.36)),s,i%3===1);
      if(i%3!==1)tree(x+s*6,y+r*.85,.046*d,i%3?2:0);
      if(i++%4===0)yield;
    }
  }
  house(b,378,79,45,8,1,true);
  house(b,388,74,25,7,1,false);
}

function* riverDetails(b){
  const {rng,oval,fill,line,tree,rect}=b;
  for(let i=0;i<4;i++){
    const y=[104,131,172,228][i],u=bank(y,-1.16),v=bank(y,1.16);
    const h=(y-53)*.041;
    const x=(u+v)/2;
    fill('#2240596e',[u,y+h],[v,y+h],[v,y+3*h],[u+2*h,y+2.2*h]);
    for(const c of [u*.79+v*.21,u*.23+v*.77]){
      rect('#5c5650',c,y,h*.57,2*h);
      rect('#c1b6a3',c,y,h*.17,1.84*h);
      rect('#78665b',c-h*.16,y+.34*h,.88*h,.78*h);
    }
    rect('#8b7061',u,y-h,v-u,1.5*h);
    rect('#f4d799',u,y-.65*h,v-u,.847*h);
    for(const s of [-1,1]){
      const z=y+.612*h*s;
      for(let j=0;j<=8;j++){
        const q=u+(v-u)*j/8;
        line('#655743',max(.81,h*.327),[q,z+h*.33],[q,z-h*.954]);
        line('#ffeca7',max(.51,h*.154),[q-.52,z+h*.14],[q-.52,z-h*.967]);
      }
      line('#76553e',h*.256,[u,z-h*.798],[v,z-h*.798]);
      line('#fff4cd',h*.134,[u,z-h*.888],[v,z-h*.888]);
    }
    if(i===2){
      oval('#634935',x,y,h*2.61,h*1.574);
      oval('#f9dbac',x,y-h*.28,2.45*h,1.28*h);
      oval('#6d5347',x,y-h*.21,2.21*h,1.03*h);
      oval('#efc994',x,y-h*.15,2.18*h,.716*h);
    }
  }
  yield;
  // Belvedere, the planted semicircular landing and a dark saloon.
  const u=bank(198,1.04);
  rect('#765345',u-7,192,14,10);
  fill('#284146',[u-18,196],[u-6,189],[u,181],[u+8,189],[u+18,194],[u,198]);
  line('#f9e7cc',1,[u-17,196],[u,199],[u+17,194]);
  const v=bank(278,1.036);
  oval('#654539',v+3,278,23,19);
  oval('#f9d59f',v+7,276,23,17);
  line(cream,1.4,[v,260],[v-12,266],[v-16,275],[v-12,284],[v+3,293]);
  for(let i=0;i<11;i++){
    const t=1.84+i*.253,x=v+3+22*cos(t),y=276+16*sin(t);
    line('#654539',1.8,[x,y],[x,y-5]);
    oval('#ffefce',x,y-4,1.1,1.202);
  }
  const x=bank(311,1.631);
  oval('#785e536e',x+7,308,13,21,-.437);
  fill('#272427',[x-16,291],[x-6,288],[x+14,314],[x+11,319],[x-1,319],[x-17,299]);
  fill('#4d667a',[x-11,299],[x-3,296],[x+4,304],[x-7,306]);
  line('#ccb8a2',1.2,[x,318],[x+11,316]);
  for(let j=0;j<7;j++){
    for(let i=0;i<7;i++){
      const y=91+i*4.639+j*37;
      const t=i%2?-1:1;
      if([104,131,172,228,278].some(z=>abs(z-y)<y*.051))continue;
      tree(bank(y,(1.061+rng()*.14)*t),y+5,(.022+.019*rng())*y,(i+j)%3===0?2:3);
    }
    yield;
  }
  for(let j=0;j<12;j++){
    tree(141+143*rng(),351+8*rng(),9+11*rng(),(j+2)%4);
    if(j%4===0)yield;
  }
}

function titles(g,{rect,line,oval}){
  const purple='#804677',blue='#254464',red='#ae3032';
  const title='KAESONG FOLK CUSTOM HOTEL GUIDE';
  // A little tracking keeps the plum lettering open at a distance.
  for(const [ink,pen] of [['#fffdf2',4.267],[purple,2.756]]){
    let x=139;
    for(const ch of title){
      if(ch!==' ')caption(g,ch,x,16,13.77,17.96,ink,pen);
      x+=ch===' '?11.01:15.94;
    }
  }
  // Give the original red vertical title space to the left of the view.
  rect('#20232f66',19,24,91,167);
  rect('#ebdeb4',15,19,91,166);
  rect('#fff9e9',18,22,85,160);
  const column=(s,x,y,w,h,step,c,l)=>{
    for(const ch of s){
      caption(g,ch,x,y,w,h,c,l);
      y+=step;
    }
  };
  column('개성',21,47,17,16.8,22,blue,2.02);
  column('민속려관',44,32,38,29,37.5,'#f4ad7e',5.251);
  column('민속려관',43,31,38,29,37.5,red,4.38);
  column('전경도',86,94,14,13,19,'#8f7181',1.612);
  for(const [n,y] of [[2,96],[3,109],[5,123],[6,141],[8,159],[10,174],[11,194],
    [12,224],[13,264],[15,331]]){
    const x=bank(y,1.796);
    const w=4.31+.0127*y;
    const left=x-w*(n>9?1.5:1);
    line('#895139',.81,[x,y-2],[x+8,y-5],[bank(y,2.232),y-5]);
    caption(g,String(n),left,y-2,w,w*1.132,'#fff1da',2.328);
    caption(g,String(n),left,y-2,w,w*1.132,'#7d3931',1.161);
  }
  rect('#281e2d90',24,269,129,77);
  rect('#eeeedf',21,266,129,77);
  caption(g,'알아보기',47,271,21,13.5,red,1.682);
  for(let j=0;j<3;j++){
    const v=297+17.43*j;
    oval('#bd5f40',39,v,7.846,7.848);
    oval('#fff0de',39,v,6.975,6.976);
    caption(g,['2','식','책'][j],35.111,v-4,9,8,brick,1.046);
    const word=['호동번호','식당','책방'][j];
    for(let i=0;i<word.length;i++)caption(g,word[i],59+i*(j?38:20),v-5,12,10.2,blue,1.413);
  }
}

function* paint(T){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const g=canvas.getContext('2d'),rng=random(),b=brushes(g,rng);
  b.rect('#ffffff',0,0,width,height);
  g.save();
  g.translate(10,10);
  g.beginPath();g.rect(-2,-2,688,356);g.clip();
  yield* mountains(b);
  yield* waterway(b);
  yield* courtyards(b);
  yield* riverDetails(b);
  titles(g,b);
  yield;
  // Pale washes on the paper and a thin border.
  for(let j=0;j<6;j++){
    for(let i=0;i<396;i++){
      const colour=i%2?'#ffeedb48':'#68303121';
      b.rect(colour,rng()*684,rng()*352,.513+rng()*1.1,.93);
    }
    yield;
  }
  for(const y of [0,350])b.rect('#a98f78',0,y,684,2);
  for(const x of [0,682])b.rect('#a98f78',x,0,2,352);
  g.restore();
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// Four runs from ridge to eave. A convex tile covers the joint
// between adjacent shallow pans. The last piece turns up at the rim.
function* hood(k){
  const n=16,dx=.193;
  const a=[0,.139,.273,.386,.477];
  const y=[2.143,2.085,2.029,1.987,1.962];
  for(const s of [-1,1]){
    for(let i=0;i<=n;i++){
      const x=(i-8)*dx;
      for(let j=0;j<4;j++){
        const joint=(t,l)=>[x+.038*cos(t*PI/6),y[l]+.015+.041*sin(t*PI/6),.178+s*a[l]];
        const col=tile[(j+i*3)%4];
        for(let t=0;t<6;t++)k.face(joint(t,j+1),joint(t+1,j+1),
          joint(t+1,j),joint(t,j),col,null,.811);
        if(i<n){
          const pan=(t,l)=>[x+dx*(t*.43+.071),y[l]-(t===1? .003:-.023),.178+s*a[l]];
          for(let t=0;t<2;t++)k.face(pan(t,j+1),pan(t+1,j+1),
            pan(t+1,j),pan(t,j),tile[(j+i)%4]);
          const side=(t,h)=>{
            const p=pan(t,j+1);
            return [p[0],p[1]+h,p[2]];
          };
          for(let t=0;t<2;t++)k.face(side(t,-.012),side(t+1,-.012),
            side(t+1,0),side(t,0),0x171f21);
        }
      }
      // White rafter tips and the closed end of each charcoal tile.
      const z=.178+s*.482;
      const point=(j,r,h,d)=>[x+cos(j*tau/12)*r,h+sin(j*tau/12)*r,z+d*s];
      for(let j=0;j<12;j++){
        const dot=(i,r)=>point(i,r,1.976,.002);
        k.face(dot(j,.043),dot(j+1,.043),[x,1.976,z+.002*s],null,ink);
        const cap=(i,r)=>point(i,r,1.976,.004);
        k.face(cap(j,.016),cap(j+1,.016),cap(j+1,.027),cap(j,.027),
          j%2?0x72685e:0x8c8074);
        const tip=(i,r)=>point(i,r,1.888,-.013);
        k.face(tip(j,.047),tip(j+1,.047),[x,1.888,z-.013*s],null,ivory);
      }
      if(!(i%5))yield;
    }
    k.box(0,1.872,.178+s*.435,3.153,.117,.064,0x493a31);
    k.box(0,1.943,.178+s*.413,3.094,.038,.113,0x211b19);
  }
  for(let i=0;i<16;i++)k.box((i-7.5)*dx,2.15,.178,dx-.003,.092,.108,tile[i%3]);
}

function frame(k){
  // The insert sits over the broad strokes of the distant model.
  k.box(0,1.059,.488,2.482,1.286,.041,0x774635);
  k.front(0,1.06,.511,2.399,1.236,0xffffff,paper,.971);
  for(const s of [-1,1]){
    k.box(s*1.216,1.06,.519,.037,1.283,.044,tan);
    k.box(s*1.263,1.06,.507,.071,1.395,.068,0x613e2f);
    k.box(0,1.06+s*.638,.518,2.439,.043,.046,0x93765a);
    k.box(0,1.06+s*.687,.505,2.586,.057,.074,0x674935);
    for(const x of [-1.262,1.262]){
      k.box(x,1.06+s*.641,.543,.042,.046,.01,0x986633);
      k.box(x,1.06+s*.641,.551,.017,.016,.009,ivory);
    }
  }
  k.box(0,.325,.483,2.814,.031,.136,0x867360);
  for(let i=0;i<5;i++){
    k.box((i-2)*.566,.173,.449,.558,.253,.071,i%2?0x9f998d:tan);
    k.box((i-2)*.566,.296,.486,.563,.015,.064,0xccc3ac);
  }
}

export function createScenery({T,scene,sites:[site]}){
  let mesh,gone=false;
  function* build(){
    const k=workshop(T,height,plain);
    k.place(0,0,0,site.angle-88.03);
    frame(k);
    yield* hood(k);
    const map=yield* paint(T);
    const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(k.finish(),m);
    const t=site.angle*PI/180,c=cos(t),s=sin(t);
    mesh.position.set(site.x-13.43*c-6.18*s,site.y,site.z-13.43*s+6.18*c);
    mesh.name='KP Kaesong hotel guide';
    mesh.visible=false;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
  }
  // Use the existing wall and collision box. Only show the insert
  // once the detailed model that carries the map is ready.
  function watch(active){
    if(mesh)mesh.visible=!!active;
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* offline viewer */ }
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job.return();return;}
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
