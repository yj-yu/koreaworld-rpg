// Entrance from data/parking-entrances.json (-8181,9794), aligned with the
// last driveway in c_-17_19. The ramp, beams and basement layout are estimates.
const X=-8175.02, Z=9792.98, Y=13.3, U= .94896354, V=-.31538579;
const HALF=3.8, HALL=12.8, END=62, RUN=32, CLEAR=3.55;
const along=(x,z)=>(x-X)*U+(z-Z)*V;
const cross=(x,z)=>(z-Z)*U-(x-X)*V;
const point=(s,r)=>[X+s*U-r*V,Z+s*V+r*U];
// The baked kerb spaces continue across the last 18 m of this driveway.
export function blocksGasanEntry(x,z){
  if(Math.abs(x-X)>21||Math.abs(z-Z)>11)return false;
  const s=along(x,z);
  return s>=-18&&s<=2&&Math.abs(cross(x,z))<HALF;
}
// Ease the change of grade at both ends. Keep the full wheelbase supported.
export function grade(s){
  if(s<=0)return 0;
  if(s<3)return -.15*s*s/6;
  if(s<29)return -.15*(s-1.5);
  return -4.35+.025*Math.max(0,32-s)**2;
}
const columns=[33,41.34,49.68,58.02];
const width=s=>s>RUN?HALL:HALF;

export function parkingB1({THREE,scene,streamer,st},pieces){
  let mesh=null,active=false;
  const portal=point(16,0);
  const opening={x:portal[0],z:portal[1],ux:U,uz:V,hl:16.08,hw:HALF+.08};
  function inside(x,y,z){
    if(!active)return false;
    const s=along(x,z);
    return s>=.2&&s<END&&Math.abs(cross(x,z))<width(s)&&Math.abs(Y+grade(s)-y)<1.5;
  }
  function constrain(p,s,r,room){
    // The two short end walls at the bottom of the ramp are solid too.
    if(s>RUN && s<RUN+room && Math.abs(r)>HALF-room)s=RUN+room;
    // Keep the player and chase camera on the aisle side of the wheel
    // stops. Pillars stand on the dividing lines, not inside the bays.
    let w=s>RUN?11.33-room:HALF-room;
    if(s>RUN&&Math.abs(r)>10.33-room){
      for(const centre of columns){
        if(Math.abs(s-centre)<room+.31)w=10.33-room;
      }
    }
    const [x,z]=point(Math.min(END-room,s),Math.max(-w,Math.min(w,r)));
    p.x=x;p.z=z;
  }
  return {
    inside,
    get active(){return active;},
    floor(x,z){
      if(!active)return;
      const s=along(x,z);
      if(s>0&&s<=END+2.5&&Math.abs(cross(x,z))<=width(s+2)+2.5)return Y+grade(s);
    },
    camera(eye,target){
      if(!active)return false;
      let s=along(eye.x,eye.z);
      if(s>0){
        const r=cross(eye.x,eye.z);
        if(s>RUN&&along(target.x,target.z)<RUN)s=Math.min(s,RUN);
        constrain(eye,s,r,.58);
        const h=Y+grade(along(eye.x,eye.z));
        eye.y=Math.max(h+.75,Math.min(eye.y,h+CLEAR-.62));
      }
      return true;
    },
    update(q){
      if(!q||Math.abs(q.x-X)>210||Math.abs(q.z-Z)>210){
        active=false;
        if(mesh){
          scene.remove(mesh);
          mesh.traverse(o=>{
            if(!o.geometry)return;
            o.geometry.dispose();
            o.material.map?.dispose();
            o.material.dispose();
          });
          mesh=null;
          pieces.splice(pieces.indexOf(opening),1);
          return true;
        }
        return;
      }
      let changed=false;
      if(!mesh&&THREE&&scene&&streamer.terrainHeightAt){
        mesh=build(THREE);scene.add(mesh);
        pieces.push(opening);changed=true;
      }
      const s=along(q.x,q.z),r=cross(q.x,q.z);
      if(st.mode!=='walk'&&st.mode!=='drive'){active=false;return changed;}
      const delta=q.y-Y-grade(s);
      if(!active){
        if(s<-.8||s>3||Math.abs(r)>HALF||Math.abs(delta)>1.3)return changed;
        active=true;
      }
      if(s<-.85||s>END+4||Math.abs(r)>width(s)+3||delta>3.3||delta< -3){active=false;return changed;}
      if(s>0)constrain(q,s,r,st.mode==='drive'?1.17:.38);
      return changed;
    }
  };
}

// One vertex-colour batch and a small shared wayfinding texture. Light pools
// are baked into the floor. No dynamic lights, shadow maps or per-bay meshes.
function build(T){
  const root=new T.Group(),P=[],C=[],I=[],color=new T.Color();
  root.name='B1 parking';root.position.set(X,Y,Z);root.rotation.y=-Math.atan2(V,U);
  const quad=(a,b,c,d,tint,shade=1)=>{
    const n=P.length/3;P.push(...a,...b,...c,...d);color.setHex(tint);
    for(let i=0;i<4;i++){const k=typeof shade==='number'?shade:shade[i];C.push(color.r*k,color.g*k,color.b*k)}
    I.push(n,n+1,n+2,n,n+2,n+3);
  };
  const box=(x,y,z,l,h,w,c)=>{
    const a=x-l/2,b=x+l/2,f=z-w/2,g=z+w/2,u=y+h/2,d=y-h/2;
    quad([a,u,f],[b,u,f],[b,u,g],[a,u,g],c,1.08);
    quad([a,d,f],[b,d,f],[b,d,g],[a,d,g],c,.65);
    for(const v of [a,b])quad([v,d,f],[v,u,f],[v,u,g],[v,d,g],c,.94);
    for(const v of [f,g])quad([a,d,v],[b,d,v],[b,u,v],[a,u,v],c,.82);
  };
  const band=(a,b,r,w,y,c,k=1)=>{
    const u=grade(a)+y,v=grade(b)+y;
    quad([a,u,r-w/2],[b,v,r-w/2],[b,v,r+w/2],[a,u,r+w/2],c,k);
  };
  const yellow=0xffbf42, white=0xe6eee9, dark=0x263033, blue=0x178e93;
  for(let a=-1;a<END;a+=a>=RUN?2:1){
    const b=a+(a>=RUN?2:1),h=grade(a),t=grade(b),w=width(a+.5),ramp=a<RUN;
    const k=x=>.65+.29*Math.cos((x-2)*Math.PI/4)+(a<3?.31:0);
    for(const sign of [-1,1]){
      const r=w*sign;
      quad([a,h,0],[b,t,0],[b,t,r],[a,h,r],ramp?0x767b7c:0x70888a,[k(a),k(b),k(b)*.54,k(a)*.54]);
      if(a<0)continue;
      quad([a,h,r],[b,t,r],[b,t+CLEAR,r],[a,h+CLEAR,r],0xd7dcd6,[.29,.34,.65,.79]);
      const edge=r-sign*.016;
      quad([a,h+.55,edge],[b,t+.55,edge],[b,t+1.04,edge],[a,h+1.04,edge],blue,.82);
      if(ramp){
        band(a,b,sign*(w-.21),.36,.088,a%2?dark:yellow);
        band(a,b,sign*2.95,.085,.016,white);
        band(a,b,sign*.085,.063,.014,yellow);
      }
    }
    if(a<0)continue;
    band(a,b,0,w*2,CLEAR,0x575f64);
    if(a<RUN){
      // Grooves and drain at the lip.
      for(const u of [0,.25,.5,.75])band(a+u,a+u+.032,0,6.8,.007,a===0?0x13191d:0x515554);
      for(const r of [-2.31,-.92,.92,2.31])band(a,b,r,.25,.009,0x555957,k(a)*.88);
      const top=Math.max(.12,h+CLEAR+.14),back=Math.max(.12,t+CLEAR+.14),r=HALF+.22;
      quad([a,top,-r],[b,back,-r],[b,back,r],[a,top,r],0x65717a);
    }
    if(a%8===2){
      box(a,h+CLEAR-.09,0,.31,.16,2*w,0x3a4448);
      for(const sign of [-1,1]){
        for(const offset of (ramp?[1.8]:[2.8,8.4])){
          box(a,h+CLEAR-.21,sign*offset,.31,.086,1.75,0x323b43);
          band(a-.11,a+.11,sign*offset,1.64,CLEAR-.28,0xfafffc);
        }
      }
    }
  }
  // Exit markings, pipes, guard rails and fire-rated end walls.
  const h=grade(RUN);
  for(const sign of [-1,1]){
    for(let a=0;a<RUN;a++){
      const u=grade(a),v=grade(a+1);
      const r=sign*(HALF+.08);
      quad([a,u,r],[a+1,v,r],[a+1,Math.max(.12,v+CLEAR+.14),r],[a,Math.max(.12,u+CLEAR+.14),r],0x596269);
      band(a,a+1,sign*2.83,.095,CLEAR-.32,0xad4535);
    }
    box(0,1.79,sign*3.83,.68,3.72,.48,0x7f8b8e);
    for(let j=0;j<8;j++){
      const a=sign*3.83-.24,b=a+.48,y=.05+j*.23;
      quad([-.36,y,a],[-.36,y+.23,a],[-.36,y+.23,b],[-.36,y,b],j%2?yellow:dark);
    }
    box(32,h+1.75,sign*(HALF+HALL)/2,.16,3.65,HALL-HALF,0x9fa7a6);
    for(let i=0;i<=10;i++){
      const s=33+i*2.78;
      band(s-.0375,s+.0375,sign*9.16,5.8,.022,white);
      if(i===10)continue;
      for(const d of [.68,2.12])box(s+d,h+.07,sign*11.42,.65,.14,.19,dark);
      band(s,s+2.78,sign*6.25,.075,.023,white);
    }
    for(const s of columns){
      const r=sign*10.65;
      box(s,h+1.73,r,.58,3.54,.64,0xb4beba);
      box(s,h+.7,r,.6,.66,.65,blue);
      box(s,h+.22,r,.62,.28,.67,yellow);
    }
    box(47,h+CLEAR-.27,sign*4.17,30,.12,.12,0xb63e32);
    box(47,h+CLEAR-.19,sign*4.53,30,.095,.095,0x849197);
  }
  for(let s=34;s<60;s+=3)band(s-.77,s+.77,0,.094,.023,yellow);
  box(END,h+1.77,0,.16,CLEAR,HALL*2,0xb1bcb8);
  box(END-.1,h+.8,0,.06,.65,HALL*2,blue);
  box(0,3.66,0,.79,.88,8.48,0x2b404c);
  box(-.4,3.16,0,.055,.076,7.68,yellow);
  const g=new T.BufferGeometry();
  for(const [key,a] of [['position',P],['color',C]])g.setAttribute(key,new T.Float32BufferAttribute(a,3));
  g.setIndex(I);
  root.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=768;c.height=192;
    const ctx=c.getContext('2d');
    for(const [i,title] of ['P    지하주차장   ↓    B1','B1     주차 구역     01~20'].entries()){
      ctx.fillStyle=i?'#086b70':'#153a57';ctx.fillRect(0,i*96,768,96);
      ctx.fillStyle='#f3f7f4';ctx.font='bold 56px sans-serif';ctx.textAlign='center';ctx.fillText(title,384,i*96+68);
    }
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const panels=new T.BufferGeometry(),xyz=[],uv=[];
    for(const [i,[x,y,r]] of [[-.413,3.68,3.26],[END-.12,h+2,3.6]].entries()){
      const j=r/8;
      xyz.push(x,y-j,-r,x,y-j,r,x,y+j,r,x,y+j,-r);
      uv.push(0,.5-i/2,1,.5-i/2,1,1-i/2,0,1-i/2);
    }
    panels.setAttribute('position',new T.Float32BufferAttribute(xyz,3));panels.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    panels.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
    root.add(new T.Mesh(panels,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})));
  }
  return root;
}
