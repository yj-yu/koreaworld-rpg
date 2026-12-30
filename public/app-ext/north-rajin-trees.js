// The low trees in the photograph are pollarded above a thin, pale
// trunk. The hanging sprays have a separate leafless cut.
import {plume} from './north-rajin-paint.js';
import {rod} from './north-moorings.js';
const {PI,sin,cos}=Math,bark=0x584539,tips=0x6a5937;
const line=[-21.6,-17.15,-10.49,-.666,7.996,15.72,23.416,27.96];

export function* branches(k,block){
  const fans=[];
  for(const [j,x]of line.entries()){
    const z=8.104,h=2.483+.19*sin(1+j*4.617);
    k.box(x,.139,z,1.196,.086,1.112,0x796652);
    for(const d of [-1,1]){
      k.box(x,.197,z+d*.581,1.363,.146,.127,0xbbb7ac);
      k.box(x+d*.62,.197,z,.126,.146,1.05,0xc6bfae);
    }
    block(x,z,.232,.232,h);
    k.barrel(x,z,[[.152,.106,0xccbfa5],[.83,.074,bark],
      [h-.44,.069,bark],[h-.274,.084,bark],[h,.066]],7);
    for(let i=0;i<6;i++){
      const a=i*PI/3+j*1.843,b=a+.32*sin(3*j+i);
      const u=x+.39*cos(b),v=z+.39*sin(b),y=h+.19*cos(3.822*i+j*6.712);
      rod(k,[x,h-.309,z],[u,y,v],.043,bark);
      const d=.761+.135*sin(a*7.21);
      const tx=x+d*cos(a),tz=z+d*sin(a);
      rod(k,[u,y,v],[tx,y-.151,tz],.022,tips);
      rod(k,[tx,y-.151,tz],[tx+.136*cos(a),y-.544,tz+.133*sin(a)],.011,tips);
      fans.push([u,y,v,tx,tz,a]);
    }
    yield;
  }
  return fans;
}

export function* leaves(k,fans){
  for(const [i,[x,y,z,u,v,a]]of fans.entries()){
    const col=[0x577f39,0x5d8733,0x728f39,0x637d35,0x80973b][i%5];
    const tip=[x-.174*cos(a),y+.259+.086*sin(i*7.34),z-.124*sin(a)];
    const base=[x-.06*cos(a),y-.284,z-.06*sin(a)];
    const p=j=>[x+.501*cos(a+j*PI/3),y+.067*sin(i+j),z+.471*sin(a+j*PI/3)];
    for(let j=0;j<6;j++){
      k.face(p(j+1),p(j),tip,null,col,null,.67);
      k.face(base,p(j),p(j+1),null,0x506626,null,.58);
    }
    for(let j=-1;j<=1;j++){
      const b=a+j*.489,q=i*5.632+j*5.229;
      const ca=cos(b),sa=sin(b),w=.31+.096*sin(q);
      const x1=x+.276*ca,z1=z+.276*sa;
      const x2=x1+(.189+.087*sin(q))*ca,z2=z1+(.216+.071*cos(q))*sa;
      const top=y+.018+.083*sin(q),low=y-.625-.213*cos(q);
      const r=[x1+sa*w,top,z1-ca*w],l=[x1-sa*w,top,z1+ca*w];
      const c=[x2+sa*w,low,z2-ca*w],d=[x2-sa*w,low-.117*sin(q),z2+ca*w];
      k.face([x1,y-.119,z1],r,[x,y+.154,z],l,col,null,.57);
      k.face(c,d,l,r,j?col:0x76973b,plume,.641);
      if(j===0){
        const p=[u+.113*ca,low-.058,v+.113*sa];
        k.face([u-.087,low+.366,v],[u+.068,low+.416,v+.028],
          [u+.122,y-.056,v-.027],null,0x50632d);
        k.face(p,[x-.079,low+.226,z+.044],[x,top,z],[u,top-.042,v],col,plume,.47);
      }
    }
    if(i%6===0)yield;
  }
}
