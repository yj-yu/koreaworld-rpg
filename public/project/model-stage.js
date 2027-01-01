// Reuse the renderer and asset formats shipped with the game. No external CDN.
import { THREE as T, GLTFLoader, OrbitControls } from '../contribute/vendor/three-tools.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.js';

async function bytes(path, signal, packed = false) {
  const response = await fetch(path, { signal });
  if (!response.ok) throw Error('Model request failed');
  if (!packed) return response.arrayBuffer();
  const stream = response.body.pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).arrayBuffer();
}

async function north({key:id,pack,finish,panel,station}, signal) {
  if (!/^[\w-]+$/.test(pack) || (finish && !/^(heritage|north-[a-zA-Z0-9-]+)\.js$/.test(finish))) {
    throw Error('Invalid district');
  }
  const [data, renderer, surface, { unpackDetail }, art] = await Promise.all([
    bytes('../north/' + pack + '.bin', signal, true),
    import('../app-ext/pyongyang.js'),
    finish ? import('../app-ext/' + finish) : null,
    import('../app-ext/north-world.js'),
    panel && globalThis.createImageBitmap ? bytes('../north/station-art.webp', signal) : null,
  ]);
  signal.throwIfAborted();
  const { directory, geo } = renderer.decoder(T, data);
  const spec = directory.get(id);
  const fine = spec.detail;
  const detail = fine && await bytes('../north/detail/' + fine.hash + '.bin', signal, true);
  signal.throwIfAborted();
  // The fine meshes store deltas in thirteen planes, while the coarse meshes
  // already contain interleaved vertices. Use the same conversion as the game.
  if (fine && detail.byteLength !== fine.count * 13) throw Error('Incomplete detail');
  const picture = art && await createImageBitmap(new Blob([art], {type:'image/webp'}));
  let palette;
  try {
    signal.throwIfAborted();
    palette = renderer.finishes(T, pack !== 'models', station, picture, surface?.paintHeritage);
  } finally {
    picture?.close();
  }
  const shine = fine ? fine.shine : spec.nearShine;
  const geometry = fine ? geo([0, fine.count], shine, new DataView(unpackDetail(new Uint8Array(detail)).buffer)) : geo(spec.near, shine);
  const material = shine == null ? palette.stone : renderer.highlightedFinish(palette, id);
  return new T.Mesh(geometry, material);
}

// The map normally supplies the lower storeys. Load their outlines once, only
// for a model that needs them, and keep a failed or aborted request retryable.
let buildings;
async function streetParts(id, version, signal) {
  if (buildings?.version !== version) {
    const [raw, module] = await Promise.all([
      bytes('geometry/buildings.bin?v='+version,signal,true),
      import('./model-parts.js')
    ]);
    signal.throwIfAborted();
    buildings = {version, plans:JSON.parse(new TextDecoder().decode(raw)), module};
  }
  const plan = buildings.plans[id];
  if (!plan) throw Error('Building outline unavailable');
  return scene => buildings.module.completeBuilding(T,scene,plan);
}

async function load(id, entry, signal) {
  const [, , file = id, version] = entry;
  if (file?.pack) return north(file, signal);
  if (file === null) {
    const raw = await bytes('geometry/' + id + '.bin', signal, true);
    const loader = new T.BufferGeometryLoader(), model = new T.Group();
    for (const [key, data] of JSON.parse(new TextDecoder().decode(raw))) {
      const mat = new T.MeshStandardMaterial({ vertexColors:true, side:T.DoubleSide, roughness:.76, metalness:.02 });
      if (key === 'glow') mat.emissive.set(0xffc378);
      model.add(new T.Mesh(loader.parse({data}), mat));
    }
    return model;
  }
  const base = new URL('../models/heroes/', location.href).href;
  const [buffer, fill] = await Promise.all([
    bytes(base + file + '.glb', signal),
    version && streetParts(id,version,signal)
  ]);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer, base);
  try { return fill ? fill(gltf.scene) : gltf.scene; }
  catch (error) { release(gltf.scene); throw error; }
}

function release(group) {
  const items = new Set();
  group.traverse(o => {
    if (o.geometry) items.add(o.geometry);
    for (const m of [o.material].flat()) {
      if (!m) continue;
      items.add(m);
      for (const v of Object.values(m)) if (v?.isTexture) items.add(v);
    }
  });
  for (const item of items) {
    item.dispose();
    item.image?.close?.();
  }
}

// Neutral studio lighting. The reflection cards are only visible in glazing and metal.
function reflections() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0,0,0,256);
  for (const [k,c] of [[0,'#91b6ee'],[.45,'#edf4ff'],[.51,'#61748b'],[.62,'#979a9b'],[1,'#ded2be']]) sky.addColorStop(k,c);
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,512,256);
  for (const x of [35,82,202,338,438]) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x,40,25,91);
    ctx.fillStyle = '#56647a';
    ctx.fillRect(x+26,85,15,60);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.mapping = T.EquirectangularReflectionMapping;
  return tex;
}

// A stationary model only needs one height pass. View the underside from the
// ground, then use progressively wider mip levels to soften contact with it.
function groundContact(renderer, model, floor) {
  const ortho = new T.OrthographicCamera(-1.5,1.5,1.5,-1.5,.01,3);
  ortho.position.set(0, floor - .1, 0);
  ortho.up.set(0,0,1);
  ortho.lookAt(0,0,0);
  const depth = new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader: `
      varying float height;
      void main() {
        vec4 v = modelViewMatrix * vec4(position, 1.);
        height = max(0., -v.z - .1);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `
      varying float height;
      void main() { gl_FragColor = vec4(exp(-height * 13.), 0., 0., 1.); }`,
  });
  const target = new T.WebGLRenderTarget(512,512,{
    generateMipmaps:true, minFilter:T.LinearMipmapLinearFilter, magFilter:T.LinearFilter,
  });
  const pass = new T.Scene();
  pass.overrideMaterial = depth;
  pass.add(model);
  renderer.setRenderTarget(target);
  renderer.render(pass, ortho);
  renderer.setRenderTarget(null);
  depth.dispose();
  const shade = new T.ShaderMaterial({
    side:T.DoubleSide, transparent:true, depthWrite:false,
    uniforms:{ mask:{value:target.texture} },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D mask;
      varying vec2 point;
      void main() {
        float nearShade = textureLod(mask, point, 2.2).r;
        float middle = textureLod(mask, point, 3.7).r;
        float wide = textureLod(mask, point, 5.2).r;
        gl_FragColor = vec4(.045,.072,.105, .29*nearShade + .20*middle + .14*wide);
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(3,3),shade);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = floor - .0006;
  mesh.renderOrder = 1;
  mesh.material.addEventListener('dispose', () => target.dispose());
  return mesh;
}

function setupLights(scene, model, floor) {
  const sky = new T.HemisphereLight(), sun = new T.DirectionalLight(), rim = new T.DirectionalLight();
  sun.position.set(-2.7,4,2.2);
  rim.position.set(1.5,2,-3.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias = .0016;
  sun.shadow.bias = -.00006;
  sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, {left:-1.8, right:1.8, top:1.8, bottom:-1.8, near:1, far:9});
  sun.shadow.camera.updateProjectionMatrix();
  const ground = new T.Mesh(new T.PlaneGeometry(12,12), new T.ShadowMaterial({color:0x172a44, transparent:true}));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = floor - .001;
  ground.receiveShadow = true;
  scene.add(sky, sun, rim, ground);
  scene.environment = reflections();
  const lamps = new Map();
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    for (const m of [o.material].flat()) {
      if (m.emissive && m.emissive.getHex()) lamps.set(m, m.emissiveIntensity || 1);
    }
  });
  return {
    set(night) {
      sky.color.set(night ? 0x9fc5ff : 0xe2eeff);
      sky.groundColor.set(night ? 0x574f6b : 0xffe2c3);
      sky.intensity = night ? .8 : 1.38;
      sun.color.set(night ? 0xb3cdff : 0xffecd2);
      sun.intensity = night ? .78 : 2.95;
      rim.color.set(night ? 0x65adff : 0xc9e3ff);
      rim.intensity = night ? 1.6 : 1.35;
      scene.environmentIntensity = night ? .18 : .86;
      ground.material.opacity = night ? .32 : .145;
      for (const [mat,power] of lamps) mat.emissiveIntensity = power * (night ? 1 : .035);
    },
    dispose() {
      sun.shadow.dispose();
      scene.environment.dispose();
    }
  };
}

const angles = {
  'namsan-tower': [.28,.10,1], 'lotte-tower': [.55,.16,1],
  gwanghwamun: [.33,.42,1], namdae: [.52,.35,1], puyong: [.58,.38,1], ryugyong: [-.17,.21,1],
  'beach-busan-gwangalli': [-.45,.35,-1], 'seoul-station': [.35,.33,1], 'kp-station': [1,.34,.32],
};

// Fit the actual silhouette instead of the empty corners of the world bounding box.
// Keep the fit when the dialog resizes or the user turns their phone.
function frameCamera(model, camera, controls, direction, id) {
  camera.position.copy(direction);
  camera.lookAt(0,0,0);
  const v = new T.Vector3(), inverse = camera.quaternion.clone().invert();
  const bounds = new T.Box3();
  model.updateMatrixWorld(true);
  model.traverse(o => {
    const p = o.geometry?.attributes.position;
    if (!p) return;
    for (let i=0; i<p.count; i++) {
      bounds.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).applyQuaternion(inverse));
    }
  });
  const extent = bounds.getSize(v);
  const center = bounds.getCenter(new T.Vector3()).applyQuaternion(camera.quaternion);
  const entrance = center.clone();
  let distance, start;
  const reset = () => {
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(direction, distance);
    controls.update();
  };
  return {
    reset,
    pose() {
      const s = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      return [s.theta, s.phi, s.radius / distance, ...controls.target.toArray()]
        .map(v => Number(v.toFixed(4))).join(',');
    },
    restore(value) {
      if (!value || !distance || value.length > 96) return;
      const values = value.split(',').map(Number);
      if (values.length !== 6 || !values.every(Number.isFinite)) return;
      const [yaw, tilt, zoom, x, y, z] = values;
      if (Math.abs(yaw) > 3.142 || tilt < 0 || tilt > 1.58 || zoom < .1 || zoom > 2.01 || Math.hypot(x,y,z) > 1.26) return;
      controls.target.set(x,y,z);
      camera.position.setFromSphericalCoords(distance * zoom, tilt, yaw).add(controls.target);
      controls.update();
    },
    resize(aspect) {
      const previous = distance, wasInitial = controls.target.distanceToSquared(entrance) < 1e-8 &&
        start && camera.position.distanceToSquared(start) < 1e-8;
      const span = Math.max(extent.x / aspect, extent.y);
      distance = .56 * span / Math.tan(camera.fov * Math.PI / 360) + extent.z * .33;
      distance = Math.max(distance, 1.65);
      controls.minDistance = Math.max(.7, distance * .12);
      controls.maxDistance = distance * 2;
      camera.aspect = aspect;
      camera.far = controls.maxDistance + 6;
      camera.updateProjectionMatrix();
      // Long platforms and palace walls can dwarf the entrance on a phone.
      // Keep the full bounds for Reset, including the far ends off screen.
      let focus = 1;
      if (id === 'gwanghwamun') focus = Math.max(.39, Math.min(1, aspect * .72));
      if (id === 'kp-station') {
        focus = Math.max(.365, Math.min(1, aspect * .245));
        entrance.set(.1,.022,-.14).lerp(center, (focus - .365) / .635);
      }
      start = entrance.clone().addScaledVector(direction, distance * focus);
      if (!previous || wasInitial) {
        controls.target.copy(entrance);
        camera.position.copy(start);
        controls.update();
      }
      else {
        const offset = v.copy(camera.position).sub(controls.target);
        camera.position.copy(controls.target).addScaledVector(offset, distance / previous);
        controls.update();
      }
    }
  };
}

export async function createStage(frame, id, entry, signal, lost) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias:true, alpha:true });
  if (!context) throw Error('WebGL');
  const scene = new T.Scene();
  let renderer, controls, lights, observer, draw, closed = false;
  function dispose() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(draw);
    observer?.disconnect();
    controls?.dispose();
    lights?.dispose();
    release(scene);
    renderer?.dispose();
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.remove();
    context.getExtension('WEBGL_lose_context')?.loseContext();
  }
  canvas.addEventListener('webglcontextlost', lost);
  try {
    const object = await load(id, entry, signal);
    if (signal.aborted || context.isContextLost()) {
      release(object);
      throw Error('WebGL');
    }
    const model = new T.Group();
    model.add(object);
    scene.add(model);
    const box = new T.Box3().setFromObject(object, true);
    const size = box.getSize(new T.Vector3());
    const scale = 2 / Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(scale)) throw Error('Empty mesh');
    object.position.sub(box.getCenter(new T.Vector3()));
    model.scale.setScalar(scale);

    renderer = new T.WebGLRenderer({ canvas, context, antialias:true, alpha:true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    const floor = -size.y * scale / 2;
    const contact = groundContact(renderer, model, floor);
    scene.add(model, contact);
    lights = setupLights(scene, model, floor);
    renderer.shadowMap.needsUpdate = true;
    const camera = new T.PerspectiveCamera(29,1,.015,50);
    frame.prepend(canvas);
    controls = new OrbitControls(camera, canvas);
    controls.rotateSpeed = .62;
    controls.minPolarAngle = .04;
    controls.maxPolarAngle = Math.PI * .493;
    controls.maxTargetRadius = 1.25;
    controls.zoomSpeed = 1.18;
    controls.screenSpacePanning = true;
    const direction = new T.Vector3(...(angles[id] || [.6,.42,1])).normalize();
    const fit = frameCamera(model, camera, controls, direction, id);
    function invalidate() {
      if (closed || draw) return;
      draw = requestAnimationFrame(() => {
        draw = 0;
        if (!closed) renderer.render(scene, camera);
      });
    }
    controls.addEventListener('change',invalidate);
    const resize = () => {
      const w = frame.clientWidth, h = frame.clientHeight;
      if (closed || !w || !h) return;
      const dpr = Math.min(window.devicePixelRatio, 2, Math.sqrt(2500000 / (w*h)));
      renderer.setSize(Math.round(w*dpr), Math.round(h*dpr), false);
      fit.resize(w/h);
      invalidate();
    };
    resize();
    observer = new ResizeObserver(resize);
    observer.observe(frame);
    return {
      dispose, pose:fit.pose, restore:fit.restore,
      light(night) {
        lights.set(night);
        invalidate();
      },
      move(action) {
        if (action === 'reset') return fit.reset();
        const s = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
        if (action === 'left') s.theta -= Math.PI / 8;
        if (action === 'right') s.theta += Math.PI / 8;
        if (action === 'up') s.phi -= Math.PI / 12;
        if (action === 'down') s.phi += Math.PI / 12;
        if (action === 'in') s.radius /= 1.28;
        if (action === 'out') s.radius *= 1.28;
        camera.position.setFromSpherical(s).add(controls.target);
        controls.update();
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
