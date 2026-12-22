// Original, estimated rigid trolleybus. +X points forward, doors open to +Z.
// Pyongyang uses the swept 2019 cab. Hamhung uses the split windscreen,
// blue skirt and door proportions of the bus in the 2015 street photo.
// Four tyre assemblies and two roof poles move independently at street level.
import { writeFileSync } from 'node:fs';
import { packModels, PI, sin, cos } from './model-kit.mjs';
// --detail writes the finer near model for medium graphics and above.
const fine=process.argv.includes('--detail');

const sides=[-1,1], red=0xb8293c, trim=0x832038;
const rubber=0x20222a, frame=0x17232b, glass=0x354c58, grey=0x8b999d, rim=0xc3c9c6;

function wheel(m){
  const n=m.near?(fine?28:18):10;
  const pt=(i,r,z)=>[cos(i*2*PI/n)*r,sin(i*2*PI/n)*r+(m.near?0:.48),z];
  // Centred on the axle, positive Z is outboard. A turned rear face keeps
  // the inside dark as the two front wheels steer out of the wheel wells.
  for(let i=0;i<n;i++){
    const band=(z,r,t,u,c)=>m.face(pt(i,r,z),pt(i+1,r,z),pt(i+1,u,t),pt(i,u,t),c);
    band(-.14,.48,.14,.48,rubber);
    m.tri([0,m.near?0:.48,-.14],pt(i,.48,-.14),pt(i+1,.48,-.14),rubber);
    if(!m.near){
      m.tri([0,.48,.14],pt(i,.48,.14),pt(i+1,.48,.14),rubber);
      band(.16,.25,.16,.12,rim);
      continue;
    }
    band(.14,.48,.18,.42,0x303339);
    band(.18,.42,.18,.29,rubber);
    band(.18,.29,.2,.26,rim);
    band(.2,.26,.16,.22,grey);
    band(.16,.22,.16,.16,i%2?rubber:0x596266);
    band(.16,.16,.22,.12,rim);
    m.tri([0,0,.22],pt(i,.12,.22),pt(i+1,.12,.22),grey);
    if(i%2===0){
      const [x,y]=pt(i,.143,0);
      m.box(x,.22,.04,.04,y-.02,y+.02,frame);
    }
  }
}

function door(m){
  m.box(0,0,.64,.06,.34,2.68,frame);
  for(const side of sides){
    const z=side*.04;
    m.box(0,z,.49,.04,.86,2.57,glass);
    m.box(0,z*1.72,.5,.04,1.46,1.51,rubber);
    m.box(0,z,.48,.04,.38,.66,trim);
  }
}

const hamhung=process.argv.includes('--hamhung');
const blue=0x265476, oxide=0x85312c, ivory=0xe1d7b9, seam=0x877963;
function foldingLeaf(m){
  m.box(0,0,.643,.078,.34,2.68,frame);
  for(const side of sides){
    const z=side*.062;
    m.box(0,z,.569,.039,.36,.88,blue);
    m.box(0,z,.569,.039,.88,2.61,ivory);
    m.box(0,z*1.36,.568,.032,1.43,1.529,oxide);
    for(const q of sides){
      const x=q*.141;
      m.box(x,z*1.36,.233,.036,1.64,2.54,frame);
      m.box(x,z*1.61,.168,.03,1.705,2.47,glass);
    }
  }
}

function headlight(m,x,z,y,r){
  const point=(i,d,f)=>[x+f,y+d*sin(i*PI/6),z+d*cos(i*PI/6)];
  if(m.near)for(let i=0;i<12;i++)m.face([x-.02,...point(i,r*1.16,0).slice(1)],[x-.02,...point(i+1,r*1.16,0).slice(1)],point(i+1,r,.03),point(i,r,.03),frame);
  for(let i=0;i<12;i++){
    m.tri(point(i,r,.02),point(i+1,r,.02),[x+.064,y,z],rim);
    m.tri(point(i,r*.75,.062),point(i+1,r*.75,.062),[x+.078,y,z],0xffffff,5);
  }
}

function radiator(m){
  const x=5.46;
  m.box(x,0,.094,1.23,.532,1,blue);
  for(let i=-4;i<=4;i++)m.box(5.523,i*.119,.061,.073,.597,.96,rubber);
  for(const s of sides){
    for(const k of [.767,.983])headlight(m,x,s*k,.765,.105);
    m.box(x,s*.98,.084,.128,1.063,1.169,0xf4ac4b);
    m.box(x,s*.473,.06,.071,1.217,1.441,grey);
  }
  m.box(x,0,.08,.375,.415,.572,0xb8a879);
  m.box(x,0,.057,.087,1.198,1.446,oxide);
}

const shell=hamhung?ivory:0xefefe8;
function body(m){
  const entries=[-4.32,-.03,4.26];
  const window=(a,b,s,y,h,col,id=0,w=1.21)=>{
    const p=(x,y)=>[x,y,s*w];
    const band=(l,r)=>m.face(p(l,y),p(r,y),p(r,h),p(l,h),col,id);
    if(!m.near || s<0)return band(a,b);
    for(const x of entries){
      if(x+.68<=a || x-.68>=b)continue;
      if(x-.68>a)band(a,x-.68);
      a=x+.68;
    }
    if(b>a)band(a,b);
  };
  m.box(0,0,10.4,1.4,.36,1.2,rubber);
  m.box(-.08,-.37,10.16,1.64,1.18,2.8,0x25313a);
  for(const s of sides){
    // Cut out both rounded arches from the side panels, including the
    // underside. Leave open space for the tyre instead of covering a door.
    for(const x of [-2.7,2.7]){
      const n=m.near?12:6;
      for(let i=0;i<n;i++){
        const p=a=>[x+.64*cos(a),.52+.64*sin(a),s*1.21];
        const a=p(PI*i/n),b=p(PI*(i+1)/n),top=q=>[q[0],1.22,q[2]];
        m.face(a,b,top(b),top(a),shell);
        const inner=q=>[q[0],q[1],s*.68];
        m.face(a,inner(a),inner(b),b,rubber);
        if(m.near)m.beam(a,b,.042,grey);
      }
      if(!m.near){
        m.frame(x,.94*s,s===1?0:PI,()=>wheel(m));
      }
    }
    for(const [a,b] of [[-5.16,-3.34],[-2.06,2.06],[3.34,5]]){
      const sill=hamhung ? .88 : .67;
      window(a,b,s,.31,sill,hamhung?blue:red);
      window(a,b,s,sill,1.22,shell);
      m.face([a,.31,s*1.21],[b,.31,s*1.21],[b,.31,s*.69],[a,.31,s*.69],rubber);
      if(m.near){
        window(a,b,s,.31,.38,hamhung?frame:trim,0,1.23);
        for(let x=a+.3;x<b-.07;x+=.78)window(x,x+.05,s,.6,.64,rim,0,1.23);
      }
    }
    window(-5.16,5,s,1.22,2.82,shell);
    if(!hamhung)window(-5.15,3.09,s,1.46,1.61,red,0,1.23);
    window(-5.1,3.24,s,1.63,2.71,frame,0,1.23);
    const panes=s<0?[-5.06,-3.96,-2.74,-1.65,-.39,.8,1.96,3.15]:[-3.62,-2.66,-1.69,-.73,.66,1.95,3.15];
    for(let i=1;i<panes.length;i++){
      if(s>0&&i===4)continue;
      const a=panes[i-1]+.055,b=panes[i]-.05;
      window(a,b,s,1.71,2.62,0xffffff,1+(i+s)%3,1.25);
      if(m.near){
        // Standing rubber around the pane, seen in relief from the kerb.
        // The capital's white sweep covers the front end of the last pane.
        const e=hamhung?b:Math.min(b,2.8);
        for(const x of e<b?[a]:[a,b])m.box(x,s*1.255,.05,.07,1.68,2.65,rubber);
        for(const y of [1.69,2.64])m.box((a+e)/2,s*1.255,e-a+.05,.07,y-.025,y+.025,rubber);
        window(a,b,s,2.34,2.38,frame,0,1.27);
        window(a,b,s,1.72,1.76,hamhung?frame:trim,0,1.27);
        window(a+.16,a+.2,s,2.36,2.62,frame,0,1.27);
      }
    }
    if(hamhung){
      // Weathered uprights and square driver's window. The blue skirt
      // stops at both wheel wells, with a narrow red belt below the glass.
      window(-5.16,5,s,1.43,1.53,oxide,0,1.23);
      window(-5.16,5,s,2.67,2.759,seam,0,1.23);
      if(s<0){
        window(3.22,4.95,s,1.36,2.64,glass,0,1.27);
        window(3.91,3.99,s,1.36,2.64,ivory,0,1.29);
      }
      if(m.near){
        for(const x of [-4.6,-3.29,-1.37,1.54,3.41]){
          window(x,x+.032,s,.47,1.431,seam,0,1.267);
          window(x-.102,x+.113,s,1.086,1.13,rim,0,1.267);
        }
        window(-2.94,-2.47,s,1.23,1.42,0xffffff,12,1.251);
      }
    }else{
      // Distinctive rising white sweep from the wheel arch to the cab brow.
      const p=(x,y)=>[x,y,1.28*s];
      m.face(p(2.85,1.38),p(3.29,1.38),p(s<0?3.82:3.6,2.71),p(3.55,2.71),shell);
      m.tri(p(2.85,1.38),p(3.55,2.71),p(3.05,2.06),shell);
      m.tri(p(2.85,1.38),p(3.05,2.06),p(2.91,1.72),shell);
      if(s<0){
        m.face(p(3.35,1.13),p(5,1.13),p(5,2.71),p(3.87,2.71),frame);
        window(3.98,4.92,s,1.38,2.59,glass,0,1.3);
        window(4.24,4.28,s,1.38,2.59,frame,0,1.32);
        m.tri(p(3.05,2.06),p(3.55,2.71),p(3.22,2.71),frame);
      }
    }
    if(s>0){
      for(const x of entries){
        if(m.near){
          // A shallow stairwell and two yellow handrails show through
          // the doorway as the leaves pivot inward at each platform.
          m.box(x,1.03,1.45,.54,.25,.33,grey);
          m.box(x,.78,1.38,.18,.32,.49,rubber);
          m.box(x,.865,1.31,.04,.46,.51,0xf3bb34);
          m.box(x,.71,1.38,.035,.47,1.24,frame);
          m.box(x,.99,1.4,.64,2.69,2.83,frame);
          m.box(x,1.23,1.4,.14,2.77,2.86,shell);
          for(const t of sides){
            m.box(x+t*.692,.87,.065,.9,.33,2.74,frame);
            m.box(x+t*.51,.54,.037,.04,.55,2.71,0xe2af3b);
            m.box(x+t*.605,.86,.04,.8,1.3,1.34,0xe5b345);
          }
          continue;
        }
        window(x-.71,x+.71,s,.27,2.73,frame,0,1.31);
        for(const k of sides){
          const f=x+k*.336;
          window(f-.3,f+.3,s,.34,2.64,hamhung?ivory:0x25323c,0,1.33);
          window(f-.24,f+.24,s,hamhung?1.64:.91,2.55,glass,0,1.35);
        }
      }
    }
  }
  for(const end of sides){
    // Raked ends with a two-stage round-over into the roof.
    const front=end>0, edge=front?5:-5.16, face=end*5.42;
    const pt=(j,y)=>{
      const rake=(hamhung ? .076 : front ? .215 : .055)*Math.max(0,y-1.35);
      return [[edge,y,-1.21],[face-end*.07-rake,y,-1.1],[face-rake,y,-.89],
        [face-rake,y,.89],[face-end*.07-rake,y,1.1],[edge,y,1.21]][j];
    };
    for(let i=0;i<5;i++){
      const band=(lo,hi,c)=>m.face(pt(i,lo),pt(i+1,lo),pt(i+1,hi),pt(i,hi),c);
      if(hamhung){
        band(.31,.976,blue);
        band(.976,1.56,ivory);
        band(1.56,2.72,front?glass:0x263c45);
      }else{
        band(.31,.64,red);
        band(.64,1.1,shell);
        band(1.1,1.22,frame);
        band(1.22,2.72,front?glass:0x263c45);
      }
      band(2.72,2.84,shell);
      m.tri([edge,2.84,0],pt(i,2.84),pt(i+1,2.84),shell);
      m.tri([edge,.31,0],pt(i,.31),pt(i+1,.31),rubber);
      if(m.near&&i===1)m.beam(pt(i,1.15),pt(i,2.8),.07,shell);
      if(m.near&&i===4)m.beam(pt(i,1.15),pt(i,2.8),.07,shell);
    }
    const sign=(y,z)=>[pt(2,y)[0]+.026*end,y,z*end];
    if(hamhung&&m.near)m.beam(sign(1.568,0),sign(2.299,0),.078,ivory);
    m.face(sign(2.33,.43),sign(2.33,-.43),sign(2.71,-.43),sign(2.71,.43),0xffffff,4);
    m.box(face,0,.14,1.91,.27,.37,hamhung?frame:trim);
    for(const s of sides){
      if(!hamhung || !front || !m.near){
        m.box(face,.78*s,.1,.29,.74,.92,frame);
        m.box(face+.05*end,.78*s,.08,.24,.76,.89,0xffffff,front?5:6);
      }
      if(!m.near)continue;
      if(!hamhung||!front)m.box(face+.05*end,.77*s,.06,.21,.97,1.04,0xf6a746);
      if(front){
        m.beam(sign(1.19,s*.18),sign(1.93,s*.57),.04,frame);
        m.beam(sign(1.24,s*.38),sign(2.18,s*.73),.046,frame);
        m.beam([5.02,2.66,s*1.11],[5.24,2.74,s*1.5],.04,frame);
        m.box(5.24,s*1.5,.14,.19,2.31,2.78,frame);
        m.box(5.16,s*1.5,.04,.13,2.37,2.69,grey);
      }
    }
    if(!m.near)continue;
    if(front&&hamhung)radiator(m);
    else if(front)for(let i=0;i<3;i++)m.box(face+.03,0,.03,.94,.72+i*.102,.77+i*.102,frame);
    else for(const s of sides){
      m.box(face,s*.52,.13,.39,1.03,1.43,grey);
      m.beam([face-.08,1.24,.52*s],[face-.08,2.86,.45*s],.037,frame);
    }
  }
  // Rolled side edges, vents and isolated mountings for the two poles.
  if(m.near){
    // Domed roof. Rings follow the body outline and step inward as they rise.
    const top=y=>.215*(y-1.35), nose=5.42-(hamhung?.076*1.49:top(2.84)), tail=-5.42+(hamhung?.076:.055)*1.49;
    const plan=[[5,-1.21],[nose-.07,-1.1],[nose,-.89],[nose,.89],[nose-.07,1.1],[5,1.21],
      [-5.16,1.21],[tail+.07,1.1],[tail,.89],[tail,-.89],[tail+.07,-1.1],[-5.16,-1.21]];
    const lift=[[0,2.83],[.02,2.88],[.07,2.93],[.16,2.97],[.32,3],[.6,3.02]];
    const at=([d,y],i)=>{const [x,z]=plan[i%12];return [x-Math.sign(x)*d,y,z-Math.sign(z)*Math.min(d,Math.abs(z)-.2)];};
    for(let k=1;k<lift.length;k++)for(let i=0;i<12;i++)
      m.face(at(lift[k-1],i),at(lift[k-1],i+1),at(lift[k],i+1),at(lift[k],i),shell);
    m.box(0,0,9.5,1.3,2.9,3.02,shell);
    for(const x of [-4.55,-2.2,.55,3.05,4.3])m.box(x,0,.04,1.86,2.96,3.035,grey);
    // Walkway planks beside the poles, their base frame and lead-in cables.
    for(const s of sides){
      m.box(-2.05,s*.86,1.1,.2,2.94,3.05,frame);
      m.beam([-.84,3.16,s*.36],[-2.6,3.05,s*.36],.05,rubber,fine?8:5);
      m.beam([-1.38,3.15,s*.7],[-.3,3.15,s*.7],.07,frame,fine?8:5);
      for(let k=0;k<4;k++)m.disc(-.84,s*.36,k%2?.13:.19,3.13+k*.06,3.19+k*.06,k%2?rubber:0x85513d,16);
      // Swept corner posts soften the change from the ends to the sides.
      for(const e of sides){
        const f=e>0?(hamhung?.076:.215):(hamhung?.076:.055),x=y=>e*(5.35-f*Math.max(0,y-1.35));
        m.beam([x(.4),.4,s*1.12],[x(1.35),1.35,s*1.12],.13,hamhung?blue:shell,fine?10:6);
        m.beam([x(1.35),1.35,s*1.12],[x(2.82),2.82,s*1.12],.13,shell,fine?10:6);
      }
      m.beam([5.1,.32,s*1.16],[5.42,.32,s*.9],.13,hamhung?frame:trim,fine?10:6);
      m.beam([-5.1,.32,s*1.16],[-5.42,.32,s*.9],.13,hamhung?frame:trim,fine?10:6);
      m.box(4.62,s*1.23,.09,.04,.94,1.03,0xf6a746);
      m.beam([5,2.82,s*1.215],[-5.16,2.82,s*1.215],.06,grey,fine?8:5);
    }
  }else m.box(-.08,0,10.16,2.08,2.79,2.98,shell);
  for(const s of sides){
    if(!m.near)m.face([-5.16,2.8,1.21*s],[5,2.8,1.21*s],[5,2.98,1.04*s],[-5.16,2.98,1.04*s],shell);
  }
  m.box(-.84,0,1.16,1.46,2.97,3.13,grey);
  m.box(1.78,0,1.74,1.21,2.97,3.12,rim);
  for(const s of sides){
    m.disc(-.84,s*.36,.13,3.13,3.45,rubber,fine?8:5);
    if(!m.near)continue;
    m.box(-.84,s*.36,.37,.3,3.39,3.47,grey);
    m.box(-3.18,s*.64,1.26,.36,2.98,3.08,grey);
    for(let i=0;i<7;i++){
      m.box(1.12+.22*i,s*.34,.11,.51,3.12,3.16,frame);
      m.box(-3.68+.16*i,s*.64,.08,.27,3.08,3.12,frame);
    }
  }
}

const recipes={body,wheel,door:hamhung?foldingLeaf:door};
const bytes=packModels(Object.keys(recipes).map(key=>({key,pack:true})),recipes);
const out=(hamhung?'hamhung-':'')+'trolley-cars'+(fine?'-detail':'')+'.bin';
writeFileSync(process.argv.includes('--preview')?out:new URL('../../public/north/'+out,import.meta.url),bytes);
console.log('Trolleybus model bytes',bytes.length);
