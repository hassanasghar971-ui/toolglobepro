import { runLineTools } from "../../lib/line-tools-engine";
import type { LineRequest } from "../../lib/line-tools-engine";

self.onmessage = (event: MessageEvent) => {
  const req = event.data as LineRequest;
  const result = runLineTools(req);
  (self as unknown as { postMessage: (message: unknown) => void }).postMessage(result);
};
