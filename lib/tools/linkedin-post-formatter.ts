export const linkedinPostFormatterTool = {
  slug: "linkedin-post-formatter",
  name: "LinkedIn Post Text Formatter",
  h1: "LinkedIn Post Text Formatter: Bold, Italic, Lists and Hook Preview",
  tagline: "Format your LinkedIn post with bold text, bullet lists and clean spacing, then copy it.",
  metaTitle: "LinkedIn Post Formatter - Bold, Italic and Bullet Text Generator",
  metaDescription:
    "Format LinkedIn posts with bold and italic text, bullet lists and clean line breaks. Preview the see more cut and check length. Free, private, in your browser.",
  category: "social-media-tools",
  icon: "type",
  keywords: [
    "linkedin text formatter",
    "linkedin post formatter",
    "linkedin bold text generator",
    "linkedin italic text",
    "linkedin bullet points",
    "linkedin line break formatter",
    "linkedin post preview",
    "linkedin character counter",
  ],
  intro:
    "LinkedIn gives you a plain text box. There is no bold button, no bullet button and no way to see where your post gets cut with a see more link. This LinkedIn post formatter fills those gaps. Write or paste your post, select a few words, turn them bold or italic, build a clean list, and check your hook before you publish. Everything stays in your browser.",
  howTo: [
    "Type or paste your post into the box. Press Load example if you want to see how it works.",
    "Select the words you want to style, then press Bold, Italic, Bold italic or Monospace. With nothing selected, the style applies to the whole post.",
    "Select several lines and press Bullets, Arrows, Checks, Dashes or Numbers to turn them into a list.",
    "Use Blank line between lines or Tidy extra spaces to clean up the spacing.",
    "Check the preview and the post check, then press Copy post and paste it into LinkedIn.",
  ],
  sections: [
    {
      heading: "How bold and italic text works on LinkedIn",
      paragraphs: [
        "A regular LinkedIn post does not support real formatting. The bold and italic text you see in many posts is made from special Unicode characters that look like styled letters. A tool like this one swaps each normal letter for its styled twin, so the result survives copy and paste into any plain text box.",
        "That also explains the limits. These are different characters, not formatted text, so a screen reader may spell them out or skip them, search may not match them, and a few fonts show empty boxes. Use styled text sparingly. A short heading or one key phrase works well. A whole paragraph in bold is harder to read and harder to hear.",
      ],
    },
    {
      heading: "Write a hook that survives the see more cut",
      paragraphs: [
        "LinkedIn shows only the first few lines of a long post and hides the rest behind a see more link. The exact cut depends on the device, and it is usually shorter on a phone. The preview in this tool uses an estimate of about three lines or roughly 210 characters, so treat it as a guide rather than a promise.",
        "If your first line is long, the tool warns you. A short opening line that makes people curious tends to earn the click on see more. Put the most interesting idea first and save the background for later.",
      ],
    },
    {
      heading: "Lists, spacing and readability",
      paragraphs: [
        "Bullets and numbered lines break up a wall of text. Select the lines you want, press a list style, and every line gets a marker. If the lines already had a marker, it is replaced instead of doubled, so you can switch from bullets to numbers freely. Blank lines between short paragraphs make a post easier to read on a small screen.",
      ],
    },
    {
      heading: "Character limit",
      paragraphs: [
        "LinkedIn currently allows up to 3,000 characters in a regular post, but limits can change, so confirm it in the app. Styled letters can be counted as two characters by some systems, so the tool also shows a safe count whenever you use them. If the safe count is over the limit, shorten the post.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "Your draft is processed only in your browser tab. Nothing is uploaded, saved or sent to a server, and when you close the page the text is gone. Copy your post before you leave.",
      ],
    },
  ],
  faqs: [
    {
      q: "Does LinkedIn support bold text in posts?",
      a: "Not as a built-in feature in a normal post. Tools like this one use special Unicode letters that look bold. They paste into LinkedIn and show as bold on most devices.",
    },
    {
      q: "Is styled text bad for accessibility?",
      a: "It can be. Screen readers may read the special characters badly, and the text is harder to search. Keep styled text to short headings or a few words, and never style the whole post.",
    },
    {
      q: "Why do some letters show as empty boxes?",
      a: "Some fonts or older devices do not include the special characters. If your audience might be affected, use plain text for important information.",
    },
    {
      q: "How long can a LinkedIn post be?",
      a: "LinkedIn currently allows up to 3,000 characters in a regular post. The tool shows your count and a safe count in case styled letters are counted twice. Check the app for the current limit.",
    },
    {
      q: "Where does the see more cut happen?",
      a: "It depends on the device and LinkedIn may change it. The preview uses an estimate of about three lines or 210 characters. A short first line is the safest choice.",
    },
    {
      q: "Is my post saved or uploaded?",
      a: "No. The formatter runs inside your browser, needs no account and keeps no history after you close the tab.",
    },
  ],
  features: [
    "Bold, italic, bold italic and monospace text",
    "Plain button to undo the styling",
    "Bullet, arrow, check, dash and numbered lists",
    "Blank line and extra space cleanup",
    "See more hook preview and full post preview",
    "Length counter with a safe count for styled letters",
    "Post check for hook, hashtags and readability",
    "100% private: nothing leaves your browser",
  ],
  schemaType: "WebApplication",
  related: ["social-media-character-counter", "case-converter"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default linkedinPostFormatterTool;
