export const platformFeeCalculatorTool = {
  slug: "platform-fee-calculator",
  name: "Platform Fee Calculator",
  h1: "Platform Fee Calculator: What You Receive and What to Charge",
  tagline: "See what lands in your account after payment or marketplace fees, or the price to charge to keep a set amount.",
  metaTitle: "Free Platform Fee Calculator, No Sign-Up",
  metaDescription:
    "Free online fee calculator: see what you receive after payment or marketplace fees, or what to charge to keep a set amount. No sign-up.",
  category: "math-calculators",
  icon: "zap",
  keywords: [
    "platform fee calculator",
    "payment fee calculator",
    "stripe fee calculator",
    "paypal fee calculator",
    "fiverr fee calculator",
    "upwork fee calculator",
    "reverse fee calculator",
    "what to charge to receive amount",
    "bulk fee calculator",
    "net amount after fees",
  ],
  intro:
    "This free platform fee calculator answers two plain questions. If a customer pays you a certain amount, how much do you actually receive after the percentage and fixed fees? And if you want to keep a certain amount, how much must you charge? It also compares the same payment under several fee setups and checks a whole list of payments at once. It is free forever, needs no sign-up, and every sum is done on your own device, so your prices never leave the page.",
  howTo: [
    "Choose a tab: You receive, What to charge, Compare or Bulk amounts.",
    "Fill in the fees. Tap a typical rate to start, then edit the percentage and the fixed fee to match your own account.",
    "Type the payment amount, or the amount you want to keep. Add an extra percentage if currency conversion or an international card applies.",
    "Read the result as you type. The top rows show what you receive or what to charge, and every row has its own Copy button.",
    "Use Copy all, Download CSV or Share to keep the numbers. Reset clears everything after a second tap, and Undo brings it back.",
  ],
  sections: [
    {
      heading: "Why you receive less than the price",
      paragraphs: [
        "Most platforms take a percentage of each payment and sometimes a fixed amount on top. A payment of 100 with a 2.9 percent fee and a fixed 0.30 leaves 96.80, so the real fee is 3.20 percent, not 2.9.",
        "The fixed part matters most on small payments. On a payment of 5 the same fees take about 8.9 percent. The effective fee row shows this, so you can see which prices are worth charging.",
      ],
    },
    {
      heading: "Working out what to charge",
      paragraphs: [
        "To keep a set amount you cannot simply add the percentage to your price, because the percentage is taken from the larger, charged amount. The correct price is the amount you want plus the fixed fee, divided by one minus the percentage.",
        "The What to charge tab does this for you and also shows how much to raise your price by, so you can build the fees into a quote or a listing.",
      ],
    },
    {
      heading: "Comparing fee setups",
      paragraphs: [
        "The Compare tab puts one payment through your own rates and four typical presets: a card payment, a wallet checkout, a freelance marketplace seller fee and another freelance marketplace fee. The row that keeps the most is labelled.",
        "Presets are starting points only. Platforms change their rates, plans and country rules, so check the current fee page and edit the boxes. A payment processor and a marketplace also do different jobs, so this is a quick estimate, not a ranking.",
      ],
    },
    {
      heading: "Checking a list in one go",
      paragraphs: [
        "In Bulk amounts, paste one payment per line, with an optional name before the amount. Choose whether the amounts are what customers pay or what you want to receive.",
        "You get the fee, the amount you keep and the effective percentage for every line, plus totals and a CSV for your spreadsheet. Unreadable lines are listed rather than silently dropped.",
      ],
    },
    {
      heading: "Honest limits",
      paragraphs: [
        "The calculator uses one percentage and one fixed fee per payment. Tiered fees, monthly plans, withdrawal fees, buyer-side fees and taxes on fees are not included, and real platforms may round each fee slightly differently.",
        "This tool is not affiliated with any platform named on the page. It is a planning aid, not accounting or tax advice.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I work out what I receive after fees?",
      a: "Multiply the payment by the percentage fee, add the fixed fee, and subtract the total from the payment. For 100 with 2.9 percent and 0.30 fixed, the fee is 3.20 and you receive 96.80.",
    },
    {
      q: "How much should I charge to receive an exact amount?",
      a: "Add the fixed fee to the amount you want, then divide by one minus the percentage fee as a decimal. To keep 100 with 2.9 percent and 0.30 fixed, charge about 103.30.",
    },
    {
      q: "Why is my effective fee higher than the percentage?",
      a: "The fixed fee is spread over the payment. The smaller the payment, the bigger the share it takes, so a small order can pay a much higher effective rate than a large one.",
    },
    {
      q: "Are the preset rates guaranteed to be current?",
      a: "No. They are typical published rates that change over time and by country. Treat them as a starting point, check the platform's own fee page and edit the boxes.",
    },
    {
      q: "What is the extra percentage box for?",
      a: "It adds a second percentage on top of the main one, for example a currency conversion charge or an international card fee. Leave it empty when it does not apply.",
    },
    {
      q: "Can I use it for a marketplace commission?",
      a: "Yes. Enter the commission as the percentage and leave the fixed fee at zero. Add any per-order fixed fee in the fixed box.",
    },
    {
      q: "How does the bulk list work?",
      a: "Paste one payment per line, with an optional name, then an amount. Pick whether the amounts are what customers pay or what you want to keep. If your numbers contain commas, separate the columns with a semicolon or a tab.",
    },
    {
      q: "Does this include tax on my income?",
      a: "No. It only models the fees you type. Income tax, sales tax and tax on the fees themselves are outside its scope.",
    },
    {
      q: "Is anything uploaded or saved?",
      a: "Nothing is sent anywhere. Your entries are kept in this browser only so they are still there next time, and Reset clears them.",
    },
  ],
  features: [
    "See what you receive after percentage and fixed fees",
    "Reverse maths: the price to charge to keep a set amount",
    "Effective fee percentage, so small payments are not a surprise",
    "Editable typical rates for card, wallet and freelance platforms",
    "Extra percentage for currency conversion or international cards",
    "Compare the same payment under several fee setups",
    "Bulk list of up to 2000 payments with totals",
    "Copy any row, Copy all, Download CSV, Share",
    "Free, no sign-up, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "profit-margin-calculator",
    "percentage-calculator",
    "vat-gst-calculator",
    "work-hours-calculator",
    "emi-calculator",
    "compound-interest-calculator",
  ],
  datePublished: "2026-12-21",
  dateModified: "2026-12-21",
};

export default platformFeeCalculatorTool;
