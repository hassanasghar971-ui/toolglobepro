export const textDiffCheckerTool = {
  slug: "text-diff-checker",
  name: "Text Diff Checker",
  h1: "Free Text Diff Checker: Compare Two Texts Online",
  tagline:
    "Paste two versions and see every added and removed line, word or character highlighted.",
  description:
    "Compare two texts or files and see every added and removed line, word or character highlighted. Side-by-side or unified view, with a downloadable diff, all in your browser.",
  category: "text-tools",
  icon: "eye",
  keywords: [
    "text diff checker",
    "compare two texts",
    "compare two text files online",
    "diff tool online",
    "text compare",
    "find differences between two files",
    "side by side diff",
    "unified diff generator",
    "compare code online",
    "document comparison",
  ],
  seoTitle: "Free Text Diff Checker Online, No Sign-Up",
  seoDescription:
    "Free online text diff checker, no sign-up needed. Compare two texts or files by line, word or character and export a .diff. Runs in your browser, no upload.",
  intro:
    "Free to use, with no sign-up. Paste the original text on the left and the changed version on the right, or drop a text file onto either box, and the differences are highlighted right away. Switch between line, word and character comparison, read the result side by side or as one unified list, and download it as a .diff file. The comparison runs in your browser, so contracts, code and drafts are never uploaded.",
  howTo: [
    "Paste the original text into the left box and the changed text into the right box, or drop a text file onto either one.",
    "Choose Lines, Words or Characters. Lines suits code and data, words suits prose, and characters catches tiny typos in IDs and links.",
    "Turn on the case or whitespace options if capitalisation or spacing changes are just noise.",
    "Read the highlighted result side by side or unified, and click a collapsed block to expand the unchanged lines.",
    "In line mode, copy the differences or download them as a .diff file.",
  ],
  features: [
    "Compare by line, word or character",
    "Side-by-side and unified views in line mode",
    "Options to ignore case and whitespace",
    "Unchanged stretches collapse to short context",
    "Download a standard unified .diff file",
    "Up to 20 MB of text per side, processed in a background worker",
  ],
  maxFileMB: 20,
  related: ["word-counter", "case-converter", "json-formatter"],
  dateModified: "2027-01-01",
  article: [
    {
      heading: "What the Text Diff Checker does",
      paragraphs: [
        "Spotting what changed between two versions of a document by eye is slow and unreliable. Your brain skips over a swapped comma, a deleted clause or a changed number, which is exactly the kind of edit that causes trouble later. The ToolGlobe Text Diff Checker lines up two texts, works out which parts were added or removed, and highlights every addition and removal so nothing slips past you.",
        "Paste the original on the left and the revised version on the right, or drag a text file onto either box. The comparison runs automatically in a background worker, so the page stays responsive even with large files. Nothing is uploaded: both texts stay in your browser, which makes the tool safe for contracts, source code, client copy and anything else you would not paste into a stranger's server.",
      ],
    },
    {
      heading: "Lines, words or characters?",
      paragraphs: [
        "Line mode is the classic view used by Git and code review tools. Each line is either unchanged, removed or added, and lines that were edited are paired up so the exact words that changed are highlighted inside them. It is the best choice for code, configuration files, CSV exports, logs and any text where the line structure matters. You can read the result in a unified list or in two columns side by side.",
        "Word mode ignores line structure and compares individual words and punctuation, which suits prose such as essays, articles and legal clauses. Character mode goes finer still and is handy for spotting a single mistyped letter in a long ID, URL or hash. Both inline modes show one flowing text with deletions struck through in red and insertions highlighted in green.",
        "For example, compare \"The total is 50 dollars, due Friday.\" with \"The total is 500 dollars, due Monday.\" in Words mode, and the changed amount and day are highlighted while the rest stays plain.",
      ],
    },
    {
      heading: "Getting cleaner results",
      paragraphs: [
        "Real-world texts are rarely identical apart from the edits you care about. Turn on the case option when capitalisation changes are just noise, and the whitespace option when text was re-indented or spaced differently. If paragraphs were re-wrapped, try Words mode. With both switched on you will see only the changes in the actual words.",
        "Unchanged stretches are collapsed to a few lines of context, so a two-line edit in a ten-thousand-line file is easy to find. Click any collapsed block to expand it, or choose to show everything. When you need to share the result, copy it or download it as a standard unified diff that works with git apply, patch and most code review tools.",
      ],
    },
    {
      heading: "Limits and tips",
      paragraphs: [
        "Each side accepts up to 20 MB of text. Browsers handle very large strings and pages poorly, so files above about 1 MB are kept out of the text box and shown as a loaded file instead. Word and character comparison is limited to one million characters per side; use line mode for anything bigger.",
        "The algorithm finds a minimal edit script, but if two large files are almost completely different it gives up on fine detail after a few thousand edits and shows the differing region as one replaced block. The tool tells you when this happens. For best results with huge files, compare them in sections. Binary files such as images or PDFs are rejected because they are not plain text.",
      ],
    },
  ],
  faqs: [
    {
      question: "Are my texts or files uploaded anywhere?",
      answer:
        "No. The comparison runs entirely inside your browser, in a background worker. Nothing is sent to a server, stored or logged, so it is safe for private documents and source code.",
    },
    {
      question: "What is a diff?",
      answer:
        "A diff lists the differences between two versions of a text: what was added, what was removed and what stayed the same. Developers use diffs to review code changes, and writers use them to track edits between drafts.",
    },
    {
      question: "Which comparison mode should I choose?",
      answer:
        "Use lines for code, data files and logs, words for articles and contracts, and characters for catching tiny typos in IDs, links or hashes. If you are unsure, start with lines. Changed lines are highlighted down to the word anyway.",
    },
    {
      question: "How large a file can I compare?",
      answer:
        "Up to 20 MB of text per side. Files above roughly 1 MB are compared without being displayed in the text box. Word and character modes are limited to one million characters per side, so use line mode for bigger files.",
    },
    {
      question: "Why does it say the comparison is approximate?",
      answer:
        "To stay fast, the tool searches for up to about 3,000 separate edits. If two large files differ by more than that, the remaining differing region is shown as one replaced block rather than a minimal diff. Compare smaller sections to see the fine detail.",
    },
    {
      question: "Can I export the differences?",
      answer:
        "Yes. In line mode you can copy the result or download it as a .diff file in standard unified format, with three lines of context around each change. It works with git apply, patch and most review tools.",
    },
    {
      question: "Can I compare two files instead of pasting text?",
      answer:
        "Yes. Drag a plain text file onto either box and it is loaded for comparison. This works for .txt, code, CSV, JSON, logs and any other text-based format. Binary files such as images, Word documents or PDFs are rejected, so copy their text out first.",
    },
    {
      question: "How do I ignore capital letters or extra spaces?",
      answer:
        "Use the case and whitespace options. Ignoring case treats Hello and hello as the same, and ignoring whitespace stops re-indented text from showing up as changed. With both on, you see only the changes in the actual words.",
    },
  ],
};

export default textDiffCheckerTool;
