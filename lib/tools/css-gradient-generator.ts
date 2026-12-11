export const cssGradientGeneratorTool = {
  slug: "css-gradient-generator",
  name: "CSS Gradient Generator",
  h1: "CSS Gradient Generator with Box Shadow and Border Radius",
  tagline: "Design a gradient, a shadow or rounded corners with sliders, then copy the CSS in one tap.",
  metaTitle: "Free CSS Gradient Generator, No Sign-Up",
  metaDescription:
    "Free online CSS gradient generator with box shadow and border radius tools. Copy CSS or Tailwind code, download a PNG. No sign-up, nothing uploaded.",
  category: "design-color-tools",
  icon: "sparkles",
  keywords: [
    "css gradient generator",
    "gradient background generator",
    "box shadow generator",
    "border radius generator",
    "linear gradient css",
    "radial gradient generator",
    "conic gradient generator",
    "tailwind gradient generator",
    "css blob shape",
  ],
  intro:
    "Free Forever: build a CSS gradient, a box shadow or a set of rounded corners with simple sliders, watch the result change live, then copy clean CSS or a Tailwind class in one tap. It all runs in your browser, so nothing you design is uploaded, and there is no sign-up and no watermark.",
  howTo: [
    "Pick a tab at the top: Gradient, Box shadow or Border radius.",
    "Start from a preset, or tap Random colours on the Gradient tab to get an idea quickly.",
    "Fine-tune with the sliders and colour boxes. Use the minus and plus buttons for one-step changes.",
    "Check the live preview. The code under it updates at the same moment.",
    "Tap Copy CSS or Copy Tailwind, download a .css file, or save the gradient as a PNG picture.",
  ],
  sections: [
    {
      heading: "Gradients you can really control",
      paragraphs: [
        "Choose a linear, radial or conic gradient and add up to 8 colours. Every colour has its own opacity and position, so you can make soft fades, hard stripes or a full colour wheel. Reverse the order, spread the colours evenly, or let Random colours suggest a palette that works together.",
        "The CSS includes a plain colour line before the gradient. Very old browsers that do not understand gradients simply show that colour instead of nothing. If you want a wallpaper or a background image, download the same gradient as a PNG in four common sizes.",
      ],
    },
    {
      heading: "Box shadows that look real",
      paragraphs: [
        "Real shadows are rarely one flat blur. Stack up to 6 layers, each with its own offset, blur, spread, colour and opacity, and turn any layer into an inset shadow. The presets show common looks: a soft card, a layered smooth shadow, a hard offset, a glow, a pressed button and a neumorphic panel.",
        "Change the page colour and the box colour to see how the shadow behaves on a light, dark or tinted background. Shadows that look great on white can disappear on dark pages, so it is worth checking before you copy the code.",
      ],
    },
    {
      heading: "Rounded corners, from pills to blobs",
      paragraphs: [
        "Simple mode sets each of the four corners. Advanced mode gives every corner a separate horizontal and vertical radius, which is how leaf, egg and blob shapes are made. Switch between pixels and percent, or start from a preset such as Pill, Circle or Speech bubble.",
      ],
    },
    {
      heading: "What it does not do",
      paragraphs: [
        "This tool writes CSS and a PNG. It does not animate, it does not cover text shadows or clip-path, and colours are typed as hex codes with a separate opacity slider. Your settings are remembered only in this browser on this device. The preview uses a sample box, so your real element may look a little different once it has its own size.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this CSS gradient generator really free?",
      a: "Yes. It is free forever, with no account, no watermark and no limit on how many gradients, shadows or shapes you make.",
    },
    {
      q: "Is my design uploaded anywhere?",
      a: "No. The preview, the code and the PNG are all made in your browser. Your settings are saved only in your own browser storage so they are still there next time.",
    },
    {
      q: "How do I use the code on my website?",
      a: "Copy the CSS and paste the lines inside the rule of the element you want to style, for example .hero. The first background line is a plain fallback colour and the second one is the gradient. Keep both lines.",
    },
    {
      q: "Can I use the Tailwind class?",
      a: "Yes. The Tailwind result uses square-bracket values, which work in Tailwind 3 and 4. Spaces are written as underscores, which Tailwind turns back into spaces. Paste it into the class attribute of your element.",
    },
    {
      q: "What is the difference between linear, radial and conic gradients?",
      a: "A linear gradient fades along a straight line at an angle you choose. A radial gradient fades outward from a centre point. A conic gradient sweeps around a centre point like the hands of a clock, which is how colour wheels and pie-style backgrounds are made.",
    },
    {
      q: "How do I make a more realistic box shadow?",
      a: "Use several soft layers instead of one big blur. Try the Layered smooth preset, then lower each layer's opacity a little. A small negative spread on a large blur also keeps the shadow from spilling too far at the sides.",
    },
    {
      q: "How do I make a blob or leaf shape with border-radius?",
      a: "Open the Border radius tab, switch to Advanced and use percent. Giving each corner a different across and down value creates the organic shapes. The Blob, Leaf and Egg presets are a good place to start.",
    },
    {
      q: "Will the PNG look exactly like the preview?",
      a: "It is drawn with the same colours, positions and angle, so it should match closely. Tiny differences in smoothing between the preview and the PNG are possible, and a conic gradient PNG needs a recent browser. The CSS code does not depend on that.",
    },
  ],
  features: [
    "Linear, radial and conic gradients with up to 8 colours",
    "Opacity and position for every colour",
    "Presets, random colours, reverse and even spreading",
    "Layered box shadows with inset layers and 7 presets",
    "Border radius with simple and advanced (elliptical) modes",
    "Copy CSS, copy a Tailwind class or download a .css file",
    "Gradient PNG download in four sizes",
    "Large touch-friendly sliders with plus and minus buttons",
    "Free forever, no watermark, no sign-up and nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "color-converter",
    "color-contrast-checker",
    "image-color-picker",
    "json-formatter",
    "meta-tag-generator",
    "image-resizer",
  ],
  datePublished: "2026-12-16",
  dateModified: "2026-12-16",
};

export default cssGradientGeneratorTool;
