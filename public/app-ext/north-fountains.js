// Local quarry surface and water effects for the park opposite the square.
export function paintHeritage(g,cell,lamps){
  if(cell===9){lampGlass(g,lamps);return true;}
  if(cell!==7&&cell!==8)return false;
  if(lamps)return true;
  const inscription=cell===8;
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  let seed=73012;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  fill(0,0,256,256,inscription?'#b2ad9e':'#f7f6f4');
  for(let i=0;i<4600;i++){
    const y=rand()*256;
    fill(rand()*256,y,rand()*.73+.51,rand()*1.03+.632,
      rand()>.5?'rgba(94,82,63,.125)':'rgba(255,255,255,.372)');
  }
  for(const h of [.96,2.781,4.572,6.371,8.16]){
    const top=inscription?(6.78-h)*57.28+2:(.988-h*.089)*256;
    fill(0,top,256,inscription?1.98:.955,'rgba(77,69,55,.45)');
    fill(0,top+1,256,.688,'rgba(255,252,233,.49)');
  }
  if(inscription){
    // The short vertical carving on the side of the northern group.
    g.textAlign='center';
    g.textBaseline='middle';
    g.save();g.scale(2.58,1);
    for(const [i,ch] of [...'일당백'].entries()){
      g.font='bold 60px serif';
      g.fillStyle='#766f62';g.fillText(ch,50,53+i*77);
      g.fillStyle='#dbd3bf';g.fillText(ch,48,49+i*77);
    }
    g.restore();
  }
  return true;
}

// Cell 9 is free in the park atlas. Glass, a collar, a pendant and a
// black enamel panel share it. Only the glass appears on the night map.
function lampGlass(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(a,b,c,d,w,hue)=>{
    g.strokeStyle=hue;g.lineWidth=w;
    g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();
  };
  const light=g.createLinearGradient(0,0,0,256);
  for(const [v,day,night] of [[0,'#e7eeef','#d1ba88'],[.19,'#ffffff','#ffefba'],
    [.6,'#edf2ef','#ffeec1'],[.9,'#ced5d4','#ffd993'],[1,'#98a3a4','#9b754c']]){
    light.addColorStop(v,lamps?night:day);
  }
  fill(0,0,102,256,light);
  for(let i=0;i<9;i++){
    fill(6+i*11,0,2,256,lamps?'#ffefbd39':'#ffffff59');
    fill(8+i*11,0,1,256,lamps?'#8d796018':'#65747815');
  }
  fill(0,226,102,30,lamps?'#070807':'#7f837e');
  if(lamps)return;
  fill(0,226,102,3,'#575b57');
  fill(0,229,102,2,'#d7d4c8');
  fill(31,231,24,22,'#b2b6ac');
  fill(35,231,7,22,'#dadad3');
  fill(104,0,152,256,'#777673');
  for(const y of [8,55,68,146]){
    fill(105,y,151,4,'#494441');
    fill(105,y-2,151,3,'#f6f4eb');
  }
  for(const x of [132,181,230]){
    for(const [r,c]of [[21,'#433d35'],[18,'#f9f8f2'],[14,'#92928f'],[11,'#62615f'],[8,'#e6e6df']]){
      g.fillStyle=c;g.beginPath();g.arc(x,32,r,0,Math.PI*2);g.fill();
    }
  }
  fill(108,71,148,73,'#272a2b');
  for(const [x,y]of [[124,79],[236,79]]){
    line(x,y,178,139,14,'#d2d3cc');
    line(x,y,178,139,6,'#706963');
  }
  g.save();g.translate(180,97);g.scale(1.49,1);
  for(const [r,c]of [[32,'#383a3b'],[29,'#f5f2e7'],[25,'#969996']]){
    g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();
  }
  for(let i=0;i<8;i++){
    g.rotate(Math.PI/4);
    line(0,4,0,21,6,'#454646');
    line(2,6,2,22,3,'#efebde');
  }
  g.restore();
  const enamel=g.createLinearGradient(0,157,0,256);
  for(const [v,c]of [[0,'#182328'],[.39,'#32403f'],[.59,'#252b28'],[.64,'#4c4841'],[1,'#272b2d']]){
    enamel.addColorStop(v,c);
  }
  fill(104,156,152,100,enamel);
  for(const x of [112,118,247])fill(x,157,2,99,'#e5d8c139');
  line(115,206,248,216,4,'#e5d8c126');
}

// Ballistic water with a variable downriver breeze. The seconds of flight
// and spread live on the GPU. No particle positions are uploaded per frame.
const drops=`
  #include <fog_pars_vertex>
  uniform float seconds, pixels, light;
  attribute vec4 launch;
  attribute vec4 shape;
  varying vec4 tint;
  void main() {
    float t=fract(shape.x+seconds/launch.w);
    float age=t*launch.w;
    vec3 p=position+launch.xyz*age;
    p.y-=4.905*age*age;
    bool tall=shape.w<0.;
    float mist=smoothstep(.08,.84,t);
    if(tall) {
      // River spray fans out after it clears the top. The breeze is
      // integrated as a small horizontal acceleration over the flight.
      float gust=.067*sin(seconds*.78-age*.52)+.043*cos(seconds*1.7-age*.995);
      p.x+=(shape.z+gust)*age*age;
      p.z+=.031*sin(seconds*.49-age*.38)*age*age;
    }
    vec4 mvPosition=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mvPosition;
    float diameter=shape.y*(tall?.67+1.49*mist:.84+.73*mist);
    float size=diameter*pixels*projectionMatrix[1][1]/max(.12,-mvPosition.z);
    gl_PointSize=clamp(size,1.,48.);
    vec3 daylight=mix(vec3(.94,1.13,1.21),vec3(2.24,2.52,2.67),.35+.52*t);
    vec3 night=vec3(.16,.236,.315);
    if(!tall) {
      vec3 glow=shape.w<.34?vec3(6.5,.43,.18):shape.w<.67?vec3(3.2,2.5,.44):vec3(.28,2.14,3.62);
      night+=glow*(.24+exp(-1.6*max(0.,p.y-1.25)));
    }
    float a=tall?mix(.73,.159,mist):shape.z;
    a*=min(1.,size*size)*smoothstep(.0,.028,t)*(1.-smoothstep(.96,1.,t));
    tint=vec4(mix(night,daylight,light),a);
    #include <fog_vertex>
  }
`;
const spray=`
  #include <fog_pars_fragment>
  varying vec4 tint;
  void main(){
    vec2 v=2.*gl_PointCoord-1.;
    float r=dot(v,v);
    if(r>1.)discard;
    gl_FragColor=vec4(tint.rgb,tint.a*(1.-r)*(1.-r));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;
const wave=`
  #include <fog_pars_vertex>
  uniform float seconds,light;
  attribute vec4 crest;
  varying vec4 shine;
  varying vec3 waterline;
  void main(){
    vec3 p=position;
    vec4 mvPosition;
    waterline=vec3(0.);
    if(crest.w==0.){
      waterline=crest.xyz;
      shine=vec4(0.);
      mvPosition=modelViewMatrix*vec4(p,1.);
    }else if(crest.w>0.) {
      float cycle=fract(crest.y+seconds*crest.z);
      float a=crest.x;
      vec2 dir=vec2(cos(a),sin(a));
      float jitter=1.+.064*sin(5.*a+cycle*5.)+.047*cos(7.*a-cycle*4.);
      p.xz+=dir*crest.w*jitter*(.092+.909*cycle);
      vec3 night=mix(vec3(.145,.23,.28),vec3(.936,.695,.246),crest.w>5.?0.:1.);
      shine=vec4(mix(night,vec3(1.,1.275,1.37),light),(1.-cycle)*.547);
      mvPosition=modelViewMatrix*vec4(p,1.);
    }else{
      // Billboard cross-sections normal to the projected trajectory make
      // a continuous thread behind the spray, including at low pixel ratios.
      float age=crest.y;
      bool river=crest.w<=-3.;
      float lift=river?.067*sin(seconds*.78-age*.52)+.043*cos(seconds*1.7-age*.995):0.;
      p.x+=lift*age*age;
      if(river)p.z+=.031*sin(seconds*.49-age*.38)*age*age;
      vec3 velocity=vec3(river?(.49+lift)*age*2.:0.,crest.z,crest.w<=-2.?0.:6.71);
      vec2 tangent=(mat3(modelViewMatrix)*velocity).xy;
      vec2 normal=vec2(-tangent.y,tangent.x)/max(.001,length(tangent));
      float t=seconds-age;
      float pulse=.793+.077*sin(t*25.3+p.x)+.084*sin(t*46.37+p.z);
      mvPosition=modelViewMatrix*vec4(p,1.);
      mvPosition.xy+=normal*crest.x*pulse;
      float c=fract(-crest.w);
      vec3 glow=c<.34?vec3(4.1,.733,.261):c<.67?vec3(3.2,2.5,.484):vec3(.383,1.694,2.351);
      vec3 night=river?vec3(.16,.234,.31):vec3(.11,.2,.26)+glow*(.29+exp(-max(0.,p.y-1.26)));
      float falloff=river?1.-smoothstep(.27,8.1,age):.86;
      shine=vec4(mix(night,vec3(1.262,1.578,1.732),light),crest.x==0.?pulse*falloff:0.);
    }
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }
`;
const glint=`
  uniform float light,seconds;
  #include <fog_pars_fragment>
  varying vec4 shine;
  varying vec3 waterline;
  void main(){
    if(waterline.z>0.){
      // Soft reflected bands move with the spillway. The wet face and
      // lower pool are two planes, separate from the expanding crests.
      float u=waterline.x,v=waterline.y;
      float ripple=sin(v*7.6+sin(u*2.6+seconds*.72)*2.16-seconds*1.93);
      ripple+=.65*sin(v*13.6+sin(u*1.67+seconds*1.056)*2.37-seconds*3.046);
      ripple+=.48*sin(v*17.6+sin(u*2.13-seconds*.89)*3.86-seconds*3.15);
      float q=u+.186*ripple;
      float slot=floor(q/6.061+.5);
      float x=q-6.061*slot;
      float phase=mod(slot,3.);
      vec3 lamp=phase<.5?vec3(3.94,.186,.079):phase<1.5?vec3(3.214,2.115,.271):vec3(.197,1.216,2.652);
      float edge=smoothstep(0.,.427,v)*smoothstep(-22.,-20.,-v);
      float lobe=1.-smoothstep(.59,3.,abs(x));
      float focus=exp(-.492*x*x-.329*(v-9.)*(v-9.))+.42*exp(-.891*x*x-.137*(v-16.4)*(v-16.4));
      vec3 twilight=vec3(.022,.042,.052)
        +lobe*lamp*(focus*(.364+.135*ripple)+.017);
      float glimmer=.085+.035*ripple+.19*smoothstep(1.44,1.86,ripple);
      vec3 diffuse=vec3(.213,.435,.412)+glimmer*vec3(.29,.518,.657);
      if(waterline.z>1.5){
        float chutes=sin(u*14.+sin(v*17.-seconds*11.)*.86)+sin(u*33.7);
        twilight=lamp*lobe*(.118+.047*chutes)+vec3(.095,.131,.168);
        diffuse=vec3(.779,.969,.914)+.146*chutes;
      }
      gl_FragColor=vec4(mix(twilight,diffuse,light),edge*mix(.885,.45,light));
    }else{
      gl_FragColor=shine;
    }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

const turn=Math.PI*2;
function water(T,uniforms,tall) {
  // Different plume sizes need different bounds and draw ranges. Launch
  // positions are in metres in the same local frame as the carved groups.
  const origin=[],velocity=[],shape=[],hits=[],rings=[];
  let seed=961;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  function particle(x,y,z,u,v,w,time,radius,alpha,color){
    origin.push(x,y,z);
    velocity.push(u,v,w,time);
    shape.push(rand(),radius,alpha,color);
  }
  function ripples(x,y,z,r,n,speed){
    const k=tall?52:18,phase=rand();
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const vertex=(l,radius)=>{
        hits.push(x,y,z);
        rings.push(l*turn/k,phase+i/n,speed,radius);
      };
      const q=r*(.859+.05*rand());
      vertex(j,q);vertex(j+1,q);vertex(j,r);
      vertex(j+1,q);vertex(j+1,r);vertex(j,r);
    }
  }
  function stream(x,y,z,v,w,time,radius,kind,spread=0){
    const n=tall?34:16;
    const at=(i,s)=>{
      const f=i/n,a=f*time;
      hits.push(x+spread*a*a,y+v*a-4.905*a*a,z+w*a);
      rings.push(s*radius*(1+f*(tall?4.5:1.72)),a,v-9.81*a,kind);
    };
    for(let i=0;i<n;i++)for(const s of [-1,1]){
      at(i,0);at(i,s);at(i+1,s);
      at(i,0);at(i+1,s);at(i+1,0);
    }
  }
  if(tall){
    for(const [x,z] of [[-251.367,335.778],[277.74,356.94]]){
      // OSM n257634544 and n257634557 give a 105 m height. Start 1.78 m
      // above water. The shadow in the September scene establishes that
      // the jets can be active, but cannot give a precise plume height.
      for(let j=0;j<9;j++){
        const v=Math.sqrt(19.62*(103.22-j*1.826)),t=2*v/9.81;
        stream(x,-6.22,z,v,(j%3-1)*.316,t,.362,-3,.255+j*.051);
      }
      for(let j=0;j<2600;j++){
        const a=rand()*turn,p=rand(),w=.24+1.79*p;
        const h=103.22*(1-.275*rand()**2-.098*p**3);
        const v=Math.sqrt(19.62*h),t=(v+Math.sqrt(v*v+19.62*1.78))/9.81;
        particle(x+.16*Math.cos(a),-6.22,z+.16*Math.sin(a),w*Math.cos(a),v,w*Math.sin(a),
          t,.951+rand()*1.69,.223+.501*rand(),-1);
      }
      for(let j=0;j<390;j++){
        const a=rand()*turn,r=rand()*17,v=.74+rand()*5.67;
        particle(x+37+1.53*r*Math.cos(a),-7.944,z+r*Math.sin(a),.5,v,0,
          2*v/9.81,.92+rand()*2.759,.414,-1);
      }
      ripples(x+37,-7.835,z,28.2,5,.32);
      ripples(x,-7.825,z,6.7,3,.42);
    }
  }else{
    for(const s of [-1,1]){
      const north=s<0,x0=north?-156.679:89.817;
      const z0=north?43.74:46.169,mid=north?-123.28:122.96,edge=north?21.49:21.81;
      function layer(kind,v1,y1,v2,y2){
        const corner=(x,v,y)=>{
          hits.push(x,y,z0+.01116*(x-mid)+v);
          rings.push(x-x0,v,kind,0);
        };
        const a=mid-37.61,b=mid+37.61;
        corner(a,v1,y1);corner(b,v1,y1);corner(a,v2,y2);
        corner(a,v2,y2);corner(b,v1,y1);corner(b,v2,y2);
      }
      layer(1,5.461,.346,edge-.466,.346);
      layer(1,.427,1.421,4.723,1.421);
      layer(2,4.741,1.428,5.61,.375);
    }
    for(const s of [-1,1])for(let j=0;j<12;j++){
      const north=s<0,x=(north?-156.679:89.817)+6.061*j,z=(north?45.945:48.895)+.0302*j;
      const lip=(north?43.74:46.169)+.01116*(x-(north?-123.28:122.96));
      // Short sprays in the high tray, parabolic jets in the low basin.
      const color=(j%3+.45)/3;
      stream(x,1.519,z,6.21,0,6.21*2/9.81,.176,-2-color);
      stream(x-.077,.631,lip+8.658,7.23,6.71,1.515,.118,-1-color);
      for(let k=0;k<85;k++){
        const a=turn*rand(),r=.13+.895*rand(),v=5.42+1.45*rand();
        particle(x,1.514,z,r*Math.cos(a),v,r*Math.sin(a),2*v/9.81,.105+.116*rand(),.64,color);
      }
      for(let k=0;k<149;k++){
        const v=6.921+.72*rand();
        particle(x-.077,.631,lip+8.658,rand()*.251-.117,v,6.381+rand()*.73,
          (v+Math.sqrt(v*v+6.08))/9.81,.063+.126*rand(),.683,color);
      }
      ripples(x-.072,.361,lip+18.806,1.46,3,1.07);
      ripples(x,1.439,z,1.21,3,1.21);
      for(let k=0;k<33;k++){
        particle(x+5.92*(rand()-.5),1.413,lip+4.712,0,0,1.65,.463,.15+.195*rand(),.41,color);
      }
    }
  }
  const attr=(a,n)=>new T.Float32BufferAttribute(a,n);
  function mesh(positions,attrs,vertexShader,fragmentShader,points){
    const g=new T.BufferGeometry();
    g.setAttribute('position',attr(positions,3));
    for(const [name,a] of Object.entries(attrs))g.setAttribute(name,attr(a,4));
    g.computeBoundingSphere();
    g.boundingSphere.radius+=tall?160:15;
    const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,fog:true,
      transparent:true,depthWrite:false,side:T.DoubleSide});
    m.forceSinglePass=true;
    return points?new T.Points(g,m):new T.Mesh(g,m);
  }
  return [mesh(origin,{launch:velocity,shape},drops,spray,true),
    mesh(hits,{crest:rings},wave,glint,false)];
}

// The bank and its two pumps belong to one optional district. Nothing
// in this module is fetched or constructed at a South Korean spawn.
export function createFountains(T,group,site){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const u={seconds:{value:0},pixels:{value:360},light:{value:1},
    fogColor:{value:new T.Color()},fogNear:{value:1},fogFar:{value:2000},fogDensity:{value:0}};
  const parent=new T.Group(),v=new T.Vector2();
  parent.position.set(site.x,site.y,site.z);
  parent.rotation.y=-site.angle*Math.PI/180;
  group.add(parent);
  const add=tall=>{
    const [particles,ripples]=water(T,u,tall);
    particles.name=tall?'KP river spray':'KP garden spray';
    ripples.name=tall?'KP river ripples':'KP garden ripples';
    particles.onBeforeRender=renderer=>{
      u.pixels.value=.5*(renderer.getRenderTarget()?.height || renderer.getDrawingBufferSize(v).y);
    };
    particles.position.set(-89.08,0,33.6);
    ripples.position.copy(particles.position);
    parent.add(particles,ripples);
    return [particles,ripples];
  };
  let plumes,pools;
  return (pos,hour)=>{
    const d=Math.hypot(pos.x-site.x,pos.z-site.z);
    const distant=d>1750,near=d<520;
    if(!distant&&!plumes)plumes=add(true);
    if(near&&!pools)pools=add(false);
    if(plumes)plumes[0].visible=plumes[1].visible=!distant;
    if(pools)pools[0].visible=pools[1].visible=near;
    u.seconds.value=reduced?.matches?0:performance.now()*.001;
    u.light.value=Math.max(0,Math.min(1,6.58-Math.abs(hour-12)));
  };
}
