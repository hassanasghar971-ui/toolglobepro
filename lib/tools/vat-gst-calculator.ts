export const vatGstCalculatorTool = {
  slug: "vat-gst-calculator",
  name: "VAT, GST and Sales Tax Calculator",
  h1: "VAT, GST and Sales Tax Calculator: Add Tax, Remove Tax and Total a Bill",
  tagline: "Add or remove tax, apply a discount, or total a whole bill in seconds.",
  metaTitle: "Free VAT & GST Calculator, No Sign-Up",
  metaDescription:
    "Free online VAT, GST and sales tax calculator. Add or remove tax, work out a discount, and total a bill with many items. No sign-up.",
  category: "math-calculators",
  icon: "trending-up",
  keywords: [
    "gst calculator",
    "vat calculator",
    "sales tax calculator",
    "add tax to price",
    "remove gst from total",
    "price before tax calculator",
    "discount and tax calculator",
    "cgst sgst split",
  ],
  intro:
    "This is a free forever VAT, GST and sales tax calculator with no sign-up. Type a price and a tax rate to add tax, take tax out of a total, apply a discount first, or total a whole bill where each item has its own rate. Everything runs in your browser, so your numbers are never uploaded.",
  howTo: [
    "Pick a tab: Add or remove tax, Discount and tax, or Bill with many items.",
    "Type your price and choose a tax rate with the chips or type your own, such as 18 or 7.5.",
    "Read the answer straight away. Tap Copy next to any line, or use the bar at the bottom to copy the whole result.",
    "Open Display options to set a currency sign, decimal places, number style, or to split the tax into two halves.",
    "For a bill, add one item per row, then copy the bill or download it as a CSV file for a spreadsheet.",
  ],
  sections: [
    {
      heading: "Add tax to a price, or take it out of a total",
      paragraphs: [
        "To add tax, the calculator multiplies the price by the rate and adds the result. A price of 1,000 at 18 percent has 180 of tax, so the total is 1,180.",
        "To remove tax, it divides the total by one plus the rate. This matters because subtracting 18 percent of 1,180 gives 967.60, which is wrong. The correct price before tax is 1,000, with 180 of tax inside the total.",
        "The Reverse it button moves your answer into the box and flips the direction, so you can check a result both ways.",
      ],
    },
    {
      heading: "Discount first, then tax",
      paragraphs: [
        "The discount tab takes a percentage or a fixed amount off the original price, then adds tax on the discounted price. For 2,500 with 20 percent off and 18 percent tax, you save 500, the discounted price is 2,000, the tax is 360 and you pay 2,360.",
        "If the discount is bigger than the price, it stops at the price, so you never see a negative total.",
      ],
    },
    {
      heading: "Totalling a bill with different rates",
      paragraphs: [
        "Add one row per item with a price, a quantity and, if needed, its own rate. Items with no rate use the default rate at the top. The totals are grouped by rate, so you can see how much tax belongs to each rate.",
        "Tick the box if the prices you typed already include tax, and the calculator works backwards for every item.",
      ],
    },
    {
      heading: "Rounding and number style",
      paragraphs: [
        "Each amount is rounded to the decimal places you choose, one item at a time, and the totals add the rounded items. An invoice from another system may round at a different step and land a cent away.",
        "You can show numbers as 1,234,567, as 12,34,567 (lakh and crore style), or with no commas. The currency sign is only a label.",
      ],
    },
    {
      heading: "What this calculator does not do",
      paragraphs: [
        "It does not know your country's rates, exemptions or filing rules, so you enter the rate yourself. It is plain arithmetic and not tax, legal or accounting advice. It has no currency conversion, no tax on tax and no withholding.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I add GST or VAT to a price?",
      a: "Open Add or remove tax, choose Add tax, type the price before tax and pick the rate. The tool shows the tax amount and the total. For example, 1,000 at 18 percent gives 180 of tax and a total of 1,180.",
    },
    {
      q: "How do I remove GST or VAT from a total?",
      a: "Choose Remove tax and type the price that already includes tax. The tool divides by one plus the rate, so 1,180 at 18 percent gives a price before tax of 1,000 and 180 of tax. Subtracting the percentage from the total would give a wrong answer.",
    },
    {
      q: "Which tax rate should I use?",
      a: "This tool does not know your country's rates, and rates change and can differ by item. Use the rate printed on your invoice or published by your tax office.",
    },
    {
      q: "Does it work for US sales tax?",
      a: "Yes. The maths is the same. Type the combined state and local rate for your area. Some items are exempt, so check what applies to your purchase.",
    },
    {
      q: "How does the discount tab work?",
      a: "It takes the discount off the original price first and then adds tax on the lower price. You can use a percentage or a fixed amount. If a seller works out tax a different way, follow the receipt they give you.",
    },
    {
      q: "Can I split the tax into two halves?",
      a: "Yes. Tick the split option in Display options and the tax is shown as two equal halves, for example for CGST and SGST. If the tax cannot be halved exactly, the second half takes the leftover cent.",
    },
    {
      q: "Can I use different rates for different items?",
      a: "Yes. In the bill tab each item can have its own rate. Items with an empty rate use the default rate. The totals are grouped by rate so you can see the tax for each one.",
    },
    {
      q: "Why is my total a cent different from an invoice?",
      a: "Each item is rounded to your chosen decimal places and the totals add those rounded items. Another system may round only at the end, which can change the last digit.",
    },
    {
      q: "Is anything uploaded or saved?",
      a: "Nothing is uploaded. Your options, typed numbers and item names are saved in this browser on this device so the page is ready next time. Clearing your browser data removes them.",
    },
  ],
  features: [
    "Add tax or remove tax from a total",
    "Discount by percent or by amount, then tax",
    "Bill with up to 100 items and a rate for each item",
    "Totals grouped by tax rate",
    "Split the tax into two equal halves",
    "Currency sign, decimal places and lakh style numbers",
    "Copy any line, copy the whole result, share or download a CSV",
    "Works on a phone with large touch buttons",
    "Free forever, no watermark, no sign-up, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "emi-calculator",
    "compound-interest-calculator",
    "number-to-words-converter",
    "scientific-calculator",
    "unit-converter",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default vatGstCalculatorTool;
