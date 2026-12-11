export const scientificCalculatorTool = {
  slug: "scientific-calculator",
  name: "Scientific Calculator",
  h1: "Scientific Calculator with Brackets, Trig, Logs, Memory and History",
  tagline: "Type a sum, see the answer as you go. Brackets, trig, logs, memory and history.",
  metaTitle: "Free Scientific Calculator, No Sign-Up",
  metaDescription:
    "Free online scientific calculator: brackets, trig in degrees or radians, logs, memory and history. No sign-up, runs in your browser.",
  category: "math-calculators",
  icon: "zap",
  keywords: [
    "scientific calculator",
    "online scientific calculator",
    "free scientific calculator",
    "calculator with brackets",
    "trigonometry calculator",
    "degrees and radians calculator",
    "factorial calculator",
    "log calculator",
    "calculator with history",
  ],
  intro:
    "Type a sum, press equals, and get the answer straight away. This free scientific calculator handles brackets, powers, roots, trigonometry in degrees or radians, logarithms, factorials, memory and a saved history. It is free forever, needs no sign-up, and everything runs in your browser, so nothing you type is sent anywhere.",
  howTo: [
    "Tap the keypad or type in the box. You can write things like (2+3)*4^2/8 or sin(30)+cos(60).",
    "Watch the live answer under the box. It updates as you type, so you can spot a typo before you press anything.",
    "Choose Degrees or Radians before using sin, cos or tan. Degrees is the default.",
    "Press = to save the answer in your history. Then tap +, -, × or ÷ to carry on from that answer.",
    "Use Copy result, Copy as text, Download or Share to take the answer with you.",
  ],
  sections: [
    {
      heading: "A calculator that shows the answer as you type",
      paragraphs: [
        "Most calculators make you press equals after every step. This one shows the result under the box while you type, using the usual order of operations: brackets first, then powers, then multiplication and division, then addition and subtraction. If you write 2+3*4 you get 14, not 20.",
        "You can write a whole expression in one go, which is handy for homework, spreadsheets, quick engineering checks and anything with nested brackets. Writing 2(3+4) or 2pi works too, because multiplication can be implied the way it is on paper.",
      ],
    },
    {
      heading: "Degrees, radians and clean angles",
      paragraphs: [
        "Trigonometry trips people up because the same number means different angles in degrees and radians. The Degrees and Radians buttons sit right above the keypad, so you always see which mode you are in. Inverse functions like asin and atan answer in the same mode.",
        "Angles that are multiples of 90 degrees come out exact. sin(180) gives 0 and cos(90) gives 0, not a tiny leftover like 6e-17. Answers are rounded to the number of digits you pick, so 0.1+0.2 shows 0.3.",
      ],
    },
    {
      heading: "Memory, Ans and history",
      paragraphs: [
        "Press = and the calculation goes into your history. Tap an operator straight afterwards and the calculator carries on from the last answer, or tap Ans to place it anywhere. M+, M-, MR and MC work like the memory keys on a handheld calculator.",
        "Your history and settings are kept in this browser only. You can edit an old calculation, reuse a result, copy it, or download the whole history as a text file or a CSV that opens in Excel.",
      ],
    },
    {
      heading: "What it does not do",
      paragraphs: [
        "This is a real-number calculator. It does not draw graphs, solve equations with variables, work with complex numbers or matrices, or convert units. Answers use standard double precision, so about 15 digits are reliable. For loans, percentages or unit changes, the related tools below are built for those jobs.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this scientific calculator really free?",
      a: "Yes. It is free forever, with no sign-up and no limit on how many calculations you do. It runs in your browser, so your numbers are not uploaded.",
    },
    {
      q: "How do I switch between degrees and radians?",
      a: "Use the Degrees and Radians buttons above the keypad. The choice is remembered on this device. In Degrees mode sin(30) is 0.5; in Radians mode you would write sin(pi/6).",
    },
    {
      q: "How do I type powers and roots?",
      a: "Use the ^ key for powers, so 2^10 is 1024, and x² for a quick square. For roots use the √ key or sqrt(), and cbrt() for cube roots. For other roots, raise to a fraction, such as 27^(1/3).",
    },
    {
      q: "What does the % key do?",
      a: "It divides by 100, so 50% is 0.5 and 200*10% is 20. For a remainder, use mod(a,b), for example mod(17,5) is 2. For bigger percentage jobs, the Percentage Calculator is quicker.",
    },
    {
      q: "Why does 0.1 + 0.2 show 0.3?",
      a: "Computers store decimals in binary, so the raw sum is 0.30000000000000004. The calculator rounds to the number of digits you choose, 12 by default, which hides that noise. You can pick 6, 8, 10, 12 or 15 digits in Settings.",
    },
    {
      q: "Is my calculation history private?",
      a: "Yes. History and settings are saved only in your own browser. They are never sent to a server. Clearing your browser data, or tapping Clear history, removes them.",
    },
    {
      q: "How big a factorial can it handle?",
      a: "Factorials work for whole numbers up to 170. Above that the answer is larger than a computer number can hold, so you get a message instead of a wrong result. The same limit applies to fact().",
    },
    {
      q: "Can I use my phone keyboard instead of the keypad?",
      a: "Yes. Turn on Phone keyboard in Settings and tapping the box will open your normal keyboard. By default the keypad is used and the keyboard stays hidden, which is faster for sums.",
    },
  ],
  features: [
    "Live answer while you type",
    "Brackets, powers, roots and implied multiplication",
    "Trig and inverse trig in degrees or radians",
    "ln, log, logb, factorial, nPr, nCr, gcd and lcm",
    "Memory keys and Ans to chain calculations",
    "Saved history with Edit, Use result and Copy",
    "Download history as .txt or .csv, plus Share",
    "Works on phones with a big keypad and no sign-up",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "unit-converter",
    "compound-interest-calculator",
    "emi-calculator",
    "age-calculator",
    "text-to-binary-converter",
  ],
  datePublished: "2026-12-15",
  dateModified: "2026-12-15",
};

export default scientificCalculatorTool;
