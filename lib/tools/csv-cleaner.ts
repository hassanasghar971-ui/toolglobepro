export const csvCleanerTool = {
  slug: "csv-cleaner",
  name: "CSV Cleaner",
  h1: "Clean and Remove Duplicates from CSV Files, Free",
  tagline:
    "Remove duplicates, trim spaces, drop empty rows and sort your CSV right in your browser.",
  metaTitle: "Remove Duplicates from CSV, Free Online",
  metaDescription:
    "Clean a CSV file free online: remove duplicate rows, trim spaces, delete empty rows and columns, sort and filter. No sign-up, nothing is uploaded.",
  category: "data-tools",
  icon: "file-text",
  keywords: [
    "remove duplicates from csv",
    "csv cleaner online",
    "clean csv file",
    "csv duplicate remover",
    "trim spaces in csv",
    "remove empty rows from csv",
    "sort csv online",
    "change csv delimiter",
    "convert csv to tsv",
  ],
  intro:
    "Messy spreadsheets waste time. This free CSV cleaner fixes them in your browser: remove duplicate rows, trim stray spaces, delete empty rows and columns, filter, sort and change the delimiter, then download a tidy file. It is free forever, needs no sign-up, and your data never leaves your device.",
  howTo: [
    "Add your data. Choose a CSV, TSV or TXT file, drop it in, paste from the clipboard, or tap Load example.",
    "Check what was found: the delimiter, the header row, and the number of rows and columns.",
    "Pick your clean-up: trim spaces, remove empty rows, remove duplicates, change letter case.",
    "Optionally delete columns, filter rows by a word, or sort by a column.",
    "Choose how to save it: delimiter, quotes, Windows line endings, and a BOM for Excel.",
    "Press Clean data, read the stats and preview, then Download, Copy or Share.",
  ],
  sections: [
    {
      heading: "Why clean a CSV before you use it",
      paragraphs: [
        "Exported spreadsheets are rarely tidy. A mailing list collects the same address twice, a form export has blank lines, and one stray space makes two identical names look different. These small flaws break imports, inflate counts and cause duplicate emails.",
        "Cleaning the file first saves you from fixing the same problem again inside whatever tool you import it into.",
      ],
    },
    {
      heading: "How duplicate removal works",
      paragraphs: [
        "The tool first tidies each cell using the options you pick, such as trimming spaces. Then it compares rows. By default it looks at every column, but you can choose only the columns that matter, for example the email column. The first copy stays and later copies are dropped.",
        "Switch on the ignore-case option so Ayesha@Example.com matches ayesha@example.com. The result card tells you how many duplicates and empty rows were removed, so you can check nothing surprising happened.",
      ],
    },
    {
      heading: "Your data stays on your device",
      paragraphs: [
        "Your browser reads and cleans the file. Nothing is sent to a server, so customer lists and exports stay private. Large files use memory on your phone or computer, which is why the limits are shown on the page.",
      ],
    },
    {
      heading: "Fixing common import problems",
      paragraphs: [
        "Different programs expect different delimiters. Some want semicolons, others tab-separated files, and you can convert while cleaning. Excel often needs a BOM to show accents correctly, and some systems want Windows line endings. Both are one tap.",
      ],
    },
  ],
  features: [
    "Remove duplicate rows by all columns or only the columns you choose",
    "Ignore upper and lower case when comparing rows",
    "Trim and collapse extra spaces, and set letter case",
    "Remove empty rows and empty columns",
    "Delete any column with one tap",
    "Keep or remove rows that contain a word",
    "Sort A to Z or Z to A, with numbers sorted as numbers",
    "Detects comma, semicolon, tab and pipe delimiters",
    "Convert between CSV and TSV",
    "Excel-friendly BOM and Windows line endings",
    "Handles quoted cells with commas and line breaks",
    "Reads UTF-8, UTF-16 and Windows-1252 files",
  ],
  faqs: [
    {
      q: "Is this CSV cleaner really free?",
      a: "Yes. It is free forever, with no sign-up, no watermark and no limit on how often you use it.",
    },
    {
      q: "Is my file uploaded anywhere?",
      a: "No. Your browser reads and cleans the file on your device. Close the tab and the data is gone. Only your option choices are saved, never your data.",
    },
    {
      q: "How does it decide what a duplicate is?",
      a: "It compares whole rows after tidying, or only the columns you select. The first copy is kept and later copies are removed. You can ignore upper and lower case.",
    },
    {
      q: "Can I open Excel .xlsx files?",
      a: "Not directly. In Excel or Google Sheets choose File, Save as, CSV, and add that file here.",
    },
    {
      q: "How big can the file be?",
      a: "Up to 25 MB, 500,000 rows and 200 columns. These are caps, and a phone with little free memory may struggle near them.",
    },
    {
      q: "Why do accents look wrong in Excel?",
      a: "Excel needs a byte order mark to read UTF-8 correctly. Turn on Add BOM for Excel before you save. The tool also reads older Windows-1252 files.",
    },
    {
      q: "Can I change a CSV to tab-separated?",
      a: "Yes. Pick Tab as the save delimiter and the file is saved as .tsv. You can also choose semicolon or pipe.",
    },
    {
      q: "Will it change my numbers or dates?",
      a: "No. Every cell is treated as text, so leading zeros and formats stay exactly as they were unless you choose a clean-up that edits text.",
    },
  ],
  schemaType: "WebApplication",
  maxFileMB: 25,
  related: ["csv-to-json", "json-to-csv-converter", "text-csv-file-merger", "text-file-splitter"],
  datePublished: "2026-12-05",
  dateModified: "2026-12-05",
};

export default csvCleanerTool;
