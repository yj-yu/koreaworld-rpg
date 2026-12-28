// Shared joints for the street cook and the two seated players.
// Each figure faces local +X and has its own frame in a single skeleton.
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {features,heels,reach} from './north-pedestrian.js';

export const skin=0xd59069,palm=0xc67e5a,hair=0x242126;
const brow=0x352f30,white=0xf9f7eb;
const sides=[-1,1];

export function playerFrame(T,kit,groups,name,offset,yaw=0){
  const base=new T.Object3D();
  const joint=(key,x,y,z)=>groups.push([name+key,[x,y,z],kit.count,base]);
  return {joint,start(joints){
    base.position.fromArray(offset);
    base.rotation.y=yaw;
    return key=>joints[name+key];
  }};
}

export function face(kit,style){
  const grey=style===2,ink=grey?0x484344:hair;
  features(kit,.034,ink,skin,palm,.117);
  // Follow the curve of the forehead. The sides sit just above the
  // ears, then dip behind them to meet the nape.
  let last;
  for(let j=0;j<5;j++){
    const row=[];
    for(let i=0;i<20;i++){
      const angle=-Math.PI*i/10,c=Math.cos(angle),s=Math.sin(angle);
      const front=Math.max(0,c),back=Math.max(0,-c);
      const temple=style===1?.019*front*(1-Math.cos(4*angle))+.006*front:0;
      const border=1.51+.081*front**.54-.056*back-.013*s+temple+
        .008*Math.cos(6*angle+.7*style)*front;
      const y=[border,border+(1.631-border)*.48,1.631,style===1?1.656:1.67,style===1?1.669:1.687][j];
      const t=[.024,.013,.005,.009,.015][j];
      const p=[.109,.117,.109,.078,.037][j],r=[.088,.097,.092,.063,.029][j];
      row.push([t+p*c-.014*back,y,r*s]);
    }
    for(let i=0;i<20;i++){
      const k=(i+1)%20;
      if(last){
        const shade=grey?(i+j)%4===1?0x625957:ink:i%7===3?brow:ink;
        kit.face(last[i],last[k],row[k],null,shade);
        kit.face(last[i],row[k],row[i],null,shade);
      }else{
        kit.face([.019,1.552,0],row[k],row[i],null,ink);
      }
      if(j===4)kit.face([.017,style===1?1.674:1.693,0],row[i],row[k],null,ink);
    }
    last=row;
  }
  for(const s of sides){
    kit.face([.069,1.558,.087*s],[.044,1.494,.084*s],
      [.012,1.555,.091*s],null,ink);
    if(grey){
      // A wire frame. Stop just before the ears.
      const p=(u,v)=>[.142-.012*u,1.511+v*.021,(.036+.032*u)*s];
      for(const t of sides){
        rod(kit,p(-1,t),p(1,t),.0026,brow);
        rod(kit,p(t,-1),p(t,1),.0026,brow);
      }
      rod(kit,p(1,.361),[.019,1.508,.088*s],.0029,brow);
    }
  }
  if(grey){
    kit.box(.153,1.524,0,.006,.005,.025,brow);
    rings(kit,[[.01,1.555,0,.122,.107],[.014,1.584,0,.124,.109,0x38393d],
      [.008,1.63,0,.111,.099,0x55545a],[.006,1.679,0,.083,.078,0x555358],
      [.012,1.704,0,.031,.032,0x47464a]],13);
    // The bill is cupped over the glasses and curves around the crown.
    const bill=(i,v,h)=>{
      const t=(i-5)*.2,q=1-t*t;
      return [.066+.057*q+v*(.016+.064*q),1.559+.021*q-.007*v+.008*h,t*(.09+.003*v)];
    };
    const edge=0x2a2b31;
    for(let i=0;i<10;i++){
      const a=bill(i,0,1),b=bill(i+1,0,1),c=bill(i+1,1,1),d=bill(i,1,1);
      const e=bill(i,0,0),f=bill(i+1,0,0),g=bill(i+1,1,0),h=bill(i,1,0);
      kit.face(a,b,c,null,0x48464d);
      kit.face(a,c,d,null,0x48464d);
      kit.face(e,h,g,null,edge);
      kit.face(e,g,f,null,edge);
      kit.face(d,c,g,h,0x31313b);
      if(!i)kit.face(e,a,d,h,edge);
      if(i===9)kit.face(b,f,g,c,edge);
    }
    kit.barrel(.012,0,[[1.703,.012,edge],[1.709,.009,0x61616b]],7);
  }else if(!style){
    rings(kit,[[-.082,1.393,0,.032,.038],[-.112,1.439,0,.051,.059,hair],
      [-.105,1.508,0,.058,.069,brow],[-.09,1.538,0,.032,.051,hair]],10);
    for(const d of sides){
      rod(kit,[-.127,1.476,.031*d],[-.093,1.466,.077*d],.008,0x8c4444);
    }
  }
}

export function shoes(kit){
  for(const s of sides){
    const z=.102*s,x=.044*s;
    heels(kit,[x,0,z]);
    rings(kit,[[x,.112,z,.037,.026],[x,.193,z,.049,.038,0x514f55],
      [x,.38,z,.06,.055,0x423e43],[x*.5,.741,z,.079,.076,0x39373c]]);
  }
}

// Arms bind vertically. Both hands have independent targets. Keep the
// fingertips on the tool or playing piece as the elbows change direction.
export function limbs(T,kit,body,y,shirt,short=false){
  const solve=reach(T),active=[];
  for(const d of sides){
    const x=.067,z=.187*d,l=.282,r=.281;
    const s=d<0?'Left':'Right';
    body.joint(s,x,y,z);
    rings(kit,[[x,y-l-.019,z,.039,.039],[x,y-.19,z,.052,.054,short?skin:shirt],
      [x,y-.187,z,.072,.067,short?white:shirt],[x,y-.136,z,.072,.073,shirt],
      [x,y-.009,z,.074,.072,shirt],[x,y+.036,z,.052,.055,shirt],
      [x,y+.051,z,.035,.031,shirt]]);
    body.joint(s+'Elbow',x,y-l,z);
    rings(kit,[[x,y-l-r-.011,z,.029,.029],[x,y-l-r+.046,z,.032,.032,skin],
      [x,y-l-r+.058,z,.039,.037,short?skin:white],
      [x,y-l-.095,z,.051,.047,short?skin:shirt],
      [x,y-l+.023,z,.04,.041,short?skin:shirt]]);
    // Four small shell buttons along the outside of the jacket sleeve.
    if(!short){
      const start=y-l-r+.07;
      const colour=(shirt>>16)<184?0xdfcbaa:0x7c6856;
      const radius=t=>.039+.012*(t+.012)/(r-.153);
      for(let j=0;j<4;j++){
        const t=j*.018,h=start+t,v=z+d*radius(t);
        const p=i=>[x+.0068*Math.cos(i),h+.0068*Math.sin(i),v+d*(.003+.00063*Math.sin(i))];
        const middle=[x,h,v+d*.0033];
        for(let k=0;k<7;k++){
          const a=d*k*Math.PI*2/7,b=d*(k+1)*Math.PI*2/7;
          const q=p(a),u=p(b);
          kit.face(middle,q,u,null,colour);
          kit.face(q,[q[0],q[1],q[2]-.006*d],[u[0],u[1],u[2]-.006*d],u,0x735641);
        }
      }
    }
    body.joint(s+'Hand',x,y-l-r,z);
    // A rolled wrist, then fingers curled onto the object.
    rings(kit,[[x+.027,y-l-r-.038,z,.022,.028],
      [x+.021,y-l-r-.013,z,.048,.039,palm],
      [x+.018,y-l-r+.014,z,.049,.041,skin],
      [x+.009,y-l-r+.028,z,.034,.029,skin]],8);
    for(let j=0;j<4;j++){
      const f=z+(j-1.5)*.017,h=y-l-r;
      const u=x+.049-.004*Math.abs(1-j);
      rod(kit,[u-.021,h-.008,f],[u+.012,h-.013,f],.0092,skin);
      rod(kit,[u+.012,h-.013,f],[u,h-.049,f],.0088,palm);
      rod(kit,[u,h-.049,f],[u-.013,h-.053,f],.0079,skin);
    }
    rod(kit,[x+.003,y-l-r+.011,z-.031*d],[x+.041,y-l-r-.023,z-.041*d],.012,skin);
    rod(kit,[x+.041,y-l-r-.023,z-.041*d],[x+.051,y-l-r-.042,z-.027*d],.011,skin);
    active.push((get,u,v,w,roll=0)=>{
      const hand=get(s+'Hand');
      hand.position.set(u,v,w);
      hand.rotation.z=roll;
      // At the table the elbow has to clear the edge before the cuff
      // can move along the file. A standing cook keeps the elbow down.
      const over=short||d<0?0:Math.max(0,Math.min(1,(u-.154)*5));
      const elbow=get(s+'Elbow');
      solve(get(s),elbow,hand.position,l,r,-.526,-.773+.734*over,(.702+.435*over)*d);
      // Turn the cuff out as the player reaches across the board.
      if(!short)elbow.rotateY(d*(.44+.722*over));
    });
  }
  return active;
}
