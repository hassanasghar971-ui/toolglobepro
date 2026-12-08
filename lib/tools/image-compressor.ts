import type { ToolDefinition } from "@/lib/types";

export const imageCompressorTool: ToolDefinition = {
  slug: "image-compressor",
  name: "Image Compressor",
  h1: "Free Image Compressor Online: JPG, PNG and WebP",
  tagline: "Shrink photos and screenshots in your browser, with batch ZIP download and no upload.",
  metaTitle: "Free Image Compressor Online, No Sign-Up",
  metaDescription:
    "Free online image compressor for JPG, PNG and WebP. Resize, convert to WebP and batch download a ZIP. No sign-up, nothing is uploaded.",
  category: "image-tools",
  icon: "sparkles",
  keywords: [
    "image compressor",
    "compress jpg",
    "compress png",
    "compress image online",
    "reduce image size",
    "batch image compressor",
    "resize image",
    "optimize images for web",
    "reduce photo size for email",
  ],
  intro:
    "Big photos slow down web pages, get rejected by email and eat through mobile data. This free image compressor shrinks JPG, PNG and WebP files right in your browser, so a 6 MB camera shot can become a few hundred KB and still look sharp on screen. It is free forever, with no sign-up and no watermark, and nothing is uploaded.",
  howTo: [
    "Add your images by dragging them onto the drop area, or tap it to pick files from your device. You can add many at once.",
    "Choose the output format: keep the original type, or switch to WebP, JPEG or PNG.",
    "Set the quality. Around 75 to 85 percent suits most photos on websites.",
    "Optionally set a maximum width, such as 1920 px for banners or 1280 px for blog images.",
    "Start the compression and watch the progress for each file. You can cancel at any time.",
    "Download the results one by one, or as a single ZIP.",
  ],
  sections: [
    {
      heading: "What the Image Compressor does",
      paragraphs: [
        "Large photos slow down pages, clog email attachments and eat through mobile data. This tool shrinks JPEG, PNG, WebP, GIF, BMP and AVIF files right inside your browser, so a 6 MB camera shot can become a 400 KB picture that still looks great on screen. Drop in one image or a few hundred, pick a quality level, and download the results one by one or as a single ZIP.",
        "Nothing is uploaded. The decoding, resizing and re-encoding all happen on your own device, using the same image engine your browser uses to display pictures. That means no waiting in a server queue, no file-size paywall and no copy of your photos sitting on somebody else's disk. Individual files can be as large as 600 MB, as long as your device has enough memory to decode them.",
      ],
    },
    {
      heading: "How the compression works",
      paragraphs: [
        "JPEG and WebP are lossy formats: they save space by discarding detail your eyes are unlikely to notice. The quality slider controls how aggressively that happens. At 80 percent most photos are visually indistinguishable from the original, yet the file is often a third of the size or smaller. Drop to 60 percent and you will start to see softness in gradients and skies, which is fine for thumbnails but not for hero images.",
        "PNG is different. It is lossless, so there is no quality dial and the pixels must come back exactly as they went in. If a PNG is really a photograph, converting it to WebP or JPEG is the biggest saving available. If it is a logo or screenshot with flat colours and sharp text, keep it as PNG and shrink the dimensions instead. When re-encoding would make a file larger, the tool keeps your original and tells you so.",
      ],
    },
    {
      heading: "Choosing size and quality",
      paragraphs: [
        "Dimensions matter more than most people realise. A 4000-pixel-wide photo shown in an 800-pixel column is carrying twenty-five times more pixels than anyone will ever see. Use the maximum width option to scale the longest edge down: 1920 px suits full-width banners, 1280 px suits blog images and 800 px suits thumbnails. The tool never enlarges an image, so small files stay untouched.",
        "Some quick starting points: 75 to 85 percent quality for photographs on websites, 60 to 70 percent for email attachments, and WebP whenever the destination supports it. WebP is typically 25 to 35 percent smaller than JPEG at similar quality, and every current browser can display it. If you convert a transparent PNG to JPEG, pick a background colour first, because JPEG cannot store transparency.",
      ],
    },
    {
      heading: "Privacy, speed and limits",
      paragraphs: [
        "The work happens in a background Web Worker, so the page stays responsive while images are processed. A progress bar shows each file's current stage, and you can cancel at any time. Metadata such as GPS location and camera model is not copied into the output, which is a handy side effect when you share photos publicly.",
        "A few limits are worth knowing. Animated GIFs keep only their first frame. Images above roughly 120 megapixels are refused because browsers cannot safely allocate a canvas that large. HEIC files from iPhones are not supported by most desktop browsers, so export them as JPEG first. Phones have less memory than computers, so if a batch is large, process it in smaller groups.",
      ],
    },
  ],
  faqs: [
    {
      q: "Are my images uploaded to a server?",
      a: "No. Every step, from decoding to resizing to compressing, runs inside your browser. The images never leave your device, and closing the tab discards everything.",
    },
    {
      q: "How much can I compress an image without visible quality loss?",
      a: "For photos, 75 to 85 percent quality usually cuts the file size by 50 to 80 percent with no difference you can see at normal viewing size. Combine that with a sensible maximum width, such as 1920 px, for even bigger savings.",
    },
    {
      q: "Why did my PNG barely shrink, or stay the same?",
      a: "PNG is lossless, so the quality slider cannot reduce it. Lower the maximum width, or convert photographic PNGs to WebP or JPEG. When re-encoding would not help, the tool keeps your original file rather than hand you a larger one.",
    },
    {
      q: "Does the compressor remove EXIF data and GPS location?",
      a: "Yes. Images are redrawn and re-encoded, so camera details and GPS coordinates are not carried over. The picture is rotated to match its original orientation first, so photos do not turn sideways.",
    },
    {
      q: "What is the maximum file size and how many files can I add?",
      a: "Each file can be up to 600 MB and you can queue up to 200 files at once. Very large images also depend on your device's memory, and anything above about 120 megapixels is refused to avoid crashes. Phones usually hit their memory limit sooner than computers.",
    },
    {
      q: "Can I convert images to WebP or JPEG while compressing?",
      a: "Yes. Choose WebP, JPEG or PNG as the output format, or leave it on Keep original type. If your browser cannot encode WebP, the tool falls back to JPEG automatically and tells you.",
    },
    {
      q: "Which quality should I pick for an email attachment?",
      a: "Try 60 to 70 percent together with a maximum width of about 1280 px. That usually brings a phone photo well under typical email size limits while staying readable on screen.",
    },
  ],
  features: [
    "Compresses JPG, PNG and WebP in your browser",
    "Reads GIF, BMP and AVIF where the browser supports them",
    "Quality slider and maximum width, with no upscaling",
    "Convert to WebP, JPEG or PNG while compressing",
    "Keeps your original if re-encoding would make the file larger",
    "Batch processing with progress and cancel",
    "Download single files or one ZIP",
    "Background worker keeps the page responsive",
    "No upload, no sign-up and no watermark",
    "Drops camera and GPS metadata from the output",
  ],
  schemaType: "WebApplication",
  maxFileMB: 600,
  related: [
    "image-resizer",
    "image-format-converter",
    "image-cropper",
    "image-to-webp-converter",
    "image-metadata-remover",
    "id-passport-photo-maker",
  ],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default imageCompressorTool;
