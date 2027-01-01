import {TEX,PI,cos,sin,tint} from './model-kit.mjs';

// Two civilian frontages, measured in the frame of the noodle house.
// The relation west of the diner wraps an open court. Neither stair
// continues indoors. Keep the mapped cycleway along the front free.
const cream=0xefe7d7, milk=0xfff8eb, shade=0xada494, roof=0x898783;
const tea=0xc3a78a, clay=0xcdaf8d, slate=0x685b54, quartz=0xddd0c4;
const red=0xa13b32, glass=0x294554, iron=0x424747;
const xy=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const art=(cell,x,y,w,h)=>[cell,[xy(x,y+h),xy(x+w,y+h),xy(x+w,y),xy(x,y)]];
const diner=(...p)=>art(TEX.ivy,...p);
const bath=(...p)=>art(TEX.arch,...p);
const street=(...p)=>art(TEX.dorm,...p);
const wall=diner(4,139,76,112), sign=diner(4,4,248,39), entry=diner(189,139,62,111);
const green=[diner(84,139,46,111),diner(134,139,50,111)];
const blue=[bath(4,4,49,108),bath(57,4,51,108),bath(112,4,53,108)];
const shell=bath(169,4,83,108), gates=bath(4,117,89,75), star=bath(99,117,72,73);
const daisies=bath(176,117,76,73), lace=bath(4,197,161,54), round=bath(169,196,82,55);
const arc=[street(4,132,92,119),street(100,132,80,119)];
const paving=[street(4,4,122,121),street(132,4,119,121)];
const lines=street(185,132,67,55), grate=street(185,191,66,60);

function panel(m,x,z,w,b,t,c,a=[]){
  const l=x-w/2,r=x+w/2;
  m.face([l,b,z],[r,b,z],[r,t,z],[l,t,z],c,...a);
}
function surface(m,x,z,w,d,h,c,a=[]){
  const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
  m.face([l,h,s],[r,h,s],[r,h,n],[l,h,n],c,...a);
}
function block(m,x,z,w,d,b,h,c,cap=c){
  m.box(x,z,w,d,b,h,c,TEX.paint,1,1,cap);
  m.rect(x,z,w+.04,d+.04,h,b>1.8?b:undefined);
}
// Short stepped reveals are open-backed and do not duplicate the
// wall behind them. Used for the cornices, soffits and window returns.
function lip(m,x,z,w,d,b,t,c){
  const a=x-w/2,e=x+w/2,p=z+d;
  panel(m,x,p,w,b,t,c);
  if(!m.near)return;
  m.face([a,b,z],[a,b,p],[a,t,p],[a,t,z],tint(c,.82));
  m.face([e,b,p],[e,b,z],[e,t,z],[e,t,p],tint(c,.86));
  surface(m,x,z+d/2,w,d,t,c);
  m.face([a,b,z],[e,b,z],[e,b,p],[a,b,p],tint(c,.63));
}
function sash(m,x,z,w,y,h,a,c=cream){
  const b=y-h/2,t=y+h/2;
  if(m.near){
    panel(m,x,z+.031,w+.24,b-.18,t+.12,slate);
    panel(m,x,z+.065,w+.17,b-.1,t+.09,c);
    lip(m,x,z+.02,w+.28,.18,b-.13,b-.054,c);
  }
  panel(m,x,z+.09,w,b,t,0xffffff,a);
}
function steps(m,x,z,w,d,n){
  // Each return mirrors the front rise. Both sides stay approachable.
  const span=w;
  for(let i=0;i<n;i++){
    w=span+(n-i-1)*(span>4?.84:.5);
    const h=.1+.16*(i+1),len=d+.42*(n-i-1);
    const c=i%2?0xb5a89c:0xbbaa98;
    surface(m,x,z+len/2,w,len,h,c);
    panel(m,x,z+len,w,h-.16,h,tint(c,.77));
    for(const u of [x-w/2,x+w/2])m.face([u,h-.16,z],[u,h-.16,z+len],[u,h,z+len],[u,h,z],tint(c,.84));
    m.tread(x,z+len/2,w,len,h);
    if(m.near){
      const p=z+len-.11;
      surface(m,x,p,w,.12,h+.022,tint(c,1.11));
      for(let j=1,k=Math.ceil(w/1.24);j<k;j++)
        surface(m,x+w*(j/k-.5),p-.097,.026,.38,h+.044,0x897d70);
    }
  }
}
function oculus(m,x,z,y,r,c,frame,n=16){
  const point=(i,a,b=0)=>[x+a*cos(i*2*PI/n),y+a*sin(i*2*PI/n),z+b];
  for(let i=0;i<n;i++){
    m.tri([x,y,z],point(i,r),point(i+1,r),c);
    m.face(point(i,r),point(i,r*1.14,.08),point(i+1,r*1.14,.08),point(i+1,r),frame);
    if(m.near)m.face(point(i,r*1.14,.08),point(i,r*1.23,-.02),point(i+1,r*1.23,-.02),point(i+1,r*1.14,.08),tint(frame,.8));
  }
}

// The circular room has a shallower glass drum at ground level. The
// upper fanlights and the long white belt continue around its west side.
function lightBars(m,x,z,w,b,h,n){
  if(!m.near)return;
  const line=h*.787+b;
  lip(m,x,z,w,.061,line-.036,line+.037,0x97a9a6);
  for(let i=1;i<n;i++)lip(m,x+w*(i/n-.5),z,.036,.066,b+.033,b+h-.039,0x829694);
}
function rotunda(m){
  const x=-13.96,z=5.08,ang=1.66*PI/180,step=PI/8,start=PI/2-ang-step/2;
  const rim=(r,b,t,c,top=c)=>m.ring(x,z,r,r,b,r,r,t,c,16,top,start);
  const hull=(r,b,t)=>m.block(Array.from({length:16},(_,i)=>[
    x+cos(start+i*step)*r,z+sin(start+i*step)*r]),t,b);
  const frame=(a,r,fn)=>m.frame(x+r*sin(a),z+r*cos(a),-a,fn);
  hull(7.63,undefined,4.45);
  hull(8.76,4.27,10.22);
  rim(7.48,-.24,4.52,clay,null);
  rim(7.56,-.16,.48,0x9b8775);
  rim(8.66,4.4,4.94,cream,milk);
  rim(8.32,4.92,9.73,0xe7d7c2,null);
  rim(8.75,9.64,10.18,0xdfd3c5,roof);
  if(m.near){
    rim(8.41,4.28,4.44,0x948880);
    rim(8.72,4.88,5.03,milk);
    rim(8.41,8.46,8.66,cream);
    rim(8.62,9.56,9.73,0xb9ae9f);
    rim(8.79,10.1,10.22,shade);
    // Parapet coping over a recessed roof deck.
    surface(m,x,z,.94,.66,10.206,0x737576,grate);
  }
  for(let i=-7;i<=3;i++){
    const a=ang+i*step;
    frame(a,7.48*cos(step/2),()=>{
      if(m.near)panel(m,0,.024,2.88,.52,4.22,0xeedabd,wall);
      sash(m,0,.036,2.08,2.3,2.37,arc[(i+7)%2],milk);
      if(m.near){
        lightBars(m,0,.118,2.063,1.116,2.363,3);
        lip(m,0,.036,2.46,.21,3.51,3.67,milk);
        for(const s of [-1,1])lip(m,s*1.12,.042,.105,.12,1.118,3.58,milk);
      }
    });
    frame(a,8.32*cos(step/2),()=>{
      sash(m,0,0,2.12,6.95,2.78,arc[(i+8)%2],milk);
      panel(m,0,.052,2.54,8.77,9.49,0xd6e6eb,arc[(i+7)%2]);
      if(m.near){
        lightBars(m,0,.092,2.119,5.56,2.78,3);
        lip(m,0,.04,2.44,.1,8.54,8.72,milk);
        for(const s of [-1,1])lip(m,s*1.13,.046,.11,.12,5.524,8.39,milk);
        lip(m,-1.36,.01,.086,.15,5.05,9.6,0xf1e9de);
      }
    });
    if(i%2===0)frame(a-step/2,8.1,()=>{
      block(m,0,0,.44,.57,0,4.41,0xf6ebd7);
      if(m.near){
        m.box(0,0,.59,.71,.24,.43,0xc8b598);
        m.box(0,0,.71,.76,4.09,4.32,cream);
        panel(m,0,.31,.123,.63,3.98,0xdeceb6);
      }
    });
  }
}
function dinerBack(m){
  block(m,-6.54,-6.57,16.08,8,-.28,8.22,0xb59e85,roof);
  block(m,-10.32,-15.3,8.92,10.88,-.24,7.88,tea,roof);
  block(m,-3.98,-17.82,3.92,5.82,-.24,5.43,0xb29e81,0x777776);
  // The neck at the back of the round hall fills the corner of the L.
  block(m,-8.32,-1.07,12.56,3.18,-.38,8.85,clay,roof);
  if(!m.near)return;
  const run=(x,z,j,bays,rows)=>m.frame(x,z,j,()=>{
    m.rect(0,.061,2.73*bays-.5,.22,4*rows);
    for(let i=0;i<bays;i++){
      for(let k=0;k<rows;k++)
        sash(m,(i-(bays-1)/2)*2.73,0,1.22,2.23+3.82*k,1.68,green[(k+i)%2]);
    }
  });
  run(14.14,-3.73,PI,5,2);
  run(4,-3.73,PI,1,2);
  run(1.5,-7.02,-PI/2,2,2);
  run(-2.08,-10.57,PI,2,2);
  run(-10.32,-20.74,PI,3,2);
  run(-4,-20.73,PI,1,1);
  run(-14.78,-15.36,PI/2,3,2);
  run(-14.58,-7.06,PI/2,2,2);
  run(-2.02,-17.82,-PI/2,2,1);
  run(-5.86,-12.74,-PI/2,1,1);
  for(const [x,z,w,d,t] of [[-10.32,-15.3,9.04,11,7.88],[-3.98,-17.82,4.04,5.94,5.43],[-6.54,-6.57,16.26,8.17,8.22]]){
    m.box(x,z,w,d,t-.14,t+.06,0x9a8b7b,0,1,1,0x777877);
    m.box(x,z,.55,.59,t+.03,t+.47,0xada394);
    m.box(x,z,.71,.7,t+.45,t+.5,0x706961);
  }
}
// Repeated ochre insets are individual drawings. The room seen through
// the left hand arch is deliberately dark. Nothing here opens indoors.
function flowerPanels(m,x,z,w,count){
  panel(m,x,z+.064,w,5.78,8.85,0x453633);
  for(let i=0;i<count;i++){
    const a=x+w*((i+.5)/count-.5),d=w/count;
    const u=d*.675;
    if(m.near){
      lip(m,a,z+.072,u+.19,.097,5.86,8.66,0x271f21);
      lip(m,a-d/2,z+.05,.074,.133,5.77,8.79,0xe9dac7);
    }
    panel(m,a,z+.21,u,5.91,8.58,0xffffff,diner(4+50*i,49,47,85));
  }
}
function dinerWing(m){
  const l=6.72,r=21.46,x=(r+l)/2,w=r-l;
  block(m,x,.735,w,8.93,-.26,8.92,tea,roof);
  m.rect(x,5.25,w,.48,4.48);
  m.box(x,5.37,w+.086,.84,4.28,4.62,0xe1c9ab);
  m.box(x,5.32,w+.095,.63,8.82,9.04,milk);
  if(m.near){
    panel(m,x,5.23,w,.24,4.27,0xeedabf,wall);
    panel(m,x,5.23,w,4.63,5.84,0xe5caa8,wall);
    lip(m,x,5.21,w,.21,.16,.51,0x9f8872);
    lip(m,x,5.21,w,.34,5.67,5.83,0xe3caad);
    lip(m,x,5.27,w,.47,4.14,4.29,0x76665d);
    lip(m,x,5.34,w,.34,8.76,8.83,slate);
    for(let i=1;i<5;i++)lip(m,l+i*w/5,5.25,.033,.035,.51,4.16,0xb29b82);
    for(const u of [7.05,21.16]){
      m.disc(u,5.38,.076,.53,4.26,0x937d6c,7);
      for(const h of [1.12,3.42])m.disc(u,5.38,.097,h,h+.065,slate,7);
    }
  }
  for(let i=0;i<5;i++){
    const a=8.32+i*2.87;
    sash(m,a,5.26,1.235,2.55,2.03,green[(i+1)%2],milk);
    lightBars(m,a,5.344,1.234,1.54,2.03,2);
  }
  flowerPanels(m,15.1,5.21,12.68,5);
  panel(m,7.74,5.27,1.99,5.78,8.84,milk);
  panel(m,7.74,5.32,1.39,5.79,7.74,0x302d30);
  if(m.near){
    for(let i=0;i<10;i++){
      const pt=j=>[7.74+.696*cos(j*PI/10),7.74+.74*sin(j*PI/10),5.32];
      m.tri([7.74,7.74,5.32],pt(i),pt(i+1),0x302d30);
    }
    for(const s of [-1,1])lip(m,7.74+s*.69,5.29,.18,.092,7.59,7.75,0xad6140);
    lip(m,7.74,5.29,.24,.138,8.31,8.64,red);
  }
  // The present neighbouring block reaches the eastern return. Keep all
  // raised relief south of it and keep the side windows on the mapped wall.
  m.frame(r,4.25,-PI/2,()=>flowerPanels(m,0,0,2.22,2));
  if(m.near){
    m.frame(r,4.09,-PI/2,()=>{
      sash(m,0,0,.96,2.54,2.01,green[0]);
      m.rect(0,.12,1.69,.31,4.51);
      lip(m,.12,0,2.34,.22,8.77,9.04,cream);
    });
  }
}
function noodleHouse(m){
  dinerBack(m);
  block(m,-6.48,2.71,1.29,4.82,-.24,4.46,0xb99b7e);
  // The middle first floor is recessed behind the upper dining room.
  block(m,.33,.73,12.83,8.884,-.32,10.56,clay,roof);
  block(m,.35,5.98,12.88,1.88,4.382,10.57,0xc6ab8c,roof);
  m.rect(.33,5.34,12.9,.45,4.46);
  m.box(.31,6.96,13.12,.58,4.36,4.908,0xd8bd9d);
  panel(m,.29,6.97,12.85,4.97,10.44,0xf5dec1,wall);
  if(m.near){
    for(let i=0;i<5;i++){
      const u=1.178+i*1.174;
      lip(m,u,6.936,.037,.071,4.91,10.43,0xb99e82);
    }
    for(const y of [6.18,8.91])lip(m,3.39,6.947,6.66,.049,y,y+.045,0xb79879);
  }
  panel(m,-2.94,7.02,6.28,4.98,8.68,0x423938);
  block(m,5.1,6.66,.48,.56,0,4.46,0xe9d1a9);
  for(const u of [2.46,4.95])sash(m,u,6.99,1.11,6.93,2.58,green[0],milk);
  for(const u of [-5.37,-3.18,-.98]){
    panel(m,u,7.09,1.33,5.32,8.3,0x78939e,green[1]);
    m.box(u+.78,7.17,.22,.35,4.88,8.71,cream);
  }
  lip(m,-2.27,6.71,8.69,1.1,8.59,8.93,0x9c8069);
  m.box(-3.12,7.428,4.79,.24,8.899,10.36,0x693832);
  panel(m,-3.12,7.591,4.58,9.05,10.24,0xffffff,sign);
  if(m.near){
    for(const y of [8.91,10.31])lip(m,-3.12,7.42,4.88,.22,y,y+.073,cream);
    for(const u of [-4.71,-1.66])m.box(u,7.21,.13,.32,8.78,10.48,iron);
    lip(m,.3,6.9,13.02,.21,10.48,10.64,0x9d8a75);
    lip(m,.29,7.05,13.09,.24,4.75,4.91,cream);
    panel(m,.24,5.24,12.68,.14,4.32,0xf0d4b2,wall);
    lip(m,.29,5.27,12.81,.16,.14,.61,0x9b826a);
    lip(m,-2.85,7.19,5.75,.27,4.95,5.12,cream);
    for(const u of [-5.98,-2.15,.08,6.5])lip(m,u,6.95,.058,.103,4.92,10.45,0xb39982);
    m.box(5.1,6.66,.64,.72,4.2,4.51,0xb8a289);
    m.box(5.1,6.66,.6,.7,.068,.35,0x96816a);
    m.box(-3.86,6.26,.69,.37,4.29,4.48,cream);
    panel(m,-3.86,6.48,.59,4.29,4.4,0xffecb9);
  }
  sash(m,4.68,5.28,1.03,2.64,2.22,green[1]);
  const a=-3.84;
  panel(m,a,5.34,2.53,.54,3.97,0x362b2d);
  panel(m,a,5.39,1.86,.56,3.28,0xbdb0a6,entry);
  lip(m,a,5.28,2.08,.24,3.34,3.76,0x933c33);
  for(const s of [-1,1]){
    block(m,a+s*1.39,5.74,.32,.92,0,4.46,cream);
    if(m.near){
      lip(m,a+s*.11,5.39,.052,.09,1.58,1.95,0xb49c71);
      panel(m,a+s*1.39,6.23,.17,.75,4.1,0xf8e6d4);
      m.box(a+s*1.39,5.74,.38,.98,.36,.63,0x7b6a5b);
    }
  }
  steps(m,a,5.22,2.37,1.88,3);
  dinerWing(m);
  rotunda(m);
}

// Raised letters read "은덕원" on the blue fascia. Build the visible
// strokes and two open counters so they have depth from either corner.
function lettering(m,x,z){
  const face=0xc73a32,edge=0x762d28;
  function bar(x1,y1,x2,y2){
    const w=x2-x1,h=y2-y1,a=(x1+x2)/2;
    if(m.near){
      m.box(a,z-.092,w,.187,y1,y2,edge);
      panel(m,a,z+.024,w,y1,y2,face);
      surface(m,a,z-.034,w,.14,y2+.019,0xe0614e);
    }else panel(m,a,z+.024,w,y1,y2,face);
  }
  function loop(x,y,r,d){
    const n=m.near?18:9;
    const pt=(i,a,h)=>[x+(r+a)*cos(2*PI*i/n),y+(d+a)*sin(2*PI*i/n),z+h];
    for(let i=0;i<n;i++){
      const p=pt(i,0,.024),q=pt(i+1,0,.024),s=pt(i,-.14,.024),t=pt(i+1,-.14,.024);
      m.face(p,q,t,s,face);
      if(m.near){
        m.face(p,pt(i,0,-.18),pt(i+1,0,-.18),q,i<n/2?0xe06751:edge);
        m.face(s,t,pt(i+1,-.14,-.18),pt(i,-.14,-.18),edge);
      }
    }
  }
  const a=x-2.83,b=x+2.83;
  loop(a,7.187,.64,.373);
  bar(a-.84,6.5,a+.84,6.655);
  bar(a-.63,5.85,a-.458,6.339);
  bar(a-.458,5.85,a+.696,6.);
  bar(x-.772,6.625,x-.607,7.526);
  for(const h of [6.625,7.376])bar(x-.607,h,x+.06,h+.15);
  bar(x+.5,6.562,x+.671,7.579);
  bar(x+.187,6.992,x+.5,7.153);
  bar(x-.576,6.252,x+.59,6.405);
  bar(x+.426,5.83,x+.59,6.252);
  loop(b-.284,7.214,.467,.338);
  bar(b-.853,6.618,b+.281,6.769);
  bar(b-.373,6.291,b-.21,6.618);
  bar(b+.513,6.221,b+.68,7.573);
  bar(b+.004,6.306,b+.513,6.459);
  bar(b-.58,5.842,b-.407,6.164);
  bar(b-.407,5.842,b+.703,5.984);
  if(m.near)for(const u of [a,x,b]){
    m.box(u,z-.254,.072,.177,5.7,7.46,iron);
    m.box(u,z-.217,1.21,.123,7.075,7.144,iron);
    m.beam([u,5.69,z-1.099],[u,6.527,z-.277],.083,0x47484a);
    m.box(u,z-.357,.312,.316,5.64,5.731,0x5b5952);
  }
}
function bathPorch(m,x){
  const z=3.23;
  block(m,x,2.78,13.82,.885,-.17,4.486,0x77716c);
  m.rect(x,3.32,13.66,.48,4.49);
  panel(m,x,z+.052,6.43,.66,4.19,0x493433);
  for(const s of [-1,1]){
    panel(m,x+s*1.47,z+.13,2.94,.74,3.71,0xd4c7bf,gates);
    const p=x+s*4.96;
    if(m.near){
      for(const dx of [-1.51,-1.34,1.34,1.51])lip(m,p+dx,z,.074,.211,.71,4.45,cream);
      for(const dx of [-.21,.21]){
        lip(m,p+dx,z,.15,.16,.66,1.7,cream);
        lip(m,p+dx,z,.15,.16,3.64,4.478,cream);
      }
      panel(m,x+s*1.47,z+.09,2.94,3.72,4.08,0x263d44);
      for(let i=0;i<3;i++){
        const a=x+s*(i+.5)*.98;
        lip(m,a+.4,z+.12,.045,.088,1.9,2.26,0xdac9a1);
        lip(m,a,z+.1,.89,.052,3.7,3.76,0x936050);
      }
      lip(m,x+s*3.103,z,.29,.295,.72,4.49,quartz);
      lip(m,x+s*6.697,z,.271,.312,.72,4.515,quartz);
    }else{
      panel(m,p,z+.065,.49,.62,4.48,cream);
      panel(m,p,z+.095,.216,.62,4.48,0x6c6560);
    }
    oculus(m,p,z+.205,2.697,.892,0x222d35,milk,m.near?24:10);
  }
  steps(m,x,3.06,14.32,3.91,4);
  block(m,x,4.42,15.94,4.26,4.434,4.829,shade);
  block(m,x,4.11,14.42,3.59,4.799,5.46,cream);
  m.box(x,4.45,15.27,4.23,5.37,5.68,quartz);
  m.box(x,6.07,8.06,.297,5.66,6.56,0x1688b6);
  lettering(m,x,6.72);
  if(m.near){
    m.box(x,4.44,16.09,4.39,4.652,4.846,0xf5ebe0);
    lip(m,x,5.87,14.66,.219,5.26,5.4,0xa59386);
    lip(m,x,6.31,15.42,.33,5.58,5.72,milk);
    for(const h of [5.69,6.49])lip(m,x,6.14,8.19,.13,h,h+.09,0x59a6c0);
    for(let i=-2;i<=2;i++){
      m.box(x+2.99*i,5.18,1.28,.462,4.36,4.5,0x75695d);
      surface(m,x+2.99*i,5.18,1.129,.344,4.338,0xffecc1);
    }
    for(const u of [-5.87,-3.92,3.92,5.87]){
      m.box(x+u,3.15,.39,.32,4.32,4.55,0xe6dcd0);
    }
  }
}
function mainBath(m){
  const x=-74.16,p=3.043,z=2.45;
  block(m,x,-3.24,36.702,11.38,-.32,17.77,0xd7c9bb,roof);
  m.rect(x,2.596,36.61,.428,4.7);
  // A lower, wider grid than the upper ten bays.
  const q=36.6/9;
  for(let i=0;i<9;i++){
    const a=x+(i-4)*q;
    if(i<2||i>=6){
      panel(m,a,z+.056,q-.21,.15,4.67,0xe1d3c1,shell);
      panel(m,a,z+.096,q-.51,1.44,4.12,0xb2b9b7,blue[(i+2)%3]);
      if(m.near){
        lip(m,a,z+.07,q-.14,.18,1.37,1.52,milk);
        for(const s of [-1,1])lip(m,a+s*q/3,z+.099,.087,.087,1.48,4.07,0x797b76);
      }
    }
    if(m.near)lip(m,a+q*.5,z,.491,.372,.62,4.67,quartz);
  }
  lip(m,x,z-.06,36.513,.32,.062,.44,slate);
  lip(m,x,z-.04,36.47,.367,.45,.67,milk);
  lip(m,x,z-.14,36.65,.74,4.526,4.88,cream);
  const r=p*5;
  for(const s of [-1,1]){
    const a=x+s*(r+1.55);
    panel(m,a,z+.087,2.99,4.87,17.7,0xfffdf7,shell);
    if(m.near){
      for(let j=0;j<17;j++)lip(m,a,z+.04,2.73,.121,5.11+j*.76,5.149+j*.76,0xc2b2a7);
      lip(m,a+s*1.372,z,.215,.365,4.81,17.86,0xe6d8c9);
    }
  }
  for(let i=-5;i<5;i++){
    const a=x+p*(i+.5);
    panel(m,a,z+.04,p-.067,4.85,17.69,i%2?0xfbf7f5:0xf4efee,shell);
    sash(m,a,z+.047,1.59,7.94,2.396,blue[(i+7)%3]);
    sash(m,a,z+.047,1.59,12.11,2.64,blue[(i+6)%3]);
    panel(m,a,z+.075,2.19,14.18,14.781,0xffffff,lace);
    if(i>=-3 && i<=1)panel(m,a,z+.103,1.232,9.41,10.642,0xf3ebdf,star);
    if(m.near){
      oculus(m,a,z+.155,15.78,.409,0x2d343a,milk);
      for(const h of [6.77,10.76])lip(m,a,z+.088,1.974,.29,h-.18,h-.036,milk);
      for(const h of [9.33,13.53,14.108,14.77,16.56])lip(m,a,z+.062,p-.18,.142,h,h+.105,h===13.53?0xb4a69a:cream);
      for(const s of [-1,1]){
        lip(m,a+s*.866,z+.084,.109,.176,6.77,9.32,milk);
        lip(m,a+s*.866,z+.084,.109,.176,10.76,13.52,milk);
      }
      if(i>=-3&&i<=1)for(let j=0;j<10;j++){
        const t=j*PI/5,u=a+.498*cos(t),v=10.02+.488*sin(t);
        m.face([u-.071,v,z+.13],[u,v-.083,z+.13],[u+.071,v,z+.13],[u,v+.083,z+.13],0xb59a84);
      }
    }else panel(m,a,z+.131,1.61,15.18,16.35,0xffffff,round);
  }
  for(let i=-5;i<=5;i++){
    const a=x+i*p;
    if(m.near){
      lip(m,a,z-.11,.944,.584,4.84,18.23,milk);
      lip(m,a-.324,z+.464,.161,.104,4.85,18.14,0xe2d6c9);
      m.box(a,2.24,.842,1.31,17.74,18.16,quartz);
    }else m.box(a,z+.26,.935,.63,4.84,18.23,cream);
  }
  m.box(x,2.15,36.88,.899,17.65,17.93,0xe4d9cc);
  if(m.near)lip(m,x,z+.066,30.05,.104,16.99,17.108,0xb5a698);
  bathPorch(m,-76.05);
}
function bathWings(m){
  for(const s of [-1,1]){
    const w=s<0?11.54:9.34,x=s<0?-98.235:-51.2;
    const z=s<0?5.12:5.175;
    block(m,x,-7.73,w,2*(z+7.73),-.26,14.59,0xcdbeb2,roof);
    m.rect(x,z+.146,w,.492,14.93);
    panel(m,x,z+.04,w-.16,.268,14.48,0xf3eee6,shell);
    lip(m,x,z,w+.123,.357,.132,.599,slate);
    lip(m,x,z,w+.156,.47,.565,.78,cream);
    lip(m,x,z,w+.14,.25,14.4,14.792,cream);
    // The archive shows a tall red strip on each wing. Ambiguous
    // lettering is omitted. The apertures are repeated on the returns.
    lip(m,x,z+.04,2.111,.232,.84,14.624,0xebe3da);
    panel(m,x,z+.316,1.81,1.33,14.056,0xaf493d);
    if(m.near){
      for(const side of [-1,1]){
        lip(m,x+side*.927,z+.26,.054,.105,1.286,14.134,0x93634d);
        for(let j=0;j<6;j++)panel(m,x+side*.848,z+.353,.05,1.409+j*2.49,1.454+j*2.49,0xc7a383);
      }
      for(const h of [1.263,14.069])lip(m,x,z+.243,1.958,.123,h,h+.073,0x695b53);
    }
    for(const e of [-1,1]){
      const a=x+e*(w/4+.51),d=w/2-1.25;
      lip(m,x+e*(w/2-.148),z,.364,.426,0,14.971,milk);
      panel(m,a,z+.074,d-.244,10.42,11.176,0xe9e3df,lace);
      for(const h of [3.26,7.69]){
        sash(m,a,z+.049,d*.78,h,2.4,blue[h<4?1:0],quartz);
        if(m.near)lip(m,a,z+.084,.232,.201,h-1.29,h+1.29,cream);
      }
      if(m.near){
        lip(m,x+e*1.09,z,.22,.371,.79,14.766,milk);
        for(const h of [9.16,10.37,11.17,12.81,14.04])lip(m,a,z+.045,d-.29,.115,h,h+.095,0xe7dbcf);
      }
    }
  }
}
function bathCourt(m){
  block(m,-75.54,-26.34,57.42,11.55,-.3,12.04,0xb9aea3,roof);
  if(m.near)m.box(-75.54,-26.32,57.65,11.732,11.9,12.125,0xccc2b7,0,1,1,roof);
  function run(x,z,angle,w,n,h){
    m.frame(x,z,angle,()=>{
      const d=w/n;
      m.rect(0,.06,w,.193,h);
      for(let i=0;i<n;i++){
        const a=(i-n/2+.5)*d;
        for(let k=0;k<3;k++){
          const f=2.24+3.79*k;
          panel(m,a,.079,1.83,f-.921,f+.909,0xc2c2b8,blue[(i+k*2)%3]);
          if(m.near){
            panel(m,a,.048,2.04,f-1.091,f+1.02,cream);
            lip(m,a,.032,2.21,.146,f-1.143,f-1.025,0xcdbfb2);
          }
        }
        if(m.near&&i%3===1)lip(m,a-d/2,0,.135,.11,1.02,h-.42,0xada297);
      }
      if(m.near){
        lip(m,0,0,w,.128,.233,.84,0x95897e);
        lip(m,0,0,w,.238,h-.29,h-.079,0xd9d1c8);
        if(h>14)lip(m,0,0,w,.18,11.568,11.792,0xddd3c9);
      }
    });
  }
  run(-75.54,-32.115,PI,57.19,16,12.04);
  run(-104.005,-7.72,PI/2,25.45,7,14.59);
  run(-46.53,-7.72,-PI/2,25.45,7,14.59);
  run(-104.25,-26.34,PI/2,11.39,3,12.04);
  run(-46.83,-26.34,-PI/2,11.39,3,12.04);
  if(!m.near)return;
  run(-74.16,-20.565,0,36.46,10,12.04);
  run(-74.16,-8.93,PI,36.46,10,17.77);
  run(-55.87,-14.68,PI/2,11.48,3,14.59);
  run(-92.465,-14.68,-PI/2,11.48,3,14.59);
  for(const dx of [-11.6,11.6])
    m.box(-74.16+dx,-27.53,2.85,1.44,12.09,12.48,0x978f88,0,1,1,0xafaaa2);
}

// The paved strip ends before the original cycleway. Long seams in the
// first band turn to a square grid at the bath entrance.
function pavement(m){
  function patch(a,b,n,s,k){
    const x=(a+b)/2,z=(n+s)/2,w=b-a,d=s-n,y=.1;
    m.tread(x,z,w,d,y);
    const p=[a,y,s],q=[b,y,s],r=[b,y,n],t=[a,y,n],foot=([u,,v])=>[u,-.246,v];
    if(s>20)panel(m,x,s-.04,w,-.246,y,0x91877d);
    if(a===-107.34 || n<0)m.face(foot(t),foot(p),p,t,0x928778);
    if(b===23.8 || n<0)m.face(foot(q),foot(r),r,q,0x8f8476);
    if(n===2.31 || n===3.21 || n<0)m.face(foot(r),foot(t),t,r,0x93867d);
    const cols=m.near?Math.ceil(w/4.32):2,rows=m.near?Math.ceil(d/4):1;
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const u=a+w*(i+.5)/cols,v=n+d*(j+.5)/rows;
      const c=tint(0xe1ded8,.855+.037*((i*29+j*7)%4));
      surface(m,u,v,w/cols,d/rows,y,c,m.near?paving[k]:[]);
    }
  }
  patch(-107.34,-45.49,2.31,15.56,0);
  patch(-45.49,23.8,3.21,15.56,1);
  patch(-107.34,23.8,15.56,20.19,1);
  patch(-42.72,-25.23,-5.56,3.21,0);
  const c=-41.77;
  m.box(c,20.08,131.18,.23,-.21,.132,0x958c82,0,1,1,0xd0c5b9);
  if(!m.near)return;
  for(let i=0;i<63;i++){
    const x=-106.35+i*2.08;
    surface(m,x,20.08,.045,.222,.154,0x675952);
    if(i%10===4){
      surface(m,x,19.51,.77,.652,.126,0x938777,grate);
      for(const s of [-1,1])surface(m,x+.424*s,19.51,.079,.68,.123,0xc7bbae);
    }
  }
  for(const x of [-46.54,-2.76]){
    m.disc(x,14.17,.422,.073,.126,0x6b6763,12);
    m.disc(x,14.17,.355,.067,.147,0x898278,12);
    for(const d of [-.21,0,.21])surface(m,x,14.17+d,.384,.048,.17,iron);
  }
}
function spray(m,x,y,z,w,h,d,c,n){
  m.foliage(()=>{
    m.ring(x,z,.34*w,.34*d,y-h,w,d,y,c,n,null,.17);
    m.ring(x,z,w,d,y,.52*w,.52*d,y+h,tint(c,1.16),n,null,.17);
    const v=i=>[x+.52*w*cos(.17+2*PI*i/n),y+h,z+.52*d*sin(.17+2*PI*i/n)];
    for(let i=0;i<n;i++)m.tri([x,y+h*1.21,z],v(i+1),v(i),tint(c,1.24));
  });
}
function tree(m,x,z,h,j){
  const k=h/7;
  block(m,x,z,.194,.192,0,1.846,0x948c76);
  m.rect(x,z,.301,.302,3.236);
  m.rect(x,z,3.69*k,3.69*k,h+.45,2.318);
  m.disc(x,z,.112,1.71,3.06,0x7c6a58,7);
  if(m.near){
    m.disc(x,z,.134,.34,1.19,0xd1c8b2,7);
    m.disc(x,z,.123,1.18,1.8,0xaaa18c,7);
  }
  for(let i=0;i<(m.near?11:3);i++){
    const u=j+i*2.4,r=(1.38+.296*(i%3))*k*(i>8?.47:1);
    const a=x+cos(u)*r,b=z+sin(u)*r,y=3.236+(h-3.674)*i/10;
    const p=[x,2.242+i*.067,z],q=[x+.46*(a-x),y-.84,z+.46*(b-z)];
    m.beam(p,q,.079,0x776453);
    if(m.near){
      m.beam(q,[a,y,b],.053,0x8a7765);
      m.beam(q,[a+.324*sin(u),y+.24,b-.494*cos(u)],.051,0x6f6153);
      for(const s of [-1,1]){
        const ox=a+.273*s*sin(u),oz=b-.372*s*cos(u);
        const color=[0x506939,0x506e46,0x3e663b,0x617c49][(i+j+(s>0?1:0))%4];
        const tick=i*5.13+s+j,rad=j===2?.519:.312;
        const ty=y+s*.19;
        m.beam([a,y,b],[ox,ty,oz],.038,0x695d50);
        spray(m,ox,ty,oz,rad*k,rad*k*.78,rad*k*.97,color,5);
        m.foliage(()=>{
          for(let p=0;p<11;p++){
            const v=tick+p*2.4;
            const w=(.17+.042*(p%5))*k;
            const ax=ox+w*cos(v),az=oz+w*sin(v);
            const ay=ty+.222*sin(v*3.631);
            const dx=.176*k*sin(v),dz=-.176*k*cos(v);
            const h=.111*k;
            const lit=tint(color,1.02+.19*(p%3));
            m.tri([ax-dx,ay-h,az-dz],[ax+dx,ay-h,az+dz],[ax+.213*cos(v),ay+h,az+.213*sin(v)],lit);
            m.tri([ax+dx,ay-h,az+dz],[ax-dx,ay-h,az-dz],[ox,ty+.038,oz],color);
          }
        });
      }
    }
  }
  if(!m.near)spray(m,x,(3.04+h)/2,z,1.694*k,(h-3.47)/2,1.671*k,0x506f41,6);
}
function bed(m,x,z,w,d,b=.336){
  const h=b+.07;
  m.box(x,z,w-.053,d-.052,0,b,0xd6cabb,0,1,1,0x7f7766);
  m.rect(x,z,w+.06,d+.12,b+.69);
  for(const s of [-1,1]){
    m.box(x,z+s*(d/2-.079),w,.157,b-.025,h,0xf0e3d1);
    m.box(x+s*(w/2-.079),z,.158,d-.283,b-.043,h+.01,0xe3d7c7);
  }
  m.turf(()=>surface(m,x,z,w-.31,d-.317,b+.03,0x809158));
}
function beds(m){
  for(const [x,z,h,j] of [[-87.35,8.99,7.91,0],[-59.72,15.13,5.62,1],[20.995,8.37,5.42,2]]){
    bed(m,x,z,1.33,1.18,.26);
    tree(m,x,z,h,j);
    if(m.near)for(let i=0;i<5;i++){
      const u=i*2*PI/5;
      spray(m,x+.346*cos(u),.49,z+.324*sin(u),.273,.211,.182,0x547343,5);
    }
  }
  for(const x of [-85.86,-66.16]){
    bed(m,x,7.59,3.082,1.347,.83);
    if(m.near)for(let i=-2;i<=2;i++){
      panel(m,x+i*.58,8.29,.456,.27,.68,0xfff6e6,shell);
      panel(m,x+i*.58-.272,8.29,.034,.22,.749,0x998d7b);
    }
    for(let i=-1;i<=1;i++)spray(m,x+.818*i,1.06,7.58,.578,.347,.44,0x588159,m.near?6:4);
  }
  bed(m,-61.619,3.465,9.49,.927,.174);
  if(m.near)for(let i=0;i<15;i++){
    const x=-65.913+.607*i,y=.392+.091*sin(i*5.32),z=3.423+.067*cos(i*2.22);
    spray(m,x,y,z,.382,.169,.292,i%2?0x5b773e:0x475f36,4);
  }else spray(m,-61.62,.41,3.43,4.62,.202,.318,0x54743e,6);
  // The low garden border is a run of pierced concrete rings. Stems
  // remain in winter, while leaves and the flowering tips are seasonal.
  bed(m,13.61,6.21,12.96,1.24,.307);
  if(m.near)for(let i=0;i<32;i++){
    const x=7.334+.405*i;
    oculus(m,x,6.893,.354,.141,0x443e34,0xf3e8cf,9);
    if(i%2===1)continue;
    const a=x+.261,z=6.168+.146*sin(i);
    const h=.67+.16*cos(i);
    m.beam([a,.33,z],[a-.095,h,z+.043],.047,0x695f42);
    spray(m,a,h,z,.511,.229,.383,[0x72894a,0x5d6d35,0x4b733c][i%3],5);
    m.foliage(()=>{
      for(let j=0;j<3;j++){
        const u=a+.249*cos(j+i),v=h+.168+.039*j;
        panel(m,u,z+.255,.086,v,v+.086,j%2?0xe2bc69:0xb6543a);
      }
    });
  }
  if(m.near)for(const x of [10.66,19.51]){
    m.rect(x,6.194,1.347,1.26,2.151);
    m.beam([x,.4,6.067],[x+.042,1.236,6.101],.075,0x615340);
    for(let i=0;i<5;i++){
      spray(m,x+.354*cos(2.4*i),1.09+i*.138,6.159+.243*sin(2.4*i),.403,.406,.354,i%2?0x435f32:0x5a793d,5);
    }
  }
  if(!m.near){
    for(let i=0;i<8;i++)panel(m,7.94+i*1.62,6.89,1.597,.13,.5,0xe5dccb,daisies);
    spray(m,13.61,.626,6.176,6.361,.25,.431,0x637f42,8);
  }
}
// A pair of unbranded utility cycles and a concrete seat occupy the
// side apron. Their positions are illustrative, kept off all walk lines.
function cycle(m,x,z,angle,c){
  m.frame(x,z,angle,()=>{
    m.rect(.014,0,2.104,.778,1.29);
    if(!m.near)return;
    const frame=(a,b,w=.049,color=c)=>m.beam(a,b,w,color);
    const wheel=(x)=>{
      const n=18,y=.465;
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
    frame([-.452,.45,-.051],[-.509,.1,-.301],.052,iron);
  });
}
function sideApron(m){
  cycle(m,-30.92,7.34,.08,0x3c5a57);
  cycle(m,-28.51,7.73,PI+.228,0x7a4840);
  const x=-39.42,z=7.72;
  m.rect(x,z,2.674,.784,1.014);
  for(const s of [-1,1])m.box(x+s*.929,z,.251,.736,.061,.54,0xb9ad9c);
  m.box(x,z,2.64,.76,.512,.658,0xd5c9b9);
  if(!m.near)return;
  for(let i=0;i<5;i++)m.box(x,z+.143*(i-2),2.57,.117,.632,.712,i%2?0x977356:0xa38462);
}
export function tokchonStreet(m){
  pavement(m);
  mainBath(m);
  bathWings(m);
  bathCourt(m);
  noodleHouse(m);
  beds(m);
  sideApron(m);
}
