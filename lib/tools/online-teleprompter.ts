export const onlineTeleprompterTool = {
  slug: "online-teleprompter",
  name: "Online Teleprompter with Speed Control",
  h1: "Online Teleprompter with Speed Control: Free, No Sign-Up",
  tagline: "Paste your script, set the speed and read it smoothly on any screen.",
  metaTitle: "Online Teleprompter - Free Teleprompter with Speed Control",
  metaDescription:
    "Free online teleprompter with adjustable speed, text size, mirror mode and full screen. Paste or upload a script and read it smoothly. Private, runs in your browser.",
  category: "productivity-tools",
  icon: "eye",
  keywords: [
    "online teleprompter",
    "free teleprompter",
    "teleprompter with speed control",
    "teleprompter for youtube videos",
    "mirror teleprompter online",
    "teleprompter app for phone",
    "scrolling text reader",
    "script reader for video",
  ],
  intro:
    "Reading a script off a camera is hard. Look down at your notes and you lose eye contact, memorise it and you forget the middle. This online teleprompter scrolls your script at a steady speed that you control, so you can look at the lens and keep talking. Paste your text or upload a file, press play and adjust the pace while you read. Nothing is uploaded and you do not need an account.",
  howTo: [
    "Type or paste your script into the box, or upload a .txt or .md file. Leave a blank line between paragraphs.",
    "Choose the scroll speed, text size, colours and width. Turn on Mirror if you use teleprompter glass.",
    "Press Start prompter. The script opens full screen on the page.",
    "Press Play. A three second countdown gives you time to get ready, then the text starts to scroll.",
    "Change the speed or text size while it runs. Use Set pace to aim for 120, 150 or 180 words per minute, and tap the screen to hide the controls.",
  ],
  sections: [
    {
      heading: "How the speed control works",
      paragraphs: [
        "The speed is measured in pixels per second, which is how far the text moves up the screen. A slow setting suits careful, dramatic reading. A faster one suits quick news style delivery. Because larger text and narrower lines hold fewer words per line, the same pixel speed can mean a different reading pace for different settings.",
        "To take the guesswork out, the prompter measures your script and shows about how many words per minute you are scrolling at. The Set pace buttons then pick the speed that reads the whole script at 120, 150 or 180 words per minute. Most people speak somewhere between 130 and 170 words per minute, so 150 is a sensible place to start. Adjust it to your own voice.",
      ],
    },
    {
      heading: "Settings that help on camera",
      paragraphs: [
        "A yellow or white font on a black background is easy on the eyes in a dim room, while black on white works better in daylight. The text width control keeps lines short, so your eyes move less from side to side and it looks more natural to the camera. The reading guide line shows where to look. The text reaches it first, so you always read slightly ahead of what you say.",
        "Mirror mode flips the text horizontally. It is meant for a teleprompter rig where the screen is reflected in a sheet of glass in front of the lens. If you only read from a phone or laptop, leave it off. Scripts in Urdu, Arabic and other right-to-left languages are shown in the correct direction automatically.",
      ],
    },
    {
      heading: "Long scripts and file limits",
      paragraphs: [
        "You can paste or upload a script of up to one million characters, which is roughly 170,000 words. Text files of up to 4 MB are accepted in .txt and .md format. For Word or PDF documents, copy the text and paste it into the box. Very long scripts are split into blocks and only the visible part is drawn, so the page stays responsive. For scripts over 300,000 characters the editing box becomes read-only and shows a preview, and the full text is still used when you start the prompter.",
      ],
    },
    {
      heading: "Using it on a phone, tablet or laptop",
      paragraphs: [
        "On a phone, hold it in landscape or place it in front of a camera stand. Tap the screen to hide or show the controls. On a laptop, use the keyboard: Space to play or pause, the up and down arrows for speed, plus and minus for text size, R to restart and F for full screen. The tool also asks the browser to keep the screen awake while the prompter is open, where the browser allows it. If the screen still dims, change the power settings on your device.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "Your script is processed inside your browser tab. It is never uploaded or sent to a server. To save you from losing your work, scripts up to 200,000 characters and your settings are stored in your own browser storage. Press Clear to remove the saved script, or clear your site data to remove everything.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this teleprompter really free?",
      a: "Yes. There is no sign-up, no watermark and no time limit. The tool runs in your browser, so it does not cost us a server and does not need to charge you.",
    },
    {
      q: "What speed should I choose?",
      a: "Most speakers read comfortably at about 130 to 170 words per minute. Press Set pace and choose 150 as a starting point, then slow it down or speed it up until it matches your voice.",
    },
    {
      q: "What is mirror mode for?",
      a: "It flips the text so it reads correctly when reflected in the glass of a teleprompter rig. If you read directly from the screen, keep it off.",
    },
    {
      q: "Does it work with Urdu or Arabic scripts?",
      a: "Yes. The text direction is detected for each paragraph, so right-to-left scripts display correctly. Check that your device has a font for the language.",
    },
    {
      q: "How long can my script be?",
      a: "Up to one million characters, or a text file of up to 4 MB. That is far longer than any normal video script. Longer scripts are drawn in blocks to keep the page smooth.",
    },
    {
      q: "Is my script saved or shared?",
      a: "It is never uploaded. Scripts up to 200,000 characters and your settings are remembered only in your own browser. Press Clear to delete the saved script.",
    },
  ],
  features: [
    "Adjustable scroll speed with presets",
    "Set pace for 120, 150 or 180 words per minute",
    "Text size, width, colour and line spacing controls",
    "Mirror mode for teleprompter glass",
    "Reading guide line and countdown",
    "Full screen and screen-awake support where available",
    "Upload .txt or .md files and handle long scripts",
    "Right-to-left languages supported",
    "100% private: nothing leaves your browser",
  ],
  schemaType: "WebApplication",
  maxFileMB: 4,
  related: ["shorts-tiktok-safe-zone-checker", "word-counter"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default onlineTeleprompterTool;
