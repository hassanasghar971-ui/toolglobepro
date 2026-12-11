export const randomNumberGeneratorTool = {
  slug: "random-number-generator",
  name: "Random Number Generator",
  h1: "Random Number Generator: Numbers, Dice, Coin and Lottery",
  tagline: "Pick random numbers in any range, roll dice, flip a coin or draw lottery lines in one tap.",
  metaTitle: "Free Random Number Generator, No Sign-Up",
  metaDescription:
    "Free online random number generator. Pick numbers in any range, roll dice, flip a coin or draw lottery numbers. No sign-up, nothing uploaded.",
  category: "generators",
  icon: "refresh",
  keywords: [
    "random number generator",
    "random number picker",
    "pick a number between 1 and 100",
    "random number without repeats",
    "dice roller",
    "coin flip",
    "lottery number generator",
    "random decimal generator",
    "raffle number generator",
  ],
  intro:
    "Need a number fast? This free random number generator picks one or thousands in any range you choose, rolls dice, flips a coin and draws lottery or raffle lines. It is free forever, needs no sign-up, and everything happens in your browser, so nothing you type is uploaded. Every draw uses your device's secure random source, and each value in your range has exactly the same chance of appearing.",
  howTo: [
    "Pick a tab at the top: Numbers, Dice, Coin or Lottery.",
    "Set your range or rules, or tap a quick preset such as 1 to 100, 2d6 or 6 of 49.",
    "Tap the big button in the bottom bar: Generate, Roll dice, Flip or Draw numbers.",
    "Turn on No repeats when every number must be different, like names drawn from a hat.",
    "Copy the result, download it as a text file or share it. Tap the button again for a fresh draw.",
  ],
  sections: [
    {
      heading: "How the numbers are picked",
      paragraphs: [
        "Your browser has a built-in secure random source, and this page uses it for every draw. To keep things fair, the page throws away the rare values that would make small numbers slightly more likely, which is a common flaw in quick random number scripts. The result is that 1 is as likely as 100 when you pick between them.",
        "There is no seed, so a sequence can never be replayed. That is good for fairness, but it means you cannot reproduce yesterday's list. If you need a repeatable sequence for testing, a seeded generator in your own code is the better tool. This page is also not a password generator. For passwords, use the Password Generator on this site.",
      ],
    },
    {
      heading: "Unique numbers, decimals, dice and coins",
      paragraphs: [
        "Switch on No repeats to draw different numbers every time, perfect for picking winners, assigning seats or sampling rows. You can use negative numbers, decimals up to 10 places, and ranges as large as nine quadrillion. Sort the result, show it with commas, spaces or new lines, and see the sum and average at a glance.",
        "The dice tab rolls up to 100 dice with up to 1,000 sides, adds a modifier, and can drop the lowest dice, so 4d6 drop lowest takes one tap. The coin tab flips up to 10,000 times and shows the split, the longest streak and the sequence. Long streaks look suspicious, but they are completely normal in random data.",
      ],
    },
    {
      heading: "Lottery lines and raffles, with honest limits",
      paragraphs: [
        "Choose how many main numbers and bonus numbers to pick, set the pools, and draw up to 50 lines at once. The page shows the real odds for one line, for example 1 in 13,983,816 for 6 of 49. Random picks do not improve your chances of winning, and lottery formats change, so always check your own game's rules. This page is not connected to any lottery.",
        "It is fine for classroom games, giveaways among friends and quick decisions. For regulated draws or legal raffles, where proof matters, use a certified or witnessed process instead. Your results are not saved, and only your settings stay in this browser.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this random number generator really random?",
      a: "It uses your browser's secure random source, the same one used for security features, and avoids the small bias that simple scripts have. It is far better than ordinary game-style randomness. It is not a certified device, so do not use it where a legal proof of fairness is required.",
    },
    {
      q: "Can I generate numbers without repeats?",
      a: "Yes. Turn on No repeats and every number in the result will be different. The page tells you before you generate if you ask for more different numbers than the range can hold, for example 25 unique numbers between 1 and 20.",
    },
    {
      q: "Can I get decimal or negative numbers?",
      a: "Yes. Type a negative smallest number like -50, and set Decimal places from 0 to 10. A range of -5 to 5 with 2 decimals gives values like -3.47 or 0.82.",
    },
    {
      q: "How many numbers can I generate at once?",
      a: "Up to 10,000 numbers in one go. You can sort them, copy them or download them as a text file. For dice the limit is 100 dice, for coins 10,000 flips, and for lottery 50 lines.",
    },
    {
      q: "Is it fair for giveaways and raffles?",
      a: "For friendly giveaways, classroom prizes and team decisions, yes. Every number in your range has the same chance. For official or regulated raffles, use a process that others can witness or verify, and keep a record such as a screen recording.",
    },
    {
      q: "Can I roll several dice or use game dice like 4d6 drop lowest?",
      a: "Yes. Choose the sides, the number of dice, how many of the lowest to drop and an optional modifier. The Quick rolls chips set up 1d6, 2d6, 1d20, 4d6 drop lowest and 1d100 in one tap, and dropped dice are crossed out.",
    },
    {
      q: "Does the lottery picker improve my chances of winning?",
      a: "No. Every combination is equally likely, whether it is chosen by you, by a machine or by this page. What the page does give you is quick lines and a clear view of the real odds for the format you set.",
    },
    {
      q: "Is anything uploaded or saved?",
      a: "Nothing is uploaded. All random draws happen on your device. Only your settings, like the range you used last, are stored in this browser. Results and the recent list disappear when you reload or press Reset all.",
    },
  ],
  features: [
    "Random numbers in any range, with negatives and up to 10 decimals",
    "No repeats mode for fair draws from a hat",
    "Up to 10,000 numbers at once with sum, average, smallest and largest",
    "Sort low to high or high to low and choose commas, spaces or new lines",
    "Dice roller with up to 100 dice, custom sides, modifiers and drop lowest",
    "Coin flip and Yes or No with percentages, streaks and a sequence list",
    "Lottery and raffle lines with bonus numbers and real odds",
    "Arabic-Indic and Persian digit display, and typed Arabic digits understood",
    "Copy, download, share, recent results and two-tap reset, all free with no sign-up",
  ],
  schemaType: "WebApplication",
  related: [
    "random-name-picker",
    "password-generator",
    "qr-code-generator",
    "lorem-ipsum-generator",
    "percentage-calculator",
    "hash-generator",
  ],
  datePublished: "2026-12-16",
  dateModified: "2026-12-16",
};

export default randomNumberGeneratorTool;
