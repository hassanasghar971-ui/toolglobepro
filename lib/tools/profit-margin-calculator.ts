export const profitMarginCalculatorTool = {
  slug: "profit-margin-calculator",
  name: "Profit Margin Calculator",
  h1: "Profit Margin Calculator: Margin, Markup and ROAS",
  tagline: "Work out margin, markup, per-order profit and break-even ROAS, or check a whole price list at once.",
  metaTitle: "Free Profit Margin Calculator, No Sign-Up",
  metaDescription:
    "Free online profit margin calculator with markup, per-order profit, break-even ROAS and a bulk price list. No sign-up, nothing is uploaded.",
  category: "math-calculators",
  icon: "trending-up",
  keywords: [
    "profit margin calculator",
    "markup calculator",
    "margin vs markup",
    "break-even ROAS",
    "ROAS calculator",
    "profit per order",
    "bulk profit margin calculator",
    "selling price from margin",
    "ecommerce profit calculator",
    "gross margin calculator",
  ],
  intro:
    "This free profit margin calculator turns a cost and a selling price into profit, margin and markup in one tap. Then it goes further: it works out what a single order really earns after shipping, fees, returns and ad cost, shows the break-even ROAS for your ads, and checks a whole price list at once. It is free forever, needs no sign-up, and every sum is done on your own device, so your costs and prices never leave the page.",
  howTo: [
    "Pick a section: Margin and markup for a quick check, Per order profit for a full costing, ROAS and ads for campaigns, or Bulk list for many products.",
    "Type your numbers. Optional boxes can stay empty and count as zero. Change the currency symbol if you do not use a dollar sign.",
    "Read the result as you type. The top line is the number most people need, and every row has its own Copy button.",
    "In Margin and markup, switch between cost and price, price from margin, price from markup and cost from margin to work backwards from the margin you want.",
    "Use Copy all, Download CSV or Share to keep the result. Reset clears everything after a second tap, and Undo brings it back.",
  ],
  sections: [
    {
      heading: "Margin and markup are different numbers",
      paragraphs: [
        "Margin is profit divided by the selling price. Markup is profit divided by cost. Buy something for 40 and sell it for 100: profit is 60, margin is 60 percent and markup is 150 percent.",
        "Mixing the two is a common pricing mistake, because a 50 percent markup is only a 33.33 percent margin. This page shows both side by side, so you can see which one a supplier, a spreadsheet or an accountant is quoting.",
      ],
    },
    {
      heading: "What one order really earns",
      paragraphs: [
        "The selling price is not what you keep. The per order tab subtracts product cost, shipping you pay, packaging, a percentage fee, a fixed fee per order, ad cost and an allowance for returns.",
        "It then shows the break-even selling price and the price you would need for a net margin you choose. Fees are typed by you, because rates differ by seller, country and plan, and they change over time.",
      ],
    },
    {
      heading: "ROAS, break-even ROAS and ad cost of sales",
      paragraphs: [
        "ROAS is revenue divided by ad spend. A ROAS of 4 sounds healthy, but if your margin before ads is 25 percent, the break-even ROAS is also 4, so the ads earn nothing. Break-even ROAS is 100 divided by your margin before ads.",
        "The ROAS tab also shows ad spend as a share of revenue, the most you could spend and still break even, and the cost per order once you add an average order value.",
      ],
    },
    {
      heading: "Pricing a list in one go",
      paragraphs: [
        "Paste one product per line as name, cost, price and an optional quantity. Commas, semicolons and tabs all work, and a header line is skipped. Lines that cannot be read are listed instead of silently dropped.",
        "You get margin and markup for every row, overall totals, and a CSV for your spreadsheet. The list can hold up to 2000 products.",
      ],
    },
    {
      heading: "Honest limits",
      paragraphs: [
        "This is a planning tool, not accounting or tax advice. It does not know your platform fees, tax rules or shipping rates, so you enter them. Returns assume refunded items cannot be resold, which is the cautious choice.",
        "ROAS counts revenue, not profit, and cannot tell which ads caused a sale. Results are rounded to two decimals for display only.",
      ],
    },
  ],
  faqs: [
    {
      q: "What is the difference between margin and markup?",
      a: "Margin is profit as a share of the selling price. Markup is profit as a share of cost. The same sale always gives a smaller margin than markup, for example a 50 percent markup equals a 33.33 percent margin.",
    },
    {
      q: "How do I find the price for the margin I want?",
      a: "Open Margin and markup, choose Price from margin, then enter your cost and the margin. The price is cost divided by one minus the margin, so a 20 percent margin on a cost of 40 gives 50.",
    },
    {
      q: "Does the calculator know marketplace or payment fees?",
      a: "No. Fees change with plan, country and category, so you type the percentage and the fixed amount from your own account. That keeps the answer tied to your real rates.",
    },
    {
      q: "How are returns treated?",
      a: "Returns and refunds is the share of orders that come back. Those orders are assumed to refund the full price with the item not resalable, while shipping and fees are still paid. Leave it empty to ignore returns.",
    },
    {
      q: "What is break-even ROAS?",
      a: "It is the revenue you need for every unit of ad spend to cover the costs of the goods before ads. Below it, the ads lose money. Above it, they earn.",
    },
    {
      q: "Why does a ROAS of 4 not always mean profit?",
      a: "ROAS uses revenue, not profit. With a margin before ads of 25 percent, you need a ROAS of 4 just to break even, so anything lower is a loss.",
    },
    {
      q: "How do I format the bulk list?",
      a: "Put one product on each line: name, cost, price and, if you like, quantity. If your numbers use commas as decimals or thousands, separate the columns with a semicolon or a tab instead.",
    },
    {
      q: "Are my numbers uploaded or saved?",
      a: "Nothing is sent anywhere. Your entries are kept in this browser only so they are still there next time, and Reset clears them.",
    },
    {
      q: "Why do I see n/a in a result?",
      a: "A margin cannot be worked out when the price is zero, and a markup cannot be worked out when the cost is zero. The page shows n/a instead of a misleading number.",
    },
  ],
  features: [
    "Margin and markup shown side by side",
    "Work backwards: price from margin, price from markup, cost from margin",
    "Per order profit with shipping, fees, ad cost and returns",
    "Break-even selling price and price for a target margin",
    "ROAS, break-even ROAS and cost per order",
    "Bulk list of up to 2000 products with totals",
    "Copy any row, Copy all, Download CSV, Share",
    "Your own currency symbol and your own fee numbers",
    "Free, no sign-up, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "vat-gst-calculator",
    "utm-link-builder",
    "emi-calculator",
    "engagement-rate-calculator",
    "compound-interest-calculator",
  ],
  datePublished: "2026-12-21",
  dateModified: "2026-12-21",
};

export default profitMarginCalculatorTool;
