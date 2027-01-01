export const aspectRatioCalculatorTool = {
  slug: "aspect-ratio-calculator",
  name: "Aspect Ratio Calculator",
  h1: "Aspect Ratio Calculator: Resize, Crop and Print Size in Pixels",
  tagline: "Find any ratio, a matching size, a crop box, A4 in pixels or screen PPI.",
  metaTitle: "Free Aspect Ratio Calculator, No Sign-Up",
  metaDescription:
    "Free online aspect ratio calculator: find a ratio, resize keeping it, crop to 16:9, A4 size in pixels and screen PPI. No sign-up.",
  category: "unit-converters",
  icon: "refresh",
  keywords: [
    "aspect ratio calculator",
    "image aspect ratio",
    "16:9 calculator",
    "resize keeping aspect ratio",
    "crop to aspect ratio",
    "a4 size in pixels",
    "paper size in pixels",
    "ppi calculator",
  ],
  intro:
    "Free forever, no sign-up, and it all runs in your browser. Type a width and height to get the aspect ratio, find the matching height for a new width, work out the crop box for 16:9 or 9:16, turn A4 or Letter into pixels at any dpi, or find the PPI of a screen. The first example is already filled in, so you see a result straight away. The tool gives you numbers only; it never opens or changes your photos.",
  howTo: [
    "Open the Aspect ratio tab and type your width and height, or tap a quick size such as Full HD or Story. The ratio, decimal and closest common ratio appear at once.",
    "To resize without stretching, choose whether you know the new width or the new height and type it. The other side is worked out for you.",
    "For a crop, open Crop or pad, enter the photo size in whole pixels and pick a target ratio. You get the crop size and where it starts, plus the canvas size if you would rather add bars.",
    "For printing, open Paper and print. Pick a paper size and a dpi to get pixels, or type a photo size in pixels to see how large it can print.",
    "On Screen PPI, enter the diagonal and resolution. Use Copy results, Download .txt or Share to keep the numbers.",
  ],
  sections: [
    {
      heading: "Which ratio for which job",
      paragraphs: [
        "16:9 is the shape of most video, monitors and TVs. 4:3 and 3:2 are common for cameras and tablets, 1:1 is square, and 9:16 is the tall shape used by stories, reels and shorts. Portrait feed posts often use 4:5. Platforms change their rules from time to time, so check the current size before you export.",
        "The closest common ratio line tells you which of these your size is nearest to. If a size is 1.91 to 1, for example, the tool shows its exact ratio and tells you how far it is from the nearest common one.",
      ],
    },
    {
      heading: "Crop or add bars: what is the difference",
      paragraphs: [
        "Cropping trims the edges of a photo so it fits a ratio, and you lose some of the picture. Padding keeps the whole picture and adds bars, so the canvas gets bigger. The Crop or pad tab shows both, so you can choose the one that suits the photo.",
        "Both work in whole pixels. The crop is rounded down so it stays inside the photo, and the canvas is rounded up so the photo always fits.",
      ],
    },
    {
      heading: "Paper sizes, pixels and dpi",
      paragraphs: [
        "Pixels equal inches multiplied by dpi. A4 is 210 by 297 mm, which is 2480 by 3508 pixels at 300 dpi, 1240 by 1754 at 150 dpi and 794 by 1123 at 96 dpi. For photos, 300 dpi looks sharp, while 150 dpi is usually fine for a poster seen from a distance.",
        "Printers often leave margins, so the printable area is slightly smaller than the paper.",
      ],
    },
    {
      heading: "Worked examples",
      paragraphs: [
        "Resizing: a 1920 x 1080 image scaled to a width of 1280 gives a height of 720.",
        "Printing: a 3000 x 2400 pixel photo at 300 dpi prints at 10 x 8 inches.",
        "Cropping: a 4000 x 3000 photo cropped to 16:9 becomes 4000 x 2250.",
      ],
    },
    {
      heading: "What this calculator does not do",
      paragraphs: [
        "It does not open, resize, crop or upload pictures, and it does not measure your real screen. PPI is calculated from the numbers you type. To change a picture, use the Image Resizer or the Image Cropper.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I calculate an aspect ratio?",
      a: "Divide the width and the height by their greatest common divisor. For 1920 by 1080 both numbers divide by 120, which gives 16:9. Type your size in the Aspect ratio tab and the ratio appears at once.",
    },
    {
      q: "How do I find the new height when I change the width?",
      a: "Multiply the new width by the original height and divide by the original width. Resizing a 1920 by 1080 video to 1280 wide gives 720 high. The calculator does this and also shows a whole-pixel version.",
    },
    {
      q: "Which aspect ratio should I use for video and social posts?",
      a: "Standard video is 16:9, and stories, reels, shorts and vertical video use 9:16. Feed posts are often 1:1 or 4:5. Platforms update their rules, so treat these as common choices and check the current guidance.",
    },
    {
      q: "How many pixels is an A4 page?",
      a: "At 300 dpi, A4 is 2480 by 3508 pixels. At 150 dpi it is 1240 by 1754, at 96 dpi it is 794 by 1123 and at 72 dpi it is 595 by 842. The Paper and print tab shows all of these.",
    },
    {
      q: "What dpi do I need to print a photo?",
      a: "About 300 dpi looks sharp for photos. Around 150 dpi is usually fine for posters viewed from a distance. Divide the pixels by the dpi to get the print size in inches.",
    },
    {
      q: "How do I crop a photo to 16:9 without stretching it?",
      a: "Enter the photo size and pick 16:9 in the Crop or pad tab. You get the largest 16:9 crop that fits, and where it starts. A 4000 by 3000 photo becomes 4000 by 2250. Then apply the crop with an image cropper.",
    },
    {
      q: "How is the PPI of a screen calculated?",
      a: "Take the diagonal in pixels, which is the square root of width squared plus height squared, and divide it by the diagonal in inches. A 27-inch screen at 2560 by 1440 comes to about 109 PPI.",
    },
    {
      q: "Is my data uploaded or are my photos changed?",
      a: "No. Only the numbers you type are used, they are worked out in your browser and nothing is sent to a server. The tool never opens or edits an image. Your last values are remembered in this browser only.",
    },
  ],
  features: [
    "Aspect ratio from any width and height, with the closest common ratio",
    "New width or height that keeps the same shape",
    "Quick sizes for HD, Full HD, 4K, square, portrait and story",
    "Crop box and padded canvas for any target ratio",
    "Paper sizes from A0 to A7, Letter, Legal and photo sizes in pixels",
    "Pixels to print size with a print quality note",
    "Screen PPI, screen size and pixel size",
    "Copy each value, copy all, download a .txt or share",
    "Free, no sign-up, nothing leaves your browser",
  ],
  schemaType: "WebApplication",
  related: [
    "image-resizer",
    "image-cropper",
    "unit-converter",
    "shorts-tiktok-safe-zone-checker",
    "id-passport-photo-maker",
    "percentage-calculator",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default aspectRatioCalculatorTool;
