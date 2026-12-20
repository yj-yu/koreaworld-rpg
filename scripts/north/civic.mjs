// Western court buildings and the two low galleries by the river.
// The fronts are based on the 2014 to 2019 views. Signs are fixed features of
// those particular buildings. Fittings, heights without tags and colours are estimates.
import { PI, sin, cos, TEX, tint } from './model-kit.mjs';

import { gallery } from './river-galleries.mjs';

const trim=0xebe7d9, limestone=0xd6cbb6, granite=0x9b9281, bronze=0x636157;
const sides=[-1,1], blue=0x233969, red=0xbd2937, gold=0xe7bb56, light=0xf9f6eb;

function disk(m,x,y,z,r,color,n=28,star=false) {
  const p=i=>{
    const a=i*2*PI/n, d=star && i%2 ? r*.382 : r;
    return [x+sin(a)*d,y+cos(a)*d,z];
  };
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i+1),p(i),color);
}

function crest(m,x,y,z,r) {
  // A metal relief in three planes. The tapered brush sits in front of the tools.
  const beam=(x1,y1,x2,y2,t,c=gold,d=0)=>{
    m.beam([x+r*x1,y+r*y1,z+d],[x+r*x2,y+r*y2,z+d],t*r,c);
  };
  beam(-.73,-.78,.7,.58,.105);
  beam(.73,-.78,-.65,.55,.105);
  beam(-.91,.29,-.48,.79,.23);
  for(let i=0;i<12;i++){
    const a=i*.21,b=a+.225;
    beam(.42+sin(a)*.44,.42+cos(a)*.43,.42+sin(b)*.44,.42+cos(b)*.43,.048+i*.009);
  }
  beam(.7,.07,.89,.39,.1);
  beam(0,-1,0,.61,.14,0xf4d67c,.14);
  m.tri([x-.14*r,y+.56*r,z+.24],[x+.14*r,y+.56*r,z+.24],[x,y+r*1.12,z+.24],gold);
}
// The gallery sign has a pale, faceted star, smaller white studs and
// two crossed sprays of leaves. The central disc is not cut to a star.
function medallion(m,x,y,z,r) {
  const point=(u,v,t)=>[x+u*r,y+v*r,z+t];
  const tip=i=>{
    const a=i*PI/5,k=i%2?.393:1;
    return point(sin(a)*k,cos(a)*k,.094);
  };
  const pearl=0xf2e4c9, pale=0xd9ccb2, bronze=0xbc8d62;
  for(let i=0;i<10;i++){
    const p=tip(i),q=tip((i+1)%10);
    m.tri(point(0,0,.194),q,p,i%2===0?pearl:pale);
    if(m.near)m.beam(p,q,.019*r,bronze);
  }
  disk(m,x,y,z+.22,r*.375,bronze);
  disk(m,x,y,z+.243,r*.351,light);
  disk(m,x,y,z+.273,r*.346,red,10,true);
  disk(m,x,y,z+.293,r*.101,light,14);
  for(let i=0;i<5;i++){
    const a=(2*i+1)*PI/5;
    disk(m,x+r*.675*sin(a),y+r*.675*cos(a),z+.076,r*.077,light,12);
  }
  for(const s of sides){
    // Leaves turn progressively more upright toward the tips.
    const stem=t=>[s*(-.157+1.08*sin(t*1.446)),.408-1.609*cos(t*1.52)];
    const n=m.near?24:11;
    for(let i=0;i<n;i++){
      const t=i/n, [a,b]=stem(t),[u,v]=stem(t+1/n);
      m.beam(point(a,b,.065),point(u,v,.065),.035*r,0x415968,4);
      if(i<2)continue;
      for(const k of sides){
        const wave=(k>0?1:-1)*.024;
        const px=a+s*(.117*cos(t*1.54)+k*.105*sin(t*1.52));
        const py=b+.123*sin(t*1.54)-k*.123*cos(t*1.52);
        const tone=k===1?0xa3bac9:0xced8d9;
        const z0=.117+i*.012;
        const p=point(a,b,z0),q=point(px,py,z0+.029),v1=(a+px)*.5,v2=(b+py)*.5;
        const l=point(v1-s*(py-b)*.165,v2+s*(px-a)*.165+wave,z0+.056);
        const h=point(v1+s*(py-b)*.167,v2-s*(px-a)*.167+wave,z0+.045);
        m.tri(p,l,q,tone);
        m.tri(p,q,h,tint(tone,.81));
      }
    }
  }
}
// Painted metal boards on steel triangles, with the fixed wave of the top
// and bottom edges visible in profile. No wind motion on these roof signs.
function standard(m,type,y,w,h) {
  const state=type===0, x0=-w/2;
  const wave=t=>sin(2*PI*t+(state?.1:3.2))*.08;
  const p=(t,a)=>type===2
    ?[w*(t-.5)-.198*h*a,y+h*((1-a)*.044+a*(.975-.348*t+.045*sin(2*PI*t))),.25]
    :[w*(t-.5)+(state?-.22:.09)*h*a,
    y+h*((1-a)*.11+a*.91+wave(t)*(.56+.44*a)),.25];
  const rows=state ? [[0,.164,blue],[.164,.194,light],[.194,.806,red],[.806,.836,light],[.836,1,blue]] : [[0,1,0xa42534]];
  for(let i=0;i<18;i++){
    const a=i/18,b=(i+1)/18;
    for(const [v,q,c] of rows)m.face(p(a,v),p(b,v),p(b,q),p(a,q),tint(c,1-.09*sin(5*a)));
    if(m.near)m.beam(p(a,1),p(b,1),.12,0xc5945c);
  }
  const pole=type===1?1:0, foot=p(pole,0),head=p(pole,1);
  m.beam([foot[0],y,0],[head[0],head[1]+.4,0],.24,bronze);
  m.disc(head[0],0,.21,head[1]+.4,head[1]+.88,gold,8);
  for(let i=1;i<6;i++){
    const x=x0+i*w/6,top=type===2?p(i/6,.91)[1]:y+h*.77;
    m.beam([x,y,0],[x,top,0],.21,bronze);
    if(m.near)m.beam([x,y,-5.8],[x,top,0],.18,bronze);
  }
  if(state){
    disk(m,-w*.224,y+h*.56,.33,h*.215,light);
    disk(m,-w*.224,y+h*.56,.38,h*.204,red,10,true);
  } else if(type===1)crest(m,w*.04,y+h*.53,.72,h*.341);
  else medallion(m,-w*.224,y+h*.508,.58,h*.259);
}
function lettering(m,x,y,z,w,h,row) {
  // Reuse the unoccupied part of the capital's luminous texture. The
  // corresponding text rows occupy the first six 36-pixel strips.
  const a=x-w*.5,b=x+w*.5,v=1-row*36/256,u=v-36/256;
  m.box(x,z-.17,w,.27,y,y+h,0xb9b8b0);
  m.face([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],0xffffff,TEX.billboard,
    [[0,u],[1,u],[1,v],[0,v]]);
  if(m.near)for(const q of [a+.36,x,b-.36])m.beam([q,y-.45,z-1.26],[q,y+h,z-.35],.11,bronze);
}
function border(m,w,y) {
  m.box(0,0,w+1.3,3.8,y-1.37,y-.95,granite);
  m.box(0,.2,w+1.8,4.4,y-.95,y-.33,trim);
  m.box(0,.36,w+2.25,4.65,y-.33,y,bronze);
  if(m.near) {
    const n=Math.round(w/1.65);
    for(let i=0;i<n;i++) {
      const x=-w*.5+w*(i+.5)/n;
      m.box(x,1.62,.44,.75,y,y+.55,bronze);
      m.box(x,2,.38,.06,y+.13,y+.48,0xfff8db,TEX.flame);
    }
  }
}

// A recessed arched opening in a light stone surround. The same geometry
// appears above the narrow windows of the upper floor and over the entry.
function arch(m,x,z,y,r,color) {
  const n=m.near?10:6;
  const a=(i,t)=>[x+cos(i*PI/n)*t,y+sin(i*PI/n)*t,z];
  for(let i=0;i<n;i++){
    m.tri([x,y,z],a(i,r),a(i+1,r),color);
    m.face(a(i,r),a(i,r+.22),a(i+1,r+.22),a(i+1,r),i%2?limestone:trim);
  }
}
function pane(m,x,z,y,w,h,color) {
  const a=x-w*.5,b=x+w*.5,t=y+h;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],color);
}
function arcade(m,width,h,n,projecting,flags) {
  const pitch=(width-2)/n, top=h-3.7;
  const base=projecting?3.7:1.5;
  m.box(0,.03,width+.22,.62,-2,base,granite,TEX.stone,3.5,1.3);
  m.box(0,.06,width+.67,.74,base-.26,base+.14,trim);
  m.box(0,.16,width,.82,top+.98,h-1.18,limestone);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*pitch, middle=Math.abs(i-(n-1)/2);
    const door=middle<=1, sides=flags && middle===Math.floor(n/2)-3;
    const w=pitch*.44, floors=4, floor=(top-base)/floors;
    if(sides) {
      m.box(x,.18,pitch*1.13,.51,base+.1,top+1.21,0xad2337);
      if(x<0) {
        for(const [a,w,c] of [[0,1,blue],[.128,.744,light],[.166,.668,red]])
          pane(m,x,.48+a,base+.24,pitch*w,top+.85-base,c);
        disk(m,x,top-3.4,.68,1.08,light);
        disk(m,x,top-3.4,.74,1.01,red,10,true);
      } else crest(m,x,top-5,.78,1.28);
      continue;
    }
    if(door && projecting) {
      m.box(x,.31,2.9,.62,-.12,2.8,0x593a31);
      arch(m,x,.66,2.73,1.42,0x433b36);
      m.box(x,.67,.085,.06,0,2.76,granite);
    } else if(m.near && projecting) {
      pane(m,x,.39,1.17,1.64,.93,0x373a39);
      arch(m,x,.39,2.1,.82,0x4c4b47);
    }
    for(let j=0;j<floors;j++) {
      const y=base+j*floor+1,t=base+(j+1)*floor;
      const glass=door && !projecting && j===0?0x503e31:[0x43454a,0x424b50,0x626668][(i+2*j)%3];
      pane(m,x,.09,y-.14,w+.23,t-y+.19,trim);
      pane(m,x,.14,y,w,t-y,glass);
      if(m.near){
        pane(m,x,.18,y,.079,t-y,0xada695);
        pane(m,x,.18,t-.71,w,.096,0xb6af9d);
        m.box(x,.24,w+.55,.25,y-.21,y-.07,limestone);
      }
      if(j===floors-1)arch(m,x,.16,t,w*.5,glass);
    }
  }
  for(let i=0;i<=n;i++) {
    const x=(i-n/2)*pitch;
    if(!projecting && Math.abs(x)<width*.249) {
      m.disc(x,1.46,.93,-1,top+.34,0xb8a991,m.near?12:6);
      m.disc(x,1.46,1.13,-1,.94,granite,8);
      m.rect(x,1.46,1.86,1.86,top+.34);
      if(m.near)m.box(x,1.46,2.37,2.38,top,top+.6,limestone);
    } else {
      const w=projecting?.82:1.14;
      m.box(x,.01,w,.94,base,top+.48,0xd9ccba);
      if(m.near) {
        m.box(x,.52,w*.71,.19,base,top+.34,0xb8ae99);
        m.box(x,.39,w+.36,.81,top+.22,top+.71,trim);
      }
    }
  }
}
function office(m,x,z,w,d,h,south) {
  m.frame(x,z,south?PI:0,()=>{
    const shell=(x,z,w,d,c=0xe0dace,facade=TEX.office)=>{
      m.box(x,z,w,d,-8,h-1.6,c,facade,4.15,4.7);
      m.box(x,z,w+.77,d+.74,h-1.68,h-.63,limestone);
      m.box(x,z,w+.95,d+.81,h-.63,h,0x8c9287,0,1,1,0x779087);
      m.rect(x,z,w,d,h);
    };
    const f=south?20.8:18.2, b=south?13.4:15.6, wing=south?18.9:17.4;
    shell(0,-f*.5,w,f,south?0xf0eee4:0xd2c0a2,0);
    for(const s of sides)shell(s*(w-wing)*.5,-(f+d-b)/2,wing,d-f-b);
    shell(0,-d+b/2,w,b);
    if(south) {
      shell(24,-82,14,51);
      shell(1,-83,16,21);
      shell(13,-64,9,18);
    }
    for(const s of sides)m.frame(w*.5*s,-f*.5,-s*PI/2,()=>{
      m.wall([-f/2,-1,.04],[f/2,-1,.04],[-f/2,h-2,.04],[f/2,h-2,.04],trim,TEX.office,5,5);
    });
    m.wall([w/2,-1,-f-.07],[-w/2,-1,-f-.07],[w/2,h-2,-f-.07],[-w/2,h-2,-f-.07],trim,TEX.office,w/4,5);
    border(m,w,h);
    arcade(m,w,h,south?23:17,south,south);
    standard(m,south?1:0,h,south?22:19,south?12.4:10.7);
    for(const s of sides) {
      const a=south?(s<0?17:24):(s<0?19:21);
      lettering(m,s*((south?11:10)+1.75+a/2),h+.32,1.35,a,3.14,(south?2:0)+(s>0));
    }
    if(m.near && south) {
      for(let i=-11;i<=11;i++)disk(m,i*4.34,h-1.67,.64,.39,trim,10);
      for(let i=0;i<6;i++){
        m.box(0,1+i*.53,15+i*.48,1.6,-1,.78-i*.15,0xb5ae9d);
        m.tread(0,1+i*.53,15+i*.48,1.6,.78-i*.15);
      }
    }
  });
}

// Four mapped 2 m sloping structures. Keep the entry gaps open and
// collidable steps at walking height, including at the central aisles.
function stands(m,x,z,width,angle) {
  m.frame(x,z,angle,()=>{
    for(let j=0;j<11;j++){
      const h=2-j*.18, d=-2.35+j*.47;
      m.box(0,d,width,.48,-1,h,j%2?0xc1bfb6:0xbab8af);
      m.tread(0,d,width,.47,h);
    }
    if(!m.near)return;
    for(const s of sides){
      const end=s*(width*.5-.08);
      m.beam([end,2.88,-2.36],[end,1.13,2.34],.08,bronze);
      for(let j=0;j<3;j++)m.box(end,2.34*(j-1),.093,.093,1.99-j*.88,2.88-j*.87,bronze);
    }
    m.box(0,-2.38,width,.088,2.84,2.92,bronze);
    for(let j=0;j<=12;j++)m.box((j/12-.5)*(width-.16),-2.38,.088,.088,1.99,2.88,bronze);
  });
}
export function perimeter(m) {
  stands(m,-81.25,-77.26,34.7,-.012);
  stands(m,-36.2,-77.86,34.6,-.022);
  stands(m,-36.2,118.2,44.2,PI-.012);
  stands(m,-94.5,118.75,45.5,PI-.007);
  office(m,-57.5,-86.2,68.4,82.4,25,false);
  office(m,-66.7,124.5,101.3,123.1,28.6,true);
  for(const art of [false,true])gallery(m,art,lettering,standard);
}
