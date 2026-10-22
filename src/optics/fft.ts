/** In-place radix-2 complex FFT. `sign` is -1 for forward, +1 for inverse (no 1/n scale). */

const scratchRe = new Map<number, Float64Array>();
const scratchIm = new Map<number, Float64Array>();

function scratch(n: number): [Float64Array, Float64Array] {
  let re = scratchRe.get(n);
  let im = scratchIm.get(n);
  if (!re || !im) {
    re = new Float64Array(n);
    im = new Float64Array(n);
    scratchRe.set(n, re);
    scratchIm.set(n, im);
  }
  return [re, im];
}

export function fft1d(re: Float64Array, im: Float64Array, sign: -1 | 1): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (sign * 2 * Math.PI) / len;
    const wLenRe = Math.cos(ang);
    const wLenIm = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k;
        const b = a + half;
        const vRe = re[b] * wRe - im[b] * wIm;
        const vIm = re[b] * wIm + im[b] * wRe;
        re[b] = re[a] - vRe;
        im[b] = im[a] - vIm;
        re[a] += vRe;
        im[a] += vIm;
        const nextRe = wRe * wLenRe - wIm * wLenIm;
        wIm = wRe * wLenIm + wIm * wLenRe;
        wRe = nextRe;
      }
    }
  }
}

/** 2D FFT. Inverse (`sign` +1) is scaled by 1/n², so it inverts the forward transform. */
export function fft2d(re: Float64Array, im: Float64Array, n: number, sign: -1 | 1): void {
  const [rowRe, rowIm] = scratch(n);
  for (let y = 0; y < n; y++) {
    const o = y * n;
    for (let x = 0; x < n; x++) {
      rowRe[x] = re[o + x];
      rowIm[x] = im[o + x];
    }
    fft1d(rowRe, rowIm, sign);
    for (let x = 0; x < n; x++) {
      re[o + x] = rowRe[x];
      im[o + x] = rowIm[x];
    }
  }
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      rowRe[y] = re[y * n + x];
      rowIm[y] = im[y * n + x];
    }
    fft1d(rowRe, rowIm, sign);
    for (let y = 0; y < n; y++) {
      re[y * n + x] = rowRe[y];
      im[y * n + x] = rowIm[y];
    }
  }
  if (sign === 1) {
    const inv = 1 / (n * n);
    for (let i = 0; i < re.length; i++) {
      re[i] *= inv;
      im[i] *= inv;
    }
  }
}
