export const imageGridSplitterTool = {
  slug: "image-grid-splitter",
  name: "Image Grid Splitter",
  h1: "Free Image Splitter and Instagram Grid Maker",
  tagline: "Cut one picture into a grid of tiles, right on your phone.",
  metaTitle: "Free Image Grid Splitter Online, No Sign-Up",
  metaDescription:
    "Split a photo into a grid of tiles for Instagram or a panorama online. Free, no sign-up, nothing uploaded. Save each tile or one ZIP.",
  category: "image-tools",
  icon: "sparkles",
  keywords: [
    "image splitter",
    "instagram grid maker",
    "split image into grid",
    "photo splitter online",
    "split photo for instagram",
    "panorama splitter",
    "image to tiles",
    "grid maker for instagram",
  ],
  intro:
    "Free Image Grid Splitter is a free online tool that cuts one picture into equal tiles, such as a 3 by 3 Instagram grid or a wide panorama for a multi-picture post. There is no sign-up, your picture is never uploaded, and it stays free forever. Choose a picture, pick the grid, check the preview with the cut lines and numbers, then save the tiles one by one or as a single ZIP.",
  howTo: [
    "Tap Choose a picture and pick a photo from your gallery, or tap Load example to see how it works.",
    "Pick a quick layout such as 3 x 3, or use the Across and Down buttons for your own grid.",
    "Choose the tile shape. Square, 4:5 and 3:4 trim the picture a little so the tiles fit; the first option trims nothing. Move the crop if the wrong part is in view.",
    "Choose the tile size, the file type and the numbering, then tap Split into tiles.",
    "Save the tiles one by one, download them all as a ZIP, or use Share tiles if your phone offers it.",
  ],
  sections: [
    {
      heading: "What the tool does",
      paragraphs: [
        "It takes one picture and cuts it along evenly spaced lines. A 3 across by 3 down grid gives nine tiles, and a 3 across by 1 down grid gives a strip of three. The tiles join up exactly, so put side by side they show the original picture again.",
        "You see the cut lines and the tile numbers on a preview before anything is made. Nothing is sent to a server. The picture is drawn on a canvas inside your browser and each tile is made from that canvas.",
      ],
    },
    {
      heading: "Making a grid for a profile",
      paragraphs: [
        "A profile grid looks best when the nine tiles are posted in the right order. Instagram shows the newest post at the top left, so the tile in the bottom right corner has to go up first. Posting order numbering does this for you: tile 1 is the first to post, and tile 9 is the last.",
        "Profile thumbnails have been cropped in different ways over time. Post the first tile, look at it in the app, and only then post the rest. The tile shapes here are common ratios, not promises about what any app will show.",
      ],
    },
    {
      heading: "Wide pictures for a multi-picture post",
      paragraphs: [
        "A wide picture can be cut into a strip of two, three or four tiles. When you post the tiles in one multi-picture post and swipe through them, the picture seems to flow from one tile to the next. Use the 4:5 or 3:4 shape if you want tall tiles.",
        "If the wrong part of the picture is in view, move the crop with the slider. It slides left and right, or up and down, depending on which way the picture has spare room.",
      ],
    },
    {
      heading: "Sizes, file types and quality",
      paragraphs: [
        "Original pixels keeps every pixel of the picture. Width 1080 px and width 720 px resize each tile, which is handy if you want files of an even size. If the picture is smaller than the size you choose, the tiles are enlarged and can look soft, and the page tells you when that happens.",
        "JPG makes smaller files and suits photos. PNG keeps hard edges sharper and makes bigger files, which suits drawings and screenshots. Camera details such as location are not copied into the tiles.",
      ],
    },
    {
      heading: "Privacy and honest limits",
      paragraphs: [
        "The picture and the tiles stay on your device and are not saved in this browser, so save the tiles before you close the page. Only your settings are remembered.",
        "You can make up to 50 tiles from a picture of up to 30 MB and 80 million pixels. A GIF is cut from its first frame only. Very small pictures cannot be cut into many tiles, because each tile must be at least 8 px.",
      ],
    },
  ],
  faqs: [
    {
      q: "What does the image grid splitter do?",
      a: "It cuts one picture into equal tiles, for example 9 tiles in a 3 by 3 grid, and lets you save them as separate files or as one ZIP. Everything happens in your browser.",
    },
    {
      q: "In what order should I post the tiles?",
      a: "With Posting order numbering, post tile 1 first and carry on in number order. Instagram shows the newest post at the top left, so the grid ends up the right way round. Reading order numbers the tiles like a page instead.",
    },
    {
      q: "Is my picture uploaded anywhere?",
      a: "No. The picture is read and cut on your own device. Nothing is sent to a server and nothing is saved except your settings.",
    },
    {
      q: "Why are my tiles slightly cropped?",
      a: "Square, 4:5 and 3:4 tiles need a picture of the matching shape, so the tool trims the edges that do not fit. Choose Keep my picture's shape to trim nothing, or move the crop with the slider.",
    },
    {
      q: "How many tiles can I make?",
      a: "Up to 50 at once, with at most 10 across and 10 down. Each tile must be at least 8 px on each side, so a very small picture cannot be cut into many tiles.",
    },
    {
      q: "Do the tiles lose quality?",
      a: "With Original pixels the tiles keep the picture's own pixels. JPG files are saved at a high quality setting, so they are slightly compressed. PNG is not compressed in that way but makes bigger files.",
    },
    {
      q: "Can I get all the tiles in one go?",
      a: "Yes. Download all as ZIP gives one file with every tile in number order. On phones that support it, Share tiles sends all the tiles to another app in one go.",
    },
    {
      q: "Does it work with a photo from my camera?",
      a: "Yes. Photos are turned the right way up using their orientation tag. HEIC files may not open in some browsers; if so, save a copy as JPG from your gallery first.",
    },
    {
      q: "Will it work offline?",
      a: "Once the page has loaded, cutting and saving need no connection. Opening the page again while offline may fail, because the page itself has to load first.",
    },
  ],
  features: [
    "Cut one picture into up to 50 equal tiles",
    "Quick layouts and custom across and down counts",
    "Square, 4:5, 3:4 or keep the picture's shape",
    "Live preview with cut lines and tile numbers",
    "Posting order or reading order numbering",
    "Save tiles one by one, as a ZIP, or share them",
    "JPG or PNG, original size or 1080 or 720 px wide",
    "Picture and tiles never uploaded or saved",
    "Works on a 360 px phone screen",
  ],
  schemaType: "WebApplication",
  related: [
    "image-cropper",
    "image-resizer",
    "image-compressor",
    "image-format-converter",
    "carousel-post-maker",
    "zip-creator-extractor",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export default imageGridSplitterTool;
