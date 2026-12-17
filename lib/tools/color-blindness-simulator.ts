export const colorBlindnessSimulatorTool = {
  slug: "color-blindness-simulator",
  name: "Color Blindness Simulator",
  h1: "Free Online Color Blindness Simulator for Pictures and Colors",
  tagline: "See a picture or your own colors the way people with color vision deficiency may see them.",
  metaTitle: "Free Color Blindness Simulator, No Sign-Up",
  metaDescription:
    "See how a picture or a list of colors looks with color blindness. Free online simulator, no sign-up, nothing uploaded.",
  category: "design-color-tools",
  icon: "eye",
  keywords: [
    "color blindness simulator",
    "color blind simulator online",
    "protanopia simulator",
    "deuteranopia simulator",
    "tritanopia simulator",
    "achromatopsia simulator",
    "see colors like color blind people",
    "color blind friendly check",
    "color vision deficiency simulator",
  ],
  intro:
    "Free forever and with no sign-up, this online color blindness simulator shows how a picture or a list of colors may look to people with color vision deficiency. Choose a photo, take one with your camera, or try the sample chart, and you get four views at once: protanopia, deuteranopia, tritanopia and no color at all. Everything runs in your browser, so your pictures are never uploaded.",
  howTo: [
    "Open the Photo tab and tap Choose picture or Take photo. Tap Load example if you only want to see how it works.",
    "Look at the four views under the original: protanopia, deuteranopia, tritanopia and no color.",
    "Move the Strength slider, or tap 25, 50, 75 or 100, to see a milder or the full effect.",
    "Switch to the Colors tab, type colors such as #7caa3f, and read which pairs may look alike.",
    "Download one view or a comparison sheet as a PNG, or copy or download the color report.",
  ],
  sections: [
    {
      heading: "What you see on the Photo tab",
      paragraphs: [
        "The Photo tab shows your original picture and four simulated views below it. Protanopia and deuteranopia are the two red-green types, tritanopia affects blue and yellow, and the last view removes color completely so you can judge light and dark on their own.",
        "On a phone you can show two views per row to compare them side by side, or one per row for more detail. Each view has its own download button, and one button builds a comparison sheet with all five pictures and labels, handy for sharing with a team.",
      ],
    },
    {
      heading: "How the views are made",
      paragraphs: [
        "Each pixel is converted to linear light, passed through a small matrix for the chosen type, and converted back. This is a common, published style of approximation. It runs on your own device, so even a large photo is processed without any upload.",
        "The Strength setting blends the result with the original. At 100% you see the full effect. At 50% you get a gentler version that hints at milder forms. At 0% you see the original unchanged.",
      ],
    },
    {
      heading: "Checking a list of colors",
      paragraphs: [
        "The Colors tab is for designers and developers who have exact colors. Type hex codes or rgb() values, and each color is shown next to its four simulated versions, with the hex code ready to copy.",
        "The tool also compares every pair. If two colors are clearly different in normal vision but become very close in a simulated view, that pair is listed as one that may look alike. Treat it as a rough guide and not a verdict.",
      ],
    },
    {
      heading: "Making colors easier to tell apart",
      paragraphs: [
        "Do not rely on color alone. Add labels, icons, patterns or different line styles so a chart still works when two colors look similar.",
        "Vary lightness as well as hue. Two colors with the same brightness are the most likely to be confused, while a clearly lighter and a clearly darker color stay apart in almost every view. The No color view is a quick way to check this.",
      ],
    },
    {
      heading: "Privacy and limits",
      paragraphs: [
        "Pictures are read in your browser and are not uploaded or saved. Only your settings and color list are kept in this browser so they are there next time.",
        "This is a simulation, not a medical test. Real color vision varies, and your screen settings change what you see. Check important designs with real people when you can.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this color blindness simulator free?",
      a: "Yes. It is free to use, needs no account and has no limit on how many pictures or colors you try.",
    },
    {
      q: "Are my pictures uploaded anywhere?",
      a: "No. The picture is processed inside your browser tab. It is not sent to a server and it is not saved after you close or reset the page.",
    },
    {
      q: "What are the four views?",
      a: "Protanopia and deuteranopia are the two red-green types. Tritanopia is the rarer blue-yellow type. No color shows only light and dark, like a grey photo.",
    },
    {
      q: "How accurate is the simulation?",
      a: "It is a close estimate based on a common published method, but no screen can show exactly what another person sees. Use it to spot likely problems, not to prove something is safe.",
    },
    {
      q: "What does the Strength slider do?",
      a: "It blends the simulated view with your original. A lower value hints at a milder form of color weakness. 100% is the full effect and 0% is the original.",
    },
    {
      q: "How do I test colors instead of a picture?",
      a: "Open the Colors tab, type hex codes like #7caa3f or rgb(218, 121, 72), and read the four simulated colors beside each one.",
    },
    {
      q: "What does may look alike mean?",
      a: "Two of your colors are clearly different normally but come out very close in a simulated view. It uses a standard color-difference formula and a simple cut-off.",
    },
    {
      q: "Why is my downloaded picture smaller?",
      a: "Pictures longer than 2,000 pixels on the long side are scaled down so the page stays fast on a phone. Downloads use that working size.",
    },
    {
      q: "Can it tell me if I am color blind?",
      a: "No. It is not a medical test. If you think you may have a color vision problem, ask an eye-care professional.",
    },
  ],
  features: [
    "Four views at once: protanopia, deuteranopia, tritanopia and no color",
    "Photo upload, camera capture or a built-in sample chart",
    "Strength slider for milder forms",
    "Color list check with hex and rgb() input",
    "Pairs that may look alike are listed",
    "Download any view as a PNG",
    "Comparison sheet with all views and labels",
    "Copy or download a text report of your colors",
    "Runs in your browser, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "color-contrast-checker",
    "color-converter",
    "image-color-picker",
    "color-palette-generator",
    "css-gradient-generator",
    "image-cropper",
  ],
  datePublished: "2026-12-23",
  dateModified: "2026-12-23",
};

export default colorBlindnessSimulatorTool;
