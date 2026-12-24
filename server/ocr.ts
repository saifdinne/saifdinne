import { Worker } from 'node:worker_threads';
import type { Scan } from './ocr-worker.ts';
import { readPage, type Page, type Reading, type Word } from './reading.ts';

let engine: Worker | null = null, idle: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();

/** Reads one page at a time, in its own thread, so that the counter stays fast. The engine is let go when nothing is left to read. */
export function readPhoto(photo: Buffer): Promise<Reading> {
  const job = queue.then(async () => {
    clearTimeout(idle);
    try { const s = await scan(photo); return { ...readPage(pageOf(s)), across: s.across }; }
    catch (e) { await stopReading(); throw e; }
    finally { idle = setTimeout(stopReading, 120_000).unref(); }
  });
  queue = job.catch(() => {});
  return job;
}
export async function stopReading() {
  clearTimeout(idle);
  const old = engine;
  engine = null;
  await old?.terminate();
}

function scan(photo: Buffer) {
  const worker = engine ??= new Worker(new URL('./ocr-worker.ts', import.meta.url));
  return new Promise<Scan>((yes, no) => {
    const answer = (m: { result?: Scan; error?: string }) => { quiet(); if (m.result) yes(m.result); else no(new Error(m.error)); };
    const broken = (e: unknown) => { quiet(); no(e instanceof Error ? e : new Error('Lecture interrompue.')); };
    const quiet = () => { worker.off('message', answer); worker.off('error', broken); worker.off('exit', broken); };
    worker.on('message', answer); worker.on('error', broken); worker.on('exit', broken);
    worker.postMessage(photo);
  });
}

/** From slanted lines to upright words, each at the height its line has there. */
export function pageOf({ width, height, strips }: Pick<Scan, 'width' | 'height' | 'strips'>): Page {
  const words: Word[] = [], baselines: Page['baselines'] = [];
  for (const { quad: q, words: spans } of strips) {
    const at = (t: number) => ({ x: q.x + (t - 0.5) * q.w * q.cos, y: q.y + (t - 0.5) * q.w * q.sin });
    const a = at(0), b = at(1);
    baselines.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y });
    // The box has some air around the letters.
    const half = q.h * 0.35;
    for (const s of spans) {
      const from = at(s.from), to = at(s.to), y = (from.y + to.y) / 2;
      words.push({ text: s.text.replace('º', '°'), confidence: s.confidence, x0: from.x, x1: to.x, y0: y - half, y1: y + half });
    }
  }
  return { width, height, words, baselines };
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
