import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { createWorker, PSM, type Worker } from 'tesseract.js';
import { mergeWords, readPage, type Reading, type TextLine, type Word } from './reading.ts';

/** French letters and digits, from the package beside the program: reading never needs the internet. */
const LANG = join(dirname(createRequire(import.meta.url).resolve('@tesseract.js-data/fra/package.json')), '4.0.0_best_int');

let engine: Promise<Worker> | null = null, idle: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();

/** Reads one page at a time, in its own thread, so that the counter stays fast. The engine is let go when nothing is left to read. */
export function readPhoto(image: Buffer): Promise<Reading> {
  const job = queue.then(async () => {
    clearTimeout(idle);
    try { return await read(image); } catch (e) { stopReading(); throw e; } finally { idle = setTimeout(stopReading, 120_000).unref(); }
  });
  queue = job.catch(() => {});
  return job;
}
export async function stopReading() {
  clearTimeout(idle);
  const old = engine;
  engine = null;
  await (await old?.catch(() => null))?.terminate();
}

async function read(image: Buffer) {
  engine ??= createWorker('fra', 1, { langPath: LANG, cacheMethod: 'none', errorHandler: () => {} });
  const worker = await engine;
  let width = 0, height = 0;
  const pass = async (mode: PSM) => {
    await worker.setParameters({ tessedit_pageseg_mode: mode, preserve_interword_spaces: '1', user_defined_dpi: '300', tessedit_char_whitelist: '' });
    const { data } = await worker.recognize(image, {}, { text: false, blocks: true });
    const words: Word[] = [], baselines: TextLine[] = [];
    for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) {
      baselines.push(l.baseline);
      for (const w of l.words) words.push({ text: w.text, confidence: w.confidence, ...w.bbox });
      width = Math.max(width, l.bbox.x1); height = Math.max(height, l.bbox.y1);
    }
    return { words, baselines };
  };
  // Scattered words first, which suits a form; then as one block, which finds the lonely digits of a column.
  const a = await pass(PSM.SPARSE_TEXT), b = await pass(PSM.SINGLE_BLOCK);
  const size = jpegSize(image);
  const page = { width: size?.width ?? width, height: size?.height ?? height, words: mergeWords(a.words, b.words), baselines: a.baselines };
  const first = readPage(page);
  if (!first.gaps.length) return first;
  // A lonely digit is easily missed in a whole page and well read by itself. Its confidence is zero, so it counts only when quantity × price gives the amount.
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE, tessedit_char_whitelist: '0123456789,' });
  for (const g of first.gaps.slice(0, 20)) for (const more of [0, (g.y1 - g.y0) * 0.3]) {
    const left = Math.round(g.x0), top = Math.max(0, Math.round(g.y0 - more)), rectangle = { left, top, width: Math.min(page.width, Math.round(g.x1)) - left, height: Math.min(page.height, Math.round(g.y1 + more)) - top };
    const { data } = await worker.recognize(image, { rectangle }, { text: true, blocks: false });
    const text = /\d+(?:,\d{1,3})?/.exec(data.text)?.[0], high = g.y1 - g.y0;
    if (text) { page.words.push({ text, confidence: 0, x0: g.x0, x1: g.x1 - high * 0.4, y0: g.y0 + high / 4, y1: g.y1 - high / 4 }); break; }
  }
  return readPage(page);
}

/** Size written in the header of a JPEG, or null when it is not one. */
export function jpegSize(b: Buffer) {
  if (b.length < 4 || b.readUInt16BE(0) !== 0xffd8) return null;
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) return null;
    const mark = b[i + 1]!;
    if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}
