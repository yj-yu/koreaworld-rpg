// Coordinates in metres, +X east and +Z south, except at Judun-ri
// where local +Z follows the brook downstream. The two coasts keep the
// game's sea plane. Only the mountain brook has its own water material.
import {sin,cos,PI,TAU,DEG,min,max,abs,hypot,mix,diff,tint,TEX} from './model-kit.mjs';

const across=[-1,1], loop=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const vary=k=>sin(k*31.716+2.813)*.63+cos(179.911*k+.437)*.37;
const low=(p,h)=>[p[0],p[1]-h,p[2]];
const grey=0x93877a, iron=0x916044, chalk=0xd0bf9f, quartz=0xd2cbbf;
const dal=TEX.ivy, sea=TEX.arch, brook=TEX.dorm;
const marks=[
  [dal,5,5,123,179],[dal,133,5,251,179],[dal,5,190,251,251],
  [sea,5,5,123,179],[sea,133,5,251,179],[sea,5,190,251,251],
  [brook,5,5,164,249],[brook,177,9,244,248]
];
function coords(k,u,v) {
  const [,x,y,x1,y1]=marks[k];
  return [(x-2.304+u*(x1-x))/251.392,1-(y1-2.304+v*(y-y1))/251.392];
}
function slab(m,k,a,b,c,d,color,u=0,v=0,w=1,h=1) {
  m.face(a,b,c,d,color,marks[k][0],
    [coords(k,u,v),coords(k,u+w,v),coords(k,u+w,v+h),coords(k,u,v+h)]);
}
function panel(m,p,c,k,l,r,b,t){
  const uv=[coords(k,l,b),coords(k,r,b),coords(k,r,t),coords(k,l,t)];
  for(const i of [0,1,3,1,2,3])m.vertex(p[i],c[i],marks[k][0],uv[i]);
}

// A ledge has a flat spine for the player and a broken lip towards the
// water. The collision surface stops before the irregular skirt.
function ledge(m,x,z,w,d,y,base,color,mark,seed,lip=.64) {
  const px=x-w/2,pz=z-d/2;
  const pts=[[px,y,pz+d],[px+w,y,pz+d],[px+w,y,pz],[px,y,pz]];
  const n=m.near?Math.ceil(w/3):1,j=m.near?Math.ceil(d/3):1;
  for(let i=0;i<n;i++)for(let a=0;a<j;a++){
    const t=(u,v)=>[px+(i+u)*w/n,y,pz+d-(a+v)*d/j];
    slab(m,mark,t(0,0),t(1,0),t(1,1),t(0,1),tint(color,1+.036*vary(seed+i*13+a)));
  }
  for(let i=0;i<4;i++){
    const a=pts[i],b=pts[(i+1)%4];
    const n=m.near?Math.ceil(hypot(...diff(a,b))/1.37):1;
    const side=q=>{
      const [s,,r]=mix(a,b,q/n),f=lip*(.77+.18*vary(seed+q+i*31));
      const u=i%2?i===1?1:-1:0,v=i%2?0:i===0?1:-1;
      const dx=q===0||q===n?Math.sign(s-x)*lip*.58:f*u;
      const dz=q===0||q===n?Math.sign(r-z)*lip*.58:f*v;
      const cut=.14+.092*vary(q+i*13+seed);
      return [[s,y,r],[s+dx,y-(q===0||q===n?.13:cut),r+dz],[s+dx*1.1,base,r+dz*1.1]];
    };
    for(let a=0;a<n;a++) {
      const p=side(a),q=side(a+1),c=tint(color,.91+.074*vary(a+i*3+seed));
      m.face(p[2],q[2],q[1],p[1],tint(c,.74));
      m.face(p[1],q[1],q[0],p[0],c);
    }
  }
  m.tread(x,z,w,d,y);
}

// Vary the strike of the fissures, the direction of lean and the taper
// at the shoulder. Darken the lowest course of sea-washed stone.
function stone(m,k,x,z,y,w,d,h,color,seed,lean=0,rake=0,rough=false) {
  const detail=m.near&&(rough||h>3.5);
  const n=detail?(rough?9:7):m.near?6:5;
  const shape=detail?[[0,.91],[.16,1],[.68,.85],[.9,.72],[1,.48]]:[[0,.98],[.77,.85],[1,.48]];
  const tilt=seed*1.93278;
  const rows=shape.map(([t,f],j)=>loop(n,i=>{
    const l=TAU*i/n+tilt+.061*vary(j*7+seed);
    const r=f*(1+.132*vary(seed*4+i)+.052*vary(j*23+i));
    const dy=j===0?0:t+min(.061,1.18/h)*vary(i+seed*17+j*41);
    return [x+w*r*cos(l)+lean*t,y+dy*h,z+d*r*sin(l)+rake*t];
  }));
  for(let i=0;i<n;i++){
    const q=(i+1)%n;
    const c=tint(color,.969+.144*vary(i+13.8*seed));
    const mark=k===6?6:k+(i%3===1?1:0);
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j];
      const l=j===1&&y<.18?.474:j===1?.721:.90;
      const v=j===rows.length-1?1.098:j===1?.84:.962;
      if(detail){
        const u=(i%3)*.11,r=u+.746;
        panel(m,[a[i],a[q],b[q],b[i]],
          [tint(c,l),tint(c,l*.96),tint(c,v),tint(c,v*1.02)],
          mark,u,r,shape[j-1][0],shape[j][0]);
      } else if(m.near||j!==1) {
        m.face(a[i],a[q],b[q],b[i],tint(c,(l+v)*.5));
      } else m.face(a[i],a[q],b[q],b[i],tint(c,.812));
    }
    const row=rows.at(-1);
    m.tri(row[i],row[q],[x+lean,y+h*1.043,z+rake],tint(c,1.117));
    if(y>0&&m.near)m.tri(rows[0][q],rows[0][i],[x,y,z],tint(c,.661));
  }
}
function gravel(m,k,x,z,y,w,d,r,seed,n) {
  if(!m.near)return;
  for(let j=0;j<n;j++){
    const a=j*2.39996+seed,l=.21+.78*((j*17+seed*7)%31)/30;
    const f=max(.092,r*(.68+.36*vary(seed+j+11)));
    const u=x+w*l*cos(a),v=z+d*l*sin(a);
    const c=tint(k===0?0x9d8a73:k===3?0xaca08b:0xc2b6a1,.89+.258*vary(j*17+seed));
    const p=(i,t)=>[u+t*f*cos(i*PI/2+a),y+f*(t===1?-.41:.341+.13*vary(j*3+i%4)),v+t*f*.83*sin(i*PI/2+a)];
    for(let i=0;i<4;i++){
      const b=p(i,.735),e=p(i+1,.735);
      m.face(p(i,1),p(i+1,1),e,b,tint(c,.81));
      m.tri(b,e,[u+.16*f,y+f*.54,v],tint(c,.974+.153*vary(i+j)));
    }
  }
}

// A cleaved tooth with the split running up to a narrow angular ridge.
// Different leans give both crags and the low broken reef their strike.
function tooth(m,k,x,z,y,w,d,h,dx,dz,color,seed) {
  const n=m.near?6:4;
  const phase=seed*.87;
  const row=(j)=>loop(n,i=>{
    const u=phase+i*TAU/n;
    const t=j===0?0:j===1?.37+.156*vary(i+seed):.87+.13*vary(i+seed*7);
    const r=(j===0?.896:j===1?.813:.352)*(1+.247*vary(i+seed*11));
    return [x+t*dx+w*r*cos(u),y+t*h,z+t*dz+d*r*sin(u)];
  });
  let a=row(0);
  for(const j of (m.near?[1,2]:[2])){
    const b=row(j);
    for(let i=0;i<n;i++){
      const q=(i+1)%n,c=tint(color,.957+.216*vary(i+seed));
      const shade=y<.22?.481:.67;
      if(m.near){
        const t=j===1?shade:.912,l=j===1?.913:1.092;
        panel(m,[a[i],a[q],b[q],b[i]],[tint(c,t),tint(c,t*.943),tint(c,l),tint(c,l*1.04)],
          k,.072,.881,j===1?0:.49,j===1?.49:.941);
      }else m.face(a[i],a[q],b[q],b[i],tint(c,.834));
      if(j===2)m.tri(b[i],b[q],[x+dx*.981,y+h,z+dz],tint(c,1.127));
      if(j===1&&y>.04)m.tri(a[q],a[i],[x,y,z],tint(c,.55));
    }
    a=b;
  }
}

// Short angled seams run past the lip of the exposed shelf. Restrict
// these details to the flat part, leaving the fringe to broken rubble.
function seams(m,x,z,w,d,y,k,c) {
  if(!m.near)return;
  const n=Math.ceil(w*d/3.31);
  for(let i=0;i<n;i++) {
    const u=x+w*.419*vary(k+23*i),v=z+d*.191*vary(i*11-k);
    const s=min(.87,d*.28)*(.77+.22*vary(i+24*k));
    const t=(u<x?.52:-.57)*s;
    const a=[u,y+.024,v-s],b=[u+t*.861,y+.024,v-.13*s],e=[u+t,y+.024,v+s];
    const o=[b[0]+.055,y+.024,b[2]+.034];
    m.tri(a,o,b,tint(c,.66));
    m.tri(o,e,b,tint(c,.71));
    m.tri([b[0]-.067,y+.024,b[2]+.042],a,b,tint(c,1.23));
  }
}

// Tapered lateral branches keep their tips after the leaves drop.
function branch(m,a,b,r,t,color,n=4) {
  const [x,y,z]=diff(b,a),h=hypot(x,z),d=hypot(x,y,z);
  const c=h?x/h:1,s=h?z/h:0;
  const p=(i,a,r)=>{
    const u=r*cos(TAU*i/n+.613),v=r*sin(TAU*i/n+.613);
    return [a[0]-u*s-v*c*y/d,a[1]+v*h/d,a[2]+u*c-v*s*y/d];
  };
  for(let i=0;i<n;i++){
    const u=p(i,a,r),v=p(i+1,a,r);
    if(t)m.face(u,v,p(i+1,b,t),p(i,b,t),tint(color,.9+.132*cos(i)));
    else m.tri(u,v,b,color);
  }
}
function spray(m,p,w,d,h,c,seed,soft=false) {
  const [x,y,z]=p,n=m.near?7:5;
  const row=(i,k)=>{
    const a=TAU*i/n+seed,r=(1+.133*vary(i%n+k*7+seed))*(k?.747:1);
    return [x+w*r*cos(a),y+h*((k?.707:.297)+.08*vary(seed+i%n)),z+d*r*sin(a)];
  };
  for(let i=0;i<n;i++){
    const u=row(i,0),v=row(i+1,0),a=soft?row(i,1):u,b=soft?row(i+1,1):v;
    m.tri(u,v,[x,y,z],tint(c,.748));
    if(soft)m.face(u,v,b,a,tint(c,.961+.123*vary(seed+i)));
    m.tri(a,b,[x+w*.19,y+h,z-d*.071],tint(c,1.087+.101*vary(seed+i*3)));
  }
}
function tree(m,x,z,y,h,lean,k,leaf=false,nearPath=false) {
  const bark=leaf?0x634e3f:0x5d4333;
  const green=tint(leaf?0x568044:0x304f3a,1+.111*vary(k));
  const leaves=fn=>leaf?m.foliage(fn):fn();
  const a=[x,y-.78,z],b=[x-.242*lean,y+h*.344,z+h*.037*vary(k)];
  const c=[x+.34*lean,y+h*.608,z+.112*h*vary(k*3)];
  const t=[x+lean,y+h*.918,z-h*.084];
  if(!m.near){
    branch(m,a,t,.036*h,0,bark,3);
    leaves(()=>spray(m,low(t,.299*h),.403*h,.32*h,.378*h,green,k));
    return;
  }
  branch(m,a,b,.037*h,.027*h,bark,6);
  branch(m,b,c,.031*h,.021*h,bark,5);
  branch(m,c,t,.023*h,0,bark,4);
  for(let i=0;i<6;i++){
    const a=i*2.39996+k,f=.411+.092*vary(k+i)-i*.037;
    const h0=i<3?mix(b,c,.21+i*.235):mix(c,t,.16+(i-3)*.312);
    const arm=(u,v,j=0)=>[h0[0]+u*f*h*cos(a+j),h0[1]+h*v,h0[2]+u*f*h*sin(a+j)];
    const u=arm(.694,leaf?.163:.054),v=arm(1,leaf?.346:.099);
    const w=arm(.939,leaf?.294:.104,-.355);
    branch(m,h0,u,max(.047,.014*h),max(.031,.008*h),bark,3);
    branch(m,u,v,max(.036,.009*h),0,bark,3);
    branch(m,u,w,max(.032,.007*h),0,bark,3);
    if(leaf){
      const r=arm(.931,.243,.331);
      branch(m,mix(h0,u,.711),r,.036,0,bark,3);
      branch(m,mix(u,v,.55),arm(1.112,.297,.127),.029,0,bark,3);
    }
    const s=h*(leaf?.257:.218)*(.91+.13*cos(i*k));
    leaves(()=>{
      spray(m,low(v,.056*h),s,.839*s,s*(leaf?1.44:.72),tint(green,.93+i*.033),k+i,true);
      spray(m,low(w,.027*h),s*.77,s*.67,s*(leaf?1.1:.743),green,i+11);
    });
  }
  leaves(()=>spray(m,low(t,.139*h),.284*h,.208*h,.25*h,tint(green,1.134),k+6,true));
  if(nearPath){
    m.rect(x,z,h*.112,h*.117,y+h*.61);
    const low=y+max(1.96,.401*h);
    if(low<y+1.12*h)m.rect(x+.414*lean,z,abs(lean)+.991*h,1.041*h,y+h*1.11,low);
  }
}

function scrub(m,x,z,y,w,k) {
  if(!m.near)return;
  m.turf(()=>{
    for(let i=0;i<3;i++){
      const a=i*2.4+k;
      spray(m,[x+w*.36*cos(a),y-.274*w,z+w*.36*sin(a)],w*.68,w*.565,w*(.82+.19*cos(a)),tint(0x647642,.957+.133*vary(k+i)),k+i);
    }
  });
}

// Natural Monument 310 at Mokjin-ri. The high end is bound into the
// western bluff. The sea reaches the foot of the inclined eastern pier.
// Each pair traces the outer and inner surfaces of one broken rib.
function dalmun(m) {
  const sections=[
    [-10.83,-1.63,-3.92,-1.49,4.27],[-10.64,.27,-3.88,.25,4.34],
    [-10.73,1.22,-3.74,1.41,4.18],[-10.21,4.36,-3.91,3.16,3.93],
    [-9.84,6.87,-3.73,4.37,3.86],[-8.49,7.92,-3.37,5.22,3.97],
    [-6.39,8.37,-2.76,6.12,3.84],[-4.67,8.51,-1.92,6.91,3.72],
    [-3.23,8.72,-1.13,7.44,3.67],[-1.68,9.07,-.39,7.93,3.52],
    [-.55,9.32,.37,8.12,3.44],[.71,9.58,1.16,8.29,3.41],
    [2.16,9.74,1.92,8.31,3.56],[3.59,9.87,2.62,8.16,3.74],
    [4.95,9.95,3.19,7.76,3.73],[5.78,9.81,3.45,6.9,3.95],
    [6.14,8.91,3.57,5.82,3.97],[7.36,7.39,3.66,4.28,3.86],
    [8.42,5.81,3.71,2.9,3.74],[9.44,3.17,3.87,1.69,3.95],
    [11.72,.35,3.44,.34,4.23],[11.97,-1.12,3.21,-1.61,4.09]
  ];
  const ribs=m.near?sections:sections.filter((_,i)=>!(i%3===0&&i>0&&i<18));
  const section=(a,i)=>{
    const [x,y,u,v,d]=a;
    const rim=(z,t,f)=>{
      const r=f*vary(i+.437*z);
      return [x+(u-x)*t+r,y+(v-y)*t-f*.53*vary(i*17+z),z*d+.168*vary(16*i+t+26*z)];
    };
    return m.near?[
      rim(.614,.041,.073),rim(.915,.143,.093),rim(1,.473,.148),
      rim(.94,.87,.115),rim(.82,1,.098),rim(.365,.977,.065),rim(-.162,.907,.134),
      rim(-.664,.954,.131),rim(-.864,.975,.09),rim(-1,.573,.14),
      rim(-.955,.184,.12),rim(-.763,.018,.105),rim(-.241,.014,.1),rim(.237,.031,.093)
    ]:[rim(.911,.024,.058),rim(.88,.968,.066),rim(-.931,.97,.087),rim(-.914,.042,.058)];
  };
  const rings=ribs.map(section);
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    const body=i<rings.length*.5?0x936449:0xb58c62;
    const c=tint(body,.954+.219*vary(7*i));
    for(let j=0;j<a.length;j++){
      const n=(j+1)%a.length;
      const shade=m.near?[1.09,.94,.844,.688,.57,.488,.461,.492,.579,.782,.861,1.1,1.174,1.159][j]:[.85,.547,.858,1.121][j];
      const rgb=tint(c,shade*(i===1||i===rings.length-1?.462:1));
      if(m.near)slab(m,i%4===0?1:0,a[j],a[n],b[n],b[j],rgb,(j%3)*.08,(i%2)*.13,.822,.852);
      else m.face(a[j],a[n],b[n],b[j],rgb);
      // The ribs of the cave are broken along the exposed faces.
      // Keep the recesses dark and let the smaller edges catch the sun.
      if(m.near&&(j===1||j===2||j===8||j===9)&&i>1&&i<21){
        const seed=i*17+j,sign=j<4?1:-1;
        const at=(u,v)=>mix(mix(a[j],b[j],u),mix(a[n],b[n],u),v);
        const h=at(.47+.18*vary(seed),.55+.17*vary(seed+1));
        const scale=.13+min(hypot(...diff(a[j],a[n])),3)*.176;
        h[2]+=sign*scale*(1+.71*vary(seed+14));
        h[1]+=.146*vary(seed+7);
        const rows=[at(.074,.282),at(.36,.045),at(.924,.154),at(.938,.686),at(.647,.973),at(.086,.844)];
        for(let k=0;k<6;k++){
          const l=(k+1)%6,u=rows[k],v=rows[l];
          const t=mix(u,h,.423+.261*vary(k+seed)),r=mix(v,h,.423+.261*vary(l+seed));
          t[2]+=.167*sign*vary(k*2+seed);
          r[2]+=.167*sign*vary(l*2+seed);
          const c=tint(rgb,1.124+.362*vary(seed+k*9));
          slab(m,k%3?0:1,u,v,r,t,c,0,.083,.881,.587);
          m.tri(t,r,h,tint(c,.994+.211*vary(seed+k)));
        }
      }
    }
  }
  // Breaks along the crest and the streamward buttress are modelled
  // separately. The opening narrows at the rear and stays free of rubble.
  for(const s of across){
    const x=s===1?8.344:-8.924;
    stone(m,0,x,1.61,-1.09,4.37,3.39,6.94,s===1?0xa88161:0x865837,18+s,-s*1.34,-.287,true);
    stone(m,0,x+s*2.95,-1.22,-1.04,4.06,5.02,4.88,0x9e8668,28+s,-s*1.714);
    m.rect(x,0,8.94,9.22,9.93);
  }
  m.rect(0,0,9.81,7.91,10.09,5.51);
  if(!m.near)return;
  for(let i=0;i<13;i++){
    const [x,y]=sections[3+i];
    for(const z of [-2.04,1.41]){
      const d=.661+.291*vary(x+z),h=.187+.067*vary(y-z);
      stone(m,0,x,z,y-h*.77-.112,d,.912,h+.15,i%2?0x956c4d:0xb27b52,i*3+z);
    }
    for(let j=0;j<4;j++){
      const a=x-.459+.307*j,z=2.079+.43*vary(i+j);
      const h=.592+.356*vary(i*13+j);
      tooth(m,0,a,z,y-h*.766-.162,.581,.841,h,.164,-.136,tint(0xa37c54,1+.313*vary(i+j)),i*8+j);
    }
  }
  for(const [x,z,y,w,d,h,dx,dz,k]of[
      [6.11,3.91,-.63,2.22,1.64,7.78,-1.94,-.56,32],
      [6.04,4.85,.63,1.41,.88,4.98,-1.88,-.62,31],
      [10.71,3.54,-.79,2.62,1.93,7.24,-3.88,-.35,29],
      [11.91,4.92,-.77,2.14,1.09,5.12,-3.73,-1.23,46],
      [14.33,3.71,-.78,3.08,1.36,4.36,-4.98,-1.21,48],
      [13.32,1.43,-.97,2.25,1.57,6.14,-4.93,.295,51],
      [9.19,2.62,3.19,1.74,1.57,4.93,-2.94,.31,45],
      [7.51,2.83,6.26,1.36,1.18,3.54,-1.95,.18,33],
      [5.49,3.32,7.33,1.55,.93,2.74,.23,-.396,37],
      [-7.23,3.62,2.24,2.28,1.14,5.93,1.61,-.162,48],
      [-4.77,3.31,4.41,1.55,1.03,3.89,.376,.24,34]]){
    const color=tint(x<0?0x9e6c4a:0xcdaa78,.926+.16*vary(k));
    tooth(m,0,x,z,y,w,d,h,dx,dz,color,k);
    for(let j=0;j<3;j++){
      const t=.854+.056*j,l=.461+.199*vary(j+k);
      tooth(m,0,x+(j-1)*w*.392,z+.513*d,y+.04,w*l,d*.563,h*t,dx*t,dz*t,
        tint(color,.91+.181*vary(k+3*j)),k+j*6.11);
    }
  }
  stone(m,0,-8.69,4.49,-.58,1.95,1.53,6.37,0xbf9060,103,1.08,-.65,true);
  stone(m,0,-6.54,4.23,-.45,.794,1.15,3.92,0xba8354,105,-1.21,-.15,true);
  for(let i=0;i<21;i++) {
    const u=i/20,h=1.27+.848*vary(i*11);
    const x=5.64+8.74*u,z=4.211+.764*vary(i+5);
    tooth(m,i%3?0:1,x,z,-.75,1.316,1.299,h+.871,-h*.722,-.118,
      tint(0x8c7459,.866+.271*vary(i+4)),81+i);
    tooth(m,0,-5.135-4.52*u,4.38+.517*vary(i),-.881,.933,1.078,h+.95,-.418,.179,
      tint(0x8a7661,.776+.26*vary(i*7)),64+i);
  }
  gravel(m,0,-6.26,5.01,.063,2.67,1.55,.463,11,24);
  gravel(m,0,9.73,4.13,.041,3.94,1.04,.638,21,22);
}

// The charted cape bends sharply out to sea. Layer the rock faces above
// the smoothed terrain instead of extending a dry platform under the arch.
function mokjinCoast(m) {
  const bluff=[
    [-30,-33,13,13,27,5],[-14,-34,11,12,21,2],[2,-32,12,15,16,4],
    [15,-31,13,17,21,4],[27,-29,11,15,23,4],[33,-16,11,14,17,1],
    [36,-4,8,11,14,3],[35,6,10,13,12,0],[34,14,10,9,7,-1],
    [27,22,8,11,5.43,-3],[24,32,7,10,4.24,-2]
  ];
  for(const [i,[x,z,w,d,h,k]]of bluff.entries()){
    const c=tint(i%3===1?0xb39673:0xab8868,.93+.117*vary(13+i));
    stone(m,0,x,z,-1.26,w,d,h+1.24,c,33+i,-k,2,true);
    m.rect(x,z,w*1.9,d*1.9,h+.54);
    if(i<9){
      tree(m,x-k,z+1,h-.31,3.15+.86*vary(i),1.09,i+11,false);
      if(m.near){
        scrub(m,x-k,z+1,h-.096,2.62,i+6);
        scrub(m,x-k+1.71,z+.48,h-.43,1.95,i+1);
        for(let j=0;j<9;j++){
          const a=TAU*j/9,l=.296+.109*vary(j+41*i);
          const u=x-k+w*l*cos(a),v=z+2+d*l*sin(a);
          spray(m,[u,h-1.461+.526*vary(j+8*i),v],2.143,1.827,2.479,
            tint(0x405832,.932+.197*vary(j*3+i)),i+j,true);
        }
      }
    }
    if(!m.near||i>8)continue;
    for(let j=0;j<4;j++){
      const u=x+w*(.437+.119*j),v=z+d*(.802-j*.213);
      const height=h*(.693-.081*j+.18*vary(i+j))+.38;
      tooth(m,0,u+1.31,v+1.516,-.874,w*.361,d*.323,height*1.32,-.124*height,-height*.133,
        tint(c,1.12+.185*vary(i+j)),90+4*i+j);
    }
  }
  // A distant sawtooth edge can be seen through the arch.
  for(let i=0;i<10;i++){
    const x=-95+1.54*i,z=-86-13.03*i,h=20+8*vary(i+475)+i*.69;
    stone(m,0,x,z,-1,11.3,12.6,h,0xb19876,127+i,-4,1.21);
    if(i%2===1)tree(m,x-4,z+1,h-1.74,4.21,1.6,55+i);
  }
  for(let i=0;i<7;i++){
    const x=40.3-2.07*i,z=-41.16+.663*i,h=17.4+6.11*vary(i+23);
    tooth(m,0,x,z,-1.13,4.93,6.52,h,-1.136,1.01,tint(0xc0a279,1+.089*vary(i)),68+i);
  }
  for(const [x,z,r,h,k]of [[42,15,4,3,14],[44,21,3.6,1.52,13],[57,19,2.17,.621,9],
      [61,-11,2.3,.97,3],[43,-26,4.9,2.3,18],[50,-53,3.7,1.65,12],[42,67,8.3,1.773,19],
      [32,77,6.92,2.47,27],[24,86,4.72,3.8,21],[15,99,6.11,5.3,45]]){
    stone(m,0,x,z,-1.28,r,.893*r,h+1.11,grey,k,-.373);
    m.rect(x,z,r*2.3,r*2.1,h+.31);
  }
  for(const [x,z,h,l,k]of [[16,14,5.75,1.24,51],[17,28,6.38,-1.15,45],
      [12,44,6.7,2.86,83],[17,62,4.58,1.76,81],[22,73,1.55,1.35,71]]){
    tree(m,x,z,h,6.35,l,k,false,true);
    tree(m,x-2.67,z+2.81,h+.37,4.217,-.79,k+34,true,true);
  }
  if(!m.near)return;
  for(let i=0;i<17;i++){
    if(i>=4&&i<=7)continue;
    const x=29.22+.19*i+.994*vary(i+3),z=62-i*2.28,y=.722+max(0,i-9)*.179;
    scrub(m,x-4.47,z,y+.63,1.316,i+29);
    stone(m,0,x,z,.346,2.26,1.86,y+1.54,grey,377+i);
    m.rect(x,z,5.47,4.49,y+2.08);
  }
}

export function haechilboDalmun(m) {
  // GeoNames 2055207 is on top of the spur. The mapped east face of
  // w22529963 and the surf line put the opening about 53 m to the east.
  m.frame(52.68,8.62,5*DEG,()=>dalmun(m));
  mokjinCoast(m);
  const lip=0xa7957d;
  ledge(m,28.7,48.4,4.6,4.2,1.62,.442,lip,2,29,.57);
  ledge(m,42,48.5,22,6,1.78,-.951,lip,2,3,1.26);
  seams(m,42,48.5,22,6,1.78,3,lip);
  for(const [i,[x,w]]of [[47.32,8.04],[48.45,7.36],[49.97,6.96],
      [51.44,6.27],[52.92,5.61],[54.32,5.46],[55.49,4.79]].entries()){
    const y=1.626-.149*i,z=44.05-2.9*i,c=tint(0x9c917e,1.016-.033*i+.033*vary(i));
    ledge(m,x,z,w,2.9,y,-1.14,c,2,7+i,.55);
    seams(m,x,z,w,2.9,y,7+i,c);
    if(!m.near)continue;
    for(const s of across){
      const a=x+s*(w*.5+.872);
      for(let j=0;j<3;j++){
        const u=a+s*.176*vary(i+j),v=z-1.15+j*.992;
        const h=y+.602+.114*vary(j+i);
        tooth(m,1,u,v,-.717,1.53,1.626,h,-s*.374,-.49,tint(c,1.148+.157*vary(i+j+s)),i*5+j*3+s);
      }
      gravel(m,0,a-s*1.49,z,y,.49,1.18,.164,i*12,9);
    }
  }
  for(const [x,z,w,d,y]of [[41,56,10.33,5.885,1.36],[35,39,7.41,5.232,1.694],
    [39,29,4.36,7.133,1.024],[53,52,5.91,5.755,1.31],[55,42,4.28,6.85,1.183],
    [55,31,4.22,6.08,.513],[50,21.62,4.55,4.871,.45],[56,61,5.31,8.364,1.52],
    [57,73,6.28,9.38,1.83],[53,83,8.36,10.58,2.41],[42,80,7.15,10.66,2.09]]){
    stone(m,0,x,z,-.887,w,d,y+.823,grey,x+z,.33,-.113);
  }
  if(!m.near)return;
  for(let i=0;i<38;i++){
    const z=21.82+i*1.18,x=60.38+1.65*vary(i+19),r=.842+.53*vary(i);
    stone(m,0,x,z,-.714,r*1.192,r,.924+r*.353,tint(grey,.91+.254*vary(110+i)),416+i);
  }
  for(const [x,z,y]of [[44,21,.075],[41,32,.629],[40,39,.952],[35,55,.792],[50,54,.382],[56,47,.06],[57,31,.273]]){
    gravel(m,0,x,z,y,.93,2.59,.652,x+z,10);
  }
  for(let i=0;i<22;i++){
    const z=17.71+1.11*i,x=37.52+4.33*vary(i+3),y=.934+.695*vary(i);
    tooth(m,1,x,z,-.472,2.912,2.677,y+.837,-.681,.436,tint(0xb0a793,.936+.153*vary(i)),33+i);
  }
  for(const [x,z]of [[40.64,31.23],[40.82,39.42],[38,54],[34,55],[28,28]]){
    scrub(m,x,z,1.106,1.04,x+z);
  }
  for(let i=0;i<17;i++){
    const x=43.12+.36*i,z=26.87+.49*i,h=.76+.201*vary(i);
    tooth(m,1,x,z,-.26,1.707,1.467,h+.179,-.433,.123,tint(grey,1.173+.19*vary(i+8)),37+i);
  }
}

// A broad canopy needs more than its outside edges to catch the
// shoulder camera while looking up from directly underneath.
function overhead(m,x,z,w,d,y,t,step=1.16) {
  if(!m.near)return;
  const nx=Math.ceil(w/step),nz=Math.ceil(d/step);
  for(let i=0;i<nx;i++)m.rect(x+w*((i+.5)/nx-.5),z,w/nx,d,t,y);
  for(let i=0;i<nz;i++)m.rect(x,z+d*((i+.5)/nz-.5),w,d/nz,t,y);
}

// The 2005 beach photograph shows an open, flat-roofed concrete
// shelter on a projecting plinth, a stepped fascia and a shaded soffit.
// The surfaces to its west and south are estimated visitor approaches.
function haegumShelter(m) {
  const ivory=0xf5f1de,blue=0x637677,shadow=0x747268;
  const wall=0xd6d3c5,cream=0xe5dec6;
  const base=(x,z,w,d,y,top,c,t)=>{
    m.box(x,z,w,d,y,top,c,0,1,1,t||c);
    m.tread(x,z,w,d,top);
  };
  base(-7.71,13.3,5.42,35.8,-.887,3.12,grey,0xb4ab97);
  // The short outer sill meets the dirt approach at the southwest.
  base(-10.61,28.15,.38,4.4,2.58,3.06,grey,0xb5a88e);
  base(2,0,14,9.2,2.773,3.12,ivory,0xc9c4b6);
  m.box(2,0,13.3,8.55,-.55,2.811,0x978c75);
  m.rect(8.57,0,.7,9.13,3.133);
  m.rect(2,-4.41,13.26,.32,3.132);
  for(const [x,w]of [[-1.37,8.45],[7.62,2.44]])m.rect(x,4.44,w,.31,3.128);
  m.rect(-5.22,17.75,.41,26.66,3.12);
  const n=m.near?13:3;
  for(let i=0;i<n;i++){
    const z=4.6+6.76*(i+.5)/n,t=3.12-2.24*(i+1)/(n+1);
    base(4.62,z,3.28,6.76/n,-.772,t,0x9d9483,i%2?0xcebfa2:0xcbbd9f);
    if(!m.near)continue;
    m.box(4.62,z+.222,3.32,.095,t-.089,t-.022,cream);
  }
  for(const s of across)for(const q of across){
    const x=2+s*4.61,z=2.97*q;
    m.box(x,z,.63,.64,3.095,6.302,ivory);
    m.rect(x,z,.969,.969,6.52);
    if(!m.near)continue;
    m.box(x,z,.82,.83,3.103,3.292,0xa6a18d);
    m.box(x,z,.714,.719,3.276,3.561,cream);
    m.box(x,z,.762,.767,3.545,3.63,wall);
    m.box(x,z,.801,.803,5.938,6.071,0xa09d91);
    m.box(x,z,.918,.923,6.057,6.206,cream);
    for(const sign of across){
      m.box(x+sign*.312,z,.056,.411,3.67,5.891,0xd9d6c5);
      m.box(x,z+sign*.324,.406,.037,3.671,5.892,0xd2cfbe);
      m.box(x+sign*.197,z+q*.328,.046,.042,3.716,5.883,0xaca697);
      m.box(x+s*.327,z+sign*.197,.042,.046,3.716,5.883,0xaca697);
    }
  }
  for(const s of across){
    m.box(2,s*2.97,11.56,.57,6.099,6.493,wall);
    m.box(2+s*4.61,0,.547,7.73,6.152,6.382,wall);
  }
  m.box(2,0,12.08,8.015,6.313,6.647,blue);
  m.box(2,0,12.92,8.433,6.575,6.874,ivory);
  m.box(2,0,12.24,7.971,6.854,7.111,cream,0,1,1,0xbdb6a6);
  overhead(m,2,0,13.114,8.714,5.783,7.35);
  if(!m.near)return;
  // Alternating inset panels and light bands make the eaves readable
  // from the pools. Small recessed joints catch the light under the roof.
  m.box(2,0,12.83,8.328,6.867,6.936,shadow);
  m.box(2,0,12.449,8.08,7.094,7.184,ivory);
  m.box(2,0,11.791,7.479,7.153,7.22,0xb9b6aa);
  for(const s of across) {
    m.box(2,s*3.295,11.32,.095,6.163,6.233,blue);
    m.box(2+s*4.949,0,.123,7.65,6.204,6.265,blue);
    m.box(2,s*4.228,12.937,.074,6.633,6.697,cream);
    m.box(2+s*6.467,0,.071,8.396,6.633,6.697,cream);
    m.box(2,s*3.374,11.89,.173,6.273,6.367,cream);
    for(let i=0;i<12;i++){
      const x=-3.178+i*.942;
      m.box(x,s*3.771,.102,.532,6.233,6.348,wall);
    }
    m.box(2+s*5.194,0,.201,7.46,6.27,6.347,wall);
    for(let i=0;i<7;i++){
      const z=-2.727+i*.899;
      m.box(2+s*5.649,z,.654,.099,6.237,6.358,wall);
    }
  }
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const x=2+(i-3.5)*1.064,z=(j-2)*1.053;
    m.box(x,z,1.027,1.024,6.259,6.325,0xc6c9b7);
  }
  for(const [x,z,w,d,n,l]of [[2,0,13.9,9.09,11,7],[-7.71,13.3,5.32,35.7,5,31]]){
    for(let i=0;i<n;i++)for(let j=0;j<l;j++){
      const u=x+w*((i+.5)/n-.5),v=z+d*((j+.5)/l-.5),a=w/n*.484,b=d/l*.482;
      const c=tint(n>5?0xe0dbcb:0xc9bda7,1+.046*vary(i*19+j));
      slab(m,5,[u-a,3.146,v+b],[u+a,3.146,v+b],[u+a,3.146,v-b],[u-a,3.146,v-b],c);
    }
  }
  for(const s of across) {
    m.box(2,s*4.56,14.16,.212,2.919,3.13,wall);
    m.box(2+s*6.973,0,.167,9.04,2.913,3.136,wall);
    const x=4.62+s*1.795;
    m.beam([x,3.062,4.54],[x,.824,11.442],.228,0xb7ad96);
    m.rect(x,7.973,.374,6.828,3.191);
  }
  m.box(2,4.585,14.04,.138,2.812,2.875,blue);
  m.box(8.97,0,.094,9.21,2.799,2.878,blue);
  // Dry-laid stonework between the tide line and the white apron.
  for(let j=1;j<4;j++)for(let i=0;i<11;i++){
    const x=-4.427+1.214*i+.417*(j%2);
    const y=.063+j*.646;
    stone(m,3,x,4.206,y,.992,.574,.848,tint(chalk,.951+.247*vary(i+j*13)),i+41*j,.081);
    if(i<7)stone(m,3,8.501,-3.61+1.188*i,y,.671,1.14,.837,tint(chalk,.915+.16*vary(i*8+j)),i*3+j);
  }
}

function haegumPools(m) {
  const sand=0xd4bf97;
  for(const [i,[x,z,w,d,y]]of [[5.61,13.68,7.88,4.64,.88],[5.713,18.81,9.48,5.62,.782],
      [6.824,24.42,9.55,5.6,.731],[7.562,30.04,8.239,5.64,.805]].entries()){
    ledge(m,x,z,w,d,y,-1.029,sand,5,53+i,.73);
    if(!m.near)continue;
    for(const s of across) {
      const a=x+s*w*.5;
      for(let j=0;j<4;j++){
        const b=a+s*(1.46+.41*vary(i+j)),u=z+(j-1.5)*1.431;
        const r=1.63+.33*vary(i*9+j),h=y+.651+.218*vary(i+j);
        stone(m,3,b,u,-.797,r,.844*r,h,tint(0xaa9c84,.927+.234*vary(j)),j+i*6+s);
      }
      gravel(m,3,a-s*.81,z,y,.61,2.8,.241,18+i*3+s,14);
    }
  }
  for(const [i,[x,z,w,d,h]]of [
    [-2.6,8.3,2.18,2.42,2.418],[-1.4,6.991,2.52,2.23,2.68],[-1.1,10.8,1.893,1.518,1.41],
    [11.75,6.13,2.85,2.58,2.01],[10.86,8.2,1.865,1.439,1.397],
    [1.27,5.71,1.273,1.172,1.947],[7.99,5.79,1.184,1.039,2.12],
    [-3.01,12.47,2.39,3.59,2.194],[-2.78,17.91,2.528,5.8,1.929],
    [-3.02,25.98,2.731,5.603,2.098],[-3.06,31.06,2.33,3.519,2.361]
  ].entries()){
    const c=tint(chalk,.91+.162*vary(i));
    stone(m,3,x,z,-.5,w,d,h+.492,c,i*7+41,.184,.295,true);
    m.rect(x,z,w*2.372,d*2.128,h+.41);
    if(!m.near)continue;
    for(let j=0;j<3;j++)tooth(m,3,x+w*(.381*j+.161)*(x>0?-.57:1),z+d*.529,-.716,w*.581,d*.565,h*1.193,-.38,-.36,c,38+i+j*13);
  }
  for(const [x,z,w,d,h,c]of [
      [15,-7,7.8,8.1,2.941,0xc9b589],[17,2,6.53,8.73,2.413,0xccb48b],
      [18,13,7.61,6.72,1.528,0xc6b496],[22,21,7.514,7.1,1.32,0xd7c29b],
      [27,2,8.16,13.6,2.01,0xd8bea0],[32,21,9.32,11.4,1.811,0xcbb38c],
      [38,5,7.21,13.01,2.21,0xb9a68a],[47,18,9.2,14.21,1.85,0xb9a187],
      [55,33,9.212,10.1,1.126,0xbea783],[58,42,5.77,12.9,1.073,0xc0ac8e],
      [58,57,6.212,10.57,.933,0xc2b08d],[52,72,6.138,8.43,.926,0x928571],
      [44,84,6.023,11.026,1.03,0xb5a587],[33,95,7.023,13.421,.85,0xb3a07d]
  ]){
    stone(m,3,x,z,-1.368,w,d,h+1.281,c,x+z,-.467,.16,true);
    if(x<25)m.rect(x,z,w*1.97,d*1.86,h+.31);
  }
  // A low, wet fringe of sand disappears beneath the tide in front of
  // the dry ledge. Stop the pedestrian surface at the last dry course.
  const points=[
    [.137,23.13,.575,-.437,1.83],[2.257,27.27,.621,-2.92,2.82],
    [3.104,30.79,.693,-2.644,2.14],[3.576,33.104,.751,-1.67,3.69],
    [5.292,33.036,.754,-1.042,4.386],[6.93,32.981,.763,-.131,4.215],
    [8.83,33.035,.759,.819,3.384],[10.449,33.012,.769,.937,2.853],
    [11.737,32.76,.753,2.157,2.46],[11.964,30.633,.713,3.312,.376],
    [12.039,28.26,.717,3.981,-.63],[11.784,25.43,.664,3.32,.192],
    [11.914,22.962,.642,2.241,-.616]
  ].map(([x,z,y,u,v],i)=>[[x,y,z],[x+u*.614,y-.121+.069*vary(i+13),z+v*.674],
    [x+u,y-.44+.083*vary(i+29),z+v],[x+u*1.51,-.725,z+v*1.624]]);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const color=(j,k)=>tint(0xd6bd91,1.082-j*.131+.066*vary(k+3*j));
    for(let j=0;j<3;j++)panel(m,[a[j],b[j],b[j+1],a[j+1]],
      [color(j,i-1),color(j,i),color(j+1,i),color(j+1,i-1)],5,0,1,0,1);
  }
  if(!m.near)return;
  for(let i=0;i<28;i++){
    const t=TAU*i/28;
    const x=4.911+3.733*cos(t)+.864*vary(i+9);
    const z=34.629+1.031*sin(t)+.691*vary(i*71);
    const r=.414+.269*vary(i*7+44);
    tidal(m,x,z,r,1.39+.167*vary(13*i),tint(0xa58f72,1+.237*vary(7*i)),i+77);
  }
  for(let i=0;i<35;i++){
    const a=-.549+i*.118,r=.908+.439*vary(i+21);
    const x=7.721+7.619*cos(a)+.459*vary(i),z=30.843+4.653*sin(a)+.94*vary(i+37);
    const c=tint(i%3?0x82735e:0x9c8c76,.961+.214*vary(i*17));
    stone(m,3,x,z,-.631,r*1.233,r*.919,1.176+.294*vary(i+3),c,67+i,.226,.168);
  }
  for(let i=0;i<27;i++) {
    const x=12.91+(i%3)*2.76,z=-11.8+2.56*(i/3|0)+.74*vary(i+8),h=2.46-.107*z+.372*vary(i);
    stone(m,3,x,z,-.427,2.354,2.154,h+.57,tint(chalk,.92+.196*vary(36+i)),93+i,.22,.13);
  }
  // A field of dark, rounded tidal blocks breaks up the lower pools.
  for(let i=0;i<112;i++){
    const t=i*2.39996,k=.571+.413*vary(23*i+116);
    const x=42.22+31.888*k*cos(t),z=46.1+35.972*k*sin(t);
    if(x<15.53&&z<34.9)continue;
    const r=.283+1.961*(.517+.472*vary(i*47+9))**2;
    const y=.67+.643*r+.14*vary(i+9);
    const c=tint(i%4?0x94816a:0xac9e87,.92+.226*vary(17*i+8));
    if(r>1)tidal(m,x,z,r,y,c,i*7+91);
    else stone(m,3,x,z,-.767,r*1.322,r,y,c,i*7+91,.232*r,.186*r);
    if(i%4===0)gravel(m,3,x,z,.019,r*1.869,r*1.353,.452,8+i,7);
  }
}

function tidal(m,x,z,r,h,c,k){
  const n=7;
  const top=h-.674;
  const p=(i,d,q,y)=>{
    const a=TAU*(i%n)/n+k;
    const t=r*d*(1+.105*vary(k+i%n));
    return [x+t*cos(a)*1.16+r*q,y,z+t*sin(a)];
  };
  for(let i=0;i<n;i++){
    const j=i+1;
    const base=i=>p(i,1,0,-.575);
    const line=i=>p(i,1.031,.067,top*.191+.058*vary(k+i%n));
    const edge=i=>p(i,.731,.132,top*(.841+.053*vary(k+i%n)));
    m.face(base(i),base(j),line(j),line(i),tint(c,.526));
    slab(m,i%2?4:3,line(i),line(j),edge(j),edge(i),tint(c,.876+.19*vary(i+k)),.11,0,.824,.585);
    m.tri(edge(i),edge(j),[x+r*.146,top,z+r*.069],tint(c,1.12+.115*vary(i*(k+1))));
  }
}

// Parallel fracture planes in the headland granite. The upper course
// is offset at the cross-joint and chipped away on the weather side.
function joint(m,x,z,r,h,dx,dz,c,k) {
  const section=[[-.859,-1],[.66,-.962],[1,-.51],[.867,.85],[.24,1],[-1,.832]];
  const n=section.length,y=.416+.219*vary(k*11+1);
  const a=.501*vary(k*2),qx=cos(a),qz=sin(a);
  const row=(t,f,s,p)=>section.map(([u,v],i)=>{
    const l=r*f*(1+.082*vary(i+k));
    const w=l*(u*qx+v*qz),d=l*(v*qx-u*qz);
    return [x+w+dx*t+s*r,h*(t+p*(.77*u+.23*v))-.791,z+d+dz*t];
  });
  const points=[row(0,.935,0,0),row(y,1,0,.034),row(y+.013,.827,.038,.034),
    row(y+.029,.972,.116,.034),row(.943,.879,.114,.047),row(1,.572,.077,.064)];
  const shade=[.747,1.194,.564,.851,1.047];
  for(let i=0;i<n;i++){
    const j=(i+1)%n,key=i%4===0?4:3;
    const color=tint(c,1+.136*vary(i+27*k));
    for(let l=0;l<5;l++){
      const a=points[l],b=points[l+1];
      const rgb=tint(color,shade[l]);
      if(l===0||l===3)slab(m,key,a[i],a[j],b[j],b[i],rgb,i%2*.19,l===0?0:.177,.785,.819);
      else m.face(a[i],a[j],b[j],b[i],rgb);
    }
    m.tri(points[5][i],points[5][j],[x+dx,h-.635,z+dz],tint(c,1.113));
  }
}

function haegumReef(m) {
  // The northern rock footprint is w168917576. The steep stack and
  // its low pine on the western side are inferred from the beach view.
  const pillars=[
    [91,13,9.2,11.4,19.35,-1.84,.94],[98,13,7.3,9.19,18.73,-2.18,.18],
    [86,19,7.41,8.65,16.73,.62,-1.72],[97,20,6.91,7.81,16.77,-1.47,-1.82],
    [102,16,5.82,7.96,13.62,-.973,-1.61],[81,13,5.42,8.52,12.64,1.34,.83],
    [84,25,5.13,7.04,10.13,.831,-1.13],[105,21,5.89,5.77,9.31,-1.18,-1.26]
  ];
  for(const [i,[x,z,w,d,h,dx,dz]]of pillars.entries()){
    const c=tint(0xddbd85,1.014+.11*vary(i));
    stone(m,3,x,z,-.97,w,d,h+.96,c,53+i,dx,dz,true);
    if(!m.near)continue;
    for(let j=0;j<5;j++){
      const theta=(i%2?.211:1.023)+j*1.256637;
      const u=x+w*.888*cos(theta),v=z+d*.948*sin(theta);
      joint(m,u,v,w*.349,h*(.963+.14*vary(i+j)),dx,dz,tint(c,.988+.18*vary(j+15*i)),53+i*8+j);
    }
  }
  for(const [i,[x,z,w,d,h]]of [[75,23,5.42,7.626,3.39],[79,28,6.412,6.57,3.76],
      [91,23,6.04,5.92,4.1],[109,20,6.51,6.62,4.35],[114,24,3.751,4.839,2.92],
      [94,5,9.75,5.637,6.36],[83,6,6.49,7.514,5.48]].entries()){
    stone(m,3,x,z,-1,w,d,h+.84,0xbfa57c,28+i,-.843,-.296);
  }
  for(const [i,[x,z,y,h,dx]]of [[89.77,14.19,19.09,3.83,1.38],[93.82,14.34,18.55,3.284,-.94],
      [97,12.12,18.141,3.392,1.137],[84.29,15.1,16.235,5.31,-1.72],[84.25,23.56,13.24,3.37,-2.81],
      [78.76,25.31,3.231,6.53,-5.16],[76.31,26.08,2.939,4.46,-5.17],[81.18,21.19,5.72,5.85,-4.18],
      [78.74,23.486,3.413,4.72,-1.861]].entries()){
    tree(m,x,z,y,h,dx,43+i);
    if(i!==4&&i!==7&&i!==8)scrub(m,x,z,y,2.85,i);
    if(!m.near)continue;
    const reach=i<3?-.51*h:i===4?-h:-.89*h;
    for(let j=0;j<7;j++){
      const r=2.07+.446*vary(i+j),s=1.17+.281*vary(12*i+j);
      const c=tint(0x3c5235,.994+.184*vary(3*i+j));
      const u=x+reach*(.263+.156*j)+.44*vary(i+j);
      const v=z+1.973*vary(j*31+i),a=y+h*(.214+.087*j);
      spray(m,[u,a,v],r*1.267,r,s,c,i+j,true);
      branch(m,[x,y-.08,z],[u,a+.38,v],.119,0,0x42352a,4);
    }
  }
  // Raised blades on the southern reef follow w168917570. Water
  // remains visible in the straight channel between the two outcrops.
  const teeth=[[95,62,5.96,7.62,4.32],[99,70,6.22,11.37,6.14],[104,85,5.35,6.18,3.24],
    [107,61,8.235,9.76,5.71],[118,66,11.63,12.47,7.22],[123,91,5.43,10.62,4.28],
    [132,72,11.28,13.91,6.18],[142,74,8.81,11.61,5.98],[151,81,6.34,7.17,3.92]];
  for(const [i,[x,z,w,d,h]]of teeth.entries()){
    const c=tint(0xc4b395,.974+.148*vary(i+3));
    stone(m,3,x,z,-1.26,w,d,.986+h*.738,c,32+i,-1.185,.139);
    for(let j=0;j<(m.near?9:2);j++){
      const a=.271+j*2.39996;
      const u=x+w*.693*cos(a),v=z+d*.639*sin(a);
      const r=1.647+.517*vary(i+j);
      tooth(m,j%2?3:4,u,v,-.972,r*1.426,r*1.652,.94+h*(.951+.373*vary(i*9+j)),
        -.411+.261*vary(i+j),-.521,tint(c,1.094+.145*vary(i*26+j)),113+i*18+j);
    }
  }
}

function haegumBluff(m) {
  // Clusters of forest on the shoulder of the coast are evergreen.
  // In the clearing only the broad-leaf group follows the season.
  for(const [i,[x,z,y,h]]of [
    [-12.58,-2.76,2.62,8.39],[-12.93,5.42,4.821,8.75],[-14.63,13.19,4.35,8.65],
    [-13.95,25.5,4.88,7.71],[-15.69,19.54,4.04,5.45],[-18.1,-4.85,2.713,5.98],
    [-9.53,-10.92,2.698,6.82],[-6.43,-8.324,2.774,5.13],[-2.8,-10.824,2.813,7.91],
    [3.721,-10.86,2.812,5.94],[8.393,-12.34,2.93,7.77],[15.43,-17.22,2.17,7.39],
    [19.32,-22.34,2.019,6.24],[26.93,-18.54,1.693,5.71]
  ].entries()){
    tree(m,x,z,y,h,-1.117+.91*vary(i+61),28+i,i%4===1,true);
    if(z< -8||x< -15.11)scrub(m,x,z,y-.11,2.22,i+6);
  }
  for(let i=0;i<6;i++){
    const x=45.48+3.667*i,z=-15.77-3.687*i;
    const y=5.114+.753*vary(i);
    stone(m,3,x,z,-1.18,6.851,7.047,y+.81,0xcaa77c,73+i,-1.213,.26);
    for(let j=0;j<(m.near?6:1);j++){
      const u=x-1.06+2.378*vary(i+j),v=z+2.611*vary(i*6+j);
      spray(m,[u,y-1.56,v],2.86,2.39,3.3,tint(0x405734,1+.168*vary(j*7+i)),i*11+j);
    }
  }
  for(let i=0;i<11;i++){
    const x=41.4+7.873*vary(i),z=1.85-6.32*i,h=5.91+4.17*vary(i+16);
    const c=tint(0xd4b589,1+.109*vary(i+32));
    stone(m,3,x,z,-1.155,7.619,7.166,h+1.184,c,131+i,-1.87,.29,true);
    tree(m,x-1.84,z+.153,h-.837,4.763,1.48,43+i);
    scrub(m,x-.68,z+.33,h-.782,2.061,i+21);
    if(!m.near)continue;
    for(let j=0;j<4;j++){
      const u=x+(.259+j*.218)*7.62;
      joint(m,u,z+5.921,1.576,h*(.967+.34*vary(j*5+i)),-.841,-.741,
        tint(c,1.062+.201*vary(i+j)),17+i*3+j);
    }
    for(let j=0;j<9;j++)spray(m,[x-2.363+3.17*vary(j+i),h-1.392+.413*vary(i+3*j),z+2.443*vary(j*17)],
      2.882,2.38,2.48,tint(0x405939,.991+.188*vary(i*3+j)),11+i+j,true);
  }
}

export function haegumManmul(m) {
  haegumShelter(m);
  haegumPools(m);
  haegumReef(m);
  haegumBluff(m);
}

// Judun-ri. The 26 stones run through the depth of the surviving arch.
// The outer radius follows the 8.55 m span. The inner radius uses the
// separate 6.8 m clear-span record. There is no roadway over the ruin.
function rainbowArch(m) {
  const spring=4.27,ri=3.4,ro=4.275,step=PI/26;
  const p=(a,r,z)=>[cos(a)*r,spring+sin(a)*r,z];
  const mortar=0x80715b;
  for(let i=0;i<26;i++){
    const a=i*step,b=(i+1)*step;
    const c=tint(0xd7c19b,.964+.161*vary(i+39));
    const inner=m.near?ri+.051:ri,outer=m.near?ro-.075:ro;
    const t=m.near?1.481:1.55;
    const under=p(a,inner,t),foot=p(b,inner,t),cap=p(b,outer,t),top=p(a,outer,t);
    const back=([x,y,z])=>[x,y,-z];
    const paint=m.near?mortar:c;
    m.face(under,foot,cap,top,paint);
    m.face(back(under),back(foot),back(cap),back(top),tint(paint,.855));
    m.face(under,foot,back(foot),back(under),tint(paint,.521));
    m.face(top,cap,back(cap),back(top),tint(paint,1.067));
    if(!m.near)continue;

    const r=ri+.018*vary(3*i+14),R=ro+.049*vary(7*i+94);
    const aa=a+.004,bb=b-.004;
    const ring=(z,d)=>{
      const u=aa+d*.009,v=bb-d*.009;
      // Rounded scars of damaged arrises, with the long faces left flat.
      const l=r+d*.026,h=R-d*.028;
      const q=.015+.012*vary(i+z);
      return [[u+.017,l],[v-.016,l],[v,l+.069],[v,h-.084],
        [v-q,h],[u+.016,h],[u,h-.071],[u,l+.077]];
    };
    const make=(z,d)=>ring(z,d).map(([a,r])=>p(a,r,z));
    const rear=-1.542-.016*vary(i+12),front=1.539+.018*vary(i+31);
    const rims=[make(rear,1),make(rear+.046,0),make(front-.044,0),make(front,1)];
    for(let j=0;j<8;j++){
      const k=(j+1)%8,f=[.473,.622,.714,.876,1.054,.778,.64,.644][j];
      for(let q=0;q<3;q++){
        const left=rims[q],right=rims[q+1];
        const rgb=tint(c,f*(q===1?.984:1.124));
        if(q===1)slab(m,6,left[j],left[k],right[k],right[j],rgb,(i%2)*.187,0,.721,1);
        else m.face(left[j],left[k],right[k],right[j],rgb);
      }
    }
    for(const [z,face]of [[rear,rims[0]],[front,rims[3]]]){
      const s=(r+R)*.5,w=(a,r)=>coords(6,.083+.784*(a-aa)/(bb-aa),.049+.909*(r-ri+.027)/(ro-ri+.097));
      const uv=ring(z,1).map(a=>w(...a)),center=p((a+b)*.5,s,z);
      for(let j=0;j<8;j++){
        const k=(j+1)%8,c0=tint(c,(z<0?.869:1.063)+.049*vary(j+i*8));
        m.tri(face[j],face[k],center,c0,brook,[uv[j],uv[k],w((a+b)*.5,s)]);
      }
    }
    // Discrete lichen stains grow back from damp, chipped outer joints.
    if(i%3!==1)for(let j=0;j<6;j++){
      const t=aa+(.207+.186*(j%3)+.055*vary(i*8+j))*(bb-aa);
      const r=R-.133-.141*(j>2)-.061*vary(21*i+j);
      const u=front+.025;
      m.tri(p(t,r,u),p(t+.012,r-.044,u),p(t+.016,r+.042,u),tint(0x8b8b53,.913+.19*vary(j+i)));
    }
  }
  for(const s of across){
    // A short vertical course seats each springer on the natural bedrock.
    const riser=1.941/4;
    m.box(s*4.073,0,1.194,3.09,1.913,4.244,mortar);
    for(let i=0;i<4;i++){
      const y=4.27-riser*(i+1),l=3.419+.039*i,u=4.614+.184*i;
      const x=(l+u)*s*.5,c=tint(0xc8baa2,.941+.173*vary(i+s*15));
      const d=3.193+.116*i;
      m.box(x,0,u-l,d,y+.013,y+riser-.011,c);
      if(!m.near)continue;
      for(const q of across){
        const z=q*(d*.5+.024);
        slab(m,6,[s*l,y+.04,z],[s*u,y+.04,z],[s*(u-.064),y+riser-.034,z],[s*(l+.033),y+riser-.034,z],c);
      }
      for(let j=0;j<3;j++){
        const v=d*(j/3-.5),a=s*(l-.027);
        slab(m,6,[a,y+.04,v],[a,y+.04,v+d/3],[a,y+riser-.041,v+d/3],[a,y+riser-.041,v],tint(c,.905));
      }
    }
    // Keep the full cross section in contact with bedrock, including
    // the inside toe facing the channel and the overhanging end faces.
    const rim=loop(10,i=>{
      const a=TAU*i/10+.43,c=cos(a),d=sin(a);
      const x=4.878+1.451*Math.sign(c)*abs(c)**.373;
      const z=2.28*Math.sign(d)*abs(d)**.274;
      return [s*x,2.653+.223*vary(i+s*17),z];
    });
    const bottom=rim.map(([x,,z],i)=>[x+s*.084*vary(i),-1.173,z*1.415]);
    const face=rim.map(([x,y,z],i)=>[x+s*(.113+.143*vary(i*3)),y*.38,z*1.23]);
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length,c=tint(s>0?0xdcc9a8:0xa2917b,.936+.156*vary(38*i+s));
      slab(m,6,bottom[i],bottom[j],face[j],face[i],tint(c,.685));
      slab(m,6,face[i],face[j],rim[j],rim[i],c);
      m.tri(rim[i],rim[j],[s*4.971,2.984,0],tint(c,1.123));
    }
    m.rect(s*4.847,0,2.876,3.732,5.127);
    m.rect(s*4.891,0,2.942,6.63,2.881);
  }
  if(!m.near)return;
  for(let i=0;i<10;i++) {
    const w=ri*2/10,x=(i-4.5)*w;
    const lo=spring+Math.sqrt(max(0,ri*ri-(abs(x)+w/2)**2))-.311;
    m.rect(x,0,w,3.38,8.69,lo);
  }
  overhead(m,0,0,6.214,3.46,5.287,8.709,1.202);
}

// A series of eroded shelf edges on the west bank gives a walkable
// approach both upstream and down. The separate slabs keep steps low.
function rainbowBank(m) {
  const path=[
    [-13,-10.8,-4.82,-1.157,1.371],[-10.8,-8.6,-4.62,-1.202,1.218],
    [-8.6,-6.4,-4.22,-1.217,1.073],[-6.4,-4.2,-3.62,-1.183,.918],
    [-4.2,-2.0,-3.326,-1.191,.778],[-2.0,2.12,-3.283,-1.167,.621],
    [2.12,4.38,-3.371,-1.166,.493],[4.38,8.34,-3.854,-1.262,.393],
    [8.34,11.11,-4.572,-1.184,.299],[11.11,13.64,-5.139,-1.149,.236],
    [13.64,17.75,-12.67,-1.14,.171],[17.75,20.75,-5.313,-1.332,.047],
    [20.75,23.61,-5.86,-1.516,-.098]
  ];
  for(const [i,[a,b,l,u,y]] of path.entries()){
    const x=(l+u)/2,z=(a+b)/2,w=u-l,d=b-a;
    const c=tint(0xc5b399,.929+.084*vary(i));
    ledge(m,x,z,w,d,y,-1.946,c,6,73+i,.414);
    seams(m,x,z,w,d,y,53+i,c);
    if(!m.near)continue;
    for(const side of across){
      const p=side>0?u:l;
      for(let j=0;j<4;j++){
        const s=j*.241+.138;
        const dz=z+d*(s-.5),r=.433+.136*vary(7*i+j);
        stone(m,6,p+side*.193,dz,y-r*1.71,r,r*1.313,r*(1.592+.137*vary(j+i)),tint(c,1.093),107+3*i+j);
      }
      gravel(m,6,p-side*.212,z,y,.11,d*.438,.118,i+(side<0?5:16),6);
    }
  }
  ledge(m,-14.47,15.685,3.6,3.46,.031,-1.61,0xa39682,6,81,.63);
  ledge(m,-16.86,15.69,1.18,1.98,-.128,-1.68,0xaa9983,6,63,.46);
}

// The channel is independent of the navigation surface. Keep each
// section level so the gravity shader always moves towards the cascade.
function paryonStream(m) {
  // Upstream distance, surface height, left and right water edges.
  const sections=[
    [-23.08,3.36,-2.47,3.85],[-19.71,2.45,-1.83,3.37],[-16.26,1.87,-1.67,3.39],
    [-14.63,1.69,-1.48,3.51],[-13.24,1.173,-1.33,3.02],[-11.77,1.07,-1.34,3.25],
    [-8.59,.96,-1.38,4.13],[-7.22,.723,-1.31,4.07],[-5.43,.683,-1.34,3.34],
    [-4.95,.479,-1.36,3.08],[-2.11,.367,-1.41,3.67],[1.83,.236,-1.38,3.49],
    [4.15,.164,-1.37,3.56],[7.02,.108,-1.43,4.83],[9.54,.064,-1.31,5.05],
    [12.52,.014,-1.37,4.84],[15.71,-.041,-1.35,4.96],[17.35,-.109,-1.19,4.49],
    [18.74,-.183,-1.55,4.24],[20.7,-.31,-1.53,4.61],[21.05,-.671,-1.42,4.36],
    [21.62,-.774,-1.68,4.34],[23.57,-.84,-1.81,4.67],[24.14,-1.317,-2.3,4.06],
    [25.41,-1.366,-2.81,3.46],[29.01,-1.441,-4.42,2.28],[31.63,-1.52,-5.82,1.76],
    [35.34,-1.81,-9.18,-1.52],[40.04,-2.44,-13.64,-5.24],[43.27,-3.52,-16.98,-9.37],
    [46.33,-4.11,-19.33,-12.65]
  ];
  const n=m.near?7:2;
  if(m.near)m.jet=[brook,174,7,73,244];
  const bank=sections.map(([z,y,l,r],j)=>loop(n+1,i=>{
    const t=i/n,w=1-abs(2*t-1);
    return [l+(r-l)*t+.126*w*vary(i+31*j),y,z+.073*w*vary(i+17*j)];
  }));
  for(let j=1;j<sections.length;j++){
    const [z,y,l,r]=sections[j],[zz,yy]=sections[j-1];
    const a=bank[j-1],b=bank[j],drop=(yy-y)/(z-zz);
    const fast=drop>.197;
    const shade=z<3.17&&z> -2.21?.769:1;
    const color=tint(fast?0xc4ebed:z< -2.41||z>17?0x99c7bd:0x86b5af,shade);
    for(let i=0;i<n;i++){
      const c=tint(color,.95+.136*vary(i+7*j));
      const e=abs(i*2+1-n)/n,k=tint(c,1.043-.243*e);
      const v=tint(k,fast?1.189:.979);
      panel(m,[b[i],b[i+1],a[i+1],a[i]],[v,tint(v,1.072),k,tint(k,.94)],
        7,.032+(i%3)*.296,.359+(i%3)*.296,.017,.983);
      if(!m.near||!fast)continue;
      const p=(t,f,h)=>{
        const v=mix(mix(a[i],a[i+1],t),mix(b[i],b[i+1],t),f);
        return [v[0],v[1]+h,v[2]];
      };
      for(let q=0;q<5;q++){
        const f=.13+.658*abs(vary(q+i*11)),t=.14+.161*q;
        const c=q%3?0xdbeee5:0x9fcfd1;
        m.tri(p(t,f-.115,.037),p(t+.122,f+.117,.046),p(t+.057,.96,.031),c);
        m.tri(p(t,.877,.088),p(t+.118,.951,.077),p(t,1.16,.275+.123*vary(i+17*q)),c);
      }
    }
    const side=(i,c)=>{
      const x=a[i],u=b[i],s=i===0?-1:1;
      const bed=p=>[p[0]+s*.841,p[1]-2.431,p[2]];
      m.face(x,u,bed(u),bed(x),c);
    };
    side(0,0x726453);side(n,0x947e62);
    if(!m.near)continue;
    for(let i=0;i<8;i++){
      const d=1.147+(r-l-1.649)*(.5+.478*vary(i+j*31));
      const t=.11+.747*abs(vary(i+81*j));
      const p=[l+d,yy*(1-t)+y*t+.039,zz+(z-zz)*t];
      const w=.072+.119*abs(vary(i+j));
      const v=min(.416,(z-zz)*.22);
      m.tri(p,[p[0]+w,p[1]+.014,p[2]+v*.5],[p[0]+w*.37,p[1]-.014,p[2]+v],
        tint(i%3===1?0xd3e5d8:0x98bbb8,shade));
    }
  }
}

function paryonRocks(m) {
  // Twin masses of bedrock are the abutments. The lower pale slabs
  // continue downstream to the small drops visible in the valley view.
  for(const [i,[x,z,y,w,d,h,dx,dz]]of [
    [-6.34,-.24,-1.34,3.01,3.512,4.21,-.31,.14],
    [6.63,-.39,-1.29,3.94,4.46,4.34,-.132,.191],
    [-7.28,3.91,-.894,3.526,4.832,5.85,-.389,-.31],
    [6.89,3.671,-.89,4.244,4.16,4.997,-.741,-.337],
    [-7.88,-5.33,-1.411,4.031,4.671,4.434,-.41,-.19],
    [7.72,-5.46,-1.114,4.69,4.157,4.074,-.261,.12],
    [-8.63,-9.56,-1.141,4.236,5.934,3.646,.241,.161],
    [6.481,-11.174,-.87,4.97,4.376,5.17,-.764,-.184],
    [8.331,8.27,-1.16,4.23,3.394,3.96,.64,-.93],
    [-10.34,7.31,-1.132,4.966,5.831,3.68,-.47,-.64],
    [-7.44,10.63,-1.737,2.61,2.946,3.14,-.417,-.292],
    [8.78,12.44,-1.96,5.12,3.44,4.47,-.611,-.529],
    [7.34,19.36,-1.814,4.428,3.795,3.724,.435,-.51],
    [8.038,23.832,-2.684,5.253,4.611,3.671,-.825,.235],
    [-9.12,21.89,-2.166,3.91,3.21,3.226,-.683,-.451],
    [-8.221,26.498,-2.652,4.69,5.221,3.45,-.55,1.47],
    [5.291,30.176,-2.859,4.286,5.59,2.83,-.85,-.32],
    [-10.71,31.96,-3.634,3.61,4.689,2.94,-.66,.22],
    [3.11,35.638,-3.71,6.657,5.94,2.86,-1.422,.48],
    [-1.433,39.973,-4.831,5.917,4.62,2.911,-1.273,-.819],
    [1.481,-17.51,-1.316,2.19,3.845,4.994,-.133,.211],
    [-7.933,-16.611,-.69,4.11,5.95,3.66,.33,.719],
    [6.63,-18.27,.221,4.96,7.041,6.111,-.41,.121],
    [-.88,-23.4,1.31,4.851,4.821,3.414,-.75,.187]
  ].entries()){
    const color=tint(x<0?0xb59d87:0xddceb5,1+.117*vary(i*33));
    stone(m,6,x,z,y,w,d,h,color,91+i,dx,dz,true);
    if(x>0||x+w< -3.37)m.rect(x,z,w*1.938,d*1.996,y+h+.227);
    if(!m.near)continue;
    for(let j=0;j<3;j++){
      const a=.168+j*1.148+i*1.923;
      const u=x+w*.782*cos(a),v=z+d*.822*sin(a);
      const c=tint(color,.87+.176*vary(i+j));
      if(u<0&&u> -6.56&&z> -13.91&&z<25.57)continue;
      tooth(m,6,u,v,y,w*.533,d*.429,h*(.765+.194*vary(i+j)),dx-.43,dz+.25,c,i*19+j);
    }
  }
  for(const [i,[x,z,y,w,d,h]]of [
    [1.67,-9.13,.436,1.629,1.428,1.646],[-.29,-10.13,.371,.827,.738,.763],
    [1.41,-6.3,.117,.984,1.416,1.027],[2.56,-4.17,-.461,1.573,2.013,1.448],
    [2.791,1.77,-.793,1.113,1.027,1.379],[1.94,4.31,-.87,1.075,1.37,1.352],
    [.04,7.61,-.486,.826,.636,.742],[1.92,9.37,-.856,1.16,1.291,1.437],
    [4.12,10.43,-1.063,1.973,1.539,1.633],[.74,11.17,-1.31,.801,.97,1.59],
    [3.98,15.483,-1.73,2.227,3.284,2.364],[.711,17.31,-1.186,.926,1.731,1.329],
    [3.921,18.83,-1.804,1.51,2.29,2.184],[-.279,20.26,-1.193,.718,1.041,1.25],
    [3.72,22.55,-2.13,2.072,1.45,1.68],[.27,23.2,-2.15,.884,1.533,1.376],
    [-1.45,25.52,-2.31,1.61,1.311,1.484],[2.04,26.39,-2.733,2.826,2.688,1.771],
    [-4.881,28.361,-2.816,1.322,2.572,2.364],[-1.184,29.66,-3.217,2.227,1.416,2.162]
  ].entries()){
    const c=tint(i%4?0xb6ab98:0x978e7d,.956+.175*vary(i));
    stone(m,6,x,z,y,w,d,h,c,36+i,-.171,.129,m.near);
    if(y+h>.722&&x>.916)m.rect(x,z,w*1.94,d*1.97,y+h+.31);
    if(m.near)gravel(m,6,x+.21,z+.211,y+h*.766,.673*w,.617*d,.316,33+i,9);
  }
}

function paryonWood(m) {
  // Upright pines behind the span and overhanging maples by the water.
  for(const [i,[x,z,y,h,dx,b]]of [
    [-7.57,4.21,4.167,7.14,2.071,1],[-8.483,.263,2.114,11.43,1.83,0],
    [8.338,-.271,2.644,12.56,-2.09,0],[7.881,5.321,3.223,6.18,-1.341,1],
    [-7.401,-3.41,2.118,6.41,.557,1],[-8.566,-7.651,2.157,9.448,1.811,0],
    [6.422,-7.744,2.376,8.637,.561,1],[8.54,-12.54,3.747,10.673,-1.12,0],
    [-9.54,8.61,2.038,6.441,1.712,1],[7.342,11.77,1.912,7.31,-.621,1],
    [7.044,18.17,1.138,7.87,-2.24,1],[-9.419,23.911,.036,9.321,1.3,0],
    [10.934,21.14,-.283,12.525,-1.35,0],[-12.56,25.781,-1.863,7.134,1.994,1],
    [-7.275,27.12,.165,5.322,1.04,1],[10.187,28.37,-.579,7.264,-1.27,1],
    [-14.291,-10.81,.21,11.04,.846,0],[-15.114,-5.93,.104,8.632,-1.64,1],
    [14.73,-7.619,2.981,10.77,-2.281,0],[15.667,3.718,4.031,8.333,-1.805,1],
    [-15.232,2.427,.06,11.437,1.718,0],[13.771,10.626,1.069,8.51,-1.04,1],
    [-13.493,8.291,-.411,8.686,1.673,1],[16.771,16.312,3.877,9.21,.784,1],
    [-6.134,-17.613,2.123,8.939,.722,1],[2.621,-19.64,2.861,7.89,1.061,1],
    [7.116,-21.29,5.013,10.78,-1.84,0],[-12.324,-19.471,.627,10.714,1.973,0],
    [-2.712,-24.34,3.767,13.322,-.611,0],[14.226,-19.131,4.168,7.7,-1.881,1]
  ].entries()){
    tree(m,x,z,y,h,dx,32+i,!!b,i<16);
    scrub(m,x,z,y-.277,1.986,i+6);
    if(!b||!m.near)continue;
    for(let j=0;j<3;j++){
      const u=x+h*.12*cos(j*2.396+i),v=z+h*.17*sin(j*2.396+i);
      const c=tint(0x497d39,.887+.127*vary(j*6+i));
      m.foliage(()=>spray(m,[u,y+h*(.31+.062*j),v],h*.247,h*.274,h*.371,c,j*11+i,true));
    }
  }
  if(!m.near)return;
  // Low, leaning maples on the rock shoulders. The branches fork
  // above a short bole and stay visible after the seasonal leaf drop.
  for(const [k,[x,z,y,h,d]]of [
    [-6.39,4.36,4.176,2.96,1.38],[6.04,4.689,3.44,3.217,-1.73],
    [-5.965,1.13,2.5,3.512,1.291],[6.17,-2.13,2.55,3.677,-1.71],
    [4.59,15.81,.176,2.113,-1.383],[-6.91,7.41,1.85,3.179,1.41],
    [5.918,8.215,1.53,2.421,-1.142],[4.774,23.81,.036,2.419,-1.01],
    [-7.954,-15.86,2.201,3.718,1.03],[5.612,-11.68,3.787,3.688,-1.28]
  ].entries()){
    const stem=[x+d*.552,y+h*.524,z],tip=[x+d,y+h*.83,z+h*.124];
    const bark=0x553B29;
    branch(m,[x,y-.74,z],stem,.044*h,.074,bark);
    branch(m,stem,tip,.083,0,bark);
    m.rect(x+.457*d,z,abs(d)+h*.828,h*.968,y+h*1.178,y+h*.179);
    for(let j=0;j<9;j++){
      const a=j*2.39996+k,v=(.567-.024*j)*h;
      const root=j<4?mix([x,y,z],stem,.531+.098*j):mix(stem,tip,.163*j-.584);
      const fork=(t,u,f)=>[root[0]+t*v*cos(a+f)+.238*d,root[1]+h*u,root[2]+t*v*sin(a+f)];
      const b=fork(.663,.064,0);
      branch(m,root,b,.048,.032,bark,3);
      for(const s of across){
        const end=fork(1,.133+.077*vary(j+k+s),s*.324);
        branch(m,b,end,.037,0,bark,3);
        branch(m,mix(b,end,.51),fork(.895,.234,.213*s),.029,0,bark,3);
        const c=tint(j%2?0x538136:0x60883e,1+.131*vary(j+11*k+s));
        m.foliage(()=>{
          spray(m,low(end,.088*h),.232*h,.194*h,.231*h,c,j+k+s);
          spray(m,low(mix(b,end,.51),.046*h),.167*h,.202*h,.266*h,tint(c,1.179),j+15*k+s);
        });
      }
    }
  }
}

export function judunRainbow(m) {
  paryonRocks(m);
  rainbowBank(m);
  paryonStream(m);
  rainbowArch(m);
  paryonWood(m);
  for(const [x,z,w,d,y,low]of [
    [2.79,.104,2.22,2.47,1.908],[4.268,14.294,2.871,3.336,1.817],
    [-7.371,-5.674,5.26,7.017,10.164,3.589],[-7.332,-13.678,7.918,4.91,9.461,3.21],
    [-10.772,10.7,12.58,3.763,11.712,2.681]
  ])m.rect(x,z,w,d,y,low);
  overhead(m,-8.526,21.593,6.67,6.48,3.312,10.55,1.7);
}
