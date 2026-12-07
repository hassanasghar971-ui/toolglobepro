export const photoBlurRedactTool = {
  slug: "photo-blur-redact",
  name: "Photo Blur & Redact",
  h1: "Blur Faces, Plates and Text in Photos, Free",
  tagline: "Blur, pixelate or black out any part of a photo right in your browser.",
  metaTitle: "Free Photo Blur Tool Online, No Sign-Up",
  metaDescription:
    "Blur faces, number plates and text in a photo free online. Pixelate or black out any area, no watermark, no sign-up, nothing is uploaded.",
  category: "privacy-tools",
  icon: "eye",
  keywords: [
    "blur faces in photo online",
    "blur part of image",
    "pixelate image online",
    "hide face in photo",
    "redact photo online",
    "blur license plate online",
    "censor image online",
    "black out text in image",
    "photo redaction tool",
  ],
  intro:
    "Need to hide a face, a number plate, an address or a card number before you post a photo? This free online photo blur tool lets you cover any part of a picture with blur, pixelation or a solid block. It is free forever, with no watermark and no sign-up, and your photo never leaves your device because everything happens in your browser.",
  howTo: [
    "Add a photo: tap Choose photo, take one with your camera, paste a picture, or drop a file. Tap Load example if you want to see how it works first.",
    "Drag on the photo to draw a box over the part you want to hide. Pick Box or Oval; ovals suit faces nicely.",
    "Choose Blur, Pixelate or Solid colour, then slide the strength up until nothing can be read or recognised.",
    "Tap a box to select it, drag to move it, and pull the white squares to resize it. Made a slip? Undo and Redo are always in the bottom bar.",
    "Switch to Final look to see the result without outlines, and to Original to compare the two.",
    "Pick a format, then tap Download, Copy image or Share. The saved photo is ready to post.",
  ],
  sections: [
    {
      heading: "Blur, pixelate or solid block: which one should you use?",
      paragraphs: [
        "Blur looks soft and natural, which makes it a good fit for faces and backgrounds. Pixelate turns an area into big squares, and a solid colour block simply covers it up.",
        "For anything people must not read, such as numbers, names, plates or addresses, pixelate strongly or use a solid block. A light blur on small text can sometimes be partly guessed, so push the strength high or switch to a block.",
      ],
    },
    {
      heading: "Hiding faces, number plates and documents",
      paragraphs: [
        "Ovals follow the shape of a face better than boxes, so the cover looks tidy. For a car plate or a line of text, a box is usually the right shape. You can mix both on the same photo, with up to 200 areas.",
        "If your browser has a built-in face detector, a Find faces button appears and drops ovals on the faces it spots. It can miss some, so always look over the result before you save.",
      ],
    },
    {
      heading: "What happens to your photo and its data",
      paragraphs: [
        "Your picture is opened and edited on your own device. Nothing is uploaded, and there is no account to create.",
        "When you save, the tool draws a brand new picture. The pixels under your boxes are not stored anywhere in the file, so nobody can peel the cover off. Location and camera details from the original photo are not copied across either.",
      ],
    },
    {
      heading: "Tips for a clean result",
      paragraphs: [
        "Make boxes a little bigger than the thing you hide, so no edge is left showing. Use Final look to check, and Apply to all if you want every box to use the same effect.",
        "Choose PNG when you want the sharpest result, or JPG and WebP when you need a smaller file for sharing.",
      ],
    },
  ],
  features: [
    "Blur, pixelate or solid colour cover",
    "Box and oval shapes",
    "Up to 200 areas on one photo",
    "Draw, move and resize with touch or mouse",
    "Undo and redo with 60 steps",
    "Final look and Original preview",
    "Add box, Whole photo and Apply to all buttons",
    "Face finder where your browser supports it",
    "Take a photo, paste or drag and drop",
    "Save as JPG, PNG or WebP",
    "Copy image and Share where supported",
    "Free forever, no watermark, no sign-up, nothing uploaded",
  ],
  faqs: [
    {
      q: "Is this photo blur tool really free?",
      a: "Yes. It is free forever, with no watermark, no sign-up and no limit on how many photos you edit. The site is supported by ads.",
    },
    {
      q: "Is my photo uploaded anywhere?",
      a: "No. The photo is opened and edited inside your browser, and it never leaves your device.",
    },
    {
      q: "What hides text best: blur, pixelate or a solid block?",
      a: "A solid block is the safest. Strong pixelation is also good. Blur is great for faces, but a light blur on small text can sometimes be partly guessed, so raise the strength or switch to a block.",
    },
    {
      q: "Can someone undo the blur on the saved photo?",
      a: "The saved file is a new flattened picture, so the original pixels are not hidden underneath. Nobody can remove the cover like a layer. Only keep the strength high enough that the area cannot be guessed.",
    },
    {
      q: "Does it remove location data from my photo?",
      a: "The saved copy is drawn fresh, so location and camera details from the original are not copied into it. Your original file on your device is not changed.",
    },
    {
      q: "Can it find faces automatically?",
      a: "Only if your browser has a built-in face detector. Then a Find faces button appears. It is not AI, nothing is sent anywhere, and it can miss faces, so always check. Otherwise, draw ovals by hand.",
    },
    {
      q: "What are the limits?",
      a: "One photo at a time, up to 50 MB, with up to 200 areas. Photos above 25 megapixels are opened as a smaller copy. HEIC, SVG and PDF files are not supported.",
    },
    {
      q: "Why is my saved photo a different size?",
      a: "Very large photos are scaled down to about 25 megapixels when opened, and JPG or WebP may compress the file. Choose PNG for the sharpest result.",
    },
  ],
  schemaType: "WebApplication",
  maxFileMB: 50,
  related: ["image-metadata-remover", "text-redactor", "photo-watermark-maker", "image-cropper"],
  datePublished: "2026-12-06",
  dateModified: "2026-12-06",
};

export default photoBlurRedactTool;
