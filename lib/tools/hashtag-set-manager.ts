export const hashtagSetManagerTool = {
  slug: "hashtag-set-manager",
  name: "Hashtag Set Manager",
  h1: "Hashtag Manager: Clean, Save and Mix Your Hashtag Sets",
  tagline: "Clean messy hashtag lists, keep your best sets and copy them within each app's limit.",
  metaTitle: "Free Hashtag Manager Online, No Sign-Up",
  metaDescription:
    "Free online hashtag manager, no sign-up. Clean messy lists, remove duplicates, save sets, mix them and copy within platform limits. Stays on your device.",
  category: "social-media-tools",
  icon: "hash",
  keywords: [
    "hashtag manager",
    "save hashtag sets",
    "hashtag cleaner",
    "remove duplicate hashtags",
    "hashtag formatter",
    "instagram hashtag organizer",
    "hashtag mixer",
    "copy hashtags",
    "hashtag list maker",
  ],
  intro:
    "If you keep your hashtag groups in a notes app, you know the routine: scroll, find the right list, copy it, fix the duplicates, trim it to fit. Hashtag Set Manager is free forever, runs in your browser with no sign-up, and nothing you type is uploaded. Paste any messy list and get a clean, de-duplicated set. Save it, mix it with other sets, and copy it within the limit of the app you are posting to.",
  howTo: [
    "Paste your hashtags into the box, tap Paste, or open a .txt file. Tap Load example to see how it works.",
    "Choose how the list is split, the letter case and the platform limit.",
    "Check the result. Duplicates and skipped items are explained, and faded tags are the ones cut by the limit.",
    "Tap Copy tags, or Save set to keep the list in My sets.",
    "Use Mix to build a fresh group from several sets, and Backup to move your sets to another phone.",
  ],
  sections: [
    {
      heading: "What it does, and what it does not",
      paragraphs: [
        "This is an organiser for hashtags you already trust. It tidies a pasted list, removes repeats without caring about capital letters, strips stray symbols and adds the missing hash sign. Then it keeps your best groups in named sets so you can copy the right one in a couple of taps.",
        "It does not find trending hashtags, predict reach or post anything for you. Those need data from the platforms, and a tool that runs entirely in your browser cannot honestly offer them. The hashtags you pick matter less than the post itself, so think of this as a time saver.",
      ],
    },
    {
      heading: "How the clean-up works",
      paragraphs: [
        "By default a list is split on spaces, commas and new lines, so a messy paste turns into one tag per word. If your tags are phrases, switch to commas only and street food becomes #streetfood. Capitalise Words turns it into #StreetFood, which is easier to read and is read out more clearly by screen readers.",
        "Tags that are only numbers, only symbols or longer than 100 characters are skipped, and the page tells you which ones and why. Letters from any script are kept, so Urdu and Arabic tags work. Emoji and punctuation are removed from inside tags.",
      ],
    },
    {
      heading: "Where your sets are stored",
      paragraphs: [
        "Sets and options are saved in your browser on this device. They are not sent anywhere, and there is no account. The flip side is that clearing site data or switching phones removes them, so the Backup tab lets you download everything as a file and restore it later by merging or replacing.",
      ],
    },
  ],
  faqs: [
    {
      q: "Does it find trending hashtags or post for me?",
      a: "No. It only organises hashtags you give it. Trending data and posting both need the platforms or a server, and this tool works entirely in your browser.",
    },
    {
      q: "Where are my saved sets stored, and can I lose them?",
      a: "They are stored in your browser on this device and never uploaded. Clearing site data, using a different browser or changing phones removes them. Download a backup from the Backup tab to be safe.",
    },
    {
      q: "How many hashtags can I use on each app?",
      a: "The presets are common guidance, not official rules. Instagram has long allowed 30, and YouTube ignores the hashtags on a video if there are more than 15. Apps change their rules, so check the current one and use Custom if you need your own number.",
    },
    {
      q: "What does Capitalise Words do, and why use it?",
      a: "It turns the first letter of each word into a capital, so #streetfood written as street food becomes #StreetFood. It is easier to read and screen readers can pronounce it more clearly.",
    },
    {
      q: "Why was one of my tags skipped?",
      a: "Tags made only of numbers, only of symbols, or longer than 100 characters are skipped. Open the Why were items skipped box under the result to see each one and the reason.",
    },
    {
      q: "Does it work with Urdu, Arabic or other languages?",
      a: "Yes. Letters from any script are kept inside a tag. Emoji and punctuation are removed, because most apps do not accept them in hashtags.",
    },
    {
      q: "How do I move my sets to a new phone?",
      a: "Open the Backup tab, download the backup file, send it to the new phone, then open it on the same tab and tap Merge into my sets. Replace swaps your whole library for the backup.",
    },
    {
      q: "How is this different from the Social Media Character Counter?",
      a: "The counter checks how long a piece of text is for each platform. This tool keeps and manages your hashtag groups, cleans them and copies them within a tag limit. They work well together.",
    },
  ],
  features: [
    "Cleans messy hashtag lists in one paste",
    "Removes duplicates, ignoring capital letters",
    "Platform limits with a custom option",
    "Lowercase or Capitalise Words styles",
    "One line, one per line or comma output",
    "Named sets with search, star, rename and duplicate",
    "Mix sets at random or in order",
    "JSON backup and restore",
    "Urdu and Arabic letters kept",
  ],
  schemaType: "WebApplication",
  maxFileMB: 1,
  related: [
    "instagram-caption-line-break-generator",
    "social-media-character-counter",
    "linkedin-post-formatter",
    "case-converter",
    "word-counter",
    "fancy-text-generator",
  ],
  datePublished: "2026-12-10",
  dateModified: "2026-12-10",
};

export default hashtagSetManagerTool;
