// Changjon Street, Pyongyang. All heights in the outline table include
// the crown. Balconies, colours, base courses and roof details are estimates.
import { ShapeUtils, Vector2 } from 'three';
import { DEG, min, max, hypot, round, abs, tint } from './model-kit.mjs';
import { blocks } from './changjon-outlines.mjs';

const white=0xf4f2ea,pale=0xdcded9,grey=0xabb6ba,stone=0xb9b8ad,steel=0x607883;
const at=([x,z],y)=>[x,y,z];
function edges(ring,fn){
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    fn(a,b,i,(i+1)%ring.length,hypot(a[0]-b[0],a[1]-b[1]));
  }
}

// Offset along both incident edges. Keep corners on opposite sides
// of the curve joined even at the inside elbow of the towers.
function rim(p,size){
  const side=p.map(([x,z],i)=>{
    const [u,v]=p[(i+1)%p.length],d=hypot(x-u,z-v);
    return [(z-v)/d,(u-x)/d];
  });
  return p.map(([x,z],i)=>{
    const [a,b]=side[i],[c,d]=side[(i+p.length-1)%p.length];
    const r=size/max(.6,1+a*c+b*d);
    return [x+(a+c)*r,z+(b+d)*r];
  });
}

function roof(m,p,h,c){
  for(const [i,j,k] of ShapeUtils.triangulateShape(p.map(t=>new Vector2(...t)),[]))
    m.tri(at(p[i],h),at(p[j],h),at(p[k],h),c);
}
function wall(m,p,b,t,c,tex=0,rows=1,pitch=2.83){
  edges(p,(a,d,i,j,w)=>m.wall(at(a,b),at(d,b),at(a,t),at(d,t),c,tex,w/pitch,rows,tex===4?2:8));
}

function crest(m,p,q,b,t,c,tex=0){
  edges(p,(a,d,i,j)=>{
    m.face(at(q[i],b),at(q[j],b),at(q[j],t),at(q[i],t),c,tex);
    if(m.near)m.face(at(a,b),at(d,b),at(q[j],b),at(q[i],b),tint(c,.64));
    if(m.near)m.face(at(q[i],t),at(q[j],t),at(d,t),at(a,t),tint(c,.92));
  });
}

// Keep every window on the correct floor as the camera changes distance.
// Vary the atlas column at each bend to avoid repeating a row of lit rooms.
function windows(m,a,d,b,t,w,rows,type,col,seed,lights){
  if(!type)return m.face(at(a,b),at(d,b),at(d,t),at(a,t),col);
  const pitch=type===3?4.5:type===2?3.35:2.63;
  const n=max(1,round(w/pitch)),size=m.near?8:16,dy=(t-b)/rows;
  const pt=(i,y)=>[a[0]+(d[0]-a[0])*i/n,y,a[1]+(d[1]-a[1])*i/n];
  for(let j=0;j<rows;j+=size)for(let i=0;i<n;i+=size){
    const u=min(size,n-i),v=min(size,rows-j);
    const base=(seed+7*i+11*j+Math.floor(j/size)*3)%(size-u+1);
    const left=base/size,right=(base+u)/size;
    const hi=t-dy*j,low=hi-dy*v;
    const tile=m.near?type:lights===1?(j===0?12:11):lights===2&&j===0?10:type+12;
    const top=1,bottom=1-v/size;
    m.face(pt(i,low),pt(i+u,low),pt(i+u,hi),pt(i,hi),col,tile,
      [[left,bottom],[right,bottom],[right,top],[left,top]]);
  }
}

// Estimated porch edge, position on that edge and terrain relative to
// each block. Keep the overhang above the pedestrian and off the road.
const porch={
  '1':[9,0.5,0.03],
  '2':[5,0.5,0.22],
  '3':[30,0.78,0.11],
  '4':[10,0.5,-0.02],
  '5':[19,0.5,-0.13],
  '6':[14,0.22,-0.43],
  '7':[2,0.5,0.52],
  '8A':[26,0.5,0.11],
  '8B':[27,0.5,0.3],
  '9A':[27,0.5,-0.14],
  '9B':[11,0.5,-0.33],
  '10A':[27,0.5,-0.16],
  '10B':[30,0.5,0.25],
  '11':[3,0.5,0.14],
  '12':[39,0.5,0.31],
  '13':[36,0.5,0.16],
  '14':[37,0.5,-0.03],
};
function entrance(m,key,p,floor,warm){
  const [edge,f,offset]=porch[key];
  const [x,z]=p[edge],[u,v]=p[(edge+1)%p.length];
  const dx=u-x,dz=v-z,limit=min(2.69,hypot(dx,dz)*.48);
  const y=floor+offset,brass=warm?0xb78d5f:0x93acb6;
  m.frame(x+dx*f,z+dz*f,Math.atan2(dz,dx),()=>{
    const w=min(1.27,limit-.19);
    // Transom, steel door stiles and two brass pulls.
    m.box(0,.06,2*w,.19,y-.22,y+2.95,steel);
    m.box(0,.165,2*w-.09,.05,y+2.44,y+2.88,0x25475a);
    m.box(0,.204,2*w-.21,.04,y+2.63,y+2.72,white,6);
    for(const sign of [-1,1]){
      const mid=sign*w*.5;
      m.box(mid,.17,w-.067,.08,y+.13,y+2.34,0x1b374b);
      m.box(mid,.22,w-.14,.052,y+.36,y+2.21,0x385369);
      m.box(mid,.25,w-.17,.044,y+1.03,y+1.12,brass);
      m.box(mid,.252,w-.15,.045,y+1.94,y+2.13,0x627d8c);
      m.box(mid,.25,w-.17,.042,y+.16,y+.28,brass);
      for(const h of [.9,1.36])m.box(sign*.17,.29,.048,.14,y+h,y+h+.04,steel);
      m.box(sign*.17,.36,.052,.05,y+.9,y+1.4,brass);
      m.box(sign*(w+.084),.083,.198,.31,y-.21,y+3.1,stone);
      m.box(sign*(w+.087),.24,.11,.056,y+.17,y+2.89,pale);
      // Two sloping stays leave a clear walk beneath the awning.
      const side=sign*(limit-.17);
      m.beam([side,y+3.99,.025],[side,y+3.4,1.83],.068,steel);
      m.box(side,.15,.16,.29,y+3.85,y+4.11,brass);
    }
    m.box(0,.99,limit*2,2.09,y+3.09,y+3.29,steel);
    m.box(0,1.01,limit*2+.08,2.13,y+3.29,y+3.39,pale);
    m.box(0,2.06,limit*2+.1,.14,y+3.099,y+3.31,brass);
    m.box(0,.86,2*w-.11,.23,y+3.04,y+3.09,white,6);
    for(let n=-2;n<3;n++)m.box(n*limit*.37,.95,.077,1.92,y+3.39,y+3.45,grey);
    m.rect(0,.12,2*w+.34,.29,y+3.045);
  });
}

// A mapped restaurant occupies the street side of block 5. Three bays
// follow the surveyed curve. Only the category is known. The brass doors,
// screened tables and hand-drawn category sign are estimates.
function restaurant(m,p,y){
  const walnut=0x744439,brass=0xc8a263,wine=0x802536;
  for(const edge of [5,6,7]){
    const [x,z]=p[edge],[u,v]=p[edge+1],w=hypot(u-x,v-z)/2;
    m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>{
      const pane=(a,b,h,t,d,c,tex=0)=>m.face([a,y+h,d],[b,y+h,d],[b,y+t,d],[a,y+t,d],c,tex);
      const bar=(x,w,b,t,d,c)=>m.box(x,d,w,.065,y+b,y+t,c);
      const center=edge===6;
      m.box(0,.084,w*2,.18,y-.34,y+3.76,walnut);
      pane(-w,w,.06,.46,.19,stone);
      pane(-w,w,2.74,3.71,.19,center?wine:walnut);
      for(const h of [2.76,3.66])pane(-w,w,h,h+.044,.22,brass);
      for(const s of [-1,1]){
        const left=center?.98:.04,span=w-.12-left;
        const n=center?2:3;
        for(let i=0;i<n;i++){
          const mid=s*(left+(i+.5)*span/n),r=.5*span/n-.031;
          pane(mid-r,mid+r,.52,2.6,.2,0x233b4c);
          pane(mid-r,mid+r,1.19,2.16,.23,0x42647a);
          pane(mid-r,mid+r,.73,1.13,.23,walnut);
          for(const h of [.75,1.08,2.16])pane(mid-r,mid+r,h,h+.046,.25,brass);
          pane(mid-r,mid+r,2.29,2.51,.23,0x9ca9ab);
          pane(mid-r,mid+r,2.44,2.5,.25,white,6);
          bar(mid+s*(r+.028),.062,.47,2.68,.234,pale);
        }
        bar(s*(w-.11),.21,-.15,3.8,.22,brass);
        if(center){
          bar(s*.49,.918,.04,2.55,.2,0x193542);
          bar(s*.49,.81,.23,2.17,.245,0x43596b);
          for(const h of [.19,1.07,2.14])bar(s*.49,.82,h,h+.06,.276,brass);
          bar(s*.12,.063,.79,1.39,.32,brass);
          bar(s*.92,.103,.04,2.62,.28,brass);
        }
      }
      m.box(0,.36,w*2+.06,.76,y+2.61,y+2.73,pale);
      if(!center){
        bar(0,.104,.47,2.68,.24,brass);
        return;
      }
      m.box(0,.29,2.06,.53,y-.067,y+.061,stone);
      // Raised ivory strokes read from the pavement, above the canopy.
      const pen=(x0,...points)=>{
        for(let i=2;i<points.length;i+=2){
          const [a,b,c,d]=points.slice(i-2,i+2);
          const l=hypot(c-a,d-b),tx=(c-a)/l,tz=(d-b)/l;
          const at=(x,h,k,r)=>[x0+.043*(x-9+tx*k-tz*r),y+3.235-.043*(h-9+tz*k+tx*r),.253];
          m.face(at(a,b,-.38,-1),at(c,d,.38,-1),at(c,d,.38,1),at(a,b,-.38,1),white);
        }
      };
      pen(-.65,5.5,1,4.6,5,1,9);pen(-.65,4.6,5,9.6,9);
      pen(-.65,15,1,15,9.6);pen(-.65,3,12,15,12,15,17);
      pen(.65,9,1.9,1.8,1.9,1.8,8.7,9.4,8.7);
      pen(.65,13,1,13,9.6);pen(.65,13,5,17.5,5);
      pen(.65,4,13,6,11.5,12,11.5,14,13,14,15.3,12,17,6,17,4,15.3,4,13);
    });
  }
}

function tower(m,[suffix,x,z,floor,angle,levels,height,outline]){
  const code=parseInt(suffix,10),paired=code<=3,roundWing=code>=12;
  const west=code>=8&&code<=11;
  const top=floor+height;
  const crown=paired?4.64:west?3.3:roundWing?2.13:2.76;
  const t=top-crown,b=floor+(paired?5.98:west?4.47:4.83);
  const rows=levels-1,dy=(t-b)/rows;
  const broad=code===11,small=code===6||code===7;
  m.frame(x,z,angle*DEG,()=>{
    const p=outline;
    m.block(p,t);
    if(m.near&&code===5)restaurant(m,p,floor+.1);
    if(m.near)entrance(m,suffix,p,floor,paired||small);
    if(m.near){
      wall(m,p,floor-2.48,floor+.31,stone);
      wall(m,p,floor+.31,b,0xffffff,4,1,3.02);
      crest(m,p,rim(p,.108),floor+.26,floor+.39,stone);
      edges(p,(a,d,i,j,w)=>{
        if(w<1.37)return;
        const sections=max(1,round(w/3.02));
        for(let i=0;i<sections;i++){
          const x=a[0]+(d[0]-a[0])*i/sections;
          const z=a[1]+(d[1]-a[1])*i/sections;
          m.beam([x,floor+.28,z],[x,b-.22,z],.174,pale);
        }
      });
    }else wall(m,p,floor-2.48,b,steel);
    // The three large wings have recessed blind returns, the western
    // streets alternate open balconies and solid end bays. The square
    // vertical projections on the last row are glazed stairs.
    const side=code===3?-1:1;
    function section(a,d,w){
      const u=abs((a[0]+d[0])/2),v=(a[1]+d[1])/2;
      if(w<1.09)return 0;
      if(paired)return v*side>0&&u>9&&u<18?2:1;
      if(roundWing){
        if(hypot(u,v)>12.57&&w>2.6)return 3;
        return w<1.74?0:1;
      }
      if(small)return abs(v)<3.96||w<2.54?2:1;
      if(broad)return abs(v)<4?3:1;
      if(west)return abs(v)>6.76?u>7.45?2:1:u>11.01?3:2;
      return abs(v)>4.65?1:0;
    }
    const lip=rim(p,paired?.54:west?.448:.416);
    const slab=paired?.73:west?.62:.83;
    const tone=(west&&code!==11)?0xf6f9ff:0xfffdf8;
    edges(p,(a,d,i,j,w)=>{
      const u=(a[0]+d[0])/2,v=(a[1]+d[1])/2;
      const type=section(a,d,w),run=type===1;
      const colour=type?tone:abs(v)>1.92?white:pale;
      const lit=paired&&abs(u)>18.08&&w<4.4;
      const centre=paired&&side*v>0&&abs(u)<8.6;
      windows(m,a,d,b,t,w,rows,type,colour,code*17+i*3,lit?1:centre?2:0);
      if(paired&&abs(u)<17&&side*v>0&&run){
        m.box(a[0],a[1],.62,1.68,b,t+.28,white);
        if(abs(d[0])>8)m.box(d[0],d[1],.62,1.68,b,t+.28,white);
      }
      if(type===3&&w>=2.2){
        m.box(a[0],a[1],.59,.59,b,t+.64,white);
        m.box(d[0],d[1],.59,.59,b,t+.64,white);
      }
      if(!m.near||!run)return;
      for(let level=1;level<rows;level++){
        const h=b+dy*level,below=rows-level;
        let lamp=0;
        if(lit&&below>=3&&below<=9)lamp=[9,7,6,9,7,8,9][below-3];
        else if(lit&&below>10&&below<rows-3&&below%2===0)lamp=6;
        else if(centre&&below>=3&&below<=9)lamp=8;
        const c=level%3===1?white:0xeeeee9;
        const y=h-slab*.56,r=h+slab*.44;
        const strip=(b,t,tex)=>m.face(at(lip[i],b),at(lip[j],b),at(lip[j],t),at(lip[i],t),c,tex);
        if(lamp){
          strip(y,r-.34,0);
          strip(r-.34,r,lamp);
        }else strip(y,r,0);
        m.face(at(a,y),at(d,y),at(lip[j],y),at(lip[i],y),grey);
        m.face(at(lip[i],r),at(lip[j],r),at(d,r),at(a,r),pale);
      }
    });
    roof(m,p,t,0xb9bebc);
    crest(m,p,lip,b-.33,b+.27,pale);
    crest(m,p,lip,t-.41,t+.24,white,paired?6:0);
    if(paired){
      // The two bright drums sit on an inward-folding raised gallery.
      const lid=rim(p,-1.36);
      wall(m,lid,t,t+1.74,grey,3,1,3.64);
      crest(m,lid,rim(lid,.36),t+1.52,t+2.06,white);
      roof(m,lid,t+2.06,0xc6c6bd);
      for(const sign of [-1,1]){
        const cx=sign*23.42,cz=side*7.02,n=m.near?24:12;
        m.disc(cx,cz,6.67,t+1.99,top-1.91,pale,n);
        m.ring(cx,cz,5.64,5.64,top-1.91,5.64,5.64,top-.64,grey,n,null,0,5);
        m.disc(cx,cz,6.48,top-.64,top-.3,white,n);
        m.disc(cx,cz,5.24,top-.3,m.near?top-.18:top,stone,n);
        if(m.near)for(const a of [-1,1]){
          m.disc(cx+a*3.29,cz+.85,1.04,top-.18,top-.08,steel,12);
          m.disc(cx+a*3.29,cz+.85,.87,top-.08,top,pale,12);
        }
      }
    }else if(west){
      for(const cx of broad?[-22.52,0,22.52]:[0]){
        m.box(cx,0,broad?14.74:12.58,10.48,t,top-1.06,pale,2,3.37);
        m.box(cx,0,broad?17.56:14.07,11.83,top-1.06,top-.68,broad?0xc8b79e:white);
        m.box(cx,0,10.82,7.36,top-.68,top-.28,grey);
        m.box(cx,0,11.5,7.96,top-.28,top,white);
        if(broad)for(const dir of [-1,1]){
          const x=cx+dir*7.59;
          m.box(x,0,2.53,14.39,b,t+.74,pale,2,3.11,dy);
          m.box(x+dir*1.43,0,.42,15.33,b,t+1.21,white);
        }
        else for(const sign of [-1,1]){
          m.box(sign*7.5,0,2.4,9.98,t,t+1.1,grey);
          m.box(sign*7.5,0,2.79,10.61,t+1.1,t+1.32,white);
        }
      }
    }else if(roundWing||small){
      if(roundWing){
        m.disc(0,0,8.52,t,top-.62,stone,m.near?20:10);
        m.disc(0,0,8.88,top-.62,top-.28,white,m.near?20:10);
        m.disc(0,0,6.31,top-.28,top,pale,m.near?20:10);
      }else{
        m.box(0,0,16.6,9.96,t,top-.47,pale,2,3.45);
        m.box(0,0,17.34,10.5,top-.47,top,white);
      }
    }else{
      for(const cx of [-16.98,16.98]){
        m.disc(cx,0,4.15,b,top-.36,white,m.near?20:10);
        m.disc(cx,0,4.32,top-.36,top,white,m.near?20:10);
      }
      m.box(0,0,22.12,9.47,t,top-.52,grey);
      m.box(0,0,23.13,10.61,top-.52,top,white);
    }
  });
}
function district(m){
  for(const block of blocks[m.site.key])tower(m,block);
}
export {district as changjonArc,district as changjonWest,district as changjonRound};
