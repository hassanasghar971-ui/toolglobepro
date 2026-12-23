import type { Tool } from "@/lib/types";

export const csvToJsonTool: Tool = {
  slug: "csv-to-json",
  name: "CSV to JSON Converter",
  h1: "Free CSV to JSON Converter for Large Files, No Sign-Up",
  tagline: "Turn CSV, TSV and Excel exports into clean JSON, privately, with files up to 600 MB.",
  description:
    "Convert CSV to JSON in your browser. Handles quoted fields, any delimiter, Excel encodings and large files. Output arrays, objects or NDJSON. Nothing is uploaded.",
  category: "data-tools",
  icon: "code",
  keywords: [
    "csv to json",
    "free csv to json converter online",
    "convert csv to json no sign up",
    "csv to json large file",
    "tsv to json",
    "csv to ndjson",
    "excel csv to json",
    "csv parser online",
    "csv to json array of objects",
    "private csv converter",
  ],
  seoTitle: "Free Online CSV to JSON, No Sign-Up",
  seoDescription:
    "Free online CSV to JSON converter, no sign-up. Handles quoted fields, any delimiter and files up to 600 MB. Runs in your browser, nothing is uploaded.",
  intro:
    "Paste a CSV, or drop a file, and get valid JSON in a moment. This converter is free forever, needs no sign-up and runs entirely in your browser, so customer lists, exports and internal data never leave your device. It understands quoted fields, embedded commas and line breaks, any common delimiter and the encodings Excel produces, and it can stream files up to 600 MB without freezing the page. Very large files still depend on your device's memory.",
  howTo: [
    "Paste your CSV into the input box, or click Open CSV file, or drag a file onto the tool.",
    "Leave the delimiter on Auto-detect, or pick comma, semicolon, tab or pipe if you know it.",
    "Choose the output format: array of objects, array of arrays or JSON Lines.",
    "Set the options: first row as header, trimming, number and boolean conversion, empty line handling and pretty printing.",
    "If your file came from older Excel or a Western European system and accents look wrong, change the file encoding to Windows-1252.",
    "For large files, click Convert and watch the progress bar. Use Cancel if you need to stop.",
    "Review the preview and any warnings, then click Copy JSON or Download.",
  ],
  features: [
    "Converts CSV and TSV to JSON in the browser",
    "RFC 4180 quoted fields with embedded commas and line breaks",
    "Auto-detects comma, semicolon, tab and pipe delimiters",
    "Array of objects, array of arrays or NDJSON output",
    "Streams files up to 600 MB in a background worker",
    "Progress bar with cancel",
    "Encoding choices for Excel and Latin-1 files",
    "Optional number, boolean and null conversion",
    "Warnings for uneven rows and duplicate headers",
    "Copy and download with no server upload",
  ],
  related: ["json-to-csv-converter", "json-formatter", "text-file-splitter", "text-csv-file-merger"],
  dateModified: "2026-12-22",
  article: [
    {
      heading: "A CSV to JSON converter that keeps your data private",
      paragraphs: [
        "Many online converters upload your file to a server, where it may be stored, logged or scanned. That is a poor fit for payroll exports, customer lists, analytics dumps or anything covered by GDPR or similar rules. This tool parses the file locally using your own processor. There is no upload step, no account and no size quota tied to a server.",
        "You can disconnect from the internet after the page loads and the conversion still works, which is the simplest proof that your data stays with you.",
      ],
    },
    {
      heading: "Proper CSV parsing, not a simple split on commas",
      paragraphs: [
        "Real CSV files are messier than they look. A field can contain a comma, a quote or even a line break as long as it is wrapped in double quotes, and two quotes in a row stand for one literal quote. This converter follows those rules, so an address such as Springfield, IL or a note that spans two lines ends up in a single JSON value instead of breaking the row.",
        "It also removes the byte order mark that Excel adds, accepts both Windows and Unix line endings, and detects whether your file uses commas, semicolons, tabs or pipes. European exports that use semicolons work without any manual setup.",
      ],
    },
    {
      heading: "Choose the JSON shape you need",
      paragraphs: [
        "Use an array of objects when your first row holds column names and you want each record as a keyed object, which is the usual shape for APIs, databases and JavaScript code. Use an array of arrays when you want a compact table that keeps the header as the first row. Use JSON Lines, also called NDJSON, when you plan to load the data into tools that read one record per line, such as log processors, BigQuery imports or streaming pipelines.",
        "Optional type conversion turns numbers, true and false into real JSON types and empty cells into null, while IDs with leading zeros and very large integers stay as strings so no digits are lost.",
      ],
    },
    {
      heading: "Built for very large files",
      paragraphs: [
        "A 300 MB export would normally crash a browser tab if it were loaded into a text box. Here the file is read in small chunks by a background worker, converted row by row and assembled into a downloadable file piece by piece. A progress bar shows how far along it is, you can cancel at any time, and the page stays responsive.",
        "Pasted text of up to a few hundred thousand characters converts live as you type, while bigger inputs run in the background with the same progress display. If the converter finds uneven rows, duplicate headers or a quote that never closes, it tells you instead of silently producing wrong data.",
      ],
    },
  ],
  faqs: [
    {
      question: "Is my CSV file uploaded anywhere?",
      answer:
        "No. The file is read and converted inside your browser, and large files are processed by a background worker on your device. Nothing is sent to a server.",
    },
    {
      question: "How large a CSV can I convert?",
      answer:
        "Up to 600 MB. Large files are read in chunks instead of being loaded whole, and the JSON is built piece by piece, so memory use stays lower than with a whole-file read. Very large results are offered as a download, and the screen shows a preview of the first rows.",
    },
    {
      question: "Why do my accented letters look wrong?",
      answer:
        "The file probably uses a legacy encoding such as Windows-1252. Change the file encoding option and the preview updates. UTF-8 files, including those with a byte order mark, work by default.",
    },
    {
      question: "What happens to numbers like 007 or very long IDs?",
      answer:
        "When type conversion is on, values with leading zeros and integers too large to store exactly are kept as strings, so postal codes, phone numbers and long IDs are not damaged. Turn type conversion off to keep every value as a string.",
    },
    {
      question: "What if some rows have more or fewer columns?",
      answer:
        "Missing values become null, and extra values get names like column_5. The tool shows a warning with the number of affected rows so you can check the source.",
    },
    {
      question: "Which output should I choose for a database import?",
      answer:
        "Use JSON Lines if the importer reads one record per line, as many bulk loaders do. Use an array of objects for REST APIs and JavaScript code.",
    },
    {
      question: "My file is huge and the page slows down. What can I do?",
      answer:
        "Phones and low-memory devices can stop before 600 MB, because the browser needs room for the file and for the result. Try a computer, or cut the file into parts first with the Text File Splitter on this site and convert the parts one by one.",
    },
    {
      question: "How do I turn JSON back into CSV?",
      answer:
        "Use the JSON to CSV Converter on this site. It does the reverse and makes cells that start with = + - or @ safe, so a spreadsheet does not run them as formulas.",
    },
  ],
};

export default csvToJsonTool;
