export const duplicateLineRemoverTool = {
  slug: "duplicate-line-remover",
  name: "Duplicate Line Remover",
  h1: "Duplicate Line Remover and List Sorter Online",
  tagline: "Remove repeated lines, sort, filter and count a list, right in your browser.",
  metaTitle: "Free Duplicate Line Remover, No Sign-Up",
  metaDescription:
    "Free online duplicate line remover: dedupe, sort, filter and count lines, or turn a comma list into lines. No sign-up, runs in your browser.",
  category: "text-tools",
  icon: "file-text",
  keywords: [
    "remove duplicate lines",
    "duplicate line remover",
    "remove duplicates from list",
    "sort lines alphabetically",
    "count duplicate lines",
    "comma separated list to lines",
    "remove empty lines",
    "text line sorter",
    "deduplicate text online",
  ],
  intro:
    "Free forever, no sign-up and no watermark: paste a list or open a text file and this duplicate line remover cleans it on your own device. Repeated lines disappear, empty lines go, and the first copy of each line stays where it was. Nothing is uploaded, because all the work happens in your browser.",
  howTo: [
    "Paste your list into the box, tap Paste, or open a .txt or .csv file. Tap Load example to see it work first.",
    "The result updates by itself. By default it trims spaces, removes empty lines and removes duplicate lines.",
    "Pick a recipe such as Sort A to Z or Count each line, or open the option tabs to filter, sort, number or add text.",
    "Working with a comma-separated list? Use the Split and join tab to turn commas into lines, or lines into a comma list.",
    "Copy the result, download it as a .txt file, or tap Use as my list to run another pass on it.",
  ],
  sections: [
    {
      heading: "How duplicates are found",
      paragraphs: [
        "A duplicate here means two lines that are exactly the same. By default the match is strict, so Apple and apple count as different lines. Switch on the option to ignore upper and lower case and they are treated as one. The first copy always stays where it was, so your order is not scrambled unless you ask for a sort.",
        "If you would rather keep only the lines that appear once, or only the lines that are repeated, there is a mode for each. And if you want numbers instead of deletions, Count each line shows how many times every line appeared, with the most repeated first.",
      ],
    },
    {
      heading: "Clean, filter and reshape a list",
      paragraphs: [
        "Real lists are messy: stray spaces, blank lines, the same name typed three ways. The Clean tab trims the ends of each line, squashes double spaces and removes empty lines. The Filter tab keeps or removes lines that contain, start with, end with or exactly match some text, or match a regex if you know one.",
        "You can sort A to Z or Z to A, sort file names naturally so file2 comes before file10, sort by length, reverse the order, or shuffle for a quick random draw. Keep only the first ten lines to get a top ten. Add text before or after every line, number them, or change the separator so a column copied from a spreadsheet becomes a comma list you can paste into a query.",
      ],
    },
    {
      heading: "Seeing what was removed",
      paragraphs: [
        "Every run shows how many lines came out and why: empty lines, filtered lines, duplicates, and lines cut by the limit. One tap copies the removed lines, so you can check that nothing important went with them. Undo and Redo bring back an earlier version of your list if you replace it by mistake.",
      ],
    },
    {
      heading: "Limits you should know about",
      paragraphs: [
        "A single run handles up to 5,000,000 characters and 500,000 lines, and text files up to 10 MB. The work runs in a background worker so the page stays responsive, and anything that takes more than 15 seconds is stopped. Phones run out of memory sooner than laptops, so a very large list may need to be done in parts. The tool works on plain text only, not Excel or Word files.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my list uploaded anywhere?",
      a: "No. The list is processed by your browser on your own device, and it is never sent to a server or saved. Only your option choices, such as which recipe settings you used, are remembered in this browser.",
    },
    {
      q: "Does it keep the first copy or the last one?",
      a: "It keeps the first copy and removes the later ones, so the order of your list stays the same. If you want a different order, pick one of the sort options.",
    },
    {
      q: "Why was Apple kept when I removed duplicates?",
      a: "Because the comparison is exact by default, and Apple is not the same as apple. Open the Duplicates and order tab and switch on Ignore upper and lower case.",
    },
    {
      q: "How do I turn a comma-separated list into lines?",
      a: "Tap the recipe Comma list to lines. It splits your text at every comma, trims the spaces and writes one item per line. The recipe Lines to comma list does the reverse.",
    },
    {
      q: "What does Count each line do?",
      a: "It keeps one copy of each line and writes how many times it appeared, then a tab, then the line. The most repeated lines come first, and pasting the result into a spreadsheet gives you two columns.",
    },
    {
      q: "How big a list can it handle?",
      a: "Up to 5,000,000 characters and 500,000 lines in one run, from a pasted list or a text file up to 10 MB. These are caps, not promises: a phone may reach its memory limit sooner than a laptop.",
    },
    {
      q: "Can I see which lines were removed?",
      a: "Yes. The stats show how many lines were removed and why, and the Copy removed lines button copies them so you can check or keep them. Empty lines are counted but not copied.",
    },
    {
      q: "Can it work on a CSV file?",
      a: "It treats a CSV as plain lines, so it can remove duplicate rows that are exactly the same. For columns, quoted cells and deduplicating by one column, use the CSV Cleaner instead.",
    },
  ],
  features: [
    "Remove duplicate lines and keep the first copy in place",
    "Ignore upper and lower case when comparing",
    "Keep only unique lines, or only repeated lines",
    "Count how often each line appears",
    "Sort A to Z, naturally, by length, reversed or shuffled",
    "Filter by contains, starts with, ends with, exact match or regex",
    "Turn comma, semicolon or tab lists into lines and back",
    "Copy the removed lines, with undo and redo, and no upload",
  ],
  schemaType: "WebApplication",
  maxFileMB: 10,
  related: [
    "word-counter",
    "case-converter",
    "text-diff-checker",
    "csv-cleaner",
    "text-file-splitter",
    "text-redactor",
  ],
  datePublished: "2026-12-13",
  dateModified: "2026-12-13",
};

export default duplicateLineRemoverTool;
