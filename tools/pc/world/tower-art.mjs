// The lobby, screen doors and canopy are rectangular islands in the same
// two paintings as the inclined shaft. Read the original faces in metres,
// including the difference in grade at the two entrances.
import { Color,Matrix4,Vector3 } from 'three';
import { PNG } from 'pngjs';

const near=(a,b)=>Math.abs(a-b)<.01;
const valid=(n,l,h)=>n>=l && n<=h;

function paintings(mat) {
  if (mat?.getName()!=='Jamsil_Curtain' || mat.getAlphaMode()!=='OPAQUE' ||
      mat.getBaseColorTextureInfo()?.getTexCoord()!==0 || mat.getEmissiveTextureInfo()?.getTexCoord()!==0) return false;
  const day=mat.getBaseColorTexture(),night=mat.getEmissiveTexture();
  if (day===night) return false;
  for (const tex of [day,night]) {
    if (tex?.getMimeType()!=='image/png' || tex.getSize()?.join('/')!=='1024/1024') return false;
    const {data}=PNG.sync.read(Buffer.from(tex.getImage()));
    const red=(x,y)=>data[4*(x+1024*y)];
    // Both soffits have eight squares with a dark edge. Avoid attaching
    // hardware to a new painting after a repack of the atlas.
    for (const x of [0,16]) for (let y=960;y<1024;y+=16) {
      if (!(red(x+7,y+7)>175 && red(x,y+7)<65 && red(x+7,y)<65)) return false;
    }
    for (let x=0;x<768;x+=64) for (const j of [21,43])
      if (!(red(x+j,851)<80 && (tex===night || red(x+j+1,851)>180))) return false;
  }
  return true;
}

function island(u0,v0,u1,v1) {
  if (near(u0,.5) && near(u1,31.5) && near(v0,960.5) && near(v1,1023.5)) return 'soffit';
  if (!near(v1,959)) return;
  if (near(v0,851) && near(u0,.002*1024) && near(u1,.062*1024)) return 'return';
  const i=Math.floor(u0/64);
  if (valid(i,0,15) && near(v0,841) && near(u0,64*i+1) && near(u1,64*i+63))
    return i<12 ? 'bay':'door';
}

// Join triangles by their shared diagonal, independent of index order.
// Reject partial, folded, mirrored or multiply owned glass.
export function jamsilPanels(node,prim) {
  if (node.getName()!=='Jamsil_Curtain' || prim.getMode()!==4 || !paintings(prim.getMaterial())) return [];
  const xyz=prim.getAttribute('POSITION'),uv=prim.getAttribute('TEXCOORD_0'),index=prim.getIndices();
  if (!xyz || !uv || !index || xyz.getCount()!==uv.getCount() || index.getCount()%3) return [];
  const matrix=new Matrix4().fromArray(node.getWorldMatrix());
  const vertex=i=>new Vector3(...xyz.getElement(i,[])).applyMatrix4(matrix);
  const pairs=new Map(),out=[];
  for (let i=0;i<index.getCount();i+=3) {
    const ids=[0,1,2].map(j=>index.getScalar(i+j));
    const st=ids.map(j=>uv.getElement(j,[])),u=st.map(p=>1024*p[0]),v=st.map(p=>1024*p[1]);
    const x=Math.min(...u),right=Math.max(...u),y=Math.min(...v),bottom=Math.max(...v);
    const kind=island(x,y,right,bottom);
    if (!kind) {
      // A new sign or service part sharing the lobby rows makes even
      // otherwise valid islands unsafe for a whole-material projection.
      if (bottom>=840.98 && y<=959.02) return [];
      continue;
    }
    const corners=[];
    for (let k=0;k<3;k++) {
      if ((!near(u[k],x) && !near(u[k],right)) || (!near(v[k],y) && !near(v[k],bottom))) return [];
      const corner=Number(near(u[k],right))+2*Number(near(v[k],y));
      if (corners[corner]!==undefined) return [];
      corners[corner]=ids[k];
    }
    const diagonal=corners[0]!==undefined && corners[3]!==undefined ? [0,3] : [1,2];
    const key=diagonal.map(j=>corners[j]).join('/');
    const prev=pairs.get(key);
    if (prev===null) return [];
    if (!prev) {
      pairs.set(key,{corners,ids,first:i});
      continue;
    }
    pairs.set(key,null);
    const four=[0,1,2,3].map(j=>corners[j]??prev.corners[j]);
    if (new Set(four).size!==4 || four.includes(undefined)) return [];
    const [a,b,c,d]=four.map(vertex);
    const dx=b.clone().sub(a),dy=c.clone().sub(a);
    const across=dx.clone().normalize(),front=across.clone().cross(dy).normalize(),up=front.clone().cross(across);
    if (!(Math.abs(across.dot(dy))<(kind==='soffit' ? .5:.025) &&
          d.distanceTo(b.clone().add(dy))<.028)) return [];
    const width=dx.length(),height=dy.length();
    if (kind==='soffit') {
      if (!(front.y<-.99 && valid(width,1.95,2.05) && valid(height,3.98,4.02))) return [];
    } else if (!(up.y>.999 && front.dot(a)>32 && front.dot(a)<(kind==='bay'?47:36) &&
        (kind==='door' ? valid(width,1.50,1.58) && valid(height,3.28,3.34) :
         kind==='return' ? valid(width,4.5,4.7) && valid(height,5.3,6.3) :
         valid(width,3.3,5) && valid(height,9.99,10.1)))) return [];
    for (const [l,r,t] of [prev.ids,ids]) {
      const p=vertex(l);
      if (!(vertex(r).sub(p).cross(vertex(t).sub(p)).normalize().dot(front)>.999)) return [];
    }
    // Follow the skew of the curved awning. A rectangular approximation
    // would cross two of the existing steel ribs by almost a quarter metre.
    const at=(s,t,h=0)=>a.clone().addScaledVector(dx,s/width).addScaledVector(dy,t/height).addScaledVector(front,h);
    out.push({kind,slot:Math.floor(x/64),start:prev.first,end:i,width,height,front,across,up,at});
  }
  return [...pairs.values()].some(Boolean) ? [] : out;
}

// Keep separate normal and finish maps on the physical surface. A
// different layout or texture transform falls back to plain source PBR.
export function lobbySurface(id,node,prim,coords) {
  if (id!=='models/heroes/lotte-tower' || node.getName()!=='Jamsil_Curtain' ||
      coords?.channels?.length!==1 || coords.channels[0].key!=='0/0/0/1/1/0' ||
      Object.keys(coords.bindings).length!==4 ||
      !['albedo','glow','normal','orm'].every(key=>coords.bindings[key]===0)) return false;
  const panels=jamsilPanels(node,prim);
  return ['bay','door','return'].every(kind=>panels.some(p=>p.kind===kind));
}

// Fit each bezel to the shaft already touching the door. Refuse to add
// a detached fitting if an update relocates or removes either handle.
function mounts({at,across,up,front,width,height},posts) {
  const origin=at(0,0);
  const points=[];
  for (const v of posts) {
    if (v.distanceToSquared(origin)>width*width+height*height) continue;
    const d=v.clone().sub(origin),x=d.dot(across),y=d.dot(up);
    if (valid(x,.10,width-.10) && valid(y,.55,1.8) && Math.abs(d.dot(front))<.018)
      points.push({x,y});
  }
  if (!points.length) return [];
  const left=Math.min(...points.map(p=>p.x)),right=Math.max(...points.map(p=>p.x)),x=(left+right)*.5;
  if (!valid(right-left,.05,.077) || !valid(Math.min(x,width-x),.14,.21)) return [];
  const out=[];
  for (const upper of [false,true]) {
    const ys=points.filter(p=>(p.y>1.17)===upper).map(p=>p.y);
    const low=Math.min(...ys),high=Math.max(...ys);
    if (!valid(high-low,.05,.077)) return [];
    out.push([x,(low+high)*.5]);
  }
  return out;
}

export function entranceHardware(root) {
  const [node]=root.listNodes().filter(n=>n.getName()==='Jamsil_Curtain');
  const [support]=root.listNodes().filter(n=>n.getName()==='Jamsil_Structure');
  const prim=node?.getMesh()?.listPrimitives()[0];
  const metal=support?.getMesh()?.listPrimitives()[0]?.getAttribute('POSITION');
  if (!prim || !metal) return [];
  const matrix=new Matrix4().fromArray(support.getWorldMatrix()),posts=[];
  for (let i=0;i<metal.getCount();i++) {
    const p=new Vector3(...metal.getElement(i,[])).applyMatrix4(matrix);
    if (Math.abs(p.y)<3) posts.push(p);
  }
  const panels=jamsilPanels(node,prim);
  for (const panel of panels)
    if (panel.kind==='door') panel.pulls=mounts(panel,posts);
  return panels;
}

// Convex folds, dark neoprene seats and narrow gaps in one painted mesh.
// The source already has the main metalwork, two pulls per pair of doors,
// the broad horizontal members and the strip lights over the entrance.
export function dressEntrance(panel,{rail,face}) {
  const {front,width:w,height:h,at,kind,pulls}=panel;
  const bright=new Color(0xbbc4c7),steel=new Color(0x8b9ca5),warm=new Color(0xbfa583);
  const line=(x,y,u,v,r,d,tint=steel)=>rail(at(x,y),at(u,v),front,r,d,tint);
  if (kind==='soffit') {
    // Keep the original luminous cells open under the two steel sections.
    const x=w*.5;
    for (const y of [0,.5]) {
      const a=h*y,b=h*(y+.5),mid=(a+b)*.5;
      line(x,a+.046,x,b-.046,.039,.053,warm);
      line(.052,mid,x-.039,mid,.032,.042);
      line(x+.039,mid,w-.052,mid,.032,.042);
    }
  } else if (kind==='door') {
    const pad=.051;
    const shoe=h*(959-952.5)/118;
    line(.032,shoe,w-.032,shoe,.047,.045,bright);
    line(.032,.041,w-.032,.041,.039,.067);
    line(.032,h-.087,w-.032,h-.087,.026,.032);
    for (const x of [pad,w-pad]) line(x,shoe+.045,x,h-.11,.019,.03);
    if (!pulls.length) return;
    // A left-hand pull places the top and bottom patch on the right rail.
    // Its beveled case contains two sunken screws with a hexagonal recess.
    const x=pulls[0][0]<w*.5 ? w-.212 : .212;
    for (const y of [shoe+.126,h-.193]) {
      const box=(d,z)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>at(x+(.137-d)*u,y+(.074-d)*v,z));
      const layers=[box(0,-.004),box(0,.009),box(.006,.012),box(.006,.032),box(.012,.038)];
      for (let j=0;j<4;j++) for (let i=0;i<4;i++) {
        const a=layers[j],b=layers[j+1],next=(i+1)%4;
        face(a[i],a[next],b[next],b[i],[.041,.09,.56,.93][j],bright);
      }
      face(...layers[4],.72,bright);
      for (const side of [-1,1]) {
        const bolt=(i,r,d)=>at(x+side*.084+r*Math.cos(i*Math.PI/3),y+r*Math.sin(i*Math.PI/3),d);
        for (let i=0;i<6;i++) {
          const cap=[[.017,.036,.21],[.017,.042,.83],[.014,.045,.62],[.007,.045,.056],[.007,.04,.014],[.001,.04]];
          for (let k=1;k<cap.length;k++) {
            const a=cap[k-1],b=cap[k];
            face(bolt(i,...a),bolt(i+1,...a),bolt(i+1,...b),bolt(i,...b),a[2],steel);
          }
        }
      }
    }
    // Rolled edges run down the outside of each existing rectangular stem.
    // Terminate the inner lip inside the stem, without a floating cap.
    for (const [x,y] of pulls) {
      const p=(i,r,z)=>at(x+Math.cos(i*Math.PI/12)*r,y+Math.sin(i*Math.PI/12)*r,z);
      const profile=[[.075,-.004,.035],[.075,.008,.065],[.068,.01,.55],[.068,.021,1],
        [.063,.026,.83],[.051,.026,.22],[.049,.023,.58],[.019,.023]];
      for (let i=0;i<24;i++) for (let j=1;j<profile.length;j++) {
        const a=profile[j-1],b=profile[j];
        face(p(i,...a),p(i+1,...a),p(i+1,...b),p(i,...b),a[2],bright);
      }
    }
  } else {
    // The original image has three lites and two horizontal seals per
    // double-height bay. Keep the three bronze blades on each wing in place.
    const wing=kind==='return';
    const x0=wing ? .36:.088;
    const low=wing ? .002*1024:1;
    const bars=[x0,...[21.5,43.5].map(u=>w*(u-low)/(wing ? .06*1024:62)),w-x0];
    for (const x of bars.slice(1,-1)) line(x,.058,x,h-.11,.041,.081,bright);
    for (const v of [25.5,73.5]) {
      const y=h*(119-v)/(wing?108:118);
      for (let i=1;i<bars.length;i++)
        line(bars[i-1]+.04,y,bars[i]-.04,y,.038,.061,wing?warm:steel);
    }
  }
}
