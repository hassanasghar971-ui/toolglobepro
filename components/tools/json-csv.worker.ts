import { convertJson } from "../../lib/json-csv-engine";
import type { JsonCsvSettings } from "../../lib/json-csv-engine";

interface ConvertRequest {
  type: string;
  text: string;
  file?: File;
  settings: JsonCsvSettings;
}

const ctx = self as unknown as {
  postMessage: (message: unknown) => void;
  addEventListener: (type: string, handler: (event: MessageEvent) => void) => void;
};

async function run(req: ConvertRequest) {
  try {
    const text = req.file ? await req.file.text() : req.text;
    const result = convertJson(text, req.settings);
    ctx.postMessage({ type: "done", result: result });
  } catch (e) {
    const raw = e instanceof Error ? e.message : "";
    const memory = raw.includes("string length") || raw.includes("memory");
    const message = memory
      ? "The browser ran out of memory. Try a smaller file or turn off Flatten."
      : "Conversion failed. The file may not be valid JSON.";
    ctx.postMessage({ type: "error", message: message });
  }
}

ctx.addEventListener("message", (ev) => {
  const req = ev.data as ConvertRequest;
  if (req.type === "convert") {
    void run(req);
  }
});
