import { Engine, type SourceImage } from "../optics/simulate.ts";
import type { EyeState } from "../state.ts";

const engine = new Engine();

export type ComputeRequest = {
  type: "compute";
  seq: number;
  state: EyeState;
  source: SourceImage;
};

self.onmessage = (event: MessageEvent<ComputeRequest>) => {
  const msg = event.data;
  if (msg.type !== "compute") return;
  const frame = engine.compute(msg.state, msg.source);
  self.postMessage({ type: "frame", seq: msg.seq, frame }, { transfer: [frame.rgba.buffer, frame.pupil.buffer, frame.wave.buffer, frame.psf.buffer] });
};
