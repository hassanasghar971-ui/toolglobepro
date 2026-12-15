export const imageToPdfConverterTool = {
  slug: "image-to-pdf-converter",
  name: "Image to PDF Converter",
  h1: "Image to PDF Converter: One PDF or Many",
  tagline: "Turn photos and scans into one PDF, or into a separate PDF for each image.",
  metaTitle: "Free Bulk Image to PDF Converter, No Sign-Up",
  metaDescription:
    "Free online bulk image to PDF converter. Turn JPG, PNG and WebP into one PDF or many. Runs in your browser, no sign-up needed.",
  category: "file-tools",
  icon: "file-text",
  keywords: [
    "image to pdf converter",
    "bulk image to pdf",
    "jpg to pdf",
    "png to pdf",
    "photo to pdf",
    "multiple images to one pdf",
    "batch image to pdf",
    "merge images into pdf",
  ],
  intro:
    "Sending ten photos of a form or a set of scanned pages is much easier as one PDF. This free image to PDF converter lets you add many pictures at once, put them in order, rotate any that sit sideways, and create a single PDF with one picture per page. If you would rather have a separate PDF for every picture, the bulk option makes one each and gives them to you together in a ZIP. It is free forever, needs no sign-up, and everything happens in your browser, so your pictures are never uploaded.",
  howTo: [
    "Press Add images and pick your photos, or press Take photo to snap a page. Load example shows a finished PDF at once.",
    "Check the list. Use Up and Down to change the order, Rotate for sideways pictures and Remove for ones you do not want.",
    "Choose One PDF with all images, or A separate PDF for each image (ZIP), and type a file name if you like.",
    "Open Page setup if you want a different page size, margin, image size or quality.",
    "Press Create PDF, then Download. On many phones you can also press Share file.",
  ],
  sections: [
    {
      heading: "One PDF, or a bulk ZIP of many",
      paragraphs: [
        "The first option puts every picture on its own page of a single PDF, in the order shown in the list. That suits scanned documents, receipts, homework pages and photo sets that belong together.",
        "The second option is the bulk mode. Each picture becomes its own one-page PDF, named after the picture, and all of them arrive in one ZIP file. It saves you from converting a long list of pictures one by one. A single run takes up to 100 images.",
      ],
    },
    {
      heading: "Page size, direction and margins",
      paragraphs: [
        "A4 and US Letter place each picture as large as it can be inside the page without stretching it. With the automatic direction, wide pictures get a landscape page and tall pictures a portrait page, so a mixed set looks right without extra work.",
        "Fit to image makes every page exactly as big as its picture, which is handy when you do not want white space. You can add no margin, a small one or a medium one.",
      ],
    },
    {
      heading: "File size and picture quality",
      paragraphs: [
        "Phone cameras take very large pictures, and a PDF full of them can be too big to email. Under Page setup, Image size scales big pictures down, and Picture quality trades sharpness for size. Smaller pictures are never enlarged.",
        "Every picture is saved as a JPEG inside the PDF, so transparent parts of a PNG become white. If a scan looks too soft, choose Large and Best quality. If the file is too big, choose Small and Smaller file.",
      ],
    },
    {
      heading: "What you get, and what you do not",
      paragraphs: [
        "The PDF holds pictures only. There is no text layer, so you cannot select or search the words inside a scanned page, and the tool does not recognise text. It adds no password, no watermark and no title or author details.",
        "Pictures your browser cannot open are skipped, and the tool tells you which ones. HEIC photos are a common example. A GIF becomes a single still page.",
      ],
    },
    {
      heading: "Privacy and limits",
      paragraphs: [
        "Your pictures are read and turned into a PDF by code running in your own browser. Nothing is sent to a server and no account is needed. Page settings are remembered in this browser only. The pictures themselves are not saved, so they are gone when you close the page.",
        "A run can include up to 100 images of up to 40 MB each and 300 MB in total. Big batches can be slow on an older phone. If the page runs out of memory, create the PDF in smaller groups.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I turn several photos into one PDF?",
      a: "Press Add images, pick all the photos, check the order in the list, leave One PDF with all images selected and press Create PDF. Then press Download.",
    },
    {
      q: "Can I convert many images at once and get separate files?",
      a: "Yes. Choose A separate PDF for each image (ZIP) and press Create ZIP of PDFs. You get one ZIP holding a one-page PDF for every picture, named after the picture.",
    },
    {
      q: "Which picture types work?",
      a: "Any type your browser can open, which normally includes JPG, PNG, WebP, GIF and BMP. HEIC photos often cannot be opened, so they are skipped with a message. Converting them to JPG first usually solves it.",
    },
    {
      q: "How do I make the PDF smaller?",
      a: "Open Page setup, choose Small under Image size and Smaller file under Picture quality, then create the PDF again. Smaller pictures also mean fewer pixels per page, so very fine print may look softer.",
    },
    {
      q: "Why are some pages sideways?",
      a: "The picture itself may be stored sideways. Press Rotate next to it until the small preview looks right, then create the PDF again. Rotation is applied to the page in the file.",
    },
    {
      q: "Can I select or search the text in a scanned page?",
      a: "No. The PDF contains pictures, not text. This tool does not do text recognition, so words inside a scan cannot be selected, copied or searched.",
    },
    {
      q: "Does it keep PNG transparency?",
      a: "No. Each picture is saved as a JPEG inside the PDF, and transparent areas turn white. For a photo or a scan this makes no difference.",
    },
    {
      q: "Is there a watermark, a page limit or a sign-up?",
      a: "There is no watermark and no sign-up. A single run takes up to 100 images, 40 MB each and 300 MB together, and you can run it as often as you like.",
    },
    {
      q: "Are my pictures uploaded anywhere?",
      a: "No. The pictures are processed in your browser, on your phone. Only your page settings are remembered in this browser, and the pictures themselves are not saved.",
    },
  ],
  features: [
    "Add many images at once, or take a photo",
    "One multi-page PDF with all images",
    "Bulk mode: a separate PDF for each image, delivered in one ZIP",
    "Reorder with Up and Down, sort by file name",
    "Rotate any picture by 90 degrees",
    "A4, US Letter or fit-to-image pages with automatic direction",
    "Margin, image size and quality options for smaller files",
    "Download, or share the file on phones that support it",
    "Free, no sign-up, no watermark, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "image-compressor",
    "image-resizer",
    "image-format-converter",
    "image-cropper",
    "zip-creator-extractor",
    "image-metadata-remover",
  ],
  datePublished: "2026-12-21",
  dateModified: "2026-12-21",
};

export default imageToPdfConverterTool;
