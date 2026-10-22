import { buildAperture } from "../eye/mask.ts";
import { lcaShift, opticsOf, type Optics } from "../eye/optics.ts";
import { HOA_KEYS, sphereToC20, wavefrontUm, type Hoa } from "../eye/zernike.ts";
import type { EyeState } from "../state.ts";
import { fft2d } from "./fft.ts";

const R_REF = 3;
const INSET = 128;
const TH0 = (0.18 * Math.PI) / 180;

export type SourceImage = {
  n: number;
  rev: number;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
};

export type SimStats = {
  ok: boolean;
  eyeS: number;
  eyeC: number;
  eyeAxis: number;
  resS: number;
  resC: number;
  resAxis: number;
  strehl: number;
  rmsUm: number;
  accAmp: number;
  accUsed: number;
  stray: number;
  vitreous: number;
};

export type SimFrame = {
  sceneN: number;
  rgba: Uint8ClampedArray;
  pupil: Uint8ClampedArray;
  wave: Uint8ClampedArray;
  psf: Uint8ClampedArray;
  stats: SimStats;
};

type Plane = { re: Float64Array; im: Float64Array };

function plane(n: number): Plane {
  return { re: new Float64Array(n * n), im: new Float64Array(n * n) };
}

function srgb(c: number): number {
  const x = Math.max(0, Math.min(1, c));
  return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
}

function wavelengthTint(nm: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, (nm - 430) / 250));
  return [
    Math.max(0, Math.min(1, 1.55 * t - 0.15)),
    Math.max(0, Math.min(1, 1 - Math.abs(t - 0.42) * 2.15)),
    Math.max(0, Math.min(1, 1.25 - 1.7 * t)),
  ];
}

/** Half-width of the blur spot in scene pixels. Overestimates, so a wide kernel is not clipped. */
function blurRadiusPx(state: EyeState, optics: Optics, sceneN: number): number {
  const dScene = ((state.fov * Math.PI) / 180) / sceneN;
  const pupil = Math.max(0.001, state.pupilMm / 1000);
  const cylinder = Math.hypot(optics.resJ0, optics.resJ45);
  let hoa = Math.abs(optics.c40);
  for (const key of HOA_KEYS) hoa += Math.abs(optics.hoa[key]);
  let maxR = 0;
  for (const lambda of optics.lambdaNm) {
    const shift = state.flatWave ? 0 : lcaShift(lambda, state.lca, state.spectral);
    const power = Math.abs(optics.resM + shift) + cylinder;
    const geo = pupil * power;
    const airy = (2.44 * lambda * 1e-9) / pupil;
    const hoaRad = ((hoa * 1e-3) / 3) * 6;
    maxR = Math.max(maxR, (0.7 * (geo + airy + hoaRad)) / dScene + 4);
  }
  return maxR;
}

function down2(src: SourceImage): SourceImage {
  const n = src.n;
  const m = n >> 1;
  const pack = (ch: Float32Array): Float32Array => {
    const out = new Float32Array(m * m);
    for (let y = 0; y < m; y++) {
      const r0 = y * 2 * n;
      const r1 = r0 + n;
      const dst = y * m;
      for (let x = 0; x < m; x++) {
        const i = x * 2;
        out[dst + x] = 0.25 * (ch[r0 + i] + ch[r0 + i + 1] + ch[r1 + i] + ch[r1 + i + 1]);
      }
    }
    return out;
  };
  return { n: m, rev: src.rev, r: pack(src.r), g: pack(src.g), b: pack(src.b) };
}

function chooseOpt(pupilMm: number, absM: number, cap: number): { n: number; L: number } {
  const L = Math.max(8, pupilMm * 1.35);
  const blur = (pupilMm / 1000) * (Math.abs(absM) + 0.35);
  const need = Math.max(blur * 1.2, 0.01);
  const lambda = 0.00055;
  let n = 128;
  while (n < cap && (n * lambda) / L < need) n *= 2;
  return { n, L };
}

export class Engine {
  private fftN = 0;
  private optN = 0;
  private img: Plane[] = [];
  private imgRev = -1;
  private imgScene = -1;
  private imgReady = [false, false, false];
  private veil: Plane[] | null = null;
  private field = plane(1);
  private kernel = plane(1);
  private prod = plane(1);
  private intensity = new Float64Array(1);
  private stray = new Float64Array(1);
  private psfRGB = [new Float64Array(INSET * INSET), new Float64Array(INSET * INSET), new Float64Array(INSET * INSET)];

  private ensure(fftN: number, optN: number): void {
    if (this.fftN !== fftN) {
      this.fftN = fftN;
      this.img = [plane(fftN), plane(fftN), plane(fftN)];
      this.kernel = plane(fftN);
      this.prod = plane(fftN);
      this.stray = new Float64Array(fftN * fftN);
      this.imgRev = -1;
      this.imgScene = -1;
      this.imgReady = [false, false, false];
    }
    if (this.optN !== optN) {
      this.optN = optN;
      this.field = plane(optN);
      this.intensity = new Float64Array(optN * optN);
    }
  }

  private cacheImage(src: SourceImage, needed: boolean[]): void {
    const same = this.imgRev === src.rev && this.imgScene === src.n && this.fftN > 0;
    if (!same) this.imgReady = [false, false, false];
    const fftN = this.fftN;
    const sceneN = src.n;
    const channels = [src.r, src.g, src.b];
    for (let c = 0; c < 3; c++) {
      if (!needed[c] || this.imgReady[c]) continue;
      const planeC = this.img[c];
      planeC.re.fill(0);
      planeC.im.fill(0);
      const srcC = channels[c];
      for (let j = 0; j < sceneN; j++) {
        const row = j * fftN;
        const srow = j * sceneN;
        for (let i = 0; i < sceneN; i++) planeC.re[row + i] = srcC[srow + i];
      }
      fft2d(planeC.re, planeC.im, fftN, -1);
      this.imgReady[c] = true;
    }
    this.imgRev = src.rev;
    this.imgScene = src.n;
  }

  compute(state: EyeState, src: SourceImage): SimFrame {
    const optics = opticsOf(state);
    const radius = blurRadiusPx(state, optics, src.n);
    if (src.n > 512 && radius > 80) return this.compute(state, down2(src));
    const sceneN = src.n;
    const sharp = sceneN >= 256 && radius <= Math.min(80, sceneN / 10);
    const fftN = sharp ? sceneN : sceneN * 2;
    const cap = sceneN >= 256 ? 512 : 256;
    const opt = chooseOpt(state.pupilMm, optics.resM, cap);
    this.ensure(fftN, opt.n);

    const rgba = new Uint8ClampedArray(sceneN * sceneN * 4);
    const gain = Math.pow(2, state.exposure);
    if (!optics.ok) {
      this.paintSharp(src, rgba, optics, gain);
      return this.frame(sceneN, rgba, state, optics, 0, 0, opt);
    }

    const aperture = buildAperture(state, opt.n, opt.L);
    const open = this.fillField(state, aperture.mask, opt.n, opt.L, optics, optics.lambdaNm[1], 0, true);
    if (open.sum < 1) {
      this.paintSharp(src, rgba, optics, gain);
      return this.frame(sceneN, rgba, state, optics, 0, 0, opt);
    }
    fft2d(this.field.re, this.field.im, opt.n, -1);
    let peak0 = 0;
    for (let i = 0; i < this.field.re.length; i++) {
      const p = this.field.re[i] * this.field.re[i] + this.field.im[i] * this.field.im[i];
      if (p > peak0) peak0 = p;
    }

    const blurred: Float32Array[] = [new Float32Array(sceneN * sceneN), new Float32Array(sceneN * sceneN), new Float32Array(sceneN * sceneN)];
    const sources = [src.r, src.g, src.b];
    const dScene = ((state.fov * Math.PI) / 180) / sceneN;
    let strehl = 1;
    let rms = 0;
    let pending = -1;
    const flush = (through: number): void => {
      if (pending < 0) return;
      const needed = [false, false, false];
      for (let c = pending; c <= through; c++) needed[c] = true;
      this.cacheImage(src, needed);
      fft2d(this.kernel.re, this.kernel.im, fftN, -1);
      for (let c = pending; c <= through; c++) this.convolveChannel(c, sceneN, fftN, blurred[c]);
      pending = -1;
    };
    for (let c = 0; c < 3; c++) {
      const lambda = optics.lambdaNm[c];
      const reuse = c > 0 && lambda === optics.lambdaNm[c - 1];
      if (reuse) {
        this.psfRGB[c].set(this.psfRGB[c - 1]);
        if (pending < 0) blurred[c].set(blurred[c - 1]);
        continue;
      }
      flush(c - 1);
      const built = this.fillField(state, aperture.mask, opt.n, opt.L, optics, lambda, optics.c20, false);
      fft2d(this.field.re, this.field.im, opt.n, -1);
      let sumI = 0;
      let peak = 0;
      for (let i = 0; i < this.intensity.length; i++) {
        const p = this.field.re[i] * this.field.re[i] + this.field.im[i] * this.field.im[i];
        this.intensity[i] = p;
        sumI += p;
        if (p > peak) peak = p;
      }
      if (c === 1 || !state.spectral) {
        strehl = peak0 > 0 ? peak / peak0 : 0;
        rms = built.rms;
      }
      const focused = this.binKernel(opt.n, opt.L, sumI, lambda, dScene, fftN, optics.stray, !sharp);
      this.splatPsf(opt.n, c);
      if (!state.spectral) {
        this.psfRGB[1].set(this.psfRGB[0]);
        this.psfRGB[2].set(this.psfRGB[0]);
      }
      if (focused) {
        blurred[c].set(sources[c]);
        pending = -1;
        continue;
      }
      pending = c;
    }
    flush(2);
    if (sharp) this.mixVeil(blurred, sceneN, state.fov, optics.stray);

    const trans = optics.transmission;
    for (let p = 0; p < sceneN * sceneN; p++) {
      const o = p * 4;
      rgba[o] = Math.round(255 * srgb(blurred[0][p] * trans[0] * gain));
      rgba[o + 1] = Math.round(255 * srgb(blurred[1][p] * trans[1] * gain));
      rgba[o + 2] = Math.round(255 * srgb(blurred[2][p] * trans[2] * gain));
      rgba[o + 3] = 255;
    }
    return this.frame(sceneN, rgba, state, optics, strehl, rms, opt, aperture.mask);
  }

  private paintSharp(src: SourceImage, rgba: Uint8ClampedArray, optics: Optics, gain: number): void {
    const n = src.n;
    const ch = [src.r, src.g, src.b];
    for (let p = 0; p < n * n; p++) {
      const o = p * 4;
      for (let c = 0; c < 3; c++) rgba[o + c] = Math.round(255 * srgb(ch[c][p] * optics.transmission[c] * gain));
      rgba[o + 3] = 255;
    }
  }

  private fillField(
    state: EyeState,
    mask: Float32Array,
    n: number,
    windowMm: number,
    optics: Optics,
    lambdaNm: number,
    c20base: number,
    flat: boolean,
  ): { sum: number; rms: number } {
    const dx = windowMm / n;
    const lambdaUm = lambdaNm / 1000;
    const shift = flat || state.flatWave ? 0 : lcaShift(lambdaNm, state.lca, state.spectral);
    const c20 = (flat ? 0 : c20base) + (flat || state.flatWave ? 0 : sphereToC20(shift));
    const c22 = flat ? 0 : optics.c22;
    const c2m2 = flat ? 0 : optics.c2m2;
    const c40 = flat ? 0 : optics.c40;
    const hoa: Hoa = flat
      ? { defocus: 0, sph: 0, astig0: 0, astig45: 0, comaX: 0, comaY: 0, trefX: 0, trefY: 0 }
      : optics.hoa;
    let sum = 0;
    let sumW = 0;
    let sumW2 = 0;
    const re = this.field.re;
    const im = this.field.im;
    for (let j = 0; j < n; j++) {
      const y = (j + 0.5 - n / 2) * dx;
      for (let i = 0; i < n; i++) {
        const p = j * n + i;
        const m = mask[p];
        if (m <= 0) {
          re[p] = 0;
          im[p] = 0;
          continue;
        }
        const x = (i + 0.5 - n / 2) * dx;
        const rho = Math.hypot(x, y) / R_REF;
        const theta = Math.atan2(y, x);
        const w = wavefrontUm(rho, theta, hoa, c20, c22, c2m2, c40);
        const phase = (2 * Math.PI * w) / lambdaUm;
        re[p] = m * Math.cos(phase);
        im[p] = m * Math.sin(phase);
        sum += m;
        sumW += w * m;
        sumW2 += w * w * m;
      }
    }
    const mean = sum > 0 ? sumW / sum : 0;
    const rms = sum > 0 ? Math.sqrt(Math.max(0, sumW2 / sum - mean * mean)) : 0;
    return { sum, rms };
  }

  /** @returns true when the spot is a single pixel and the picture can be copied. */
  private binKernel(
    nOpt: number,
    windowMm: number,
    sumI: number,
    lambdaNm: number,
    dScene: number,
    fftN: number,
    stray: number,
    includeStray: boolean,
  ): boolean {
    const ker = this.kernel.re;
    ker.fill(0);
    this.kernel.im.fill(0);
    const dTheta = (lambdaNm * 1e-6) / windowMm;
    const half = fftN / 2;
    if (sumI > 0) {
      for (let oy = 0; oy < nOpt; oy++) {
        const fy = oy < nOpt / 2 ? oy : oy - nOpt;
        const sy = Math.round((-fy * dTheta) / dScene);
        if (Math.abs(sy) >= half) continue;
        for (let ox = 0; ox < nOpt; ox++) {
          const fx = ox < nOpt / 2 ? ox : ox - nOpt;
          const sx = Math.round((fx * dTheta) / dScene);
          if (Math.abs(sx) >= half) continue;
          const ix = (sx + fftN) % fftN;
          const iy = (sy + fftN) % fftN;
          ker[iy * fftN + ix] += this.intensity[oy * nOpt + ox] / sumI;
        }
      }
    }
    let diffSum = 0;
    for (let i = 0; i < ker.length; i++) diffSum += ker[i];
    if (!includeStray) {
      const keep = diffSum > 0 ? 1 / diffSum : 0;
      for (let i = 0; i < ker.length; i++) ker[i] *= keep;
      return ker[0] >= 0.985;
    }
    const strayA = this.stray;
    let straySum = 0;
    for (let j = 0; j < fftN; j++) {
      const sy = j < half ? j : j - fftN;
      for (let i = 0; i < fftN; i++) {
        const sx = i < half ? i : i - fftN;
        const th = Math.hypot(sx, sy) * dScene;
        const w = 1 / (th * th + TH0 * TH0);
        strayA[j * fftN + i] = w;
        straySum += w;
      }
    }
    const sigma = Math.max(0, Math.min(0.92, stray));
    const keep = diffSum > 0 ? (1 - sigma) / diffSum : 0;
    const scatter = straySum > 0 ? sigma / straySum : 0;
    for (let i = 0; i < ker.length; i++) ker[i] = ker[i] * keep + strayA[i] * scatter;
    return false;
  }

  /** Wide scatter, computed on a coarse grid and added back. The sharp core stays at full resolution. */
  private mixVeil(blurred: Float32Array[], sceneN: number, fovDeg: number, stray: number): void {
    const sigma = Math.max(0, Math.min(0.92, stray));
    if (sigma <= 0.001 || sceneN % 128 !== 0) return;
    const low = 128;
    const fftN = 256;
    if (!this.veil) this.veil = [plane(fftN), plane(fftN), plane(fftN)];
    const [img, ker, prod] = this.veil;
    const dScene = ((fovDeg * Math.PI) / 180) / low;
    const half = fftN / 2;
    ker.re.fill(0);
    ker.im.fill(0);
    let straySum = 0;
    for (let j = 0; j < fftN; j++) {
      const sy = j < half ? j : j - fftN;
      for (let i = 0; i < fftN; i++) {
        const sx = i < half ? i : i - fftN;
        const th = Math.hypot(sx, sy) * dScene;
        const w = 1 / (th * th + TH0 * TH0);
        ker.re[j * fftN + i] = w;
        straySum += w;
      }
    }
    const norm = straySum > 0 ? 1 / straySum : 0;
    for (let i = 0; i < ker.re.length; i++) ker.re[i] *= norm;
    fft2d(ker.re, ker.im, fftN, -1);

    const factor = sceneN / low;
    const inv = 1 / (factor * factor);
    const down = new Float32Array(low * low);
    const up = new Float32Array(sceneN * sceneN);
    for (let c = 0; c < 3; c++) {
      const src = blurred[c];
      for (let y = 0; y < low; y++) {
        const y0 = y * factor;
        for (let x = 0; x < low; x++) {
          let s = 0;
          const x0 = x * factor;
          for (let j = 0; j < factor; j++) {
            const row = (y0 + j) * sceneN + x0;
            for (let i = 0; i < factor; i++) s += src[row + i];
          }
          down[y * low + x] = s * inv;
        }
      }
      img.re.fill(0);
      img.im.fill(0);
      for (let j = 0; j < low; j++) {
        const row = j * fftN;
        const srow = j * low;
        for (let i = 0; i < low; i++) img.re[row + i] = down[srow + i];
      }
      fft2d(img.re, img.im, fftN, -1);
      const n2 = fftN * fftN;
      for (let i = 0; i < n2; i++) {
        const ar = img.re[i];
        const ai = img.im[i];
        const br = ker.re[i];
        const bi = ker.im[i];
        prod.re[i] = ar * br - ai * bi;
        prod.im[i] = ar * bi + ai * br;
      }
      fft2d(prod.re, prod.im, fftN, 1);
      for (let y = 0; y < sceneN; y++) {
        const gy = ((y + 0.5) * low) / sceneN - 0.5;
        const y0 = Math.max(0, Math.min(low - 1, Math.floor(gy)));
        const y1 = Math.min(low - 1, y0 + 1);
        const ty = Math.max(0, Math.min(1, gy - y0));
        const row = y * sceneN;
        for (let x = 0; x < sceneN; x++) {
          const gx = ((x + 0.5) * low) / sceneN - 0.5;
          const x0 = Math.max(0, Math.min(low - 1, Math.floor(gx)));
          const x1 = Math.min(low - 1, x0 + 1);
          const tx = Math.max(0, Math.min(1, gx - x0));
          const v00 = prod.re[y0 * fftN + x0];
          const v10 = prod.re[y0 * fftN + x1];
          const v01 = prod.re[y1 * fftN + x0];
          const v11 = prod.re[y1 * fftN + x1];
          up[row + x] = (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty;
        }
      }
      const keep = 1 - sigma;
      for (let p = 0; p < src.length; p++) src[p] = src[p] * keep + up[p] * sigma;
    }
  }

  private splatPsf(nOpt: number, channel: number): void {
    const dest = this.psfRGB[channel];
    dest.fill(0);
    let peak = 0;
    for (let i = 0; i < this.intensity.length; i++) if (this.intensity[i] > peak) peak = this.intensity[i];
    if (peak <= 0) return;
    for (let oy = 0; oy < nOpt; oy++) {
      const fy = oy < nOpt / 2 ? oy : oy - nOpt;
      const iy = Math.round((-fy / nOpt) * INSET + INSET / 2);
      if (iy < 0 || iy >= INSET) continue;
      for (let ox = 0; ox < nOpt; ox++) {
        const fx = ox < nOpt / 2 ? ox : ox - nOpt;
        const ix = Math.round((fx / nOpt) * INSET + INSET / 2);
        if (ix < 0 || ix >= INSET) continue;
        const v = this.intensity[oy * nOpt + ox] / peak;
        const p = iy * INSET + ix;
        if (v > dest[p]) dest[p] = v;
      }
    }
  }

  /** Kernel is already in the frequency domain. */
  private convolveChannel(c: number, sceneN: number, fftN: number, out: Float32Array): void {
    const img = this.img[c];
    const prod = this.prod;
    const n2 = fftN * fftN;
    for (let i = 0; i < n2; i++) {
      const ar = img.re[i];
      const ai = img.im[i];
      const br = this.kernel.re[i];
      const bi = this.kernel.im[i];
      prod.re[i] = ar * br - ai * bi;
      prod.im[i] = ar * bi + ai * br;
    }
    fft2d(prod.re, prod.im, fftN, 1);
    for (let j = 0; j < sceneN; j++) {
      const row = j * fftN;
      const dst = j * sceneN;
      for (let i = 0; i < sceneN; i++) out[dst + i] = prod.re[row + i];
    }
  }

  private frame(
    sceneN: number,
    rgba: Uint8ClampedArray,
    state: EyeState,
    optics: Optics,
    strehl: number,
    rmsUm: number,
    opt: { n: number; L: number },
    mask?: Float32Array,
  ): SimFrame {
    return {
      sceneN,
      rgba,
      pupil: this.packPupil(mask, opt.n),
      wave: this.packWave(state, optics, opt.n, opt.L, mask),
      psf: this.packPsf(state),
      stats: {
        ok: optics.ok,
        eyeS: optics.eyeS,
        eyeC: optics.eyeC,
        eyeAxis: optics.eyeAxis,
        resS: optics.resS,
        resC: optics.resC,
        resAxis: optics.resAxis,
        strehl,
        rmsUm,
        accAmp: optics.accAmp,
        accUsed: optics.accUsed,
        stray: optics.stray,
        vitreous: optics.vitreous,
      },
    };
  }

  private packPupil(mask: Float32Array | undefined, n: number): Uint8ClampedArray {
    const out = new Uint8ClampedArray(INSET * INSET * 4);
    if (!mask) return out;
    for (let j = 0; j < INSET; j++) {
      const sj = Math.min(n - 1, Math.floor(((INSET - 1 - j) + 0.5) * n / INSET));
      for (let i = 0; i < INSET; i++) {
        const si = Math.min(n - 1, Math.floor((i + 0.5) * n / INSET));
        const m = mask[sj * n + si];
        const g = Math.round(18 + m * 210);
        const o = (j * INSET + i) * 4;
        out[o] = Math.round(18 + m * 196);
        out[o + 1] = g;
        out[o + 2] = Math.round(20 + m * 170);
        out[o + 3] = 255;
      }
    }
    return out;
  }

  private packWave(state: EyeState, optics: Optics, n: number, windowMm: number, mask?: Float32Array): Uint8ClampedArray {
    const out = new Uint8ClampedArray(INSET * INSET * 4);
    const opd = new Float32Array(INSET * INSET);
    const cover = new Float32Array(INSET * INSET);
    const dx = windowMm / INSET;
    let weight = 0;
    let sum = 0;
    for (let j = 0; j < INSET; j++) {
      const y = ((INSET - 1 - j) + 0.5 - INSET / 2) * dx;
      for (let i = 0; i < INSET; i++) {
        const x = (i + 0.5 - INSET / 2) * dx;
        let m = 0;
        if (mask) {
          const si = Math.min(n - 1, Math.max(0, Math.floor(((x + windowMm / 2) / windowMm) * n)));
          const sj = Math.min(n - 1, Math.max(0, Math.floor(((y + windowMm / 2) / windowMm) * n)));
          m = mask[sj * n + si];
        }
        const p = j * INSET + i;
        cover[p] = m;
        if (m < 0.04) continue;
        const w = wavefrontUm(
          Math.hypot(x, y) / R_REF,
          Math.atan2(y, x),
          optics.hoa,
          optics.c20 + (state.flatWave ? 0 : sphereToC20(lcaShift(555, state.lca, false))),
          optics.c22,
          optics.c2m2,
          optics.c40,
        );
        opd[p] = w;
        sum += w * m;
        weight += m;
      }
    }
    const mean = weight > 0 ? sum / weight : 0;
    let maxAbs = 0;
    for (let p = 0; p < cover.length; p++) {
      if (cover[p] < 0.04) continue;
      opd[p] -= mean;
      maxAbs = Math.max(maxAbs, Math.abs(opd[p]));
    }
    const scale = Math.max(0.25, maxAbs);
    for (let p = 0; p < cover.length; p++) {
      const o = p * 4;
      if (cover[p] < 0.04) {
        out[o] = 14;
        out[o + 1] = 18;
        out[o + 2] = 17;
        out[o + 3] = 255;
        continue;
      }
      const t = Math.max(-1, Math.min(1, opd[p] / scale));
      const [r, g, b] = t >= 0 ? mix([26, 36, 34], [184, 67, 31], t) : mix([26, 36, 34], [28, 112, 122], -t);
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = 255;
    }
    return out;
  }

  private packPsf(state: EyeState): Uint8ClampedArray {
    const out = new Uint8ClampedArray(INSET * INSET * 4);
    const tint = state.spectral ? null : wavelengthTint(state.lambda);
    for (let p = 0; p < INSET * INSET; p++) {
      let r = this.psfRGB[0][p];
      let g = this.psfRGB[1][p];
      let b = this.psfRGB[2][p];
      if (state.psfLog) {
        r = Math.log1p(r * 36) / Math.log1p(36);
        g = Math.log1p(g * 36) / Math.log1p(36);
        b = Math.log1p(b * 36) / Math.log1p(36);
      }
      if (tint) {
        const v = Math.max(r, g, b);
        r = v * tint[0];
        g = v * tint[1];
        b = v * tint[2];
      }
      const o = p * 4;
      out[o] = Math.round(Math.max(0, Math.min(1, r)) * 255);
      out[o + 1] = Math.round(Math.max(0, Math.min(1, g)) * 255);
      out[o + 2] = Math.round(Math.max(0, Math.min(1, b)) * 255);
      out[o + 3] = 255;
    }
    return out;
  }
}

function mix(a: number[], b: number[], t: number): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}
