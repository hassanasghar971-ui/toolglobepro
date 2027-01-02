// File path: lib/tools/photo-collage-maker.ts (verify exact path in your repo)
import type { ToolDefinition } from "@/lib/types";
export const photoCollageMakerTool: ToolDefinition = {
  slug: "photo-collage-maker",
  name: "Photo Collage Maker",
  h1: "Free Photo Collage Maker: Put Several Photos in One Picture",
  tagline: "Pick a layout, add your photos, and save one picture.",
  metaTitle: "Free Photo Collage Maker, No Sign-Up",
  metaDescription:
    "Put several photos into one picture with a grid layout. Set gaps, corners and colour, then save it. Free online, no sign-up, nothing uploaded.",
  category: "image-tools",
  icon: "sparkles",
  keywords: [
    "photo collage maker",
    "collage maker online",
    "free photo collage",
    "make a collage from photos",
    "combine photos into one picture",
    "photo grid maker",
    "side by side photo maker",
    "before and after photo layout",
    "collage maker no watermark",
    "photo collage on phone",
  ],
  intro:
    "This free photo collage maker puts several photos into one picture. Add your photos from the gallery, choose a grid layout, and the collage appears at once. Slide and zoom each photo inside its space, set the gap, border, rounded corners and background colour, then save the result as a PNG or JPG. It is free, needs no sign-up, and your photos are not uploaded, because everything is drawn in your browser.",
  howTo: [
    "Tap Add photos and pick up to 12 pictures from your gallery, or tap Load example to see how it works.",
    "Choose a layout. The number on each small icon is how many photos it holds, and photo 1 goes in the first space.",
    "Tap a space in the preview, then use Zoom, the two move sliders and Turn 90 degrees to place that photo the way you like.",
    "Pick the shape of the picture, such as square, portrait, tall or wide, then set the gap, border, rounded corners and background colour.",
    "Tap Download to save the collage as PNG or JPG, or tap Share to send it straight to another app on your phone.",
  ],
  sections: [
    {
      heading: "A layout for every number of photos",
      paragraphs: [
        "There are ready-made layouts for 1, 2, 3, 4, 5, 6, 8, 9 and 12 photos. Two photos can sit side by side or stacked. Three can go in a row, in a column, or as one big photo with two small ones. Four can form a neat 2 by 2 grid, or one big photo above three small ones. Larger sets use 3 by 2, 4 by 2, 3 by 3 and 3 by 4 grids.",
        "If you add photos before choosing anything, the tool picks a layout that fits how many you added. Once you choose a layout yourself, it stays as you set it.",
      ],
    },
    {
      heading: "Make each photo sit just right",
      paragraphs: [
        "A photo is fitted to fill its space, so some edge may be cut off. Zoom in to focus on a face or an object, then slide the photo left, right, up or down until the part you care about is in view.",
        "You can turn a photo a quarter turn at a time, move it earlier or later so it swaps places with its neighbour, or remove it. Undo steps back through your last ten changes.",
      ],
    },
    {
      heading: "Shapes and sizes for posts, stories and prints",
      paragraphs: [
        "Choose square, portrait 4:5, tall 9:16, wide 16:9, photo 3:2 or an A4 page shape. The Standard size is 1080 pixels on the short side, and Big doubles it. These are plain pixel sizes, so check the size you need on the app where you will post.",
        "Use PNG for the sharpest result and JPG when you want a smaller file to send.",
      ],
    },
    {
      heading: "Your photos stay on your phone",
      paragraphs: [
        "Photos are read and drawn inside your browser. Nothing is uploaded, nothing is stamped on your picture, and no account is needed. Only your style choices, such as layout, shape, gap and colour, are remembered in this browser. The photos themselves are not saved, so they are gone when you close the page.",
      ],
    },
    {
      heading: "Choosing a layout that crops less",
      paragraphs: [
        "Match the shape of each space to your photos. For two landscape photos, try Two stacked with the Portrait 4:5 shape. Each space is then close to the 3:2 shape of many camera photos.",
        "Avoid putting 3:4 upright photos side by side in a Square picture. Each space is about half as wide as it is tall, so roughly a third of each photo's width is hidden. The Wide 16:9 shape keeps much more of them.",
        "For three landscape screenshots or video frames, try Three in a column with the Tall 9:16 shape.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this photo collage maker really free?",
      a: "Yes. It is free, has no sign-up and no limit on how many collages you save. Nothing is hidden behind a paid plan.",
    },
    {
      q: "Do my photos get uploaded anywhere?",
      a: "No. Your photos are read and drawn in your browser on this phone. They are not sent to any server, and they are not saved when you leave the page.",
    },
    {
      q: "How many photos can I use?",
      a: "Up to 12 photos at once, with layouts for 1, 2, 3, 4, 5, 6, 8, 9 and 12 photos. If you add more than the layout holds, the extra ones are marked as not used.",
    },
    {
      q: "Does it put a mark or logo on my collage?",
      a: "No. The saved picture contains only your photos and the background you chose. Nothing is stamped on it.",
    },
    {
      q: "How sharp is the saved picture?",
      a: "Standard is 1080 pixels on the short side and Big is double that. Photos are kept at up to 2000 pixels on their longer side while you work, so very small spaces look sharp, but one photo filling a Big picture can look slightly soft.",
    },
    {
      q: "Why does a photo look cut off in its space?",
      a: "Each photo is fitted to fill its space without stretching, so whatever does not fit is hidden. Pick a layout or shape closer to the photo, or use the move sliders to choose which part shows.",
    },
    {
      q: "Can I change which photo goes in which space?",
      a: "Yes. Select a photo and tap Move earlier or Move later. It swaps places with its neighbour, and the preview updates at once.",
    },
    {
      q: "Which picture files work?",
      a: "JPG, PNG and WebP work in Android Chrome. Some HEIC files may not open. If a photo cannot be read, save it as JPG first and try again.",
    },
    {
      q: "Can I add text or stickers?",
      a: "Not in this tool. It focuses on placing photos in a layout. Save your collage and add text in another app if you need it.",
    },
  ],
  features: [
    "Layouts for up to 12 photos",
    "Square, portrait, tall, wide, photo and A4 page shapes",
    "Zoom, slide and turn each photo",
    "Adjustable gap, border and rounded corners",
    "Background colour swatches and your own colour",
    "Standard and Big picture sizes",
    "Save as PNG or JPG, or share directly",
    "Undo for your last ten changes",
    "Photos never leave your phone",
  ],
  schemaType: "WebApplication",
  maxFileMB: 40,
  related: [
    "image-grid-splitter",
    "image-compressor",
    "image-resizer",
    "image-format-converter",
    "photo-watermark-maker",
    "image-cropper",
  ],
  datePublished: "2026-12-25",
  dateModified: "2027-01-02",
};
export default photoCollageMakerTool;
