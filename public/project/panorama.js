// Use a single cubemap only when the browser flattens nested CSS transforms.
// These WebPs have two extra pixels on every side for the seams between planes.
export function projectSphere(root, lost) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha:false, antialias:false, depth:false });
  if (!gl) throw Error('No perspective renderer');
  const program = gl.createProgram();
  function stage(type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, '#version 300 es\n' + code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  stage(gl.VERTEX_SHADER, `
    void main() {
      gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
    }`);
  stage(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform samplerCube scene;
    uniform vec3 eye;
    uniform mat3 basis;
    out vec4 color;
    void main() {
      vec3 ray = basis * vec3(gl_FragCoord.xy - eye.xy, eye.z);
      vec3 a = abs(ray);
      // Keep the major axis and map each minor axis to the inner 1532 pixels.
      vec3 major = step(vec3(max(a.x, max(a.y, a.z))), a);
      color = texture(scene, ray * mix(vec3(766./768.), vec3(1.), major));
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Panorama program unavailable');
  gl.useProgram(program);
  const eye = gl.getUniformLocation(program, 'eye'), basis = gl.getUniformLocation(program, 'basis');
  const cube = gl.TEXTURE_CUBE_MAP;
  const sides = [gl.TEXTURE_CUBE_MAP_POSITIVE_Z, gl.TEXTURE_CUBE_MAP_POSITIVE_X,
    gl.TEXTURE_CUBE_MAP_NEGATIVE_Z, gl.TEXTURE_CUBE_MAP_NEGATIVE_X,
    gl.TEXTURE_CUBE_MAP_POSITIVE_Y, gl.TEXTURE_CUBE_MAP_NEGATIVE_Y];
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  canvas.hidden = true;
  root.append(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    const active = !canvas.hidden;
    canvas.remove();
    lost(active);
  });
  let texture;
  function set(images) {
    texture = gl.createTexture();
    gl.bindTexture(cube, texture);
    gl.texParameteri(cube, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(cube, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    images.forEach((img, i) => gl.texImage2D(sides[i], 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img));
    if (gl.getError() !== gl.NO_ERROR) throw Error('Panorama texture unavailable');
    canvas.hidden = false;
  }
  function draw(w, h, focal, yaw, pitch) {
    if (!texture || !w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 2560 / Math.max(w,h));
    const width = Math.round(w * ratio), height = Math.round(h * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    const s = Math.sin(yaw), c = Math.cos(yaw), t = Math.sin(pitch), u = Math.cos(pitch);
    gl.uniform3f(eye, width/2, height/2, focal*ratio);
    gl.uniformMatrix3fv(basis, false, [c,0,-s, -s*t,u,-c*t, s*u,t,c*u]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function clear() {
    if (!texture) return;
    gl.deleteTexture(texture);
    texture = null;
    canvas.hidden = true;
    canvas.width = canvas.height = 1;
  }
  return {set, draw, clear};
}
