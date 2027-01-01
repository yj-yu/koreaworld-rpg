// Each fitting consumes the colour and bind transform of a real draw in
// the source course. All local distances are fractions of that draw. No
// guessed ground, replacement locomotion, or second copy of the stride.
import { fabric,model,rgb,tint,mix } from './activity-kit.mjs';
import { athletePortrait } from './skate-face.mjs';

const {sin,cos,max,min,PI,abs,pow,exp}=Math,tau=2*PI;
const ramp=(t,a,b)=>t<=a?0:t>=b?1:(t-a)/(b-a);
const bell=(t,a,s)=>exp(-(((t-a)/s)**2));
const curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const charcoal=rgb(0x14191f),pearl=rgb(0xdddde0),steel=rgb(0x8797ac);
const power=(v,n)=>Math.sign(v)*pow(abs(v),n);
const solid=(f,anchors,params)=>({...model([f.finish()],params),anchors});

function parka(p) {
  const f=fabric(),s=p.suit0,[body,zip]=s[1];
  const cloth=rgb(body.colour),trim=rgb(zip.colour),tape=tint(cloth,.38);
  const quilt=!p.inline && p.id%3!==2;
  function patch(a,t) {
    // The hem rests over both trouser tops. Shorten it at the front so
    // a leg coming forward does not cut through the jacket at the pocket.
    const hem=1-ramp(t,.02,.27),front=max(0,cos(a));
    const y=1.15*t-.542+hem*(.035+.051*front);
    const toSeam=ramp(1-cos(a),0,.048);
    const ridge=toSeam*(quilt?.036*(.5-.5*cos(7*tau*t)):.006*sin(15*tau*t+.42*sin(3*a)));
    const folds=(.25+.75*toSeam)*(.035*sin(4*a+20*t)*bell(t,.19,.18)+.015*sin(a*10+17*t));
    const end=1-.61*ramp(t,.868,1)**1.77;
    const x=sin(a)*end*(.897+.085*cos(t*tau)+.185*bell(t,.773,.144)+ridge+folds+.113*hem);
    const z=cos(a)*end*(.915+.081*cos(t*tau)-.03*t+ridge+folds+.121*hem)-.06*t+.04*hem;
    return [x,y,z];
  }
  f.grid(68,34,(u,v)=>{
    const a=tau*u,[x,y,z]=patch(a,v);
    const fabric=mix(cloth,trim,.08*ramp(v,.55,.93));
    const dark=1-.38*ramp(abs(x),.77,1.1)-.16*(1-ramp(v,.02,.085));
    return [x,y,z,tint(fabric,dark*(1+.078*cos(a*14+v*17)))];
  });
  // Piping follows the curved yoke. A vertex colour stripe alone would
  // dissolve into disconnected spots as it crosses the quilted panels.
  for (const h of [.816,.846]) f.cord(curve(96,t=>{
    const a=t*tau,[x,y,z]=patch(a,h-.115*abs(sin(a)));
    return [x+.014*sin(a),y,z+.014*cos(a)];
  }),h<.83?.012:.018,trim);
  for(const h of [.034,.09]) {
    f.cord(curve(40,t=>patch(t*tau,h)),h===.034?.018:.009,tape);
  }
  for (const sign of [-1,1]) {
    f.cord(curve(44,t=>{
      const [x,y,z]=patch(sign*.064,.013+t*.943);
      return [x,y,z+.016];
    }),.013,tape);
    f.cord(curve(18,t=>patch(sign*(.63-.21*t),.104+.237*t)),.026,tape);
    f.cord(curve(18,t=>patch(sign*(.614-.21*t),.104+.237*t)),.013,tint(trim,.82));
    f.cord(curve(28,t=>patch(sign*(1.07-.129*sin(t*PI)),.043+.766*t)),.013,tape);
    const [x,y,z]=patch(sign*.42,.333);
    f.oval([x,y-.016,z+.022],[.024,.035,.025],steel,10);
  }
  // Reflective zipper teeth, storm flap and pull tab on the original
  // jacket axis. The cloth follows the original hips and shoulder lean.
  // The unquilted zipper tape bridges the panel at the front. Lift
  // every edge and tooth relative to the shell, including at the collar.
  f.grid(6,44,(u,v)=>{
    const [x,y,z]=patch(.132*(u-.5),.013+.943*v);
    return [x,y,z+.022+.009*sin(u*PI),abs(u-.5)<.25?tape:tint(trim,.85)];
  },false);
  for(let i=0;i<25;i++) {
    const [x,y,z]=patch(0,.045+.036*i);
    f.oval([x,y,z+.04],[.026,.0048,.009],i%2?steel:pearl,6);
  }
  f.cord(curve(8,t=>{
    const [x,y,z]=patch(0,.81+t*.089);return [x+.019*sin(PI*t),y,z+.11-.054*t];
  }),.019,steel);
  return solid(f,[body]);
}

function collar(p) {
  const anchor=p.suit0[1][2],f=fabric(),skin=rgb(anchor.colour);
  const trim=rgb(p.suit0[0][3].colour),fabricColour=rgb(p.suit0[1][0].colour);
  f.grid(32,8,(u,t)=>{
    const a=tau*u,r=.755-.123*t+.15*bell(t,.11,.28);
    return [r*sin(a),t-.5,r*cos(a),tint(skin,.60+.34*t)];
  });
  f.grid(64,17,(u,t)=>{
    const a=tau*u,r=1.47-.33*t+.068*sin(PI*t)+.019*cos(31*a);
    const colour=t<.21?fabricColour:trim;
    return [r*sin(a),-.448+.54*t+.035*cos(2*a)-.076*max(cos(a),0),
      r*.895*cos(a),tint(colour,.78+.125*cos(31*a)+.14*sin(PI*t))];
  });
  f.grid(48,6,(u,t)=>{
    const a=tau*u,w=1.159-.6*t;
    return [w*sin(a),.092+.035*cos(2*a)-.076*max(cos(a),0)+.043*sin(t*PI),
      w*.895*cos(a),tint(trim,.87-.48*t)];
  });
  return solid(f,[anchor]);
}

// One continuous garment per limb. The two halves meet on a third
// frame following the bend bisector. All three share the original elbow
// or knee pivot. Distances below are in metres in the neutral pose.
function pairedSleeves(rows,arm,inline,trim) {
  const limbs=rows.map(r=>({joint:r[0][0],upper:r[1][0],lower:r[1][1]}));
  const meshes=limbs.map(({joint,upper,lower},i)=>{
    const f=fabric(),front=arm?-1:1,outer=i?1:-1;
    const high=upper.size[1],low=lower.size[1];
    const scale=upper.size[0],cap=arm?.65*scale:.39*scale;
    const base=rgb(upper.colour),end=rgb(lower.colour);
    const middle=(upper.size[0]+lower.size[0])*.5;
    const minY=-low+(arm?.24:-.12)*scale,maxY=high+cap;
    f.grid(32,56,(u,v)=>{
      const a=tau*u,y=minY+v*(maxY-minY);
      const t=max(-1,min(1,y/(y<0?low:high)));
      const inside=max(0,-front*cos(a)),rad=sin(a)*outer;
      const seam=bell(t,.06,.06);
      const bend=bell(t,0,.27),nearHand=1-ramp(t,-.88,-.58);
      const radius=middle+(t<0?lower.size[0]-middle:scale-middle)*abs(t);
      const fold=.033*sin(38*t+1.6*sin(a))*bend+.023*sin(12*t+3*a)+.017*cos(5*a+9*t);
      const bulk=(arm?.965:.99)+.081*bell(t,.57,.42)+.05*bell(t,-.44,.24);
      const edge=1-(arm?.026:.11)*nearHand+.018*nearHand*sin(a*15)-.03*seam;
      const rounding=y>high?Math.sqrt(max(0,1-((y-high)/cap)**2)):1;
      const r=radius*rounding*(edge*bulk+fold-.072*bend*inside);
      const depth=arm?.96:1.01;
      const stripe=arm && (t>.674 && t<.763 || t>.818 && t<.855);
      const dye=mix(end,base,ramp(t,-.37,.16));
      const panels=rad>.972 && t<.67?.21:0;
      const c=stripe?trim:mix(dye,trim,panels);
      const shade=1-.31*nearHand-.17*inside*bend+.82*fold-.085*seam+.063*sin(3*a);
      return [r*sin(a),y,r*depth*cos(a),tint(c,shade)];
    });
    if (arm) {
      // A folded, ribbed cuff hides the wrist seam through the full swing.
      f.grid(48,15,(u,v)=>{
        const a=tau*u, h=.31-.39*v+.086*ramp(v,.78,1);
        const r=scale*(.797+.028*sin(a*23)+.069*bell(v,.52,.32)-.292*ramp(v,.79,1));
        const dye=v>.43 && v<.64?trim:tint(end,.65);
        return [r*sin(a),-low+h*scale,r*.969*cos(a),tint(dye,.82+.13*sin(a*23))];
      },true,true);
    }
    if (inline) {
      const gear=arm?joint:rows[i][0][1],shell=rgb(gear.colour),mid=joint.size[0];
      f.grid(24,12,(u,v)=>{
        const a=tau*u,b=PI*(v-.5),r=cos(b),inset=arm?.57:.66;
        const ridge=.9+.12*cos(b*3);
        const padding=1+.1*bell(abs(v-.5),.28,.043);
        return [.94*mid*r*padding*sin(a),1.12*mid*sin(b),front*mid*(inset+.56*r*cos(a)),
          tint(shell,ridge*(.91+.08*sin(4*a)))];
      },true,front<0);
    }
    const m=f.finish(),position=m.geometry.attributes.position;
    m.skin=k=>{
      const y=position.getY(k),reach=y<0?low:high;
      const t=ramp(abs(y)/reach,0,arm?.51:.45);
      return [i*3+1,i*3+(y<0?2:0),t*t*(3-2*t)];
    };
    return m;
  });
  return {...model(meshes,{bones:6}),anchors:[limbs[0].joint],limbs};
}

function glove(p,side) {
  const arm=p['arm'+side],anchor=arm[1][1],f=fabric();
  const leather=p.inline?rgb(arm[0][1].colour):mix(rgb(p.suit0[0][3].colour),charcoal,.36);
  const seam=mix(leather,pearl,.18),pad=tint(leather,.52);
  const w=arm[0][1].size[0];
  f.grid(22,15,(u,t)=>{
    const a=tau*u,r=w*(.751+.099*sin(t*PI)+.18*bell(t,.12,.063));
    const c=t<.28?pad:leather;
    return [r*sin(a),w*(1.975*t-.988),r*.777*cos(a),tint(c,.85+.16*sin(PI*t))];
  });
  for (let j=0;j<4;j++) {
    const x=w*side*(j-1.5)*.381,len=w*[1.11,1.27,1.17,.889][j];
    const mid=t=>[x*(1-.128*t),w*.69+len*(t-.179*t*t),w*(.034+.558*t*t)];
    const r=w*(.224-j*.009);
    f.cord(curve(9,mid),t=>r*(1-.102*t),leather,9);
    f.oval(mid(1),[r*.89,r*.921,r*.92],tint(leather,.963),8);
    f.oval([x,w*.889,-w*.321],[r*.83,r*1.266,r*.62],pad,8);
  }
  const thumb=t=>[w*side*(-.618-.358*sin(2.39*t)),w*(.03+.888*t),w*(.065+.613*t)];
  f.cord(curve(9,thumb),t=>w*(.343-.126*t),leather,10);
  f.oval(thumb(1),[w*.226,w*.226,w*.226],leather,8);
  f.cord(curve(24,t=>[w*.801*sin(t*tau),-w*.411,w*.643*cos(t*tau)]),w*.047,seam);
  return {...solid(f,[anchor]),ref:anchor.size,wrist:true};
}

function boot(p) {
  const pair=[p['skate-1'],p.skate1],f=fabric();
  const anchors=pair.map(a=>a[2][0]);
  const base=rgb(anchors[0].colour),thread=rgb(pair[0][2][1].colour);
  const band=rgb(pair[0][0][1].colour),sole=mix(base,charcoal,.61);
  function surface(a,t){
    const taper=ramp(t,.2,.52),w=.538+.055*bell(t,.18,.26)-.085*taper+.09*bell(t,.76,.24);
    const z0=-.023-.124*taper;
    const length=.502-.158*taper;
    return [power(sin(a),.88)*w,-.5+t*1.79,z0+power(cos(a),.82)*length];
  }
  f.grid(34,24,(u,t)=>{
    const a=tau*u,body=t<.108?sole:t>.87?band:base;
    return [...surface(a,t),tint(body,.81+.18*cos(a*2.1)+.056*sin(t*25))];
  });
  for(const t of [.024,.12,.89,.984]) f.cord(curve(38,u=>surface(tau*u,t)),.029,t<.2?sole:band);
  for(const s of [-1,1]) {
    f.cord(curve(16,t=>surface(s*.71,.18+.677*t)),.025,tint(base,.52));
    f.cord(curve(14,t=>surface(s*(.92+1.55*t),.48+.15*sin(PI*t))),.023,band);
    for(let i=0;i<5;i++) {
      const t=.272+.108*i;
      const [x,y,z]=surface(s*.49,t);
      f.oval([x,y,z],[.052,.067,.027],steel,8);
      f.cord(curve(7,u=>{
        const [a,b,c]=surface(s*.49*(1-2*u),t+.075*u);
        return [a,b,c+.022+.02*sin(PI*u)];
      }),.021,thread);
    }
  }
  f.oval([0,-.357,-.03],[.557,.13,.502],sole,16);
  return solid(f,anchors,{double:true});
}

function chassis(anchors) {
  const f=fabric(),alloy=rgb(anchors[0].colour);
  // The wheels are visible below the boot. Forks bracket both sides of
  // each axle without moving the wheel centres or the contact patch.
  for (const side of [-1,1]) {
    f.grid(32,5,(u,t)=>{
      const a=tau*u,x=side*.473+.066*power(sin(a),.35),z=.473*power(cos(a),.35);
      return [x,.064+t*.369,z,t>0 && t<1?alloy:steel];
    });
    for(let j=0;j<4;j++){
      const z=(j-1.5)*.251;
      f.oval([side*.472,-.063,z],[.061,.391,.034],steel,10);
      f.oval([side*.512,-.342,z],[.058,.107,.017],charcoal,8);
    }
  }
  return solid(f,anchors);
}

function wheel(anchors) {
  const f=fabric(),c=rgb(anchors[0].colour);
  // One unit radius about X. Keep the original contact point at -1.
  f.grid(22,10,(u,t)=>{
    const a=u*tau,b=(t-.5)*PI,x=sin(b),r=.66+.34*cos(b);
    return [x,r*cos(a),r*sin(a),tint(c,.84+.14*cos(b*4))];
  });
  for (const s of [-1,1]) f.grid(20,5,(u,t)=>{
    const a=tau*u,r=.67*t,x=s*(.86+.146*t);
    return [x,r*cos(a),r*sin(a),t<.27?steel:t<.8?charcoal:tint(c,.59)];
  },true,s>0);
  return solid(f,anchors);
}

function runner(anchors) {
  const f=fabric();
  f.grid(32,6,(u,t)=>{
    const a=tau*u,x=.29*power(sin(a),.35),z=.5*power(cos(a),.49);
    return [x,t-.5+.36*ramp(abs(z),.38,.5)**2,z,tint(steel,.54+.41*t)];
  });
  return solid(f,anchors,{double:true});
}

export async function skateKit(p) {
  const pair=name=>[p[name+'-1'],p[name+'1']];
  const arms=pair('arm'),legs=pair('leg'),boots=pair('skate');
  const trim=rgb(p.suit0[0][3].colour);
  const models=[...await athletePortrait(p),parka(p),collar(p),
    pairedSleeves(arms,true,p.inline,trim),pairedSleeves(legs,false,p.inline,trim),
    glove(p,-1),glove(p,1),boot(p)];
  const remove=[];
  for(const slot of [p.head0,p.cap0,...pair('face')]) remove.push(...slot.flat());
  remove.push(...p.suit0[1],...p.suit0[0].slice(1));
  for (const piece of [...legs,...arms]) remove.push(...piece[1],...piece[0]);
  for (const shoe of boots) remove.push(...shoe[0],...shoe[2].slice(0,3));
  if (p.inline) {
    const rail=boots.map(b=>b[2].at(-1));
    remove.push(...rail);
    models.push(chassis(rail));
    const all=boots.flatMap(b=>b[0].slice(2));
    for (const colour of new Set(all.map(a=>a.colour))) models.push(wheel(all.filter(a=>a.colour===colour)));
  } else {
    const steel=boots.map(b=>b[2].at(-1));
    remove.push(...steel);
    models.push(runner(steel));
  }
  return {models,remove};
}
