const NAMES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

/** 1234 -> "1.23K", 12.4e6 -> "12.4M". Whole numbers below 1000, three significant digits above, e-notation past Dc. */
export function fmt(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '0';
  if (n < 1000) return String(Math.floor(n));
  const i = Math.floor(Math.log10(n) / 3);
  if (i >= NAMES.length) return n.toExponential(2).replace('+', '');
  const v = n / 1000 ** i;
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)) + NAMES[i];
}

/** 3725000 ms -> "1h 2m", 40000 -> "40s". */
export function fmtDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/** Per-second rate: small rates keep a decimal. */
export const fmtRate = (n: number) => (n < 10 ? n.toFixed(1) : fmt(n)) + '/s';
