export const colorPaletteGeneratorTool = {
  slug: "color-palette-generator",
  name: "Color Palette Generator",
  h1: "Color Palette Generator: Harmony, Shades and Random Palettes",
  tagline: "Build a matching color palette from one color, make a Tailwind-style shade scale or shuffle random palettes.",
  metaTitle: "Free Color Palette Generator, No Sign-Up",
  metaDescription:
    "Free online color palette generator: harmony palettes, shade scales and random palettes. Export CSS, SCSS, Tailwind or JSON. No sign-up.",
  category: "design-color-tools",
  icon: "sparkles",
  keywords: [
    "color palette generator",
    "color scheme generator",
    "tailwind color shades",
    "random color palette",
    "complementary color calculator",
    "hex color palette",
    "color harmony",
    "triadic color scheme",
  ],
  intro:
    "Free Forever, with no sign-up and no watermark. Pick one color and this color palette generator builds a matching set at once: analogous, complementary, triadic and more, an 11-step shade scale like the one Tailwind uses, or a random palette you can lock and shuffle. Everything runs in your browser, so your colors are never uploaded. Copy HEX codes, export CSS variables, SCSS, Tailwind or JSON, or download the palette as a PNG.",
  howTo: [
    "Open the Harmony tab, then type a HEX code or tap the color box to pick your base color.",
    "Choose a scheme such as Analogous, Complementary or Triadic, and how many colors you want.",
    "Tap any color to copy its HEX code, or switch to the Shades tab for a 50 to 950 scale.",
    "Try the Random tab: tap New palette, lock the colors you like and shuffle the rest.",
    "Pick an export format, then copy the code, download a PNG or save the palette in your browser.",
  ],
  sections: [
    {
      heading: "How the palettes are made",
      paragraphs: [
        "Color palettes are built on the color wheel. Your base color has a hue, which is its position on the wheel, plus how vivid it is and how light it is. The Harmony tab keeps your vividness and lightness and moves the hue by fixed steps, so the colors feel related instead of random.",
        "Every palette you see is calculated on your device the moment you change something. There is no waiting and no account.",
      ],
    },
    {
      heading: "Which scheme should I pick?",
      paragraphs: [
        "Analogous colors sit next to each other on the wheel and look calm, which suits backgrounds and soft brands. Complementary pairs your color with its opposite for strong contrast, so let one of them be a small accent. Split complementary keeps most of that contrast but feels gentler.",
        "Triadic spreads three colors evenly and feels lively. Tetradic uses four colors in a square and is rich, so choose one lead color and use the others sparingly. Monochrome keeps a single hue from dark to light and is the safest choice when you are unsure.",
      ],
    },
    {
      heading: "Shade scales for Tailwind and design systems",
      paragraphs: [
        "The Shades tab turns one color into eleven steps named 50, 100, 200 up to 900 and 950. Your own color is kept at the step closest to its lightness, so the scale always contains the exact color you typed. The steps are calculated from your color, so they will not match the built-in Tailwind colors exactly, but they follow the same light-to-dark idea.",
        "You can export the scale as Tailwind v3 config, Tailwind v4 theme variables, CSS custom properties, SCSS variables or JSON, and change the name prefix to match your project.",
      ],
    },
    {
      heading: "Check readability before you use a color",
      paragraphs: [
        "Under every swatch you will see whether white or black text reads better on it, with the contrast ratio. A ratio of 4.5 to 1 or more is the usual target for normal text in WCAG 2.x, and 3 to 1 is accepted for large text. The preview card also shows your palette on a small page so you can judge the mood.",
        "For a deeper check of two specific colors, the Color Contrast Checker on this site is a good next step.",
      ],
    },
    {
      heading: "Privacy and limits",
      paragraphs: [
        "Nothing you type is sent anywhere. Saved palettes stay in this browser and disappear if you clear site data. Palettes are good starting points, not a design guarantee, and colors can look different on different screens.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this color palette generator really free?",
      a: "Yes. It is free forever, needs no sign-up and adds no watermark to the PNG or the code you export.",
    },
    {
      q: "Are my colors uploaded anywhere?",
      a: "No. All the color math runs in your browser, and saved palettes are stored only on your own device.",
    },
    {
      q: "How are the harmony palettes created?",
      a: "The tool keeps your color's vividness and lightness and moves the hue around the color wheel by set steps, for example 180 degrees for a complementary color and 120 degrees for triadic.",
    },
    {
      q: "Is the Shades tab the same as the Tailwind colors?",
      a: "It uses the same idea of a 50 to 950 scale, but the steps are calculated from your own color, so the values will not match Tailwind's built-in blue or red exactly.",
    },
    {
      q: "What does the Lock button do?",
      a: "In the Random tab a locked color stays put when you tap New palette, and only the unlocked colors change around it.",
    },
    {
      q: "Which export formats can I use?",
      a: "HEX list, CSS variables, SCSS, Tailwind v3 config, Tailwind v4 theme, JSON, RGB and HSL. You can also download the palette as a PNG image.",
    },
    {
      q: "How do I know if text is readable on a color?",
      a: "Each swatch shows whether white or black text works better, with the contrast ratio and a rating based on WCAG 2.x. Aim for 4.5 to 1 or more for normal text.",
    },
    {
      q: "Can I make a palette from a photo?",
      a: "Not here. Pick colors from a photo with an image color picker, copy the HEX codes, then use Paste HEX list in the Random tab to work with them.",
    },
    {
      q: "Will my saved palettes appear on my other devices?",
      a: "No. They are stored in this browser only, so they will not sync to other devices and will be removed if you clear your site data.",
    },
  ],
  features: [
    "Six color schemes: analogous, complementary, split, triadic, tetradic and monochrome",
    "11-step shade scale from 50 to 950",
    "Random palettes with lock and undo",
    "Tap any color to copy its HEX code",
    "Contrast ratio against white or black text under every color",
    "Live page preview of your palette",
    "Export CSS, SCSS, Tailwind v3, Tailwind v4, JSON, RGB or HSL",
    "Download the palette as a PNG",
    "Save up to 24 palettes in your browser",
  ],
  schemaType: "WebApplication",
  related: [
    "color-converter",
    "color-contrast-checker",
    "css-gradient-generator",
    "image-color-picker",
    "json-formatter",
    "image-resizer",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default colorPaletteGeneratorTool;
