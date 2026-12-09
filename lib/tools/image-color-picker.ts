export const imageColorPickerTool = {
  slug: "image-color-picker",
  name: "Image Color Picker",
  h1: "Image Color Picker: Get HEX, RGB and a Palette from Any Photo",
  tagline:
    "Tap any pixel in a photo to get its HEX, RGB and HSL code, or pull a colour palette out of the whole picture. Free, private, no sign-up.",
  metaTitle: "Free Image Color Picker Online, No Sign-Up",
  metaDescription:
    "Free online image color picker, no sign-up. Tap any pixel for its HEX, RGB and HSL code, or pull a palette from a photo. Runs in your browser.",
  category: "design-color-tools",
  icon: "sparkles",
  maxFileMB: 50,
  keywords: [
    "image color picker",
    "color picker from image",
    "image colour picker",
    "get hex code from image",
    "pick color from photo",
    "extract color palette from image",
    "photo color palette generator",
    "color palette generator from image",
    "rgb color picker from image",
  ],
  intro:
    "You see a colour you love in a photo, a screenshot or a logo, and you need its exact code. This free image color picker, with no sign-up, gives it to you in one tap. Open a photo, tap or drag over it, and read the HEX, RGB, HSL and CMYK values, plus the nearest everyday colour name. You can also pull a colour palette out of the whole picture, save the colours you like, and copy them as plain HEX codes, CSS variables, a Tailwind theme or JSON. It is free forever, it adds no watermark, and the photo never leaves your device because everything runs in your browser.",
  howTo: [
    "Tap Choose photo, Take photo or Paste, or drop an image on the box. If you only want to look around, tap Try an example.",
    "Tap or drag across the photo. The marker follows your finger, and the zoom view in the bar at the bottom shows the exact pixels. Use the arrow buttons to move one pixel at a time.",
    "On a noisy photo, choose a 3 x 3 or 5 x 5 average so one odd pixel does not decide the colour.",
    "Tap Copy HEX, or open the colour details to copy RGB, HSL or CMYK. Tap Save to keep the colour in My colours.",
    "Scroll to the palette, choose how many colours you want, then copy them or download a palette image. Use Undo if you save the wrong one.",
  ],
  sections: [
    {
      heading: "Picking an exact colour from a photo",
      paragraphs: [
        "A photo is a grid of tiny coloured squares called pixels, and each pixel has a red, green and blue value. When you tap the picture, the tool reads the pixel under your finger and shows those three numbers as a HEX code, an RGB value and more. The zoom view and the one-pixel arrow buttons help you land on exactly the square you want, which is hard to do with a thumb on a small screen.",
        "Real photos are never perfectly flat. Shadows, grain and JPEG compression make neighbouring pixels slightly different, so two taps next to each other can give two close but different codes. If you want the general colour of an area, such as a wall or a shirt, switch to a 3 x 3, 5 x 5 or 9 x 9 average. The tool then blends that small block into one steadier value.",
      ],
    },
    {
      heading: "How the palette is made",
      paragraphs: [
        "The palette uses a method called median cut. The tool looks at all the colours in a shrunken copy of the picture, splits them into groups of similar colours, and averages each group into one swatch. The swatches are sorted by how much of the photo they cover, so the first colour is the one you see the most.",
        "That means the palette shows the real main colours of the picture, not the prettiest ones. A sunset gives you oranges and deep blues, and a product photo on a white background will give you a lot of white. A flat graphic with only two colours cannot produce twelve, so you may get fewer swatches than you asked for.",
      ],
    },
    {
      heading: "HEX, RGB, HSL and CMYK: which one do you need?",
      paragraphs: [
        "HEX is the six-character code used in CSS, design apps and most website builders, so it is the best default. RGB writes the same colour as three numbers from 0 to 255. HSL describes the colour as hue, saturation and lightness, which makes it easy to make a colour a little lighter or darker by changing one number.",
        "CMYK is the ink-based model used in printing. The value here comes from a simple formula, not from a printer profile, so treat it as a rough guide. For print work, ask your printer to convert the colour with their own profile.",
      ],
    },
    {
      heading: "Why a colour can look different on another screen",
      paragraphs: [
        "The tool reports the colour your browser displays, in the standard sRGB space. The same code can still look different on another phone because of screen brightness, a night mode or a different panel. A camera can also shift colours through its white balance before you ever open the photo. If an exact brand colour matters, take it from the brand guide and use the photo only as a close match.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I get the HEX code of a colour in a photo?",
      a: "Load the photo, then tap the spot you want. The HEX code appears in the bar at the bottom and in the colour details. Tap Copy HEX to copy it, and Save to keep it in My colours.",
    },
    {
      q: "Is my photo uploaded anywhere?",
      a: "No. The photo is read and drawn inside your browser, and the colours are worked out on your device. Nothing is sent to a server. The page keeps only your settings, such as the palette size, and never the photo.",
    },
    {
      q: "Why is the colour slightly different from what I expected?",
      a: "JPEG compression, grain and shadows make single pixels vary, and your screen settings change how a colour looks. Use the 3 x 3 or 5 x 5 average to smooth the noise, and zoom in with the arrow buttons to check you are on the right pixel.",
    },
    {
      q: "How many colours can the palette have?",
      a: "You can choose 3, 4, 5, 6, 8, 10 or 12. A very flat picture can contain fewer distinct colours than you ask for, so you may see fewer swatches.",
    },
    {
      q: "What does the nearest colour name mean?",
      a: "It is the closest match from a list of about 50 familiar colour names, such as Tomato or Steel Blue. It is a friendly label, not an official standard, and it can differ from a name you would choose.",
    },
    {
      q: "Can I use this to check if text is readable?",
      a: "It shows the contrast ratio of your colour against white and against black, using the WCAG 2.x method. For a full test of any text and background pair, use the Color Contrast Checker on this site.",
    },
    {
      q: "Are the CMYK values safe to use for printing?",
      a: "Use them only as a rough guide. They come from a simple formula with no printer profile, so a print shop may convert the same colour differently. Ask your printer for a proper conversion.",
    },
    {
      q: "Which photos and sizes work?",
      a: "JPG, PNG, WebP, GIF, BMP and AVIF files up to 50 MB and 100 megapixels. HEIC, SVG and RAW files do not open. Transparent areas are read as white, and an animated GIF uses its first frame.",
    },
    {
      q: "Can I pick a colour from anywhere on my screen?",
      a: "Not from outside this page. A web page can only read the image you give it. Take a screenshot, open it here, and pick from that.",
    },
  ],
  features: [
    "Tap or drag to pick, with a live zoom view",
    "Exact pixel or 3 x 3, 5 x 5, 9 x 9 average",
    "HEX, RGB, HSL and CMYK with one-tap copy",
    "Palette of 3 to 12 colours from the whole photo",
    "My colours list with Undo and Redo",
    "Export as HEX list, CSS variables, Tailwind theme or JSON",
    "Download a palette image, or share it from your phone",
    "Choose, take or paste a photo, up to 50 MB",
    "Free forever, no sign-up, no watermark, runs in your browser",
  ],
  schemaType: "WebApplication",
  related: [
    "color-converter",
    "color-contrast-checker",
    "image-cropper",
    "image-resizer",
  ],
  datePublished: "2026-12-08",
  dateModified: "2026-12-08",
};

export default imageColorPickerTool;
