// Historic Monuments and Sites in Kaesong. The OSM buildings and paths locate
// the courts. Dimensions and bay counts refer to UNESCO nomination 1278rev,
// figs. 16-19, 23-24 and 26-29. Roof returns, carving details and levels are estimates.
// https://whc.unesco.org/uploads/nominations/1278rev.pdf
import { PI, DEG, sin, cos, TEX, tint } from './model-kit.mjs';

const sides=[-1,1], ivory=0xe9e0cc, wood=0x694032, red=0x8b392e, dark=0x482820;
const tile=0x535959, jade=0x345951, stone=0xb4aa97, base=0x908675, white=0xffffff;
const cells={
  gate:[4,4,71,126], lotus:[76,4,115,126], lattice:[120,4,159,126], floor:[164,4,202,126],
  bridge:[207,4,252,126], beam:[4,131,125,161], tablet:[132,131,252,161],
  wall:[4,166,126,206], end:[132,166,251,199], rafters:[4,211,125,252], academy:[131,205,252,228], ginkgo:[131,230,252,252]
};

// Match Model.vertex's inset, with positive V pointing up.
function paint(m,a,b,c,d,name,colour=white) {
  const [l,t,r,h]=cells[name], uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
  m.face(a,b,c,d,colour,TEX.station,[uv(l,h),uv(r,h),uv(r,t),uv(l,t)]);
}
function panel(m,x,z,y,w,h,name,colour) {
  const a=x-w/2,b=x+w/2;
  paint(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],name,colour);
}
function paving(m,x,z,w,d,y,c=stone,unit=.6,tex=TEX.paving) {
  if(!m.near)tex=0;
  const a=x-w/2,b=x+w/2,l=z+d/2,r=z-d/2;
  m.wall([a,y,l],[b,y,l],[a,y,r],[b,y,r],c,tex,w/unit,d/unit);
}
function court(m,x,z,w,d,bottom,y,c) {
  m.box(x,z,w,d,bottom,y,base,m.near?TEX.stone:0,1.05,.48,c);
  m.tread(x,z,w,d,y);
}
function run(m,x,z,u,v,f) {
  const len=Math.hypot(x-u,z-v);
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>f(len));
}
// The upper end meets the landing at (x,z). Identical runs drive the
// visible stone nosings and the collision plates, including rotated flights.
function stairs(m,x,z,w,d,lo,hi,n,rail=true) {
  const a=x-w/2,b=x+w/2;
  if(!m.near){
    m.face([a,lo,z+d],[b,lo,z+d],[b,hi,z],[a,hi,z],stone);
    return;
  }
  for(let i=0;i<n;i++) {
    const y=hi-i*(hi-lo)/n,l=hi-(i+1)*(hi-lo)/n,p=z+d*i/n,q=z+d*(i+1)/n;
    m.face([a,y,q],[b,y,q],[b,y,p],[a,y,p],i%2?0xc2b9a7:0xbcb4a3);
    m.face([a,l,q],[b,l,q],[b,y,q],[a,y,q],i%2?0x9b917e:base);
    m.tread(x,(p+q)/2,w,q-p,y);
  }
  for(const u of [a,b]){
    m.tri([u,lo,z],[u,lo,z+d],[u,hi,z],base);
    if(rail)m.beam([u,lo+.17,z+d],[u,hi+.19,z],.2,0xcac1b1);
  }
}
function wall(m,x,z,u,v,y,h=1.78,outer=false) {
  run(m,x,z,u,v,w=>{
    m.box(0,0,w,.4,y-.92,y+h,m.near?base:0xc1baab,m.near?TEX.stone:0,.75,.38);
    m.rect(0,0,w,.4,y+h+.25);
    for(const s of sides){
      if(m.near&&(!outer||s<0)){
        const n=Math.ceil(w/3.6);
        for(let i=0;i<n;i++)panel(m,w*((i+.5)/n-.5),s*.24,y+.48,w/n,h-.48,'wall');
      }
      m.face([-w/2,y+h,s*.38],[w/2,y+h,s*.38],[w/2,y+h+.24,0],[-w/2,y+h+.24,0],tile);
    }
    if(m.near)m.beam([-w/2,y+h+.24,0],[w/2,y+h+.24,0],.12,0x414441);
  });
}

// A gabled roof has a full bargeboard. In the hipped variant the lower
// courses wrap around the side and stop below an exposed red gable.
function roof(m,w,d,y,rise,hip=false,style) {
  if(!m.near){
    const a=w/2,b=d/2,r=hip?a*.75:a;
    for(const s of sides){
      m.face([-a,y,b*s],[a,y,b*s],[r,y+rise,0],[-r,y+rise,0],tile);
      m.tri([a*s,y,b],[a*s,y,-b],[r*s,y+rise,0],hip?tile:wood);
    }
    return;
  }
  const a=w/2,b=d/2,c=hip?Math.min(b*.48,a*.37):0;
  // The long flanks and the utility buildings have less ornate gables.
  // Use three roof courses and folded bargeboards along each return.
  const modest=style==='annex',ornate=style&&!modest;
  const n=Math.max(4,Math.ceil(a/(modest?2.8:2.4))*2);
  const rows=modest?[0,.24,.64,1]:[0,.24,.48,.76,1];
  const open=style==='lecture'||style==='academy';
  const lift=Math.min(.77,rise*(hip?(style ? .235:.19):.085));
  const high=t=>y+rise*(.42*t+.58*t*t);
  const span=t=>a-c*Math.min(1,t/.48);
  const e=(u,t)=>lift*Math.pow(Math.abs(u),5)*(1-t*.65);
  const front=(s,u,t)=>[span(t)*u,high(t)+e(u,t),s*b*(1-t)];
  const side=(s,u,t)=>[s*span(t),high(t)+e(1,t)*(Math.pow(Math.abs(u),4)*(1-t/.48)+t/.48),u*b*(1-t)];
  const below=([x,h,z],v)=>[x,h-v,z];
  function lip(a,b,u,v){
    const p=below(a,.27),q=below(b,.27);
    if(ornate) {
      const mid=p.map((k,i)=>(q[i]+k)*.5),top=a.map((k,i)=>(b[i]+k)*.5);
      paint(m,p,mid,top,a,'end');
      paint(m,mid,q,b,top,'end');
    }else paint(m,p,q,b,a,'end');
    const inside=([x,h,z])=>[x,Math.min(y-.21,h-.36),z];
    const right=inside(v),left=inside(u);
    paint(m,p,q,right,left,'rafters');
    if(ornate){
      const eave=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t-(i===1?.042:0));
      m.face(eave(p,left,.08),eave(q,right,.08),eave(q,right,.21),eave(p,left,.21),wood);
    }
  }
  for(const s of sides){
    for(let j=0;j<rows.length-1;j++){
      const t=rows[j],r=rows[j+1];
      for(let i=0;i<n;i++){
        const l=2*i/n-1,k=2*(i+1)/n-1;
        const p=front(s,l,t),q=front(s,k,t),u=front(s,l,r),v=front(s,k,r);
        m.face(p,q,v,u,tint(tile,.98+t*.23),TEX.tile);
        if(!j)lip(p,q,u,v);
      }
      if(t<.48&&hip){
        for(let i=0;i<4;i++){
          const l=i/2-1,k=l+.5;
          const p=side(s,l,t),q=side(s,k,t),u=side(s,l,r),v=side(s,k,r);
          m.face(p,q,v,u,tile,TEX.tile);
          if(!j)lip(p,q,u,v);
        }
      }
      for(const f of sides){
        const p=front(f,s,t),q=front(f,s,r);
        if(modest){
          const out=([x,h,z],v)=>[x+s*.064,h+v,z];
          m.face(p,q,out(q,.062),out(p,.062),tile);
          m.face(out(p,-.068),out(q,-.068),out(q,.062),out(p,.062),0x4f514d);
          m.face(out(p,-.189),out(q,-.189),out(q,-.068),out(p,-.068),ivory);
          const knot=[p[0],front(f,s,0)[1]-.29,0];
          m.tri(knot,p,q,0x864437);
          if(!j)m.tri(knot,p,below(p,.29),wood);
          continue;
        }
        m.beam(p,q,Math.min(.24,rise*.11),hip&&t<.48?0xb5b4a8:tile);
        if(!hip||t>=.48)m.beam(below(p,style?.178:.15),below(q,style?.178:.15),style?.113:.14,ivory);
        if(!hip||t>=.48){
          const edge=front(f,s,hip?.48:0);
          const knot=[edge[0],edge[1]-.29,0];
          if(style!=='shrine')m.tri(knot,p,q,style==='lecture'?ivory:red);
          if(t===(hip?.48:0)){
            m.tri(knot,p,below(p,.29),wood);
            m.beam(knot,below(p,.22),.18,dark);
          }
        }
      }
    }
    const peak=front(s,s,1),p=front(s,s,hip?.48:0);
    if(style==='taesong'){
      // Vertical boarding under the small red gable, inside the white verge.
      const edge=front(1,s,.48),knee=front(1,s,.76);
      const top=t=>t<.24?peak[1]+(knee[1]-peak[1])*t/.24:knee[1]+(edge[1]-knee[1])*(t-.24)/.28;
      const x=peak[0]+s*.053;
      for(let i=-8;i<=8;i++)if(i){
        const z=b*.057*i,lo=p[1]-.022,hi=top(Math.abs(z)/b)-.129;
        m.face([x,lo,z-.033],[x,lo,z+.033],[x,hi,z+.033],[x,hi,z-.033],0x6e362a);
      }
    }
    if(style!=='shrine')m.beam([peak[0],p[1]-.25,0],peak,modest?.137:.18,wood);
    m.beam(peak,[peak[0]+s*.18,peak[1]+.23,0],.18,tile);
  }
  const nRidge=modest?2:4;
  for(let i=0;i<nRidge;i++){
    const p=front(1,2*i/nRidge-1,1),q=front(1,2*(i+1)/nRidge-1,1);
    m.beam(p,q,Math.min(.29,rise*.12),0x555753);
  }
  const u=span(.24),v=b*.76;
  if(open)rafterBeds(m,u,v,y-.21,rise,span(.48));
  else if(modest)for(const s of sides)
    m.face([-u,y-.21,v*s],[u,y-.21,v*s],[u,y-.137,0],[-u,y-.137,0],dark);
  else m.face([-u,y-.21,v],[u,y-.21,v],[u,y-.21,-v],[-u,y-.21,-v],dark);
}

function board(m,x,z,y,w,h,c) {
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],c);
}

// The two lecture halls have open roof structures. The sloping rafters
// meet the eaves along the first tile course, including the short hip return.
function rafterBeds(m,u,v,y,rise,ridge) {
  const height=y+rise-.38,lower=y+rise*.26,inside=v*.52/.76;
  for(const s of sides){
    for(const [a,b,z,t,h,k] of [[u,ridge,v,inside,y,lower],[ridge,ridge,inside,0,lower,height]]){
      const n=Math.ceil(a/1.23);
      for(let i=0;i<n;i++){
        const l=2*i/n-1,r=l+2/n;
        paint(m,[a*l,h,z*s],[a*r,h,z*s],[b*r,k,t*s],[b*l,k,t*s],'rafters',0xd7d1bd);
      }
    }
    if(ridge<u){
      for(let i=0;i<4;i++){
        const l=i*.5-1,r=l+.5;
        paint(m,[s*u,y,l*v],[s*u,y,r*v],[s*ridge,lower,r*inside],[s*ridge,lower,l*inside],'rafters',0xc7bfa9);
      }
    }
    const x=s*(ridge-.064);
    m.tri([x,lower,-inside],[x,lower,inside],[x,height,0],wood);
  }
}

function doorRing(m,x,z,y,r) {
  const v=(i,k)=>[x+k*r*cos(i*PI/4),y+k*r*sin(i*PI/4),z];
  for(let i=0;i<8;i++)m.face(v(i,1),v(i+1,1),v(i+1,.63),v(i,.63),i<4?0x363032:0x61574a);
  board(m,x,z+.026,y+r*.52,r*.6,r*.86,0x372d26);
}

// Painted ties have dark top and bottom margins. At the ends, a projecting
// block carries the purlin over the column.
function paintedTie(m,a,b,z,y,h,depth=.21) {
  m.box((a+b)/2,z,b-a,depth,y-h,y,wood);
  for(const s of sides)panel(m,(a+b)/2,z+s*(depth/2+.034),y-h+.033,b-a,h-.066,'beam');
}
function timber(m,x,z,y,h,r,plinth=.2,c=red) {
  const a=r*1.79;
  m.ring(x,z,a,a,y-.047,a*.86,a*.86,y+plinth,stone,4,0xcac0ac,PI/4);
  m.ring(x,z,r,r,y+plinth-.02,r*.94,r*.94,y+h,c,8,null);
  m.rect(x,z,r*2.27,r*2.27,y+h);
}
function arm(m,x,z,y,s,deep=false) {
  const point=(u,v)=>[x,y+v,z+s*u];
  m.beam(point(-.12,-.09),point(deep?.91:.62,-.09),.123,jade);
  const low=deep?.69:.42;
  for(const f of sides) {
    const v=(u,h)=>[x+f*.157,y+h,z+s*u];
    m.face(v(.04,-.46),v(.07,-.12),v(low,-.12),v(low-.09,-.23),0x834335);
    m.tri(v(.045,-.505),v(low-.09,-.23),v(.04,-.46),0x406c62);
  }
  board(m,x,z+s*(low+.211),y-.17,.18,.16,0xa59772);
  if(deep){
    m.beam(point(.2,-.31),point(low-.25,-.31),.13,0x37695b);
    m.beam([x-.35,y-.22,z+s*.43],[x+.35,y-.22,z+s*.43],.13,0x7c4938);
  }
}

function post(m,x,z,y,h,r=.19,plinth=.24) {
  const n=m.near?7:4;
  m.ring(x,z,r,r,y,r*.91,r*.91,y+h,red,n,null);
  if(m.near){
    m.box(x,z,r*2.35,r*2.35,y,y+plinth,stone);
    m.box(x,z,r*2.3,r*2.3,y+h-.4,y+h-.27,wood);
    m.beam([x,y+h-.32,z],[x,y+h-.32,z+Math.sign(z)*r*2.4],r*1.5,jade);
    m.box(x,z,r*4,r*2.9,y+h-.29,y+h-.14,red);
  }
  m.rect(x,z,2*r,2*r,y+h);
}
function tie(m,w,d,y,bays,h=.38) {
  for(const s of sides){
    m.box(0,s*d/2,w+.55,.25,y-h,y,wood);
    if(!m.near)continue;
    for(let i=0;i<bays;i++)panel(m,w*((i+.5)/bays-.5),s*(d/2+.15),y-h+.02,w/bays,h-.04,'beam');
  }
}
function gate(m,x,z,y,w,d,kind) {
  m.frame(x,z,0,()=>{
    const arch=kind==='academy',h=arch?3.02:2.88+w*.052,b=w/3;
    court(m,0,0,w+.84,d+.78,y-.4,y+.06,stone);
    for(const s of sides){
      const a=b*s;
      // Closed side leaves and the two leaves folded back in the clear centre.
      m.box(a,0,b,.16,y+(kind?-.031:.06),y+h-(kind?.099:0),red);
      m.rect(a,0,b,.16,y+h);
      m.box(w*s/2,0,kind?.212:.17,d,y+(kind?-.077:.06),y+h-(kind?.308:0),ivory);
      m.rect(w*s/2,0,kind?.212:.17,d,y+h);
      if(!kind||m.near)for(const f of sides){
        if(kind){
          const narrow=kind==='inner'||kind==='annex',stoneHeight=arch?.87:narrow?.41:.28;
          for(const u of [a-b/2,a+b/2]){
            timber(m,u,f*d/2,y+.06,h,narrow?.143:.195,stoneHeight,0x773529);
            arm(m,u,f*d/2,y+h-.08,f);
          }
        }else{
          post(m,a-b/2,f*d/2,y+.06,h,.19,.35);
          post(m,a+b/2,f*d/2,y+.06,h,.19,.35);
        }
        if(m.near)for(const k of sides){
          panel(m,a+k*b*.25,f*.11,y+.09,-k*b*.495,h-.48,'gate',kind?0xcdc5be:white);
          if(kind){
            const hinge=a+k*b*.41;
            board(m,hinge,f*.146,y+.26,b*.127,.078,dark);
            board(m,hinge,f*.146,y+h-.6,b*.127,.082,dark);
            doorRing(m,a+k*b*.086,f*.178,y+h*.455,.108);
          }
        }
      }
      if(m.near){
        m.box(s*(b*.5-.13),-b*.24,.1,b*.48,y+(kind?.119:.06),y+h-.24,red);
        m.rect(s*(b*.5-.13),-b*.24,.1,b*.48,y+h-.24);
        if(kind)m.frame(s*(b*.5-.13),-b*.24,s*PI/2,()=>{
          panel(m,0,.08,y+.11,s*b*.47,h-.5,'gate',0xc8bab1);
          for(const v of [.39,h*.51,h-.61])board(m,0,.113,y+v,b*.47,.095,wood);
          doorRing(m,-s*b*.154,.149,y+h*.48,.097);
        });
      }
    }
    tie(m,w,d,y+h,3);
    if(kind&&m.near){
      // Exposed slats above the threshold. The taller centre roof at
      // Sungyang sits on two transverse beams spanning the whole gate.
      for(const s of sides) {
        const z=s*d/2;
        board(m,0,z+s*.17,y+h-.43,w,.04,0xceb99b);
        for(const x of [-w/2,-b/2,b/2,w/2]){
          m.beam([x,y+h-.289,0],[x,y+h-.289,z+s*.24],.264,wood);
          m.beam([x,y+h-.049,0],[x,y+h-.049,z+s*.45],.133,jade);
        }
        for(let i=0;i<3;i++){
          const a=b*(i-1),z=(d*.5-.08)*s;
          m.box(a,z,b-.23,.104,y+h-.78,y+h-.675,wood);
          const n=Math.ceil(b/.23);
          for(let j=1;j<n;j++)board(m,a+b*(j/n-.5),z+s*.056,y+h-.69,.067,.315,wood);
        }
      }
      board(m,0,.156,y+.064,w,.101,wood);
      for(const s of sides)m.box(0,s*(d*.5-.06),b-.31,.24,y-.041,y+.126,base);
      const n=Math.ceil(w/2.1);
      for(let i=0;i<n;i++){
        const a=w*(i/n-.5),c=a+w/n,t=y+h-.212;
        paint(m,[a,t,d*.5],[c,t,d*.5],[c,t,-d*.5],[a,t,-d*.5],'rafters',0xada185);
      }
    }
    if(arch){
      for(const s of sides)m.frame(b*s,0,0,()=>roof(m,b+.54,d+1.7,y+h+.03,1.06,false,'gate'));
      roof(m,b+1.26,d+1.94,y+h+.47,1.38,false,'gate');
      m.box(0,d/2+.196,b*.81,.112,y+h-.61,y+h-.032,0x7a3c2d);
      if(m.near)panel(m,0,d/2+.29,y+h-.6,b*.803,.552,'tablet');
    }else roof(m,w+1.66,d+2.06,y+h+.15,1.34+d*.13,false,kind);
  });
}

function lattice(m,x,z,y,w,h,colour=white) {
  board(m,x,z,y,w,h,wood);
  for(const s of sides)panel(m,x+s*(w*.25-.018),z+.029,y+.056,w*.5-.075,h-.113,'lattice',colour);
  board(m,x,z+.06,y+h*.28,w,.061,0x693329);
}

// Painted floorboards run across the shorter joints of the timber grid.
// The broad edge boards are flush with the top of the raised platform.
function maru(m,left,right,back,front,y,tone=white) {
  const n=Math.max(1,Math.round((right-left)/1.19)),step=(right-left)/n;
  for(let i=0;i<n;i++){
    const a=left+i*step,b=i===n-1?right:left+(i+1)*step;
    paint(m,[a,y,back],[a,y,front],[b,y,front],[b,y,back],'floor',tint(tone,i%2?.91:1));
    m.face([a,y+.022,front],[a+.063,y+.022,front],[a+.063,y+.022,back],[a,y+.022,back],wood);
  }
}

function exhibit(m,x,z,y) {
  m.frame(x,z,0,()=>{
    m.rect(0,0,.94,.94,y+1.72);
    for(const i of [0,1,2,3])m.frame(0,0,i*PI/2,()=>{
      board(m,0,.46,y,.92,1.71,0xf4eed8);
      board(m,0,.492,y,.92,.27,0x26624d);
      board(m,0,.492,y+1.61,.92,.086,0x26624d);
      board(m,0,.49,y+1.45,.57,.048,0x84402e);
      for(const s of sides){
        board(m,s*.211,.49,y+.47,.335,.279,0x817762);
        board(m,s*.211,.49,y+.991,.32,.334,s>0?0x6c8183:0x9d8054);
        for(const h of [.41,.9])board(m,s*.211,.49,y+h,.314,.032,0x635947);
      }
    });
    m.box(0,0,.96,.96,y+1.7,y+1.745,jade);
  });
}

// Schematic landscape board on the end wall, without a copied photograph
// or a transcription of the museum labels.
function displayMap(m,x,y) {
  m.frame(x,0,-PI/2,()=>{
    board(m,0,0,y+.21,4.11,2.77,dark);
    board(m,0,.04,y+.31,3.89,2.56,ivory);
    board(m,0,.08,y+.45,3.62,2.25,0x829474);
    board(m,-.88,.12,y+2.418,1.54,.076,0x894939);
    const pts=[[-1.68,.65],[-.91,.83],[-.57,1.49],[.23,1.21],[.39,1.96],[1.33,2.23]];
    for(let i=1;i<pts.length;i++){
      const [x,h]=pts[i-1],[u,k]=pts[i];
      m.face([x,y+h,.13],[u,y+k,.13],[u,y+k+.09,.13],[x,y+h+.09,.13],0x91b4bb);
    }
    for(const [u,h] of [[-1.33,1.06],[-.48,1.87],[.33,.64],[.9,1.44],[1.2,2.18]]) {
      board(m,u,.154,y+h,.43,.21,0xdeb68a);
      m.face([u-.314,y+h+.18,.185],[u+.314,y+h+.18,.185],[u+.172,y+h+.287,.185],[u-.16,y+h+.287,.185],dark);
    }
  });
}

// Fig. 17 gives shallow rooms confined to Myongryun Hall's rear corners.
// Fig. 24 shows much deeper side rooms at Sungyang. Keep the clear spans
// and the two different lines of inner posts instead of a common box.
function lectureHall(m,w,d,y,h,rise,academy) {
  const X=academy?[-6.39,-3.91,-1.51,1.51,3.91,6.39]:[-9.65,-5.95,-2.14,2.14,5.95,9.65];
  const Z=academy?[-3.2,-1.36,1.42,3.2]:[-4.67,-2.48,2.43,4.67];
  const front=d/2,t=y+h,stop=Z[academy?2:1],room=w/2+X[1];
  for(const s of sides) {
    const x=s*(w-room)/2;
    m.box(x,(stop-front)/2,room-.178,stop+front,y-.069,t-.12,ivory);
    if(!m.near)continue;
    m.rect(x,(stop-front)/2,room-.178,stop+front,t);
    lattice(m,x,stop+.035,y+.19,room*.7,h-.56,academy?0xa9c8c2:0xb4b49a);
    board(m,x,stop+.04,y+.02,room-.12,.16,wood);
    board(m,x,stop+.04,y+h-.33,room-.12,.19,wood);
    const end=academy?stop:front;
    m.frame(s*w/2,0,-s*PI/2,()=>{
      const v=(end-front)*s/2;
      m.box(v,0,front+end,.192,y-.071,t+.04,ivory);
      m.rect(v,0,front+end,.192,t);
      for(const r of [.04,h*.53,h-.32])board(m,v,.139,y+r,front+end,.147,wood);
      if(academy){
        board(m,-s*2.31,.149,y+.41,1.5,1.34,0x795c48);
        m.frame(v,-room-.012,PI,()=>{
          const width=front+end;
          for(const h0 of [.127,h-.349])board(m,0,0,y+h0,width,.136,wood);
          for(const f of sides)board(m,f*width*.287,0,y+.139,.137,h-.34,wood);
          lattice(m,0,.045,y+.546,width*.54,h-1.031,0xcbc89c);
        });
      }
    });
  }
  if(m.near){
    if(!academy)displayMap(m,-w/2+.145,y);
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      if((i===0||i===4)&&Z[j]<stop)continue;
      maru(m,X[i],X[i+1],Z[j],Z[j+1],y+.02,academy?0xe1bc93:0xc4b39e);
    }
    for(const f of sides){
      m.box(0,f*(front+.075),w,.246,y-.103,y+.04,wood);
      for(const x of X)m.box(x,f*(front+.19),.265,.111,y-.119,y+.083,0x8b5b40);
    }
    // Trusses, short king posts and purlins below the painted rafters.
    const t1=t+rise*.146,t2=t+rise*.397;
    for(const [z,top] of [[0,t+rise-.435],[front*.245,t2+.17],[-front*.245,t2+.17]]){
      m.beam([-w*.455,top,z],[w*.455,top,z],.154,wood);
      m.beam([-w*.455,top-.083,z],[w*.455,top-.083,z],.083,0xc59d68);
    }
    for(const x of X.slice(1,-1)){
      m.frame(x,0,PI/2,()=>{
        const k=front*.245;
        paintedTie(m,-front-.33,front+.33,0,t-.011,.285);
        paintedTie(m,Z[1]-.22,Z[2]+.22,0,t1,.324);
        paintedTie(m,-k-.16,k+.16,0,t2,.24);
        for(const u of [-k,k])m.box(u,0,.193,.178,t1-.023,t2+.128,0x863829);
        m.box(0,0,.26,.251,t2-.044,t+rise-.44,dark);
        for(const f of sides){
          const u=f*front*.427;
          m.beam([u,t1-.067,0],[f*k,t2-.12,0],.116,jade);
        }
      });
    }
    for(const z of Z.slice(1,3))for(let i=0;i<5;i++)
      paintedTie(m,X[i],X[i+1],z,t1-.04,.232);
  }
  for(const x of X){
    for(const f of sides){
      if(!m.near){
        m.face([x-.182,y,f*front],[x+.182,y,f*front],[x+.182,t,f*front],[x-.182,t,f*front],red);
        continue;
      }
      const z=f*front;
      timber(m,x,z,y,h,academy?.163:.219,.161);
      arm(m,x,z,t-.041,f);
      const inner=f<0?Z[1]:Z[2];
      if(Math.abs(x)<w/2){
        timber(m,x,inner,y,h+rise*.156,academy?.157:.183,.144);
        if(!academy&&Math.abs(x)<3)exhibit(m,x,inner,y+.046);
      }
    }
  }
  tie(m,w,d,t,5,.344);
  roof(m,w+(academy?2.14:3.7),d+(academy?2.35:4.16),t+.23,rise,academy,academy?'academy':'lecture');
}

// Taesong has five four-leaf bays. The two white outer pairs and the
// green central leaves are set forward from recessed, unmodelled interiors.
function taesong(m,w,d,y,h,rise) {
  const b=w/5,front=d/2,t=y+h,screen=front-.185;
  // The photographs show the middle leaves open in three of the five
  // bays. Set their shadowed reveals behind the folded doors. The visitor
  // stops at the raised threshold as before.
  const recess=m.near?1.263:0,back=screen-recess;
  m.box(0,-recess*.5,w-.162,d-.492-recess,y-.124,t,ivory);
  m.rect(0,0,w-.162,d-.492,t);
  function opening(x){
    const l=x-b*.254,r=x+b*.254;
    board(m,x,back,y,b+.034,h,0x241c1c);
    for(const u of [l,r]){
      m.face([u,y+.108,screen],[u,y+.108,back],[u,t-.143,back],[u,t-.143,screen],0x442b24);
      const v=x+(u-x)*.945;
      m.face([v,y+.32,screen-.148],[v,y+.32,back+.14],[v,y+.734,back+.14],[v,y+.734,screen-.148],0x56352b);
      board(m,x+(u-x)*.57,back+.039,y+.176,.087,h-.258,0x37241f);
    }
    for(const v of [.72,1.794])board(m,x,back+.075,y+v,b*.518,.084,0x392822);
    m.face([l,y+.121,screen],[r,y+.121,screen],[r,y+.121,back],[l,y+.121,back],0x442d25);
    m.face([l,t-.152,screen],[r,t-.152,screen],[r,t-.152,back],[l,t-.152,back],0x402922);
    m.box(x,screen-.054,b*.5,.27,y-.059,y+.144,0x724834);
  }
  for(let i=-2;i<=2;i++) {
    const x=b*i;
    if(!m.near){
      board(m,x,front,y,b-.06,h-.15,Math.abs(i)===1?0x784334:dark);
      continue;
    }
    // Narrow transom, jambs and the deeper centre mullions cast separate silhouettes.
    board(m,x,screen+.003,y+.015,b,.135,wood);
    if(i%2)board(m,x,screen-.03,y+.114,b,h-.314,red);
    else opening(x);
    for(let j=0;j<4;j++){
      const u=x+(j-1.5)*b/4;
      if(i%2||!i&&(j===0||j===3)){
        const depth=screen+(i%2?.032:.166);
        panel(m,u,depth,y+.152,b*.25-.04,h-.487,'lotus');
        board(m,u-b*.122,depth+.026,y+.137,.049,h-.469,0x643126);
        board(m,u,depth+.026,y+.826,b*.24,.052,0x5d322a);
        if(i%2===0||j===1||j===2)doorRing(m,u+(j<2?1:-1)*(b*.125-.115),depth+.074,y+1.033,.077);
      }else if(Math.abs(i)===2&&(j===0||j===3)){
        board(m,u,screen+.044,y+.12,b*.26,h-.441,wood);
        board(m,u,screen+.08,y+.814,b*.26-.089,h-1.205,0xe0e1dc);
      }
    }
    if(!i)for(const s of sides){
      m.box(s*b*.247,screen+.055,.099,.345,y+.111,t-.234,wood);
      m.box(s*b*.332,screen+.098,.28,.408,y-.03,y+.151,stone);
    }
  }
  if(m.near) {
    for(const s of sides) {
      m.frame(s*w/2,0,-s*PI/2,()=>{
        m.box(0,0,d-.317,.152,y-.076,t-.152,ivory);
        board(m,0,.112,y+.106,d-.23,h*.535,0xbfb6ad);
        for(const r of [.08,h*.55,h-.298])board(m,0,.148,y+r,d-.221,.145,wood);
        for(const u of [-d*.166,d*.166])m.box(u,.052,.193,.225,y-.022,t-.065,wood);
        for(let i=0;i<3;i++)panel(m,d*(i-1)/3,.136,t-.345,d/3,.287,'beam');
      });
      if(s<0)for(const r of [.145,h*.54,h-.331])board(m,0,-front+.168,y+r,w-.172,.128,wood);
      for(let i=0;i<=5;i++){
        const x=b*(i-2.5),z=s*front;
        timber(m,x,z,y,h,.215,.14,0x853325);
        arm(m,x,z,t-.016,s,true);
      }
    }
    tie(m,w,d,t,5,.335);
  }
  roof(m,w+4.48,d+4.16,t+.23,rise,true,'taesong');
}

// The plan of the shrine has an enclosed end bay, a narrower blind bay
// and two sets of doors behind the porch. Dimensions follow figure 24.
function shrine(m,w,d,y,h,rise) {
  const front=d/2,wall=front-1.38,t=y+h,X=[-4.8725,-2.4105,.0755,2.5495,4.8725];
  const block=(a,b,z)=>{
    m.box((a+b)/2,(z-front)/2,b-a,z+front,y-.136,t-.105,ivory);
    m.rect((a+b)/2,(z-front)/2,b-a,z+front,t);
  };
  block(X[0],X[1],front-.12);
  block(X[1],X[4],wall);
  if(m.near){
    for(let i=0;i<4;i++){
      const x=(X[i]+X[i+1])/2,b=X[i+1]-X[i],z=i?wall:front-.12;
      board(m,x,z+.038,y+.079,b-.185,h-.292,i===1?0x774131:0x986048);
      for(let j=1;j<6;j++)board(m,X[i]+b*j/6,z+.069,y+.15,.032,h-.457,0x7c4934);
      if(i!==1)for(const s of sides){
        const width=b*(i===2?.345:.207),u=x+s*(width+.015)*.5;
        board(m,u,z+.104,y+.178,width,h-.542,i===2?0x73352a:0xb47556);
        board(m,x+s*(width+.091),z+.099,y+.118,.094,h-.411,wood);
        for(const r of [.282,1.81])board(m,u,z+.138,y+r,width,.078,0x5a3529);
        doorRing(m,x+s*.127,z+.178,y+1.255,.077);
      }
      board(m,x,z+.171,t-.439,b-.123,.145,wood);
      for(let j=0;j<6;j++)board(m,x+b*(j-2.5)*.129,z+.219,t-.395,.073,.085,0x564938);
      if(i)maru(m,X[i],X[i+1],wall,front,y+.02,0xe0c198);
    }
    for(const s of sides)m.frame(s*w/2,0,-s*PI/2,()=>{
      const a=d/2+.074;
      m.box(0,0,d+.148,.216,y-.077,t+.08,0x91887a,TEX.stone,.386,.172);
      const high=t+rise-.166;
      for(let j=0;j<12;j++){
        const left=a*(1-j/12),right=a*(1-(j+1)/12);
        const low=t+.023+(high-t)*j/12,up=low+(high-t)/12;
        const v=(x,h)=>[x,h,.139];
        if(j===11)m.tri(v(-left,low),v(left,low),v(0,up),granite);
        else m.face(v(-left,low),v(left,low),v(right,up),v(-right,up),
          j%2?0x9a9384:0xa39a8c,TEX.stone,[[0,0],[left*.36,0],[right*.36,.121],[0,.121]]);
      }
      m.box(0,0,d+.361,.452,t-.132,t+.096,0xc8bdad);
      for(const f of sides){
        if(f===-1)m.tri([a,t+.076,f*.124],[-a,t+.076,f*.124],[0,t+rise-.032,f*.124],0x8e8174);
        m.beam([f*a,t+.04,0],[0,t+rise+.034,0],.141,wood);
      }
      m.box(0,0,d+.243,.315,y+.048,y+.219,stone);
    });
    for(const x of X) {
      timber(m,x,front,y,h,.171,.129,0x77453b);
      arm(m,x,front,t-.047,1);
      if(x>X[0])m.box(x,wall,.151,.22,y+.006,t,wood);
    }
    for(const z of [-front,front])for(let i=0;i<4;i++)paintedTie(m,X[i]-.038,X[i+1]+.038,z,t,.301);
  }
  roof(m,w+2.14,d+2.35,t+.23,rise,false,'shrine');
}

// The nine-bay dormitories have alternating raised window sills and
// doorways, in contrast to the long rows of screens in the shrine court.
function gallery(m,w,d,y,bays,h,rise) {
  const long=bays>7,dorm=bays===9,porch=dorm?1.53:long?1.257:1.143;
  const b=w/bays,front=d/2,z=front-porch,t=y+h,colour=bays===5?0xb6ced0:0xd1ccc2;
  m.box(0,-porch/2,w-.18,d-porch,y-.063,t-.12,ivory);
  m.rect(0,-porch/2,w-.18,d-porch,t);
  if(m.near){
    m.box(0,z,w-.06,.11,y-.032,y+.189,wood);
    board(m,0,z+.067,t-.364,w,.156,wood);
    board(m,0,-front-.025,y+.23,w,.136,wood);
    board(m,0,-front-.025,t-.589,w,.114,wood);
    for(let i=0;i<bays;i++){
      const x=w*((i+.5)/bays-.5);
      if(dorm&&(i===2||i===5)||!long&&i===Math.floor(bays/2)){
        board(m,x,z+.079,y+.19,b*.714,h-.575,0x7e4433);
        for(const s of sides){
          board(m,x+s*b*.17,z+.121,y+.242,b*.312,h-.68,0x8b543a);
          board(m,x+s*b*.17,z+.161,y+1.04,b*.308,.064,wood);
        }
      }else{
        const sill=long?.754:.269,win=long?b*.721:b*.77;
        lattice(m,x,z+.082,y+sill,win,h-sill-.427,colour);
        if(long) {
          board(m,x,z+.071,y+.178,b-.094,.538,0xdfd1b7);
          m.box(x,z+.093,win+.066,.165,y+.66,y+.755,wood);
        }
      }
      panel(m,x,front+.151,t-.262,b,.22,'beam',0xc0b39d);
    }
    for(let i=0;i<=bays;i++){
      const x=i*b-w/2;
      if(!i||i===bays)for(const v of [z,-front])m.box(x,v,.149,.18,y-.037,t-.114,wood);
      else {
        board(m,x,z+.095,y,.148,h-.114,wood);
        board(m,x,-front-.082,y,.148,h-.114,wood);
      }
      timber(m,x,front,y,h,.135,.173,wood);
    }
    for(const s of sides)m.frame(s*w/2,-porch/2,-s*PI/2,()=>{
      board(m,0,.114,y+.076,d-porch,h-.163,ivory);
      for(const r of [.16,h*.572])board(m,0,.15,y+r,d-porch,.137,wood);
    });
    m.box(0,front,w+.365,.22,t-.281,t,wood);
    if(dorm)for(let i=0;i<bays;i++)if(i!==2&&i!==5)maru(m,i*b-w/2,(i+1)*b-w/2,z,front,y+.02,0xd5c2a8);
  }
  roof(m,w+2.14,d+2.35,t+.23,rise,false,'annex');
}

function hall(m,w,d,y,bays,h,rise,type) {
  if(type==='lecture'||type==='academy')lectureHall(m,w,d,y,h,rise,type==='academy');
  else if(type==='temple')taesong(m,w,d,y,h,rise);
  else if(type==='shrine')shrine(m,w,d,y,h,rise);
  else gallery(m,w,d,y,bays,h,rise);
}

// Kyesong Shrine lies in a smaller enclosure behind the western attendants'
// rooms. Measured from Fig. 16 against the published width of Taesong Hall.
// The paired steps are visible in plan. The height and joinery are inferred.
function kyesong(m,y) {
  const floor=y+.36,t=floor+2.677,front=2.183;
  court(m,0,0,10.6,5.52,y-.5,y+.18,stone);
  court(m,0,1.92,9.626,9.78,y-.313,floor,0xbab19c);
  for(const s of sides)stairs(m,s*2.347,6.81,1.257,.875,y,floor,2,false);
  m.box(0,-.046,7.134,4.272,floor-.126,t+.028,ivory);
  m.rect(0,-.046,7.134,4.272,t);
  if(m.near){
    const xs=[-3.588,-1.565,1.565,3.588],u=front-.044;
    for(const s of sides){
      for(const x of xs)timber(m,x,s*front,floor,2.69,.143,.164,0x823327);
      timber(m,s*3.589,0,floor,2.69,.133,.164,0x783426);
      paintedTie(m,-3.734,3.734,s*front,t,.297,.233);
      m.frame(s*3.68,0,-s*PI/2,()=>{
        for(const h of [.087,1.198,2.283])board(m,0,0,floor+h,4.419,.137,wood);
      });
    }
    for(const h of [.117,1.149])board(m,0,-front-.063,floor+h,7.279,.146,wood);
    for(let i=0;i<3;i++) {
      const width=xs[i+1]-xs[i],x=xs[i]+width*.5;
      board(m,x,u+.033,floor+.011,width,.185,dark);
      board(m,x,u,floor+.173,width,2.185,0x442b25);
      for(const s of sides) {
        const v=x+s*width*.24;
        board(m,v,u+.046,floor+.239,.466*width,2.037,0x833a2d);
        for(const z of [.391,1.284,1.873])board(m,v,u+.091,floor+z,.465*width,.064,0x502d23);
        doorRing(m,x+s*.15,u+.147,floor+1.117,.079);
      }
    }
    // A pale stone edge follows the front of the shallow foundation.
    board(m,0,6.851,y+.239,9.62,.109,granite);
    paving(m,0,4.715,9.38,3.92,floor+.032,0xb7b1a2,.615);
  }else board(m,0,front,floor,7.117,2.629,0x7a352b);
  roof(m,11.578,6.778,t+.16,2.223,false,'annex');
}

function wing(m,x,z,angle,y,w,d,bays,type='row') {
  m.frame(x,z,angle*DEG,()=>{
    court(m,0,0,w+1,d+.96,y-.5,y+.18,stone);
    hall(m,w,d,y+.18,bays,2.54,1.69,type);
  });
}

// Separate, irregular lobes keep the old trees' crowns above the paths.
function tree(m,x,z,y,h,c) {
  const r=h*.032;
  m.ring(x,z,r*1.45,r*1.32,y-.52,r*.64,r*.67,y+h*.61,0x665442,7,null);
  m.rect(x,z,r*2,r*2,y+h*.54);
  if(!m.near){
    m.ring(x,z,h*.26,h*.27,y+h*.51,h*.17,h*.16,y+h*.94,c,6);
    return;
  }
  const count=5;
  for(let i=0;i<count;i++){
    const t=i*2.4+z, u=x+(i?h*.16*cos(t):0),v=z+(i?h*.18*sin(t):0);
    const height=y+h*(i?.64+.06*cos(i):.82),a=h*.185;
    if(m.near)m.beam([x,y+h*.34,z],[u,height,v],r*.8,0x645241,5);
    const color=tint(c,1+sin(t)*.09);
    m.ring(u,v,a*.32,a*.33,height-a*.77,a,a,height,color,7,null);
    m.ring(u,v,a,a,height,a*.5,a*.46,height+a*.74,tint(color,1.05),7,tint(color,1.12));
  }
}
function marker(m,x,z,y,h,w,c=base,offset=.15) {
  m.box(x,z,w*1.4,w*.75,y-.35,y+.15,stone);
  m.box(x,z,w,w*.45,y+offset,y+h,c);
  m.rect(x,z,w,w*.45,y+h);
}
// The modern entrance photograph shows a five-character site title.
// Draw only the name 고려성균관 on a 2 cm grid. The smaller inscription
// underneath is represented by rules without assigning it any wording.
function collegeTitle(m,y) {
  const syllables=[
    [[0,7,6,1],[5,4,1,3],[3,1,1,4],[0,0,7,1]],
    [[0,7,4,1],[3,5,1,2],[0,4,4,1],[0,2,1,2],[0,1,4,1],[6,0,1,8],[4,5,2,1],[4,3,2,1]],
    [[6,4,1,4],[4,6,2,1],[2,2,3,1],[1,1,1,1],[5,1,1,1],[2,0,3,1]],
    [[0,7,6,1],[5,5,1,2],[0,4,7,1],[2,2,1,2],[5,2,1,2],[0,0,1,3],[1,0,6,1]],
    [[0,7,4,1],[3,5,1,2],[1,4,1,2],[0,3,5,1],[5,2,1,6],[6,5,2,1],[1,0,1,2],[2,0,5,1]]
  ];
  const ink=0x332d2c;
  syllables.forEach((strokes,i)=>{
    const x=(i-2)*.202-.067;
    for(const [u,v,w,h] of strokes)board(m,x+.02*(u+w/2),.259,y+.02*v,w*.02,h*.02,ink);
    if(i===2){
      const p=(u,v)=>[x+u*.02,y+v*.02,.259];
      m.face(p(0,4),p(1,4),p(3,8),p(2,8),ink);
      m.face(p(2,6),p(3,6),p(5,4),p(4,4),ink);
    }
  });
}

// Stone visitor markers have a flared foot and a narrow diamond on the
// front. The existing titles are legible. Small lines indicate only layout.
function plaque(m,x,z,y,kind) {
  m.frame(x,z,0,()=>{
    const garden=kind==='ginkgo',sign=kind!=='entrance';
    const off=garden?1.59:sign?2.17:-1.36;
    m.rect(0,0,1.709,.914,y+2.059);
    if(!m.near){
      courses(m,y,[[-.11,1.14,null,.63],[.93,.95,stone,.61],[.98,1.41,base,.5],[2.06,1.41,stone,.5]]);
      return;
    }
    marker(m,off,0,y,garden?1.63:1.37,.29,0xbcb7aa,.092);
    for(let i=0;i<6;i++)board(m,off,.099,y+.454+i*.142,.075,.094,0x773c2d);
    hewn(m,0,0,1.725,.908,y+.136,y+.136,.258,0xb5b1a8);
    courses(m,y,[[.102,1.372,null,.649],[.207,1.339,stone,.667],[.263,1.132,glint,.572],
      [.576,.813,0xb7b09f,.521],[.964,1.156,0xbcb6a4,.567],[1.004,1.579,granite,.68],
      [1.147,1.579,0xb5b1a7,.68],[1.191,1.484,glint,.608]]);
    const diamond=(w,h,z,c)=>m.face([0,y+.593-h,z],[w,y+.593,z],[0,y+.593+h,z],[-w,y+.593,z],c);
    diamond(.169,.249,.314,0x70685a);
    diamond(.136,.207,.343,stone);
    hewn(m,0,0,1.339,.43,y+2.059,y+2.059,.907,0xc5bfaf);
    if(sign)panel(m,0,.249,y+1.823,1.237,.202,kind);
    else collegeTitle(m,y+1.846);
    for(let i=0;i<9;i++){
      const h=1.743-i*.059,w=i===8?.64:1.146;
      board(m,0,.25,y+h,w,.029,i<(sign?3:1)?0x8c4b3b:0x716b62);
    }
    if(garden){
      // The low barrier runs immediately in front of the base.
      for(let i=0;i<4;i++){
        const u=i-1.13;
        m.box(u,.871,.062,.058,y-.038,y+.341,shadow);
        if(i===3)continue;
        m.beam([u,y+.295,.871],[u+.5,y+.162,.871],.046,shadow);
        m.beam([u+.5,y+.162,.871],[u+1,y+.295,.871],.046,shadow);
      }
      m.rect(.37,.871,3.024,.071,y+.376);
    }
  });
}

function worldHeritage(m,x,z,y) {
  m.frame(x,z,0,()=>{
    m.rect(0,0,1.234,.655,y+2.14);
    if(!m.near)return;
    hewn(m,0,0,1.235,.646,y+.163,y+.163,.274,stone);
    hewn(m,0,0,1.054,.432,y+2.135,y+2.135,2.023,granite);
    board(m,0,.249,y+.697,.896,1.192,0x303533);
    // A pale pediment and lozenge mark the two fields of the dark tablet.
    const light=0xece6d5;
    for(let i=-1;i<=1;i++)board(m,-.214+i*.08,.286,y+1.493,.035,.142,light);
    for(const h of [1.443,1.65])board(m,-.214,.286,y+h,.304,.034,light);
    m.tri([-.369,y+1.684,.286],[-.054,y+1.684,.286],[-.214,y+1.751,.286],light);
    boss(m,.214,.286,y+1.584,.153,.155,.024,light,12);
    boss(m,.214,.329,y+1.584,.121,.119,.024,0x343b38,12);
    m.face([.112,y+1.583,.379],[.214,y+1.677,.379],[.316,y+1.583,.379],[.214,y+1.492,.379],light);
    for(let j=0;j<5;j++)board(m,0,.282,y+1.274-j*.109,j%2?.58:.666,.03,0xbab7a9);
  });
}

function stoneSeats(m,x,z) {
  m.disc(x,z,.32,0,.82,base,8);
  m.disc(x,z,1.04,.82,.99,stone,12);
  m.rect(x,z,1.67,1.67,1);
  for(let i=0;i<5;i++){
    const u=x+1.5*cos(i*PI*.4),v=z+1.5*sin(i*PI*.4);
    m.ring(u,v,.27,.27,0,.21,.21,.39,base,7);
    m.disc(u,v,.33,.39,.49,stone,7);
    m.rect(u,v,.58,.58,.55);
  }
}
// The restored Puril pagoda is 7.94 m high, including the lotus finial.
// The 4.32 m base has two stages rising to 2.26 m. The photographs show
// three shallow corbels under each eave and dressed pilasters on the base.
// https://encykorea.aks.ac.kr/Article/E0025020
function purilPagoda(m,x,z,y) {
  m.frame(x,z,0,()=>{
    const grey=0xaaa89d, pale=0xc2c0b3, shade=0x848276;
    const slab=(w,a,b,c)=>m.box(0,0,w,w,y+a,y+b,c);
    m.rect(0,0,4.32,4.32,y+7.94);
    const course=(w,a,b,bays)=>m.near?hewn(m,0,0,w,w,y+b,y+b,b-a,pale,bays):slab(w,a,b,grey);
    course(4.32,-.54,.34,4);
    slab(3.54,.34,.72,stone);
    course(4.04,.72,.96,3);
    slab(2.87,.96,1.94,0x97958a);
    course(3.71,1.94,2.26);
    if(m.near){
      slab(3.12,.96,1.06,pale);
      slab(3.19,1.85,1.94,shade);
      // Low stone posts and hanging chains are visible in the 1999 photo.
      // The bay count and the back of the enclosure are estimates.
      const r=3.18;
      paving(m,0,0,2*r,2*r,y+.018,0xb6ac95,1,TEX.paint);
      for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
        for(const u of [-1.32,0,1.32])m.box(u,1.445,.24,.09,y+1.06,y+1.85,0xaba99b);
        m.rect(0,r,2*r+.22,.22,y+.725);
        for(let j=0;j<6;j++){
          const u=r*(j/3-1), c=[0x6a6f63,0x898b78,0xbdbdb3,0x9b9d91][(i*5+j*3)%4];
          m.box(u,r,.22,.22,y-.11,y+.664,c);
          m.ring(u,r,.156,.156,y+.663,.044,.044,y+.725,tint(c,1.13),4,pale,PI/4);
          const link=t=>[u+.092+(r/3-.184)*t,y+.443-.54*t*(1-t),r];
          for(let k=0;k<4;k++)m.beam(link(k/4),link((k+1)/4),.032,0x47453f);
        }
      });
    }

    let h=2.26;
    for(const [body,width,rise,neck] of [
      [1.99,3.06,1.52,.92],[1.51,2.67,1.01,.5],[1.19,2.32,.9,.43],
      [.99,1.98,.79,.36],[.8,1.67,.67,.29]
    ]){
      const rim=h+neck, cap=h+rise;
      slab(body,h,rim,grey);
      if(m.near){
        for(const f of sides)for(const e of sides)
          m.box(f*(body/2-.065),e*(body/2-.065),.18,.18,y+h,y+rim,pale);
        const r=width/2,d=(rise-neck)*.31;
        for(let k=0;k<3;k++)slab(body+(.3+k*.2)*(width-body),rim+d*k/3,rim+d*(k+1)/3,k===1?grey:shade);
        // All four corners rise, while each hip tapers to a level square seat.
        const e=y+rim+d, lift=r*.094, inner=body*.42;
        for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
          function edge(t){
            const a=lift*t**4;
            return [[t*inner,y+cap,inner],[t*r,e+d*.68+a,r],[t*r,e+a*.69,r],[t*body*.51,e,body*.51]];
          }
          let last=edge(-1);
          for(const t of [-.76,0,.76,1]){
            const p=edge(t);
            for(let j=0;j<3;j++)
              m.face(last[j],p[j],p[j+1],last[j+1],[pale,grey,shade][j]);
            last=p;
          }
        });
        paving(m,0,0,inner*2,inner*2,y+cap,grey,1,0);
      }else{
        slab(width,rim,rim+(rise-neck)*.56,shade);
        m.ring(0,0,width*.707,width*.707,y+rim+(rise-neck)*.56,body*.59,body*.59,y+cap,grey,4,grey,PI/4);
      }
      h=cap;
    }
    // Miniature pavilion and a lotus bud on the reconstructed summit.
    slab(.54,7.15,7.38,pale);
    slab(.77,7.38,7.48,grey);
    slab(.4,7.48,7.64,stone);
    m.ring(0,0,.16,.16,y+7.64,.19,.19,y+7.79,pale,8,null);
    m.ring(0,0,.19,.19,y+7.79,.04,.04,y+7.94,pale,8);
    if(m.near)for(let k=0;k<6;k++)m.frame(0,0,k*PI/3,()=>{
      const tip=[0,y+7.83,.26],a=[-.12,y+7.72,.18],b=[.12,y+7.72,.18],c=[0,y+7.63,.16];
      const mid=[0,y+7.718,.248];
      m.tri(c,mid,a,grey);
      m.tri(c,b,mid,pale);
      m.tri(a,mid,tip,pale);
      m.tri(b,tip,mid,grey);
      m.tri(a,b,tip,shade);
    });
  });
}
// All widths are measured between opposite faces. A continuous profile
// avoids buried caps between steps and works for both square and round cuts.
const granite=0xaaa89e, shadow=0x858278, glint=0xc9c5b8;
function courses(m,y,rows,n=4,close=true) {
  const k=.5/cos(PI/n);
  let [a,w,,d=w]=rows[0];
  for(let i=1;i<rows.length;i++){
    const [b,v,c,t=v]=rows[i];
    m.ring(0,0,w*k,d*k,y+a,v*k,t*k,y+b,c,n,null,PI/n);
    a=b;w=v;d=t;
  }
  if(!close)return;
  if(n===4)paving(m,0,0,w,d,y+a,glint,1,0);
  else for(let i=0;i<n;i++) {
    const v=i=>[w*k*cos((2*i+1)*PI/n),y+a,d*k*sin((2*i+1)*PI/n)];
    m.tri([0,y+a,0],v(i),v(i+1),glint);
  }
}

// On the Hyonhwa pagoda both lines of the thin eave sweep up. The lantern
// has a straight underside. The separate top course sits flat in both cases.
function graniteEave(m,y,w,body,h,lift,under=.78) {
  if(!m.near){
    courses(m,y,[[0,w],[h,body,granite]]);
    return;
  }
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    function line(t){
      const a=lift*t**6,d=w*.5,r=body*.5;
      return [[t*r,y+h,r],[t*d,y+.38*h+a,d],[t*d,y+a*under,d],[t*r,y,r]];
    }
    let last=line(-1);
    for(const t of [-.72,0,.72,1]){
      const p=line(t);
      for(let j=0;j<3;j++)m.face(last[j],p[j],p[j+1],last[j+1],[glint,granite,shadow][j]);
      last=p;
    }
  });
  paving(m,0,0,body,body,y+h,granite,1,0);
}

// Convex carvings are raised a few centimetres from the stone surface.
// Each seated figure shares its niche with a pair of much smaller attendants.
function boss(m,x,z,y,rx,ry,depth,c,n=6) {
  const v=i=>[x+rx*cos(i*2*PI/n),y+ry*sin(i*2*PI/n),z];
  for(let i=0;i<n;i++)m.tri(v(i),v(i+1),[x,y,z+depth],i<n/2?c:tint(c,.87));
}
function niche(m,z,y,w,h,full) {
  const p=(x,v,d=0)=>[w*x,y+v*h,z+d],a=full?.064:.036;
  const line=full?
    [[-.5,.05],[-.48,.57],[-.4,.8],[-.22,.88],[0,.984],[.22,.88],[.4,.8],[.48,.57],[.5,.05]]:
    [[-.5,.07],[-.41,.8],[0,.964],[.41,.8],[.5,.07]];
  let ed,ins,first;
  for(const [x,v] of line){
    const next=p(x,v,a),inside=p(x*.91,v*.91+.032);
    if(ed){
      m.face(ed,next,inside,ins,x<=0?glint:0xbdb9a9);
      m.tri(p(0,.38),ins,inside,shadow);
    }
    first??=inside;
    ed=next;ins=inside;
  }
  m.tri(p(0,.38),ins,first,shadow);
  const step=z+.014;
  if(full){
    boss(m,0,step,y+h*.635,w*.137,h*.207,.038,0xb5b09e,10);
    boss(m,0,step+.03,y+h*.406,w*.128,h*.219,.072,0xa7a292,9);
    boss(m,0,step+.061,y+h*.21,w*.18,h*.113,.043,0xc2bdaa,10);
  }
  boss(m,0,step+(full?.079:.034),y+h*.642,w*.061,h*.096,.046,glint,full?9:5);
  boss(m,0,step+.017,y+h*.421,w*.116,h*.166,a,granite);
  boss(m,0,step+(full?.076:.023),y+h*.226,w*.164,h*.108,a,glint);
  for(const s of sides){
    const x=s*w*.263;
    boss(m,x,step,y+h*.568,w*.048,h*.077,.041,glint,5);
    boss(m,x,step,y+h*.331,w*.073,h*.162,.051,granite,4);
    if(full){
      m.face(p(s*.06,.556,.051),p(s*.15,.38,.059),p(s*.079,.304,.092),p(s*.028,.406,.11),glint);
      m.face(p(s*.046,.395,.095),p(s*.075,.346,.105),p(s*.13,.38,.072),p(s*.101,.456,.077),0xb0a997);
      boss(m,s*w*.36,step,y+h*.496,w*.036,h*.064,.054,granite,6);
      boss(m,s*w*.365,step,y+h*.315,w*.052,h*.14,.046,0xb0ad9f,5);
    }
  }
  if(full)for(let i=-2;i<=2;i++)
    boss(m,i*w*.056,step,y+.106*h,w*.032,h*.055,.068,0xb1ae9d,5);
}

function hyonhwa(m,y) {
  // Single 3.9 m base, three corbels, two supports under each body and
  // each roof, seven tapering tiers and the surviving summit, 8.64 m.
  // https://encykorea.aks.ac.kr/Article/E0063468
  m.rect(0,0,3.92,3.92,y+8.64);
  if(m.near) {
    hewn(m,0,0,3.9,3.9,y+.174,y+.174,.434,granite,4);
    m.box(0,0,3.31,3.31,y+.123,y+.94,shadow,TEX.stone,.88,.31);
    courses(m,y,[[.91,3.31],[.974,3.45,shadow],[1.06,3.51,granite],[1.124,3.69,shadow],
      [1.186,3.9,granite],[1.418,3.9,granite],[1.457,3.81,glint]]);
    for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
      for(const u of [-1.545,0])m.box(u,1.57,.368,.367,y+.154,y+.974,0xbcb9a8);
      for(const u of [-1.24,.67])board(m,u,1.694,y+1.195,.036,.181,shadow);
      // Low posts around the moved monument. Their spacing is estimated.
      for(const u of [-2.81,-.937,.937]){
        m.rect(u,2.81,.253,.253,y+.52);
        m.box(u,2.81,.231,.231,y-.21,y+.514,0xc6c4b8);
        m.beam([u, y+.33,2.81],[u+.932,y+.207,2.81],.035,0x504e46);
        m.beam([u+.932,y+.207,2.81],[u+1.874,y+.33,2.81],.035,0x504e46);
      }
      m.rect(0,2.81,5.62,.067,y+.36);
    });
  }else courses(m,y,[[-.26,3.42],[1.1,3.42,shadow],[1.46,3.9,granite]]);
  let e=1.457;
  for(const [i,[w,b,h]] of [
    [3.27,2.035,1.744],[3.03,1.768,.903],[2.83,1.57,.857],[2.64,1.412,.815],
    [2.4,1.26,.784],[2.23,1.13,.751],[2.03,1.02,.722]
  ].entries()){
    const top=e+h,start=e+(i?.088:.158),cap=top-(i?.264:.385),rim=cap-(i?.085:.134);
    if(m.near){
      courses(m,y,[[e-.015,b*1.195],[(e+start)/2,b*1.172,granite],
        [start,b,glint],[rim,b,i%2?granite:0xb1ab9e],[(rim+cap)/2,b*1.19,shadow],[cap,b*1.27,granite]],4,false);
      for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
        const size=b*.093;
        m.box((size-b)*.5,(b-size)*.5,size+.054,size+.054,y+start-.023,y+rim+.019,0xc5bfae);
        niche(m,b*.5+.026,y+start+.024,b*.723,rim-start-.043,!i);
      });
    }else courses(m,y,[[e-.012,b],[cap,b,granite]],4,false);
    graniteEave(m,y+cap,w,b*.951,top-cap,i?.133:.178);
    e=top;
  }
  if(m.near){
    courses(m,y,[[e-.013,.866],[8.17,.866,shadow],[8.211,.756,granite]]);
    courses(m,y,[[8.194,.71],[8.277,.72,glint],[8.423,.455,granite]],8);
    courses(m,y,[[8.406,.69],[8.57,1.122,shadow],[8.64,1.105,granite]],6);
  }else courses(m,y,[[e-.02,.743],[8.64,.975,granite]]);
}

// Hungguk retains one shaft and three roof stones. Six narrow traces on
// the base suggest the line breaks without inventing a readable text.
// https://encykorea.aks.ac.kr/Article/E0065966
function hungguk(m,y) {
  m.rect(0,0,2.08,2.08,y+2.61);
  if(!m.near){
    courses(m,y,[[-.19,2],[.96,2,granite],[.98,1.24,shadow],[1.65,1.21,granite],
      [1.705,1.83,shadow],[2.61,.81,granite]]);
    return;
  }
  hewn(m,0,0,2.08,2.08,y+.179,y+.179,.382,granite);
  courses(m,y,[[.157,1.73],[.77,1.73,granite],[.836,2,shadow],[.984,2,glint]]);
  courses(m,y,[[.953,1.425],[1.091,1.174,shadow],[1.598,1.174,granite],[1.665,1.337,shadow]],4,false);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    for(const u of [-.762,0,.762])if(u||i!==0)board(m,u,.904,y+.195,.144,.596,0xbcb9aa);
    board(m,-.491,.622,y+1.067,.14,.552,0xbdb6a8);
  });
  for(let i=0;i<6;i++)board(m,(i-2.5)*.06,.906,y+.311,.031,.362-(i===5?.084:0),shadow);
  for(const [a,b,w,t] of [[1.66,1.995,1.97,1.176],[1.957,2.334,1.701,1.043],[2.296,2.61,1.523,.731]])
    graniteEave(m,y+a,w,t,b-a,.106);
}

// A curling double ridge is shared by the small stone carvings.
// The tip is pulled into the centre, as on the garden's worn cloud reliefs.
function scroll(m,x,z,y,r,s=1) {
  const point=(t,d,u)=>[x+s*r*cos(t*7.53)*d,y+r*sin(t*7.53)*d,z+u];
  const count=r>.113?9:7;
  for(let i=0;i<count;i++){
    const a=i/count,b=(i+1)/count;
    m.face(point(a,1-a*.437,.017),point(b,1-b*.437,.017),
      point(b,.727-b*.361,-.031),point(a,.727-a*.361,-.031),i%3?glint:0xb7b3a6);
  }
}

// Wontong has a two-stone square foot, an octagonal drum, 16 upturned
// petals and small ridges midway along the eight main eaves. The top is
// damaged. The door, bat and paired guardians face the south.
// https://encykorea.aks.ac.kr/Article/E0071012
function wontong(m,y) {
  m.rect(0,0,1.605,1.605,y+2.39);
  if(!m.near){
    courses(m,y,[[-.32,1.48],[.69,1.18,granite],[.95,.88,shadow],[1.21,1.16,granite],
      [1.73,.881,granite],[1.91,1.47,shadow],[2.39,.31,glint]]);
    return;
  }
  for(const s of sides)hewn(m,s*.408,0,.78,1.572,y+.097,y+.097,.321,granite);
  courses(m,y,[[.087,1.337],[.24,1.337,granite],[.283,1.252,shadow],[.325,1.334,granite],
    [.566,1.252,granite],[.637,.87,shadow],[.71,.89,glint],[.76,.792,shadow],
    [.962,.81,granite],[.999,.993,shadow],[1.113,1.141,granite],[1.238,1.107,glint],
    [1.316,.907,shadow],[1.739,.889,granite],[1.793,1.12,shadow],[1.873,1.434,granite]],8,false);
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    boss(m,0,.677,y+.163,.194,.048,.016,shadow);
    scroll(m,-.078,.653,y+.437,.121,i%2?1:-1);
    boss(m,.116,.681,y+.455,.074,.075,.034,glint,6);
    board(m,.179,.466,y+1.282,.056,.461,glint);
    if(!i){
      board(m,0,.477,y+1.34,.237,.264,shadow);
      for(const s of sides){
        board(m,s*.062,.506,y+1.349,.09,.234,0xb4aea0);
        m.tri([0,y+1.67,.474],[s*.122,y+1.695,.463],[s*.052,y+1.618,.471],shadow);
      }
    }
    if(i===1||i===7){
      boss(m,0,.473,y+1.648,.069,.071,.049,glint,6);
      boss(m,0,.476,y+1.495,.119,.113,.051,glint,6);
      for(const s of sides)m.tri([0,y+1.537,.513],[s*.104,y+1.339,.475],[s*.023,y+1.355,.468],granite);
    }
    // Faceted underside and pointed corners of the thin roof.
    const end=(x,h,z)=>[x,y+h,z];
    const left=end(-.314,1.856,.72),right=end(.314,1.856,.72),edge=end(0,1.824,.754);
    const a=end(-.311,2.027,.718),b=end(.311,2.027,.718),mid=end(0,1.97,.754);
    const peak=end(0,2.067,.286);
    m.face(left,edge,mid,a,granite);
    m.face(edge,right,b,mid,granite);
    m.tri(a,mid,peak,glint);
    m.tri(mid,b,peak,granite);
    m.tri(a,peak,end(-.201,2.067,.202),granite);
    m.tri(b,peak,end(.201,2.067,.202),glint);
    m.tri(a,end(-.268,2.147,.68),end(-.174,2.016,.578),granite);
    m.tri(a,end(-.268,2.147,.68),end(-.171,2.009,.718),glint);
  });
  for(let i=0;i<16;i++)m.frame(0,0,PI*i/8,()=>{
    const u=[-.112,y+1.145,.563],v=[.112,y+1.145,.563],p=[0,y+1.134,.649];
    const t=[0,y+1.258,.578],l=[0,y+1.013,.476];
    m.tri(l,u,p,granite);m.tri(l,p,v,0xb9b4a8);
    m.tri(u,p,t,glint);m.tri(t,p,v,0xb2ad9f);
  });
  courses(m,y,[[2.033,.507],[2.086,.442,granite],[2.149,.498,glint],
    [2.174,.348,shadow],[2.245,.409,granite],[2.271,.294,shadow],[2.329,.329,glint],[2.39,.192,granite]],8);
}

// The opening is square and has a 1.56 m bed. Both the heavy inverted
// lotus on the foot and the raised petals above the shaft are carved.
// https://encykorea.aks.ac.kr/Article/E0001589
function kaeguk(m,y) {
  m.rect(0,0,1.764,1.764,y+4);
  courses(m,y,[[-.33,1.76],[.217,1.76,granite],[.479,.769,glint],
    [.591,.592,shadow],[1.869,.557,granite],[2.076,1.349,shadow],[2.249,1.56,glint]]);
  for(const x of sides)for(const z of sides){
    if(m.near)coursesAt(x*.637,z*.637);
    else m.ring(x*.637,z*.637,.18,.18,y+2.19,.18,.18,y+3.281,granite,4,null,PI/4);
  }
  function coursesAt(x,z) {
    m.frame(x,z,0,()=>courses(m,y,[[2.228,.3],[2.333,.232,glint],[3.175,.232,granite],[3.285,.325,shadow]],4,false));
  }
  if(m.near){
    for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
      for(let i=-3;i<=3;i++){
        const x=i*.222,z=i*.171;
        const v=[x,y+.235,.937],u=[.44*x,y+.473,.414],a=[x-.102,y+.238,.852],b=[x+.102,y+.238,.852];
        m.tri(a,v,u,granite);m.tri(u,v,b,glint);
        const r=[z,y+2.247,.824],t=[z*.61,y+2.011,.637];
        m.tri([z-.077,y+2.239,.766],r,t,granite);
        m.tri(t,r,[z+.077,y+2.239,.766],0xb8b4a4);
      }
      board(m,0,.914,y+.068,1.73,.043,shadow);
    });
    m.box(0,0,.72,.72,y+2.236,y+2.273,shadow);
    paving(m,0,0,.559,.559,y+3.263,shadow,1,0);
  }
  graniteEave(m,y+3.263,1.946,.566,.328,.124,0);
  courses(m,y,[[3.575,.355],[3.713,.425,granite],[3.845,.438,glint],[3.957,.298,granite],[4,.122,granite]],m.near?10:4);
}

// The turtle faces the garden path. The low shell, projected claws,
// rising stone neck and cloud scrolls follow the old photographs.
// https://encykorea.aks.ac.kr/Article/E0063466
function hyonhwaStele(m,y) {
  const t=y+.956,h=t+2.36;
  m.rect(0,0,2.066,2.159,h+.526);
  m.rect(0,1.294,.62,.58,y+1.051);
  if(!m.near){
    courses(m,y,[[-.26,1.977],[.49,1.7,shadow],[.96,1.25,granite]]);
    m.box(0,0,1.28,.297,t-.054,h,0x888780);
    courses(m,h,[[-.044,1.853,null,.743],[.51,2.12,granite,.98]]);
    return;
  }
  hewn(m,0,0,2.113,2.187,y+.085,y+.085,.385,granite);
  for(const s of sides)for(const f of sides)m.frame(.731*s,.695*f,(f<0?PI:0)-s*f*.186,()=>{
    m.ring(0,0,.249,.316,y+.047,.146,.207,y+.369,granite,6);
    for(let i=0;i<5;i++) {
      const x=(i-2)*.079;
      m.beam([x,y+.163,.19],[x*1.1,y+.111,.355],.074,0xbcb7a7);
    }
  });
  m.ring(0,0,.78,.915,y+.059,.964,1.033,y+.31,shadow,12,null);
  m.ring(0,0,.964,1.033,y+.31,.991,1.067,y+.388,granite,12,null);
  const scute=(i,r)=>[.991*cos(i*PI/6)*r,y+.838-.45*r*r,1.067*sin(i*PI/6)*r];
  for(let i=0;i<12;i++){
    const mid=scute(i+.5,.722),rim=[scute(i,1),scute(i+1,1),scute(i+1,.617),scute(i+.5,.512),scute(i,.617)];
    const c=mid.map((v,j)=>v+(j===1?.052:0));
    for(let j=0;j<rim.length;j++)m.tri(rim[j],c,rim[(j+1)%rim.length],j%2?granite:0xb9b6a8);
    m.tri(scute(i,0),rim[4],rim[3],granite);
    m.tri(scute(i,0),rim[2],rim[3],granite);
  }
  // The head is a separate short, weathered carving, not the long open
  // snout on the two later monuments across town.
  m.ring(0,1.084,.235,.231,y+.129,.21,.224,y+.68,granite,9,null);
  m.ring(0,1.211,.239,.283,y+.59,.283,.312,y+.891,0xb6b0a2,9,null);
  m.ring(0,1.211,.283,.312,y+.891,.146,.174,y+.986,granite,9);
  m.ring(0,1.418,.187,.173,y+.628,.192,.225,y+.816,granite,7);
  board(m,0,1.627,y+.699,.242,.053,0x79776b);
  for(const s of sides){
    m.frame(.233*s,1.296,-s*.886,()=>{
      boss(m,0,.021,y+.851,.094,.086,.045,shadow,8);
      boss(m,-s*.011,.068,y+.835,.056,.049,.035,glint,6);
    });
    boss(m,s*.086,1.61,y+.793,.043,.029,.025,shadow);
    m.beam([s*.135,y+.893,1.176],[s*.264,y+1.011,1.024],.117,granite);
  }
  courses(m,y,[[.594,1.513,null,.652],[.847,1.679,granite,.778],[.97,1.495,glint,.571]]);
  hewn(m,0,0,1.28,.293,h,h,2.36,0xb6b4aa);
  for(const s of sides)m.frame(0,0,s<0?PI:0,()=>{
    // Intentionally abstract vertical traces. The title and text are
    // not transcribed, and the number of grooves is an estimate.
    for(let i=-10;i<=10;i++) {
      const x=i*.049;
      board(m,x,.169,t+.174,.027,1.73+.083*cos(i*2.11),i%2?0x908c82:0x898980);
    }
    for(let i=-3;i<=3;i++)board(m,i*.108,.171,t+2.052,.049,.188,0x827e78);
    for(const f of sides) {
      const x=.541*f;
      m.face([x,t+.85,.189],[-x,t+2.286,.189],[-x,t+2.248,.189],[x,t+.811,.189],0x858278);
    }
    m.frame(.649,0,-PI/2,()=>{
      for(let i=0;i<7;i++)scroll(m,0,.009,t+.18+.328*i,.118,i%2?-1:1);
    });
  });
  courses(m,h,[[-.018,1.771,null,.759],[.144,1.938,shadow,.93],
    [.377,2.078,granite,1.034],[.443,1.931,glint,.944]]);
  for(const s of sides)m.frame(0,0,s<0?PI:0,()=>{
    for(let j=-3;j<=3;j++){
      const x=j*.274,v=h+.283+.057*cos(j*2);
      boss(m,x,.501,v,.217,.184,.107,j%2?shadow:granite,7);
      scroll(m,x,.594,v,.14,j%2?-1:1);
    }
    for(const e of sides) {
      const a=[e*.74,h+.364,.374],b=[e*1.047,h+.499,.539];
      m.beam(a,b,.142,granite);
      boss(m,e*.331,.418,h+.398,.186,.141,.124,granite,8);
    }
  });
  m.ring(0,0,.38,.297,h+.405,.175,.159,h+.615,granite,8);
}

// The stone dragons lie on the ground in front of the terrace, with the
// lower jaw curled under the raised snout. The two worn profiles differ.
function carving(m,x,z,y,s) {
  m.rect(x,z-.075,.745,1.643,y+.916);
  if(!m.near)return;
  paving(m,x,z,1.314,2.013,y+.058,0x9d8c77,1,TEX.paint);
  for(const f of sides)m.beam([x+f*.647,y+.086,z-.998],[x+f*.647,y+.086,z+.998],.088,granite);
  m.frame(x,z,0,()=>{
    const rows=[[-.884,.344,-.062,.103,.176,.18],[-.487,.361,-.042,.246,.337,.395],
      [-.201,.369,-.033,.396,.456,.592],[.122,.357,-.041,.365,.471,.736],
      [.359,.312,.018,.431,.529,.844],[.547,.263,.107,.453,.54,.786],
      [.706,.238,.204,.44,.61,.71],[.762,.185,.312,.419,.566,.62]];
    for(const f of sides){
      const profile=([v,w,base,lower,upper,head])=>{
        const p=(u,h)=>[u*f*w,y+h*(s===1?1:.923),v];
        return [p(0,base),p(.721,base),p(.97,lower*.772+base*.228),p(.939,lower),p(.509,lower),
          p(.509,upper),p(.929,upper),p(.982,upper*.4+head*.6),p(.738,head),p(0,head+.039)];
      };
      let prev;
      for(const row of rows){
        const next=profile(row);
        if(prev)for(let k=0;k<9;k++){
          const c=k===4?0x625f56:k===3||k===5?shadow:k===7?0xbfc0b4:granite;
          m.face(prev[k],prev[k+1],next[k+1],next[k],c);
        }
        prev=next;
      }
      for(const k of [0,1,2,4,6,7,8]){
        const p=prev[k],q=prev[k+1];
        if(k)m.tri(p,q,[0,p[1],p[2]],k===4?shadow:granite);
        if(k!==0&&k!==8)m.tri([0,p[1],p[2]],q,[0,q[1],q[2]],k===4?shadow:granite);
      }
      m.frame(.331*f,.022,-f*PI/2,()=>{
        for(const [u,h,r] of [[-.455,.177,.078],[-.274,.281,.094],[-.14,.119,.098],[.148,.195,.117],[.491,.291,.093]])
          scroll(m,-f*u,.019-Math.max(0,u)*.197,y+h,r,-f);
        const eye=s===1?.642:.614;
        boss(m,-f*.341,-.047,y+eye,.099,.096,.062,shadow,8);
        boss(m,-f*.332,-.009,y+eye,.061,.059,.046,granite,6);
      });
      m.beam([f*.175,y+.719,.302],[f*.262,y+.774,.069],.102,granite,5);
      m.frame(.252*f,.046,-f*PI/2,()=>{
        boss(m,-f*.034,.032,y+.662,.173,.108,.053,granite,8);
        scroll(m,-f*.023,.083,y+.665,.109,f);
      });
      boss(m,f*.104,.775,y+.589,.052,.04,.045,shadow,6);
    }
    m.ring(0,.701,.091,.096,y+.391,.092,.084,y+.606,0xbab6aa,7);
  });
}

function stoneGarden(m) {
  const y=1.2;
  purilPagoda(m,-105.8,38.3,y);
  m.frame(-93.2,15.9,0,()=>hungguk(m,y));
  m.frame(-103.1,-35.8,0,()=>hyonhwa(m,y));
  m.frame(-102.2,-29.5,0,()=>wontong(m,y));
  m.frame(-93.8,-21.3,-PI/2,()=>hyonhwaStele(m,y));
  m.frame(-64,43.2,0,()=>kaeguk(m,.09));
  // The local guide marks a small covered well west of the path. The
  // open post frame, pitch and masonry follow the schematic silhouette.
  m.frame(-113,-1.5,0,()=>{
    m.rect(0,0,2.15,2.15,y+.796);
    if(m.near) {
      for(const x of sides)for(const z of sides)timber(m,x*1.514,z*1.378,y,2.567,.121,.214);
      tie(m,3.028,2.756,y+2.551,1,.287);
      courses(m,y,[[-.458,1.997],[.539,2.082,granite],[.65,2.209,shadow],[.711,2.22,glint],
        [.774,2.091,granite],[.767,1.655,glint],[.121,1.622,shadow]],8,false);
      m.disc(0,0,.865,y+.114,y+.133,0x37464a,8);
    }else m.box(0,0,2,2,y-.54,y+.71,granite);
    roof(m,4.61,4.033,y+2.696,1.965,true);
  });
}

// A dark course of round tile ends over a narrow coping, with a horizontal
// stone band between the pale rubble and the rough lower retaining wall.
// The outer walls have a very different finish from the inner enclosures.
// Rounded fieldstones are prominent beside the museum gate. At Sungyang
// there is more pale plaster, partly obscured by the vine behind the marker.
function fieldstones(m,w,y,h,academy) {
  board(m,0,.236,y+.47,w,h-.48,0xdedbca);
  const tones=[0x6a6259,0x6a695c,0x817768,0x797260,0x7a715d];
  const rows=academy?2:4,count=Math.ceil(w/(academy?.558:.456));
  for(let j=0;j<rows;j++){
    const n=count+(j%2),step=w/n;
    for(let i=0;i<n;i++){
      const seed=i*1.796+j*5.72+w;
      const x=step*(i+.5+.039*cos(seed))-w*.5,dx=step*(.417+.035*cos(4*seed));
      const cy=y+.674+j*.27+.015*sin(seed),dy=.113+.009*cos(seed);
      const p=(u,v)=>[x+dx*u,cy+dy*v,.267];
      const a=p(-.985,.174),b=p(-.55+.192*cos(seed),.901),c=p(.481,1.01);
      const d=p(.991,-.061),e=p(.524+.1*sin(2*seed),-.94),f=p(-.68,-.815);
      const colour=tones[(i+j*j+i*j)%5];
      m.face(a,b,c,d,colour);
      m.face(d,e,f,a,tint(colour,.917));
    }
  }
}

function academyVine(m,y) {
  // The plant grows from the raised soil bed. Its leaves follow the same
  // winter visibility rule as the broad-leaved trees inside the compound.
  if(!m.near)return;
  for(const [x,w]of [[5.71,4.323],[9.31,2.8]]) {
    for(const s of sides) {
      const l=[x+s*.237,y+.076,32.744],k=[x+s*.57,y+.967,32.697];
      const t=[x+s*.129,y+1.82,32.736];
      m.beam(l,k,.046,0x5d503b);
      m.beam(k,t,.053,0x69573c);
      m.beam(k,[x+s*.986,y+1.543,32.679],.048,0x635744);
    }
    m.foliage(()=>{
      for(let i=0;i<14;i++){
        const u=x+w*((i+.5)/14-.5),h=1.659+.144*cos(i*1.911),lo=.549+.398*sin(i*.894);
        const a=[u-w/22,y+h,32.725],b=[u+w/23,y+h+.053,32.725];
        const d=[u-w/22,y+lo,32.738],e=[u+w/23,y+lo+.13,32.738];
        const c=i%3===1?0x475d2d:i%2?0x5d7537:0x4f6734;
        m.face(a,b,e,d,c);
        m.tri(d,e,[u+.043,y+lo-.197,32.769],tint(c,.857));
        for(let j=0;j<3;j++){
          const k=y+h-(h-lo)*j/3;
          const p=[u-.151,k,32.823],q=[u+.139,k+.063,32.848];
          m.tri(p,q,[u+.052,k-.224,32.917],tint(c,1.151-.071*j));
        }
      }
    });
  }
}

function fence(m,x,z,u,v,y,h=1.78,outer=false) {
  if(m.near)wall(m,x,z,u,v,y,h,outer);
  run(m,x,z,u,v,w=>{
    if(!m.near) {
      board(m,0,0,y-.94,w,h+.94,0xc1baab);
      m.face([-w/2,y+h,-.37],[w/2,y+h,-.37],[w/2,y+h,.37],[-w/2,y+h,.37],tile);
      return;
    }
    if(outer)fieldstones(m,w,y,h,outer==='academy');
    for(const f of sides) {
      const n=Math.ceil(w/2.57);
      for(let i=0;i<n;i++)panel(m,w*((i+.5)/n-.5),f*.391,y+h-.146,w/n,.167,'end',0xc9c5b8);
      board(m,0,f*.263,y+.392,w,.076,0xa29989);
      board(m,0,f*.299,y+.462,w,.061,0xc2b8a7);
    }
  });
}

// Small side gates in the museum walls, open to the paths through the
// grounds. Door hand and the exact returns are estimated from photographs.
function wicket(m,x,z,y,a) {
  m.frame(x,z,a,()=>{
    const w=2.87,side=w/2-.154;
    for(const s of sides){
      if(!m.near){
        board(m,s*side,0,y-.056,.373,2.736,wood);
        continue;
      }
      m.box(s*side,0,.202,1.07,y-.11,y+2.529,ivory);
      for(const f of sides){
        const p=s*side,v=f*.612;
        timber(m,p,v,y,2.58,.126,.182,wood);
        arm(m,p,v,y+2.592,f);
      }
      m.rect(s*side,0,.202,1.07,y+2.539);
      m.frame(s*(side-.175),-.479,s*PI/2,()=>{
        m.box(0,0,.995,.108,y+.033,y+2.29,red);
        m.rect(0,0,.995,.108,y+2.29);
        panel(m,0,.091,y+.043,s*.982,2.225,'gate',0xb9a8a3);
        for(const v of [.28,1.27,2.053])board(m,0,.124,y+v,.978,.073,wood);
        doorRing(m,-s*.392,.166,y+1.04,.091);
      });
    }
    if(m.near){
      // The sill stays below the step-up limit, with the mapped passage
      // clear between the folded doors.
      m.box(0,0,2*side,.347,y-.134,y+.067,stone);
      tie(m,w,1.24,y+2.579,2,.246);
      for(let i=-6;i<=6;i++)board(m,i*.172,.698,y+2.143,.081,.219,wood);
      m.box(0,.61,2*side,.117,y+2.086,y+2.164,wood);
    }
    roof(m,w+.792,2.675,y+2.718,1.098,false,'gate');
  });
}

function railEnds(m,x,z,y,w,d,h) {
  if(!m.near)return;
  for(const s of sides)m.frame(x+s*(w*.5+.103),z,0,()=>{
    m.rect(0,d/2,.233,d,y+h+.143);
    let last;
    for(let i=0;i<=7;i++){
      const v=i*d/7,t=y+.104+h*(1-i/7)**.702;
      const edge=[[-.145,t,v],[.145,t,v],[-.145,y-.055,v],[.145,y-.055,v]];
      if(last) {
        const [a,b,c,e]=last;
        m.face(a,b,edge[1],edge[0],i%2?granite:0xbdb7a7);
        m.face(c,a,edge[0],edge[2],shadow);
        m.face(e,b,edge[1],edge[3],base);
      }
      last=edge;
    }
    m.face(last[2],last[3],last[1],last[0],granite);
  });
}
function globe(m,x,z,y) {
  if(!m.near)return;
  m.rect(x,z,.303,.303,y+2.51);
  m.box(x,z,.315,.315,y-.062,y+.231,granite);
  m.beam([x,y+.19,z],[x,y+2.023,z],.082,0x66655e);
  m.ring(x,z,.054,.054,y+1.926,.127,.127,y+2.068,shadow,7,null);
  m.ring(x,z,.121,.121,y+2.037,.228,.228,y+2.226,0xc6cac1,8,null);
  m.ring(x,z,.228,.228,y+2.226,.194,.194,y+2.344,0xdce0d7,8,null);
  m.ring(x,z,.194,.194,y+2.344,.068,.068,y+2.441,0xecf1e8,8);
}

// The two monuments in fig. 23 flank the shrine on the upper terrace.
// Estimate the concealed faces from the visible flared cap and dark slab.
function scholarStele(m,x,z,y,s) {
  m.frame(x,z,-s*PI/2,()=>{
    m.rect(0,0,1.39,.837,y+2.429);
    if(!m.near) {
      m.box(0,0,.874,.372,y-.129,y+2.153,0x524f4a);
      return;
    }
    hewn(m,0,0,1.424,.856,y+.419,y+.419,.525,granite);
    courses(m,y,[[.395,1.091,null,.559],[.479,.936,shadow,.479],[.536,.933,granite,.442]]);
    const c=s<0?0x464745:0x55554e;
    hewn(m,0,0,.84,.388,y+2.074,y+2.074,1.585,c);
    for(const f of sides) {
      for(let i=-5;i<=5;i++){
        const x=i*.061;
        board(m,x,f*.216,y+.604,.026,1.287+.044*cos(i*1.68),0x807d6e);
      }
      m.frame(f*.448,0,-f*PI/2,()=>{
        for(let j=-1;j<=1;j++)board(m,j*.082,0,y+.589,.028,1.39,0x787569);
      });
    }
    courses(m,y,[[2.064,.904,null,.431],[2.136,1.122,shadow,.578],[2.195,1.247,granite,.683]],4,false);
    for(const f of sides) {
      const lip=t=>[t*.746,y+2.257+.092*t**4,f*.412],ridge=t=>[t*.409,y+2.43+.031*t*t,0];
      const bottom=t=>[t*.746,y+2.134+.091*t**4,f*.412];
      for(let i=0;i<4;i++) {
        const a=i/2-1,b=a+.5;
        m.face(lip(a),lip(b),ridge(b),ridge(a),0x939183);
        m.face(bottom(a),bottom(b),lip(b),lip(a),0x757366);
      }
      m.tri([f*.746,y+2.349,-.412],[f*.746,y+2.349,.412],ridge(f),base);
      m.beam(ridge(f),[f*.547,y+2.534,0],.091,shadow);
    }
    m.beam([-.411,y+2.448,0],[.411,y+2.448,0],.112,0x867f73);
  });
}

// Seasonal broad-leaved trees, with timber and roots kept separate from
// the deciduous crowns. Pines and clipped bushes retain their own foliage.
function crown(m,x,z,y,r,h,c,n=6) {
  const theta=x+2*z;
  function vertex(i,v,t) {
    const a=theta+2*i*PI/n+.51*v;
    const w=r*t*(1+.121*sin(3*a+x));
    return [x+w*cos(a),y+h*(v+.077*sin(4*a-z)),z+w*sin(a)*.949];
  }
  for(let i=0;i<n;i++){
    const a=vertex(i,.218,.741),b=vertex(i+1,.218,.741),u=vertex(i,.714,.868),v=vertex(i+1,.714,.868);
    m.tri([x,y,z],a,b,tint(c,.815));
    if(n>6){
      const p=vertex(i,.462,1.076),q=vertex(i+1,.462,1.076);
      m.face(a,b,q,p,tint(c,.93+.056*cos(i*2.11)));
      m.face(p,q,v,u,tint(c,1.034+sin(i*5+x)*.083));
    }else m.face(a,b,v,u,tint(c,1+sin(i*5+x)*.069));
    m.tri([x+r*.062,y+h,z],u,v,tint(c,1.078));
  }
}
function grove(m,x,z,y,h,c,kind='oak') {
  const old=kind==='ginkgo',droop=kind==='willow',pine=kind==='pine';
  const r=h*(old?.036:pine?.025:.029),wood=old?0x65533e:0x684f3e;
  m.ring(x,z,r*1.211,r*1.279,y-.49,r*.576,r*.563,y+h*.524,wood,m.near?8:3,null);
  m.rect(x,z,r*2.33,r*2.33,y+h*.544);
  if(!m.near){
    const tip=[x,y+h,z],root=[x,y+h*.327,z];
    const edge=i=>{
      const a=x+z+2*PI*i/5,d=h*(pine?.247:.32);
      return [x+d*cos(a),y+h*(pine?.486:.647),z+d*sin(a)];
    };
    const draw=()=>{
      if(old){
        crown(m,x,z,y+h*.267,h*.381,h*.71,c,6);
        for(const f of sides)crown(m,x+f*h*.253,z-f*h*.146,y+h*.412,h*.217,h*.425,tint(c,1+.075*f),4);
        return;
      }
      for(let i=0;i<5;i++){
        const a=edge(i),b=edge(i+1);
        m.tri(root,a,b,tint(c,.843));
        m.tri(a,b,tip,c);
      }
    };
    if(pine)draw();
    else m.foliage(draw);
    return;
  }
  if(old){
    // Raised round edging and flared roots at the ginkgo visitor marker.
    const radius=h>25?3.841:3.21;
    m.ring(x,z,radius,radius,y-.041,radius,radius,y+.166,base,26,null);
    m.ring(x,z,radius,radius,y+.166,radius-.26,radius-.26,y+.201,0xc1b398,26,null);
    m.ring(x,z,radius-.26,radius-.26,y+.201,radius-.26,radius-.26,y+.074,base,26,null);
    m.ring(x,z,radius-.224,radius-.224,y-.031,radius-.224,radius-.224,y+.08,0xa89173,24);
    for(let i=0;i<11;i++){
      const a=i*PI*2/11,L=1.62+.351*cos(i*2.173);
      const q=(f,t,v)=>[x+t*cos(f),y+v,z+t*sin(f)];
      const tip=q(a,r*.875,1.728+.56*sin(i*1.63)),mid=q(a,r*1.69,.446);
      const p=q(a,L+.544,.08),u=q(a-.252,r*1.113,.051),v=q(a+.252,r*1.113,.051);
      m.tri(u,p,mid,wood);m.tri(mid,p,v,0x70593e);
      m.tri(u,mid,tip,0x574633);m.tri(tip,mid,v,wood);
    }
  }
  const n=old?7:droop?5:4;
  for(let i=0;i<n;i++){
    const a=i*2.4+x*.71-z;
    const t=i?.281+.063*sin(a*3.1):.045;
    const u=x+h*t*cos(a),v=z+h*t*sin(a),w=y+h*(i?.572+.069*sin(2*a):.731);
    const root=[x,y+Math.max(2.025,h*(old?.166+.021*i:.236+.031*i)),z];
    const knee=[x+(u-x)*.544,y+h*(old?.303+.032*i:.403+.02*i),z+(v-z)*.527];
    const tip=[u,w+h*.061,v];
    m.beam(root,knee,r*(old?.895:.812),wood,4);
    m.beam(knee,tip,r*.54,0x645241,4);
    const end=[u+h*.063*cos(a+1.192),w+h*.061,v+h*.063*sin(a+1.192)];
    if(old||droop) {
      m.beam(knee,end,r*.325,wood);
      m.beam(end,[end[0]+h*.047*cos(a),w+h*.109,end[2]+h*.047*sin(a)],r*.178,wood);
    }
    const draw=()=>{
      const radius=h*(i?pine?.191:.192:.253),bottom=w-h*(droop?.216:.15);
      const high=i?pine?.301:(old?.357:.394):droop?.491:.419;
      crown(m,u,v,bottom,radius,h*high,tint(c,1+sin(a)*.084),old||droop?7:5);
      if(old){
        for(const f of sides){
          const j=a+f*1.042;
          const sx=end[0]+radius*.666*cos(j),sz=end[2]+radius*.666*sin(j);
          crown(m,sx,sz,w+h*(f<0?-.109:.042),radius*.61,h*(f<0?.242:.166),tint(c,.926+sin(i+f)*.079),5);
        }
      }
      if(droop)for(let j=0;j<3;j++){
        const alpha=a+j*.774,p=u+radius*.648*cos(alpha),q=v+radius*.648*sin(alpha);
        crown(m,p,q,Math.max(y+2.948,bottom-h*(.108+.063*cos(4*j+x))),radius*.542,h*.258,tint(c,.963),4);
      }
    };
    if(pine)draw();
    else m.foliage(draw);
  }
}
function hedge(m,x,z,y,r,h,c) {
  if(!m.near)return;
  crown(m,x,z,y-.139,r,h+.139,c,5);
  if(h>.438)m.rect(x,z,r*1.51,r*1.45,y+h);
}

function museumGrounds(m,y) {
  // The museum guide and photographs locate the old trees, stone seating
  // and the broad approach. Individual branches and borders are inferred.
  grove(m,-11.7,38,0,20,0x70873b,'ginkgo');
  grove(m,13.4,34.7,0,30,0x74833e,'ginkgo');
  grove(m,-8.6,69,0,13,0x688333);
  grove(m,14,67,0,12,0x63803b);
  grove(m,-15.7,57,0,9,0x69833a);
  grove(m,23.6,58,0,9.4,0x567640);
  grove(m,-4.389,88.121,-1.18,11.825,0x698c36,'willow');
  grove(m,14.273,87.294,-1.18,12.73,0x526b3c);
  grove(m,-16.43,83.94,-1.18,11.432,0x42633a);
  grove(m,23.411,84.319,-1.18,9.342,0x5b7046);
  grove(m,-15.3,-34.6,y,6.1,0x50663a,'pine');
  grove(m,17,-32.1,y,5.3,0x516935,'pine');
  grove(m,-19.4,-56.3,y,7.62,0x415f39,'pine');
  grove(m,20.86,-59.3,y,7.83,0x516637,'pine');

  // Woodland outlines w1097334114 and w1097334151-54 flank the walks.
  // The open sightline to each moved stone monument is intentional.
  for(const [x,z,h,base=1.2] of [
    [-95.5,30,7.63],[-109.6,23.2,10.29],[-115.4,12.8,12.815,1.28],[-114.8,-20,10.48],
    [-119,-32.49,14.21],[-96.5,-40.4,9.445],[-88.9,-11.84,7.181],[-80.15,5.5,11.291,1.01],
    [-81.2,30.2,8.76,.97],[-81,46.1,8.429,.59],[-107.05,46,8.824,1.15],[-106,-42,13.31,1.26]
  ])grove(m,x,z,base,h,z<0?0x506a3a:0x6b7e39,h<9?'pine':'oak');
  if(!m.near)return;
  // Clipped shrubs leave clear space at the western gate and along the
  // paver walk. They do not cover the bridge or the existing footways.
  for(const [x,z] of [[-36.722,54.37],[-37.127,57.56],[-36.57,47.44],[-36.374,44.092],[-96.854,41.913],
    [-99.196,35.451],[-98.642,-32.729],[-96.451,-26.561],[-95.318,-22.422],[-89.84,7.192],[-90.713,9.841],
    [-87.68,-24.43],[-96.782,18.62],[-101.16,7.332],[-110.377,-6.65],[-112.17,3.38],[-104.238,-25.426]])
    hedge(m,x,z,x<-49?1.183:-1.2,.724+.146*cos(x),.67+.192*sin(z),0x476331);
  for(const f of sides){
    const x=3.19+f*11.954;
    paving(m,x,88.105,7.51,3.74,-1.155,0x727f43,1,TEX.paint);
    m.beam([x-f*3.789,-1.135,86.197],[x-f*3.789,-1.135,90.017],.136,granite);
    for(let i=0;i<4;i++)hedge(m,x+f*(i-1.533)*1.644,86.852,-1.14,.773,.57+.149*cos(i),0x4d6533);
    for(let i=0;i<5;i++)hedge(m,3.181+f*(8.475+2.037*i),79.015,0,.993,.817+.17*sin(i),0x526837);
  }
  for(const [x,z] of [[-11.64,20.47],[13.69,20.03],[-21.01,-8.98],[13.591,-3.495],
    [26.847,-58.776],[-25.877,-60.054]])hedge(m,x,z,z>13?0:y,.893,.718,0x5b6a39);
}
function academyGrounds(m,first,second,third,upper) {
  grove(m,-10.2,27.2,first,10.7,0x536837);
  grove(m,11.64,28.6,first,8.68,0x47673a,'willow');
  grove(m,-11.26,-25.13,upper,7.49,0x607b41);
  grove(m,12.75,-28.34,upper,8.18,0x546840);
  grove(m,12.13,.184,third,7.628,0x4c6536,'pine');
  grove(m,-13.04,-1.731,third,6.428,0x56703e,'pine');
  if(!m.near)return;
  for(const s of sides){
    for(let i=0;i<3;i++){
      hedge(m,s*(8.455+i*1.782),35.734,-4.598,1.117,.924+.213*cos(2*i),0x536937);
      hedge(m,s*(7.911+i*1.674),23.753,first,.81,.631+.132*sin(i),0x596c39);
      hedge(m,s*(7.81+i*1.621),11.393,second,.721,.617+.234*cos(i+1.37),0x4b6334);
      hedge(m,s*(6.579-i*1.772),-11.682,upper,.836,.709+.137*sin(i),0x4e6033);
    }
    for(let j=0;j<4;j++){
      const z=-6.419-j*1.815,y=third+.8375*(j+1);
      hedge(m,s*(4.399+.83*sin(j)),z,y,.812,.431+.18*cos(j),0x51653a);
      hedge(m,s*(6.188+.933*cos(j)),z+.186,y,.687,.547+.16*sin(j),0x65733b);
      hedge(m,s*(13.11+.784*cos(j)),z-.205,y,.897,.683+.09*cos(j*2),0x4a6532);
    }
    for(const [x,z] of [[13.81,-27.014],[14.19,-29.197],[13.1,-24.127]])
      hedge(m,s*x,z,upper,.896,.851,0x536834);
  }
}

function serviceRoof(m,x,z,y,w,d,azimuth) {
  m.frame(x,z,azimuth*DEG,()=>{
    m.box(0,0,w-.94,d-1.06,y-.42,y+2.51,ivory);
    m.rect(0,0,w-.94,d-1.06,y+2.51);
    if(m.near){
      const n=Math.ceil(w/3.4),b=(w-.94)/n;
      for(const s of sides){
        for(let i=0;i<=n;i++)board(m,b*(i-n/2),s*(d/2-.472),y,.134,2.378,wood);
        board(m,0,s*(d/2-.423),y+2.238,w-.82,.214,wood);
        board(m,0,s*(d/2-.432),y+.155,w-.82,.132,wood);
        m.frame(s*w*.5,0,-s*PI/2,()=>{
          for(const v of [.156,1.2,2.29])board(m,0,-.419,y+v,d-.862,.128,wood);
          board(m,0,-.411,y,.118,2.431,wood);
        });
      }
      for(let i=0;i<n;i++)panel(m,b*(i-(n-1)/2),d/2-.5,y+.32,b*.62,1.82,'lattice');
    }
    roof(m,w,d,y+2.5,1.23,false,'annex');
  });
}
function serviceYard(m,y) {
  // Six mapped buildings. The first, fifth and sixth turn a corner.
  serviceRoof(m,-47,-13,y,15.4,5.54,-1.5);
  serviceRoof(m,-52.2,-7,y,8.5,4.86,88.5);
  serviceRoof(m,-50,-24.3,y,11.2,5.37,-88.2);
  serviceRoof(m,-37.4,-39.35,y,10.87,5.1,3.8);
  serviceRoof(m,-37.6,-46.5,y,8.9,3.4,1);
  serviceRoof(m,-49.78,-39.2,y,14,3.97,-88.3);
  serviceRoof(m,-46.9,-43.39,y,4.94,5.3,1.7);
  serviceRoof(m,-47.2,16.69,0,11.7,5.86,-1.4);
  serviceRoof(m,-50.6,19.47,0,3.2,4.8,88.6);
  serviceRoof(m,-43.1,20.4,0,5.4,3.44,88.6);
  fence(m,-55.7,-49,-55.7,-23,y);
  fence(m,-55.7,-20,-55.7,8,y);
  fence(m,-55.7,8,-55.7,28,0);
  fence(m,-55.7,28,-31.6,28,0);
  fence(m,-31,-49,-31,-19,y);
  fence(m,-31,-16,-31,8,y);
  stairs(m,-35,8.2,3,3.3,0,y,8);
}

export function songgyungwan(m) {
  const upper=1.48, shrine=upper+1.08, earth=0xc7bda6;
  // The three gates and the centre aisle gradually shift west going uphill.
  court(m,1.46,44.6,66.3,72.8,-1.62,0,earth);
  court(m,-43.68,18.12,24.1,19.84,-1.62,0,earth);
  court(m,-11.1,-30.4,89.2,77.2,-.75,upper,earth);
  run(m,1.1,10.56,3.1,81,w=>paving(m,0,0,w,2.37,.03,0x938f83));
  paving(m,1.1,10.56,38.25,1.96,.04);
  stairs(m,3.1,81,10.38,2.35,-1.19,0,7);
  for(const x of [1.35,4.85])m.beam([x,-1.04,83.35],[x,.15,81],.21,stone);
  m.frame(3.2,75.4,-1.9*DEG,()=>gate(m,0,0,0,10.34,4.07,'outer'));
  fence(m,-31.6,77.9,-1.98,77.65,0,1.78,'museum');
  fence(m,8.38,77.28,34.49,77,0,1.78,'museum');
  fence(m,34.49,77,34.49,8.2,0);
  fence(m,-31.56,77.9,-31.56,53,0);
  fence(m,-31.56,50,-31.56,8.2,0);
  m.frame(-31.69,51.5,PI/2,()=>stairs(m,0,0,2.7,2.7,-1.19,0,7));
  fence(m,33.23,8.2,33.23,-69,upper);
  fence(m,-55.7,-49,-48.6,-49,upper);
  fence(m,-48.6,-49,-48.6,-69,upper);
  fence(m,-48.6,-69,33.23,-69,upper);
  worldHeritage(m,-6.28,81.819,-1.19);
  plaque(m,-3.614,81.935,-1.19,'entrance');
  if(m.near){
    plaque(m,-8.5,41.66,0,'ginkgo');
    stoneSeats(m,-17.7,43.1);
    stoneSeats(m,18.6,43.12);
    paving(m,3.18,83.51,22.56,4.96,-1.166,0xbbb4a3,.413);
    paving(m,3.18,89.405,8.43,6.818,-1.166,0xb8b2a3,.439);
  }
  wicket(m,-31.56,51.5,0,PI/2);
  wing(m,28.5,27.15,88.2,0,29,5.48,9);
  wing(m,-25.9,29.8,-92.6,0,26.4,5.48,9);

  // Myongryun Hall. Three short flights meet the broad timber floor.
  for(const x of [-4.47,1.1,6.82])stairs(m,x,8.2,3.2,2.72,0,upper,8);
  for(const x of [-18,20.2])stairs(m,x,8.2,3.74,2.94,0,upper,8);
  paving(m,.88,1.1,20.72,13.84,upper+.035);
  court(m,0,0,19.87,9.97,upper,upper+.18,wood);
  hall(m,19.3,9.34,upper+.18,5,3.34,3.79,'lecture');
  wing(m,-19,-.1,0,upper,6.25,3.58,3);
  wing(m,18.05,-1.04,.1,upper,5.74,3.78,3);
  fence(m,-31,-13.7,-27.98,-13.7,upper);
  fence(m,-21.7,-13.7,-3.05,-13.7,upper);
  fence(m,4.05,-13.7,23,-13.7,upper);
  fence(m,29,-13.7,33.23,-13.7,upper);
  gate(m,.51,-13.65,upper,7.06,3.27,'inner');
  for(const f of sides){
    wing(m,f<0?-24.95:26.25,f<0?-30.65:-32.4,f<0?-89:91,upper,34.26,4.54,11);
    if(m.near){
      paving(m,.72+f*2.36,-32.04,2.62,15.28,upper+.02,0x9a994f,1,TEX.paint);
      paving(m,.72+f*10.92,-19.96,19.6,3.52,upper+.02,0x9a994f,1,TEX.paint);
      paving(m,.72+f*13.02,-39.68,15.44,1.86,upper+.04);
    }
  }
  paving(m,.72,-23.48,1.98,32.31,upper+.087,0x888678);
  paving(m,.72,-23.04,42.27,2.06,upper+.04,0xada796);

  // Taesong Hall. A granite terrace, two carved heads and paired side stairs.
  court(m,1.2,-51.6,22.25,19.1,upper,shrine,0xbab19f);
  for(const x of [-6.29,.72,8.05]){
    stairs(m,x,-42.05,2.27,2.42,upper,shrine,6,false);
    if(x===.72)railEnds(m,x,-42.05,upper,2.27,2.42,shrine-upper);
  }
  for(const f of sides){
    m.frame(1.2+f*11.125,-43.49,-f*PI/2,()=>stairs(m,0,0,2.15,2.1,upper,shrine,6,false));
    carving(m,.89+f*3.86,-38.4,upper,f);
    globe(m,1.2+f*10.91,-40.37,upper);
  }
  m.frame(1.2,-52.05,0,()=>{
    court(m,0,0,15.93,10.9,shrine,shrine+.16,stone);
    hall(m,14.69,9.75,shrine+.16,5,2.68,4.35,'temple');
  });
  m.frame(-38.96,-62.17,.4*DEG,()=>kyesong(m,upper));
  fence(m,-48.6,-51.5,-41.835,-51.5,upper);
  fence(m,-36.125,-51.5,-33.1,-51.5,upper);
  serviceYard(m,upper);
  gate(m,-38.98,-51.5,upper,5.63,1.976,'annex');
  wicket(m,-31,-17.5,upper,PI/2);
  wicket(m,-55.7,-21.5,upper,PI/2);
  m.frame(-55.7,-21.5,PI/2,()=>stairs(m,0,0,2.51,2.303,.752,upper,4));
  stoneGarden(m);
  museumGrounds(m,upper);
}

// Worn arrises are cut into the stone. The top stays on the surveyed slope
// between the two bearing beams, including on the companion footbridge.
function hewn(m,x,z,w,d,a,b,depth,c,bays=0) {
  const l=x-w/2, r=x+w/2, u=z-d/2, v=z+d/2;
  const q=.065+.009*sin(7*x+4*z);
  const p=[[l,u,a,q,0],[l,u,a,0,q],[l,v,a,0,-q],[l,v,a,q,0],
    [r,v,b,-q,0],[r,v,b,0,-q],[r,u,b,0,q],[r,u,b,-q,0]];
  const top=p.map(([i,j,y,dx,dz])=>[i+(dx||Math.sign(x-i)*.025),y,j+(dz||Math.sign(z-j)*.025)]);
  const edge=p.map(([i,j,y,dx,dz])=>[i+dx,y-.035,j+dz]);
  const toe=p.map(([i,j,y,dx,dz])=>[i+dx,y-depth,j+dz]);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    m.wall(toe[i],toe[j],edge[i],edge[j],tint(c,.78+.065*cos(i*7+x+z)),i%2&&bays?TEX.stone:0,bays);
    m.face(edge[i],edge[j],top[j],top[i],tint(c,.93));
  }
  for(let i=1;i<7;i++){
    m.tri(top[0],top[i],top[i+1],c);
    m.tri(toe[0],toe[i],toe[i+1],tint(c,.62));
  }
}

// Sonjuk and the pavilion use the same local swatches. Square cuts
// keep the rough grey pier shafts distinct from the pale polished turtle.
const sonjukPatch={
  dry:[4,4,126,111],damp:[132,4,252,111],pool:[4,117,126,188],
  blossom:[132,117,252,157],screen:[132,164,252,206],roundel:[172,164,212,206],
  ivory:[4,195,126,252],marble:[132,211,252,252]
};
function bridgeUV(key,u,v){
  const [l,t,r,b]=sonjukPatch[key];
  return [((l+(r-l)*u)/256-.009)/.982,1-((b+(t-b)*v)/256-.009)/.982];
}
function surface(m,a,b,c,d,key,color=white,flip=false) {
  const src=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>bridgeUV(key,flip?1-u:u,v));
  m.face(a,b,c,d,color,TEX.clock,src);
}

// Irregular exposed arrises, small chips in the soffit and a darker
// weathered foot. The top still follows the interpolated walking camber.
function bridgeStone(m,x,z,w,d,a,b,depth,col,key='dry',flag=false,belly=0,cut=0) {
  const l=x-w/2,r=x+w/2,u=z-d/2,v=z+d/2;
  const q=i=>cut+.062+.024*sin(x*8.15+z*5.4+i*1.28);
  const plan=[[l+q(0),u],[l,u+q(1)],[l,v-q(2)],[l+q(3),v],
    [r-q(4),v],[r,v-q(5)],[r,u+q(6)],[r-q(7),u]];
  const height=p=>a+(b-a)*(p[0]-l)/w;
  const ring=(inset,h,jitter)=>plan.map(([X,Z],i)=>{
    const point=[X+Math.sign(x-X)*inset,Z+Math.sign(z-Z)*inset];
    return [point[0],height(point)+h+jitter*sin(13*x+4*z+3.83*i),point[1]];
  });
  // Retain a common upper joint line and pull the lower edges back.
  // Otherwise the two vertical faces of adjacent flagstones coincide.
  const top=ring(.024,0,0),rim=flag?ring(0,-.029,.004):ring(0,-.047,.01);
  const edge=ring(flag?.028:0,.047-depth,.013),bottom=ring(flag?.052:.032,-depth,.018);
  const map=p=>bridgeUV(key,(p[0]-l)/w,(p[2]-u)/d);
  const crown=[x,(a+b)*.5,z];
  for(let i=0;i<8;i++){
    const j=(i+1)%8, k=.912+.061*cos(i+x+z);
    surface(m,rim[i],rim[j],top[j],top[i],key,tint(col,1.016));
    m.tri(top[i],top[j],crown,col,TEX.clock,[map(top[i]),map(top[j]),map(crown)]);
    const centre=[x,crown[1]-depth-belly,z];
    const side=(p,q,r,s)=>{
      surface(m,p,q,s,r,key,tint(col,k*.648));
      m.tri(p,q,centre,tint(col,.574));
    };
    if(belly&&(i===3||i===7)){
      // The original slabs are hewn thicker in the middle, beneath
      // the level upper face. The amount is inferred from the side view.
      // https://m.blog.naver.com/ahcoc2018/224375147595
      const mid=course=>course[i].map((p,n)=>(p+course[j][n])*.5-(n===1?belly:0));
      const p=mid(bottom),q=mid(edge);
      side(bottom[i],p,edge[i],q);
      side(p,bottom[j],q,edge[j]);
      surface(m,edge[i],q,rim[j],rim[i],key,tint(col,k));
      m.tri(q,edge[j],rim[j],tint(col,k),TEX.clock,
        [bridgeUV(key,.5,0),bridgeUV(key,1,0),bridgeUV(key,1,1)]);
    }else{
      side(bottom[i],bottom[j],edge[i],edge[j]);
      surface(m,edge[i],edge[j],rim[j],rim[i],key,tint(col,k),i%3===1);
    }
  }
}
function bridgePier(m,x,z,y,main) {
  const w=main?.408:.394,d=main?.443:.421;
  const sw=.034*sin(14.81*x+z*7.2);
  // The cap stones project slightly beyond the shafts. Below the
  // normal waterline the colour darkens appreciably.
  bridgeStone(m,x+sw,z,w,d,y,y+.017,y+.859,0xc9c4b9,'damp');
  bridgeStone(m,x,z,w+.022,d+.015,-.825,-.813,.312,0x7e8376,'damp');
}
function railStone(m,a,b) {
  run(m,a[0],a[2],b[0],b[2],w=>{
    const n=8;
    const profile=[[.095,.151],[.166,.151],[.207,.135],[w-.199,.132],[w-.163,.149],[w-.095,.15]];
    const pt=(s,i)=>{
      const [x,r]=profile[s],angle=(i+.5)*PI/4;
      const y=a[1]+(b[1]-a[1])*x/w;
      return [x-w/2,y+r*sin(angle),r*cos(angle)];
    };
    for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
      const colour=j===3?tint(0xe1dfda,.99+.05*cos(i+5*w)):j%2?0xc4c0b9:0xe4decf;
      surface(m,pt(j-1,i),pt(j,i),pt(j,i+1),pt(j-1,i+1),i===5?'damp':'dry',colour,i%2===1);
    }
    m.rect(0,0,w,.26,Math.max(a[1],b[1])+.13);
  });
}


// Nomination fig. 29 records four uneven bays, a short apron, and ten
// posts. The number and widths of the slabs change at each transverse beam.
// https://encykorea.aks.ac.kr/Article/E0028936
function graniteBridge(m) {
  const xs=[-4.175,-2.6,-.73,1.44,3.27,4.175];
  const ys=[0,.073,.17,.115,.046,0];
  const joints=[
    [0,.45,.82,1.22,1.46,1.94,2.41,2.76,3.36],
    [0,.5,.97,1.43,1.92,2.39,2.81,3.36],
    [0,.54,1.11,1.63,2.12,2.72,3.36],
    [0,.5,.86,1.36,1.82,2.41,2.87,3.36],
    [0,.5,.84,1.3,1.66,2.1,2.55,2.84,3.36]
  ];
  // Five narrow lines of stone can be counted on the adjacent deck
  // in the west-bank photograph. Its width and joints are estimates.
  const flank=[
    [0,.471,.855,1.176,1.611,1.98],
    [0,.442,.816,1.161,1.58,1.98],
    [0,.382,.766,1.142,1.543,1.98],
    [0,.409,.843,1.167,1.562,1.98],
    [0,.433,.864,1.225,1.615,1.98]
  ];
  function span(i,z,cuts,camber) {
    const a=xs[i],b=xs[i+1],u=ys[i]*camber,v=ys[i+1]*camber;
    const main=camber===1, w=cuts.at(-1);
    // Follow the camber with steps of at most 28 mm, keeping the original
    // landings while widening the usable stone path by 5 cm per side.
    const n=Math.max(1,Math.ceil(Math.abs(v-u)/.028));
    for(let k=0;k<n;k++){
      const t=(k+.5)/n;
      m.tread(a+(b-a)*t,z,(b-a)/n,w,u+(v-u)*t);
    }
    for(let j=1;j<cuts.length;j++){
      const l=cuts[j-1],r=cuts[j],wave=sin(i*21+j*5);
      const c=tint(main?0xe0dfd6:0xe9e7df,.976+wave*.053);
      bridgeStone(m,(a+b)/2,z+(r+l-w)/2,b-a,r-l,u,v,(main?.324:.264)+.024*wave,c,'dry',true,
        main?.041+.037*(b-a)/2.17:0);
    }
    // The slab edges roll away at the corners. Carry the recessed
    // bedding right to both edges of the cambered walking strip.
    const l=z-w/2+.012,r=z+w/2-.012;
    m.face([a,u-.041,l],[b,v-.041,l],[b,v-.041,r],[a,u-.041,r],0x787469);
    m.box(a,z,.18,w-.12,u-.25,u-.15,0x6a665f);
    if(i===xs.length-2)m.box(b,z,.18,w-.12,v-.25,v-.15,0x6a665f);
    if(!i){
      for(const side of sides){
        const e=side*4.108;
        bridgeStone(m,e,z,.343,w+.044,-.243,-.243,.319,0xb3ad9e,'damp');
      }
      return;
    }
    const h=u-(main?.29:.24);
    bridgeStone(m,a,z,.481,w+.126,h,h,.254,0xdbd3c3,'damp');
    for(const off of main?[-1.28,0,1.28]:[-.59,.59]){
      const p=a+.032*cos(i+off);
      bridgePier(m,p,z+off,h-.206,main);
    }
  }
  if(m.near){
    for(let i=0;i<5;i++){
      span(i,0,joints[i],1);
      span(i,3.17,flank[i],.72);
    }
  }else{
    m.box(0,0,8.35,3.36,-.32,.08,stone);
    m.box(0,3.17,8.35,1.98,-.29,.04,stone);
  }

  function pier(x,z,y){
    const w=.601+.053*cos(x*5), d=.567+.046*sin(z+x);
    const h=y+(Math.abs(x)>3?.47:.35);
    if(!m.near){
      m.box(x,z,.344,.344,.07,h+.812,stone);
      return [x,h+.15,z];
    }
    bridgeStone(m,x,z,w,d,h,h,h-y+.061,0xe7e3d7,'damp');
    bridgeStone(m,x,z,.337,.341,h+.303,h+.303,.333,0xf4f3ed);
    const t=h+.302;
    const rings=[[0,.148],[.317,.144],[.35,.151],[.395,.151],[.469,.136],[.531,.085],[.549,.037]];
    const at=(i,k)=>{
      const [v,r]=rings[k],a=PI*(i+.5)/4;
      return [x+r*cos(a),t+v,z+r*sin(a)];
    };
    for(let i=0;i<8;i++){
      for(let k=1;k<rings.length;k++){
        surface(m,at(i,k-1),at(i+1,k-1),at(i+1,k),at(i,k),k===3?'damp':'dry',k===3?0xc9c4b9:0xe5e6df);
      }
      m.tri(at(i,6),at(i+1,6),[x,t+.55,z],0xc7c4bb);
    }
    m.rect(x,z,w,d,t+.54);
    return [x,h+.15,z];
  }
  const rows=[
    [[-3.64,-1.23,.02],[-.86,-1.23,.16],[1.78,-1.19,.1],[3.46,-1.2,.03]],
    [[-3.48,1.2,.03],[-.84,1.2,.16],[1.56,1.2,.11],[3.26,1.2,.04]]
  ].map(row=>row.map(p=>pier(...p)));
  function rail(a,b){
    if(m.near)railStone(m,a,b);
    else m.beam(a,b,.248,0xaaa8a1,4);
  }
  for(const row of rows)for(let i=0;i<3;i++)rail(row[i],row[i+1]);
  for(const i of [0,3]){
    const p=rows[0][i],q=rows[1][i],r=pier((p[0]+q[0])*.5,0,.03);
    rail(p,r);rail(r,q);
  }
}
// On the east bank the smaller stele shelter has two stone steps,
// a pair of half-height stone bases and a screen of narrow red slats.
function pavilion(m,x,z,y) {
  m.frame(x,z,0,()=>{
    const h=y+.293, t=y+2.404;
    m.rect(0,0,2.06,1.674,t);
    if(!m.near){
      m.box(0,0,2.022,1.576,y-.089,t,0x81352a);
      board(m,0,.828,h,1.177,1.883,0x42322c);
    }else{
      m.box(0,0,2.171,1.671,y-.116,h,base,TEX.stone);
      stairs(m,0,.836,1.673,.829,y,h,2,false);
      marker(m,0,0,h,1.622,.644,0x73685b,.108);
      m.box(0,-.797,2.019,.147,h-.026,t-.171,red);
      m.box(0,-.808,1.916,.221,h+.031,t-.659,ivory);
      m.box(0,.741,1.839,.134,h+.031,h+.162,0x933a29);
      for(const s of sides){
        m.box(s*.924,0,.184,1.482,h-.05,t-.029,red);
        m.box(s*.966,0,.154,1.4,h+.046,t-.742,ivory);
        m.box(s*.927,.722,.468,.452,h-.087,h+.279,stone);
        m.ring(s*.927,.722,.19,.19,h+.196,.164,.164,h+1.188,0xc9c6b9,8,null);
        m.ring(s*.927,.722,.158,.158,h+1.136,.137,.137,t,red,8,null);
        arm(m,s*.927,.722,t-.206,1);
        for(let i=0;i<5;i++){
          const u=(.394+i*.083)*s;
          board(m,u,.794,h+.143,.046,1.704,red);
        }
        for(const v of [.938,1.721])m.box(.567*s,.785,.382,.092,h+v,h+v+.073,red);
      }
    }
    if(m.near)tie(m,1.87,1.54,t-.077,1,.236);
    roof(m,2.92,2.62,t,.89);
  });
}


// A shallow ridge follows the surface under it. The two outer edges
// return into the parent carving, including at the tight inner curls.
function raisedLine(m,path,w,at) {
  let last;
  for(let i=0;i<path.length;i++){
    const [u,v]=path[i],a=path[i-1]||path[i],b=path[i+1]||path[i];
    const dx=b[0]-a[0],dz=b[1]-a[1],r=w/Math.hypot(dx,dz);
    const p=(k,h)=>at(u+k*dz*r,v-k*dx*r,h);
    const row=[p(-1,-.026),p(-.376,.026),p(.376,.037),p(1,-.029)];
    if(last)for(let k=0;k<3;k++)
      m.face(last[k],row[k],row[k+1],last[k+1],[0xb3aea4,0xd6d2ca,0x9d9a94][k]);
    last=row;
  }
}

function hookedFoot(m,y) {
  m.ring(0,0,.348,.423,y+.237,.282,.355,y+.541,0xbbb7ae,8);
  // Four broad toes turn down over the lip of the support stone.
  for(let k=0;k<4;k++){
    const x=(k-1.5)*.127;
    let last;
    for(const [z,h,r] of [[.148,.473,.121],[.434,.424,.104],[.573,.404,.099],
                          [.649,.351,.093],[.672,.208,.072]]){
      const u=x*(.91+z*.304),v=z-Math.abs(x)*.134;
      const a=(dx,dz,t)=>[u+dx*r,y+h+t*r,v+dz*r];
      const row=[a(-.57,-.31,-1),a(-.464,0,-.143),a(.064,.06,.027),
        a(.463,.02,-.131),a(.559,-.31,-1)];
      if(last)for(let i=0;i<4;i++)
        m.face(last[i],row[i],row[i+1],last[i+1],i===1?0xd0cabe:i===2?0xc7c3ba:0x908b81);
      last=row;
    }
    m.tri(last[0],last[1],last[2],0xb4ada1);
    m.tri(last[0],last[2],last[4],0xaaa498);
    m.tri(last[2],last[3],last[4],0xb8b5af);
  }
}

// Broad nested plates on the nearer turtle in figure 28, tighter
// hexagons on the other. Assignment to north and south is inferred.
function turtleShell(m,y,north) {
  const n=north?8:10, grey=0xbdbbb3, shade=0x92918b;
  bridgeStone(m,0,0,2.58,3.45,y+.158,y+.158,.193,0xe2e0dc,'ivory',false,0,.322);
  bridgeStone(m,0,0,2.36,3.2,y+.26,y+.26,.164,0xf1f2ef,'ivory',false,0,.211);
  for(const e of sides)for(const f of sides){
    m.frame(.74*e,1.04*f,(f<0?PI:0)-e*f*.233,()=>hookedFoot(m,y));
  }
  m.ring(0,0,1.061,1.32,y+.255,1.149,1.42,y+.49,shade,2*n,null);
  m.ring(0,0,1.149,1.42,y+.49,1.206,1.537,y+.56,0x777771,2*n,null);
  // Divider cuts at the thick, almost level lip of the shell.
  for(let i=0;i<2*n;i++){
    const rim=(k,h)=>{
      const a=PI*(i+k)/n,r=h?.972:1;
      return [1.206*r*cos(a),y+(h?.69:.56),1.537*r*sin(a)];
    };
    surface(m,rim(.074,0),rim(1,0),rim(1,1),rim(.074,1),'ivory',0xd9d8d6);
    m.face(rim(0,0),rim(.074,0),rim(.074,1),rim(0,1),shade);
  }
  const cap=(x,z,h=0)=>[x,y+1.29-.6*((x/1.17)**2+(z/1.49)**2)+h,z];
  const spot=(i,r)=>cap(1.17*r*cos(PI*i/n),1.49*r*sin(PI*i/n));
  const bands=north?[[.094,-.021,shade],[.194,.01,grey],[.32,0,0xa8a49d]]:
                    [[.124,-.026,shade],[.218,.009,grey],[.301,-.009,0x9f9d98],[.408,.009,grey]];
  for(let i=0;i<2*n;i+=2){
    const mid=spot(i+1,.618),a=north?.356:.399,b=north?.925:.804;
    const rim=[spot(i,a),spot(i+1,.241),spot(i+2,a),spot(i+2,b),spot(i+1,1),spot(i,b)];
    for(const [l,j] of [[0,i],[2,i+2]]){
      m.tri(spot(i,0),rim[l],rim[1],grey);
      m.tri(spot(j,1),rim[5-l],rim[4],0xaca99f);
    }
    if(north){
      rim.splice(3,0,spot(i+2,.639));
      rim.push(spot(i,.639));
    }
    let outer=rim;
    for(const [k,h,c] of bands){
      const inner=rim.map(([x,,z])=>cap(x+(mid[0]-x)*k,z+(mid[2]-z)*k,h));
      for(let j=0;j<rim.length;j++){
        const next=(j+1)%rim.length;
        m.face(outer[j],outer[next],inner[next],inner[j],c);
      }
      outer=inner;
    }
    const uv=p=>bridgeUV('ivory',.5+.39*p[0],.5+.322*p[2]);
    for(let j=0;j<rim.length;j++){
      const p=outer[j],q=outer[(j+1)%rim.length];
      m.tri(p,q,mid,0xdddeda,TEX.clock,[uv(p),uv(q),uv(mid)]);
    }
  }
  // Lobed collar under the shaft. The raised curls turn back into
  // the plates, most visible from the low side of the open doors.
  for(const e of sides)for(const f of sides){
    const point=(u,v,d)=>cap(e*u,f*v,d+.022);
    const path=[[.115,.302],[.138,.513],[.239,.577],[.353,.519],[.474,.594],
      [.601,.574],[.702,.466],[.699,.358],[.578,.298],[.494,.359],[.555,.449]];
    raisedLine(m,path,.05,point);
    raisedLine(m,[[.514,.032],[.722,.087],[.767,.178],[.713,.267],[.635,.241]],.057,point);
  }
}

// Cross sections run from the collar to the upturned snout. The mouth
// recess is cut into the same contour as the lips and the rounded cheeks.
function turtleHead(m,y,north) {
  const pale=0xc4c1b7, grey=0xaeaca3, shade=0x96948a;
  const rise=z=>(north?.04:.17)*(z-1.2);
  let prev;
  for(let i=0;i<6;i++)for(const cut of [0,1]){
    const z=1.11+i*.105+.043*cut,h=.68+.044*i+.011*cut,r=.463-.019*i;
    const loop=Array.from({length:12},(_,j)=>[cos(PI*j/6)*(r-.018*cut),y+h+rise(z)+sin(PI*j/6)*(.371-.019*cut),z]);
    if(prev)for(let k=0;k<12;k++)m.face(prev[k],prev[(k+1)%12],loop[(k+1)%12],loop[k],cut?shade:grey);
    else for(let k=1;k<11;k++)m.tri(loop[0],loop[k],loop[k+1],grey);
    prev=loop;
  }
  // Distance, half width, brow, upper lip, lower lip, chin.
  const profile=[
    [1.49,.35,1.207,.877,.851,.55],[1.66,.38,1.336,.866,.839,.541],
    [1.78,.414,1.408,.884,.817,.538],[1.93,.396,1.402,.932,.788,.576],
    [2.05,.38,1.363,.976,.779,.574],[2.21,.351,1.36,1.076,.819,.641],
    [2.36,.289,1.421,1.125,.89,.681],[2.47,.207,1.418,1.163,.965,.759],
    [2.523,.164,1.342,1.216,1.027,.836]
  ];
  function sample(z){
    let i=1;
    while(i<profile.length-1 && profile[i][0]<z)i++;
    const a=profile[i-1],b=profile[i],u=(z-a[0])/(b[0]-a[0]);
    return a.map((v,j)=>v+(b[j]-v)*u);
  }
  // A single domed muzzle, a rounded chin and the back of the
  // mouth between the inward-pointing front teeth.
  const top=y+rise(2.327),lip=y+rise(2.521);
  m.ring(0,2.307,.202,.226,top+1.256,.167,.183,top+1.394,grey,9,null);
  m.ring(0,2.307,.167,.183,top+1.394,.073,.096,top+(north?1.476:1.45),pale,9);
  m.ring(0,2.493,.134,.062,lip+.876,.162,.081,lip+.968,grey,8);
  m.ring(0,2.53,.135,.069,lip+1.013,.119,.073,lip+1.124,0xc2b8ae,8,null);
  m.ring(0,2.53,.119,.073,lip+1.124,.093,.052,lip+1.166,0xb3aa9d,8);
  for(const e of sides){
    function section([z,w,t,a,b,h]){
      const p=(u,v)=>[e*u*w,y+v+rise(z),z];
      return [p(0,t),p(.52,t-.18*(t-a)),p(.797,a+.57*(t-a)),p(.976,a+.19*(t-a)),p(1,a),
        p(.834,a),p(.834,b),p(.981,b),p(.94,b-.24*(b-h)),p(.676,h+.19*(b-h)),p(0,h)];
    }
    let last=section(profile[0]);
    for(const row of profile.slice(1)){
      const next=section(row);
      for(let j=0;j<10;j++){
        const c=j===5?0x817d73:j===4||j===6?shade:j===3||j===7?pale:grey;
        m.face(last[j],last[j+1],next[j+1],next[j],c);
      }
      last=next;
    }
    for(const j of [0,1,2,3,5,7,8,9]){
      const p=last[j],q=last[j+1],c=j===5?0x817d73:grey;
      if(j)m.tri(p,q,[0,p[1],p[2]],c);
      if(j!==9)m.tri([0,p[1],p[2]],q,[0,q[1],q[2]],c);
    }
    // Beads carved along the inner lip and a scroll surrounding each eye.
    for(let i=0;i<6;i++){
      const [z,w,,a,b]=sample(1.928+i*.084);
      const h=y+rise(z);
      for(const s of sides){
        const v=s>0?h+a:h+b;
        const p=[e*w*.976,v-s*.069,z-.021],q=[e*w*.976,v-s*.069,z+.021];
        const left=[e*w*.99,v+s*.014,z-.034],right=[e*w*.99,v+s*.014,z+.034];
        const back=[e*w*.78,v+s*.015,z];
        m.face(left,right,q,p,pale);
        m.tri(p,left,back,grey);
        m.tri(q,right,back,grey);
        m.tri(p,q,back,grey);
      }
    }
    let edge;
    for(const [r,d,c] of [[1,-.058,grey],[.841,.023,grey],[.661,.068,pale],[.473,.033,grey],[.302,.088,shade]]){
      const loop=Array.from({length:10},(_,i)=>{
        const a=i*PI/5,z=1.948+r*(.171*cos(a)-.046),v=1.136+r*(.201*sin(a)+.044);
        const [,w,t,h]=sample(z),f=(v-h)/(t-h);
        const x=w*(f<.57?.98-.32*f:1.215-.735*f)+d;
        return [e*x,y+v+rise(z),z];
      });
      if(edge)for(let i=0;i<10;i++)m.face(loop[i],loop[(i+1)%10],edge[(i+1)%10],edge[i],c);
      edge=loop;
    }
    const eye=[e*.392,y+1.138+rise(1.942),1.942];
    for(let j=0;j<10;j++)m.tri(eye,edge[j],edge[(j+1)%10],0xa49f96);
    // A rounded ridge grows from the corner of the lip into the cheek.
    // The returning curve over the eye is shorter on the flatter head.
    function cheek(z,v,d){
      const [,w,t,a,b,h]=sample(z),f=(v-a)/(t-a);
      const u=v<b?Math.min(1,(b-v)/(b-h)):0;
      const x=w*(u>0?.981-.19*u-.31*u*u:f<.19?1-.024*f/.19:
        f<.57?.976-.179*(f-.19)/.38:f<.82?.797-.277*(f-.57)/.25:.52-.44*(f-.82)/.18);
      return [e*(x+d),y+v+rise(z),z];
    }
    raisedLine(m,[[2.041,.847],[1.956,.797],[1.86,.759],[1.772,.784],
      [1.748,.863],[1.812,.933],[1.865,.882]],.045,cheek);
    const dz=north?-.027:.003;
    raisedLine(m,[[1.757,1.095],[1.738,1.191],[1.78,1.29+dz],
      [1.897,1.276+dz],[2.009,1.234+dz],[2.057,1.151],[2.028,1.082]],.048,cheek);
    // Rounded lips continue across the tip. Separate small beads leave
    // the narrow mouth recess visible between them at an oblique angle.
    for(const s of sides){
      let row;
      for(const [x,z] of [[0,2.548],[.159,2.541],[.222,2.479],[.292,2.36],
          [.357,2.209],[.39,2.036],[.404,1.917],[.393,1.805]]){
        const [,w,,a,b]=sample(Math.min(z,2.523)),v=s>0?a:b;
        const point=(k,h)=>[e*x*(1+k*.092),y+v+rise(z)+s*h,z+k*.033*Math.max(0,1-x/.262)];
        const next=[point(-1,.03),point(.36,.007),point(.705,.057),point(-1.44,.123)];
        if(row)for(let j=0;j<3;j++)
          m.face(row[j],next[j],next[j+1],row[j+1],j===0?shade:j===1?pale:grey);
        row=next;
      }
      for(const x of [.043,.125,.191]){
        const end=x>.18,z0=end?2.481:2.522;
        const h=y+rise(z0)+(s===1?end?1.184:1.218:end?.982:1.028);
        const tooth=(u,v,z)=>[e*(x+(end?(u+z)*.707:u)),h+s*v,z0+(end?(z-u)*.707:z)];
        const a=tooth(-.031,.022,.041),b=tooth(.031,.022,.041);
        const p=tooth(-.024,-.057,.025),q=tooth(.024,-.057,.025),t=tooth(0,-.037,-.033);
        m.face(a,b,q,p,pale);
        m.tri(a,p,t,grey);
        m.tri(b,t,q,grey);
        m.tri(t,p,q,shade);
      }
    }
    // The apertures are much smaller than the rolling upper lip.
    let nose;
    for(const [r,z,v,c] of [[1,2.419,1.356,grey],[.949,2.488,1.34,pale],
           [.742,2.527,1.327,grey],[.392,2.578,1.339,pale]]){
      const loop=Array.from({length:6},(_,i)=>{
        const u=cos(i*PI/3),t=sin(i*PI/3);
        return [e*(.094+.089*r*u),y+v+rise(z)+.084*r*t,z+r*.021*t];
      });
      if(nose)for(let j=0;j<6;j++)m.face(nose[j],nose[(j+1)%6],loop[(j+1)%6],loop[j],c);
      nose=loop;
    }
    const core=[.094*e,y+1.339+rise(2.532),2.536];
    for(let i=0;i<6;i++)m.tri(core,nose[i],nose[(i+1)%6],0x918779);
    // The southern head has additional curls behind the eyes.
    if(!north){
      raisedLine(m,[[2.072,1.124],[2.076,1.191],[1.956,1.33],[1.813,1.364],
        [1.7,1.233],[1.605,1.14],[1.593,1.021],[1.724,1.005]],.048,cheek);
      const leaf=(u,v,w)=>[e*u,y+v+rise(w),w];
      const v=leaf(.402,1.168,1.705),u=leaf(.464,1.257,1.452);
      const a=leaf(.24,1.113,1.463),b=leaf(.331,.968,1.566),p=leaf(.289,1.24,1.829);
      m.face(a,b,v,p,shade);
      m.tri(p,u,v,pale);m.tri(u,b,v,grey);m.tri(p,u,a,shade);
    }
  }
}
function steleCap(m,t) {
  // Short gabled caps with lifted tips. The four carved dragons under
  // each roof are interpreted in low relief. No inscription is transcribed.
  const grey=0xb3b0a7,pale=0xd1cbbe;
  m.box(0,0,1.17,.69,t,t+.1,pale);
  for(const e of sides)for(const f of sides) {
    function edge(r) {
      const lift=.127*r**3, x=e*.996*r;
      return [[x,t+.054,.293*f],[x,t+.177+lift,.606*f],[x,t+.278+lift,.606*f],
              [x,t+.517+lift,0]];
    }
    const stop=edge(1);
    let a=edge(0);
    for(const r of [.56,.84,1]){
      const b=edge(r);
      if(f===1)m.beam(a[3],b[3],.078,pale);
      for(let j=0;j<3;j++)m.face(a[j],a[j+1],b[j+1],b[j],[grey,pale,grey][j]);
      a=b;
    }
    m.face([e*.58,t+.054,.293*f],stop[0],[e*.996,t+.054,0],[e*.58,t+.054,0],grey);
    m.tri([e*.996,t+.054,0],stop[0],stop[1],grey);
    m.tri([e*.996,t+.054,0],stop[1],stop[3],pale);
    m.tri(stop[1],stop[2],stop[3],pale);
    // The coiled bodies follow the soffit as it turns upward at each corner.
    function relief(x,z,cut=.024){
      return [e*x,t+.054+(.123+.127*x**3)*(z-.293)/.313-cut,f*z];
    }
    const spine=[[.228,.35],[.292,.47],[.39,.512],[.514,.499],[.576,.402],[.628,.354],[.736,.391],[.797,.497]];
    for(let i=1;i<spine.length;i++)
      m.beam(relief(...spine[i-1]),relief(...spine[i]),.089,pale,6);
    for(const [x,z] of [[.339,.487],[.561,.422],[.707,.386]])
      m.beam(relief(x,z),relief(x+.082,z+.088,.048),.051,grey);
    m.ring(e*.827,f*.507,.105,.084,t+.096,.085,.09,t+.208,pale,7);
    m.ring(e*.887,f*.561,.061,.072,t+.096,.078,.075,t+.164,grey,6);
    m.beam(relief(.789,.493,.068),relief(.658,.559,.045),.053,grey);
    m.beam(relief(.838,.489,.068),relief(.909,.416,.037),.055,pale);
  }
}
function tortoise(m,x,y,h) {
  m.frame(x,0,0,()=>{
    const t=y+1.3+h;
    m.rect(0,0,2.58,3.45,t+.66);
    m.rect(0,2.147,.852,.916,y+1.71);
    if(!m.near){
      m.box(0,0,.94,.48,y+1.3,t,0x343637);
      m.box(0,0,2.46,3.4,y,y+.24,stone);
      m.ring(0,0,1.17,1.51,y+.24,.49,.51,y+1.3,stone,8);
      m.beam([0,y+.68,1],[0,y+1.17,2.41],.69,stone);
      m.box(0,0,1.93,1.17,t,t+.28,stone);
      for(const e of sides)
        m.face([-1,t+.24,.59*e],[1,t+.24,.59*e],[1,t+.59,0],[-1,t+.59,0],stone);
      return;
    }
    const north=x>0;
    turtleShell(m,y,north);
    turtleHead(m,y,north);
    bridgeStone(m,0,0,1.125,.784,y+1.3,y+1.3,.197,0xd8d8d5,'ivory',false,0,.092);
    for(const e of sides){
      const lo=y+1.269,hi=t+.029;
      surface(m,[-.47,lo,e*.24],[.47,lo,e*.24],[.47,hi,e*.24],[-.47,hi,e*.24],'marble');
      surface(m,[e*.47,lo,-.24],[e*.47,lo,.24],[e*.47,hi,.24],[e*.47,hi,-.24],'marble',0xcecfce);
    }
    for(const e of sides){
      // Faint marks suggest the worn vertical lettering on the marble.
      for(let i=-3;i<=3;i++)for(let j=0;j<17;j++) {
        const v=sin(34*i+17*j+5*i*j+e+(north?1:6));
        if(v<-.48)continue;
        const a=t-.28-j*(h-.42)/17,u=i*.108+.013*v,w=.048+.012*v;
        m.face([u-w/2,a,e*.26],[u+w/2,a,e*.26],[u+w*.38,a+.062-.021*v,e*.26],[u-w*.4,a+.072,e*.26],v>.55?0x736656:0x534e46);
      }
    }
    steleCap(m,t);
  });
}
// Archive photographs show pairs of folding doors directly in front
// of each turtle. The timber jambs sit just inside the main posts.
// Keep the threshold behind the visitor landing and close the gallery.
function memorialScreen(m,floor,front,w,side=false) {
  const y=h=>floor+h;
  const timberRed=0x904335, barRed=0x83372c;
  function cross(a,b,z,h,t,d=.124,col=barRed){
    m.box((a+b)*.5,z,b-a,d,y(h),y(t),col);
  }
  function slats(a,b,h,t,n){
    for(let i=0;i<n;i++){
      const x=a+(b-a)*(i+.5)/n;
      m.face([x-.031,y(h),.025],[x+.031,y(h),.025],[x+.031,y(t),.025],[x-.031,y(t),.025],timberRed);
      m.face([x,y(h),-.035],[x,y(h),.037],[x,y(t),.037],[x,y(t),-.035],0x642f24);
    }
  }
  function ribbon(a,b,z,h,t,key) {
    surface(m,[a,y(h),z],[b,y(h),z],[b,y(t),z],[a,y(t),z],key);
  }
  function panels(a,b){
    cross(a,b,0,-.096,.567,.19,ivory);
    const n=Math.max(1,Math.ceil((b-a)/1.59));
    for(let i=0;i<n;i++)for(const s of sides)
      panel(m,a+(b-a)*(i+.5)/n,.126*s,y(.062),(b-a)/n,.434,'wall');
    slats(a+.029,b-.029,.535,5.419,Math.round((b-a)/.193));
    for(const h of [.54,1.786,3.053,4.317,5.231])cross(a,b,0,h,h+.109);
  }
  const bay=w/(side?2:4);
  if(!front){
    for(let i=0;i<(side?2:4);i++){
      const a=-w/2+i*bay;
      panels(a+.11,a+bay-.11);
    }
    return;
  }

  const opening=2.358;
  for(const e of sides){
    const x=e*bay*.5,a=x-opening*.5,b=x+opening*.5;
    panels(e*bay*1.5-bay*.5+.11,e*bay*1.5+bay*.5-.11);
    // Seven octagonal lights over each central doorway. Only the two
    // inner bays open. The outer bays retain their brick aprons.
    cross(a,b,0,-.039,.239,.198,base);
    cross(a,b,0,.202,.407,.238,wood);
    cross(a,b,0,3.033,3.203,.234);
    cross(a,b,0,3.425,3.583,.201);
    for(let j=0;j<7;j++){
      const u=a+j*opening/7,v=u+opening/7;
      ribbon(u,v,.087,3.168,3.447,'roundel');
    }
    slats(a,b,3.552,5.413,13);
    for(const h of [4.022,4.391,5.11])cross(a,b,0,h,h+.09);
    for(const f of sides){
      const u=x+f*opening*.5;
      m.box(u,0,.119,.176,y(.161),y(5.392),barRed);
      const p=[u,.128],q=[u-.518*f,.349],r=[u-.247*f,-.086];
      for(const [from,to] of [[p,q],[q,r]]){
        run(m,...from,...to,width=>{
          const l=-width/2,h=width/2;
          for(const i of sides)m.box((h-.037)*i,0,.072,.083,y(.419),y(3.013),red);
          slats(l+.06,h-.06,1.013,2.968,3);
          board(m,0,0,y(.452),width-.097,.605,wood);
          for(const z of [-.049,.049])panel(m,0,z,y(.504),width-.128,.459,'floor',0xac8371);
          for(const z of [-.04,.054])ribbon(l+.023,h-.023,z,1.887,2.104,'screen');
          for(const i of [1.023,1.837,2.064,2.912])cross(l,h,0,i,i+.091,.098);
        });
      }
      m.rect(u-f*.255,.174,.587,.402,y(3.021));
    }
  }
}

function memorialFraming(m,t,w,d){
  // Heavy cross beams support the open rafter beds. The projecting
  // painted brackets leave both stone caps clear in the middle bays.
  for(const s of sides){
    const z=s*d/2;
    for(let i=-2;i<=2;i++){
      const x=i*w/4,h=t-.171;
      arm(m,x,z,h,s,true);
      const a=x-.262,b=x+.262,v=z+s*.929;
      const panelAt=(u,y)=>[u,y,v];
      surface(m,panelAt(a,h-.333),panelAt(b,h-.333),panelAt(b,h-.042),panelAt(a,h-.042),'blossom');
      m.box(x,z+s*.244,.546,.597,h-.391,h-.069,jade);
    }
    for(const x of [-4.331,-1.418,1.418,4.331]){
      const a=z-.367*s,b=z+.267*s;
      m.beam([x-.297,t-.577,a],[x,t-.223,b],.123,jade);
      m.beam([x+.297,t-.577,a],[x,t-.223,b],.123,jade);
    }
    m.frame(s*w/2,0,-s*PI*.5,()=>{
      paintedTie(m,-d/2-.065,d/2+.065,.028,t,.45,.205);
      for(const i of [-2.26,0,2.26])arm(m,i,0,t-.169,1);
    });
    m.beam([-4.95,t+.348,s*2.148],[4.95,t+.348,s*2.148],.223,jade,6);
  }
  for(const x of [-w/4,0,w/4]){
    m.box(x,0,.31,d+.477,t-.518,t-.105,wood);
    for(const s of sides){
      const u=x+s*.189;
      for(let i=-2;i<2;i++){
        const a=i*1.399,b=a+1.399;
        surface(m,[u,t-.49,a],[u,t-.49,b],[u,t-.164,b],[u,t-.164,a],'blossom');
      }
      m.beam([x,t-.094,s*2.607],[x,t+1.89,0],.149,0x376358,6);
    }
    m.beam([x,t-.16,0],[x,t+1.893,0],.233,red,6);
  }
  m.beam([-5.12,t+1.913,0],[5.12,t+1.913,0],.238,wood,7);
}

function pairOfStelae(m) {
  // Four bays by two, 11.41 by 5.25 m. Even spacing between the post
  // centres is an estimate from the frontal views of the open screens.
  // https://m.blog.naver.com/ahcoc2018/224376330830
  const floor=2.61,posts=5.98,t=floor+posts,w=11.41,d=5.25;
  court(m,0,0,12,7.77,1.67,floor,0xb6ab93);
  tortoise(m,w/8,floor,3.17);
  tortoise(m,-w/8,floor,3.58);
  for(const s of sides){
    const x=s*w/2,z=s*d/2;
    for(const i of m.near?[-2,-1,0,1,2]:[-2,0,2])post(m,i*w/4,z,floor-.063,posts+.063,.21,.69);
    m.rect(0,z,w,.22,t);
    m.rect(x,0,.2,d,t);
    if(m.near){
      timber(m,x,0,floor,posts,.206,.624);
      m.frame(0,z,s>0?0:PI,()=>memorialScreen(m,floor,s>0,w));
      m.frame(x,0,-s*PI*.5,()=>memorialScreen(m,floor,false,d,true));
    }else{
      m.box(0,z,w,.18,floor,floor+.51,ivory);
      m.box(x,0,.19,d,floor,floor+.51,ivory);
    }
  }
  tie(m,w,d,t,4,.55);
  if(m.near)memorialFraming(m,t,w,d);
  roof(m,14.91,9.72,t+(m.near?.098:.19),2.62,true,'academy');
  stairs(m,0,3.885,4.6,1.9,1.79,floor,5);
}

// A quiet shallow channel. The bypass casts a narrow band of shade;
// a second darker band follows the tree line on the eastern bank.
function stream(m) {
  if(!m.near){
    m.face([-4.21,-.89,-17.76],[-4.21,-.89,17.7],[4.21,-.89,17.7],[4.21,-.89,-17.76],0x506f68);
    return;
  }
  const rows=[-17.76,-14.3,-10.74,-7.2,-3.61,-1.77,.03,1.75,2.16,4.17,6.71,10.4,13.87,17.7];
  for(let i=1;i<rows.length;i++){
    const u=rows[i-1],v=rows[i];
    for(let j=0;j<4;j++){
      const pt=(k,z)=>[-4.21+k*2.105,-.89,z];
      const deep=Math.abs((u+v)/2)<1.79||u>2&&v<4.21;
      const colour=deep?0x9eaea9:j===3?0xc8dacb:0xf8fbff;
      surface(m,pt(j,u),pt(j+1,u),pt(j+1,v),pt(j,v),'pool',colour,(i+j)%2===0);
    }
  }
  // Incomplete wavelets keep the two narrow bands under the bridge open.
  for(let i=0;i<26;i++){
    const x=3.33*sin(i*6.7),z=(i%2?-1:1)*(4.84+12.42*Math.abs(cos(i*3.51)));
    const radius=.172+.062*cos(i*2.9);
    const wave=(j,r)=>[x+r*cos(.47*j+i),-.862,z+r*.68*sin(.47*j+i)];
    for(let j=0;j<4;j++)
      m.face(wave(j,radius),wave(j+1,radius),wave(j+1,radius+.043),wave(j,radius+.043),i%3===1?0x7c8e80:0x3c554e);
  }
}
function streamWall(m,s,lo,hi) {
  // The two banks differ. Squared pale blocks edge the pavement,
  // while the far retaining wall has small round white finials.
  m.frame(4.173*s,0,s*PI/2,()=>{
    const a=s>0?lo:-hi,b=s>0?hi:-lo;
    const raised=s<0?.173:0;
    for(let i=0;i<3;i++){
      const h=[-.565,-.246,-.021+raised][i],y=[-.939,-.548,-.231][i];
      for(let u=a,j=0;u<b-.035;j++){
        const q=.5+.5*sin(i*8.31+u*9.23);
        const len=j===0&&i%2?.464:.783+.348*q;
        const x=b-u<len+.307?b:u+len;
        const z=.093+.038*q;
        const l=[u+.011,y,z],r=[x-.014,y,z],p=[u+.039,h,z-.013],t=[x-.03,h,z-.013];
        const back=p=>[p[0],p[1],-.017];
        const col=tint(i===0?0x808c7c:0xe1ddcc,.845+.153*q);
        surface(m,l,r,t,p,'damp',col);
        surface(m,back(l),l,p,back(p),'damp',tint(col,.68));
        surface(m,r,back(r),back(t),t,'damp',tint(col,.73));
        surface(m,p,t,back(t),back(p),'damp',col);
        u=x;
      }
    }
    for(let i=0,n=Math.ceil((b-a)/1.27);i<n;i++){
      const w=(b-a)/n,x=a+(i+.5)*w;
      m.box(x,-.121,w-.021,.28,raised-.112,raised+.094,tint(0x918d81,.95+.09*sin(i*2.7)));
      if(s<0)m.box(x,-.121,.202,.211,raised+.054,raised+.207,0xeeeae0);
      else{
        m.ring(x,-.114,.05,.05,.09,.074,.074,.149,0xd2cfc4,6,null);
        m.ring(x,-.114,.074,.074,.149,.038,.038,.209,0xf6f6e8,6);
      }
    }
  });
}

// Two low steps, visible at each end of the west-bank path. The exact
// riser heights are inferred. The original bridge landings stay level.
function bankSteps(m,s) {
  const start=s>0?4.288:-1.861, end=s*18.54;
  for(let i=0;i<2;i++){
    const h=i?.174:.097;
    const a=start+s*.357*i, b=i?end:start+s*.357;
    const x=-7.18,l=-10.123,r=-4.237,w=r-l,z=(a+b)/2,d=Math.abs(b-a);
    m.tread(x,z,w,d,h);
    const p=(x,h,t)=>[x,h,t];
    const cap=(u,v,y,t)=>surface(m,p(u,y,t),p(v,y,t),p(v,h,t),p(u,h,t),'dry',0xd2cbb9);
    cap(l,r,i?.097:.019,a);
    if(i)cap(l,r,.019,b);
    for(const q of [l,r])surface(m,p(q,.019,a),p(q,.019,b),p(q,h,b),p(q,h,a),'dry',0xb9b098);
    if(i)paving(m,x,z,w,d,h,0xc5bfae,.588);
    else for(let n=0;n<5;n++){
      const u=l+n*w/5,v=u+w/5;
      surface(m,p(u,h,a),p(v,h,a),p(v,h,b),p(u,h,b),'dry',tint(0xe2d8c6,.966+.054*cos(n)));
    }
  }
}


// The west bank is paved. On the opposite bank and across the road,
// only exposed soil changes colour with the season.
function memorialLawn(m,x,z,w,d,bottom,y,color) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  const p=[[l,y,a],[r,y,a],[r,y,b],[l,y,b]];
  const low=([u,,v])=>[u,bottom,v];
  for(let i=0;i<4;i++){
    const u=p[i],v=p[(i+1)%4];
    m.wall(low(u),low(v),u,v,base,m.near?TEX.stone:0,(i%2?d:w)/1.05,(y-bottom)/.48);
  }
  m.turf(()=>m.face(...p,color));
  m.tread(x,z,w,d,y);
}

function clippedPine(m,x,z,y,h,bank) {
  const r=bank?.143:.117;
  m.rect(x,z,r*2,r*2,y+h*.81);
  if(!m.near){
    if(bank){
      m.ring(x,z,1.21,1.17,y+h*.673,.67,.679,y+h,0x395332,4);
      for(const s of sides)m.tri([x-r,y,z],[x+r,y,z],[x+s*.13,y+h*.868,z],wood);
    }
    return;
  }
  const trunk=bank?-.242:.238;
  const a=[x,y-.071,z],b=[x+trunk,y+h*.4,z-.126];
  m.beam(a,b,r*1.91,0x5d4e3d,5);
  for(let i=0;i<5;i++){
    const f=2.397*i+z,u=x+.141+cos(f)*(i?.913:.132),v=z+sin(f)*(i?.524:.051);
    const t=y+h*(i?.732+.067*sin(f):.927);
    const col=tint(bank?0x415c31:0x3d552f,1+.131*sin(1.87*i+x));
    const mid=[u*.462+b[0]*.538,t-.316,v*.72+z*.28];
    m.beam(b,mid,r*.881,0x5a4b39,5);
    m.beam(mid,[u,t,v],r*.61,0x64523b);
    m.ring(u,v,.359,.304,t-.279,1.02,.803,t,col,6,null,f);
    m.ring(u,v,1.02,.803,t,.588,.472,t+.385,tint(col,1.123),6,tint(col,1.18),f);
  }
}

// A narrow grass bed surrounds the low basin. The spreading plants
// above the lip and the planting strip are visible from the west bank.
function planting(m,x,z,w,d) {
  m.turf(()=>{
    const edge=(i,k,t)=>[x+w*k*cos(i*PI/8),t,z+d*k*sin(i*PI/8)];
    for(let i=0;i<16;i++){
      const a=edge(i,1,.065),b=edge(i+1,1,.065);
      m.tri(a,b,[x,.067,z],tint(0x7f8f47,1+.046*sin(i*7.7)));
      m.face(a,b,edge(i+1,1.066,.004),edge(i,1.066,.004),0xb8b39a);
    }
  });
}

// The stone basin near the far end of the bridge is visible in the
// west-bank photograph. Its stem is obscured by one of the posts.
function stoneBasin(m,x,z) {
  m.frame(x,z,0,()=>{
    m.rect(0,0,1.132,1.132,1.285);
    if(!m.near){
      m.ring(0,0,.193,.193,-.071,.222,.222,1.033,stone,4,null);
      m.ring(0,0,.234,.234,.968,.608,.608,1.273,stone,4);
      return;
    }
    bridgeStone(m,0,0,.785,.785,.144,.144,.221,0xe6e3d4);
    planting(m,0,0,1.477,1.249);
    m.foliage(()=>{
      for(let i=0;i<7;i++){
        const a=i*2.39,r=i?.438:0,h=1.316+.092*sin(i*4.38);
        const col=i%2?0x849837:0x6d8538;
        m.ring(r*cos(a),r*sin(a),.127,.114,1.135,.258,.226,h,col,5,tint(col,1.2));
      }
    });
    const out=[[.331,.108],[.296,.241],[.163,.354],[.174,.833],[.303,.957],
      [.557,1.085],[.613,1.234],[.628,1.279],[.541,1.289],[.432,1.113]];
    const point=(i,j)=>{
      const [r,y]=out[j],a=i*PI/6;
      return [r*cos(a),y,r*sin(a)];
    };
    for(let i=0;i<12;i++){
      for(let j=1;j<out.length;j++){
        const col=j<4||j===6||j===9?0xc2beaf:0xe5e6de;
        surface(m,point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j),'dry',col);
      }
      m.tri(point(i,9),point(i+1,9),[0,1.083,0],0x68634c);
    }
  });
}

function gardenTree(m,x,z,y,h,c,deciduous=false) {
  const r=h*.032,bark=deciduous?0x6b5943:0x5f4d3b;
  const foliage=draw=>deciduous?m.foliage(draw):draw();
  m.rect(x,z,r*2,r*2,y+h*.54);
  if(!m.near){
    m.ring(x,z,r,r,y-.47,r*.47,r*.47,y+h*.74,bark,4,null);
    if(deciduous)for(const e of sides)
      m.tri([x-r,y+h*.32,z],[x+r,y+h*.41,z],[x+e*h*.241,y+h*.741,z+e*h*.109],bark);
    foliage(()=>{
      m.ring(x,z,h*.186,h*.187,y+h*.456,h*.31,h*.297,y+h*.652,c,4,null);
      if(deciduous)m.ring(x,z,h*.31,h*.297,y+h*.652,h*.116,h*.105,y+h*.982,tint(c,1.06),4,null);
      for(let i=0;i<4;i++){
        const p=a=>deciduous?[x+h*.116*cos(a),y+h*.982,z+h*.105*sin(a)]:
          [x+h*.31*cos(a),y+h*.652,z+h*.297*sin(a)];
        m.tri(p(i*PI/2),p((i+1)*PI/2),[x,y+h, z],c);
      }
    });
    return;
  }
  // The old tree grows directly behind the east parapet. Preserve a
  // woody silhouette in winter, including the forks below its canopy.
  const shift=.072*sin(3.01*x+z),lean=deciduous?.156:.079;
  const trunk=[[0,-.35,0,1.46],[.046,.265,.017,1.03],[shift,2.07,-.036,.84],
    [lean,h*.467,.103,.649],[-.132,h*.654,.003,.443],[.136,h*.826,-.119,.192]];
  const point=(i,j)=>{
    const [u,v,w,k]=trunk[j],a=i*PI/3;
    return [x+u+r*k*cos(a),y+v,z+w+r*k*sin(a)];
  };
  for(let i=0;i<6;i++){
    for(let j=1;j<trunk.length;j++){
      const col=tint(bark,.88+.136*cos(i*2.247));
      m.face(point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j),col);
    }
    const a=i*PI/3;
    m.tri(point(i,1),point(i+1,1),[x+.67*cos(a+.52),y-.013,z+.68*sin(a+.52)],bark);
  }
  for(let j=0;j<(deciduous?7:5);j++){
    const a=x*2.7+z+j*2.394,spread=j?h*(deciduous?.229:.163):0;
    const t=y+h*(j?.634+.081*cos(x+j*3.7):.826);
    const u=x+cos(a)*spread,v=z+sin(a)*spread;
    if(j){
      const b=[x+.131,y+h*(.403+.024*(j%4)),z+.063];
      const fork=[x+(u-x)*.528,t-h*.119,z+(v-z)*.6];
      m.beam(b,fork,r*.562,bark,5);
      m.beam(fork,[u,t,v],r*.384,bark);
      if(deciduous){
        const tip=[u-.541*sin(a),t+h*.111,v+.511*cos(a)];
        m.beam(fork,tip,r*.239,bark);
        m.tri(tip,[u,t+.283,v],[u+h*.128*cos(a),t+h*.188,v+h*.116*sin(a)],bark);
      }
    }
    const wide=h*(deciduous?.193:.165)*(1+.061*cos(x+j));
    const col=tint(c,.938+.103*sin(3.89*j+x));
    foliage(()=>{
      const drop=wide*(deciduous?.725:.512),rise=wide*(deciduous?.791:1.078);
      const l=u+.064*sin(a),q=v+.084*cos(a);
      m.ring(l,q,wide,wide*.936,t,wide*.521,wide*.484,t+rise*.679,tint(col,1.092),6,null,a);
      for(let i=0;i<6;i++){
        const p=(i,k,r)=>[l+cos(a+i*PI/3)*k,t+r,q+sin(a+i*PI/3)*k*(r?.929:.936)];
        m.tri(p(i,wide*.521,rise*.679),p(i+1,wide*.521,rise*.679),[u,t+rise,v],tint(col,1.157));
        m.tri(p(i,wide,0),p(i+1,wide,0),[l,t-drop-.114,q],tint(col,.912));
      }
    });
  }
}


export function sonjuk(m) {
  // The channel sits below the 10 m terrain mesh. Both granite aprons
  // restore the banks, leaving an uninterrupted road to the west.
  court(m,-7.17,0,5.99,38,-2.85,0,0xb6ad95);
  court(m,-10.84,0,1.35,38,-1.41,-.1,stone);
  memorialLawn(m,13.13,0,17.91,38,-2.84,0,0x9c9c6a);
  paving(m,-7.1,0,5.73,37.94,.023,0xc7c3b5);
  paving(m,8.7,-1.177,9,14.243,.023,0xb8b4a3);
  if(m.near){
    paving(m,11.671,-13.575,3.014,10.548,.024,0xb4b09f);
    run(m,8.1,6.155,5.96,18.316,w=>paving(m,0,0,w,1.996,.023,0xb4b09f));
    planting(m,6.316,-3.484,.882,.748);
  }
  paving(m,17.57,-.51,8.6,11.04,.034,0xbab29c);
  stream(m);
  for(const f of sides){
    if(m.near){
      streamWall(m,f,-17.78,-1.823);
      streamWall(m,f,4.263,17.78);
      if(f<0)for(const s of sides)bankSteps(m,s);
    }
    // The openings stop at the actual slab edges. The narrow slot between
    // the two decks must not drop walkers through the 10 m terrain mesh.
    m.rect(0,f<0?-9.85:11.615,8.34,f<0?16.34:14.91,.79);
  }
  m.rect(0,1.93,8.34,.5,.79);
  graniteBridge(m);

  pavilion(m,11.65,-8.57,0);
  pavilion(m,20.33,-8.48,0);
  for(const [x,z,h] of [[13.1,-6.68,1.26],[10.12,-6.7,1.4],[8.49,-7.3,1.37],[5.99,-7.2,1.14]])
    marker(m,x,z,0,h,.51);
  marker(m,7.3,-7.18,0,1.52,.62,0xb0938a);
  panel(m,7.3,-7.012,.2,.61,1.28,'bridge');
  stoneBasin(m,12.2,.1);
  clippedPine(m,6.41,-11.181,0,4.631,true);
  clippedPine(m,6.191,7.435,0,3.749,true);
  gardenTree(m,6.316,-3.484,0,9.79,0x637539,true);
  gardenTree(m,15.45,-6.34,0,8.7,0x53683c,true);
  gardenTree(m,20.33,7.1,0,7.4,0x49613b);
  gardenTree(m,9.957,10.57,0,6.47,0x3d5832);
  gardenTree(m,8.554,-15.331,0,8.63,0x355037);
  gardenTree(m,16.963,11.796,0,8.414,0x5e713d,true);
  if(m.near)for(let i=0;i<6;i++){
    const z=-8.514-i*1.631,h=.719+.145*cos(4.222*i);
    m.ring(6.528,z,.772,.817,-.046,.853,.873,h*.561,0x455331,6,null);
    m.ring(6.528,z,.853,.873,h*.561,.574,.59,h,0x546638,6);
    m.rect(6.528,z,1.29,1.443,h);
  }

  m.frame(-54,-2.1,4.5*DEG,()=>{
    const y=1.79;
    memorialLawn(m,0,0,37,26,-.16,y,0x98975a);
    paving(m,1,0,32,3.18,y+.026,0xc1b9a3);
    for(const s of sides){
      wall(m,-18,s*12.5,15,s*12.5,y);
      wall(m,15,s*12.5,15,s*4.17,y);
      for(let i=0;i<3;i++)
        gardenTree(m,-13+i*11,9.66*s,y,6.76+cos(i)*1.5,0x526936,i===1);
      if(m.near)for(let i=0;i<7;i++){
        const x=-4+i*2.26,z=2.54*s,h=.894+.054*sin(i*4.04+s);
        m.ring(x,z,.61,.59,y-.089,.85,.801,y+.399,0x475932,8,null);
        m.ring(x,z,.85,.801,y+.399,.707,.693,y+h-.197,0x526736,8,null);
        m.ring(x,z,.707,.693,y+h-.197,.338,.309,y+h,0x5c713d,8);
        m.rect(x,z,1.347,1.288,y+h);
      }
    }
    wall(m,-18,-12.5,-18,12.5,y);
    m.frame(15,0,-PI/2,()=>gate(m,0,0,y,8.2,4.05));
    m.frame(-9.18,.43,-PI/2,()=>{
      pairOfStelae(m);
      if(m.near)for(const s of sides)clippedPine(m,s*4.966,5.36,y,2.602+.24*s,false);
    });
  });
}


// At Sungyang two independent horse blocks stand in front of the gate.
// The photograph shows the dogs on the stepped flanks. Rounded shoulders,
// border widths and the worn animals on the other sides are interpretations.
// https://www.hansbiz.co.kr/news/articleView.html?idxno=857531
function houndCarving(m,y,shortMuzzle,side){
  // Sculpt the rounded planes in shallow courses, with a lower and softer
  // cut on the unseen side. Depth is measured outward from the granite.
  const faint=side<0, depth=faint?.6:1;
  const point=(u,v,r)=>[u-.74,y+v,side*(.44+depth*r)];
  const ash=0x9f927f, light=0xb8aa95, warm=0xb2a28d;
  function layer(a,b,r,s,h,tilt=0,c=light,base=0,n=10){
    const co=cos(tilt),si=sin(tilt);
    const p=(i,q,d)=>{
      const t=i*2*PI/n,x=q*r*cos(t),z=q*s*sin(t);
      return point(a+co*x-si*z,b+si*x+co*z,d);
    };
    for(let i=0;i<n;i++){
      const j=i+1,wash=1+.023*sin(i*2.31+a*73);
      const l=p(i,.729,h*.691+base*.309),u=p(j,.729,h*.691+base*.309);
      const g=tint(c,wash);
      m.face(p(i,1,base),p(j,1,base),u,l,tint(g,.863));
      if(r>.093&&s>.084&&!faint){
        const v=p(i+.41,.448,h*.922),w=p(j+.41,.448,h*.922);
        m.tri(l,u,v,g);m.tri(v,u,w,tint(g,1.027));
        m.tri(v,w,point(a,b,h),tint(g,1.042));
      }else m.tri(l,u,point(a,b,h),g);
    }
  }
  function strip(pts,c=warm,parts=4){
    let previous;
    for(let i=0;i<pts.length;i++){
      const [u,v,r,h,root=0]=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(i+1,pts.length-1)];
      const t=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const row=[];
      for(let j=0;j<=parts;j++){
        const w=j*PI/parts,x=r*cos(w),d=root+sin(w)*(h-root);
        const q=point(u-x*sin(t),v+x*cos(t),d);
        row.push(q);
        if(j&&i)m.face(previous[j-1],previous[j],q,row[j-1],j===1||j===parts?tint(c,.863):c);
      }
      if(!i||i===pts.length-1){
        for(let j=1;j<parts;j++)m.tri(row[0],row[j],row[j+1],tint(c,.857));
      }
      previous=row;
    }
  }
  if(shortMuzzle){
    layer(.943,.394,.252,.113,.105,.464,warm,0,14);
    layer(.85,.342,.156,.113,.112,.231,ash,0,12);
    // The raised far paw and compact haunch sit behind the closest foreleg.
    strip([[1.151,.445,.063,.112],[1.178,.368,.049,.077],[1.254,.316,.039,.077]],ash);
    layer(1.273,.307,.054,.042,.091,-.181,warm,.016,7);
    layer(1.171,.24,.061,.047,.09,0,warm,.005,8);
    layer(.92,.262,.072,.053,.083,-.383,warm,.005,8);
    layer(.853,.32,.119,.082,.143,.316,light,.048,10);
    // The tail turns forward beneath the folded leg.
    strip([[.781,.355,.057,.081],[.744,.297,.055,.096],[.766,.23,.056,.101],
      [.831,.192,.051,.102],[.934,.146,.041,.098],[1.017,.139,.039,.094],
      [1.079,.164,.037,.083],[1.13,.213,.034,.077]]);
    layer(1.109,.165,.057,.038,.096,.067,warm,.008,7);
    layer(1.045,.391,.091,.167,.135,.096,light,0,12);
    strip([[1.044,.418,.069,.134],[1.052,.317,.06,.137],[1.055,.226,.047,.126],
      [1.017,.164,.041,.111]]);
    layer(1.008,.148,.051,.037,.139,.262,warm,.022,7);
    layer(1.105,.456,.143,.112,.121,.197,warm,.032,12);
    layer(1.193,.487,.118,.1,.131,-.058,light,.024,12);
    layer(1.258,.435,.079,.062,.128,.039,warm,.018,10);
    layer(1.295,.46,.043,.044,.143,-.136,ash,.032,7);
    layer(1.121,.461,.056,.08,.162,-.37,light,.057,9);
  }else{
    // Long back, drooping ear, raised sickle tail and two grounded paws.
    layer(.762,.399,.258,.119,.103,.443,warm,0,14);
    layer(.664,.316,.181,.115,.104,.153,warm,0,12);
    strip([[.701,.279,.061,.095],[.624,.189,.04,.084],[.758,.185,.035,.083]],ash);
    layer(.757,.194,.055,.035,.094,.207,warm,.018,7);
    strip([[.977,.396,.053,.09],[.959,.282,.041,.072],[1.009,.224,.035,.078]],ash);
    layer(1.026,.219,.056,.039,.083,.159,warm,.011,7);
    layer(.626,.285,.143,.098,.137,.298,light,.043,12);
    layer(.634,.201,.044,.042,.094,.127,ash,.013,7);
    strip([[.526,.286,.046,.103],[.471,.333,.041,.097],[.49,.381,.039,.09],
      [.59,.437,.037,.093],[.704,.476,.032,.101],[.764,.505,.026,.086],
      [.784,.554,.025,.076],[.751,.582,.024,.072],[.717,.548,.023,.065]],light,3);
    layer(.723,.542,.032,.037,.072,.17,warm,.007,6);
    layer(.884,.375,.111,.125,.115,.11,warm,.012,12);
    strip([[.848,.402,.071,.112],[.89,.318,.051,.121],[.899,.25,.039,.098],[.91,.203,.041,.096]]);
    layer(.939,.182,.065,.041,.107,-.211,warm,.006,8);
    layer(.986,.455,.17,.105,.114,.459,warm,0,12);
    layer(1.061,.513,.116,.093,.124,.12,light,.023,11);
    layer(1.143,.488,.114,.052,.116,.338,light,.014,9);
    layer(1.219,.524,.034,.029,.117,.181,ash,.019,6);
    layer(1.14,.461,.078,.035,.088,.365,ash,.018,8);
    layer(1.035,.485,.056,.101,.166,.143,light,.047,9);
  }
  if(!faint){
    const a=shortMuzzle?1.215:1.129,b=shortMuzzle?.505:.535;
    const hook=shortMuzzle?.137:.135;
    m.face(point(a-.018,b,hook),point(a,b-.01,hook+.006),point(a+.02,b,hook),
      point(a+.003,b+.016,hook),0x90806d);
  }
}

// A four-legged outline survives in old frontal views. Use a low relief for
// the end face and avoid assigning a species to the indistinct animal.
function wornAnimal(m,y,flip){
  const c=0x998b78;
  const point=([x,h,d])=>[.74+d,y+h,(flip?-1:1)*x];
  const round=(x,z,w,h,d,c,n=8)=>{
    const rim=(i,r,k)=>point([x+w*r*cos(i*PI*2/n),z+h*r*sin(i*PI*2/n),k]);
    const middle=point([x,z,d]);
    for(let i=0;i<n;i++){
      const a=rim(i,.67,d*.82),b=rim(i+1,.67,d*.82);
      m.face(rim(i,1,0),rim(i+1,1,0),b,a,tint(c,.87));
      m.tri(a,b,middle,tint(c,1+.068*sin(i)));
    }
  };
  for(const x of [-.106,.095]){
    m.beam(point([x,.359,.035]),point([x+.047,.189,.023]),.048,c);
    m.beam(point([x+.072,.36,.037]),point([x+.126,.195,.033]),.047,tint(c,.874));
  }
  round(.046,.405,.205,.104,.08,c,10);
  round(.162,.398,.087,.097,.09,c);
  round(-.11,.416,.075,.104,.079,c);
  round(-.201,.376,.081,.065,.077,c);
  m.beam(point([.207,.422,.033]),point([.267,.298,.025]),.037,c);
}

function mountingStone(m,x,z,shortMuzzle){
  if(!m.near)return;
  const y=-4.60, edge=0x877d71;
  m.frame(x,z,PI/2,()=>{
    // The three levels are cut in a single granite block. The crown rises
    // away from the gate. Keep the sculpture solid, outside the stair run.
    m.rect(.044,0,1.571,1.11,y+.74);
    const profile=(q,t)=>[[-.74+q,-.085],[-.74+q,.26-q],[-.42+q,.26-q],
      [-.42+q,.48-q],[-.12+q,.48-q],[-.12+q,.74-q],[.74-q,.74-q],[.74-q,-.085]]
      .map(([u,v])=>[u,y+v,t]);
    const links=(a,b,c)=>{
      for(let i=0;i<a.length-1;i++)m.face(a[i],a[i+1],b[i+1],b[i],i%2?c:tint(c,.877));
    };
    const a=profile(0,-.406),b=profile(0,.406);
    links(a,b,0xa69b8c);
    for(const d of sides){
      const side=profile(.034,d*.44);
      links(d>0?b:a,side,0xb7aa96);
      // A narrow chiseled groove follows the steps around each relief.
      const trim=(q,t)=>profile(q,t*d).map(([x,h,z],i)=>[x,i===0||i===7?y+q:h,z]);
      const surround=(a,b,c)=>{
        links(a,b,c);
        m.face(a[7],a[0],b[0],b[7],tint(c,.9));
      };
      const l=trim(.062,.44),r=trim(.083,.415),inside=trim(.107,.44);
      surround(side,l,0x998d7e);
      surround(l,r,0x887967);
      surround(r,inside,0xa1937e);
      let u=inside[0][0];
      for(const i of [1,3,5]){
        const v=inside[i+1][0],p=x=>[x,y+.107,d*.44];
        m.face(p(u),p(v),inside[i+1],inside[i],0x9d917f);
        u=v;
      }
      houndCarving(m,y,shortMuzzle,d);
    }
    const line=(a,b,c,d,col)=>m.face([.762,y+a,c],[.762,y+a,d],[.762,y+b,d],[.762,y+b,c],col);
    for(const q of [.083,.631])line(q,q+.03,-.342,.342,edge);
    for(const q of [-.343,.315])line(.111,.631,q,q+.028,edge);
    wornAnimal(m,y,shortMuzzle);
  });
}



// The two flights of the approach share one run in this street layout.
// Keep the stair rectangles exactly as before. Each stone now closes the
// stepped side as well as the riser, with shallow wear on the leading arris.
function cutStair(m,x,z,w,d,lo,hi,n,split){
  if(!m.near)return stairs(m,x,z,w,d,lo,hi,n);
  const a=x-w/2,b=x+w/2;
  for(let i=0;i<n;i++){
    const y=hi-i*(hi-lo)/n,p=z+d*i/n,q=z+d*(i+1)/n;
    const low=hi-(i+1)*(hi-lo)/n-(i===n-1?.084:0),bottom=lo-.083;
    const cuts=split?(i%2?[a,x-.342+.292*cos(i),b]:[a,x-.94+.156*sin(4*i),x+.98+.18*cos(5*i),b]):[a,b];
    const seam=.034,front=q-.039;
    function slab(l,r,c){
      m.face([l,y,front],[r,y,front],[r,y,p],[l,y,p],c);
      m.face([l,y-.032,q],[r,y-.032,q],[r,y,front],[l,y,front],tint(c,.94));
      m.face([l,low,q],[r,low,q],[r,y-.032,q],[l,y-.032,q],tint(c,.817));
    }
    for(let j=1;j<cuts.length;j++){
      const l=cuts[j-1],r=cuts[j]-(j===cuts.length-1?0:seam);
      slab(l,r,tint(0xc4bbaa,.964+.045*cos(i*11+j)));
      if(j!==cuts.length-1)slab(r,cuts[j],0x928878);
    }
    // The centre shrine stair abuts solid granite cheeks on both sides.
    if(x!==0)for(const u of [a,b]){
      const c=tint(0x978e7b,.944+.046*sin(i*19));
      m.face([u,bottom,p],[u,bottom,q],[u,y-.032,q],[u,y-.032,p],c);
      m.face([u,y-.032,p],[u,y-.032,q],[u,y,front],[u,y,p],tint(c,1.12));
    }
    m.tread(x,(p+q)/2,w,q-p,y);
  }
}

// Small differences in face depth pick out the joints in solid ashlar.
function retainingCourse(m,a,b,z,y,h,n,c){
  let x=a;
  for(let j=1;j<=n;j++){
    const u=j===n?b:a+(b-a)*(j+.145*sin(j*2.826+z+37*y))/n;
    const v=z+.057+.015*cos(x*14.715+y*11),g=tint(c,.98+.064*sin(x*7+3*y));
    const inner=[[x,y,z],[u,y,z],[u,y+h,z],[x,y+h,z]];
    const outer=[[x+.016,y+.024,v],[u-.017,y+.024,v],[u-.017,y+h-.014,v],[x+.016,y+h-.014,v]];
    m.face(...outer,g);
    for(let i=0;i<4;i++){
      const k=(i+1)%4;
      m.face(inner[i],inner[k],outer[k],outer[i],tint(g,i===2?1.09:.764));
    }
    x=u;
  }
}

function gateGranite(m,centre,first){
  cutStair(m,centre,34.84,5.43,2.49,-4.56,first,7,true);
  if(!m.near)return;
  for(const s of sides){
    const l=centre+s*2.719,r=centre+s*4.516;
    for(let i=0;i<5;i++){
      retainingCourse(m,Math.min(l,r),Math.max(l,r),34.84,first-.264*(i+1),.264,
        i%2?2:3,i===0?0xc5bcae:i===4?0x96897a:0xb4a895);
    }
  }
}

// The photographed stair up to Munchung Hall has low enclosed stone cheeks
// only on the centre flight. The western return exposes darker rubble below
// the individual steps. Repeat it on the less visible eastern approach.
function shrineStair(m,x,y){
  cutStair(m,x,-18.215,1.47,1.54,y,y+.72,4,false);
  if(!m.near)return;
  if(x!==0){
    for(const s of sides){
      const u=x+s*.766;
      for(let j=0;j<3;j++){
        const g=y+.136*j,p=-18.215,v=-17.06-j*.385;
        const n=j===0?3:j===1?2:1;
        const point=(i,f,h)=>[u+s*(f?.022:.002),g+h,p+(v-p)*i/n];
        for(let i=0;i<n;i++){
          const c=tint(j===0?0x81796c:0x998d79,.93+.088*cos(j*2.6+i));
          m.face(point(i,0,.012),point(i+1,0,.018),point(i+1,1,.128),point(i,1,.131),c);
        }
      }
    }
    return;
  }
  for(const s of sides){
    const u=s*.833,front=-16.632,back=-18.219;
    // Sloping solid sides over the rough foot course.
    const edge=(t,h)=>[u+s*t,y+h,front],end=(t,h)=>[u+s*t,y+h,back];
    for(const t of [-.093,.093]){
      m.face(edge(t,-.018),end(t,-.018),end(t,.686),edge(t,.182),0x8d8074);
      m.face(edge(t,.182),end(t,.686),end(t,.878),edge(t,.294),0xb4a899);
    }
    m.face(edge(-.093,.294),edge(.093,.294),end(.093,.878),end(-.093,.878),0xc4b8ab);
    m.face(edge(-.093,-.018),edge(.093,-.018),edge(.093,.294),edge(-.093,.294),0x968979);
    // Rounded knobs on square stops at the foot of the flight.
    hewn(m,u,front+.027,.245,.239,y+.413,y+.408,.462,0xa5998b);
    m.ring(u,front+.027,.096,.098,y+.407,.071,.067,y+.445,0xbcb0a6,8,null);
    m.ring(u,front+.027,.071,.067,y+.445,.033,.032,y+.461,0xc4bbb0,8);
    m.rect(u,front+.027,.233,.233,y+.46);
    m.rect(u,(front+back)/2,.171,front-back-.056,y+.86);
  }
}

function shrinePlatform(m,y){
  if(!m.near)return;
  const limits=[[-6.815,-4.761],[-3.243,-1.012],[1.012,3.26],[4.81,6.635]];
  for(const [l,r]of limits){
    retainingCourse(m,l,r,-18.214,y,.173,2,0x918379);
    retainingCourse(m,l,r,-18.214,y+.173,.389,3,0xbdb3a0);
    retainingCourse(m,l,r,-18.214,y+.562,.157,2,0xa79d90);
  }
}



// Tall layered crowns behind the gate are visible in the 2008 panorama.
// Individual tree heights and exact root positions are not surveyed.
// https://commons.wikimedia.org/?curid=37874798
function academyPine(m,x,z,y,h,seed){
  const bark=0x674e39,r=h*.0167,lean=.54*sin(seed*11);
  const root=t=>[x+lean*t,y+h*t,z-.52*t*t];
  const point=(p,a,l,v)=>[p[0]+l*cos(a),p[1]+v,p[2]+l*sin(a)];
  m.rect(x,z,r*2.24,r*2.24,y+h*.73);
  if(!m.near){
    m.beam(root(-.016),root(.789),r*1.23,bark,3);
    for(let j=0;j<2;j++){
      const at=root(j?.738:.432),tip=root(j?1:.819),low=root(j?.686:.37);
      const p=i=>point(at,i*PI*.4+seed,h*(j?.153:.244),.226*sin(i*2));
      for(let i=0;i<5;i++){
        m.tri(p(i),tip,p((i+1)%5),j?0x354b2e:0x2e4932);
        m.tri(low,p(i),p((i+1)%5),0x273d2d);
      }
    }
    return;
  }
  m.ring(x,z,r*1.31,r*1.19,y-.318,r*.819,r*.799,y+h*.406,bark,9,null);
  m.beam([x,y+h*.385,z],root(.677),1.42*r,0x593d30,6);
  m.beam(root(.664),root(.971),.811*r,bark,5);
  // The silhouettes are made from flat fans, each tied to its own bough.
  const spray=(q,a,w,d,k,col)=>{
    const top=point(q,a,.08*w,k*.68),low=point(q,a,-.06*w,-k*.253);
    const v=i=>{
      const t=i*PI/3;
      const side=point(q,a+PI/2,w*cos(t)*(1+.112*sin(i*14+a)),k*(.168*sin(15*i+a)-.053));
      return point(side,a,d*sin(t),0);
    };
    for(let i=0;i<6;i++){
      const u=v(i),p=v((i+1)%6);
      m.tri(top,u,p,tint(col,.98+.082*sin(a+11*i)));
      m.tri(low,p,u,tint(col,.797));
    }
  };
  for(let j=0;j<7;j++){
    const t=j/6,level=.323+t*.576,n=j===6?3:4;
    const start=root(level);
    for(let i=0;i<n;i++){
      const a=i*2*PI/n+seed+j*2.181+.139*sin(7*i+j);
      const span=h*(.207-.131*t)*(.92+.131*sin(5*a));
      const r1=r*(.504-.266*t);
      const knee=point(start,a+.116,span*.611,h*(.025+.014*cos(a*2)));
      const tip=point(knee,a,span*.482,h*(.026+.012*sin(4*a)));
      m.beam(start,knee,r1,bark,3);
      m.beam(knee,tip,r1*.753,0x5c4434,3);
      const c=tint(j<3?0x31492e:0x3d5533,.91+t*.179+.069*sin(4*a));
      spray(tip,a,span*.642,span*.386,h*(.087-.047*t),c);
      spray(point(knee,a-.477,span*.19,.189),a+.534,span*.724,span*.552,h*.131,c);
    }
  }
  const top=root(.961);
  spray(top,seed,h*.065,h*.081,h*.071,0x526939);
}

function courtTree(m,x,z,y,h,c){
  const bark=0x574537,r=h*.019;
  if(!m.near){
    m.beam([x,y,z],[x,y+h*.64,z],r*1.78,bark,3);
    m.foliage(()=>crown(m,x,z,y+h*.326,h*.382,h*.689,c,4));
    return;
  }
  m.ring(x,z,r*1.143,r*1.167,y-.174,r*.693,r*.663,y+h*.532,bark,8,null);
  // Keep the trunk solid above the low planter, including during a jump.
  m.rect(x,z,r*2.13,r*2.13,y+h*.5);
  for(let i=0;i<7;i++){
    const t=i*2.39+x+z,d=h*(.298+.034*sin(4.6*t)-i*.009),u=x+d*cos(t),v=z+d*sin(t);
    const start=[x,y+h*(.297+i*.036),z];
    const joint=[x+d*.578*cos(t-.12),start[1]+h*.189,z+d*.578*sin(t-.12)];
    const end=[u,joint[1]+h*(.087+.055*sin(7*t)),v];
    const limb=[u+h*.07*cos(t+1.027),end[1]+h*.091,v+h*.086*sin(t+1.027)];
    m.beam(start,joint,r*.873,bark,5);
    m.beam(joint,end,r*.544,bark,4);
    m.beam(end,limb,r*.351,bark,3);
    m.foliage(()=>{
      const green=tint(c,.97+.102*sin(i*1.61));
      crown(m,u,v,end[1]-h*.113,h*.173,h*.29,green,6);
      crown(m,limb[0],limb[2],limb[1]-h*.133,h*.093,h*.165,tint(green,1.128),5);
    });
  }
  m.foliage(()=>crown(m,x,z,y+h*.478,h*.264,h*.517,tint(c,1.043),7));
}

function entranceTree(m,x,z){
  // Limewashed trunk, low green plants and a stone-faced circular border.
  const y=-4.60;
  courtTree(m,x,z,y+.202,6.562,0x507039);
  if(!m.near)return;
  m.frame(x,z,0,()=>{
    const n=13,r=1.156,c=0xe0dfce;
    const point=(i,v,d=r)=>[d*cos(i*2*PI/n),y+v,d*sin(i*2*PI/n)];
    const rim=[];
    for(let i=0;i<n;i++){
      rim.push([point(i,0)[0],point(i,0)[2]]);
      const a=point(i,-.111),b=point(i+1,-.111),u=point(i,.349),v=point(i+1,.349);
      m.face(a,b,v,u,c);
      const left=point(i,.391,r+.029),right=point(i+1,.391,r+.029);
      m.face(u,v,right,left,0xc1c0b8);
      m.face(left,right,point(i+1,.391,r-.164),point(i,.391,r-.164),c);
      m.face(point(i,.391,r-.164),point(i+1,.391,r-.164),point(i+1,.278,r-.164),point(i,.278,r-.164),shadow);
      m.tri([0,y+.278,0],point(i,.278,r-.164),point(i+1,.278,r-.164),0x51472c);
      const row=(j,g)=>[point(j+.044,g,r+.029),point(j+.941,g+.05,r+.029)];
      const [p,q]=row(i,-.035),[s,t]=row(i,.273);
      const k=point(i+.47,.151,r+.096);
      m.tri(p,q,k,0x60584c);m.tri(q,t,k,0x797264);m.tri(t,s,k,0x8d8170);m.tri(s,p,k,0x6c6155);
    }
    m.block(rim,y+.553);
    m.ring(0,0,.167,.177,y+.269,.128,.131,y+1.292,0xd7d4c8,10,null);
    m.foliage(()=>{
      for(let i=0;i<23;i++){
        const a=i*2.401,r=.52+.287*sin(i*13);
        const p=[r*cos(a),y+.251,r*sin(a)];
        for(let j=0;j<5;j++){
          const q=a+1.94*j,v=.49+.063*cos(3*i+j);
          const tip=[p[0]+.185*cos(q),y+v,p[2]+.185*sin(q)];
          const side=f=>[p[0]+.114*cos(q)+f*.065*sin(q),y+v+.018,p[2]+.114*sin(q)-f*.065*cos(q)];
          m.face(p,side(1),tip,side(-1),j%2?0x496631:0x638239);
        }
      }
    });
  });
}

function academyMarker(m){
  // Contemporary dark inset and gold bands to the left of the steps.
  // The glyphs and institutional marks are deliberately schematic.
  if(!m.near)return;
  const y=-4.598;
  m.frame(-4.702,35.247,0,()=>{
    m.rect(0,0,.986,.442,y+1.412);
    hewn(m,0,0,.981,.438,y+.11,y+.11,.196,0xb1a697);
    m.box(0,0,.908,.319,y+.086,y+1.173,0xb8af9d);
    m.box(0,0,.681,.289,y+1.169,y+1.309,0x9f9687);
    hewn(m,0,0,1.066,.486,y+1.369,y+1.369,.079,0xb6ae9e);
    board(m,0,.186,y+.176,.713,.906,0x252f31);
    const gold=0xc49d56;
    for(const [r,w] of [[.262,.34],[.336,.437],[.427,.545],[.503,.624],[.584,.498],[.896,.467],[.977,.574]])
      board(m,0,.215,y+r,w,r>.96?.034:.022,gold);
    // Low brass details occupy the centre of the inset.
    m.face([-.127,y+.789,.212],[-.074,y+.748,.212],[-.127,y+.69,.212],
      [-.18,y+.748,.212],gold);
    for(const u of [.054,.101,.147])board(m,u,.211,y+.702,.023,.086,gold);
    board(m,.1,.21,y+.676,.164,.022,gold);
    m.tri([.017,y+.803,.213],[.18,y+.803,.213],[.101,y+.861,.213],gold);
  });
}

function gatePlanting(m,first){
  academyPine(m,6.141,27.348,first,15.83,1);
  academyPine(m,13.544,24.137,first,18.043,2);
  academyPine(m,6.122,20.217,-2.08,13.747,5);
  courtTree(m,-11.866,40.14,-4.61,11.381,0x4c6c37);
  courtTree(m,-8.201,33.419,first,8.767,0x4c692c);
  entranceTree(m,7.951,39.445);
  academyMarker(m);
  if(!m.near)return;
  for(const s of sides)hedge(m,s*6.096,35.616,-4.60,.676,.694,0x56712c);
  // Ivy at the foot of the left jamb and leaves beside the marker.
  const stem=[-3.747,-4.601,34.98];
  for(const f of sides)m.beam(stem,[-3.61+.253*f,-3.34,34.953],.036,0x534730);
  m.foliage(()=>{
    for(let i=0;i<52;i++){
      const t=(i+1)/52,x=-3.67+.389*sin(i*.79)*(.37+t),y=-4.595+1.318*t,z=34.972+.058*cos(i*1.38);
      const c=i%3===0?0x557531:i%2?0x4f692e:0x516734;
      m.face([x-.115,y+.051,z],[x,y+.119,z+.04],[x+.119,y+.062,z],[x+.021,y-.091,z+.032],c);
    }
    for(let i=0;i<10;i++){
      const x=-4.993+.782*sin(11*i),z=35.31+.273*cos(i*3);
      for(let j=0;j<4;j++){
        const a=j*1.534+i,t=x+.19*cos(a),u=z+.183*sin(a);
        m.face([x,-4.636,z],[t+.078,-4.341,u],[t,-4.284-.116*sin(a),u+.078],[t-.094,-4.371,u],0x507235);
      }
    }
  });
}


export function sungyang(m) {
  // The main axis climbs the hillside. The dormitories occupy the middle
  // terrace and the path continues through the central bays of the hall.
  const first=-3.3,second=-2.08,third=-.26,upper=3.09;
  const sand=0xbdb194, centre=-.22;
  court(m,0,29.02,32.4,11.64,-5.2,first,sand);
  gateGranite(m,centre,first);
  gate(m,centre,31.38,first,6.38,2.25,'academy');
  plaque(m,4.54,35.4,-4.56,'academy');
  fence(m,-16.15,32.3,centre-3.24,32.29,first,1.78,'academy');
  fence(m,centre+3.24,32.29,16.15,32.3,first,1.78,'academy');
  academyVine(m,first);
  paving(m,centre,29.05,2.91,11.5,first+.023,stone);

  court(m,0,22.39,32.4,1.62,-5.2,first,sand);
  court(m,0,15.81,32.4,11.54,-5.14,second,sand);
  for(const x of [-4,centre,3.56])stairs(m,x,21.58,2.15,2.58,first,second,7);
  wing(m,11.5,16.2,89.7,second,10.23,3.14,5);
  wing(m,-11.44,15.66,-90.4,second,11.18,3.83,5);
  paving(m,centre,15.86,2.56,11.53,second+.021,0xbeb69d);

  court(m,0,8.46,32.4,3.16,-5.14,second,sand);
  court(m,0,.74,32.4,12.28,-3.96,third,0xb8a987);
  for(const x of [-5.43,centre,5.28])stairs(m,x,6.88,x===centre?2.47:1.88,3.74,second,third,10);
  m.frame(.38,1.56,0,()=>{
    court(m,0,0,13.73,7.28,third,third+.17,wood);
    hall(m,12.78,6.4,third+.17,5,2.87,2.46,'academy');
  });

  // Fig. 23 shows three independent flights from the rear of the lecture
  // court. Retaining walls stop at each opening, including the two side ways.
  court(m,0,-22.78,32.4,20.26,-.88,upper,0xb2a786);
  const openings=[-9.9,centre,9.32];
  // Retained ground between the three flights, stepped along the slope.
  function garden(x,v){
    if(!m.near){
      const a=[x,third,-5.4],b=[v,third,-5.4],c=[v,upper,-12.66],d=[x,upper,-12.66];
      m.face(a,b,c,d,0x78814e);
      m.tri(a,d,[x,third,-12.66],base);
      m.tri(b,c,[v,third,-12.66],base);
      return;
    }
    for(let i=0;i<4;i++){
      const top=third+(i+1)*.8375;
      court(m,(x+v)/2,-6.31-i*1.815,v-x,1.82,-.84,top,i%2?0x78814e:0x82875c);
    }
  }
  let left=-16.16;
  for(const x of openings) {
    const w=x===centre?2.28:1.85;
    garden(left,x-w/2-.09);
    fence(m,left,-12.74,x-w/2,-12.74,upper,1.44);
    stairs(m,x,-12.65,w,7.27,third,upper,19);
    left=x+w/2;
  }
  garden(left,16.16);
  fence(m,left,-12.74,16.16,-12.74,upper,1.44);
  for(const f of sides){
    const x=f*16.1;
    scholarStele(m,f<0?-13.03:12.73,-15.386,upper,f);
    for(const [a,b,y] of [[32.3,21.57,first],[21.57,6.87,second],[6.87,-5.4,third],[-12.65,-32.82,upper]])
      fence(m,x,a,x,b,y,1.68);
    for(let i=0;i<4;i++)fence(m,x,-5.4-1.81*i,x,-7.21-1.81*i,third+(i+1)*.84,1.54);
  }
  fence(m,-16.12,-32.82,16.12,-32.82,upper,1.67);
  // The surveyed plan gives 9.745 m across four irregular bays.
  court(m,-.09,-22.34,13.45,8.25,upper,upper+.72,stone);
  for(const x of [-4,0,4.04])shrineStair(m,x,upper);
  m.frame(-.09,-22.34,-.1*DEG,()=>hall(m,9.745,4.83,upper+.72,4,2.85,2.13,'shrine'));
  academyGrounds(m,first,second,third,upper);
  mountingStone(m,-5.98,38.32,false);
  mountingStone(m,5.34,38.32,true);
  shrinePlatform(m,upper);
  gatePlanting(m,first);
}
