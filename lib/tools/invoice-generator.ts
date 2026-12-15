export const invoiceGeneratorTool = {
  slug: "invoice-generator",
  name: "Invoice, Quotation and Receipt Generator",
  h1: "Free Invoice Generator: Invoices, Quotations and Receipts",
  tagline: "Fill in your details, add items and print or save a clean document as a PDF.",
  metaTitle: "Free Invoice Generator, No Sign-Up",
  metaDescription:
    "Free online invoice generator: make an invoice, quotation or receipt, add your logo and save it as a PDF from your browser. No sign-up, no watermark.",
  category: "productivity-tools",
  icon: "file-text",
  keywords: [
    "invoice generator",
    "free invoice maker",
    "quotation maker",
    "receipt generator",
    "invoice template online",
    "create invoice pdf",
    "simple invoice generator no sign up",
    "invoice with logo",
  ],
  intro:
    "Free Forever and ready in a minute, this invoice generator lets a freelancer, a small shop or a student build a neat invoice, quotation or receipt without creating an account. You type your business details, add the items, choose a discount, a tax rate and an extra charge, and the totals update as you type. Then you print it or save it as a PDF through your browser. Nothing is uploaded, nothing is watermarked, and your details stay on your own device.",
  howTo: [
    "Pick Invoice, Quotation or Receipt at the top. Your details carry over between the three tabs.",
    "Type your business name, address and contact line. Add a logo if you want one. Tap Load example to see a finished document first.",
    "Fill in the client, the document number and dates, then add each item with a quantity and a price.",
    "Type a discount, a tax name and rate, an extra charge, or an amount already paid. Check the totals and the preview.",
    "Tap Print or save PDF and choose Save as PDF in the print window. You can also copy the text or download a CSV or HTML file.",
  ],
  sections: [
    {
      heading: "One page for invoices, quotations and receipts",
      paragraphs: [
        "A quotation tells a client what the work will cost. An invoice asks for payment. A receipt confirms that money arrived. They share most of their content, so this page keeps one set of details and changes only the title, the labels and the totals at the bottom.",
        "That means you can type a quotation, switch to the Invoice tab when the client agrees and print it without retyping anything. The receipt tab adds a paid-by line and shows the amount received.",
      ],
    },
    {
      heading: "How the totals are worked out",
      paragraphs: [
        "Each line is quantity times price, rounded to two decimals. The discount comes off the subtotal first, either as a percentage or a fixed amount. The tax rate you type is applied to the discounted amount, and an extra charge such as shipping is added after tax.",
        "On an invoice you can enter an amount already paid. The document then shows the deduction and the balance due. Because each step is rounded, the figures on the page add up exactly.",
      ],
    },
    {
      heading: "Your rates, your wording",
      paragraphs: [
        "There are no built-in tax tables. You type the tax name, such as VAT, GST or sales tax, and the rate you actually charge. The currency symbol is a plain label, so it works for any currency.",
        "Descriptions, notes and payment terms are free text, so you can write them in whichever language you use. Always check what an invoice must contain in your own country, because the rules differ.",
      ],
    },
    {
      heading: "Saving a PDF, and other ways to keep it",
      paragraphs: [
        "The Print or save PDF button opens your browser's print window with only the document in it. Choose Save as PDF as the destination and the browser creates the file. Pick A4 or US Letter first so the page size matches.",
        "You can also copy the document as plain text, download the items as a CSV for a spreadsheet, or download a single HTML file that you can open and print later.",
      ],
    },
    {
      heading: "Privacy and honest limits",
      paragraphs: [
        "Everything happens in your browser. Your details, items and logo are saved on this device only so they are ready next time, and Reset clears them. There is no sending by email, no payment link and no client database.",
        "This page does not give legal, tax or accounting advice. It lays out what you type, and it supports one tax rate per document.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this invoice generator really free?",
      a: "Yes. There is no sign-up, no limit on documents and no watermark. It runs in your browser, so there is no server cost to pass on.",
    },
    {
      q: "How do I save the invoice as a PDF?",
      a: "Tap Print or save PDF and, in the print window, set the destination to Save as PDF. Only the document is printed, with no menus or buttons.",
    },
    {
      q: "Can I make a quotation or a receipt too?",
      a: "Yes. Use the tabs at the top. Your details and items are shared, and the title, labels and totals change to suit each document type.",
    },
    {
      q: "Can I add my logo?",
      a: "Yes. Pick a PNG or JPG and it is shrunk in your browser and placed at the top left. It is remembered on this device only, and you can remove it at any time.",
    },
    {
      q: "Does it work out tax for my country?",
      a: "No. You type the tax name and the rate you charge, and it applies that one rate after the discount. There are no tax tables and no tax advice.",
    },
    {
      q: "Can I put several tax rates on one invoice?",
      a: "Not in this version. It supports one tax rate per document. If you need two, a spreadsheet or an accounting program is a better fit.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. Your details, items and logo stay in this browser. They are saved locally so they are there next time, and Reset clears them.",
    },
    {
      q: "How does the invoice number go up?",
      a: "Tap New document. It keeps your business details, clears the client and items, and raises the trailing number, so INV-009 becomes INV-010.",
    },
    {
      q: "Will it look the same on every device?",
      a: "Mostly, but the PDF comes from your browser's print window, so page breaks on a long item list can differ a little between browsers.",
    },
  ],
  features: [
    "Invoice, quotation and receipt in one page",
    "Line items with quantity, price and live line totals",
    "Percent or fixed discount, one typed tax rate and an extra charge",
    "Amount already paid with the balance due",
    "Optional logo kept on your device only",
    "A4 or US Letter and six accent colours",
    "Print or save as PDF with only the document on the page",
    "Copy as text, download CSV or download an HTML file",
    "No sign-up, no watermark and nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "vat-gst-calculator",
    "platform-fee-calculator",
    "profit-margin-calculator",
    "number-to-words-converter",
    "image-to-pdf-converter",
  ],
  datePublished: "2026-12-21",
  dateModified: "2026-12-21",
};

export default invoiceGeneratorTool;
