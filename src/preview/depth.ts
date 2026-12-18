import { publicFile } from "../public-url.ts";

export type DepthMap = { width: number; height: number; pixels: Uint8ClampedArray };

function canvas(width: number, height: number) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  return el.getContext("2d")!;
}

export async function estimateDepth(image: HTMLImageElement, signal: AbortSignal): Promise<DepthMap> {
  await image.decode();
  signal.throwIfAborted();
  const { naturalWidth: w, naturalHeight: h } = image;
  // Bound memory even for panoramas. The network uses 14 × 14 patches.
  const scale = 518 / Math.max(w, h);
  const dimension = (n: number) => 14 * Math.max(1, Math.round(n * scale / 14));
  const width = dimension(w), height = dimension(h);
  const ctx = canvas(width, height);
  ctx.fillStyle = "#212636";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const frame = ctx.getImageData(0, 0, width, height);

  // A single-use worker releases the model and its WASM heap after inference.
  const worker = new Worker(new URL("./depth.worker.ts", import.meta.url), { type: "module" });
  try {
    return await new Promise<DepthMap>((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      worker.onerror = event => reject(new Error(event.message));
      worker.onmessage = ({ data }: MessageEvent<Uint8ClampedArray | null>) => {
        if (data?.length === width * height) resolve({ width, height, pixels: data });
        else reject(new Error("Depth estimation failed"));
      };
      worker.postMessage(frame, [frame.data.buffer]);
    });
  } finally {
    worker.terminate();
  }
}

export async function loadDepth(scene: string): Promise<DepthMap> {
  const map = new Image();
  map.src = publicFile(`depth/${scene}.png`);
  await map.decode();
  const { naturalWidth: width, naturalHeight: height } = map;
  const ctx = canvas(width, height);
  ctx.drawImage(map, 0, 0);
  const rgba = ctx.getImageData(0, 0, width, height).data;
  const pixels = new Uint8ClampedArray(width * height);
  for (let i = 0; i < pixels.length; i++) pixels[i] = rgba[i * 4];
  return { width, height, pixels };
}

export function drawDepthMap(target: HTMLCanvasElement, { width, height, pixels }: DepthMap) {
  target.width = width;
  target.height = height;
  const ctx = target.getContext("2d")!;
  const image = ctx.createImageData(width, height);
  for (let i = 0; i < pixels.length; i++) {
    const offset = 4 * i;
    image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = pixels[i];
    image.data[offset + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

// Crossfade through sharp, lightly blurred and strongly blurred copies.
// Only the two masks change with depth. The slider changes blur radii alone.
export function depthMasks({ width, height, pixels }: DepthMap, reading: boolean) {
  const ctx = canvas(width, height);
  const mask = ctx.createImageData(width, height);
  function layer(myopia: boolean, start: number, end: number) {
    for (let i = 0; i < pixels.length; i++) {
      const relative = pixels[i] / 255;
      // The book and its surroundings are all within reading distance.
      const proximity = reading ? 0.72 + 0.28 * relative : relative;
      const defocus = myopia ? 1 - proximity : proximity;
      mask.data[i * 4 + 3] = 255 * (defocus - start) / (end - start);
    }
    ctx.putImageData(mask, 0, 0);
    return `url("${ctx.canvas.toDataURL()}")`;
  }
  function pair(myopia: boolean) {
    return { soft: layer(myopia, 0.12, 0.5), strong: layer(myopia, 0.5, 1) };
  }
  return { myopia: pair(true), hyperopia: pair(false) };
}
