export const tipCalculatorTool = {
  slug: "tip-calculator",
  name: "Tip Calculator and Bill Splitter",
  h1: "Tip Calculator and Bill Splitter: Work Out the Tip and Share the Bill",
  tagline: "Pick a tip, split the bill, and see what everyone owes in seconds.",
  metaTitle: "Free Tip Calculator, No Sign-Up",
  metaDescription:
    "Free online tip calculator and bill splitter. Work out the tip, split a bill between friends, or share it unevenly. No sign-up.",
  category: "math-calculators",
  icon: "sparkles",
  keywords: [
    "tip calculator",
    "bill splitter",
    "split bill calculator",
    "how much to tip",
    "tip and split calculator",
    "restaurant tip calculator",
    "split the bill unevenly",
    "tip before or after tax",
  ],
  intro:
    "This is a Free Forever tip calculator and bill splitter that runs in your browser. Type the bill, pick a tip, say how many people are paying, and see what each person owes straight away. Nothing is uploaded and there is no sign-up.",
  howTo: [
    "Type the bill amount. If your receipt shows tax separately, type it in the tax box too.",
    "Tap a tip chip such as 15, 18 or 20, or type your own percentage like 17.5.",
    "Set how many people share the bill with the plus and minus buttons.",
    "Read what each person pays. Pick a rounding style if you like round numbers.",
    "Copy the result, share it, or open the Split unevenly tab when people ordered different amounts.",
  ],
  sections: [
    {
      heading: "How the tip is worked out",
      paragraphs: [
        "The sum is simple. The tip is the bill times the tip percent divided by 100. The total is the bill plus tax plus the tip. Each person pays the total divided by the number of people.",
        "For example, a bill of 84.50 with an 18 percent tip gives a tip of 15.21 and a total of 99.71. Split between four people, that is 24.93 each. You can choose whether the tip is worked out on the bill before tax or on the bill with tax added.",
      ],
    },
    {
      heading: "Splitting evenly or by what people ordered",
      paragraphs: [
        "The first tab splits everything equally, which is what most groups do. If one person only had a drink and another had a full meal, use the Split unevenly tab instead.",
        "There you type what each person ordered. The tax and the tip are then shared in proportion, so someone who ordered twice as much pays twice as much tax and tip. If the cents do not divide perfectly, the leftover cent goes to the biggest order so the shares always add up to the total.",
      ],
    },
    {
      heading: "Rounding without the awkward cents",
      paragraphs: [
        "Nobody wants to pay 26.6175 each. You can round each share up or to the nearest whole number, or round the whole total instead. Rounding changes the tip a little, so the page shows the change and the real tip rate it ends up at.",
      ],
    },
    {
      heading: "The tip table",
      paragraphs: [
        "If you are not sure what to leave, the Tip table tab shows the tip, the total and each person's share for 0, 5, 10, 12, 15, 18, 20 and 25 percent side by side. Tap Use on a row and it jumps back to the main tab with that tip.",
      ],
    },
    {
      heading: "What this calculator does not do",
      paragraphs: [
        "It does not know how much people tip in your country, and it cannot tell whether your bill already includes a service charge. Check the receipt, then choose the percentage yourself. It also does not connect to any payment app, and the currency sign is only a label.",
      ],
    },
  ],
  faqs: [
    {
      q: "How much should I tip?",
      a: "That depends on the country, the place and the service, so this tool does not decide for you. Where tipping is expected, many people choose somewhere between 10 and 20 percent. Use the tip table to compare a few options quickly.",
    },
    {
      q: "Should I tip on the bill before or after tax?",
      a: "Both are common. Tipping before tax gives a slightly smaller tip. The Options card lets you choose either way, and the result updates at once.",
    },
    {
      q: "How do I split a bill equally?",
      a: "Type the bill, choose a tip, and set the number of people. The Each person pays row shows the share. The Tip and split tab does this by default.",
    },
    {
      q: "How do I split a bill when people ordered different amounts?",
      a: "Open the Split unevenly tab and type what each person ordered. Tax and tip are shared in proportion to those amounts, and you can copy the shares or download them as a CSV file.",
    },
    {
      q: "What if a service charge is already on the bill?",
      a: "Then you may not need to tip again. Set the tip to 0, or to a small extra percentage if you want to add something on top.",
    },
    {
      q: "Why do the shares sometimes not add up exactly?",
      a: "Money is rounded to the decimals you choose, so a share times the number of people can be a cent or two away from the total. In the uneven split the leftover cent is given to the biggest order so the shares match the total.",
    },
    {
      q: "Can I round to whole numbers?",
      a: "Yes. Choose to round each share up or to the nearest whole number, or round the total. The page shows how much the tip changed and the real tip rate.",
    },
    {
      q: "Does it work with my currency?",
      a: "You can pick a currency sign or type your own, choose 0 to 3 decimal places, and switch between 1,234,567 and 12,34,567 number styles. The sign is only a label and nothing is converted.",
    },
    {
      q: "Is my bill uploaded or saved?",
      a: "Nothing is uploaded. Your options, typed amounts and names are remembered in this browser only so the page is ready when you return. Reset all clears them.",
    },
  ],
  features: [
    "Tip chips plus a custom percentage",
    "Even split with plus and minus buttons",
    "Split unevenly by what each person ordered",
    "Tip before or after tax",
    "Five rounding styles with the real tip rate shown",
    "Tip table from 0 to 25 percent",
    "Copy, share and download shares as CSV",
    "Currency sign, decimals and Indian number style",
    "Free Forever, no sign-up, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "emi-calculator",
    "compound-interest-calculator",
    "unit-converter",
    "scientific-calculator",
    "vat-gst-calculator",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default tipCalculatorTool;
