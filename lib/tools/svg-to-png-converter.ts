import type { ToolDefinition } from "@/lib/types";

export const svgToPngConverterTool: ToolDefinition = {
  slug: "svg-to-png-converter",
  name: "SVG to PNG, JPG & WebP Converter",
  h1: "Free SVG to PNG Converter: Also JPG and WebP",
  tagline:
    "Convert SVG files to PNG, JPG or WebP at any size, with transparent or solid backgrounds.",
  metaTitle: "Free SVG to PNG Online, No Sign-Up",
  metaDescription:
    "Free online SVG to PNG converter, no sign-up needed. Also exports JPG and WebP, with scale, size and background options. Runs in your browser, no upload.",
  category: "converters",
  icon: "refresh",
  keywords: [
    "svg to png",
    "convert svg to png online",
    "svg to png transparent background",
    "svg to png high resolution",
    "svg to jpg converter",
    "svg to webp",
    "batch svg to png converter",
    "svg to png no upload",
  ],
  intro:
    "This free SVG to PNG converter needs no sign-up and is free forever. Drop in one or many SVG files, pick PNG, JPG or WebP, choose a scale or an exact size, and download sharp images or a ZIP. Everything runs in your browser and nothing is uploaded.",
  howTo: [
    "Add your SVG files by dropping them on the box, choosing them from your device, or pasting SVG code.",
    "Pick the format you need: PNG, JPG or WebP.",
    "Choose the size: a scale from 1x to 4x, or an exact width or height in pixels.",
    "Set the background (transparent, white, black or a custom colour) and add padding if you want some.",
    "Check the previews, then download each image or press Download all to get one ZIP file.",
  ],
  sections: [
    {
      heading: "Convert SVG to PNG, JPG or WebP without uploading anything",
      paragraphs: [
        "SVG files are great for logos and icons because they stay sharp at any size, but plenty of places still want a normal image: social media uploads, email signatures, slide decks, app stores, marketplaces and older website editors. This tool turns an SVG into a PNG, JPG or WebP right in your browser. Add one file or fifty, pick a format and a size, and the converted images appear straight away.",
        "Your files never leave your device. The SVG is read by your browser, drawn onto a canvas at the final size and saved as an image. Nothing is uploaded, so unreleased logos, client artwork and internal diagrams stay private.",
      ],
    },
    {
      heading: "Choose the exact size you need",
      paragraphs: [
        "Most people need a bigger PNG than the default size of the SVG. Use Scale for quick 1x to 4x exports, or switch to Exact width or Exact height when a platform asks for a specific number of pixels, for example a 1024 pixel wide image for a store listing. The other side is worked out from the proportions of the SVG, so the picture is never stretched.",
        "Because the browser draws the vector directly at the output size, edges stay crisp instead of being enlarged from a small bitmap. To keep memory use safe on phones and laptops, each side is limited to 8192 pixels and the total to 24 megapixels. If you ask for more, the tool tells you instead of failing quietly.",
      ],
    },
    {
      heading: "Transparent, white, black or any colour behind your graphic",
      paragraphs: [
        "PNG and WebP can keep transparent areas, which is what you want for a logo that sits on a coloured page. JPG cannot store transparency, so the tool puts a solid background behind the artwork. It uses white unless you choose another colour. You can also pick white, black or a custom colour for PNG and WebP when the place you are uploading to does not support transparency.",
        "The padding option adds empty space around the image, which helps with app icons and profile pictures that get cropped into circles. For JPG and WebP, the quality slider trades file size for detail. PNG is lossless, so the slider is hidden for it.",
      ],
    },
    {
      heading: "A few things to know before you convert",
      paragraphs: [
        "SVG files that use text depend on fonts. When a browser draws an SVG as an image, it cannot load web fonts or other linked files, so text may appear in a fallback font. If the exact look matters, convert text to outlines in your design tool before exporting. For the same reason, pictures linked from a web address inside an SVG will not appear. Embed them in the file instead.",
        "Scripts inside an SVG never run here. Each file can be up to 20 MB and you can add up to 50 files at once. Download images one by one or as a single ZIP. Saving as WebP depends on your browser. If it is not supported, the tool says so and you can choose PNG instead.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my SVG file uploaded to a server?",
      a: "No. The file is read and converted by your own browser. Nothing is sent anywhere, which is why it is safe for private logos and client work.",
    },
    {
      q: "How do I get an SVG to PNG with a transparent background?",
      a: "Choose PNG as the format and leave the background on Transparent. Transparent areas of your SVG stay transparent in the PNG. WebP also supports transparency, but JPG does not.",
    },
    {
      q: "How can I make a higher resolution PNG from an SVG?",
      a: "Use Scale 3x or 4x, or choose Exact width and enter the pixel width you need. The SVG is drawn again at the new size, so the result is sharp rather than blurry. The limit is 8192 pixels per side.",
    },
    {
      q: "Why does the text in my PNG look different from the SVG?",
      a: "Browsers cannot load web fonts or linked files when they draw an SVG as an image, so text uses a font installed on your device. Convert the text to outlines (paths) in your design tool and export the SVG again.",
    },
    {
      q: "Can I convert many SVG files at once?",
      a: "Yes. Add up to 50 files, each up to 20 MB. Every file gets the same settings. When two or more files are ready, Download all gives you a single ZIP.",
    },
    {
      q: "Which is better for my SVG: PNG, JPG or WebP?",
      a: "PNG is the safe choice for logos and icons because it is lossless and keeps transparency. WebP is usually smaller and also keeps transparency. JPG suits photo-like artwork where transparency is not needed and a small file matters most.",
    },
    {
      q: "Why did my SVG fail to convert?",
      a: "The most common reasons are invalid code (a missing closing tag or an undeclared prefix such as xlink), a requested size that is too large, or a feature your browser cannot draw. The message under each file tells you which one it is.",
    },
    {
      q: "Does it work with SVG files that use images from the internet?",
      a: "No. Browsers do not load linked images when an SVG is drawn as an image. Embed the picture inside the SVG as a data URL, then convert it.",
    },
  ],
  features: [
    "PNG, JPG and WebP output from the same SVG",
    "Scale 1x to 4x, or an exact width or height",
    "Transparent, white, black or custom background",
    "Batch convert up to 50 files with a ZIP download",
    "Paste SVG code, copy the image or copy a data URL",
    "Runs in your browser, nothing is uploaded",
  ],
  schemaType: "WebApplication",
  maxFileMB: 20,
  related: ["image-format-converter", "image-to-webp-converter", "image-compressor"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default svgToPngConverterTool;
