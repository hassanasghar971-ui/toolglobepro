// File path: lib/tools/file-type-checker.ts (verify exact path in your repo)
import type { ToolDefinition } from "@/lib/types";

export const fileTypeCheckerTool: ToolDefinition = {
  slug: "file-type-checker",
  name: "File Type Checker",
  h1: "Free File Type Checker: Find the Real Format of Any File",
  tagline: "See what a file really is, and whether its name tells the truth.",
  metaTitle: "Free File Type Checker, No Sign-Up",
  metaDescription:
    "Find the real type of any file from its first bytes and compare it with its name. Free online, no sign-up, nothing uploaded.",
  category: "file-tools",
  icon: "search",
  keywords: [
    "file type checker",
    "check file type online",
    "what type of file is this",
    "check real file extension",
    "file signature checker",
    "magic number checker",
    "identify unknown file",
    "is this file really a pdf",
    "file extension checker",
    "check if a file was renamed",
  ],
  intro:
    "A file name is only a label, and anyone can change it. This free file type checker looks at the first and last bytes of a file, finds the format hidden inside, and tells you whether the name matches. Choose one file or a whole batch, read the colour-coded result, and copy or download a report. It is free with no sign-up, and nothing leaves your phone or computer.",
  howTo: [
    "Open the Check files tab and tap Choose files. Pick one file or many from your phone or computer.",
    "Read the badge on each card: OK, Note, Check or Warning. The line under the name says what the file really is.",
    "Tap Only files that need a look to show just the Check and Warning results.",
    "Use Copy on one card, or Copy report and Download CSV for the whole list.",
    "Have only a few bytes, not the file? Open Paste hex bytes, paste them, and add the file name to compare.",
  ],
  sections: [
    {
      heading: "What the tool looks at",
      paragraphs: [
        "Most file formats begin with a short, fixed pattern of bytes, often called a signature or magic number. A PNG picture always starts with the same eight bytes, and a PDF starts with the text %PDF-. The checker reads the start of your file, compares it with a built-in list of well-known signatures, and names the format it finds.",
        "For container formats such as Word, Excel and PowerPoint files, it also reads the end of the file and looks at the names stored inside, because these files are ZIP containers under the hood.",
      ],
    },
    {
      heading: "Common file signatures",
      paragraphs: [
        "You can recognise many formats from their first bytes, written in hex. PNG starts with 89 50 4E 47 0D 0A 1A 0A, JPEG with FF D8 FF, and GIF with 47 49 46 38. A PDF normally starts with 25 50 44 46 2D, which spells %PDF-.",
        "A ZIP archive starts with 50 4B 03 04, and so do most modern Office files. RAR starts with 52 61 72 21 1A, 7-Zip with 37 7A BC AF 27 1C, and Gzip with 1F 8B. Windows programs begin with 4D 5A, the letters MZ.",
      ],
    },
    {
      heading: "Why a file name can be wrong",
      paragraphs: [
        "Names go wrong in ordinary ways. Someone renames a PNG to JPG, a website saves an error page as a picture, or a download is cut short. The result is a file that an app refuses to open. Seeing the real format tells you what to do next, such as saving the picture again in the right format.",
        "A name can also be wrong on purpose. A program can be given a picture or document name to make you open it. The checker shows a clear warning when a program is hiding behind a harmless name.",
      ],
    },
    {
      heading: "Spotting disguised files",
      paragraphs: [
        "Beyond the main comparison, the tool looks for a few tricks: double endings like invoice.pdf.exe, hidden text-direction characters in a name, Office files that carry a macro project, and text files that hold a private key.",
        "Each trick appears as a short note on the card, written in plain words. A warning is a reason to stop and think, not proof that something is harmful.",
      ],
    },
    {
      heading: "Checking many files at once",
      paragraphs: [
        "You can pick up to 300 files in one list. Because only the start and end of each file are read, even very large videos and archives are checked in a moment. Filter the list down to the files that need a look, then copy a text report or download a CSV that opens in a spreadsheet.",
        "The list lives only on the page. Your file names and contents are not saved, and they are not sent anywhere.",
      ],
    },
    {
      heading: "What it cannot tell you",
      paragraphs: [
        "A matching signature says a file is what it claims to be. It does not say the file is safe. This is not a virus scanner, and it cannot look inside the content of a document or program.",
        "Formats it does not list are shown as Unknown format. That is common for rare or very new formats, and it does not mean the file is damaged.",
      ],
    },
  ],
  faqs: [
    {
      q: "How does it know what a file really is?",
      a: "It reads the first bytes of the file and compares them with the fixed patterns that formats begin with. For ZIP-based files it also reads the end and the names stored inside.",
    },
    {
      q: "Is my file uploaded anywhere?",
      a: "No. The page reads the start and end of each file in your browser and nothing is sent to a server. You can even turn on airplane mode after the page has loaded and it keeps working.",
    },
    {
      q: "What does a Check result mean?",
      a: "It means the name and the content disagree in a way worth a second look, for example a file named like a picture that is really a PDF, or an Office file with a macro project.",
    },
    {
      q: "Does a green OK mean the file is safe?",
      a: "No. OK only means the name matches the format found inside. A file in the right format can still hold harmful content.",
    },
    {
      q: "Why does my renamed photo show as another format?",
      a: "Renaming a file does not change its bytes. A PNG renamed to .jpg is still a PNG, and the checker reports the real format so you know to save it properly.",
    },
    {
      q: "Can it check a file I only have the first bytes of?",
      a: "Yes. Use the Paste hex bytes tab, paste the bytes and add a file name if you want the comparison.",
    },
    {
      q: "Why are Word and Excel files not just called ZIP?",
      a: "They are ZIP containers, so the tool opens the list of names inside and picks the Office format when the usual folders are present.",
    },
    {
      q: "Which formats does it know?",
      a: "Common pictures, audio, video, documents, archives, programs, fonts and plain-text kinds such as JSON, CSV and HTML. The full list is on the page under the limits card.",
    },
    {
      q: "Is there a size limit?",
      a: "Not in practice, because only the start and end of each file are read. One list holds up to 300 files.",
    },
  ],
  features: [
    "Names the real format from the file's first bytes",
    "Compares the real format with the name",
    "Checks many files in one list",
    "Colour-coded OK, Note, Check and Warning badges",
    "Flags double endings and hidden text-direction characters",
    "Flags Office files that carry macros",
    "Paste hex bytes instead of a file",
    "Copy report and CSV download",
    "Works offline once loaded; nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "zip-creator-extractor",
    "image-format-converter",
    "image-metadata-remover",
    "image-to-pdf-converter",
    "text-file-splitter",
    "email-header-analyzer",
  ],
  datePublished: "2026-12-23",
  dateModified: "2027-01-02",
};

export default fileTypeCheckerTool;
