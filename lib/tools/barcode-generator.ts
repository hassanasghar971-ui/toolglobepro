export const barcodeGeneratorTool = {
  slug: "barcode-generator",
  name: "Barcode Generator",
  h1: "Free Online Barcode Generator: Code 128, EAN-13, UPC-A, EAN-8 and Code 39",
  tagline: "Make one barcode or a whole list, with the check digit added for you.",
  metaTitle: "Free Barcode Generator, No Sign-Up",
  metaDescription:
    "Make Code 128, EAN-13, UPC-A, EAN-8 or Code 39 barcodes, one or many, and save PNG, SVG or a ZIP. Free online tool, no sign-up, nothing uploaded.",
  category: "generators",
  icon: "hash",
  keywords: [
    "barcode generator",
    "free barcode generator",
    "online barcode generator",
    "code 128 barcode generator",
    "ean 13 barcode generator",
    "upc a barcode generator",
    "ean 8 barcode generator",
    "code 39 barcode generator",
    "bulk barcode generator",
    "barcode maker",
    "ean 13 check digit calculator",
    "barcode label generator",
  ],
  intro:
    "This is a free online barcode generator that works on your phone and runs entirely in your browser. Choose Code 128 for order numbers and labels, EAN-13 or UPC-A for retail-style numbers, EAN-8 for small packs, or Code 39 for simple warehouse tags. Type a value and the barcode appears at once. For EAN and UPC you can type the digits without the last one, and the check digit is worked out and added for you. Need many? Paste one value per line and save every barcode as a ZIP of PNG or SVG files. It is Free Forever, needs no sign-up, and nothing you type is uploaded.",
  howTo: [
    "Pick the barcode type: Code 128, EAN-13, UPC-A, EAN-8 or Code 39.",
    "Type or paste your value. For EAN-13 type 12 digits, for UPC-A 11 digits, for EAN-8 7 digits, and the check digit is added.",
    "Choose Small, Medium or Large, and decide whether the number is printed under the bars.",
    "Press Download PNG for a picture, Download SVG for a file that stays sharp at any size, or Copy SVG code.",
    "To make many at once, open Many at once, paste one value per line, then press Make ZIP.",
  ],
  sections: [
    {
      heading: "Which barcode type should you choose?",
      paragraphs: [
        "Code 128 is the flexible one. It carries letters, digits and common symbols in a compact width, which makes it a good fit for order numbers, shelf labels and parcel tags. When a value is only digits and has an even length, the page packs the digits in pairs so the bars are shorter.",
        "EAN-13 and UPC-A are the retail formats: 13 digits in most of the world and 12 digits in North America. EAN-8 is the short version for small packs. Code 39 is older and simpler, with capital letters, digits and a few symbols, and you still see it on warehouse tags and ID badges.",
      ],
    },
    {
      heading: "What a check digit is",
      paragraphs: [
        "The last digit of an EAN or UPC number is a check digit. It is calculated from the other digits so that a scanner can notice a typing mistake. Type the number without its last digit and this page adds the right one. Type the whole number and it checks the last digit, then tells you what it should be if it is wrong.",
      ],
    },
    {
      heading: "Making many barcodes at once",
      paragraphs: [
        "Open the Many at once tab and paste one value per line, up to 300 lines. Each line gets its own barcode and its own message, so a bad line is marked in amber and the good ones are still made. Press Make ZIP to download all of them as PNG pictures or SVG files, numbered in the order you pasted them.",
        "Download list saves a CSV file with each input and the final value, check digit included, which is handy when you need the full numbers for a spreadsheet.",
      ],
    },
    {
      heading: "Printing tips that save wasted labels",
      paragraphs: [
        "Choose Large if you will print small and shrink, and keep the bars black on a white background. Do not stretch the picture in only one direction, because that changes the bar widths. Leave the blank margin on the left and right, since scanners need that quiet space.",
        "Print one label first and read it with the scanner or app you will really use. A barcode that looks perfect on screen can still fail if it is printed too small, too faint or on a curved bottle.",
      ],
    },
    {
      heading: "Honest limits",
      paragraphs: [
        "This page makes five linear barcode types. It does not make ISBN, GS1-128, Data Matrix, PDF417 or QR codes. A number made here is not registered to you. Shops and online marketplaces expect product numbers that were issued to your business, so use made-up numbers for practice, internal stock and your own labels only. Bars are black on white, and the digits under EAN and UPC bars sit in one line rather than the exact retail layout. The limit is 300 barcodes per batch.",
      ],
    },
  ],
  faqs: [
    {
      q: "What is the difference between Code 128 and EAN-13?",
      a: "Code 128 can hold letters, digits and symbols of any reasonable length, so it suits your own labels. EAN-13 holds exactly 13 digits and is the format printed on products sold in shops, which is why its last digit is a check digit.",
    },
    {
      q: "Why does the tool add a digit to my EAN or UPC number?",
      a: "The last digit is a check digit worked out from the others. If you type one digit short (12 for EAN-13, 11 for UPC-A, 7 for EAN-8) the tool adds it. If you type the full number, it checks the last digit and tells you the right one when it is wrong.",
    },
    {
      q: "Can I sell products with a barcode made here?",
      a: "A barcode made here is a picture of a number, and the number is not registered to you. Shops and marketplaces expect numbers issued to your business. Use made-up numbers for practice and internal stock, and get real product numbers from the official issuer in your country.",
    },
    {
      q: "Should I download PNG or SVG?",
      a: "PNG is a normal picture that works in any document or app. SVG is a drawing that stays sharp at any size, which is better when you will enlarge it or send it to a printer. If you are unsure, take PNG at Large size.",
    },
    {
      q: "How many barcodes can I make at once?",
      a: "Up to 300 lines per batch, saved in one ZIP. Press Cancel if a large batch is taking too long. For more, make several batches.",
    },
    {
      q: "Will every scanner read these barcodes?",
      a: "The bars follow the standard patterns, but reading also depends on print size, contrast and the scanner. Print one first and test it with the device you will use.",
    },
    {
      q: "Are the values I type sent anywhere or saved?",
      a: "No. Barcodes are drawn on your device and nothing is uploaded. This browser keeps only your option choices, like the type and the size, and never the values you type or paste.",
    },
    {
      q: "Why was my line marked in amber?",
      a: "Each line is checked on its own. A line is marked when it has the wrong number of digits for the type, a wrong check digit, or a character that the type cannot hold, such as an accented letter in Code 128. The message under the line says what to change.",
    },
    {
      q: "Why are the digits in my CSV missing a leading zero?",
      a: "Spreadsheet programs treat a column of digits as numbers and drop leading zeros. The file itself keeps them. Import the column as Text, or open the file in a text editor to see the full values.",
    },
  ],
  features: [
    "Code 128, EAN-13, UPC-A, EAN-8 and Code 39 in one page",
    "Check digit added for you, and wrong ones explained",
    "Many at once: paste one value per line, up to 300",
    "Save as PNG, SVG, or a ZIP of PNG or SVG files",
    "Copy the SVG code or the final value in one tap",
    "Small, Medium and Large sizes, with or without the number",
    "A list (CSV) of every line with its final value",
    "Each bad line is marked and explained, the good ones still work",
    "Works on a phone, and nothing is uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "qr-code-generator",
    "uuid-generator",
    "image-resizer",
    "image-format-converter",
    "csv-to-json",
    "hash-generator",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export default barcodeGeneratorTool;
