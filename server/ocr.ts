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
    await worker.setParameters({ tessedit_pageseg_mode: mode, preserve_interword_spaces: '1', user_defined_dpi: '300' });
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
  return readPage({ width: size?.width ?? width, height: size?.height ?? height, words: mergeWords(a.words, b.words), baselines: a.baselines });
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
