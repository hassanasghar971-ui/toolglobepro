export const TRANSFER_TEXT = {
  tabsLabel: "Choose what to work out",
  tabs: ["Download time", "Speed needed", "Data in time", "Speed units"],

  introTitle: "Try it in five seconds",
  introBody:
    "The boxes already hold an example: a 4 GB file on a 50 Mbps connection. Change any number, or use the buttons to load the example, paste a size, or read the size of a file on your device.",
  loadExample: "Load example",
  clearFields: "Clear fields",
  useFileSize: "Use a file's size",
  pasteSize: "Paste size",
  exampleLoaded: "Example loaded.",
  fieldsCleared: "Fields cleared.",
  resetDone: "Everything is back to the starting values.",

  sizeLabel: "File size",
  sizeUnitLabel: "Size unit",
  sizePresetsLabel: "Quick sizes (rough examples)",
  sizePresetNames: ["Photo", "Song", "App update", "HD movie", "Big game"],
  speedLabel: "Internet speed",
  speedUnitLabel: "Speed unit",
  speedPresetsLabel: "Quick speeds (Mbps)",
  bitratePresetsLabel: "Typical streaming rates (they vary by service)",
  bitratePresetNames: ["Music", "Music, high quality", "Video call", "HD video", "4K video"],
  bitrateNote: "Efficiency set to 100% so you see the data a stream really uses.",
  timeLabel: "Time (hours, minutes, seconds)",
  hoursLabel: "Hours",
  minutesLabel: "Minutes",
  secondsLabel: "Seconds",
  effLabel: "Real-world efficiency",
  effInputLabel: "Efficiency in percent",
  effHelp:
    "Wi-Fi, busy servers and protocol overhead use a share of your speed. 90% is a fair start. Use 100% for the ideal case.",
  baseLabel: "File size units",
  baseDecimal: "Decimal: 1 GB = 1000 MB",
  baseBinary: "Windows style: 1 GB = 1024 MB",
  baseBinaryShort: "1 GB = 1024 MB",

  resultLabel: "Result",
  msgSize: "Type a file size above (a number bigger than zero).",
  msgSpeed: "Type your internet speed above (a number bigger than zero).",
  msgTime: "Type how long you can wait: hours, minutes or seconds (more than zero in total).",
  msgEff: "Real-world efficiency must be a number from 1 to 100.",

  durationWords: {
    day: "d",
    hour: "h",
    minute: "min",
    second: "s",
    under: "Under 1 second",
    over: "More than 100 years",
  },
  timeSub: (real: string, finish: string) =>
    "Real speed used: " + real + "." + (finish === "" ? "" : " Done around " + finish + " if you start now."),
  neededSub: (rate: string, eff: string) =>
    "On a plan, that is about " + rate + ". It already allows for " + eff + "% real-world efficiency, so pick a plan at least this fast.",
  dataSub: (time: string, speed: string, eff: string) =>
    "In " + time + " at " + speed + " with " + eff + "% real-world efficiency, about this much data can move.",
  unitsSub:
    "Plans are sold in megabits per second (Mbps). Downloads show megabytes per second (MB/s). Divide Mbps by 8 to get MB/s.",

  sumTimeTitle: "Download time estimate",
  sumNeededTitle: "Speed needed estimate",
  sumDataTitle: "Data in time estimate",
  sumUnitsTitle: "Speed units",
  sumSize: "File size",
  sumSpeed: "Speed",
  sumEff: "Real-world efficiency",
  sumReal: "Real speed used",
  sumTime: "Estimated time",
  sumTarget: "Time available",
  sumNeeded: "Speed needed",
  sumData: "Data that fits",

  compareTitle: "The same file at other speeds",
  compareBody: (size: string, eff: string) =>
    "Time for " + size + " at " + eff + "% efficiency. Handy for comparing plans before you upgrade.",

  queueTitle: "Download list",
  queueBody:
    "Add several files to see the total size and the total time. Choosing more than one file with the file button fills this list for you.",
  addToList: "Add to list",
  queueEmpty: "The list is empty. Type a size and tap Add to list.",
  removeItem: "Remove",
  queueTotal: "Total",
  copyList: "Copy list",
  clearList: "Clear list",
  tapAgain: "Tap again to confirm.",
  listCleared: "List cleared.",
  listFull: "The list is full (50 files).",
  listAdded: "Added to the list.",
  listCopied: "List copied.",
  listHeading: "Download list",

  unitsTitle: "Your speed in every unit",
  unitsBody: "Kilobits, megabits and gigabits are for plans. Kilobytes, megabytes and gigabytes are for downloads.",

  copy: "Copy result",
  download: "Download .txt",
  share: "Share",
  reset: "Reset all",
  copied: "Copied.",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  downloaded: "Text file saved.",
  fileSizeRead: (count: number, size: string) =>
    count === 1
      ? "File size read: " + size + "."
      : count + " files read. Total " + size + ". Each one was added to the list.",
  fileEmpty: "That file is empty (0 bytes), so there is nothing to calculate.",
  pasteNoSize: "No size like 4.7 GB was found in the clipboard.",
  pasteBlocked: "The browser did not allow reading the clipboard. Type the size instead.",
  pasted: (size: string) => "Size pasted: " + size + ".",
  fileName: "download-time-estimate.txt",
  shareTitle: "Download time estimate",

  limitsTitle: "What this calculator can do, and its limits",
  limits: [
    "It calculates; it does not measure your connection. Type the speed from your plan or from a speed test.",
    "Results are estimates. Servers, Wi-Fi, distance and your provider's rules can all make a real download slower.",
    "Real-world efficiency starts at 90%. Lower it for a weak or shared connection.",
    "Speeds use 1 Mbps = 1,000,000 bits per second and 1 byte = 8 bits.",
    "File sizes can be decimal (1 GB = 1000 MB) or Windows style (1 GB = 1024 MB).",
    "Numbers go up to 1,000,000,000,000. Times over 100 years show as more than 100 years.",
    "The list holds up to 50 files and is kept only until you leave or reload the page.",
    "Choosing a file reads only its size. The file is not opened, read or uploaded.",
    "Your unit choices, efficiency and tab are saved in this browser. Your numbers are not saved.",
    "Buttons are English for now. Numbers typed with Urdu or Arabic digits are understood.",
  ],
};
