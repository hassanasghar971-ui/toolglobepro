export const threadPostSplitterTool = {
  slug: "thread-post-splitter",
  name: "Thread & Long-Post Splitter",
  h1: "Thread Maker: Split a Long Post into Numbered Posts for X, Threads and Bluesky",
  tagline: "Cut long text into numbered posts that fit the limit, with live counts and step-by-step copying",
  metaTitle: "Free Thread Splitter Online, No Sign-Up",
  metaDescription:
    "Free online thread maker, no sign-up. Split a long post into numbered posts for X, Threads, Bluesky or Mastodon, with live counts and copy buttons.",
  category: "social-media-tools",
  icon: "message",
  maxFileMB: 2,
  keywords: [
    "thread maker",
    "twitter thread splitter",
    "split text into tweets",
    "long post splitter",
    "thread generator for x",
    "bluesky thread maker",
    "split text by character limit",
    "tweet splitter with numbering",
    "thread splitter no sign up",
  ],
  intro:
    "Free Forever, with no sign-up. Paste a long post and this thread maker cuts it into numbered posts that fit the limit of X, Threads, Bluesky, Mastodon, LinkedIn or a limit you choose. It breaks at paragraphs and sentences instead of the middle of a word, shows a live count for every post, and lets you copy them one by one. Everything happens in your browser, so your draft is never uploaded.",
  howTo: [
    "Paste your long text into the box, tap Paste, or open a .txt or .md file. Tap Load example if you just want to see how it works.",
    "Pick where you will post: X, Threads, Bluesky, Mastodon, LinkedIn, Instagram, or your own Custom limit.",
    "Choose how to number the posts, such as 1/5 at the end or 1/ at the start. Add a closing post if you want a call to action at the end.",
    "Check the post cards. The bar under each one shows how full it is, and red means it is over the limit.",
    "Tap Copy all, or switch to Step by step and use Copy and next to paste the posts into the app one at a time.",
  ],
  sections: [
    {
      heading: "Why a thread should not be cut at a fixed number of characters",
      paragraphs: [
        "A plain cut every 280 characters splits words and sentences in half, and readers notice. This tool packs whole paragraphs first. If a paragraph is too long, it falls back to lines, then sentences, then words, so each post reads as a complete thought wherever possible.",
        "If you like short posts, turn on One paragraph per post. Each paragraph then starts a new post, and only the paragraphs that are too long get split.",
      ],
    },
    {
      heading: "How the counting works, and why to leave a little room",
      paragraphs: [
        "On X, a link counts as 23 characters no matter how long it is, and emoji and some scripts count as two. The counter on this page follows those rules as closely as it can, but apps change their rules and have the final say. The Spare room slider keeps a few characters free in every post so a close call does not bounce when you paste.",
        "Other platforms are counted by visible characters. If your account or server allows more than the preset, such as a Mastodon server with a higher limit, choose Custom limit and type your own number.",
      ],
    },
    {
      heading: "Posting a thread from your phone",
      paragraphs: [
        "Step by step mode shows one post at a time. Tap Copy and next, paste it into the app, then come back for the next one. For X, Threads and Bluesky there is also an Open in app button that fills the compose page with the post. You still send each post yourself and reply to the previous one, because a private browser tool has no login to your accounts.",
      ],
    },
  ],
  features: [
    "Presets for X, Threads, Bluesky, Mastodon, LinkedIn and Instagram",
    "Custom limit from 50 to 25,000 characters",
    "Splits at paragraphs, lines, sentences, then words",
    "Six numbering styles and an optional closing post",
    "Live count and fill bar for every post",
    "Spare room slider and X-style link counting",
    "Step by step Copy and next mode for phones",
    "Copy all, Download .txt, Share and Open in app",
    "Opens .txt and .md files, Urdu and Arabic text supported",
  ],
  faqs: [
    {
      q: "Is the thread splitter really free?",
      a: "Yes. It is free forever, needs no sign-up, and adds nothing to your text. There are no daily limits beyond the size of the text itself.",
    },
    {
      q: "Is my draft uploaded anywhere?",
      a: "No. The splitting and counting happen inside your browser. Your text is not saved either, only your settings, so copy your posts before you close the page.",
    },
    {
      q: "How many characters can each post have?",
      a: "It depends on the platform. The presets use 280 for X, 500 for Threads, 300 for Bluesky and 500 for Mastodon. These limits can change, and paid accounts or some servers allow more, so use Custom limit if yours differs.",
    },
    {
      q: "Does it count links the way X does?",
      a: "It counts every link as 23 characters for X and Mastodon, which is how they treat links. A bare domain such as example.com might also be treated as a link by X, so keep some spare room if your text has them.",
    },
    {
      q: "Can it post or schedule the thread for me?",
      a: "No. Posting needs a login to each app, which this tool does not have. Copy the posts or use Open in app, then post them yourself and reply to each previous post.",
    },
    {
      q: "What happens to a sentence that is longer than one post?",
      a: "It is split at word boundaries. A single word longer than a whole post, such as a very long link in plain-count mode, is cut into pieces as a last resort.",
    },
    {
      q: "My text came from a PDF and every line breaks early. What now?",
      a: "Turn on Join hard-wrapped lines. Single line breaks become spaces, and only blank lines are kept as paragraph breaks.",
    },
    {
      q: "Does it work for Urdu and Arabic?",
      a: "Yes. Text is counted by visible characters and shown right to left, and the Urdu full stop and question mark end a sentence. Check the first post in the app before posting the rest.",
    },
  ],
  schemaType: "WebApplication",
  related: [
    "social-media-character-counter",
    "linkedin-post-formatter",
    "instagram-caption-line-break-generator",
    "word-counter",
    "readability-score-checker",
    "case-converter",
  ],
  datePublished: "2026-12-10",
  dateModified: "2026-12-10",
};

export default threadPostSplitterTool;
