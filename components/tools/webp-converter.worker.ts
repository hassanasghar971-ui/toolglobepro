export {};

interface ConvertRequest {
  type: string;
  id: number;
  file: File;
  quality: number;
  maxDim: number;
  targetBytes: number;
}

const ctx = self as unknown as {
  postMessage: (message: unknown) => void;
  addEventListener: (type: string, handler: (event: MessageEvent) => void) => void;
};

const MAX_PIXELS = 100000000;
const KNOWN_CODES = ["NO_OFFSCREEN", "NO_WEBP", "TOO_BIG", "DECODE"];

const TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) === 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  TABLE.push(c >>> 0);
}

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = (TABLE[(c ^ (data[i] ?? 0)) & 255] ?? 0) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

async function decode(file: File) {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error("DECODE");
  }
}

async function encode(canvas: OffscreenCanvas, q: number) {
  const blob = await canvas.convertToBlob({ type: "image/webp", quality: q });
  if (blob.type !== "image/webp") throw new Error("NO_WEBP");
  return blob;
}

async function convert(req: ConvertRequest) {
  try {
    if (typeof OffscreenCanvas === "undefined") throw new Error("NO_OFFSCREEN");

    const bmp = await decode(req.file);
    const ow = bmp.width;
    const oh = bmp.height;
    if (ow * oh > MAX_PIXELS) {
      bmp.close();
      throw new Error("TOO_BIG");
    }

    let w = ow;
    let h = oh;
    if (req.maxDim > 0 && Math.max(w, h) > req.maxDim) {
      const s = req.maxDim / Math.max(w, h);
      w = Math.max(1, Math.round(w * s));
      h = Math.max(1, Math.round(h * s));
    }

    const canvas = new OffscreenCanvas(w, h);
    const g = canvas.getContext("2d");
    if (!g) {
      bmp.close();
      throw new Error("FAIL");
    }
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(bmp, 0, 0, w, h);
    bmp.close();

    let out: Blob;
    let usedQ = req.quality;
    let missed = false;

    if (req.targetBytes > 0) {
      const top = await encode(canvas, 0.95);
      if (top.size <= req.targetBytes) {
        out = top;
        usedQ = 0.95;
      } else {
        const floor = await encode(canvas, 0.02);
        out = floor;
        usedQ = 0.02;
        if (floor.size > req.targetBytes) {
          missed = true;
        } else {
          let lo = 0.02;
          let hi = 0.95;
          for (let i = 0; i < 7; i++) {
            const mid = (lo + hi) / 2;
            const t = await encode(canvas, mid);
            if (t.size <= req.targetBytes) {
              out = t;
              usedQ = mid;
              lo = mid;
            } else {
              hi = mid;
            }
          }
        }
      }
    } else {
      out = await encode(canvas, req.quality);
    }

    canvas.width = 1;
    canvas.height = 1;

    const bytes = new Uint8Array(await out.arrayBuffer());
    const crc = crc32(bytes);

    ctx.postMessage({
      type: "done",
      id: req.id,
      blob: out,
      w: w,
      h: h,
      ow: ow,
      oh: oh,
      crc: crc,
      q: usedQ,
      missed: missed,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "FAIL";
    const code = KNOWN_CODES.includes(msg) ? msg : "FAIL";
    ctx.postMessage({ type: "error", id: req.id, code: code });
  }
}

ctx.addEventListener("message", (ev) => {
  const req = ev.data as ConvertRequest;
  if (req.type === "convert") {
    void convert(req);
  }
});
