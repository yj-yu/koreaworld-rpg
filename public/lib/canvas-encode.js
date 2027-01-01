// Match the lossless PNG backup used by HTMLCanvasElement.toBlob().
self.onmessage = async ({ data: picture }) => {
  let file = null, canvas;
  try {
    canvas = new OffscreenCanvas(picture.width, picture.height);
    canvas.getContext('bitmaprenderer').transferFromImageBitmap(picture);
    file = await canvas.convertToBlob();
  } catch { /* the sender can still use the original canvas */ }
  if (canvas) canvas.width = canvas.height = 1;
  picture.close();
  self.postMessage(file);
};
