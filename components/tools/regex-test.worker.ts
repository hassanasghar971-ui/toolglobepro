import { runRegex } from "../../lib/regex-tester-engine";
import type { RunRequest } from "../../lib/regex-tester-engine";

self.addEventListener("message", (event: MessageEvent) => {
  const request = event.data as RunRequest;
  const result = runRegex(request);
  (self as unknown as { postMessage: (message: unknown) => void }).postMessage(result);
});
