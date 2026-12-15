export const markdownTableGeneratorTool = {
  slug: "markdown-table-generator",
  name: "Markdown Table Generator",
  h1: "Markdown Table Generator",
  tagline: "Build a Markdown table in a grid, or paste cells from a spreadsheet.",
  metaTitle: "Free Markdown Table Generator, No Sign-Up",
  metaDescription:
    "Free online Markdown table generator. Type in a grid or paste CSV and spreadsheet cells. Runs in your browser, no sign-up needed.",
  category: "document-text-helpers",
  icon: "hash",
  keywords: [
    "markdown table generator",
    "markdown table maker",
    "csv to markdown table",
    "excel to markdown table",
    "google sheets to markdown",
    "github markdown table",
    "markdown table editor",
    "markdown table to html",
  ],
  intro:
    "Writing a Markdown table by hand means counting dashes and lining up vertical bars, and one missing character breaks the whole thing. This free Markdown table generator takes that work away. Type into a simple grid, or paste cells copied from a spreadsheet, and the Markdown appears underneath as you go. It is free forever, needs no sign-up, and everything happens in your browser, so your data is never uploaded. Use it for a README, a wiki page, a forum post or your own notes.",
  howTo: [
    "Open the Build table tab and press Load example to see a finished table, or start typing in the empty grid.",
    "Type the header in the top row and your data below it. Use Add row and Add column when you need more space.",
    "Choose default, left, center or right alignment for each column from the menu above it.",
    "Or open Paste data, paste cells from a spreadsheet or CSV text, and press Make table.",
    "Pick Markdown or HTML in the Result card, then press Copy or Download.",
  ],
  sections: [
    {
      heading: "Build a table in the grid",
      paragraphs: [
        "Start with the grid on the Build table tab. The first row is the header, and every row after it is a body row. Add rows and columns with the buttons under the grid, remove them with the bin icons, and set each column to default, left, center or right alignment from the menu above it.",
        "Undo and Redo cover every change, so you can try things without worry. The Load example button fills the grid with a small price list, so you can see the finished result before you type anything.",
      ],
    },
    {
      heading: "Paste from a spreadsheet or CSV",
      paragraphs: [
        "Copy a block of cells in Excel, Google Sheets or a similar app and paste it into the Paste data tab. Tab-separated cells, comma-separated CSV and semicolon-separated text are detected automatically, and you can choose the separator yourself if the guess is wrong.",
        "Quoted values such as a name with a comma inside stay in one cell. Columns where every body value is a number are right-aligned for you. You can also paste an existing Markdown table to edit it in the grid.",
      ],
    },
    {
      heading: "Alignment, padding and special characters",
      paragraphs: [
        "Markdown marks alignment with colons in the line of dashes: a colon on the left means left, on both sides means center, on the right means right. The tool writes that line for you.",
        "The aligned option pads every cell so the table also looks tidy as plain text, while the compact option keeps each cell as short as possible. A pipe character inside a cell is escaped automatically with a backslash, and a line break becomes a br tag.",
      ],
    },
    {
      heading: "Where the result works",
      paragraphs: [
        "The output follows the table syntax used by GitHub-style Markdown, which most README files, wikis, note apps and documentation tools understand. A few very old or minimal Markdown viewers do not support tables at all, and some want a blank line before the table.",
        "If you need a web page instead, switch the result to HTML and copy a plain table element with header and body sections. Merged cells and multi-line cells are not part of Markdown tables, so this tool does not create them.",
      ],
    },
    {
      heading: "Privacy, limits and honesty",
      paragraphs: [
        "The table is built by code running in your own browser. Nothing is sent to a server and no account is needed. A small table and your options are remembered in this browser only, so they are there when you come back. Clear your site data to remove them.",
        "A table can have up to 200 rows and 20 columns, and pasted text can be up to 200,000 characters. Wide characters such as emoji can make padded plain text look uneven, although the table still renders correctly wherever Markdown is shown.",
      ],
    },
  ],
  faqs: [
    {
      q: "What is a Markdown table?",
      a: "It is a way to write a grid of text using plain characters: a header line, a line of dashes, and one line per row, with vertical bars between cells. Viewers such as GitHub turn that text into a real table.",
    },
    {
      q: "How do I turn an Excel or Google Sheets range into a Markdown table?",
      a: "Select the cells, copy them, open the Paste data tab and paste. The tool reads the tab-separated cells, shows the grid and writes the Markdown. Check the header row and the alignment, then copy the result.",
    },
    {
      q: "Why does my table show as plain text instead of a table?",
      a: "The usual causes are a missing line of dashes under the header, no blank line before the table, or a viewer that does not support tables. This tool always writes the dash line, so check the first and third causes in the place where you paste.",
    },
    {
      q: "How do I put a vertical bar inside a cell?",
      a: "Type it normally. The tool puts a backslash in front of it in the Markdown so it is not mistaken for a column break. In the HTML output it stays as a plain character.",
    },
    {
      q: "Can I add a line break inside a cell?",
      a: "Markdown table cells are one line each. A line break pasted from a spreadsheet becomes a br tag, which most viewers show as a new line inside the cell. Some strict viewers show the tag as text.",
    },
    {
      q: "Can I merge cells or add a caption?",
      a: "No. Markdown tables have no merged cells, captions or multi-line cells. If you need those, use the HTML result and edit it by hand.",
    },
    {
      q: "What does the aligned option change?",
      a: "It only adds spaces so the columns line up when you read the raw text. The table looks the same once it is shown by a Markdown viewer. Turn it off for shorter text.",
    },
    {
      q: "Can I edit a table I already have?",
      a: "Yes. Paste the existing Markdown table into the Paste data tab and press Make table. It opens in the grid with its alignment kept, and you can change it and copy the new version.",
    },
    {
      q: "Is my table uploaded, and is there a size limit?",
      a: "Nothing is uploaded. A table can have up to 200 rows and 20 columns, and pasted text up to 200,000 characters. Larger data is cut to those limits with a message.",
    },
  ],
  features: [
    "Type in a grid with a header row",
    "Paste spreadsheet cells, CSV text or an existing Markdown table",
    "Automatic detection of tab, comma and semicolon separators",
    "Default, left, center and right column alignment",
    "Aligned or compact Markdown text",
    "HTML table output with header and body sections",
    "Automatic escaping of vertical bars inside cells",
    "Undo and redo for every change",
    "Copy, download and share, free with no sign-up and nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "markdown-previewer",
    "csv-to-json",
    "json-to-csv-converter",
    "text-diff-checker",
    "word-counter",
    "case-converter",
  ],
  datePublished: "2026-12-19",
  dateModified: "2026-12-19",
};

export default markdownTableGeneratorTool;
