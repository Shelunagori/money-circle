const Z = 1.96;

/** Wilson score interval for a proportion (95%). */
export function wilson(x: number, n: number) {
  if (n === 0) return { p: null, lo: null, hi: null, x, n };
  const p = x / n, z2 = Z * Z;
  const centre = (p + z2 / (2 * n)) / (1 + z2 / n);
  const half = (Z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return { p, lo: Math.max(0, centre - half), hi: Math.min(1, centre + half), x, n };
}

/** Difference of two proportions (a - b) with a Wald 95% interval. */
export function diffProps(a: { x: number; n: number }, b: { x: number; n: number }) {
  if (!a.n || !b.n) return { diff: null, lo: null, hi: null, significant: false };
  const pa = a.x / a.n, pb = b.x / b.n;
  const se = Math.sqrt((pa * (1 - pa)) / a.n + (pb * (1 - pb)) / b.n);
  const diff = pa - pb, lo = diff - Z * se, hi = diff + Z * se;
  return { diff, lo, hi, significant: lo > 0 || hi < 0 };
}

export function meanCI(values: number[]) {
  const n = values.length;
  if (!n) return { mean: null, lo: null, hi: null, n, sd: null };
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const sd = n > 1 ? Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
  const half = Z * (sd / Math.sqrt(n));
  return { mean, lo: mean - half, hi: mean + half, n, sd };
}

export function diffMeans(a: number[], b: number[]) {
  const A = meanCI(a), B = meanCI(b);
  if (A.mean === null || B.mean === null) return { diff: null, lo: null, hi: null, significant: false };
  const se = Math.sqrt((A.sd! ** 2) / A.n + (B.sd! ** 2) / B.n);
  const diff = A.mean - B.mean, lo = diff - Z * se, hi = diff + Z * se;
  return { diff, lo, hi, significant: lo > 0 || hi < 0 };
}
