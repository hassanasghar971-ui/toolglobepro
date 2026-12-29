export const EXAMPLE_TEXT =
  "Writing a clear essay takes planning. A good writer plans the essay, writes a first draft and then edits the draft. Short sentences help readers. Long sentences that wander through many ideas without stopping can tire readers, so a careful writer checks each long sentence and splits it when needed.\n\nA word counter helps with this check. Count the words, check the reading time and look at the keywords you repeat. A word counter also shows the speaking time for a talk. Try it on your own text next \u2728";

export const WC_TEXT = {
  inputLabel: "Text to analyze",
  inputAria: "Word counter input",
  placeholder: "Type or paste your text here...",
  charactersSuffix: "characters",
  limitBadge: "Limit: 300,000 characters, or a .txt or .md file up to 1 MB",
  privacyNote:
    "Your text stays in this browser and is never uploaded. Saving is off unless you turn it on below.",

  loadExample: "Load example",
  clear: "Clear",
  undo: "Undo",
  copyText: "Copy text",
  copied: "Copied!",
  upload: "Upload .txt or .md",
  uploadAria: "Choose a text file to count",
  clearedNotice: "Text cleared.",
  restoredNotice: "Your text is back.",

  statsHeading: "Statistics",
  statsAria: "Statistics results",
  words: "Words",
  characters: "Characters",
  charsNoSpaces: "Chars (no spaces)",
  sentences: "Sentences",
  paragraphs: "Paragraphs",
  readingTime: "Reading time",
  speakingTime: "Speaking time",
  avgWords: "Words per sentence",
  timeNote:
    "Reading time uses 225 words per minute by default (the usual range is 200 to 250). Speaking time uses 130 words per minute, a relaxed talking pace.",

  readabilityHeading: "Readability",
  readabilityEase: "Reading ease",
  readabilityGrade: "Grade level",
  readabilityNote:
    "Flesch scores are made for English. Syllables are estimated, so treat the figures as a guide.",
  readabilityHidden:
    "Readability scores need English text of at least 30 words, so they are hidden for this text.",

  longestHeading: "Longest sentence",
  longestNone: "No sentences yet.",
  longestJump: "Show in text",

  densityHeading: "Keyword density",
  densityAria: "Keyword density",
  densityOne: "1 word",
  densityTwo: "2 words",
  densityThree: "3 words",
  densitySkip: "Skip common English words",
  densityPhrase: "Phrase",
  densityCount: "Count",
  densityShare: "Share",
  densityEmpty:
    "Nothing repeats yet. A word or phrase must appear at least twice to be listed.",
  densityNote:
    "Share is the count as a percent of all words. The skip list is English only. There is no ideal percentage, so use this only to spot words you lean on too much.",

  metersHeading: "Length guides",
  metersNote:
    "Common guideline values. Platforms change them, and X may count links and some characters differently, so leave a small margin.",
  statusOk: "Within the guide",
  statusNear: "Near the limit",

  targetHeading: "Target length",
  targetLabel: "Target word count",
  targetPlaceholder: "For example 500",
  targetReached: "Target reached",

  saveHeading: "Saving",
  saveLabel: "Keep my text on this device",
  saveHint:
    "Off by default. When on, your text is stored in this browser only, so avoid it on a shared computer.",
  saveDelete: "Delete saved text",
  saveDeleted: "Saved text deleted.",
  saveFailed: "This browser would not save the text, so it was not kept.",

  reportHeading: "Summary report",
  reportCopy: "Copy report",
  reportDownload: "Download report",
  reportCopied: "Report copied!",
  reportTitle: "Word counter summary",
  reportEmpty: "Add some text to make a report.",
  reportFileName: "word-counter-summary.txt",

  fallbackNote:
    "This browser counts characters by code point, so a joined emoji may count as more than one.",
  fileTypeError: "Only .txt and .md files can be counted. Choose one of those.",
  fileSizeError: "That file is over 1 MB. Choose a smaller .txt or .md file.",
  fileReadError: "The file could not be read. Try a different file.",
};

const BAND_LABELS: { [key: string]: string } = {
  "very-easy": "Very easy",
  easy: "Easy",
  "fairly-easy": "Fairly easy",
  plain: "Plain English",
  "fairly-difficult": "Fairly difficult",
  difficult: "Difficult",
  "very-difficult": "Very difficult",
};

const METER_LABELS: { [key: string]: string } = {
  title: "Meta title",
  description: "Meta description",
  x: "X post",
  linkedin: "LinkedIn post",
  instagram: "Instagram caption",
};

export function bandLabel(band: string): string {
  return Object.prototype.hasOwnProperty.call(BAND_LABELS, band) ? (BAND_LABELS[band] ?? band) : band;
}

export function meterLabel(key: string): string {
  return Object.prototype.hasOwnProperty.call(METER_LABELS, key) ? (METER_LABELS[key] ?? key) : key;
}

export function usedOfLimit(used: string, limit: string): string {
  return used + " of " + limit;
}

export function overBy(count: string): string {
  return "Over by " + count;
}

export function wordsInSentence(count: number): string {
  return count === 1 ? "1 word" : count + " words";
}

export function targetProgress(done: string, target: string, percent: number): string {
  return done + " of " + target + " words (" + percent + "%)";
}

export function cutNotice(limit: string): string {
  return "The text was longer than " + limit + " characters, so the extra part was left out.";
}

export function utf16Note(units: string): string {
  return "Technical count: " + units + " UTF-16 units. Some tools count this way, so an emoji can add 2 or more.";
}

export function fileLoaded(name: string): string {
  return "Loaded " + name + ".";
}

export function densityTabLabel(size: number): string {
  if (size === 1) return WC_TEXT.densityOne;
  return size === 2 ? WC_TEXT.densityTwo : WC_TEXT.densityThree;
}
