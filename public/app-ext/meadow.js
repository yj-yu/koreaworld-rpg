// Estimated tufts on mapped lawn. Seed in fixed half-metre cells so revisiting
// a patch or taking a step does not move its blades. One shared near batch.
export function createMeadow(T, camera, { scene, coverAt, heightAt, coll, weather }) {
  const cells=24, count=cells*cells*12*3*3;
  const geometry=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(count*3),3);
  const color=new T.BufferAttribute(new Float32Array(count*3),3);
  const normal=new T.BufferAttribute(new Float32Array(count*3),3);
  for(let i=0;i<count;i++) normal.setXYZ(i,0,1,0);
  geometry.setAttribute('position',position);
  geometry.setAttribute('color',color);
  geometry.setAttribute('normal',normal);
  const material=new T.MeshStandardMaterial({ vertexColors:true, side:T.DoubleSide, roughness:.94 });
  const time={value:0};
  material.onBeforeCompile=s=>{
    s.uniforms.grassTime=time;
    s.vertexShader='uniform float grassTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float d=distance(cameraPosition.xz,position.xz);
      float tip=step(.15,color.g);
      transformed.y-=smoothstep(2.3,4.8,d)*.14;
      transformed.x+=tip*.009*sin(grassTime*2.3+position.x*1.7+.85*position.z);
    `);
    // Both faces point to the sky even when a blade turns away from the eye.
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;');
  };
  const mesh=new T.Mesh(geometry,material);
  mesh.visible=false;
  mesh.name='lawn-blades';
  mesh.frustumCulled=false;
  mesh.receiveShadow=true;
  mesh.raycast=()=>{};
  scene.add(mesh);
  let lastX,lastZ,refresh=0;
  function update(active) {
    const {x,y,z}=camera.position;
    const now=performance.now();
    time.value=now*.001;
    if(!active || weather?.snowCover>.08 || y-heightAt(x,z)>8){
      mesh.visible=false;
      return;
    }
    const cx=Math.round(x), cz=Math.round(z);
    if(cx===lastX && cz===lastZ && now<refresh){
      mesh.visible=geometry.drawRange.count>0;
      return;
    }
    lastX=cx;lastZ=cz;refresh=now+1500;
    let n=0;
    for(let i=-cells/2;i<cells/2;i++) for(let j=-cells/2;j<cells/2;j++){
      const px=cx+i*.5+.25,pz=cz+j*.5+.25;
      const land=coverAt(px,pz);
      if(land!==2 && land!==5)continue;
      if(coll.kindAt(px,pz))continue;
      const ground=heightAt(px,pz);
      const dx=heightAt(px+.5,pz)-ground,dz=heightAt(px,pz+.5)-ground;
      if(Math.abs(dx)+Math.abs(dz)>.29)continue;
      let seed=Math.imul(cx*2+i,73856093)^Math.imul(cz*2+j,19349663);
      const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
      for(let k=0;k<12;k++){
        const u=random()-.5,v=random()-.5;
        const a=px+u*.5, b=pz+v*.5, h=ground+u*dx+v*dz-.014;
        const size=.048+.065*random(), green=.16+random()*.15;
        for(let blade=0;blade<3;blade++){
          const angle=blade*2.094+random(), wx=Math.cos(angle)*.011,wz=Math.sin(angle)*.011;
          position.setXYZ(n,a-wx,h,b-wz);
          position.setXYZ(n+1,a+wx,h,b+wz);
          position.setXYZ(n+2,a+wz*4,h+size*(.7+.3*random()),b-wx*4);
          color.setXYZ(n,.025,.043,.012);
          color.setXYZ(n+1,.034,.06,.017);
          color.setXYZ(n+2,green*.68,green,green*.27);
          n+=3;
        }
      }
    }
    mesh.visible=n>0;
    // Update only the populated prefix, especially on mixed city blocks.
    for(const a of [position,color]){
      a.clearUpdateRanges();
      if(n){ a.addUpdateRange(0,n*3); a.needsUpdate=true; }
    }
    geometry.setDrawRange(0,n);
  }
  return {update,dispose(){scene.remove(mesh);geometry.dispose();material.dispose();}};
}
