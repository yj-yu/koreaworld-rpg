// Sending a 3072 px picture at once held the frame for 114 to 214 ms on an M5 Mac, unpacked or not: the time goes by the bytes.
// Resolves with 1 when it is on the card, null when the context or the owner went away meanwhile, and 0 when nothing was sent:
// while lib/tex-pack.js packs pictures it needs three's own upload, unless the caller packs the picture itself afterwards (own).
export const STRIP = 128;
export async function sendInStrips(renderer, texture, stopped = () => false, own = false) {
  const gl = renderer.getContext(), {image, source, mipmapsAutoUpdate} = texture, {width, height} = image;
  if (globalThis.__koopTexUp !== undefined && !own || !globalThis.createImageBitmap || gl.isContextLost()) return 0;
  source.dataReady = false; texture.mipmapsAutoUpdate = false;
  renderer.initTexture(texture); // room only
  source.dataReady = true; texture.mipmapsAutoUpdate = mipmapsAutoUpdate;
  const held = renderer.properties.get(texture).__webglTexture;
  const bind = () => !stopped() && !gl.isContextLost() && renderer.properties.get(texture).__webglTexture === held && (renderer.state.bindTexture(gl.TEXTURE_2D, held), true);
  for (let y = 0; y < height; y += STRIP) {
    const strip = await createImageBitmap(image, 0, y, width, Math.min(STRIP, height - y), {premultiplyAlpha:'none', colorSpaceConversion:'none'});
    await globalThis.__koopWork?.turn();
    if (!bind()) { strip.close(); return null; }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, strip);
    renderer.state.unbindTexture(); strip.close();
  }
  await globalThis.__koopWork?.turn();
  if (!bind()) return null;
  gl.generateMipmap(gl.TEXTURE_2D); renderer.state.unbindTexture();
  return 1;
}
