export const citationGeneratorTool = {
  slug: "citation-generator",
  name: "Citation Generator",
  h1: "Citation Generator: APA, MLA, Chicago and Harvard References",
  tagline: "Build a reference and an in-text citation in seconds, then copy the whole list.",
  metaTitle: "Free APA & MLA Citation Generator Online",
  metaDescription:
    "Free online citation generator for APA, MLA, Chicago and Harvard. Build references and in-text citations, then copy the list. No sign-up, nothing uploaded.",
  category: "document-text-helpers",
  icon: "file-text",
  keywords: [
    "citation generator",
    "apa citation generator",
    "mla citation generator",
    "chicago citation generator",
    "harvard referencing generator",
    "bibliography generator",
    "reference list generator",
    "how to cite a website",
  ],
  intro:
    "Free forever, no sign-up and nothing uploaded: your sources stay in this browser. Pick APA, MLA, Chicago or Harvard, type what you know about a website, a book or a journal article, and get a formatted reference plus the in-text citation in seconds. Add each source to your list, switch style whenever you like, and copy or download the finished list.",
  howTo: [
    "Pick the style your teacher or journal asks for: APA 7, MLA 9, Chicago 17 or Harvard.",
    "Choose what you are citing: a website, a book or a journal article.",
    "Fill in the author, title and the other details you have. Press Load example to see how a finished entry looks.",
    "Check the reference and the in-text citation, then press Add to list.",
    "Repeat for every source, then use Copy list, Copy with italics or Download to take the whole list into your document.",
  ],
  sections: [
    {
      heading: "Which referencing style should I pick?",
      paragraphs: [
        "Your teacher or journal usually decides. APA is common in psychology, education, nursing and the social sciences. MLA is common in literature, languages and the humanities. Chicago is common in history and some publishing. Harvard is common in UK and Australian universities. If your course gives you a style guide, follow it for the small details and let this tool do the heavy lifting.",
        "You can switch style at any time. Your sources stay put and every entry in your list is rewritten in the new style straight away.",
      ],
    },
    {
      heading: "What to have in front of you",
      paragraphs: [
        "For a website you need the author or organisation, the page title, the website name, the date it was published and the web address. For a book you need the authors, title, edition, publisher, place and year. For a journal article you need the authors, article title, journal name, volume, issue, pages and the DOI if there is one.",
        "Missing details are fine. With no author, the title leads the entry. With no date, APA shows n.d., Harvard shows no date and MLA simply leaves the date out.",
      ],
    },
    {
      heading: "Pasting into Word or Google Docs",
      paragraphs: [
        "Use Copy with italics so book titles, journal names and website names keep their italics when you paste. Some apps strip formatting, and then you get the plain text instead and can italicise the titles yourself.",
        "Reference lists use a hanging indent, where the first line sits at the margin and the other lines are indented. In Word, select the list, open Paragraph settings and choose Hanging under Special. The downloaded .html file already shows the hanging indent.",
      ],
    },
    {
      heading: "What this generator does not do",
      paragraphs: [
        "It does not look up details from a web address, DOI or ISBN, because that would need a server. You type the details yourself, which also keeps your work private.",
        "It covers websites, books and journal articles. Chapters, videos, social posts, interviews and reports are not included, and teachers sometimes add their own rules, so give your final list a quick check against your guide.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I cite a website in APA?",
      a: "Choose APA 7 and Website, then fill in the author or organisation, the page title, the website name, the date and the web address. The entry comes out as author, date, title in italics, website name and address. The in-text version is the author's last name and the year in brackets.",
    },
    {
      q: "What if the page has no author?",
      a: "Leave the author fields empty. If the page belongs to an organisation, type it in the group author box. With neither, the title moves to the front of the entry and the in-text citation uses a short version of the title.",
    },
    {
      q: "What if I cannot find a date?",
      a: "Leave the year empty. APA will show n.d., Harvard will show no date and MLA will leave the date out. For web pages that change, add the date you looked at the page.",
    },
    {
      q: "Will italics survive when I paste into Word or Google Docs?",
      a: "Use Copy with italics. Most word processors keep the italics. If your app strips formatting, you get plain text instead and can italicise the titles by hand.",
    },
    {
      q: "Does it fill in the details from a link or a DOI?",
      a: "No. Looking up a link needs a server, and this tool runs fully in your browser. You type the details, and nothing you enter leaves your device.",
    },
    {
      q: "Is my reference list saved or uploaded?",
      a: "It is never uploaded. The list is remembered in this browser so it is still there when you come back, and clearing site data or using a private window removes it. Download the list if you want a copy that lasts.",
    },
    {
      q: "Which edition of each style does it follow?",
      a: "APA 7th edition, MLA 9th edition and Chicago 17th edition (bibliography entries and short footnotes). Harvard follows a common author-date layout, and universities differ slightly, so check your own guide for small details.",
    },
    {
      q: "How many authors can I add?",
      a: "Up to 10 per source, or one group author such as an organisation. Each style shortens long author lists in its own way, for example with et al. in MLA when there are three or more authors.",
    },
  ],
  features: [
    "APA 7, MLA 9, Chicago 17 and Harvard in one place",
    "Website, book and journal article sources",
    "Reference and in-text citation that update as you type",
    "Up to 10 authors or a group author",
    "Reference list that sorts A to Z",
    "Copy with italics for Word and Google Docs",
    "Download the list as .txt or .html",
    "Sentence case and Title case buttons for titles",
    "Checks for missing titles, impossible dates and web addresses",
    "Your list is remembered in this browser only",
  ],
  schemaType: "WebApplication",
  related: [
    "word-counter",
    "readability-score-checker",
    "markdown-previewer",
    "text-diff-checker",
    "case-converter",
    "slug-generator",
  ],
  datePublished: "2026-12-17",
  dateModified: "2026-12-17",
};

export default citationGeneratorTool;
