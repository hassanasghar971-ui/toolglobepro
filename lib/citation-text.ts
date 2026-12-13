export interface StyleText {
  id: string;
  label: string;
  hint: string;
}

export interface TypeText {
  id: string;
  label: string;
}

export const STYLE_TEXT: StyleText[] = [
  {
    id: "apa",
    label: "APA 7",
    hint: "Common in psychology, education, nursing and the social sciences. Author and date lead the entry.",
  },
  {
    id: "mla",
    label: "MLA 9",
    hint: "Common in literature, languages and the humanities. Author and title lead; the date moves toward the end.",
  },
  {
    id: "chicago",
    label: "Chicago 17",
    hint: "Bibliography entries from the notes and bibliography system, common in history. A short footnote form is shown too.",
  },
  {
    id: "harvard",
    label: "Harvard",
    hint: "Author-date style common in UK and Australian universities. Layouts differ a little between universities, so check your own guide.",
  },
];

export const TYPE_TEXT: TypeText[] = [
  { id: "website", label: "Website or web page" },
  { id: "book", label: "Book" },
  { id: "article", label: "Journal article" },
];

export const MONTH_LABELS: string[] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const WARN_TEXT: { [key: string]: string } = {
  noTitle: "Add a title. Every citation needs one.",
  badYear: "The year should be four digits, for example 2024.",
  dayNoMonth: "A day needs a month. Pick the month too, or clear the day.",
  badDay: "That day does not exist in the chosen month.",
  badUrl: "The web address should start with https:// or http://.",
  noJournal: "Add the journal name so readers can find the article.",
  noPublisher: "Add the publisher. Most styles ask for it for books.",
  noSite: "Add the website name. MLA and Chicago use it, and APA uses it when the author is a person.",
  lastMissing: "An author has a first name but no last name. Add the last name.",
  orgOverrides: "A group author is filled in, so the names above are ignored. Clear the group author to use them.",
  harvardAccessed: "Harvard usually wants the date you looked at the page. Add it below.",
};

export function titleLabelFor(type: string): string {
  if (type === "book") {
    return "Book title";
  }
  if (type === "article") {
    return "Article title";
  }
  return "Page title";
}

export function titleHint(style: string): string {
  if (style === "apa" || style === "harvard") {
    return "This style likes sentence case: capital letters only on the first word, names and acronyms.";
  }
  return "This style likes title case: capital letters on the main words.";
}

export function inTextLabelFor(style: string): string {
  return style === "chicago" ? "Short footnote form (add the page number)" : "In-text citation (add the page number for quotes)";
}

export const CITATION_TEXT = {
  intro:
    "Pick a style, choose what you are citing and fill in what you know. The reference and the in-text citation build as you type. Add each source to your list, then copy or download the whole list.",
  styleTitle: "1. Pick a style",
  typeTitle: "2. What are you citing?",
  detailsTitle: "3. Fill in the details",
  authorsLabel: "Authors",
  firstLabel: "First name",
  lastLabel: "Last name",
  addAuthor: "Add author",
  removeAuthor: "Remove",
  authorLimit: "You can add up to 10 authors.",
  orgLabel: "Group author (company, agency, organisation)",
  orgHint: "Use this instead of people's names. If it is filled in, the names above are ignored.",
  titlePlaceholder: "Type the title exactly as it appears",
  sentenceCase: "Sentence case",
  titleCase: "Title case",
  caseNote: "Check names and acronyms after changing the case.",
  siteLabel: "Website name",
  sitePlaceholder: "For example BBC News",
  publisherLabel: "Publisher",
  publisherWebHint: "Only if it differs from the website name.",
  yearLabel: "Year",
  monthLabel: "Month",
  dayLabel: "Day",
  monthNone: "Not sure",
  urlLabel: "Web address",
  accessedLabel: "Date you looked at the page",
  accessedHint: "Optional for most styles. Harvard usually wants it.",
  today: "Today",
  editionLabel: "Edition",
  editionHint: "Type 2 or 2nd. Leave empty for a first edition.",
  placeLabel: "Place of publication",
  journalLabel: "Journal name",
  volumeLabel: "Volume",
  issueLabel: "Issue",
  pagesLabel: "Pages",
  pagesHint: "For example 45-67",
  doiLabel: "DOI",
  doiHint: "Paste 10.1234/abc or the full https://doi.org/ link.",
  loadExample: "Load example",
  clearForm: "Clear form",
  resultTitle: "Your citation",
  resultEmpty: "Type a title or an author above, or press Load example, to see the citation appear here.",
  referenceLabel: "Reference list entry",
  copyReference: "Copy reference",
  copyItalics: "Copy with italics",
  copyInText: "Copy in-text",
  addToList: "Add to list",
  listTitle: "Your reference list",
  listEmpty: "Nothing here yet. Fill in a source and press Add to list.",
  sortLabel: "Sort A to Z",
  copy: "Copy",
  edit: "Edit",
  remove: "Remove",
  copyList: "Copy list",
  copyListItalics: "Copy with italics",
  downloadTxt: "Download .txt",
  downloadHtml: "Download .html",
  share: "Share",
  resetAll: "Reset all",
  resetArmed: "Tap again to reset",
  shareTitle: "Reference list",
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Everything is built in your browser. Nothing is uploaded and there is no account.",
    "You type the details yourself. The tool cannot look up a web address, DOI or ISBN, because that would need a server.",
    "Styles covered: APA 7th edition, MLA 9th edition, Chicago 17th edition (bibliography entry and short footnote) and a common Harvard layout. Teachers and universities sometimes add their own rules, so check your guide.",
    "Three source types: website, book and journal article. Chapters, videos, social posts, interviews and reports are not covered.",
    "Up to 10 authors per source and 200 sources per list. The APA rule for 21 or more authors is not included.",
    "Capital letters are never changed for you unless you press Sentence case or Title case. Check names and acronyms afterwards.",
    "Your list is remembered in this browser only. Clearing site data or using a private window removes it.",
  ],
  copyFailed: "Copy did not work. Select the text and copy it by hand.",
  copiedPlainOnly: "Copied as plain text. This browser cannot copy italics.",
  copiedReference: "Reference copied.",
  copiedItalics: "Copied with italics.",
  copiedInText: "In-text citation copied.",
  copiedItem: "Reference copied.",
  copiedList: "List copied.",
  needTitle: "Add a title first.",
  listFull: "The list is full (200 sources). Remove one first.",
  authorMax: "You can add up to 10 authors.",
  exampleLoaded: "Example loaded. It is made up, so replace it with your own source.",
  formCleared: "Form cleared.",
  editLoaded: "Loaded for editing. Press Add to list to save it again.",
  removed: "Removed from the list.",
  nothingToExport: "Add at least one source to the list first.",
  saved: "File saved.",
  resetDone: "Everything was reset.",
  added: (n: number) => "Added. Your list now has " + n + (n === 1 ? " source." : " sources."),
  barHeadline: (n: number) => (n === 0 ? "Your list is empty" : n + (n === 1 ? " source in your list" : " sources in your list")),
};
