export const jsonToCsvConverterTool = {
  slug: "json-to-csv-converter",
  name: "JSON to CSV Converter",
  h1: "JSON to CSV Converter (Free, No Upload)",
  tagline: "Turn JSON arrays and API responses into clean CSV for Excel and Google Sheets.",
  metaTitle: "JSON to CSV Converter - Free Online, No Upload",
  metaDescription:
    "Convert JSON to CSV in your browser. Flatten nested objects, choose the delimiter, handle arrays and download a file that opens in Excel. Free, private, no upload.",
  category: "data-tools",
  icon: "braces",
  keywords: [
    "json to csv converter",
    "convert json to csv online",
    "json to excel",
    "json array to csv",
    "flatten nested json to csv",
    "api response to csv",
    "json lines to csv",
    "json to csv without upload",
    "large json to csv",
  ],
  intro:
    "JSON is the format most APIs and apps use to hand out data, but spreadsheets want rows and columns. This converter turns a JSON array of records into a CSV file you can open in Excel, Google Sheets or any database tool. Paste your JSON or drop in a file, choose how nested objects and lists should be handled, and download the result. The work happens inside your browser in a background thread, so your data is never uploaded and the page stays responsive even with large files.",
  howTo: [
    "Paste your JSON into the box, or drop a .json file onto the file area. Files up to 50 MB are accepted.",
    "Choose a delimiter. Comma is the standard, semicolon suits many European versions of Excel, and tab gives a TSV file.",
    "Decide whether nested objects should be flattened into columns such as address.city, and how lists should be written.",
    "Press Convert to CSV. The result shows the number of rows and columns, plus a preview.",
    "Press Download .csv, or Copy CSV to paste the data straight into a sheet.",
  ],
  sections: [
    {
      heading: "What kinds of JSON can it convert",
      paragraphs: [
        "The most common input is an array of objects, where every object is one record, such as a list of customers or orders. The tool collects every key it finds and uses them as column names, so records that do not all have the same keys still line up, and missing values are left empty.",
        "If your JSON is a single object with one property that holds a list, for example an API response shaped like data followed by an array, the tool finds that list automatically and tells you it did so. Arrays of plain values become a single column, arrays of arrays become numbered columns, and a lone object becomes one row. Files written as JSON Lines, with one JSON value per line, are recognised as well.",
      ],
    },
    {
      heading: "Nested objects and lists",
      paragraphs: [
        "CSV is flat, so nested data needs a rule. With flattening switched on, an object such as an address with a city and a country becomes two columns named address.city and address.country. If you switch flattening off, the whole nested object is kept in one cell as JSON text.",
        "Lists inside a record are joined with semicolons when they contain only simple values, so a tags list reads as design; pdf. Lists that contain objects are always kept as JSON text, because there is no single correct way to spread them over columns. You can also ask for every list to stay as JSON.",
      ],
    },
    {
      heading: "Excel, encoding and spreadsheet safety",
      paragraphs: [
        "Excel sometimes misreads UTF-8 files, which turns accented letters or Urdu text into odd symbols. The option to add a UTF-8 marker to the download usually fixes this. If your Excel expects semicolons instead of commas, choose the semicolon delimiter. Values that contain the delimiter, quotes or line breaks are wrapped in quotes automatically, following the usual CSV rules.",
        "Spreadsheet programs can treat text that starts with an equals sign, plus, minus or at sign as a formula. If your data comes from people you do not trust, turn on formula protection, which adds a leading apostrophe to such text. Real numbers are left untouched.",
      ],
    },
    {
      heading: "Large files and privacy",
      paragraphs: [
        "Conversion runs in a Web Worker, so a big file does not freeze the page, and you can cancel at any time. The practical limit is 50 MB per file, because a browser has to hold the whole JSON text and the result in memory. Very large exports are better split first or converted with a command line tool.",
        "Nothing you paste or open leaves your device. Only your option choices are remembered in your browser, never your data.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my JSON uploaded to a server?",
      a: "No. The conversion runs in your browser. Your data is not sent anywhere and is not stored.",
    },
    {
      q: "How big a file can I convert?",
      a: "Up to 50 MB per file. Pasted text is limited to about five million characters, so use the file box for anything larger. Very big files need a lot of memory, and the tool shows a clear message if the browser runs out.",
    },
    {
      q: "What happens to nested objects?",
      a: "By default they are flattened into columns with dotted names such as address.city. Turn flattening off to keep each nested object as JSON text in one cell.",
    },
    {
      q: "Why do some cells look empty?",
      a: "If some records do not have a key that other records have, that cell is left empty. The tool tells you how many rows were missing columns.",
    },
    {
      q: "Why does Excel show strange characters?",
      a: "Excel can misread UTF-8 files. Keep the UTF-8 marker option switched on when you download, or import the file through the Data tab and choose UTF-8.",
    },
    {
      q: "Can it read JSON Lines files?",
      a: "Yes. If the text is not one valid JSON document but every line is valid JSON, the tool reads it as JSON Lines and tells you so.",
    },
  ],
  features: [
    "Arrays of objects, arrays of arrays, single objects and JSON Lines",
    "Automatic detection of a list inside an API response",
    "Flatten nested objects into dotted column names",
    "Comma, semicolon or tab delimiter",
    "Optional UTF-8 marker for Excel",
    "Optional protection against spreadsheet formulas",
    "Web Worker with cancel, files up to 50 MB",
    "100% private, no upload",
  ],
  schemaType: "WebApplication",
  maxFileMB: 50,
  related: ["csv-to-json", "json-formatter", "text-file-splitter"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default jsonToCsvConverterTool;
