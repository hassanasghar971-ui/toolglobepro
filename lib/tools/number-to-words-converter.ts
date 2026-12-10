export const numberToWordsConverterTool = {
  slug: "number-to-words-converter",
  name: "Number to Words Converter",
  h1: "Number to Words Converter: Cheque Amounts, Lakh and Crore, Ordinals and Lists",
  tagline: "Turn numbers and money amounts into words, in international or lakh and crore style, right in your browser.",
  metaTitle: "Free Number to Words Converter, No Sign-Up",
  metaDescription:
    "Free online number to words converter: cheque amounts, lakh and crore, ordinals and lists. No sign-up, runs in your browser.",
  category: "math-calculators",
  icon: "hash",
  keywords: [
    "number to words",
    "number to words converter",
    "amount in words for cheque",
    "numbers to words in lakh and crore",
    "convert amount to words rupees",
    "number to words with decimals",
    "ordinal numbers in words",
    "write number in words online",
    "convert list of numbers to words",
    "dollar amount in words",
  ],
  intro:
    "Free Forever, no sign-up and no watermark: type a number and read it in words straight away. It writes cheque and invoice amounts in rupees, dollars and other currencies, reads big numbers in lakh and crore or in millions and billions, and turns 21 into twenty-first. Everything happens in your browser, so your numbers are never uploaded.",
  howTo: [
    "Type a number into the box, tap Paste, or open a text file. Tap Load example to see it work first.",
    "Choose what you want: Number in words, Money for cheques and invoices, or Ordinal for 1st, 2nd and 3rd.",
    "Pick the number system. International says million and billion, and Pakistan and India says lakh and crore.",
    "For money, choose the currency and decide on the word only at the end and whether the currency name comes first.",
    "Copy the result, copy it with the numbers, download a .txt or CSV file, or share it.",
  ],
  sections: [
    {
      heading: "Three ways to read a number",
      paragraphs: [
        "Number in words reads the number as it is. A decimal such as 7.5 becomes seven point five, with each digit after the point read on its own, and a minus sign becomes the word minus. Money rounds to two decimal places and names the currency and its small unit, so 1250.50 in dollars becomes one thousand two hundred and fifty dollars and fifty cents.",
        "Ordinal turns a whole number into its position word. 21 becomes twenty-first, 112 becomes one hundred and twelfth, and the digits version, 21st, is shown next to it so you can copy either.",
      ],
    },
    {
      heading: "Lakh and crore, or million and billion",
      paragraphs: [
        "The same number is grouped differently in different places. In Pakistan and India, 1,234,567 is written 12,34,567 and read as twelve lakh thirty-four thousand five hundred and sixty-seven. Elsewhere it is one million two hundred and thirty-four thousand five hundred and sixty-seven. Switch the system with one tap and both the grouped number and the words follow.",
        "You can also choose whether the words include British-style and, whether numbers such as twenty-one use a hyphen, and whether the result is lowercase, Sentence case, Title Case or UPPERCASE. For cheques, the currency name can go first, and the word only can be added at the end.",
      ],
    },
    {
      heading: "Lists and exports",
      paragraphs: [
        "Paste one number per line to convert up to 2,000 at once. Each line gets its own card with a Copy button, a line that is not a number is flagged and explained without stopping the rest, and the whole list can be copied as plain words, as number equals words, or as tab-separated text that pastes into two spreadsheet columns. A CSV download is there too.",
      ],
    },
    {
      heading: "Limits you should know about",
      paragraphs: [
        "International numbers read up to 36 digits, and lakh and crore up to 19 digits. The words are English only. Urdu and Arabic digits are understood as input, but there are no Urdu words in the result. Banks and offices sometimes have their own wording rules, so for a legal document check the result against your own format.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this number to words converter free, and is my number uploaded?",
      a: "It is free forever, with no sign-up and no watermark. The converting is done by your browser on your own device, and your numbers are never uploaded or saved. Only your style choices are remembered in this browser.",
    },
    {
      q: "How do I get lakh and crore instead of million?",
      a: "Under Number system, tap Pakistan and India (lakh, crore). The tool then groups digits as 12,34,567 and reads them with lakh, crore, arab and kharab. Tap International to go back to million and billion.",
    },
    {
      q: "How do I write an amount in words for a cheque?",
      a: "Choose Money, pick your currency, and type the amount. Keep the word only switched on if your cheque uses it, and switch on Currency name first if you want the style Rupees one thousand only. Always check the wording against your bank's rules.",
    },
    {
      q: "What happens to decimals?",
      a: "In Number mode each digit after the point is read on its own, so 3.14 is three point one four. In Money mode the amount is rounded to two decimal places and the second part is read as cents, paise or the small unit of your currency.",
    },
    {
      q: "Should the words include and, as in one hundred and five?",
      a: "That is a style choice. British, Pakistani and Indian English usually say and, and American English often leaves it out. The Say and chip switches it on or off, and the hyphen chip does the same for twenty-one.",
    },
    {
      q: "How big a number can it read?",
      a: "International style reads up to 36 digits, up to decillions. Lakh and crore style reads up to 19 digits, up to shankh. Beyond that you will see a clear message instead of a wrong answer.",
    },
    {
      q: "Can I convert many numbers at once?",
      a: "Yes. Paste one number per line, up to 2,000 lines. Copy the words only, copy number equals words, copy tab-separated text for a spreadsheet, or download a .txt or CSV file. Lines that are not numbers are flagged and the rest still convert.",
    },
    {
      q: "Does it understand Urdu or Arabic digits, and does it write Urdu words?",
      a: "It reads Urdu and Arabic digits such as ۱۲۳ and ١٢٣ as input. The words it writes are English only, because correct Urdu number words need a full word list that this tool does not include.",
    },
  ],
  features: [
    "Number in words with decimals and negatives",
    "International or lakh and crore number systems",
    "Money amounts for 9 currencies, cheque style",
    "Ordinals such as twenty-first and 21st",
    "Convert up to 2,000 numbers at once",
    "Four letter-case styles, and, and hyphen options",
    "Copy, copy per line, .txt and CSV download, share",
    "Urdu and Arabic digits understood, no upload",
  ],
  schemaType: "WebApplication",
  maxFileMB: 1,
  related: [
    "percentage-calculator",
    "emi-calculator",
    "compound-interest-calculator",
    "unit-converter",
    "word-counter",
    "text-to-binary-converter",
  ],
  datePublished: "2026-12-14",
  dateModified: "2026-12-14",
};

export default numberToWordsConverterTool;
