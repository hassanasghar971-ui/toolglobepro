const documentScannerTool = {
  slug: "document-scanner",
  name: "Document Scanner",
  h1: "Free Document Scanner: Phone Photo to Clean PDF",
  tagline: "Straighten a photo of a paper page, clean it up and save a PDF. Nothing is uploaded.",
  metaTitle: "Free Online Document Scanner, No Sign-Up",
  metaDescription:
    "Scan a paper page with your phone camera, straighten it, clean it up and save a PDF. Free, no sign-up, nothing uploaded. Works in your browser.",
  category: "file-tools",
  icon: "file-text",
  keywords: [
    "document scanner",
    "scan to pdf",
    "scan document online",
    "phone document scanner",
    "straighten photo of a page",
    "black and white scan",
    "camera scan to pdf",
    "multi page pdf scanner",
    "document scanner no sign up",
    "scan paper to pdf",
  ],
  intro:
    "A photo of a page is rarely a good scan. It is tilted, the paper bends, one side sits in shadow and the desk shows around the edges. This free document scanner fixes that in your browser. You add one or more photos, drag four dots onto the corners of the paper, and the page is straightened into a flat rectangle. Then you pick a look, such as clear colour, grey or black and white, and save the result as a PDF or a JPG. It is free forever, needs no sign-up and adds no watermark. Your photos never leave the phone.",
  howTo: [
    "Press Add photos or Take photo and choose pictures of your pages. Pages lie best on a plain table in good light. You can also press Load example first to see how everything works.",
    "In step 1, drag each dot onto a corner of the paper. If dragging is awkward, choose a corner by name and nudge it with the arrow buttons.",
    "In step 2, choose Clear colour, Grey or Black and white and check the preview. Black and white has an ink strength slider.",
    "In step 3, choose the page size and file size, then press Make PDF. Pages follow the order of the page buttons, and you can move or rotate any page.",
    "Press Save PDF, or use Share to send it to a chat or email app. You can also make a single JPG of the page you are editing.",
  ],
  sections: [
    {
      heading: "Why a phone photo of paper looks poor",
      paragraphs: [
        "When you hold a phone above a page, the camera is rarely exactly square to it. The near edge looks wider than the far edge, and the page looks like a trapezoid. Light is uneven too, so one side of a white page can look grey. Both problems make a document hard to read and heavy to send.",
        "Straightening corrects the shape, and the clean-up step corrects the tone. Together they give a flat, evenly lit page that looks like it came from a flatbed scanner, within the limits of a phone camera.",
      ],
    },
    {
      heading: "How the straightening works",
      paragraphs: [
        "You mark the four corners of the paper. The tool then works out, for every pixel of the new flat page, which point of your photo it should come from, and blends the nearby pixels smoothly. This is a standard perspective correction, calculated entirely on your device.",
        "There is no automatic edge finding, so you stay in control. That is slower than a one-tap app on a clean photo, but it also works on busy desks, on pages with torn edges and on photos where the paper colour is close to the table.",
      ],
    },
    {
      heading: "Choosing a look",
      paragraphs: [
        "Original colours only straightens the page. Clear colour whitens the paper and deepens the ink while keeping colours, which suits forms with stamps or coloured logos. Grey gives a calm, readable result for letters and printouts.",
        "Black and white compares every spot with the area around it, so a shadow across one side does not turn the paper dark. It gives the smallest files for text pages. It is not meant for photographs or big dark areas, which can look patchy. If faint print disappears, lower the ink strength. If paper speckles appear, raise it.",
      ],
    },
    {
      heading: "Making a multi-page PDF",
      paragraphs: [
        "Add up to ten photos. Each one keeps its own corners, so a page photographed at a different angle is straightened on its own. Use Move earlier and Move later to set the order, and Rotate if a photo came in sideways.",
        "Choose Same shape as the scan for a page with no white margin, or A4 or US Letter for a document that prints on standard paper. Small file, Normal and Sharp change how many pixels each page keeps and how strongly it is compressed.",
      ],
    },
    {
      heading: "Privacy, limits and honest expectations",
      paragraphs: [
        "Everything happens in your browser. The photos are not uploaded and are not saved. If you close the tab, the pages are gone, and only your option choices are remembered on this device.",
        "The PDF holds pictures of pages, so you cannot select or search the text. Pages are kept at up to 2000 pixels on the long side, which suits reading and sharing but not print-quality archives. This is not a certified copy, so check what the office asking for the document accepts.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this document scanner really free?",
      a: "Yes. It is free forever, with no sign-up, no limit on how often you use it and no watermark on the PDF or JPG.",
    },
    {
      q: "Are my photos uploaded anywhere?",
      a: "No. The straightening, clean-up and PDF writing all run inside your browser. Your photos stay on your phone and are not stored by the page.",
    },
    {
      q: "Why do I have to place the corners myself?",
      a: "This tool does not guess edges automatically, because a wrong guess is worse than a quick manual adjustment. Four drags are usually enough, and the arrow buttons help when a fingertip is too big.",
    },
    {
      q: "Can I scan several pages into one PDF?",
      a: "Yes, up to ten photos. Each page has its own corners and the PDF follows the order of the page buttons. You can reorder, rotate or remove pages before you make the file.",
    },
    {
      q: "Can I select or copy the text from the PDF?",
      a: "No. The file contains pictures of the pages, and nothing reads the letters. For that you would need a separate text-reading tool.",
    },
    {
      q: "Which look should I choose for a printed letter?",
      a: "Grey or Black and white usually reads best. Use Black and white for plain text pages and Clear colour when colours matter, such as a stamp or a coloured form.",
    },
    {
      q: "Why does my black and white page look patchy?",
      a: "Large dark areas, photographs and heavy shading confuse a method designed for text on paper. Try Grey or Clear colour for those pages, or adjust the ink strength.",
    },
    {
      q: "Which photo formats work?",
      a: "JPG and PNG photos work everywhere. Some formats, such as HEIC, may not open in your browser. If a photo is refused, take it again with the camera set to the most compatible format.",
    },
    {
      q: "Does it work without internet?",
      a: "Once the page is open, the scanning itself does not need a connection. Reloading the page offline may still fail, so open the tool first while you are online.",
    },
  ],
  features: [
    "Straightens crooked photos of paper by perspective correction",
    "Drag four corner dots, or use corner buttons and arrows",
    "Clear colour, grey and black and white looks with live preview",
    "Multi-page PDF with reorder, rotate and remove",
    "A4, US Letter or same-shape pages",
    "Three file sizes, from small to sharp",
    "Save a single page as JPG",
    "Share to chat or email apps where the phone supports it",
    "Free forever, no sign-up, no watermark, nothing uploaded",
  ],
  schemaType: "WebApplication",
  maxFileMB: 25,
  related: [
    "image-to-pdf-converter",
    "image-cropper",
    "image-compressor",
    "image-resizer",
    "signature-maker",
    "photo-blur-redact",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export { documentScannerTool };
export default documentScannerTool;
