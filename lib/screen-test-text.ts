export const T = {
  tabsAria: "Choose a screen test",
  tabNames: {
    colours: "Colours",
    greys: "Grey steps",
    touch: "Touch",
    refresh: "Refresh rate",
  } as Record<string, string>,
  savedNone: "Your options are saved in this browser only.",
  savedAt: (t: string) => "Options saved in this browser at " + t,
  loadExample: "Load example",
  exampleStarted: "Example started: the full-screen colour test with all 8 colours.",
  exampleHint: "Load example starts the colour test with all 8 colours.",

  coloursTitle: "Full-screen colours",
  coloursHelp:
    "Fills your whole screen with one colour at a time. Tap to go to the next colour, and look closely for dots that look different from the rest. Turn the brightness up first.",
  extraLabel: "Also show yellow, cyan and magenta",
  fullLabel: "Try full screen (hides the browser bars)",
  greysTitle: "Grey steps and smooth ramp",
  greysHelp:
    "Shows 16 grey bars, the darkest steps, the lightest steps and a smooth black-to-white ramp. Use it to see banding and lost detail in dark or bright areas.",
  touchTitle: "Touch grid",
  touchHelp:
    "Draw over the whole grid with your finger. Each cell turns green when it feels a touch. Cells that stay dark after you swept over them may be a dead zone.",
  cellLabel: "Grid cell size",
  cellNames: {
    small: "Small (40 px)",
    medium: "Medium (64 px)",
    large: "Large (96 px)",
  } as Record<string, string>,
  refreshTitle: "Refresh rate",
  refreshHelp:
    "Counts how often your screen asks this page for a new picture over 2 seconds. Keep this page in front and your finger off the screen while it runs.",
  startLabel: {
    colours: "Start colour test",
    greys: "Start grey test",
    touch: "Start touch test",
    refresh: "Measure refresh rate",
  } as Record<string, string>,
  measuring: "Measuring for 2 seconds. Keep this page in front.",

  overlayLabel: "Full-screen screen test",
  screenNames: {
    black: "Black",
    white: "White",
    red: "Red",
    green: "Green",
    blue: "Blue",
    yellow: "Yellow",
    cyan: "Cyan",
    magenta: "Magenta",
    bars16: "16 grey bars",
    dark16: "Darkest steps",
    light16: "Lightest steps",
    ramp: "Smooth ramp",
  } as Record<string, string>,
  screenHelp: {
    black: "Look for bright dots that stay lit. A pixel stuck on shows clearly on black.",
    white: "Look for dark dots or specks. A dead pixel stays black on a white screen.",
    red: "Look for dots that are not red. A single wrong-coloured dot can be a stuck sub-pixel.",
    green: "Look for dots that are not green, and for patches that look dimmer or yellower than the rest.",
    blue: "Look for dots that are not blue, and for patches with a different tint.",
    yellow: "Yellow is red plus green. A dot that looks too red or too green points to a faulty sub-pixel.",
    cyan: "Cyan is green plus blue. A dot that looks too green or too blue points to a faulty sub-pixel.",
    magenta: "Magenta is red plus blue. A dot that looks too red or too blue points to a faulty sub-pixel.",
    bars16: "Sixteen bars from black to white. Each bar should look different from its neighbours. If two bars merge, detail is being lost.",
    dark16: "The darkest steps. At normal brightness you should see most of them; the first one is pure black. Room light changes what you can see.",
    light16: "Near-white steps. The lightest bars should still be told apart from pure white at the right end.",
    ramp: "A smooth fade from black to white. Look for visible stripes. Some banding is normal on many screens.",
  } as Record<string, string>,
  position: (i: number, n: number, name: string) =>
    "Screen " + i + " of " + n + ": " + name,
  barHint:
    "Tap to go forward. Tap the left edge to go back. Hold a finger down for a moment to bring this bar back.",
  back: "Back",
  next: "Next",
  close: "Close",
  startAgain: "Start again",
  finishedTitle: "Finished",
  finishedHelp: "You saw every screen. Go back to look again, or close the test.",

  touchBar: (a: number, b: number, pct: number) =>
    "Touched " + a + " of " + b + " cells (" + pct + "%)",
  fingers: (now: number, max: number) =>
    "Fingers now: " + now + ". Most at once: " + max + ".",
  touchDone: "Every cell was touched. No dead zone was found on this grid.",
  touchResized: "The screen changed size, so the grid started again.",
  touchNoteBar: "The strip with these buttons is not part of the grid.",
  gridInfo: (cols: number, rows: number) => cols + " columns by " + rows + " rows",

  resultTitle: "Result",
  resultNone: "No result yet. Run the test and the result appears here.",
  rowTouched: "Cells touched",
  rowTouchedValue: (a: number, b: number, pct: number) =>
    a + " of " + b + " (" + pct + "%)",
  rowFingers: "Most fingers at once",
  rowGrid: "Grid",
  rowRate: "Refresh rate",
  rowFrames: "Frames counted",
  rowGap: "Typical gap between frames",
  rowSlow: "Slowest gap",
  refreshValue: (n: number) => n + " Hz",
  framesValue: (n: number) => n + " frames in 2 seconds",
  msValue: (n: number) => n.toFixed(1) + " ms",
  refreshDone: (n: number) => "Measured about " + n + " Hz.",
  refreshSnappedNote:
    "The value was matched to the nearest common screen rate.",
  refreshRawNote:
    "The value does not match a common screen rate, so the measured number is shown.",
  refreshHidden:
    "The page went into the background, so the measurement was cancelled. Keep this page in front and try again.",
  refreshFew:
    "Too few frames were counted to give a number. Make sure the screen is on and this page is in front, then try again.",
  measureFail:
    "The measurement could not run. Refresh the page and try again.",
  startFail:
    "The test could not start. Close other apps, refresh the page and try again.",
  refreshPage: "Refresh page",
  fullDenied:
    "Full screen was not allowed here, so the test fills the browser page instead. Switch off Try full screen to stop seeing this message.",

  headReady: {
    colours: "Colour test ready",
    greys: "Grey test ready",
    touch: "Touch test ready",
    refresh: "Refresh rate test ready",
  } as Record<string, string>,
  headRefresh: (n: number) => "Refresh rate: about " + n + " Hz",
  headTouch: (a: number, b: number) =>
    "Last touch test: " + a + " of " + b + " cells",

  guideTitle: "What to look for",
  touchGuide: [
    "Sweep slowly along every row, then along the edges and corners.",
    "A cell that stays dark after a firm pass may sit on a weak touch area. Try again with a clean, dry finger first.",
    "Use two or three fingers at once to see how many touches the screen reports.",
  ],
  copy: "Copy",
  copyAll: "Copy all",
  copied: "Copied.",
  copyFail: "Copy was not possible here. Select the text and copy it by hand.",
  reset: "Reset",
  resetSure: "Tap again to reset",
  tapAgain: "Tap Reset again within 5 seconds to clear your options and results.",
  resetDone: "Options and results cleared.",

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It shows colours and patterns on your own screen. Your eyes make the call; the page cannot see your display, so it cannot say for certain that a pixel is dead.",
    "Screenshots and screen recordings do not show pixel faults. Look at the screen itself, in a dim room, with brightness up.",
    "Full screen is not offered by every browser. If it is not used, the test fills the page, and a page widget or ad could cover part of it.",
    "The touch grid tests the touch layer under the grid only. The strip with the buttons is not included, and a screen protector or wet fingers can change the result.",
    "The refresh rate is what this page receives. Battery saver, a phone that lowers its rate for still pictures, or the browser can show a lower number than the screen supports.",
    "Colours are not measured or calibrated. Grey steps only show whether you can tell steps apart on this screen in this room.",
    "A test cannot decide a warranty claim. Check the maker's rules on how many faulty pixels are allowed.",
  ],
  privacy:
    "Nothing is uploaded. The tests run on your device, and only your option choices are saved in this browser.",
};
