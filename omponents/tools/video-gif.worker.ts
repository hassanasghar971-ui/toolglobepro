import { FrameEncoder, gifHeader } from "../../lib/video-gif-engine";
import type { WorkerIn } from "../../lib/video-gif-engine";

const scope = self as unknown as {
  postMessage: (message: unknown, transfer: Transferable[]) => void;
  onmessage: (ev: MessageEvent) => void;
};

let encoder = new FrameEncoder(2, 2, 16, 0, false, 0);

function sendBytes(type: string, bytes: Uint8Array, frame: number) {
  const buffer = bytes.buffer as ArrayBuffer;
  scope.postMessage({ type, bytes: buffer, frame }, [buffer]);
}

scope.onmessage = (ev: MessageEvent) => {
  const d = ev.data as WorkerIn;
  try {
    if (d.type === "init") {
      const w = d.width ?? 2;
      const h = d.height ?? 2;
      encoder = new FrameEncoder(
        w,
        h,
        d.colors ?? 256,
        d.strength ?? 0,
        d.optimize === true,
        d.tolerance ?? 0
      );
      sendBytes("part", gifHeader(w, h, d.loops ?? 0), -1);
      return;
    }
    if (d.type === "frame" && d.pixels) {
      const bytes = encoder.encode(new Uint8Array(d.pixels), d.delay ?? 10);
      sendBytes("part", bytes, d.index ?? 0);
      return;
    }
    if (d.type === "finish") {
      sendBytes("done", new Uint8Array([0x3b]), -1);
    }
  } catch (err) {
    scope.postMessage(
      { type: "error", message: err instanceof Error ? err.message : "Encoding failed." },
      []
    );
  }
};
