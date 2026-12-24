import { flatten } from '../../shared/photo.ts';

/** Longest side of the photo that is kept, and of the copy that is read. Small print needs the larger one. */
const KEPT = 2400, READ = 3600;

const draw = (source: ImageBitmap, longest: number, turn: number) => {
  const scale = longest / Math.max(source.width, source.height), w = Math.round(source.width * scale), h = Math.round(source.height * scale);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = turn % 2 ? [h, w] : [w, h];
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingQuality = 'high';
  c.translate(canvas.width / 2, canvas.height / 2);
  c.rotate((turn * Math.PI) / 2);
  c.drawImage(source, -w / 2, -h / 2, w, h);
  return { canvas, c };
};
const base64 = (canvas: HTMLCanvasElement, quality: number) => canvas.toDataURL('image/jpeg', quality).split(',')[1]!;

/** Two versions of a picture: the photo to keep, and a copy without shadows for the reader. `turn` counts quarter turns to the right. */
export async function preparePhoto(file: Blob, turn = 0) {
  const source = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error("Cette image ne s'ouvre pas. Prenez une photo ou choisissez un fichier JPEG ou PNG."); });
  try {
    const photo = base64(draw(source, Math.min(KEPT, Math.max(source.width, source.height)), turn).canvas, 0.82);
    const { canvas, c } = draw(source, READ, turn);
    const image = c.getImageData(0, 0, canvas.width, canvas.height), px = image.data;
    const gray = new Uint8ClampedArray(canvas.width * canvas.height);
    for (let i = 0; i < gray.length; i++) gray[i] = px[i * 4]! * 0.299 + px[i * 4 + 1]! * 0.587 + px[i * 4 + 2]! * 0.114;
    const flat = flatten(gray, canvas.width, canvas.height);
    for (let i = 0; i < flat.length; i++) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = flat[i]!;
    c.putImageData(image, 0, 0);
    return { photo, clean: base64(canvas, 0.88) };
  } finally { source.close(); }
}
