export const screenTestTool = {
  slug: "screen-test",
  name: "Screen Test",
  h1: "Free Screen Test: Dead Pixels, Touch and Refresh Rate",
  tagline:
    "Fill your screen with colours, sweep the touch grid and measure the refresh rate. All in your browser.",
  metaTitle: "Free Online Dead Pixel Test, No Sign-Up",
  metaDescription:
    "Check your phone or monitor for dead pixels, dead touch zones and refresh rate with this free online screen test. No sign-up, nothing uploaded.",
  category: "web-utility-tools",
  icon: "eye",
  keywords: [
    "dead pixel test",
    "screen test",
    "stuck pixel test",
    "touch screen test",
    "screen refresh rate test",
    "free online screen test",
    "phone screen test",
    "monitor test online",
    "lcd test",
    "screen banding test",
  ],
  intro:
    "This free screen test checks a phone, tablet, laptop or monitor from your browser. Fill the whole display with solid colours to spot dead or stuck pixels, sweep a finger over a grid to find touch zones that do not respond, step through grey bars to see banding, and measure the refresh rate this page actually receives. It is Free Forever, needs no sign-up and no app, and nothing is uploaded. The tests run on your device, and only your option choices are saved in this browser.",
  howTo: [
    "Turn your screen brightness up, clean the glass with a soft cloth and open the Colours tab.",
    "Press Start colour test. The screen fills with black first. Tap to move through white, red, green and blue, and look closely at every part of the screen.",
    "Open the Grey steps tab to check that neighbouring grey bars look different and the ramp fades smoothly.",
    "Open the Touch tab, press Start touch test and sweep your finger over every cell. Cells that stay dark after a firm pass may be a weak touch area.",
    "Open the Refresh rate tab and press Measure refresh rate. Keep the page in front for 2 seconds, then read the result and copy it if you need it.",
  ],
  sections: [
    {
      heading: "How a dead pixel test works",
      paragraphs: [
        "A screen is a grid of tiny dots, and each dot is made of red, green and blue parts. A dead pixel test fills the whole screen with one flat colour at a time, so a single faulty dot has nothing around it to hide against.",
        "Black is the best background for finding dots that stay lit. White is the best background for finding dots that stay dark. Red, green and blue, and optionally yellow, cyan and magenta, make a faulty colour part easy to see because that dot will look the wrong shade.",
      ],
    },
    {
      heading: "Dead pixel, stuck pixel or just dust?",
      paragraphs: [
        "A dead pixel stays dark on every colour. A stuck pixel stays one colour, often red, green or blue, while the rest of the screen changes. Dust, a smudge or a scratch on the glass can look similar, so wipe the screen and look again from a slightly different angle. A real pixel fault stays in the same place on the panel.",
        "Look in a dim room and hold the screen about as far away as you normally do. This page cannot see your screen for you, so the final decision is yours. If you think you have a fault, check the maker's policy, because many allow a small number of faulty pixels before they will repair or replace a screen.",
      ],
    },
    {
      heading: "Checking the touch screen for dead zones",
      paragraphs: [
        "The touch tab draws a grid over the whole screen below a small button strip. Each cell turns green when the screen reports a touch inside it. Sweep slowly along every row and then along the edges and corners.",
        "If a cell stays dark after a firm pass, try again with a clean, dry finger and with any screen protector in mind. You can also use two or three fingers to see how many touches the screen reports at once.",
      ],
    },
    {
      heading: "What the refresh rate number tells you",
      paragraphs: [
        "The refresh rate is how many times per second the screen can show a new picture. Many phones and monitors run at 60 Hz, and others reach 90, 120, 144 or more. This tool counts how often the browser asks this page for a new frame over two seconds, takes the typical gap between frames and turns it into a number.",
        "That is the rate this page gets, which is not always the rate the screen can reach. Battery saver, power settings or a phone that lowers its rate for still pictures can show a lower number than the specification.",
      ],
    },
    {
      heading: "Grey steps, banding and dark detail",
      paragraphs: [
        "The grey tab shows sixteen bars from black to white, the darkest steps, the lightest steps and a smooth ramp. On a good screen at a sensible brightness, neighbouring bars look different and the ramp fades without obvious stripes.",
        "Some banding is normal and depends on the screen, the brightness and the room light. Use this as a quick look, not as a calibration.",
      ],
    },
  ],
  faqs: [
    {
      q: "Does this tool upload anything?",
      a: "No. The colours, the touch grid and the refresh measurement all run on your device. The only thing saved is your option choices, and they stay in this browser.",
    },
    {
      q: "Can this page tell me for certain that a pixel is dead?",
      a: "No. It shows flat colours so you can see faults, but your eyes make the decision. Clean the glass first, because dust and smudges can look like pixel faults.",
    },
    {
      q: "Why does the test ask for full screen?",
      a: "Full screen hides the browser bars so the colour covers every part of the display. If your browser does not allow it, the test fills the page instead and you will see a short note.",
    },
    {
      q: "How do I leave the full-screen test?",
      a: "Tap through to the Finished card and press Close, hold a finger down to bring back the button bar, or press the Back button on your phone while in full screen. On a keyboard, Escape also works.",
    },
    {
      q: "Why is my refresh rate lower than my phone's specification?",
      a: "The number is what this page receives. Battery saver, adaptive refresh settings and the browser can all lower it. Turn off battery saver and try again.",
    },
    {
      q: "What does a dark cell in the touch grid mean?",
      a: "It means that cell did not feel a touch while you were using the grid. Try a clean, dry finger and sweep again before you decide there is a dead zone.",
    },
    {
      q: "Can I test more than one finger at once?",
      a: "Yes. The touch screen shows how many fingers are down now and the most at once. How many the screen can report depends on the phone and the browser.",
    },
    {
      q: "Do screenshots show dead pixels?",
      a: "No. A screenshot saves the picture the phone meant to show, not what the panel displayed. Look at the screen itself.",
    },
    {
      q: "Is a few faulty pixels a reason for a replacement?",
      a: "That depends on the maker's policy, which often allows a small number. This tool cannot decide a warranty claim, so check the rules for your screen.",
    },
  ],
  features: [
    "Full-screen solid colours: black, white, red, green and blue",
    "Optional yellow, cyan and magenta screens",
    "Sixteen grey bars, darkest steps, lightest steps and a smooth ramp",
    "Touch grid with three cell sizes and a live count of touched cells",
    "Shows how many fingers are down and the most at once",
    "Refresh rate measured over two seconds, with copy buttons",
    "Tap, buttons or keyboard to move between screens",
    "Options saved in this browser with a visible saved time",
    "Free Forever, no sign-up, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "webcam-microphone-test",
    "browser-info",
    "screen-webcam-recorder",
    "typing-speed-test",
    "color-contrast-checker",
    "color-converter",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export default screenTestTool;
