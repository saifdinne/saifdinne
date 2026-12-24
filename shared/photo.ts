/**
 * Evens out the light of a photographed page: shadows and grey paper become white, ink stays dark.
 * `gray` holds one byte per pixel. The paper around each point is estimated on a coarse grid.
 */
export function flatten(gray: Uint8Array | Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const cell = Math.max(8, Math.round(width / 60));
  const cols = Math.ceil(width / cell), rows = Math.ceil(height / cell);
  const sum = new Float64Array(cols * rows), count = new Uint32Array(cols * rows);
  for (let y = 0; y < height; y++) {
    const row = Math.floor(y / cell) * cols;
    for (let x = 0; x < width; x++) { const c = row + Math.floor(x / cell); sum[c]! += gray[y * width + x]!; count[c]!++; }
  }
  const mean = sum.map((s, i) => s / count[i]!);
  // Three by three average, so that a black title does not lighten its own background.
  const paper = mean.map((_, i) => {
    const cx = i % cols, cy = Math.floor(i / cols);
    let s = 0, n = 0;
    for (let y = Math.max(0, cy - 1); y <= Math.min(rows - 1, cy + 1); y++) for (let x = Math.max(0, cx - 1); x <= Math.min(cols - 1, cx + 1); x++) { s += mean[y * cols + x]!; n++; }
    return s / n;
  });
  const out = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) {
    const fy = Math.min(rows - 1, Math.max(0, (y + 0.5) / cell - 0.5)), y0 = Math.floor(fy), y1 = Math.min(rows - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < width; x++) {
      const fx = Math.min(cols - 1, Math.max(0, (x + 0.5) / cell - 0.5)), x0 = Math.floor(fx), x1 = Math.min(cols - 1, x0 + 1), tx = fx - x0;
      const p = (paper[y0 * cols + x0]! * (1 - tx) + paper[y0 * cols + x1]! * tx) * (1 - ty) + (paper[y1 * cols + x0]! * (1 - tx) + paper[y1 * cols + x1]! * tx) * ty;
      out[y * width + x] = (gray[y * width + x]! * 240) / Math.max(1, p);
    }
  }
  return out;
}
