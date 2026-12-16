import { env, InferenceSession, Tensor } from "onnxruntime-web/wasm";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { publicFile } from "../public-url.ts";

env.wasm.numThreads = 1;
env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href };

// DPT preprocessing, RGB channels in separate planes.
function input({ data, width, height }: ImageData) {
  const size = width * height;
  const rgb = new Float32Array(3 * size);
  for (let i = 0; i < size; i++) {
    rgb[i] = (data[4 * i] / 255 - 0.485) / 0.229;
    rgb[i + size] = (data[4 * i + 1] / 255 - 0.456) / 0.224;
    rgb[i + 2 * size] = (data[4 * i + 2] / 255 - 0.406) / 0.225;
  }
  return new Tensor("float32", rgb, [1, 3, height, width]);
}

// Larger relative disparity means closer. Exclude outliers at either end.
function normalize(raw: Float32Array) {
  const sorted = raw.slice().sort();
  const far = sorted[Math.floor(raw.length * 0.02)];
  const near = sorted[Math.floor(raw.length * 0.98)];
  if (!(near > far)) throw new Error("No usable depth range");
  return Uint8ClampedArray.from(raw, value => 255 * (value - far) / (near - far));
}

self.onmessage = async ({ data }: MessageEvent<ImageData>) => {
  try {
    const session = await InferenceSession.create(publicFile("models/depth-anything-v2-small-q8.onnx"), {
      executionProviders: ["wasm"],
    });
    const { predicted_depth } = await session.run({ pixel_values: input(data) });
    const pixels = normalize(predicted_depth.data as Float32Array);
    self.postMessage(pixels, { transfer: [pixels.buffer] });
  } catch (error) {
    console.warn("Depth estimation failed", error);
    self.postMessage(null);
  }
};
