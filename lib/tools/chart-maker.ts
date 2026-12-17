const chartMakerTool = {
  slug: "chart-maker",
  name: "Chart Maker",
  h1: "Free Online Chart Maker: Bar, Line, Pie and Donut Charts",
  tagline: "Turn a short list of numbers into a clean chart picture, right on your phone.",
  metaTitle: "Free Online Chart Maker, No Sign-Up",
  metaDescription:
    "Make bar, column, line, pie or donut charts from pasted numbers and save PNG or SVG. Free online tool, no sign-up, nothing uploaded.",
  category: "data-tools",
  icon: "trending-up",
  keywords: [
    "chart maker online",
    "pie chart maker",
    "bar graph maker",
    "line chart maker",
    "donut chart maker",
    "make a chart from numbers",
    "chart maker no sign up",
    "graph maker free",
    "save chart as png",
  ],
  intro:
    "This free online chart maker draws a column, bar, line, pie or donut chart from numbers you type or paste, then saves it as a PNG or SVG picture. Free Forever, no sign-up, no watermark. Your numbers are turned into a chart on your own device and are never uploaded, so it is fine for school marks, shop sales or anything you would rather keep private.",
  howTo: [
    "Type your data in the box, one row per line: a label, a comma, then a number, like Jan, 120. Or tap Load example to see a finished chart at once.",
    "Add more numbers after the first one to draw more series. Put names on the first line, like Month, Sales, Costs, and they become the legend.",
    "Pick a chart type: Column, Bar, Line, Pie or Donut. Then choose colours, picture size and background.",
    "Add a title, and a symbol such as $ or Rs before the numbers if you want one. Turn numbers and grid lines on or off.",
    "Tap Download PNG for a picture you can post or put in a document, or Download SVG for a sharp version you can scale.",
  ],
  sections: [
    {
      heading: "Which chart type should you use?",
      paragraphs: [
        "Use a column or bar chart to compare amounts between groups, such as sales by month or marks by subject. Bar charts, drawn sideways, are easier to read when the labels are long.",
        "Use a line chart for something that changes over time, like daily steps or monthly savings. Use a pie or donut chart only for parts of one whole, with a few slices. Anything above about six slices gets hard to read.",
      ],
    },
    {
      heading: "Pasting straight from a spreadsheet",
      paragraphs: [
        "Copy two or more columns from a spreadsheet and paste them into the box. Tabs, commas and semicolons are all understood. Numbers such as 1,200, 1.200,50, $5 or 45% are read as numbers. Rows with no readable number are left out, and the tool tells you how many.",
        "If a file has words like Month and Sales on its first line, those become the legend names. You can also pick a CSV or text file instead of pasting.",
      ],
    },
    {
      heading: "Making the picture fit where you will use it",
      paragraphs: [
        "Wide (1200 by 675) suits slides, documents and most websites. Square (1080 by 1080) and Tall (1080 by 1350) suit social posts. The Transparent background leaves out the background so the chart sits on any colour, and the Dark background suits dark slides.",
        "The colour-blind safe palette uses colours that stay apart for most kinds of colour blindness. Every chart also shows the numbers or percentages, so colour is never the only clue.",
      ],
    },
    {
      heading: "Keeping your data",
      paragraphs: [
        "Your data and options are kept in this browser so they are still there the next time you visit. The page does not send them anywhere. If you want a copy, or want to move to another phone, use Download backup and later Restore from backup.",
      ],
    },
    {
      heading: "What it does not do",
      paragraphs: [
        "It makes simple, single-purpose charts. There are no stacked or combined charts, no trend lines and no custom axis ranges. If your data has more than 200 rows, or more than 6 columns of numbers, the extra rows and columns are left out and you are told.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my data uploaded anywhere?",
      a: "No. The chart is drawn in your browser on your device. Nothing is sent to a server. Your data is kept in this browser only, so it is there when you come back.",
    },
    {
      q: "How do I make a pie chart from my numbers?",
      a: "Type one row per slice, like Rent, 500, then choose Pie. Each slice shows its percentage, and the legend shows the name and the number. Rows with zero or negative numbers cannot be drawn in a pie and are left out.",
    },
    {
      q: "Can I paste from Excel or Google Sheets?",
      a: "Yes. Copy the cells and paste them into the data box. Tabs between columns are understood. A first row of names is used for the legend.",
    },
    {
      q: "How do I draw more than one line or set of bars?",
      a: "Add more numbers after the label on each row, for example Jan, 120, 80. Up to six number columns can be drawn together. Pie and donut charts use only the first column.",
    },
    {
      q: "What is the difference between PNG and SVG?",
      a: "PNG is a normal picture that works everywhere. SVG is made of lines and shapes, so it stays sharp at any size and can be edited in a design app. Fonts in an SVG come from the device that opens it.",
    },
    {
      q: "Can I add a currency symbol or a percent sign?",
      a: "Yes. Type the symbol in the box for before the numbers, such as $ or Rs, or after the numbers, such as %. It is shown on the numbers and the axis.",
    },
    {
      q: "Why are some labels missing along the bottom?",
      a: "When there are many rows, there is not room for every label, so some are skipped or shortened. Use fewer rows, shorter labels, or the Bar chart type, which has more room for names.",
    },
    {
      q: "Does the chart have a watermark?",
      a: "No. The saved PNG and SVG contain only your chart, title and legend.",
    },
    {
      q: "Are there any limits?",
      a: "Each chart can use up to 50,000 characters, 200 rows and 6 columns of numbers. Pie and donut charts join anything beyond 12 slices into one Other slice.",
    },
  ],
  features: [
    "Column, bar, line, pie and donut charts",
    "Several series in one chart, with a legend",
    "Paste straight from a spreadsheet",
    "Save as PNG or SVG, no watermark",
    "Wide, square and tall picture sizes",
    "Light, dark or transparent background",
    "Colour-blind safe palette",
    "Backup and restore of your data",
    "Private: nothing is uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "csv-to-json",
    "csv-cleaner",
    "percentage-calculator",
    "color-palette-generator",
    "svg-to-png-converter",
    "image-format-converter",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export { chartMakerTool };
export default chartMakerTool;
