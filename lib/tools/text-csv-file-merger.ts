import type { ToolDefinition } from "@/lib/types";

export const textCsvFileMergerTool: ToolDefinition = {
  slug: "text-csv-file-merger",
  name: "Text & CSV File Merger",
  h1: "Free Text & CSV File Merger: Combine Files Online",
  tagline:
    "Drop several text or CSV files, set the order and download one merged file.",
  metaTitle: "Free Online CSV & Text Merger, No Sign-Up",
  metaDescription:
    "Free online tool to merge text and CSV files into one, no sign-up needed. Keep one CSV header, sort files, handle big files. Runs in your browser, no upload.",
  category: "file-tools",
  icon: "file-text",
  keywords: [
    "merge csv files online",
    "combine multiple text files into one",
    "concatenate text files online",
    "merge csv files with the same header",
    "join log files into one file",
    "combine txt files online free",
    "merge csv files without repeating header",
    "append text files online",
  ],
  intro:
    "This free online file merger needs no sign-up. Drop two or more text, CSV or log files, put them in the order you want and download one merged file. It runs in your browser, nothing is uploaded, and the tool is free forever.",
  howTo: [
    "Press Add files or drop your files on the page. You can also press an example button to see how it works.",
    "Set the order with the up and down arrows, or use the sort chips (A to Z, smallest first, newest first and more).",
    "For CSV files, turn on CSV mode so only the header row of the first file is kept.",
    "Choose what goes between files: a new line only if needed, a blank line, nothing, or a custom title line with the file name.",
    "Check the preview, then download the merged file. You can also copy it, share it or save a report.",
  ],
  sections: [
    {
      heading: "Merging files without opening each one",
      paragraphs: [
        "Joining files by hand means opening each one, copying everything and pasting it into a new document. With big exports that is slow, and one wrong paste ruins the result. This tool reads your files in the order you choose and builds one new file from them.",
        "Everything happens on your device. The files are never uploaded, and the page only keeps references to them. Only the first and last bytes of each file are inspected, so even large files do not have to be loaded into memory all at once.",
      ],
    },
    {
      heading: "Merging CSV files with the same columns",
      paragraphs: [
        "When you export a report every month, each CSV starts with the same header row. If you simply glue the files together, that header repeats in the middle of your data. CSV mode keeps the header of the first file and removes the first line of all the others.",
        "The tool compares the header text of each file with the first one and warns you if they differ. It does not match columns by name, so the files must have the same columns in the same order. Files with different layouts need a spreadsheet or a script instead.",
      ],
    },
    {
      heading: "Order, separators and file names",
      paragraphs: [
        "Sorting by name uses natural order, so file2 comes before file10. You can also sort by size or by last modified date, reverse the list, or move single files with the arrows. The result updates as soon as you change anything.",
        "Between files you can add a new line only when a file does not end with one, a blank line, or nothing at all. The custom line option writes a title before each file, such as === monday.log ===, using {name} for the file name and {n} for the number. That is handy for logs and notes. The output name is filled in for you, and you can change it.",
      ],
    },
    {
      heading: "Limits and what this tool is not for",
      paragraphs: [
        "You can add up to 300 files and 600 MB in total. The tool works with UTF-8 text. Files that look binary or are saved as UTF-16 are skipped and listed, because joining them byte by byte would give a broken file. If your files use different encodings, the merged file may show garbled characters.",
        "Copying the merged text is limited to results of 5 MB, so use Download for bigger ones. On some phones a very large merge can fail because of memory. Do not use this tool for Excel (.xlsx) files, PDFs or images. Also remember that joining two JSON files gives an invalid JSON file, because it contains two separate roots.",
      ],
    },
  ],
  faqs: [
    {
      q: "Are my files uploaded anywhere?",
      a: "No. The files are read and merged inside your browser. Nothing is uploaded, stored or logged, and the tool keeps working offline after the page has loaded.",
    },
    {
      q: "How do I merge CSV files and keep only one header row?",
      a: "Add the files, turn on CSV mode and check the order. The header row of the first file is kept and the first line of every other file is removed. If a header differs, the tool shows a warning.",
    },
    {
      q: "What happens when a file does not end with a line break?",
      a: "With the default separator, the tool adds a new line only when it is missing, so the last line of one file does not get glued to the first line of the next. Choose Glue together if you want the files joined exactly as they are.",
    },
    {
      q: "How many files and how much data can I merge?",
      a: "Up to 300 files and 600 MB in total. Files are not read completely, so memory use stays low, but a very large merge can still fail on a phone with little memory. Try a desktop browser in that case.",
    },
    {
      q: "Why was one of my files skipped?",
      a: "The tool skips empty files (you can change that) and files that look binary or are saved as UTF-16. The reason is shown next to the file name under Skipped.",
    },
    {
      q: "Can I merge Excel, PDF or JSON files?",
      a: "No. This tool is for plain text, CSV, log, markdown and similar files. Excel and PDF files are not plain text, and joining JSON files would make invalid JSON.",
    },
    {
      q: "How can I put the file name above each file?",
      a: "Choose Custom line under Between files and use a pattern such as === {name} ===. The line is written before each file, with the real file name and the file number filled in.",
    },
  ],
  features: [
    "Merge up to 300 text, CSV or log files, 600 MB in total",
    "CSV mode keeps one header row and warns about mismatched headers",
    "Sort by name, size or date, or move files with the arrows",
    "Custom title line per file, with the file name and number",
    "Preview, download, copy, share, report and file list export",
    "Runs in your browser, nothing is uploaded",
  ],
  schemaType: "WebApplication",
  maxFileMB: 600,
  related: ["text-file-splitter", "csv-to-json", "json-to-csv-converter"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default textCsvFileMergerTool;
