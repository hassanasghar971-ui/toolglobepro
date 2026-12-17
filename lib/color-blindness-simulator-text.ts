/* All user-facing text for the Color Blindness Simulator. */

export const T = {
  tabsLabel: "Choose a mode",
  tabPhoto: "Photo",
  tabColors: "Colors",

  typeNames: {
    protan: "Protanopia (red-blind)",
    deutan: "Deuteranopia (green-blind)",
    tritan: "Tritanopia (blue-blind)",
    achroma: "Achromatopsia (no color)",
  } as Record<string, string>,
  typeShort: {
    protan: "Protanopia",
    deutan: "Deuteranopia",
    tritan: "Tritanopia",
    achroma: "No color",
  } as Record<string, string>,
  typeHints: {
    protan: "Reds look darker and more brown or olive.",
    deutan: "Reds and greens drift toward the same yellow-brown.",
    tritan: "Blues and yellows are harder to tell apart.",
    achroma: "Only light and dark remain, like a grey photo.",
  } as Record<string, string>,

  strengthLabel: "Strength",
  strengthHint:
    "100% shows the full effect. Lower values blend with the original to hint at milder forms. 0% shows the original.",
  strengthChip: (n: number) => n + "%",
  layoutLabel: "Layout of the four views",
  layoutTwo: "Two per row",
  layoutOne: "One per row",
  savedAt: (time: string) =>
    "Saved in this browser at " + time + ". Only these settings and your color list are saved. Pictures never are.",
  notSavedYet: "Nothing saved yet. Settings and your color list are kept in this browser only.",

  photoTitle: "Your picture",
  choosePicture: "Choose picture",
  takePhoto: "Take photo",
  loadExample: "Load example",
  privacyNote: "Pictures stay on this device. Nothing is uploaded and pictures are not saved.",
  original: "Original",
  noImage: "Choose a picture, take a photo, or tap Load example to see all four views at once.",
  sampleName: "Sample color chart",
  sampleLoaded: "Sample chart loaded.",
  pictureLoaded: "Picture loaded.",
  sizeNote: (ow: number, oh: number, w: number, h: number) =>
    ow === w && oh === h
      ? ow + " \u00d7 " + oh + " px"
      : ow + " \u00d7 " + oh + " px, scaled to " + w + " \u00d7 " + h + " px",
  busyReading: "Reading your picture...",
  busyWorking: "Preparing the file...",
  resultsLabel: "Simulated views",
  canvasLabel: (name: string) => "Picture as seen with " + name,
  originalLabel: "Original picture",

  tooBig: (mb: number) =>
    "This file is larger than " + mb + " MB. Please choose a smaller picture or save a smaller copy first.",
  notImage: "This file does not look like a picture. Choose a JPG, PNG, WebP or similar image.",
  tooManyPixels: "This picture has too many pixels to open safely here. Please choose a smaller one.",
  readFail:
    "Your phone would not let this page read the file. Tap Refresh page, then choose the picture again. If it keeps failing, copy the picture to your Downloads folder first.",
  decodeFail:
    "This picture could not be opened. HEIC or very unusual formats often fail. Try a JPG or PNG, or take a new photo with Take photo.",
  drawFail: "Something went wrong while drawing the views. Please reload the page and try a smaller picture.",
  exportFail: "The file could not be created. Try again, or use a smaller picture.",
  refreshPage: "Refresh page",

  downloadPng: "Download PNG",
  downloadSheet: "Download comparison sheet",
  downloaded: (name: string) => "Download started: " + name,
  sheetStrength: (n: number) => "Strength " + n + "%",
  sheetNote: "Simulation only, not a medical test.",
  sheetLabel: (name: string, n: number) => (n < 100 ? name + " (" + n + "%)" : name),

  colorsLabel: "Colors to check",
  colorsHelp: (max: number) =>
    "Hex colors like #ff0000 can be separated by commas, spaces or new lines. Put rgb(255, 0, 0) colors on their own line. Up to " +
    max +
    " colors.",
  colorsPlaceholder: "#7caa3f, #da7948\nrgb(0, 0, 0)",
  noColors: "Type or paste colors above, or tap Load example.",
  colorN: (n: number) => "Color " + n,
  copyRow: "Copy",
  copied: "Copied.",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  badColors: (list: string[]) =>
    "Could not read: " + list.join(", ") + ". Use hex like #ff0000 or rgb(255, 0, 0).",
  dupNote: (n: number) => n + " repeated color(s) were ignored.",
  tooManyNote: (max: number, n: number) => "Only the first " + max + " colors are used. " + n + " more were ignored.",
  cappedNote: "The list was very long, so only the first part was read.",

  confTitle: "Colors that may look alike",
  needTwo: "Add at least two colors to check which pairs may look alike.",
  noneAlike: "No pair of your colors became hard to tell apart in this rough check.",
  confHead: (n: number) => n + " pair(s) may look alike for some people.",
  pairText: (a: number, b: number, ha: string, hb: string) =>
    "Color " + a + " (" + ha + ") and color " + b + " (" + hb + ")",
  confLine: (name: string, a: number, b: number, ha: string, hb: string) =>
    name + ": color " + a + " (" + ha + ") and color " + b + " (" + hb + ") may look alike.",
  moreLines: (n: number) => "And " + n + " more pair(s) not shown here.",
  roughGuide:
    "Rough guide only. It compares colors with a standard color-difference formula and a simple cut-off. Check important designs with real people when you can.",

  paste: "Paste",
  pasteUnsupported: "Your browser does not allow pasting from a button. Press and hold in the box, then choose Paste.",
  pasteEmpty: "Nothing to paste. Copy some colors first.",
  pasteBlocked: "Pasting was blocked. Press and hold in the box, then choose Paste.",
  copyAll: "Copy all",
  downloadTxt: "Download .txt",
  undo: "Undo",
  undone: "Undone.",
  clear: "Clear",
  cleared: "Color list cleared.",
  reset: "Reset",
  tapAgain: "Tap again to reset",
  resetDone: "Everything was reset.",

  headNoImage: "No picture yet",
  headPhoto: (name: string, info: string) => name + ", " + info,
  headColors: (n: number, pairs: number) =>
    (n === 1 ? "1 color" : n + " colors") + ", " + (pairs === 1 ? "1 pair may look alike" : pairs + " pairs may look alike"),

  reportTitle: (n: number) => "Color blindness check, strength " + n + "%",
  reportRow: (n: number, orig: string, parts: string[]) => n + ". Original " + orig + ", " + parts.join(", "),

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It shows an estimate. Real color vision differs from person to person, and many people have a milder form than the four shown.",
    "Your screen, its brightness and any night-mode or color filter change what you see here.",
    "It is not a medical test and cannot tell you whether you have color blindness.",
    "The Strength slider blends each view with the original. It hints at milder forms but is not an exact model.",
    "Pictures bigger than 2,000 pixels on the long side are scaled down. Downloads use that smaller size.",
    "The may-look-alike list is a rough guide. It does not replace testing with real people.",
    "Everything runs in your browser. Pictures are not uploaded and not saved.",
  ],
};
