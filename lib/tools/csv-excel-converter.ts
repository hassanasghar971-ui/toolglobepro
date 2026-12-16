export const csvExcelConverterTool = {
  slug: "csv-excel-converter",
  name: "CSV and Excel Converter",
  h1: "Free CSV to Excel and Excel to CSV Converter",
  tagline:
    "Turn CSV files into real Excel workbooks, or Excel sheets into CSV, right on your phone. Nothing is uploaded.",
  metaTitle: "Free CSV and Excel Converter, No Sign-Up",
  metaDescription:
    "Convert CSV to Excel (.xlsx) or Excel to CSV online on your phone. Free, no sign-up, no uploads. Keeps leading zeros and commas inside quotes.",
  category: "converters",
  icon: "refresh",
  keywords: [
    "csv to excel converter",
    "excel to csv converter",
    "convert csv to xlsx",
    "xlsx to csv",
    "csv to xlsx online",
    "open csv file in excel",
    "convert excel sheet to csv",
    "batch convert csv to excel",
  ],
  intro:
    "CSV and Excel Converter turns CSV text or CSV files into proper Excel workbooks, and turns the sheets of an Excel file back into CSV. Choose a file or paste your rows, check the preview, and download the result. It is free forever, needs no sign-up, and your files are read on your own device, never uploaded. You can convert several CSV files at once, either as one workbook with a sheet for each file, or as separate Excel files in one ZIP.",
  howTo: [
    "Pick a direction: CSV to Excel, or Excel to CSV.",
    "Choose your files, or paste CSV text. Tap Load example to see how it works first.",
    "Check the options: separator, header row, numbers and dates. Auto usually works for the separator.",
    "Look at the preview and the counts of numbers, dates and text it found.",
    "Tap Download. For Excel to CSV, pick a sheet first, or download every sheet in a ZIP.",
  ],
  sections: [
    {
      heading: "Why convert a CSV into a real Excel file",
      paragraphs: [
        "A CSV file is only text. When you open it in a spreadsheet app, the app guesses what each value is. It may drop leading zeros from codes and phone numbers, turn long numbers into scientific notation, or change a date into a different format.",
        "A real .xlsx file stores each value with its type, so text stays text and numbers stay numbers. It also lets you add a bold header row, a frozen top row and sensible column widths, so the file is ready to read.",
      ],
    },
    {
      heading: "What happens to your data",
      paragraphs: [
        "Values with a leading zero, such as 00123, stay as text. Numbers of more than 15 digits stay as text too, because spreadsheets lose the digits after the fifteenth. Dates written as year-month-day become real dates. Text that starts with an equals sign is stored as text, never as a formula.",
        "If you would rather keep every value as text, turn off the number and date options. The counts under the result show how many cells were treated as numbers, dates and text before you download.",
      ],
    },
    {
      heading: "Several CSV files at once",
      paragraphs: [
        "Add up to ten CSV files and choose one of two layouts. The first makes a single workbook with one sheet per file, named after the file. The second makes a separate Excel file for each CSV and puts them in a ZIP.",
        "Each file gets its own separator detection, so one file can use commas and another semicolons.",
      ],
    },
    {
      heading: "Excel to CSV, sheet by sheet",
      paragraphs: [
        "Open an .xlsx file and the page lists its sheets. Pick one to preview it, then download it as CSV or copy the text. If the workbook has several sheets, you can download all of them in one ZIP.",
        "Dates are recognised from the cell's number format and written as year-month-day. You can choose comma, semicolon or tab as the separator, and add a byte-order mark so Excel shows accents correctly.",
      ],
    },
    {
      heading: "Honest limits",
      paragraphs: [
        "This tool reads and writes values, not formulas or styling. A formula that Excel never calculated shows as empty, and colours, charts and macros are not carried over. Old .xls files and password-protected workbooks cannot be opened.",
        "To keep your phone responsive, each file is limited to 4 MB and the total to 250,000 cells. Very large files are better converted on a computer.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I convert a CSV file to Excel on my phone?",
      a: "Choose the CSV file or paste its text on the CSV to Excel tab, check the preview, then tap Download Excel file. The .xlsx file is saved to your downloads and opens in Excel, Google Sheets or similar apps.",
    },
    {
      q: "Why did my leading zeros disappear in Excel before?",
      a: "Spreadsheet apps turn 00123 into 123 when they open a CSV. Here, values with a leading zero are written as text, so they stay exactly as you typed them.",
    },
    {
      q: "Does it work with semicolon or tab separated files?",
      a: "Yes. Auto detects commas, semicolons and tabs from the first line. If it guesses wrong, choose the separator yourself and the preview updates at once.",
    },
    {
      q: "What does the numbers and dates option do?",
      a: "It decides whether plain numbers and year-month-day dates become real numbers and dates in the workbook. Turn both off if you want every cell kept as text.",
    },
    {
      q: "Can I convert many files in one go?",
      a: "You can add up to ten CSV files. Download them as one workbook with a sheet for each file, or as separate Excel files inside a ZIP.",
    },
    {
      q: "Why does my Excel file show an empty cell where a formula was?",
      a: "The tool reads the last saved value, and formulas are not run here. If the file was saved without calculating, there is no value to read. Open it in Excel, save it, and try again.",
    },
    {
      q: "Does the Excel to CSV side handle several sheets?",
      a: "Yes. Pick a sheet to preview and download it, or tap Download all sheets to get one CSV per sheet in a ZIP.",
    },
    {
      q: "Is my file uploaded anywhere?",
      a: "No. The file is read and converted on your device. Only your option choices are remembered in this browser, and you can turn that off.",
    },
    {
      q: "Why can it not open my old .xls file?",
      a: "Old .xls files use a different format. Open the file in Excel or a spreadsheet app, use Save As, pick .xlsx, and then choose that file here.",
    },
  ],
  features: [
    "CSV to Excel (.xlsx) with a bold, frozen header row",
    "Excel to CSV for any sheet, or all sheets in a ZIP",
    "Several CSV files into one workbook or a ZIP of workbooks",
    "Keeps leading zeros, long numbers and quoted commas",
    "Auto-detects comma, semicolon and tab separators",
    "Real dates for year-month-day values",
    "Preview with counts of numbers, dates and text",
    "Byte-order mark option for accents in Excel",
    "Free, no sign-up, no uploads",
  ],
  schemaType: "WebApplication",
  related: [
    "csv-to-json",
    "json-to-csv-converter",
    "csv-cleaner",
    "text-csv-file-merger",
    "zip-creator-extractor",
    "markdown-table-generator",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export default csvExcelConverterTool;
