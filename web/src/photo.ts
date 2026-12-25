/** Longest side of the photo that is kept and read. */
const KEPT = 2400;

/** The picture as a JPEG small enough to send. `turn` counts quarter turns to the right. */
export async function preparePhoto(file: Blob, turn = 0) {
  const source = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error("Cette image ne s'ouvre pas. Prenez une photo ou choisissez un fichier JPEG ou PNG."); });
  try {
    const scale = Math.min(1, KEPT / Math.max(source.width, source.height)), w = Math.round(source.width * scale), h = Math.round(source.height * scale);
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = turn % 2 ? [h, w] : [w, h];
    const c = canvas.getContext('2d')!;
    c.imageSmoothingQuality = 'high';
    c.translate(canvas.width / 2, canvas.height / 2);
    c.rotate((turn * Math.PI) / 2);
    c.drawImage(source, -w / 2, -h / 2, w, h);
    return canvas.toDataURL('image/jpeg', 0.85).split(',')[1]!;
  } finally { source.close(); }
}
