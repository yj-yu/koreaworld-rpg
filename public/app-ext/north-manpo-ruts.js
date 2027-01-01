import {lathe,front,rear,radius,track,tyre,band,bark,green,deep,glint,iron,ink,rust,sides} from './north-manpo-parts.js';
import {rod} from './north-moorings.js';

// A diagonal bar just proud of the crown. Mirror its lead at the
// centre groove and keep the tread blocks below the nominal radius.
function tread(k,x,z){
  for(let i=0;i<24;i++){
    function point(t,d){
      const a=(i+t)*Math.PI/12;
      return [x+radius*Math.sin(a),radius*(1+Math.cos(a)),z+d];
    }
    for(const s of sides){
      const a=point(-.46,.103*s),b=point(-.13,.103*s);
      const c=point(.22,.006*s),d=point(-.109,.006*s);
      k.face(a,b,c,d,band,null,.79);
      k.face(a,d,[d[0],radius+(d[1]-radius)*.969,d[2]],
        [a[0],radius+(a[1]-radius)*.969,a[2]],tyre);
    }
  }
}

function wheel(k,x,z,s,outer){
  const profile=[
    [-.121,0,ink],[-.121,.281,tyre],[-.148,.355,bark],
    [-.138,.438,tyre],[-.101,.496,bark],[.096,.496,tyre],
    [.137,.451,band],[.143,.434,bark],[.151,.375,tyre],
    [.144,.314,band],[.134,.295,tyre],[.139,.27,iron]
  ];
  if(outer){
    profile.push([.157,.263,glint],[.16,.249,green],[.121,.217,deep],
      [.101,.177,green],[.139,.149,green],[.156,.104,iron],
      [.203,.09,bark],[.21,.074,deep],[.21,0]);
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4,y=radius+.128*Math.cos(a),u=x+.128*Math.sin(a);
      k.box(u,y,z+.158*s,.024,.024,.039,j===3?rust:glint);
      k.box(x+.192*Math.sin(a),radius+.192*Math.cos(a),z+.115*s,.043,.038,.018,ink);
    }
  }else profile.push([.139,0]);
  lathe(k,x,radius,z,profile.map(([d,r,c])=>[d*s,r,c]),24);
  tread(k,x,z);
}

export function* runningGear(k){
  for(const x of [front,rear]){
    lathe(k,x,radius,0,[[-.941,.065,bark],[-.25,.065,iron],[-.139,.182,ink],
      [.139,.182,iron],[.25,.065,bark],[.941,.065]],10);
    for(const s of sides){
      const z=.582*s;
      for(let j=0;j<3;j++){
        const end=.714-j*.147;
        for(const i of sides)rod(k,[x,.568-j*.026,z],
          [x+end*i,.66-j*.061,z],.024,j===1?rust:ink);
      }
      if(x===front)wheel(k,x,s*track,s,true);
      else{
        wheel(k,x,s*(track-.156),s,false);
        yield;
        wheel(k,x,s*(track+.156),s,true);
      }
      yield;
    }
  }
}
