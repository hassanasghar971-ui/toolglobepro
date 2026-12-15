/* Every user-facing string for the sleep cycle tool lives here. */

function clock(m: number, hour12: boolean): string {
  const h = Math.floor(m / 60);
  const mi = m - h * 60;
  const mm = mi < 10 ? "0" + String(mi) : String(mi);
  if (!hour12) {
    return (h < 10 ? "0" + String(h) : String(h)) + ":" + mm;
  }
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return String(h12) + ":" + mm + " " + (h < 12 ? "AM" : "PM");
}

function duration(total: number): string {
  const h = Math.floor(total / 60);
  const mi = total - h * 60;
  if (h === 0) return String(mi) + " min";
  if (mi === 0) return String(h) + " h";
  return String(h) + " h " + String(mi) + " min";
}

export const T = {
  lead: "Pick a time and see the best moments to go to bed, wake up or nap, counted in whole sleep cycles.",
  tabsLabel: "Calculator modes",
  tabs: { wake: "Wake up at", bed: "Go to bed at", nap: "Nap" },

  inputTitle: {
    wake: "When do you need to wake up?",
    bed: "When will you get into bed?",
    nap: "When will you start your nap?",
  },
  inputHint: {
    wake: "Choose your wake-up time. You will see when to be in bed.",
    bed: "Choose the time you lie down. You will see when to set your alarm.",
    nap: "Choose when you lie down for the nap. You will see when to set your alarm.",
  },
  loadExample: "Load example",
  useNow: "Use the time now",

  resultTitle: {
    wake: "Get into bed at one of these times",
    bed: "Set your alarm for one of these times",
    nap: "Set your alarm for one of these times",
  },
  empty: "Choose a time above to see your results.",
  assume: (cycle: number, latency: number): string =>
    "Based on " +
    String(cycle) +
    "-minute cycles and " +
    (latency === 0 ? "no time" : String(latency) + " minutes") +
    " to fall asleep.",
  copy: "Copy",

  fmt: { clock, duration },
  dayTag: (shift: number): string => (shift < 0 ? "the day before" : shift > 0 ? "next day" : ""),
  sleepDetail: (minutes: number, cycles: number): string =>
    duration(minutes) + " of sleep, " + String(cycles) + " cycles",

  quality: {
    good: "Within the usual 7 to 9 hours",
    long: "Longer than most adults need",
    short: "Shorter than most adults need",
    veryShort: "Much shorter than most adults need",
  },

  nap: {
    names: {
      "20": "Power nap, usually easy to wake from",
      "30": "Short nap, some people feel groggy afterwards",
      "60": "Deeper sleep, grogginess is likely on waking",
      "90": "A full cycle, often easier to wake from",
    },
    detail: (len: number, name: string): string => String(len) + " min nap. " + name + ".",
  },

  settingsTitle: "Your settings",
  settingsHint: "Most guides use 90-minute cycles and 10 to 20 minutes to fall asleep. Change them if you know your own pattern.",
  formatLabel: "Time format",
  formats: { h12: "12-hour", h24: "24-hour" },
  cycleLabel: "Length of one sleep cycle",
  latencyLabel: "Time to fall asleep",
  cycleOption: (n: number): string => String(n) + " minutes",
  latencyOption: (n: number): string => (n === 0 ? "No delay" : String(n) + " minutes"),

  barHeadline: (mode: string, time: string): string => mode + ": " + time,
  barNone: "No time chosen",
  copyAll: "Copy all",
  share: "Share",
  undo: "Undo",
  reset: "Reset",
  resetArmed: "Tap again to reset",

  copyHead: {
    wake: (time: string): string => "To wake up at " + time + ", get into bed at:",
    bed: (time: string): string => "If you get into bed at " + time + ", wake up at:",
    nap: (time: string): string => "If you start a nap at " + time + ", set your alarm for:",
  },
  copyLine: (time: string, tag: string, detail: string): string =>
    time + (tag !== "" ? " (" + tag + ")" : "") + ", " + detail,

  n: {
    copied: "Copied to clipboard.",
    copyFail: "Copy was blocked by your browser. Long-press the text and choose Copy.",
    undone: "Undone.",
    exampleLoaded: "Example loaded. Your results are below.",
    nowSet: "Time set to now.",
    resetDone: "Everything was reset. Undo brings it back.",
  },
  err: { noTime: "That time is not valid. Pick a time with the time button." },

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Sleep cycles are often described as about 90 minutes, but they differ between people and from night to night. These times are estimates, not a medical measurement.",
    "Most adults are commonly said to need about 7 to 9 hours of sleep. Each row is labelled by its total sleep time. Teenagers and children usually need more.",
    "The idea that waking at the end of a cycle feels better is popular, but the evidence is mixed. Treat the times as a guide, not a promise.",
    "The tool cannot know how long you really take to fall asleep. Set your own time in the settings.",
    "It does not set an alarm and cannot ring when the page is closed. Set the alarm in your phone.",
    "Caffeine, alcohol, screens, stress and health conditions all change sleep. If you are tired all the time or cannot sleep, please talk to a doctor. This is not medical advice.",
    "Nothing is uploaded. Your settings are remembered in this browser only.",
  ],
};
