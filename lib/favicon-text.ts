export const SOURCE_TEXT: { [key: string]: string } = {
  image: "Image",
  text: "Letter or emoji",
};

export const SHAPE_TEXT: { [key: string]: string } = {
  square: "Square",
  rounded: "Rounded",
  circle: "Circle",
};

export const FIT_TEXT: { [key: string]: string } = {
  contain: "Fit inside",
  cover: "Fill and crop",
};

export const FONT_TEXT: { [key: string]: string } = {
  sans: "Sans",
  serif: "Serif",
  mono: "Mono",
};

export const FILE_NOTE: { [key: string]: string } = {
  "favicon.ico": "16, 32 and 48 px in one file",
  "favicon-16x16.png": "Browser tab, small",
  "favicon-32x32.png": "Browser tab, sharp screens",
  "apple-touch-icon.png": "iPhone and iPad home screen, 180 px",
  "android-chrome-192x192.png": "Android home screen",
  "android-chrome-512x512.png": "Android splash and install",
  "site.webmanifest": "Lists the Android icons",
  "head-snippet.txt": "HTML lines to paste in your page head",
};

export const FAVICON_TEXT = {
  quickStart:
    "Pick an image or type a letter, adjust the look, then download one ZIP with every icon your website needs. Nothing is uploaded.",
  stepSource: "1. Choose what your icon is made from",
  sourceImage: "Image",
  sourceText: "Letter or emoji",
  dropHint: "Drop an image here, or choose one. PNG, JPG, WebP, GIF or SVG, up to 25 MB.",
  chooseImage: "Choose image",
  loading: "Loading...",
  paste: "Paste",
  clearImage: "Clear image",
  loadExample: "Load example",
  noImageHint: "No image yet. Choose or paste one, or switch to Letter or emoji for an instant icon.",
  imageInfo: (name: string, w: number, h: number, size: string) => name + " (" + w + " x " + h + " px, " + size + ")",
  soft: (w: number, h: number) =>
    "This image is only " +
    w +
    " x " +
    h +
    " px. The 512 px icon will be enlarged and may look soft. A square image of 512 px or more gives the sharpest result.",
  notSquare:
    "This image is not square. Fit inside keeps all of it and leaves empty edges. Fill and crop trims the edges instead.",
  textLabel: "Letters or emoji (up to 3)",
  textPlaceholder: "T",
  textColor: "Text colour",
  fontLabel: "Font",
  bold: "Bold",
  stepStyle: "2. Shape, spacing and colours",
  labelShape: "Shape",
  labelFit: "Picture fit",
  labelPadding: "Space around the artwork",
  transparent: "Transparent background",
  transparentNote:
    "Transparent works for the browser and Android icons. The Apple icon always gets a solid background, white if you chose transparent.",
  background: "Background colour",
  stepPreview: "3. Preview",
  mockTitle: "Your website",
  appleLabel: "Apple icon",
  appleNote: "Always square with a solid background, because iPhones add their own rounded corners.",
  stepSite: "4. Site details for the manifest",
  appName: "App or site name",
  appNamePlaceholder: "My Website",
  themeColor: "Theme colour",
  stepFiles: "5. Your files",
  download: "Download",
  headTitle: "Paste these lines inside the head of your pages",
  copyHead: "Copy HTML code",
  copyManifest: "Copy manifest",
  downloadZip: "Download ZIP",
  downloadIco: "Download favicon.ico",
  resetAll: "Reset all",
  resetArmed: "Tap again to reset",
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Image files only: PNG, JPG, WebP, GIF or SVG, up to 25 MB and 60 megapixels. HEIC photos may not open in your browser.",
    "One image at a time. An animated GIF uses its first frame.",
    "Everything is made in your browser. Nothing is uploaded and nothing is hosted for you.",
    "You upload the files to your own website yourself. This tool does not change your site.",
    "favicon.ico holds 16, 32 and 48 px images. There is no SVG or animated favicon.",
    "The Apple icon is square with a solid background, white if you chose transparent.",
    "Letters and emoji depend on the fonts of your device, so they may look different on another device.",
    "Your options and icon text are remembered in this browser. Your image is not.",
    "Browsers cache favicons for a long time, so a new icon can take a while to appear on a live site.",
  ],
  headNeedImage: "Add an image to see your icon.",
  headPacking: "Preparing your files...",
  headFailed: "Could not build the files. Change a setting or reload the page.",
  headReady: (count: number, size: string) => count + " files ready, " + size + " as a ZIP.",
  notImage: "That file is not an image. Choose a PNG, JPG, WebP, GIF or SVG file.",
  tooBig: "That image is over 25 MB. Choose a smaller one.",
  tooManyPixels: "That image is over 60 megapixels. Choose a smaller one.",
  readFailHelp:
    "This image could not be read or opened. On Android this can happen with photos from cloud storage. Try saving it to your phone first, or tap Refresh page and choose it again. HEIC photos do not open in most browsers.",
  refresh: "Refresh page",
  pasteBlocked: "Your browser did not allow paste. Long-press in the page and paste, or choose the image instead.",
  pasteNone: "There is no image on the clipboard.",
  fileLoaded: (name: string) => "Loaded " + name + ".",
  cleared: "Image removed.",
  copied: "Copied.",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  zipSaved: "Saved favicon-package.zip.",
  fileSaved: (name: string) => "Saved " + name + ".",
  resetDone: "Everything was reset.",
  exampleLoaded: "Example loaded.",
};
