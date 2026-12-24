/** The arithmetic around the two reading networks: from a map of ink to slanted boxes, and from scores to words. */

/** A slanted rectangle: its centre, its size, and the direction in which its text runs. */
export interface Quad { x: number; y: number; w: number; h: number; cos: number; sin: number }
/** A word, and where it starts and ends in its line, from 0 to 1. */
export interface Span { text: string; from: number; to: number; confidence: number }

const INK = 0.3, SURE = 0.5, GROW = 1.6;

/** Joins the points that belong together, and puts the smallest rectangle around each group. `sx` and `sy` lead back to the photo. */
export function findBoxes(map: Float32Array, w: number, h: number, sx: number, sy: number): Quad[] {
  const seen = new Uint8Array(w * h), stack: number[] = [], out: Quad[] = [];
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || map[start]! <= INK) continue;
    let sum = 0, count = 0;
    const edge = new Map<number, [number, number]>();
    seen[start] = 1; stack.push(start);
    while (stack.length) {
      const i = stack.pop()!, x = i % w, y = (i - x) / w;
      sum += map[i]!; count++;
      // Only the ends of each row matter for the shape.
      const e = edge.get(y); if (!e) edge.set(y, [x, x]); else { if (x < e[0]) e[0] = x; if (x > e[1]) e[1] = x; }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, j = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[j] || map[j]! <= INK) continue;
        seen[j] = 1; stack.push(j);
      }
    }
    if (count < 12 || sum / count < SURE) continue;
    const box = smallest([...edge].flatMap(([y, [a, b]]) => [[a * sx, y * sy], [(b + 1) * sx, y * sy], [a * sx, (y + 1) * sy], [(b + 1) * sx, (y + 1) * sy]] as Point[]));
    // The network marks the heart of a line; the letters are larger by a share of its area.
    const more = (box.w * box.h * GROW) / (2 * (box.w + box.h)) * 2;
    if (Math.min(box.w, box.h) >= 3) out.push({ ...box, w: box.w + more, h: box.h + more });
  }
  return out;
}

type Point = [number, number];
const cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function hull(points: Point[]): Point[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => { const out: Point[] = []; for (const q of list) { while (out.length > 1 && cross(out.at(-2)!, out.at(-1)!, q) <= 0) out.pop(); out.push(q); } out.pop(); return out; };
  return [...half(p), ...half(p.reverse())];
}
/** The rectangle of least area lies along one side of the hull. Its text runs from left to right. */
function smallest(points: Point[]): Quad {
  const h = hull(points);
  let best: Quad = { x: 0, y: 0, w: 0, h: 0, cos: 1, sin: 0 }, least = Infinity;
  h.forEach((a, i) => {
    const b = h[(i + 1) % h.length]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let cos = (b[0] - a[0]) / d, sin = (b[1] - a[1]) / d;
    // The nearest of the four directions to the horizontal.
    while (Math.abs(sin) > Math.SQRT1_2 + 1e-9) [cos, sin] = [-sin, cos];
    if (cos < 0) [cos, sin] = [-cos, -sin];
    const u = h.map(p => p[0] * cos + p[1] * sin), v = h.map(p => p[1] * cos - p[0] * sin);
    const [u0, u1, v0, v1] = [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)];
    if ((u1 - u0) * (v1 - v0) < least) {
      least = (u1 - u0) * (v1 - v0);
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
      best = { x: cu * cos - cv * sin, y: cu * sin + cv * cos, w: u1 - u0, h: v1 - v0, cos, sin };
    }
  });
  return best;
}

/** From the scores of each step to words. A letter that lasts several steps counts once. `padded` is the length read over the length of the line. */
export function spell(scores: Float32Array, steps: number, classes: number, alphabet: string[], padded: number): { confidence: number; words: Span[] } {
  const words: Span[] = [], all: number[] = [];
  let last = 0, open: Span | null = null, own = 0;
  for (let t = 0; t < steps; t++) {
    let c = 0, top = -1;
    for (let i = 0, o = t * classes; i < classes; i++) if (scores[o + i]! > top) { top = scores[o + i]!; c = i; }
    if (c && c !== last) {
      const letter = alphabet[c] ?? '';
      all.push(top);
      if (!letter.trim()) open = null;
      else {
        if (!open) { words.push(open = { text: '', from: Math.min(1, (t / steps) * padded), to: 0, confidence: 0 }); own = 0; }
        open.confidence = (open.confidence * own + top * 100) / ++own;
        open.text += letter;
        open.to = Math.min(1, ((t + 1) / steps) * padded);
      }
    }
    last = c;
  }
  return { confidence: all.length ? (all.reduce((a, b) => a + b, 0) / all.length) * 100 : 0, words };
}
