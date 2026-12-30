// Mission previews live in a 92 CSS px high card. Keep the original aspect
// ratio so object-fit: cover still chooses the crop at the current card width.
export function photoThumbnail(source) {
  if (!source || !source.width || !source.height) return null;
  const scale = Math.min(1, 768 / source.width, 960 / source.height,
    Math.sqrt(460800 / (source.width * source.height)));
  if (scale === 1) return source.toDataURL('image/jpeg', .58);
  const canvas = document.createElement('canvas');
  try {
    canvas.width = Math.max(1, Math.floor(source.width * scale));
    canvas.height = Math.max(1, Math.floor(source.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return null;
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .58);
  } finally {
    canvas.width = canvas.height = 0;
  }
}
