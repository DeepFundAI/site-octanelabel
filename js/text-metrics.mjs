// Exact Adobe Type 1 Helvetica / Helvetica-Bold AFM widths (1/1000 em) & strict no-chop word wrap
export const HELVETICA_CAP_RATIO = 0.718;
export const PT_PER_IN = 72;

const W_REG = {
  ' ': 278, '\u00a0': 278, '!': 278, '"': 355, '#': 556, '$': 556, '%': 889, '&': 667, "'": 191,
  '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278,
  ':': 278, ';': 278, '<': 584, '=': 584, '>': 584, '?': 556, '@': 1015,
  A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500,
  K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611,
  U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, '[': 278, '\\': 278, ']': 278, '_': 556,
  a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222,
  k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278,
  u: 556, v: 500, w: 722, x: 500, y: 500, z: 500,
  '\u00a7': 556, '\u00b0': 400, '\u2022': 350, '\u2013': 556, '\u2014': 1000,
  '\u00d7': 584, '\u00ae': 737, '\u2122': 1000, '\u00b7': 278, '\u2019': 222
};

const W_BOLD = {
  ' ': 278, '\u00a0': 278, '!': 333, '"': 474, '#': 556, '$': 556, '%': 889, '&': 722, "'": 238,
  '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278,
  ':': 333, ';': 333, '<': 584, '=': 584, '>': 584, '?': 611, '@': 975,
  A: 722, B: 722, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 556,
  K: 722, L: 611, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611,
  U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, '[': 333, '\\': 278, ']': 333, '_': 556,
  a: 556, b: 611, c: 556, d: 611, e: 556, f: 333, g: 611, h: 611, i: 278, j: 278,
  k: 556, l: 278, m: 889, n: 611, o: 611, p: 611, q: 611, r: 389, s: 556, t: 333,
  u: 611, v: 556, w: 778, x: 556, y: 556, z: 500,
  '\u00a7': 556, '\u00b0': 400, '\u2022': 350, '\u2013': 556, '\u2014': 1000,
  '\u00d7': 584, '\u00ae': 737, '\u2122': 1000, '\u00b7': 278, '\u2019': 278
};

function charWidth1000(ch, bold) {
  if (ch >= '0' && ch <= '9') return 556;
  const tbl = bold ? W_BOLD : W_REG;
  if (Object.prototype.hasOwnProperty.call(tbl, ch)) return tbl[ch];
  return bold ? 611 : 556;
}

export function measureTextPt(str, fs, bold = false, scaleX = 1.0) {
  let sum = 0;
  for (const ch of String(str || '')) sum += charWidth1000(ch, bold);
  return (sum / 1000) * fs * scaleX * 1.022;
}

export function fitFontSizeSingleLine(text, maxW, maxFs, minFs, bold = true) {
  const wAtMax = measureTextPt(text, maxFs, bold, 1.0);
  if (wAtMax <= maxW) return { ok: true, fs: maxFs, fitted: false, widthPt: wAtMax };
  const exactFs = Math.floor((maxFs * (maxW / wAtMax)) * 10) / 10;
  if (exactFs < minFs) {
    return { ok: false, fs: exactFs, fitted: true, widthPt: measureTextPt(text, minFs, bold, 1.0) };
  }
  return { ok: true, fs: exactFs, fitted: true, widthPt: measureTextPt(text, exactFs, bold, 1.0) };
}

export function wrapTextStrict(text, maxW, fs, bold = false) {
  const words = String(text || '').trim().split(/[ \t\r\n]+/).filter(Boolean);
  if (words.length === 0) return { ok: true, lines: [], overflowToken: '' };
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (measureTextPt(w, fs, bold, 1.0) > maxW) {
      return { ok: false, lines, overflowToken: w };
    }
    const cand = cur ? `${cur} ${w}` : w;
    if (!cur || measureTextPt(cand, fs, bold, 1.0) <= maxW) {
      cur = cand;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return { ok: true, lines, overflowToken: '' };
}
