import {workshop,plotHeight,footprint} from './north-display-kit.js';

function leaves(T,random){
  const c=document.createElement('canvas');
  c.width=256;c.height=128;
  const g=c.getContext('2d');
  const shade=['#52603d','#485934','#6f803b','#6b833f','#899946','#acb255'];
  g.fillStyle='#384727';g.fillRect(0,0,256,87);
  function leaf(x,y,r,angle,light=0){
    g.fillStyle=shade[Math.floor(random()*4)+light];
    g.beginPath();g.ellipse(x,y,r,r*.44,angle,0,Math.PI*2);g.fill();
  }
  for(let i=0;i<4200;i++){
    const x=random()*256,y=random()*83,angle=(random()-.5)*2.7;
    leaf(x,y,1.3+random()*3.1,angle,i>2800?1:0);
  }
  // Sparse pairs stand proud of the cut surface at the edge.
  for(let j=0;j<64;j++){
    const x=2+j*3.62,y=94+random()*25;
    g.fillStyle='#63733b';g.fillRect(x,y,1,126-y);
    leaf(x+1.7,y,2.8,-.74,2);
    leaf(x-1.9,y+3,3.3,.51,1);
    leaf(x+2,y+7,3.4,-.36,1);
  }
  g.fillStyle='#fff';g.fillRect(240,100,16,22);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// Trim the two rows back at the concrete foot and break the line at the ends.
// All of this strip lies on one relief tile, including the outside leaves.
export function median(T,site,tile){
  const g=workshop(T,128,[496,111,0,0]),a=site.angle*Math.PI/180;
  const {cos,sin}=Math,c=cos(a),s=sin(a),ground=plotHeight(-39,-45,tile);
  let seed=31272733;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const level=(u,v)=>ground(site.x+c*u-s*v,site.z+s*u+c*v)-site.y;
  const rind=[0xb6ac88,0xd8ce9f,0xebe3b3,0xfdf7d9,0xf8f3c9,0xe4dba8,0xcfc599,0xaba380];
  const sprig=[4,91,454,34];
  const hits=[];
  function row(start,count){
    // Short sections follow the camber. Leave a gap to inspect each mast.
    for(let j=0;j<count;j+=6){
      const u=-5.87,v=start+(j+3)*1.125,y=site.y+level(u,v);
      hits.push(footprint({x:site.x+c*u-s*v,y,z:site.z+s*u+c*v,angle:site.angle},
        .52,-3.375,3.375,1.53));
    }
    let prev;
    for(let i=0;i<=count;i++){
      const v=start+i*1.125,u=-5.87+.052*sin(i*.47),y=level(u,v);
      const end=i===0||i===count,drop=end ? .25 : 0;
      const h=y+1.49+.063*cos(i*.314)+.069*random()-drop,w=.537+.042*random()-drop*.13;
      const p=[
        [u-.22,y+.134,v],[u-w*.94,y+.321,v],[u-w,h-.33,v],
        [u-w*.88,h-.072,v],[u,h,v],[u+w*.845,h-.056,v],
        [u+w,h-.27,v],[u+w*.97,y+.312,v],[u+.23,y+.121,v]
      ];
      if(!end&&i%2)g.box(u,y+.061,v,.103,.466,.107,0x625343);
      if(end){
        const mid=[u,h-.5,v];
        for(let j=0;j<8;j++){
          const k=i?7-j:j;
          g.face(mid,p[k+(i?1:0)],p[k+(i?0:1)],null,0xb2ad88,[42,9,142,62]);
        }
      }
      if(prev){
        const dark=i%7===1 ? .92 : 1;
        for(let j=0;j<8;j++){
          const uv=[(i%2)*242+8,4+5*(j%4),240,60];
          g.face(prev[j],p[j],p[j+1],prev[j+1],rind[j],uv,dark);
        }
        for(const j of [3,5]){
          const e=prev[j],f=p[j],tip=q=>[q[0]+(j===3?-.046:.046),q[1]+.183,q[2]];
          g.face(e,f,tip(f),tip(e),0xefeec7,sprig);
        }
      }
      prev=p;
    }
  }
  row(-68.75,60);
  row(1.25,66);
  const map=leaves(T,random);
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.41,side:T.DoubleSide});
  const shrubs=new T.Mesh(g.finish(),mat);
  shrubs.name='KP Kaesong median';
  shrubs.position.set(site.x,site.y,site.z);
  shrubs.rotation.y=-a;shrubs.receiveShadow=true;
  return {shrubs,hits};
}
