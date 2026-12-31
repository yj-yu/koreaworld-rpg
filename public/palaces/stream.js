import {gravel} from './footpaths.js';
import {fetchModel,warm,mobile} from './delivery.js';
import {survey} from './survey.js';
import {story} from './stops.js';

// Neutral, jointed granite for the small transition between survey and terrain.
function stoneFinish(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(512,128);
  let state=7207;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  for(let y=0;y<128;y++)for(let x=0;x<512;x++){
    const i=(y*512+x)*4;
    const grain=(rnd()-.5)*39+(rnd()<.035?-34:0);
    const seam=x%128<2||y<2?-38:x%128===2||y===2?16:0;
    const tone=157+grain+seam+5*Math.sin(x*.08+y*.04)+7*Math.cos(x*.12-y*.02);
    img.data.set([tone+6,tone+2,tone-7,255],i);
  }
  ctx.putImageData(img,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return new T.MeshStandardMaterial({map,roughness:.95});
}

// Keep only the nearest surveys resident. Hysteresis keeps doors stable while walking.
export function surveyStream(T,root,loader,free,ground,prepare,install,release,renderer){
  // Dense precincts, and the four ranges round Jinseonmun, keep the same near detail but release scans sooner.
  const slots=survey.map(s=>({
    s,range:s.wing?24:Math.hypot(s.size[0],s.size[2])*s.scale/2,
    near:s.dense?20:s.precinct?25:53,far:s.dense?32:s.precinct?38:75
  }));
  let pending=0,closed=false,lastX=Infinity,lastZ=Infinity,dirty=true,revision=0;
  function drop(a){
    release(a.obj);a.obj.removeFromParent();free(a.obj);a.obj=null;revision++;
  }
  async function load(a){
    const {s}=a;
    pending++;a.busy=true;
    const {signal}=a.job=new AbortController();
    try{
      const dir='models/khs/survey/';
      const meta=Promise.all([fetch(dir+s.id+'.json',{signal}).then(r=>r.json()),prepare(),loader()]);
      const read=id=>fetchModel(()=>meta.then(([, ,l])=>l),dir+id+'.glb',signal);
      const [[runs],{scene}]=await Promise.all([meta,read(s.id).catch(e=>{
        if(s.alternate&&!signal.aborted)return read(s.alternate);
        throw e;
      })]);
      if(closed||signal.aborted||a.distance>a.far){free(scene);return}
      const frame=new T.Group(),model=new T.Group();
      frame.name='survey-'+s.id;
      frame.position.set(s.x,s.y??ground(s.x,s.z)-s.base*s.scale,s.z);
      frame.rotation.y=s.yaw;frame.scale.setScalar(s.scale);
      scene.position.set(...s.pivot).multiplyScalar(-1);
      scene.traverse(o=>{
        if(!o.isMesh)return;
        o.castShadow=o.receiveShadow=true;
        // The bounding sphere of a long gallery can surround the visitor
        // even when the entire building is behind the camera.
        if(!o.isSkinnedMesh&&!o.isInstancedMesh&&!o.morphTargetInfluences&&o.geometry.boundingBox)
          o.userData.surveyBox=o.geometry.boundingBox;
        const mat=o.material;
        mat.map.anisotropy=8;
        mat.emissiveMap=mat.map;mat.emissive.setScalar(.085);
        mat.shadowSide=0;
        if(s.id==='15115263'){
          // The western gallery has a detached spike far above its roof.
          scene.updateMatrixWorld(true);
          const v=new T.Vector3(),g=o.geometry,idx=g.index,keep=[];
          for(let i=0;i<idx.count;i+=3){
            if([0,1,2].every(k=>v.fromBufferAttribute(g.attributes.position,idx.getX(i+k)).applyMatrix4(o.matrixWorld).y<7))
              keep.push(idx.getX(i),idx.getX(i+1),idx.getX(i+2));
          }
          g.setIndex(keep);
        }
      });
      await warm(renderer,scene,signal);
      if(signal.aborted||closed||a.distance>a.far){free(scene);return}
      if(s.turn){
        const alignment=new T.Group();alignment.rotation.y=s.turn;alignment.add(scene);model.add(alignment);
      }else model.add(scene);
      const mask=new Uint8Array(s.cols*(Math.floor(s.size[2]*6)+2));
      for(let i=0;i<runs.length;i+=2)mask.fill(1,runs[i],runs[i+1]);
      await install('survey-'+s.id,model,{...s,mask,story:story(s)[0]},signal);
      if(signal.aborted){free(model);return}
      frame.add(model);
      // Cover the exposed bottom of a survey plinth where the game terrain
      // falls away. Match the same 4.9 m transition used by surveyFloor.
      if(s.h||s.skirt){
        const [w,,d]=s.size,scale=s.scale;
        const sample=v=>ground(s.x+Math.sin(s.yaw)*v,s.z+Math.cos(s.yaw)*v);
        const top=sample(0),edge=d*scale/2;
        const rise=Math.max(s.skirt||0,top-sample(edge+4.9));
        if(rise>.27){
          const count=s.h?Math.min(22,Math.ceil(rise/.175)):0;
          const stone=stoneFinish(T);
          const step=(width,depth,y,z,height)=>{
            const m=new T.Mesh(new T.BoxGeometry(width,height,depth),stone);
            const uv=m.geometry.attributes.uv;
            for(let k=0;k<uv.count;k++){
              const face=Math.floor(k/4);
              uv.setXY(k,uv.getX(k)*(face<2?depth:width)*scale/4,uv.getY(k)*(face===2||face===3?depth*scale:height));
            }
            m.position.set(0,s.base+(y-height/2)/scale,z);
            m.scale.y=1/scale;m.receiveShadow=true;m.castShadow=true;frame.add(m);
          };
          step(w,.21,.13,d/2+.035,rise+.65);
          for(let i=0;i<count;i++){
            step(Math.min(3.4/scale,w*.8),4.9/count/scale+.01,-rise*(i+.5)/count,
              d/2+(i+.5)*4.9/count/scale,rise+.2);
          }
        }
      }
      root.add(frame);a.obj=frame;revision++;
    }catch(e){if(signal.aborted)return;a.retry=performance.now()+30000;console.warn('Survey',s.id,e)}
    finally{a.job=null;a.busy=false;pending--;dirty=true}
  }
  let westTrail;
  function removeTrail(){
    if(!westTrail)return;
    westTrail.removeFromParent();
    free(westTrail);
    westTrail=null;
  }
  function update(x,z){
    if(closed)return;
    if(!dirty&&Math.hypot(x-lastX,z-lastZ)<1&&performance.now()<next)return;
    next=performance.now()+1200;
    lastX=x;lastZ=z;dirty=false;
    const distance=Math.hypot(x-1370,z+810);
    if(distance>370)removeTrail();
    if(distance<305&&!westTrail){
      westTrail=gravel(T,ground);
      root.add(westTrail);
    }
    for(const a of slots){
      a.distance=Math.hypot(x-a.s.x,z-a.s.z)-a.range;
      if(a.distance>a.far){a.job?.abort();if(a.obj)drop(a)}
    }
    slots.sort((a,b)=>a.distance-b.distance);
    for(const a of slots){
      if(pending>=(mobile?1:2)||a.distance>53)break;
      if(a.distance>a.near)continue;
      if(!a.obj&&!a.busy&&!(performance.now()<a.retry))load(a);
    }
  }
  let next=0;
  function masks(e){
    if(e.surveyVersion===revision&&e.surveyGroup===e.nearGroup.children[0])return false;
    const changed=e.surveyGroup!==e.nearGroup.children[0];
    e.surveyVersion=revision;e.surveyGroup=e.nearGroup.children[0];
    const prior=e.surveyCuts;
    e.surveyCuts=[];
    const g=e.nearGroup,c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y);
    for(const a of slots){
      if(!a.obj)continue;
      const {x,z,size,scale,yaw,id}=a.s,dx=x-g.position.x,dz=z-g.position.z;
      if(Math.hypot(dx,dz)>560)continue;
      const [width,depth]=a.s.cut??[size[0]*scale*.48,size[2]*scale*.49+(a.s.h?1.25:0)];
      e.surveyCuts.push({obj:a.obj,spec:[id,c*dx-s*dz,s*dx+c*dz,0,yaw-g.rotation.y,width,depth]});
      // The measured Jaegung gate and west bath share a file. Leave the
      // courtyard between them intact and keep the bath's mapped collision.
      if(a.s.wing){
        const [x,z,turn,w,d]=a.s.wing,u=x-g.position.x,v=z-g.position.z;
        e.surveyCuts.push({obj:a.obj,spec:[id,c*u-s*v,s*u+c*v,0,turn-g.rotation.y,w,d]});
      }
    }
    if(!prior||changed)return e.surveyCuts.length;
    return prior.length!==e.surveyCuts.length||e.surveyCuts.some(c=>!prior.some(p=>p.obj===c.obj));
  }
  return {update,masks,dispose(){closed=true;removeTrail();for(const a of slots){a.job?.abort();if(a.obj)drop(a)}}};
}
