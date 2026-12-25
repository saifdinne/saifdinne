import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import JsBarcode from 'jsbarcode';

/** A short video of a printed barcode, for Chromium's fake camera. */
export function barcodeVideo(dir: string, code: string) {
  const drawn: { encodings?: { data: string }[] } = {};
  JsBarcode(drawn, code, { format: 'EAN13', flat: true });
  const bars = drawn.encodings!.map(e => e.data).join('');
  const width = 1280, height = 720, bar = 6, left = Math.round((width - bars.length * bar) / 2);
  const light = Buffer.alloc(width * height, 225);
  for (let y = 200; y < 520; y++) for (let x = 0; x < bars.length * bar; x++) if (bars[Math.floor(x / bar)] === '1') light[y * width + left + x] = 30;
  const frame = Buffer.concat([Buffer.from('FRAME\n'), light, Buffer.alloc((width * height) / 2, 128)]);
  const file = join(dir, 'camera.y4m');
  writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${width} H${height} F10:1 Ip A1:1 C420\n`), frame, frame]));
  return file;
}
