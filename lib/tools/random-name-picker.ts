export const randomNamePickerTool = {
  slug: "random-name-picker",
  name: "Random Name Picker & Team Generator",
  h1: "Random Name Picker, Spin Wheel and Team Generator",
  tagline: "Pick names, spin a wheel, split teams, draw numbers and roll dice in one private tool.",
  metaTitle: "Random Name Picker & Team Generator - Free Online",
  metaDescription:
    "Pick random names, spin a wheel, split a list into fair teams, or draw random numbers, dice and coin flips. Free, private, runs in your browser.",
  category: "generators",
  icon: "sparkles",
  keywords: [
    "random name picker",
    "spin the wheel",
    "random team generator",
    "random team maker",
    "random number generator",
    "dice roller",
    "coin flip",
    "random order generator",
    "raffle name picker",
    "giveaway winner picker",
    "name wheel spinner",
  ],
  intro:
    "Need to pick a winner, decide who goes first, or split a class into fair groups? Paste your list once, then pick one or many names, spin a colourful wheel, build balanced teams, draw random numbers, or roll dice and flip coins. Everything runs inside your browser, so your list is never uploaded to a server.",
  howTo: [
    "Type or paste your names into the list box, one per line, or import a .txt or .csv file.",
    "Tick Remove duplicates if the same name might appear twice, or Also split on commas if your names are in one line.",
    "Open Name picker, choose how many names you need and press Pick.",
    "Switch to Spin wheel for a visual draw, or Team maker to split the list into teams or groups of a set size.",
    "For numbers, set a minimum, maximum and count, then press Generate. Use the Dice and coin tab for d20 or 2d6+3 style rolls.",
    "Copy the result, download it as .txt or CSV, or share it. Use Reset all to start fresh.",
  ],
  sections: [
    {
      heading: "Five ways to choose without an argument",
      paragraphs: [
        "The name picker draws one or several entries and can remove each pick from the list, which is handy when you need a running order. The spin wheel shows up to 40 entries on a coloured wheel and lands on the winner with a short animation. The team maker shuffles everyone and deals them into groups, either by number of teams or by people per team.",
        "Two more modes cover the small decisions that come up around any group: a random number generator with ranges, unique draws and decimals, and a dice and coin tab that understands notation such as d20, 2d6 or 3d8+2.",
      ],
    },
    {
      heading: "Why the draw is fair",
      paragraphs: [
        "Every draw uses the random values built into your browser, not a simple Math.random shortcut. The tool also rejects the few values that would make small numbers slightly more likely, so each entry in your list has exactly the same chance. Nothing is remembered between draws, which means a name that was just picked can be picked again unless you tick No repeats.",
        "On the wheel, the winner is chosen by the generator the moment you press Spin. The animation then rotates to that result, so the wheel is for show and the fairness comes from the draw itself.",
      ],
    },
    {
      heading: "Good uses for teachers, streamers and busy teams",
      paragraphs: [
        "Teachers use a random name picker for cold-calling and group work. Remote teams use it to choose who speaks first in a stand-up. Streamers and community managers use it to draw a winner from a list of entrants they have collected themselves. Game nights use the dice roller and coin flip when nobody has dice at hand.",
        "If you run a giveaway, check the rules of the platform you use, keep your entrant list as a record, and consider screen-recording the draw so people can see it was done openly. This tool picks randomly, but it is not a certified lottery system.",
      ],
    },
    {
      heading: "Numbers, exports and limits",
      paragraphs: [
        "The number generator accepts whole numbers or up to six decimal places, can guarantee unique results such as a six-from-49 draw, and shows the sum, average, minimum and maximum. Results can be copied, downloaded as a text file or saved as a CSV that opens cleanly in Excel and Google Sheets.",
        "Lists can hold up to 5,000 entries or 300,000 characters, imported files can be up to 1 MB, and the wheel shows the first 40 entries. Your settings, such as the current mode and number range, are kept in your browser for next time, but the names you type are not saved.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this random name picker really random?",
      a: "It uses the secure random values provided by your browser and a method that avoids favouring any entry. Each name has the same chance on every draw, and the tool keeps no memory of earlier results.",
    },
    {
      q: "Can I use it to pick a giveaway winner?",
      a: "Yes, for lists you have collected yourself. Follow the rules of the platform you are using, keep your entrant list, and consider recording the draw. It is a fair random picker, not an audited or legally certified draw.",
    },
    {
      q: "How many names can I add?",
      a: "Up to 5,000 entries or 300,000 characters. The spin wheel displays the first 40 entries, while Name picker and Team maker use the whole list.",
    },
    {
      q: "How do I make teams of equal size?",
      a: "Choose Number of teams or People per team in Team maker. Names are shuffled and dealt out in turn, so team sizes never differ by more than one person when the list does not divide evenly.",
    },
    {
      q: "Does the wheel decide the winner before it spins?",
      a: "Yes. The winner is drawn the instant you press Spin, and the wheel then turns to land on that entry. This keeps the result as fair as the draw itself.",
    },
    {
      q: "Are my names saved or uploaded anywhere?",
      a: "No. Your list is processed only in your browser tab and is cleared when you close or reload the page. Only simple settings, such as the selected mode, are stored on your device.",
    },
  ],
  features: [
    "Pick one or many names with optional no-repeat and remove-after-pick",
    "Spin wheel for up to 40 entries with a winner history",
    "Balanced team maker by team count or team size",
    "Random numbers with unique draws, decimals, sorting and presets",
    "Dice roller with notation such as d20 and 2d6+3",
    "Coin flips with a heads and tails tally",
    "Import or drag and drop .txt and .csv lists",
    "Copy, download .txt, download CSV and share",
    "Shuffle, sort and remove duplicates from your list",
    "Private: runs in your browser with no upload",
  ],
  schemaType: "WebApplication",
  maxFileMB: 1,
  related: ["password-generator", "lorem-ipsum-generator", "word-counter"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default randomNamePickerTool;
