// Jangchung Arena, as rebuilt from 2012 to 2015.
// Sources: operator facts (circular plan, steel dome, 26.53 m high, three floors
// above ground), Seoul city notes on the rebuild (curves after the fan dance,
// round window band, a screen on the front), the OpenStreetMap outline, one
// photograph of the entrance corner and an aerial view of January 2026 (the
// dome is white and runs to the edge of the roof).
// Estimates: which way the corner looks (north, between Dongguk University
// station and Dongho-ro), how far the skin runs round the building, the heights
// of the parts, the back, the front gate and the lit rooms. Posters are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,sin,cos,sqrt,hypot,PI}=Math;
const polar=(deg,r)=>[r*sin(deg*PI/180),-r*cos(deg*PI/180)];
const ringOf=(r,n)=>Array.from({length:n},(_,i)=>polar(i*360/n,r).map(fix));

// Plan of the parts: bearings in degrees, lengths in metres.
const WALL=33.4, SEG=4.5, PANEL=3.75, END=157.5, GLASS=7, BACK=-22;
// Smooth line through [bearing, value] rows.
const line=rows=>a=>{
  if(a<=rows[0][0])return rows[0][1];
  for(let i=1;i<rows.length;i++)if(a<=rows[i][0]){
    const [p,q]=rows[i-1],[r,s]=rows[i],t=(a-p)/(r-p);
    const m=(k)=>k<=0||k>=rows.length-1?(k<=0?(rows[1][1]-rows[0][1])/(rows[1][0]-rows[0][0]):(rows.at(-1)[1]-rows.at(-2)[1])/(rows.at(-1)[0]-rows.at(-2)[0])):(rows[k+1][1]-rows[k-1][1])/(rows[k+1][0]-rows[k-1][0]);
    const h=r-p,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*q+(t3-2*t2+t)*h*m(i-1)+(3*t2-2*t3)*s+(t3-t2)*h*m(i);
  }
  return rows.at(-1)[1];
};
const crest=line([[-7,19.4],[0,17.6],[10,16],[22,14.6],[45,13],[80,11.4],[120,7.6],[END,.6]]);
const hem=a=>a<=37.5?GLASS:a<67.5?-2+(GLASS+2)*sqrt(max(0,1-((a-37.5)/30)**2)):-4;
const base=line([[-6,37.2],[40,37],[90,36.5],[END,35.7]]);
const near=a=>max(0,1-max(0,a)/50);
// Outer face of the skin at a bearing and a share of its height.
const skinR=(a,t)=>base(a)+.75*sin(PI*min(1,t))*(1-near(a)*.6)*(a>120?(END-a)/(END-120):1)+.85*near(a)*t;
const thick=(a,t)=>.3+.25*t+.75*near(a)*t;

export function place(heightAt) {
  const x=2540.8,z=924,g=heightAt(x,z);
  return {
    id:'jangchung-arena',name:'장충체육관',english:'Jangchung Arena',gu:'중구',x,z,h:25.9,r:42,
    levels3:{front:fix(heightAt(x,z-37)-g),gate:fix(heightAt(...polar(-52,37).map((v,i)=>v+[x,z][i]))-g),top:25.9},
    tile:'5_1',
    parcels:[{index:626,was:3.5,h:6,tint:[128,132,136],at:[2537.13,923.22],
      key:'bf0ef6f8981fb013a1154fc4bece7a1b7a8cff855e43e40d8f6dfc057c7478b8',
      pts:ringOf(28,16).map(([a,b])=>[fix(a+x),fix(b+z)])}],
    // A low side building of the arena, mapped apart. The game showed it as a shop.
    hidden:[{index:186,key:'c0526b83df266314c8531656d71903dcbc095c8976e6414d7e16281fa74ff0b6'}],
    pins:[{x,z,h:26,name:'장충체육관',english:'Jangchung Arena'}],
  };
}

// Block letters on the 16 unit grid of kit().
const glyphs={
  장:[15,'11 81/41 43 06/43 86/b0 b6/b3 d3/57 87 99 8b 5b 49 57'],충:[14,'50 80/22 b2/62 25/62 b5/06 c6/66 68/58 88 9a 8b 5b 4a 58'],
  체:[16,'30 50/12 72/42 0a/42 7a/75 a5/a1 ab/d0 db'],육:[14,'50 70 81 82 73 53 42 41 50/05 c5/45 47/85 87/18 a8 ac'],
  관:[15,'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb'],
  J:[9,'61 68 5a 2a 08'],A:[11,'1a 51 9a/27 77'],N:[11,'1a 11 9a 91'],G:[11,'81 21 12 19 2a 8a 86 56'],C:[11,'81 21 12 19 2a 8a'],
  H:[11,'11 1a/91 9a/15 95'],U:[11,'11 18 2a 7a 88 81'],R:[11,'1a 11 71 82 84 75 15/55 9a'],E:[10,'91 11 1a 9a/15 75'],' ':[7,''],
};
const span=(text,k)=>[...text].reduce((s,c)=>s+glyphs[c][0],0)*k;

export async function build(site) {
  const k=kit(site,[['rail',[176,180,182]],['sign',[214,216,212],[206,204,190]],['slot',[28,31,35]],['edge',[158,161,165]],['coping',[112,117,122]],['step',[150,148,143]]],.55,512);
  const {cell,uv,png,strip,face,put,box,detail}=k, {x,z}=site, {front,gate}=site.levels3;
  const P=(a,r,y)=>{const [u,v]=polar(a,r);return [x+u,y,z+v];};
  const Q=(a,r)=>{const [u,v]=polar(a,r);return [x+u,z+v];};

  // Skin: eight upright panels of 2.4 m, drawn over the full height (-4 to 20 m).
  // Joints are staggered, and pale slats lie in them here and there.
  const LOW=-4, HIGH=20;
  cell('skin',0,0,324,312,(u,v,i,j)=>{
    const c=floor(i/40), a=i%40, y=HIGH-(HIGH-LOW)*v;
    const cuts=[0,1,2,3].map(n=>-1+n*5.2+floor(4*hash(c,n+3))*.9);
    let d=9,at=0; cuts.forEach((q,n)=>{if(Math.abs(y-q)<Math.abs(d)){d=y-q;at=n;}});
    const row=cuts.filter(q=>q<y).length;
    let tone=[156,156,155].map(q=>q*(.965+.06*hash(c+2,row)));
    tone=tone.map(q=>q*(1+.02*(hash(i,j>>3)-.5)));
    const pale=hash(c+5,at)>.38;
    if(pale&&Math.abs(d)<.19)return pair([186,188,185],[7,7,7]);
    if(a<1||pale&&Math.abs(d)<.27||Math.abs(d)<.05)return pair([92,95,99],[3,3,4]);
    return pair(tone,[4,4,5]);
  });
  // Curtain wall: five bays of 2.4 m, 8.6 m high. The foot row is drawn apart.
  cell('curtain',328,0,184,136,(u,v,i,j)=>{
    const bay=floor(i/36), a=i%36, rows=[0,16,56,96,132], r=rows.findLastIndex(q=>j>=q), t=(j-rows[r])/(rows[r+1]-rows[r]||1);
    if(a<2||rows.includes(j)||j===131)return pair([142,150,150],[14,14,13]);
    let day=mix([126,150,144],[72,98,94],v*.8+.2*t);
    if(hash(bay+3,r)>.6)day=mix(day,[156,176,168],.45);
    // Stairs behind the glass.
    if(bay===2&&r>0&&(a+Math.round(t*30))%36<6)day=mix(day,[176,186,180],.2);
    const lit=hash(bay+11,r+2)>.6;
    return pair(day,lit?mix([168,164,140],[108,104,84],t):[10,15,15]);
  });
  // Doors: four leaves, 2.4 m wide, 2.9 m high.
  cell('door',328,140,92,76,(u,v,i,j)=>{
    if(i%22<2||j<2||j>=70)return pair([126,132,134],[24,22,18]);
    if(j===17||j===16)return pair([112,118,120],[20,18,15]);
    if(j>40&&j<44&&(i%44>18&&i%44<26))return pair([186,188,186],[60,56,48]);
    return pair(mix([78,98,96],[40,52,54],v),mix([176,166,134],[112,102,78],v));
  });
  // Round window band of the drum, four panes in 5.25 m.
  for(let n=0;n<3;n++)cell('band'+n,424,140+n*50,88,46,(u,v,i,j)=>{
    const a=i%21, p=floor(i/21);
    if(a<2||j<2||j>39||j===12)return pair([148,153,154],[9,9,9]);
    let day=mix([104,126,124],[52,68,70],v); if(hash(p+n*5,j>12?1:2)>.66)day=mix(day,[150,166,162],.45);
    return pair(day,hash(p+n*7,4)>.62?mix([164,154,122],[104,96,74],v):[9,13,14]);
  });
  // Zinc grey standing seams of the swelling drum and the outer roof, 2.75 m wide.
  const seams=(tone,n,w,h,rows)=>(u,v,i,j)=>{
    const s=(u*n)%1, one=1/(w/n), c=floor(u*n);
    const f=s<one?1.2:s<one*2?.72:.97+.05*hash(c,floor(v*rows)+n);
    return pair(tone.map(q=>q*f*(j<1&&rows>1?.8:1)),[4,4,5]);
  };
  cell('zinc',328,220,92,70,seams([122,128,132],6,88,66,1));
  cell('eaves',0,316,92,96,seams([132,137,140],6,88,92,1));
  cell('dome',96,316,92,96,(u,v,i,j)=>{ // White sheet, a thin dark joint every 1.8 m and pale streaks of rain.
    const s=i%30, c=floor(i/30);
    return pair([212,213,211].map(q=>q*(s<1?.8:.97+.03*hash(c,floor(v*2)+5)+.015*hash(i>>1,j>>4))*(j<1?.9:1)),[5,5,6]);
  });
  // Openings with slats, granite of the foot, plain dark panels.
  cell('louvre',192,316,92,60,(u,v,i,j)=>i<2||i>85||j<2||j>53?pair([150,155,157],[5,5,5]):pair(j%8<3?[150,155,157]:j%8<4?[96,101,104]:[34,38,42],[4,4,5]));
  cell('stone',288,316,124,60,(u,v,i,j)=>pair([164,160,154].map(c=>c*(i%30===0||j%14===0?.84:.95+.07*hash(floor(i/30)+floor(j/14)*9,3)+.03*hash(i,j))),[4,4,4]));
  cell('back',416,316,92,92,(u,v,i,j)=>pair([98,102,107].map(c=>c*(i%22===0||j%29===0?.76:.97+.05*hash(floor(i/22),floor(j/29)))),[3,3,4]));
  cell('screen',192,380,92,60,(u,v,i,j)=>pair(i<2||j<2||i>85||j>53?[84,88,92]:[20,22,26].map(c=>c*(i%11===0||j%9===0?1.35:1)),[5,6,8]));

  // A surface swept round the centre from profile points [r, y], ground side first.
  const sweep=(a,A,[r,y],[R,Y],name,l=0,q=1,b=0,t=1)=>face([P(a,r,y),P(a,R,Y),P(A,R,Y),P(A,r,y)],Array.isArray(name)?name:uv(name,q,l,1-b,1-t));

  // Drum: granite foot, window band, swelling seamed metal, then the roof edge.
  const tube=[[33.3,5.6],[34.35,5.75],[35.05,6.6],[35.3,8],[35.3,9.6],[35.15,11],[34.75,12.3],[34.1,13.3],[33.6,13.6]];
  const lengths=[0]; tube.slice(1).forEach((p,i)=>lengths.push(lengths[i]+hypot(p[0]-tube[i][0],p[1]-tube[i][1])));
  const isGate=a=>a>=-58.5&&a<-45, n=360/SEG;
  for(let i=0;i<n;i++){
    const a=-180+i*SEG, A=a+SEG, covered=a>=BACK+4&&A<=0||a>=0&&A<=36;   // inside the entrance corner
    const s=strip(Q(a,WALL),Q(A,WALL)), l=s.length;
    if(!covered){
      if(isGate(a)){
        // The front gate stands back in the wall.
        put(s,0,l,gate-.1,gate+2.9,-1.3,'door');
        s.cap(0,l,gate-.1,-1.3,0,uv('step'));
        s.cap(0,l,gate+2.9,0,-1.3,uv('soffit')); put(s,0,l,gate+2.9,5.6,0,'band'+i%3,0,.5,.3,1);
        put(s,0,l,-4,gate-.1,0,'stone',0,l/12,0,.6);
        if(a===-58.5)s.end(0,gate-.1,gate+2.9,0,-1.3,uv('coping'));
        if(A===-45)s.end(l,gate-.1,gate+2.9,-1.3,0,uv('coping'));
      }else{
        put(s,0,l,-4,1.4,0,'stone',(i%4)*.22,(i%4)*.22+l/12,0,1);
        put(s,0,l,1.4,5.6,-.25,'band'+floor(hash(i,3)*3),(i%2)*.5,(i%2)*.5+.5);
        s.cap(0,l,1.4,-.25,0,uv('coping'));
        detail(()=>box(s,-.09,.09,1.4,5.6,-.25,.06,'rail'));
        // Service doors at the back.
        if(a===175.5||a===-139.5){box(s,.05,l-.05,.6,3.75,0,.14,'coping');put(s,.15,l-.15,.7,3.6,.16,'door');}
      }
      // Slatted openings high in the metal, in groups.
      const open=(a>=-31.5&&A<=-22.5)||a>=150&&(i%4<2)||a<-90&&(i%4<2);
      const screen=isGate(a);
      for(let q=0;q<tube.length-1;q++){
        if(screen&&q>=2&&q<5)continue;
        const b=lengths[q]/lengths.at(-1), t=lengths[q+1]/lengths.at(-1);
        if(open&&q===4)continue;
        sweep(a,A,tube[q],tube[q+1],'zinc',0,1,b,t);
      }
      if(open){
        const [p,q]=[tube[4],tube[5]], In=v=>[v[0]-.3,v[1]];
        sweep(a,A,In(p),In(q),'louvre');
        sweep(a,A,p,In(p),'coping'); sweep(a,A,In(q),q,'coping');
        for(const e of [a,A]){const f=[P(e,...p),P(e,...q),P(e,...In(q)),P(e,...In(p))];face(e===a?f:f.reverse(),uv('coping'));}
      }
      if(screen){
        // Dark display band on the front, flat plates before the metal.
        const w=(a+58.5)/SEG/3;
        sweep(a,A,[35.05,6.6],[35.75,6.6],'soffit'); sweep(a,A,[35.75,6.6],[35.7,11],'screen',w,w+1/3);
        sweep(a,A,[35.7,11],[35.15,11],'coping');
        for(const [e,o] of [[-58.5,a],[-45,A]])if(e===o){const f=[P(e,34.4,6.6),P(e,34.4,11),P(e,35.7,11),P(e,35.75,6.6)];face(e===-58.5?f:f.reverse(),uv('coping'));}
      }
    }else sweep(a,A,tube[7],tube[8],'zinc',0,1,.9,1);
    // Gutter, then the outer part of the dome.
    const roof=[[33.6,13.6],[33.25,13.5],[33,13.95],[30.2,15.85],[27.2,17.5]];
    sweep(a,A,roof[0],roof[1],'coping'); sweep(a,A,roof[1],roof[2],'coping');
    sweep(a,A,roof[2],roof[3],'dome',0,1,0,.5); sweep(a,A,roof[3],roof[4],'dome',0,1,.5,1);
    // Dome: a flat arc with two low steps near its edge.
    const D=[[27.2,17.5],[25,18.6],[24.8,18.85],[21.8,20.15],[21.6,20.4],[17.5,21.95],[13,23.35],[8.5,24.4],[4,25.05]];
    D.slice(1).forEach((p,q)=>sweep(a,A,D[q],p,q===1||q===3?'edge':'dome',0,q>5?.6:1,q%2*.5,q%2*.5+.5));
    if(i%2===0){const E=A+SEG; // the crown, twice as wide segments
      sweep(a,E,[4,24.95],[3.4,25.6],'edge'); sweep(a,E,[3.4,25.6],[1.2,25.85],'dome',0,.6);
      face([P(a,1.2,25.85),P(a,.02,site.h),P(E,1.2,25.85)],uv('edge').slice(0,3));}
    detail(()=>{
      // Handrail along the roof edge.
      const e=strip(Q(a,33.45),Q(A,33.45));
      box(e,0,e.length,14.55,14.62,-.06,0,'rail'); e.surface(0,e.length,14.1,14.14,0,uv('rail'));
      box(e,-.03,.03,13.5,14.56,-.06,0,'rail');
    });
  }

  // The skin: one panel per step, eight rows. Its end leans out to a prow.
  const lean=t=>-6.2*t**1.1, rows=8, share=q=>q/rows;
  const Y=(a,t)=>hem(a)+(crest(a)-hem(a))*t;
  const vv=y=>1-(y-LOW)/(HIGH-LOW);
  const skinUV=(c,w,ys)=>{ // column, width in columns, heights in the order of the points
    const [o,,e]=uv('skin'), at=(u,y)=>[o[0]+(e[0]-o[0])*u,e[1]+(o[1]-e[1])*vv(y)];
    return ys.map((y,i)=>at((c+(i<2?w:0))/8+.0005,y));
  };
  const steps=END/PANEL, pt=(a,t,d=0,y=Y(a,t))=>P(a,skinR(a,t)-d,y);
  const terrace=a=>min(12.9,crest(a)-.45);
  let last=-1;
  for(let i=0;i<steps;i++){
    const a=i*PANEL,A=a+PANEL; let c=floor(hash(i,17)*8); if(c===last)c=(c+3)%8; last=c;
    for(let q=0;q<rows;q++){
      const t=share(q),T=share(q+1);
      face([pt(a,t),pt(a,T),pt(A,T),pt(A,t)],skinUV(c,1,[Y(a,t),Y(a,T),Y(A,T),Y(A,t)]));
      // Back of the skin above the roof behind it.
      if(Y(a,T)>terrace(a)-.6)face([pt(A,t,thick(A,t)),pt(A,T,thick(A,T)),pt(a,T,thick(a,T)),pt(a,t,thick(a,t))],uv('back',0,.7,1-t,1-T));
    }
    face([pt(a,1),pt(a,1,thick(a,1)),pt(A,1,thick(A,1)),pt(A,1)],uv('edge'));
    if(A<=67.5)face([pt(a,0,1),pt(a,0),pt(A,0),pt(A,0,1)],uv('soffit'));
    // Roof between the skin and the drum.
    const inner=b=>{const y=terrace(b),t=(y-hem(b))/(crest(b)-hem(b));return skinR(b,t)-thick(b,t)+.15;};
    face([P(a,inner(a),terrace(a)),P(a,33.4,terrace(a)),P(A,33.4,terrace(A)),P(A,inner(A),terrace(A))],uv('eaves'));
  }
  for(let q=0;q<rows;q++){const t=share(q),T=share(q+1);face([pt(END,t),pt(END,T),pt(END,T,1.2),pt(END,t,1.2)],uv('edge'));}
  // The prow: the panels run on to a leaning edge with a broad bevel.
  const Yp=t=>GLASS+(crest(lean(t))-GLASS)*t, pp=(t,d=0)=>P(lean(t),skinR(0,t)-d,Yp(t));
  for(let q=0;q<rows;q++){
    const t=share(q),T=share(q+1), w=v=>-lean(v)/PANEL, o=skinUV(5,1,[0,0,0,0])[2][0], per=o-skinUV(5,1,[0,0,0,0])[0][0];
    const at=(v,y,u)=>[o-per*u,skinUV(5,1,[y,y,y,y])[0][1]];
    const quad=[pp(t),pp(T),pt(0,T),pt(0,t)], m=[at(t,Yp(t),w(t)),at(T,Yp(T),w(T)),at(T,Y(0,T),0),at(t,Y(0,t),0)];
    if(q)face(quad,m);else face(quad.slice(1),m.slice(1));
    // Bevel, then the back.
    const cut=v=>.35+1.9*v*(1-.35*v);
    const bk=v=>P(lean(v)-cut(v),skinR(0,v)-.35-.65*v,Yp(v)), zero=v=>pt(0,v,thick(0,v));
    face([bk(t),bk(T),pp(T),pp(t)],uv('edge'));
    face([zero(t),zero(T),bk(T),bk(t)],uv('back',0,.7,1-t,1-T));
    if(q===rows-1)face([pp(T),bk(T),zero(T),pt(0,T)],uv('edge'));
  }

  // Glass under the skin. Two entrances stand back below thin canopies.
  const G=a=>base(a)-.3, foot=front, floorY=foot+2.9, entry=i=>i===5||i===6||i===10||i===11;
  const curtain=(s,i,Y0,Y1)=>{ // the drawing starts at the head of the glass
    const l=s.length, H=GLASS-foot, v=y=>(y-foot)/H, u=(i%5)/5;
    put(s,0,l,Y0,Y1,0,'curtain',u,u+.2,max(0,v(Y0)),v(Y1));
  };
  for(let i=0;i<18;i++){
    const a=i*PANEL,A=a+PANEL, s=strip(Q(a,G(a)),Q(A,G(A))), l=s.length;
    const door=entry(i);
    if(door){
      curtain(s,i,floorY,GLASS);
      put(s,0,l,foot-.05,floorY,-1.2,'door'); s.cap(0,l,floorY,0,-1.2,uv('light')); s.cap(0,l,foot,-1.2,0,uv('step'));
      if(!entry(i-1))s.end(0,foot-.05,floorY,0,-1.2,uv('coping')); if(!entry(i+1))s.end(l,foot-.05,floorY,-1.2,0,uv('coping'));
      box(s,entry(i-1)?0:-.5,entry(i+1)?l:l+.5,floorY+.05,floorY+.3,0,1.35,'rail');
    }else{curtain(s,i,foot,GLASS); put(s,0,l,foot-.6,foot+.25,.06,'coping');}
    s.surface(0,l,-4.4,foot,0,uv('coping'));
    detail(()=>{
      const top=min(GLASS,hem(a)+.3);
      if(top>foot+.4){box(s,-.06,.06,door||entry(i-1)?floorY:foot,top,0,.13,'rail');
        for(const y of [floorY,floorY+2.6,GLASS-1])if(y<top)box(s,0,l,y-.05,y+.05,0,.09,'rail');}
      if(door)for(const m of [.3,.7]){const c=l*m;box(s,c-.09,c+.09,floorY+.3,floorY+.52,.95,1.2,'light');}
    });
  }

  // Return wall from the corner to the drum: glass, then plain dark panels.
  {
    const s=strip(Q(BACK,WALL),Q(0,G(0))), l=s.length, bays=6, w=l/bays, slats=1.5;
    for(let j=0;j<bays;j++){
      const H=GLASS-foot;
      put(s,j*w,(j+1)*w,foot,GLASS,0,'curtain',(j%5)/5,(j%5)/5+.2);
      put(s,j*w,(j+1)*w,foot-.6,foot+.25,.06,'coping');
      detail(()=>{box(s,(j+1)*w-.12,(j+1)*w,foot,GLASS,0,.13,'rail');for(const y of [floorY,floorY+2.6,GLASS-1])box(s,j*w,(j+1)*w,y-.05,y+.05,0,.09,'rail');});
    }
    s.surface(0,l,-4.4,foot,0,uv('coping'));
    const wall=13.5;
    for(let y=GLASS;y<wall-.1;y+=1.625)put(s,0,slats,y,y+1.625,.02,'louvre',0,.6);
    for(let j=0;j<2;j++){const p=slats+(l-slats)*j/2,q=slats+(l-slats)*(j+1)/2;put(s,p,q,GLASS,wall,.05,'back',0,1);}
    box(s,0,l,GLASS-.12,GLASS+.12,0,.16,'rail');
    s.cap(0,l,wall,-.4,.05,uv('edge'));
    const e=strip(Q(0,G(0)),Q(BACK,WALL)); e.surface(0,l,12.8,wall,-.4+.8,uv('back'));
    detail(()=>{box(s,0,l-.6,wall+.95,wall+1.02,-.3,-.24,'rail');for(let m=0;m<l-1;m+=1.5)box(s,m,m+.05,wall,wall+.96,-.3,-.24,'rail');});
    // Roof of the corner.
    const T=[Q(0,G(0)),Q(0,33.3),Q(-11,33.3),Q(BACK,WALL)].map(([a,b])=>[a,12.9,b]);
    face([T[0],T[3],T[2]],uv('eaves').slice(0,3)); face([T[0],T[2],T[1]],uv('eaves').slice(0,3));
  }

  // Front gate on the station side: a curved canopy on slim posts, and steps.
  for(let i=0;i<5;i++){
    const a=-63+i*SEG,A=a+SEG, o=36.9;
    sweep(a,A,[WALL-.1,4.1],[o,4.1],'light'); sweep(a,A,[o,4.1],[o,4.65],'edge'); sweep(a,A,[o,4.65],[WALL-.1,4.75],'coping');
    if(i===0)face([P(a,WALL-.1,4.1),P(a,WALL-.1,4.75),P(a,o,4.65),P(a,o,4.1)],uv('edge'));
    if(i===4)face([P(A,o,4.1),P(A,o,4.65),P(A,WALL-.1,4.75),P(A,WALL-.1,4.1)],uv('edge'));
    for(let q=0;q<3;q++){const r=36.6-q*.36,y=gate-.55+q*.15;sweep(a,A,[r,q?y-.15:-3],[r,y],'step');sweep(a,A,[r,y],[q<2?r-.36:WALL-.1,y],'step');}
    if(i===0||i===4){const e=i?A:a,f=[P(e,WALL-.1,-3),P(e,WALL-.1,gate-.25),P(e,36.6,gate-.25),P(e,36.6,-3)];face(i?f.reverse():f,uv('step'));}
  }
  for(const a of [-62,-54,-49.5,-41.5]){const c=Q(a,36.3),b=[[-.13,-.13],[.13,-.13],[.13,.13],[-.13,.13]].map(([u,v])=>[c[0]+u,c[1]+v]);b.forEach((p,i)=>{const s=strip(p,b[(i+1)%4]);s.surface(0,s.length,-1.5,4.12,0,uv('rail'));});}

  // Raised letters follow the skin. m runs from the left as seen.
  const onSkin=(m,y,d)=>{const a=23-m/37.9*180/PI, t=(y-hem(a))/(crest(a)-hem(a));return P(a,skinR(a,t)+d,y);};
  const word=(text,size,from,y)=>{
    for(const [d,name] of [[.07,'slot'],[.24,'sign']]){
      let u=0;
      for(const c of text){
        const [step,lines]=glyphs[c];
        if(lines)for(const l of lines.split('/'))for(const q of signStrips(l,.72))
          face(q.map(([a,b])=>onSkin(from+(u+a)*size,y+(11+b)*size,d)),uv(name));
        u+=step;
      }
    }
  };
  word('장충체육관',.125,0,9.75);
  const wide=span('장충체육관',.125), small=wide/span('JANGCHUNG ARENA',1);
  word('JANGCHUNG ARENA',small,0,8.65);

  const asset=await pack(k,png), local=(r,q)=>ringOf(r,q);
  const arcs=(a,A,q,r)=>Array.from({length:q+1},(_,i)=>polar(a+(A-a)*i/q,r(a+(A-a)*i/q)).map(fix));
  const coll=[
    {pts:local(33.7,28),low:-4.8,h:13.6},
    {pts:local(27.3,24),low:12,h:17.4},{pts:local(21.6,20),low:16,h:20.3},{pts:local(13,16),low:19,h:23.3},{pts:local(4,12),low:22,h:25.3},
    {pts:[polar(BACK,33.3).map(fix),...arcs(0,60,8,G),polar(60,30).map(fix)],low:-4.8,h:12.9},
    {pts:arcs(60,110,7,a=>base(a)+.5),low:-4.8,h:9.6},{pts:arcs(110,150,6,a=>base(a)+.2),low:-4.8,h:5},
  ];
  const square=(c,turn)=>[-45,45,135,225].map(b=>polar(b+turn,c));
  const far=[farBlock(square(35.5,0),13.6,0x7f868b),farBlock(square(35.5,45),13.5,0x7f868b),farBlock(square(27,20),20.5,0xc8cac9),farBlock(square(13,20),24.5,0xd0d2d0,18)];
  return {asset,coll,far};
}
