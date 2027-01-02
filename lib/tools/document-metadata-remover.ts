// File path: lib/tools/document-metadata-remover.ts (verify exact path in your repo)
import type { ToolDefinition } from "@/lib/types";

export const documentMetadataRemoverTool: ToolDefinition = {
  slug: "document-metadata-remover",
  name: "Document Metadata Remover",
  h1: "Free Document Metadata Remover for Word, Excel and PowerPoint",
  tagline: "See what your file says about you, then wipe it before you share it.",
  metaTitle: "Free Document Metadata Remover, No Sign-Up",
  metaDescription:
    "See and remove the author, company, dates and other hidden details inside Word, Excel and PowerPoint files. Free online, no sign-up, nothing uploaded.",
  category: "privacy-tools",
  icon: "eye",
  keywords: [
    "remove metadata from word document",
    "remove author name from docx",
    "document metadata remover",
    "remove personal information from excel",
    "clean word file properties",
    "remove author from powerpoint",
    "xlsx metadata remover",
    "see hidden data in a document",
    "remove last modified by from docx",
  ],
  intro:
    "Every Word, Excel and PowerPoint file carries a small label of its own: who wrote it, who saved it last, which company it belongs to, when it was made and how many minutes someone spent editing it. Most people send these files without knowing. This free document metadata remover shows you exactly what is stored inside, then makes a clean copy without it. Everything runs in your browser, nothing is uploaded, and no sign-up is needed.",
  howTo: [
    "Tap Choose files and pick one or more .docx, .xlsx, .pptx or OpenDocument files, or tap Load example.",
    "Read the Found list on each card. It shows the names, dates, company, program and other details stored in the file.",
    "Tick what you want removed in the What to remove card. Everything is ticked to start with.",
    "Tap Clean files. Each card then shows what was removed and what is still inside.",
    "Download each cleaned copy, or tap Download ZIP to save them all together. Your original files are never changed.",
  ],
  sections: [
    {
      heading: "What hidden details a document holds",
      paragraphs: [
        "Office files are small packages. Next to the text there are property files that record the author, the person who saved it last, the company and manager set in the program, the dates, a revision count, the minutes spent editing, the program version and the template used. Some workplaces also add custom fields such as a project code.",
      ],
    },
    {
      heading: "Why people clean a file before sharing it",
      paragraphs: [
        "A CV, a quotation, a contract draft or a school assignment can reveal a real name, an employer or an old file's history. Clearing the properties is a quick, sensible step before you email a file, post it online or hand it to a client.",
      ],
    },
    {
      heading: "What this tool removes",
      paragraphs: [
        "You choose from six groups: names, title and description, dates and editing time, program and template, custom properties, and the small preview picture. The cleaned copy is saved with -clean in its name, and the card lists anything that is still inside.",
      ],
    },
    {
      heading: "What stays in the file",
      paragraphs: [
        "This tool cleans properties, not content. Your text, comments, tracked changes, hidden text, headers and pictures are not touched. The card warns you when comments or tracked changes are present so you can deal with them in the program itself.",
      ],
    },
    {
      heading: "Removing comments and tracked changes in Word",
      paragraphs: [
        "Open the Review tab. Choose Accept All or Reject All for tracked changes, then delete all comments. Save the file before adding it here.",
        "Word for Windows also has Document Inspector under File, Info, Check for Issues. It can find comments, revisions and hidden text. Run it on a copy, because some removals cannot be undone.",
      ],
    },
    {
      heading: "Check the copy before you send it",
      paragraphs: [
        "Open the cleaned file in your usual app first. You can also add the cleaned copy back to this tool: it should report no details found in the standard properties.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my document uploaded anywhere?",
      a: "No. The file is read and rewritten inside your browser, and nothing is sent to a server.",
    },
    {
      q: "Which files work?",
      a: "Word (.docx), Excel (.xlsx), PowerPoint (.pptx) and OpenDocument files (.odt, .ods, .odp).",
    },
    {
      q: "Why can it not open my .doc file?",
      a: "Old .doc, .xls and .ppt files use a different format. Use Save As in the program to make a .docx, .xlsx or .pptx copy, then add that copy.",
    },
    {
      q: "Does it change my original file?",
      a: "No. You get a separate copy with -clean added to its name.",
    },
    {
      q: "Does it remove comments and tracked changes?",
      a: "No. It tells you when they are present, but they are part of the content, so you remove them in the program.",
    },
    {
      q: "Will the cleaned file still open normally?",
      a: "It should, because only property files change. Open the copy in your usual app before sending it.",
    },
    {
      q: "What happens to a signed document?",
      a: "Changing a signed file breaks its digital signature, and the card warns you before you clean it.",
    },
    {
      q: "Can I clean many files at once?",
      a: "Yes, up to 25 files at a time, then save the copies one by one or as a single ZIP.",
    },
    {
      q: "Does it work for PDF files?",
      a: "No. PDF files are not supported by this page.",
    },
  ],
  features: [
    "Shows the details stored inside the file",
    "Six groups you can tick on or off",
    "Word, Excel, PowerPoint and OpenDocument",
    "Several files at once with one ZIP",
    "Warns about comments and tracked changes",
    "Warns before breaking a digital signature",
    "Original file never changed",
    "Works on a phone, nothing uploaded",
    "Remembers your tick boxes only, never your files",
  ],
  schemaType: "WebApplication",
  related: [
    "text-redactor",
    "image-metadata-remover",
    "photo-blur-redact",
    "file-type-checker",
    "tracking-link-cleaner",
    "zip-creator-extractor",
  ],
  datePublished: "2026-12-24",
  dateModified: "2027-01-02",
};

export default documentMetadataRemoverTool;
