export const imageResizerTool = {
  slug: "image-resizer",
  name: "Image Resizer",
  h1: "Free Online Image Resizer: No Watermark, No Sign-Up",
  tagline:
    "Resize photos by pixels, percent or social media size, or shrink them under a KB limit, right on your phone.",
  metaTitle: "Free Image Resizer Online, No Sign-Up",
  metaDescription:
    "Resize photos by pixels, percent or social media size. Free online image resizer, no sign-up, no watermark. Runs in your browser, nothing uploaded.",
  category: "image-tools",
  icon: "sparkles",
  keywords: [
    "image resizer",
    "resize image online",
    "resize image to 50kb",
    "resize photo for instagram",
    "resize image in pixels",
    "bulk image resizer",
    "resize image without losing quality",
    "youtube thumbnail size",
    "passport photo size resizer",
    "free image resizer no watermark",
  ],
  intro:
    "Pick a photo, choose a size, and get a resized copy in seconds. You can set exact pixels, scale by percent, use a ready-made size for Instagram, YouTube or WhatsApp, or shrink the file under a limit like 50 KB. It is free forever, has no watermark and needs no sign-up. Everything happens in your browser, so your photos never leave your phone.",
  howTo: [
    "Tap Add photos, take a new photo, paste a screenshot, or drop files onto the page. You can add up to 50.",
    "Choose how to size them: Pixels, Percent or Presets. The line below shows the exact output size for your first photo.",
    "If you need a small file, pick JPG or WebP and tap a target such as Under 100 KB.",
    "Optionally rotate, flip, or choose a background colour for padding.",
    "Tap Resize. Use Preview to compare the new photo with the original.",
    "Download one photo, Download all as a ZIP, download each file, or Share straight from your phone.",
  ],
  features: [
    "Resize by exact pixels, percent, or ready-made social media sizes",
    "Keeps proportions, or fills, crops or pads to an exact size",
    "Target file size such as under 50 KB or 100 KB for JPG and WebP",
    "Up to 50 photos at once, with ZIP download",
    "Rotate, flip and choose a background colour",
    "Preview against the original before you download",
    "Add photos, take a photo, or paste an image",
    "Share button where your phone supports it",
    "Free forever, no watermark, no sign-up, runs in your browser",
  ],
  sections: [
    {
      heading: "Three ways to choose a size",
      paragraphs: [
        "Pixels is for when you know the number: a form that wants 800 pixels wide, a website banner, or a print order. Set the width or the height and the other side follows, so nothing looks squashed. Choose Exact size when every photo must be identical, and decide whether to crop the edges or add padding.",
        "Percent is the quick option when you just want everything smaller, like 50 percent for email. Presets are for social media and documents, with sizes for Instagram posts and stories, YouTube thumbnails, WhatsApp profile pictures, link previews, passport photos and A4 pages.",
      ],
    },
    {
      heading: "Resizing to a file size in KB",
      paragraphs: [
        "Many upload forms ask for a photo under 100 KB or 200 KB. Choose JPG or WebP, tap a target, and the tool tries different quality levels until the file fits. If your photo is very large, the best option is often to reduce the pixels as well, because a 4000 pixel photo may not squeeze under a tiny limit without looking rough.",
        "When a target cannot be reached, the page tells you the closest size it managed, so you know to pick smaller dimensions rather than guess. PNG is lossless, so the size target does not apply to it.",
      ],
    },
    {
      heading: "Resizing versus compressing",
      paragraphs: [
        "Resizing changes the width and height of a photo. Compressing changes how much detail is kept without changing the dimensions. A phone photo of 12 megapixels is rarely needed at full size on a screen, so resizing is usually the biggest saving. If you only want a lighter file at the same dimensions, the Image Compressor is the better fit.",
        "For the sharpest result, resize once from the original. Making a photo smaller and then enlarging it again cannot bring the detail back.",
      ],
    },
    {
      heading: "Working with many photos",
      paragraphs: [
        "Add a batch and every photo gets the same settings. In Pixels mode with Set width, each photo keeps its own shape, so a mix of portrait and landscape photos all end up the right width. The results list shows the before and after size of each file, and the ZIP download saves them together.",
        "Photos are processed one after another so a phone does not run out of memory, and you can cancel at any point. Everything stays in your browser, and only your settings are remembered on your device.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I resize an image without losing quality?",
      a: "Resize once from the original, and avoid making a photo bigger than it is. Shrinking keeps a photo sharp, while enlarging cannot add detail. Turn on Never make a photo bigger to be safe, and keep JPG quality at 85 percent or higher.",
    },
    {
      q: "How do I resize an image to 50 KB or 100 KB?",
      a: "Choose JPG or WebP, then tap Under 50 KB or Under 100 KB, or type your own limit. The tool adjusts quality until the file fits. For very large photos, also reduce the pixel size so the limit can be met without a rough look.",
    },
    {
      q: "What size should I use for Instagram, YouTube or WhatsApp?",
      a: "Open Presets. It has an Instagram post at 1080 by 1080, a story at 1080 by 1920, a YouTube thumbnail at 1280 by 720 and a WhatsApp profile picture at 500 by 500, among others. Platforms can change their recommendations, so check the current guidance if a size matters.",
    },
    {
      q: "Is this image resizer free, with no watermark or sign-up?",
      a: "Yes. It is free forever, with no watermark, no account and no limit on how often you use it. It runs in your browser, so your photos are not uploaded.",
    },
    {
      q: "Can I resize many photos at once?",
      a: "Yes, up to 50 photos in one go, with each file up to 50 MB and about 300 MB in total. Download them together as a ZIP, or one by one.",
    },
    {
      q: "Which image formats work?",
      a: "JPG, PNG, WebP, GIF, BMP and AVIF. Animated GIFs keep only the first frame. SVG is not supported, and HEIC photos only open in browsers that can read them, so save HEIC as JPG first if you get an error.",
    },
    {
      q: "What is the difference between resizing and compressing?",
      a: "Resizing changes the pixel dimensions. Compressing reduces file size by lowering detail without changing the dimensions. Use the Image Compressor if you only want a lighter file at the same size.",
    },
    {
      q: "Why did my phone show an error on a big photo?",
      a: "Very large photos need a lot of memory to open. Phones often run out before the tool's own limit. Try a smaller photo, or resize on a computer for very large images.",
    },
  ],
  schemaType: "WebApplication",
  related: [
    "image-compressor",
    "image-format-converter",
    "id-passport-photo-maker",
    "image-metadata-remover",
  ],
  datePublished: "2026-11-28",
  dateModified: "2026-11-28",
};

export default imageResizerTool;
